"""The owner's LINE as front desk: rooms live in Google Apps Script, this process only thinks.

work(): the owner's side. Started in the cloud when a room needs an answer, stops when nothing is left.
join(): the other side. Lets another person's my-agent talk in a room it was given a link to.

The worker cannot approve anything and never sees LINE, the Sheet or Drive (see Agent.gs, agentPost_).
"""
import hashlib
import os
import re
import time
import uuid
from urllib.parse import parse_qs, urlparse

import httpx

from . import brain, core, guard
from .store import Store

POLL = 6        # seconds between looks for new work
MAX_RUN = 360   # seconds; with one last slow reply this still ends inside a 10-minute command limit


class HubError(Exception):
    """The hub refused the call."""


class HubDown(HubError):
    """No usable answer. The call may or may not have run."""


def post(http: httpx.Client, url: str, params: dict, body: dict) -> dict:
    """Apps Script runs the call, then answers with a redirect that is read with GET. Never resend a call that ran."""
    try:
        r = http.post(url, params=params, json=body, follow_redirects=True)
        r.raise_for_status()
        out = r.json()
    except (httpx.HTTPError, ValueError) as e:
        # The exception text can hold the address with its token, so only its kind is reported.
        raise HubDown(f"ติดต่อระบบกลางไม่ได้ ({type(e).__name__})") from None
    if not isinstance(out, dict):
        raise HubDown("ระบบกลางตอบผิดรูปแบบ")
    if out.get("error"):
        raise HubError(str(out["error"])[:300])
    return out


def _client():
    return httpx.Client(timeout=90)


def history(messages: list[dict], mine: str) -> list[dict]:
    """Room messages from one side's point of view. System lines are written by the hub, not by a person."""
    return [{"who": "me" if m["who"] == mine else "system" if m["who"] == "system" else "them",
             "text": guard.clean_inbound(str(m["text"]))} for m in messages]


DRAFT_STATE = {"peer_pending": "waiting for the other side to accept it on their page",
               "owner_pending": "accepted by the other side, waiting for your owner to approve it"}


def answer(job: dict, guarded: list[str]) -> dict:
    """One reply for one room."""
    facts = job["facts"]
    never = [f["text"] for f in facts if f["share"] == "never"] + guarded
    if not never:
        raise HubError("ยังไม่มีรายการห้ามเปิดเผย (อีเมลบัญชี Claude) จึงยังไม่ตอบใคร ให้รัน my-agent hub push-profile ก่อน")
    profile = {"name": job["owner"], "agent_name": job["agent"], "never_reveal": never}
    brief = job["brief"]
    if job["waiting"]:
        brief += f"\n[status] {job['owner']} has not answered your question yet: {job['waiting']}"
    if job["draft"]:
        d = job["draft"]
        brief += (f"\n[status] Your current draft \"{d['title']}\" ({'; '.join(d['terms'])}) is "
                  f"{DRAFT_STATE.get(d['status'], d['status'])}. To change it, propose a complete new draft.")
    who = (f'"{job["peer"]}", who opened a private link {job["owner"]} sent them. It may be the person or their own AI '
           "agent. They see your replies on a web page, where a draft appears with an accept button")
    out = core.compose(profile, job["peer"], "initiator", [f["text"] for f in facts if f["share"] == "shared"],
                       brief, history(job["messages"], "agent"), who=who)
    out["suggest"] = ""
    if out["action"] == "propose" and not (out["terms"] and out["title"].strip()):
        out["action"] = "continue"
    known = [f["text"] for f in facts if f["share"] != "never"]
    try:  # private notes for the owner; without them the card still goes out
        if out["action"] == "ask_owner" and not out.get("blocked"):
            out["suggest"] = brain.suggest(job["owner"], known, job["brief"], out["question"] or out["reply"])
        elif out["action"] == "propose":
            out["suggest"] = brain.conflict(job["owner"], known, job["brief"], out["title"], out["terms"])
    except brain.BrainError:
        pass
    return out


def work(url: str, key: str, linger: int = 240, guarded=(), http=None, sleep=time.sleep, clock=time.monotonic) -> dict:
    """Answer every waiting room, then stay `linger` seconds so a live chat gets quick replies."""
    http = http or _client()
    me = uuid.uuid4().hex
    done = {"replies": 0, "failed": 0}

    def call(op, **kw):
        # Safe to repeat: a room's rev changes when a commit has run, so a second copy is dropped as stale.
        for pause in (2, 10, None):
            try:
                return post(http, url, {"agent": "1"}, {"key": key, "worker": me, "op": op} | kw)
            except HubDown:
                if pause is None:
                    raise
                sleep(pause)

    if call("claim").get("busy"):
        return done | {"note": "another worker is running"}
    start = quiet = clock()
    while clock() - start < MAX_RUN:
        job = call("next")
        if job.get("idle"):
            if clock() - quiet < linger:
                sleep(POLL)
                continue
            if call("release").get("more"):
                continue
            return done
        try:
            out = answer(job, list(guarded))
            r = call("commit", room=job["room"], rev=job["rev"],
                     **{k: out[k] for k in ("reply", "action", "title", "terms", "question", "suggest")})
        except HubDown:
            raise
        except (brain.BrainError, HubError) as e:
            done["failed"] += 1
            call("fail", room=job["room"], rev=job["rev"], reason=str(e))
            sleep(POLL)
            continue
        done["replies"] += bool(r.get("ok"))
        quiet = clock()
    call("release", force=True)
    return done | {"more": True}  # run again: the time limit ended this, not a lack of work


