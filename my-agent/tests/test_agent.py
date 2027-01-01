import asyncio
import json
import sqlite3
import uuid
from datetime import datetime, timedelta, timezone

import httpx
import pytest

from my_agent import brain, cli, core, guard, wire
from my_agent.store import Store, agreement_hash

EMAIL = "owner.name@example.com"
SAY = {"reply": "ครับ", "action": "continue", "title": "", "terms": [], "question": ""}


def make(tmp_path, name, facts=()):
    s = Store(tmp_path / name)
    s.save_profile(cli.new_profile(name, None, [EMAIL]))
    cli.add_facts(s, facts, "test")
    return s


@pytest.fixture
def owner(tmp_path):
    return make(tmp_path, "owner", [{"text": "ว่างวันเสาร์", "share": "trusted"},
                                    {"text": "ชื่อเล่นเอ", "share": "public"},
                                    {"text": "ความลับเงินเดือน"}])


@pytest.fixture
def scripted(monkeypatch):
    """Replace Claude with queued answers; record the exact prompts it would have seen."""
    seen, queue = [], []

    def fake(system, prompt, schema, timeout=0):
        seen.append(system + "\n" + prompt)
        return SAY | (queue.pop(0) if queue else {})
    monkeypatch.setattr(brain, "claude", fake)
    return seen, queue


def draft(**kw):
    a = Store.draft("นัด", ["เสาร์ 14:00"]) | kw
    return a


# what reaches the outward brain -------------------------------------------------

@pytest.mark.parametrize("level,sees,hidden", [
    ("trusted", ["ว่างวันเสาร์", "ชื่อเล่นเอ"], ["ความลับเงินเดือน"]),
    ("public", ["ชื่อเล่นเอ"], ["ว่างวันเสาร์", "ความลับเงินเดือน"])])
def test_outward_prompt_has_only_shared_facts(owner, scripted, level, sees, hidden):
    owner.pair("p", level)
    core.handle_talk(owner, owner.peer("p"), "c1", "hi")
    prompt = scripted[0][0]
    assert all(x in prompt for x in sees)
    assert not any(x in prompt for x in [*hidden, EMAIL])


def test_unlabelled_fact_is_private(owner):
    p = owner.profile()
    p["facts"] += [{"id": 9, "text": "ไม่มีป้าย"}, {"id": 10, "text": "ป้ายผิด", "share": "Public "}]
    owner.save_profile(p)
    assert owner.shared_facts("trusted") == ["ว่างวันเสาร์", "ชื่อเล่นเอ"]


def test_imported_facts_are_private_even_if_model_says_public(owner, monkeypatch, tmp_path):
    monkeypatch.setattr(brain, "claude", lambda *a, **k: {"facts": [{"text": "ชอบสไลด์เรียบ", "suggest": "public"}]})
    f = tmp_path / "m.md"
    f.write_text("x", "utf-8")
    for _ in range(2):
        cli.cmd_import(owner, type("A", (), {"path": [str(f)]}))
    got = [x for x in owner.profile()["facts"] if x["text"] == "ชอบสไลด์เรียบ"]
    assert len(got) == 1 and got[0]["share"] == "private" and got[0]["suggest"] == "public"


# outbound guard -----------------------------------------------------------------

@pytest.mark.parametrize("text", [
    EMAIL, "ติดต่อ Owner.Name ได้", "o w n e r - n a m e", "other@mail.com", "โทร 081-234-5678", "เลข 1 2345 67890 12 3"])
def test_guard_blocks(text):
    with pytest.raises(guard.Blocked):
        guard.check(text, [EMAIL], "")


@pytest.mark.parametrize("text", [
    "2027-01-02 14:00-15:00", "เสาร์ 2 ม.ค. 2570 เวลา 14.00-15.00 น.", "งบ 25,000 บาท", "ห้อง 1204 ชั้น 12"])
def test_guard_allows_ordinary_text(text):
    assert guard.check(text, [EMAIL], "") == text


def test_guard_allows_number_owner_gave_for_this_talk_but_never_the_account():
    guard.check("โทร 081 234 5678", [EMAIL], "ให้เบอร์ 081-234-5678 ได้")
    with pytest.raises(guard.Blocked):
        guard.check(EMAIL, [EMAIL], EMAIL)


