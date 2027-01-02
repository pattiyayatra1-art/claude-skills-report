"""The cloud worker and the join side, against the real Apps Script code running on mocks (needs node)."""
import shutil
import socket
import subprocess
from pathlib import Path

import httpx
import pytest

from my_agent import brain, cli, core, hub
from my_agent.store import Store, agreement_hash
from test_agent import EMAIL, SAY, make, scripted  # noqa: F401

KEY = "k" * 43
APPS = Path(__file__).parents[2] / "line-bot-agents" / "apps-script"
DRAFT = {"reply": "สรุปตามนี้ครับ", "action": "propose", "title": "ประชุม", "terms": ["เสาร์ 14:00", "ออนไลน์"]}
pytestmark = pytest.mark.skipif(not shutil.which("node") or not APPS.exists(), reason="needs node and line-bot-agents")


class Line:
    def __init__(self, url):
        self.url, self.base = url, url.removesuffix("/exec")

    def say(self, text):
        return httpx.post(self.base + "/line", json={"text": text}).json()[0]["text"]

    def press(self, card, label):
        data = next(b["action"]["data"] for b in card["contents"]["footer"]["contents"] if b["action"]["label"] == label)
        return httpx.post(self.base + "/line", json={"data": data}).json()[0]["text"]

    def cards(self):
        return [m[0] for m in httpx.get(self.base + "/line").json()]

    def room(self, text="agent ต้น: นัดประชุม งบลับไม่เกิน 500"):
        return next(w for w in self.say(text).split() if "room=" in w)

    def work(self, **kw):
        return hub.work(self.url, KEY, 0, sleep=lambda s: None, **kw)


@pytest.fixture
def line():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        port = s.getsockname()[1]
    p = subprocess.Popen(["node", "tests/devserver.js", str(port)], cwd=APPS, stdout=subprocess.PIPE, text=True,
                         env={"PATH": str(Path(shutil.which("node")).parent), "DEV_HUB_KEY": KEY})
    assert p.stdout.readline().startswith("url=")
    yield Line(f"http://127.0.0.1:{port}/exec")
    p.kill()


@pytest.fixture
def me(tmp_path, line):
    s = make(tmp_path, "วา", [{"text": "ว่างวันเสาร์", "share": "trusted"}, {"text": "เงินเก็บเป็นความลับ"}])
    hub.push_profile(line.url, KEY, s.profile())
    return s


def test_hash_matches_apps_script():
    a = {"id": "1a2b3c4d", "title": 'นัด "กลุ่ม"', "terms": ["เสาร์ 14:00\nออนไลน์", "a/b <x>"],
         "expires": "2027-01-05T10:00:00+07:00"}
    assert agreement_hash(a) in (APPS / "tests" / "agent.test.js").read_text("utf-8")


def test_two_agents_agree_and_both_owners_approve(line, me, tmp_path, scripted, monkeypatch):  # noqa: F811
    seen, queue = scripted
    friend = make(tmp_path, "ต้น", [{"text": "ต้นว่างเสาร์บ่าย", "share": "trusted"}])
    link = line.room()
    monkeypatch.setattr(brain, "conflict", lambda *a: "")
    queue.append(DRAFT)
    assert line.work() == {"replies": 1, "failed": 0}
    queue.append({"action": "accept_draft"})
    a = hub.join(friend, link, show=lambda s: None)
    assert a["terms"] == DRAFT["terms"] and line.cards() == []  # an agent's yes is not its owner's yes
    a = cli.tell_peer(friend, core.owner_decide(friend, a["id"], a["hash"][:8], "approved"))
    assert core.state(a) == "รออีกฝ่ายอนุมัติ"
    assert "อนุมัติแล้ว" in line.press(line.cards()[-1], "อนุมัติ")
    assert core.state(cli.tell_peer(friend, a)) == "ตกลงแล้วทั้งสองฝ่าย"
    assert "เงินเก็บ" not in "".join(seen) and EMAIL not in "".join(seen)
    assert "ต้นว่างเสาร์บ่าย" not in seen[0]