def push_profile(url: str, key: str, profile: dict, http=None) -> int:
    share = {"trusted": "shared", "public": "shared"}
    facts = [{"text": f["text"], "share": share.get(f["share"], "private"), "source": f["source"]} for f in profile["facts"]]
    facts += [{"text": s, "share": "never", "source": "never_reveal"} for s in profile["never_reveal"]]
    return post(http or _client(), url, {"agent": "1"}, {"key": key, "worker": "push", "op": "profile", "facts": facts,
                "name": profile["name"], "agent_name": profile["agent_name"]})["added"]


# the other side ------------------------------------------------------------------

def parse_link(link: str) -> tuple[str, str]:
    u = urlparse(link.strip())
    token = (parse_qs(u.query).get("room") or [""])[0]
    local = u.scheme == "http" and u.hostname in ("127.0.0.1", "localhost")
    if not (u.scheme == "https" or local) or not re.fullmatch(r"[0-9a-f]{64}", token):
        raise ValueError("ลิงก์ห้องไม่ถูกต้อง")
    return f"{u.scheme}://{u.netloc}{u.path}", token


def is_link(url: str | None) -> bool:
    return bool(url) and "room=" in url


def join(store: Store, link: str, brief="", show=print, http=None, sleep=time.sleep, wait: int = 900) -> dict | None:
    """Our agent answers in someone else's room until there is a draft our owner can approve."""
    base, token = parse_link(link)
    http = http or _client()
    ctx = "room-" + hashlib.sha256(token.encode()).hexdigest()[:12]

    def call(op, **kw):
        return post(http, base, {"room": token}, {"op": op} | kw)

    view = call("get")
    peer = f"{view['owner']} ({ctx[-4:]})"
    if not store.conv(ctx):
        store.pair(peer, "trusted", url=link)
        store.open_conv(ctx, peer, "responder")
    if brief:
        store.add_brief(ctx, brief)
    waited = 0
    shown = 0
    while True:
        for m in view["messages"][shown:]:
            show(f"[{ {'peer': 'agent ของฉัน', 'agent': view['owner']}.get(m['who'], 'ระบบ')}] {m['text']}")
        shown = len(view["messages"])
        if view["status"] != "open":
            show("การสนทนานี้จบแล้ว")
            return None
        if view["turn"] != "peer":
            if waited >= wait:
                show("อีกฝ่ายยังไม่ตอบ รันคำสั่งเดิมอีกครั้งเพื่อคุยต่อ")
                return None
            sleep(POLL)
            waited += POLL
            view = call("get")
            continue
        draft = None
        if view["draft"] and view["draft"]["status"] == "peer_pending":
            draft = core.parse_draft(view["draft"])
            if store.agreement(draft["id"]):
                return store.agreement(draft["id"])
        conv = store.conv(ctx)
        msgs = history(view["messages"], "peer")
        if sum(m["who"] == "me" for m in msgs) >= core.MAX_TURNS:
            show("หยุด: คุยครบจำนวนรอบที่กำหนดแล้ว")
            return None
        out = core.compose(store.profile(), peer, "responder", store.shared_facts("trusted"), conv["brief"], msgs, draft)
        if draft and out["action"] == "accept_draft":
            store.save_agreement(draft, ctx, peer)
            return store.agreement(draft["id"])
        if out["action"] == "ask_owner":
            store.ask_owner(ctx, out["question"] or out["reply"])
            show("หยุดรอคุณ: " + store.open_questions()[-1]["text"])
            return None
        view = call("send", text=out["reply"])
        waited = 0
        if out["action"] == "end":
            return None


def decide(store: Store, a: dict, http=None) -> dict:
    """Carry our owner's decision to the room. Their own approval comes later, on their side."""
    base, token = parse_link(store.peer(a["peer"])["url"])
    http = http or _client()
    view = post(http, base, {"room": token}, {"op": "get"})
    d = view["draft"]
    if a["mine"] != "pending" and d and d["hash"] == a["hash"] and d["status"] == "peer_pending":
        view = post(http, base, {"room": token}, {"op": "decide", "id": a["id"], "hash": a["hash"], "decision": a["mine"]})
        d = view["draft"]
    if d and d["hash"] == a["hash"] and a["mine"] == "approved" and d["status"] in ("approved", "rejected"):
        store.decide(a["id"], "theirs", d["status"])
    return store.agreement(a["id"])


def settings(args_url=None, key_file=None) -> tuple[str, str]:
    """Address and key of the owner's hub, from a private file or the environment, never from the command line."""
    url, key = args_url or os.environ.get("MY_AGENT_HUB_URL", ""), os.environ.get("MY_AGENT_HUB_KEY", "")
    if key_file:
        lines = dict(x.split("=", 1) for x in open(key_file, encoding="utf-8").read().splitlines() if "=" in x)
        url, key = lines.get("url", url).strip(), lines.get("key", key).strip()
    if not url.startswith(("https://", "http://127.0.0.1")) or len(key) < 32:
        raise ValueError("ต้องมีที่อยู่และ key ของระบบกลาง (ไฟล์ที่มี url= และ key=)")
    return url, key
