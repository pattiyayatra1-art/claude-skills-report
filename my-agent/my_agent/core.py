"""Conversation and agreement rules shared by both sides."""
import re
from datetime import datetime, timedelta, timezone

from . import brain, guard
from .store import Store, agreement_hash, is_expired

MAX_TURNS = 10            # replies from us in one conversation
MAX_INBOUND_PER_DAY = 40  # messages from one peer, so nobody can burn the owner's Claude quota
HOLD = "ขอเช็กกับเจ้าของก่อน แล้วจะกลับมาตอบครับ"


class Refused(Exception):
    """Shown to the peer as the reason a message was not handled."""


def parse_draft(d) -> dict:
    """Accept only a well-formed draft whose hash matches exactly what the owner will read."""
    try:
        a = {"id": d["id"], "title": d["title"], "terms": d["terms"], "expires": d["expires"]}
        texts = [a["title"], *a["terms"]]
        expires = datetime.fromisoformat(a["expires"])
        ok = (re.fullmatch(r"[0-9a-f]{8,64}", a["id"]) and isinstance(a["terms"], list)
              and 1 <= len(a["terms"]) <= 20
              and all(isinstance(t, str) and 0 < len(t) <= 500 and guard.clean_inbound(t) == t for t in texts)
              and datetime.now(timezone.utc) < expires < datetime.now(timezone.utc) + timedelta(days=30)
              and d["hash"] == agreement_hash(a))
    except (KeyError, TypeError, ValueError) as e:
        raise Refused("invalid draft") from e
    if not ok:
        raise Refused("invalid draft")
    return a | {"hash": d["hash"]}


KANA = re.compile(r"[\u3040-\u30ff]")


def compose(profile: dict, peer: str, role: str, facts: list[str], brief: str, history: list[dict],
            draft=None, who=None) -> dict:
    """Ask the outward brain, then pass everything it wants to send through the guard."""
    out = brain.outward(profile, peer, role, facts, brief, history, draft, who)
    seen = brief + "".join(m["text"] for m in history) + "".join(facts)
    if KANA.search(out["reply"] + "".join(out["terms"])) and not KANA.search(seen):  # a stray Japanese letter in Thai
        out = brain.outward(profile, peer, role, facts, brief, history, draft, who)
    allowed = "\n".join([*facts, brief, *(m["text"] for m in history if m["who"] == "them")])
    try:
        for s in (out["reply"], out["title"], *out["terms"]):
            guard.check(s, profile["never_reveal"], allowed)
    except guard.Blocked as e:
        out = {"reply": HOLD, "action": "ask_owner", "title": "", "terms": [],
               "question": f"ข้อความขาออกถูกบล็อก: {e} ต้องการให้ตอบอีกฝ่ายว่าอย่างไร", "blocked": True}
    return out


def think(store: Store, conv: dict, draft=None) -> dict:
    out = compose(store.profile(), conv["peer"], conv["role"], store.shared_facts(store.peer(conv["peer"])["level"]),
                  conv["brief"], store.msgs(conv["ctx"]), draft)
    if out["action"] == "ask_owner":
        store.ask_owner(conv["ctx"], out["question"] or out["reply"])
    return out


def handle_talk(store: Store, peer: dict, ctx: str, text: str, draft_data=None) -> tuple[str, dict | None]:
    """A message from a peer's agent. Returns (reply, data)."""
    text = guard.clean_inbound(text).strip()
    conv = store.conv(ctx)
    if conv and conv["peer"] != peer["name"]:
        raise Refused("unknown conversation")
    if not text and not draft_data:
        raise Refused("empty message")
    if store.inbound_last_day(peer["name"]) >= MAX_INBOUND_PER_DAY:
        raise Refused("daily message limit reached")
    if conv and sum(m["who"] == "me" for m in store.msgs(ctx)) >= MAX_TURNS:
        raise Refused("conversation is closed: turn limit reached")
    draft = parse_draft(draft_data) if draft_data else None
    if draft and store.agreement(draft["id"]):
        raise Refused("invalid draft")
    if not conv:
        store.open_conv(ctx, peer["name"], "responder")
        conv = store.conv(ctx)
    store.add_msg(ctx, "them", text)
    out = think(store, conv, draft)
    store.add_msg(ctx, "me", out["reply"])
    if draft and out["action"] == "accept_draft":
        store.save_agreement(draft, ctx, peer["name"])
        return out["reply"], {"type": "draft_accepted", "id": draft["id"], "hash": draft["hash"]}
    return out["reply"], None


def handle_decision(store: Store, peer: dict, data: dict) -> dict:
    """A peer reports its owner's decision, or asks for ours. No model involved."""
    a = store.agreement(str(data.get("id")))
    if not a or a["peer"] != peer["name"] or a["hash"] != data.get("hash"):
        raise Refused("unknown agreement")
    if data["type"] == "decision":
        if data.get("decision") not in ("approved", "rejected"):
            raise Refused("invalid decision")
        if not is_expired(a):
            store.decide(a["id"], "theirs", data["decision"])
    return {"type": "status", "id": a["id"], "hash": a["hash"], "decision": a["mine"]}


def owner_decide(store: Store, id: str, code: str, decision: str) -> dict:
    """The only path that commits the owner. Called from the owner's command line, never by a brain."""
    a = store.agreement(id)
    if not a:
        raise ValueError("ไม่พบข้อตกลงนี้")
    if len(code) < 6 or not a["hash"].startswith(code):
        raise ValueError("รหัสไม่ตรงกับเนื้อหาข้อตกลง ให้ดูใหม่ด้วย my-agent inbox")
    if a["mine"] != "pending":
        raise ValueError(f"ข้อตกลงนี้ตัดสินไปแล้ว ({a['mine']})")
    if is_expired(a):
        raise ValueError("ข้อตกลงนี้หมดอายุแล้ว")
    store.decide(id, "mine", decision)
    return store.agreement(id)


def state(a: dict) -> str:
    if "rejected" in (a["mine"], a["theirs"]):
        return "ไม่ตกลง"
    if a["mine"] == a["theirs"] == "approved":
        return "ตกลงแล้วทั้งสองฝ่าย"
    if is_expired(a):
        return "หมดอายุ"
    return "รอคุณอนุมัติ" if a["mine"] == "pending" else "รออีกฝ่ายอนุมัติ"