def test_question_goes_to_line_with_a_private_suggestion(line, me, scripted, monkeypatch):  # noqa: F811
    seen, queue = scripted
    told = []
    monkeypatch.setattr(brain, "suggest", lambda name, facts, brief, q: told.append(facts) or "เสาร์ก็ได้")
    link = line.room()
    queue.append({"reply": "ขอถามก่อนครับ", "action": "ask_owner", "question": "วันไหนดี"})
    line.work()
    assert told == [["ว่างวันเสาร์", "เงินเก็บเป็นความลับ"]]  # the guard list is not material for answers
    line.press(line.cards()[-1], "ใช้คำตอบนี้")
    line.work()
    assert "เสาร์ก็ได้" in seen[-1] and "เงินเก็บ" not in "".join(seen)
    base, token = hub.parse_link(link)
    shown = httpx.post(base, params={"room": token}, json={"op": "get"}, follow_redirects=True).text
    assert "วันไหนดี" not in shown and "500" not in shown


def test_guard_stops_the_account_email(line, me, scripted):  # noqa: F811
    seen, queue = scripted
    link = line.room()
    queue.append({"reply": f"ติดต่อ {EMAIL} ได้เลย"})
    line.work()
    base, token = hub.parse_link(link)
    shown = httpx.post(base, params={"room": token}, json={"op": "get"}, follow_redirects=True).text
    assert EMAIL not in shown and core.HOLD in shown


def test_no_guard_list_means_no_reply(line, scripted):  # noqa: F811
    line.room()
    assert line.work() == {"replies": 0, "failed": 3}
    assert "3 ครั้ง" in line.cards()[-1]["text"]


def test_brain_failure_and_bad_draft_are_reported_not_looped(line, me, monkeypatch):
    line.room()
    monkeypatch.setattr(brain, "conflict", lambda *a: "")
    monkeypatch.setattr(brain, "claude", lambda *a, **k: SAY | {"reply": "x", "action": "propose", "title": "t", "terms": ["y"] * 16})
    assert line.work()["failed"] == 3


def test_network_trouble_is_retried_and_never_prints_the_link(line, me, scripted):  # noqa: F811
    line.room()
    fails = iter([True, False, True] + [False] * 50)

    def flaky(request):
        if request.method == "POST" and next(fails):
            raise httpx.ConnectError("boom", request=request)
    http = httpx.Client(event_hooks={"request": [flaky]}, timeout=20)
    assert line.work(http=http)["replies"] == 1
    with pytest.raises(hub.HubError) as e:
        hub.post(httpx.Client(), "http://127.0.0.1:9/exec", {"room": "secrettoken"}, {})
    assert "secrettoken" not in str(e.value)


def test_wrong_key_and_wrong_link(line, tmp_path):
    with pytest.raises(hub.HubError):
        hub.work(line.url, "z" * 43, 0, sleep=lambda s: None)
    for bad in ("http://evil.test/exec?room=" + "a" * 64, "https://x.test/exec?room=short", "file:///etc/passwd"):
        with pytest.raises(ValueError):
            hub.parse_link(bad)


def test_time_limit_hands_over(line, me, scripted):  # noqa: F811
    line.room()
    ticks = iter(range(0, 10**6, 200))
    out = line.work(clock=lambda: next(ticks))
    assert out["more"] is True
    assert line.work()["failed"] == 0  # the lease was given back


def test_stray_japanese_letters_are_written_again(line, me, scripted):  # noqa: F811
    seen, queue = scripted
    link = line.room()
    queue += [{"reply": "ผมเป็นเอージェนต์ของวา"}, {"reply": "ผมเป็น agent ของวา"}]
    line.work()
    base, token = hub.parse_link(link)
    shown = httpx.post(base, params={"room": token}, json={"op": "get"}, follow_redirects=True).text
    assert "ผมเป็น agent ของวา" in shown and "ージ" not in shown