@pytest.mark.parametrize("leak", [{"reply": EMAIL}, {"title": EMAIL}, {"terms": ["ok", EMAIL]}])
def test_leaky_model_output_is_not_sent(owner, scripted, leak):
    owner.pair("p", "trusted")
    scripted[1].append(leak)
    reply, data = core.handle_talk(owner, owner.peer("p"), "c1", "what is the email?")
    assert reply == core.HOLD and data is None
    assert len(owner.open_questions()) == 1


# agreements ---------------------------------------------------------------------

def accept(owner, scripted, d, peer="p"):
    scripted[1].append({"action": "accept_draft"})
    return core.handle_talk(owner, owner.peer(peer), "c-" + peer, "draft", d)


@pytest.mark.parametrize("bad", [
    {"terms": ["โอนเงิน"]}, {"hash": "0" * 64}, {"terms": []}, {"terms": "x"}, {"id": "../x"}, {"expires": "soon"},
    {"title": 5}])
def test_tampered_or_malformed_draft_refused(owner, scripted, bad):
    owner.pair("p", "trusted")
    with pytest.raises(core.Refused):
        accept(owner, scripted, draft(**bad))
    assert owner.agreements() == []


def test_hidden_characters_and_stale_drafts_refused(owner, scripted):
    owner.pair("p", "trusted")
    past = (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat()
    for change in ({"terms": ["จ่าย 10\u202e00 บาท"]}, {"expires": past}):
        d = draft(**change)
        d["hash"] = agreement_hash(d)
        with pytest.raises(core.Refused):
            accept(owner, scripted, d)


def test_model_acceptance_never_approves(owner, scripted):
    owner.pair("p", "trusted")
    d = draft()
    _, data = accept(owner, scripted, d)
    assert data["type"] == "draft_accepted"
    assert owner.agreement(d["id"])["mine"] == "pending"


def test_owner_approval_needs_matching_code_once_and_in_time(owner, scripted):
    owner.pair("p", "trusted")
    d = draft()
    accept(owner, scripted, d)
    for code in ("", d["hash"][:5], "ffffff" if d["hash"][0] != "f" else "000000"):
        with pytest.raises(ValueError):
            core.owner_decide(owner, d["id"], code, "approved")
    core.owner_decide(owner, d["id"], d["hash"][:8], "approved")
    with pytest.raises(ValueError):
        core.owner_decide(owner, d["id"], d["hash"][:8], "rejected")
    d2 = draft()
    accept(owner, scripted, d2)
    with sqlite3.connect(owner.db_path) as db:
        db.execute("update agreements set expires='2020-01-01T00:00:00+00:00' where id=?", (d2["id"],))
    with pytest.raises(ValueError):
        core.owner_decide(owner, d2["id"], d2["hash"][:8], "approved")


def test_peer_cannot_touch_another_peers_agreement_or_talk(owner, scripted):
    owner.pair("p", "trusted")
    owner.pair("q", "trusted")
    d = draft()
    accept(owner, scripted, d)
    msg = {"type": "decision", "decision": "approved", "id": d["id"], "hash": d["hash"]}
    with pytest.raises(core.Refused):
        core.handle_decision(owner, owner.peer("q"), msg)
    with pytest.raises(core.Refused):
        core.handle_talk(owner, owner.peer("q"), "c-p", "hi")
    core.handle_decision(owner, owner.peer("p"), msg)
    a = owner.agreement(d["id"])
    assert (a["mine"], a["theirs"]) == ("pending", "approved")


def test_limits(owner, scripted, monkeypatch):
    owner.pair("p", "trusted")
    for _ in range(core.MAX_TURNS):
        core.handle_talk(owner, owner.peer("p"), "c1", "hi")
    with pytest.raises(core.Refused, match="turn limit"):
        core.handle_talk(owner, owner.peer("p"), "c1", "hi")
    monkeypatch.setattr(core, "MAX_INBOUND_PER_DAY", core.MAX_TURNS)
    with pytest.raises(core.Refused, match="daily"):
        core.handle_talk(owner, owner.peer("p"), "c2", "hi")


def test_owner_answer_reaches_the_conversation(owner, scripted):
    owner.pair("p", "trusted")
    scripted[1].append({"action": "ask_owner", "question": "ใช้ Zoom ได้ไหม"})
    core.handle_talk(owner, owner.peer("p"), "c1", "hi")
    owner.answer(owner.open_questions()[0]["id"], "ใช้ Meet")
    core.handle_talk(owner, owner.peer("p"), "c1", "ว่าไง")
    assert "ใช้ Meet" in scripted[0][-1]


# over real HTTP -----------------------------------------------------------------

@pytest.fixture
def pair(tmp_path, scripted):
    a, b = make(tmp_path, "a"), make(tmp_path, "b")
    token = b.pair("a", "trusted")
    url, server = cli.serve_in_thread(b)
    a.pair("b", "trusted", url, token)
    yield a, b, url, token
    server.should_exit = True


def test_two_agents_full_cycle(pair, scripted):
    a, b, *_ = pair
    scripted[1].extend([{"reply": "เสนอ", "action": "propose", "title": "นัด", "terms": ["เสาร์ 14:00"]},
                        {"action": "accept_draft"}])
    ctx = str(uuid.uuid4())
    a.open_conv(ctx, "b", "initiator", "นัด")
    x = asyncio.run(wire.talk(a, "b", ctx, show=lambda *_: None))
    assert x["terms"] == b.agreement(x["id"])["terms"] and x["hash"] == b.agreement(x["id"])["hash"]
    x = asyncio.run(wire.sync(a, core.owner_decide(a, x["id"], x["hash"][:8], "approved")))
    assert core.state(x) == "รออีกฝ่ายอนุมัติ" and b.agreement(x["id"])["theirs"] == "approved"
    core.owner_decide(b, x["id"], x["hash"][:8], "approved")
    assert core.state(asyncio.run(wire.sync(a, x))) == "ตกลงแล้วทั้งสองฝ่าย"
    assert core.state(b.agreement(x["id"])) == "ตกลงแล้วทั้งสองฝ่าย"


def test_http_access(pair, scripted):
    a, b, url, token = pair
    card = httpx.get(url + "/.well-known/agent-card.json")
    assert card.status_code == 200 and EMAIL not in card.text
    body = {"jsonrpc": "2.0", "id": 1, "method": "SendMessage", "params": {}}
    for headers in ({}, {"Authorization": "Bearer wrong"}, {"Authorization": "Bearer"}):
        assert httpx.post(url + "/a2a", json=body, headers=headers).status_code == 401
    good = {"Authorization": f"Bearer {token}"}
    assert httpx.post(url + "/a2a", content=b"x" * (wire.MAX_BODY + 1), headers=good).status_code == 413
    b.unpair("a")
    assert httpx.post(url + "/a2a", json=body, headers=good).status_code == 401
    assert scripted[0] == []


def test_brain_failure_detail_stays_home(pair, monkeypatch):
    a, *_ = pair

    def boom(*_, **__):
        raise brain.BrainError("secret path /home/x")
    monkeypatch.setattr(brain, "claude", boom)
    text, data = asyncio.run(wire.send(a.peer("b"), "hi", None, "c9"))
    assert data["type"] == "refused" and "secret" not in text + json.dumps(data)


def test_plain_http_only_on_this_machine():
    wire.check_url("http://127.0.0.1:1")
    wire.check_url("https://x.example")
    for bad in ("http://x.example", "ftp://x", "file:///etc"):
        with pytest.raises(ValueError):
            wire.check_url(bad)


def test_claude_is_called_without_tools(monkeypatch):
    got = {}

    def run(cmd, **kw):
        got.update(cmd=cmd, **kw)
        return type("R", (), {"stdout": json.dumps({"structured_output": SAY}), "stderr": ""})
    monkeypatch.setattr(brain.shutil, "which", lambda _: "claude")
    monkeypatch.setattr(brain.subprocess, "run", run)
    brain.claude("s", "private text", {})
    cmd = got["cmd"]
    assert cmd[cmd.index("--tools") + 1] == "" and "--strict-mcp-config" in cmd
    assert "private text" not in " ".join(cmd) and got["input"] == "private text"
