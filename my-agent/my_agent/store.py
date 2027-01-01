"""Everything the agent keeps. Lives in MY_AGENT_HOME, never in the repository."""
import hashlib
import json
import os
import secrets
import sqlite3
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

LEVELS = ("private", "trusted", "public")
VISIBLE = {"public": ("public",), "trusted": ("public", "trusted")}

SCHEMA = """
create table if not exists peers(name text primary key, url text, token_out text,
  token_in_hash text, level text not null);
create table if not exists convs(ctx text primary key, peer text not null, role text not null,
  brief text not null default '', created real not null);
create table if not exists msgs(id integer primary key, ctx text not null, who text not null,
  text text not null, ts real not null);
create table if not exists agreements(id text primary key, ctx text not null, peer text not null,
  title text not null, terms text not null, expires text not null, hash text not null,
  mine text not null default 'pending', theirs text not null default 'pending');
create table if not exists questions(id integer primary key, ctx text not null,
  text text not null, answer text);
"""


def agreement_hash(a: dict) -> str:
    body = {k: a[k] for k in ("id", "title", "terms", "expires")}
    raw = json.dumps(body, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(raw.encode()).hexdigest()


def is_expired(a: dict) -> bool:
    return datetime.fromisoformat(a["expires"]) < datetime.now(timezone.utc)


def _token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


class Store:
    def __init__(self, home=None):
        self.home = Path(home or os.environ.get("MY_AGENT_HOME") or Path.home() / ".my-agent")
        self.home.mkdir(parents=True, exist_ok=True, mode=0o700)
        self.profile_path = self.home / "profile.json"
        self.db_path = self.home / "agent.db"
        with self._db() as db:
            db.executescript(SCHEMA)
        os.chmod(self.db_path, 0o600)

    def _db(self):
        db = sqlite3.connect(self.db_path, timeout=10)
        db.row_factory = sqlite3.Row
        return db

    def _run(self, sql, args=()):
        db = self._db()
        try:
            with db:
                return [dict(r) for r in db.execute(sql, args).fetchall()]
        finally:
            db.close()

    def _one(self, sql, args=()):
        rows = self._run(sql, args)
        return rows[0] if rows else None

    # profile -------------------------------------------------------------
    def profile(self) -> dict:
        if not self.profile_path.exists():
            raise SystemExit("ยังไม่มีโปรไฟล์ ให้รัน: my-agent init --name <ชื่อของคุณ>")
        return json.loads(self.profile_path.read_text("utf-8"))

    def save_profile(self, p: dict):
        tmp = self.profile_path.with_suffix(".tmp")
        tmp.write_text(json.dumps(p, ensure_ascii=False, indent=2) + "\n", "utf-8")
        os.chmod(tmp, 0o600)
        tmp.replace(self.profile_path)

    def shared_facts(self, level: str) -> list[str]:
        """Facts a peer of this level may learn. A missing or unknown label is private."""
        allowed = VISIBLE[level]
        return [f["text"] for f in self.profile()["facts"] if f.get("share") in allowed]

    # peers ---------------------------------------------------------------
    def pair(self, name, level, url=None, token_out=None) -> str | None:
        """Add or update a peer. Returns a new inbound token the first time."""
        if level not in VISIBLE:
            raise ValueError("level must be public or trusted")
        old = self.peer(name)
        token = None if old else secrets.token_urlsafe(32)
        self._run(
            "insert into peers values(?,?,?,?,?) on conflict(name) do update set "
            "url=coalesce(excluded.url,url), token_out=coalesce(excluded.token_out,token_out), "
            "level=excluded.level",
            (name, url, token_out, _token_hash(token) if token else old["token_in_hash"], level))
        return token

    def peer(self, name):
        return self._one("select * from peers where name=?", (name,))

    def peers(self):
        return self._run("select * from peers order by name")

    def unpair(self, name):
        self._run("delete from peers where name=?", (name,))

    def peer_by_token(self, token: str):
        digest = _token_hash(token)
        found = None
        for p in self.peers():
            if secrets.compare_digest(p["token_in_hash"], digest):
                found = p
        return found

    # conversations -------------------------------------------------------
    def conv(self, ctx):
        return self._one("select * from convs where ctx=?", (ctx,))

    def open_conv(self, ctx, peer, role, brief=""):
        self._run("insert into convs values(?,?,?,?,?)", (ctx, peer, role, brief, time.time()))

    def add_brief(self, ctx, text):
        self._run("update convs set brief=trim(brief||char(10)||?) where ctx=?", (text, ctx))

    def add_msg(self, ctx, who, text):
        self._run("insert into msgs(ctx,who,text,ts) values(?,?,?,?)", (ctx, who, text, time.time()))

    def msgs(self, ctx):
        return self._run("select who,text from msgs where ctx=? order by id", (ctx,))

    def inbound_last_day(self, peer) -> int:
        return self._one(
            "select count(*) n from msgs m join convs c using(ctx) "
            "where c.peer=? and m.who='them' and m.ts>?", (peer, time.time() - 86400))["n"]

    # agreements ----------------------------------------------------------
    @staticmethod
    def draft(title, terms, hours=72) -> dict:
        expires = datetime.now(timezone.utc) + timedelta(hours=hours)
        a = {"id": secrets.token_hex(4), "title": title, "terms": list(terms),
             "expires": expires.isoformat(timespec="seconds")}
        return a | {"hash": agreement_hash(a)}

    def save_agreement(self, a, ctx, peer):
        self._run("insert into agreements(id,ctx,peer,title,terms,expires,hash) values(?,?,?,?,?,?,?)",
                  (a["id"], ctx, peer, a["title"], json.dumps(a["terms"], ensure_ascii=False),
                   a["expires"], a["hash"]))

    def agreement(self, id):
        a = self._one("select * from agreements where id=?", (id,))
        return a and a | {"terms": json.loads(a["terms"])}

    def agreements(self):
        ids = self._run("select id from agreements order by rowid")
        return [self.agreement(r["id"]) for r in ids]

    def decide(self, id, side, decision):
        """Record a decision once; the first one stands."""
        assert side in ("mine", "theirs") and decision in ("approved", "rejected")
        self._run(f"update agreements set {side}=? where id=? and {side}='pending'", (decision, id))

    # questions for the owner ---------------------------------------------
    def ask_owner(self, ctx, text):
        self._run("insert into questions(ctx,text) values(?,?)", (ctx, text))

    def open_questions(self):
        return self._run("select q.*, c.peer from questions q join convs c using(ctx) "
                         "where answer is null order by q.id")

    def answer(self, qid, text):
        q = self._one("select * from questions where id=? and answer is null", (qid,))
        if not q:
            return None
        self._run("update questions set answer=? where id=?", (text, qid))
        self.add_brief(q["ctx"], f"เจ้าของตอบคำถาม \"{q['text']}\": {text}")
        return q
