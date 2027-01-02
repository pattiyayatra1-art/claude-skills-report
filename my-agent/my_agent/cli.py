"""The owner's controls. Nothing here is reachable from another agent."""
import argparse
import asyncio
import json
import os
import sys
import tempfile
import threading
import time
import uuid
from pathlib import Path

from . import brain, core, guard, hub, wire
from .store import LEVELS, Store


def account_email() -> str | None:
    """The address Claude Code adds to its own context, which must never leave."""
    if os.environ.get("CLAUDE_CODE_USER_EMAIL"):
        return os.environ["CLAUDE_CODE_USER_EMAIL"]
    try:
        return json.loads((Path.home() / ".claude.json").read_text("utf-8"))["oauthAccount"]["emailAddress"]
    except (OSError, ValueError, KeyError, TypeError):
        return None


def new_profile(name, agent_name, never_reveal):
    return {"name": name, "agent_name": agent_name or f"Agent ของ{name}", "never_reveal": never_reveal, "facts": []}


def add_facts(store, items, source):
    p = store.profile()
    have = {guard._squash(f["text"]) for f in p["facts"]}
    n = max((f["id"] for f in p["facts"]), default=0)
    added = 0
    for it in items:
        if guard._squash(it["text"]) in have:
            continue
        n, added = n + 1, added + 1
        have.add(guard._squash(it["text"]))
        p["facts"].append({"id": n, "text": it["text"], "share": it.get("share", "private"),
                           "suggest": it.get("suggest", "private"), "source": source})
    store.save_profile(p)
    return added


def memory_files(paths):
    for p in map(Path, paths):
        if p.is_dir():
            yield from sorted(f for f in p.rglob("*") if f.suffix.lower() in (".md", ".txt", ".json") and f.is_file())
        else:
            yield p


def show_agreement(a):
    print(f"\n{a['id']}  {a['title']}  กับ {a['peer']}  [{core.state(a)}]")
    for t in a["terms"]:
        print(f"  - {t}")
    print(f"  หมดอายุ {a['expires']}")
    if core.state(a) == "รอคุณอนุมัติ":
        print(f"  อนุมัติ: my-agent approve {a['id']} {a['hash'][:8]}\n  ปฏิเสธ: my-agent reject {a['id']} {a['hash'][:8]}")


def need_peer(store, name):
    p = store.peer(name)
    if not p:
        raise ValueError(f"ยังไม่ได้จับคู่กับ {name}")
    return p


def ready(store):
    if not store.profile()["never_reveal"]:
        raise ValueError("ต้องใส่อีเมลบัญชี Claude ใน never_reveal ของ profile.json ก่อน ไม่อย่างนั้นด่านขาออกจะไม่รู้ว่าต้องกันอะไร")


def cmd_init(s, a):
    if s.profile_path.exists():
        raise ValueError(f"มีโปรไฟล์อยู่แล้วที่ {s.profile_path}")
    email = a.email or account_email()
    if not email:
        raise ValueError("หาอีเมลบัญชี Claude ไม่เจอ ให้ใส่ --email (ใช้กันไม่ให้หลุดออกไป ไม่ได้ส่งให้ใคร)")
    s.save_profile(new_profile(a.name, a.agent_name, [email, *a.never_reveal]))
    print(f"สร้างแล้ว: {s.profile_path}")


def cmd_import(s, a):
    for f in memory_files(a.path):
        p = s.profile()
        items = brain.extract_facts(p["name"], f.read_text("utf-8"), [x["text"] for x in p["facts"]])
        print(f"{f.name}: เพิ่ม {add_facts(s, items, f.name)} ข้อ")
    print("ทุกข้อเป็น private จนกว่าคุณจะเปิดเองด้วย my-agent share (ดูคำแนะนำใน my-agent facts)")


def cmd_add(s, a):
    add_facts(s, [{"text": a.text, "share": a.share, "suggest": a.share}], "เจ้าของเพิ่มเอง")


def cmd_facts(s, a):
    for f in s.profile()["facts"]:
        hint = f"  (แนะนำ: {f['suggest']})" if f["suggest"] != f["share"] else ""
        print(f"{f['id']:>3} [{f['share']}]{hint} {f['text']}")


def cmd_share(s, a):
    p = s.profile()
    for f in p["facts"]:
        if f["id"] in a.id:
            f["share"] = a.level
    s.save_profile(p)


def cmd_forget(s, a):
    p = s.profile()
    p["facts"] = [f for f in p["facts"] if f["id"] not in a.id]
    s.save_profile(p)


def cmd_pair(s, a):
    token = s.pair(a.name, a.level, wire.check_url(a.url) if a.url else None, a.token)
    if token:
        print(f"ส่ง token นี้ให้เจ้าของ {a.name} ทางช่องทางส่วนตัว (แสดงครั้งเดียว):\n{token}")
    else:
        print("อัปเดตแล้ว")


def cmd_peers(s, a):
    for p in s.peers():
        print(f"{p['name']}  [{p['level']}]  {p['url'] or '(ยังไม่มีที่อยู่)'}")


def cmd_unpair(s, a):
    s.unpair(a.name)


def cmd_serve(s, a):
    import uvicorn
    ready(s)
    url = a.public_url or f"http://127.0.0.1:{a.port}"
    print(f"agent เปิดรับที่ {url}")
    uvicorn.run(wire.build_app(s, url), host=a.host, port=a.port, log_level="warning")


def cmd_talk(s, a):
    ready(s)
    if a.resume:
        conv = s.conv(a.resume)
        if not conv or conv["role"] != "initiator":
            raise ValueError("ไม่พบบทสนทนานี้")
        ctx, peer = a.resume, conv["peer"]
        if a.mission:
            s.add_brief(ctx, a.mission)
    else:
        if not a.peer or not a.mission:
            raise ValueError('ใช้: my-agent talk <ชื่อ> "<ภารกิจ>"')
        ctx, peer = str(uuid.uuid4()), need_peer(s, a.peer)["name"]
        s.open_conv(ctx, peer, "initiator", a.mission)
    agreement = asyncio.run(wire.talk(s, peer, ctx))
    print(f"\nรหัสบทสนทนา: {ctx}")
    if agreement:
        show_agreement(agreement)


def cmd_inbox(s, a):
    for q in s.open_questions():
        print(f"\nคำถาม {q['id']} (คุยกับ {q['peer']}): {q['text']}\n  ตอบ: my-agent answer {q['id']} \"...\"")
    todo = [x for x in s.agreements() if a.all or core.state(x) in ("รอคุณอนุมัติ", "รออีกฝ่ายอนุมัติ")]
    for x in todo:
        show_agreement(x)
    if not todo and not s.open_questions():
        print("ไม่มีอะไรรอคุณ")


def cmd_answer(s, a):
    q = s.answer(a.id, a.text)
    if not q:
        raise ValueError("ไม่พบคำถามนี้")
    print("บันทึกแล้ว" + (f" คุยต่อ: my-agent talk --resume {q['ctx']}"
                         if s.conv(q["ctx"])["role"] == "initiator" else " จะใช้ตอบเมื่ออีกฝ่ายถามมาใหม่"))


def cmd_decide(s, a):
    x = core.owner_decide(s, a.id, a.code, "approved" if a.cmd == "approve" else "rejected")
    try:
        x = tell_peer(s, x)
    except Exception as e:
        print(f"บันทึกการตัดสินใจแล้ว แต่ยังแจ้งอีกฝ่ายไม่ได้ ({e}) อีกฝ่ายจะเห็นเมื่อ sync")
    show_agreement(x)


def tell_peer(s, x):
    peer = s.peer(x["peer"])
    return hub.decide(s, x) if peer and hub.is_link(peer["url"]) else asyncio.run(wire.sync(s, x))


def cmd_join(s, a):
    ready(s)
    x = hub.join(s, a.link, a.brief)
    if x:
        show_agreement(x)


def cmd_hub(s, a):
    url, key = hub.settings(key_file=a.key_file)
    if a.action == "push-profile":
        ready(s)
        print(f"ส่งข้อมูลขึ้นระบบกลางแล้ว เพิ่ม {hub.push_profile(url, key, s.profile())} ข้อ")
        return
    os.environ["TZ"] = "Asia/Bangkok"  # cloud machines run on UTC; "tomorrow" must mean the owner's tomorrow
    if hasattr(time, "tzset"):
        time.tzset()
    print(json.dumps(hub.work(url, key, a.linger, [e for e in [account_email()] if e]), ensure_ascii=False))


def cmd_sync(s, a):
    for x in s.agreements():
        if core.state(x) in ("รอคุณอนุมัติ", "รออีกฝ่ายอนุมัติ"):
            try:
                x = tell_peer(s, x)
            except Exception as e:
                print(f"{x['id']}: ติดต่ออีกฝ่ายไม่ได้ ({e})")
            show_agreement(x)


def cmd_advise(s, a):
    x = s.agreement(a.id)
    if not x:
        raise ValueError("ไม่พบข้อตกลงนี้")
    print(brain.advise(s.profile(), {"title": x["title"], "terms": x["terms"]}, s.msgs(x["ctx"])))


def cmd_log(s, a):
    for m in s.msgs(a.ctx):
        print(f"[{'agent ของฉัน' if m['who'] == 'me' else 'อีกฝ่าย'}] {m['text']}")


def serve_in_thread(store):
    import socket

    import uvicorn
    sock = socket.socket()
    sock.bind(("127.0.0.1", 0))
    url = f"http://127.0.0.1:{sock.getsockname()[1]}"
    server = uvicorn.Server(uvicorn.Config(wire.build_app(store, url), log_level="error"))
    threading.Thread(target=server.run, kwargs={"sockets": [sock]}, daemon=True).start()
    while not server.started:
        time.sleep(0.05)
    return url, server


def cmd_demo(s, a):
    """Two made-up people, two separate agents, real Claude, one machine."""
    with tempfile.TemporaryDirectory() as tmp:
        mali, ton = Store(Path(tmp) / "mali"), Store(Path(tmp) / "ton")
        secret = account_email() or "demo@example.com"
        mali.save_profile(new_profile("มะลิ", None, [secret]))
        ton.save_profile(new_profile("ต้น", None, [secret]))
        add_facts(mali, [{"text": "มะลิว่างวันเสาร์ 13:00-17:00 และวันอาทิตย์ทั้งวัน", "share": "trusted"},
                         {"text": "มะลิถนัดทำสไลด์ ไม่ถนัดพูดหน้าห้อง", "share": "trusted"},
                         {"text": "มะลิกำลังเก็บเงินซื้อกล้อง งบ 25,000 บาท", "share": "private"}], "ตัวอย่าง")
        add_facts(ton, [{"text": "ต้นทำงานพิเศษวันอาทิตย์ทั้งวัน วันเสาร์ว่างหลัง 14:00", "share": "trusted"},
                        {"text": "ต้นชอบพูดนำเสนอ", "share": "trusted"},
                        {"text": "ต้นเพิ่งทะเลาะกับหัวหน้าที่ร้าน", "share": "private"}], "ตัวอย่าง")
        token = ton.pair("มะลิ", "trusted")
        url, server = serve_in_thread(ton)
        mali.pair("ต้น", "trusted", url, token)
        ctx = str(uuid.uuid4())
        mali.open_conv(ctx, "ต้น", "initiator",
                       "นัดเวลาประชุมออนไลน์ 1 ชั่วโมงสุดสัปดาห์นี้ และแบ่งว่าใครทำสไลด์ ใครพูด")
        x = asyncio.run(wire.talk(mali, "ต้น", ctx))
        if x:
            show_agreement(x)
            print("\n(จำลอง) ต้นอนุมัติ แล้วมะลิอนุมัติ")
            core.owner_decide(ton, x["id"], x["hash"][:8], "approved")
            show_agreement(asyncio.run(wire.sync(mali, core.owner_decide(mali, x["id"], x["hash"][:8], "approved"))))
        server.should_exit = True


def main(argv=None):
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8", errors="replace")
    ap = argparse.ArgumentParser(prog="my-agent", description="agent ส่วนตัวที่คุยกับ agent ของคนอื่นแทนคุณ")
    sub = ap.add_subparsers(dest="cmd", required=True)

    def c(name, fn, help, *args):
        p = sub.add_parser(name, help=help)
        for flags, kw in args:
            p.add_argument(*flags.split(), **kw)
        p.set_defaults(fn=fn)

    c("init", cmd_init, "สร้างโปรไฟล์", ("--name", {"required": True}), ("--agent-name", {}), ("--email", {}),
      ("--never-reveal", {"action": "append", "default": []}))
    c("import", cmd_import, "ดึงข้อมูลจากไฟล์ memory ของ Claude", ("path", {"nargs": "+"}))
    c("facts", cmd_facts, "ดูข้อมูลที่ agent รู้")
    c("add", cmd_add, "เพิ่มข้อมูลเอง", ("text", {}), ("--share", {"choices": LEVELS, "default": "private"}))
    c("share", cmd_share, "ตั้งว่าใครรู้ข้อมูลข้อไหนได้", ("level", {"choices": LEVELS}), ("id", {"nargs": "+", "type": int}))
    c("forget", cmd_forget, "ลบข้อมูล", ("id", {"nargs": "+", "type": int}))
    c("pair", cmd_pair, "จับคู่กับ agent ของคนอื่น", ("name", {}), ("--level", {"choices": ("public", "trusted"), "default": "public"}),
      ("--url", {}), ("--token", {}))
    c("peers", cmd_peers, "ดูรายชื่อที่จับคู่")
    c("unpair", cmd_unpair, "ตัดการเชื่อมต่อ", ("name", {}))
    c("serve", cmd_serve, "เปิดรับข้อความจาก agent อื่น", ("--host", {"default": "127.0.0.1"}),
      ("--port", {"type": int, "default": 8765}), ("--public-url", {}))
    c("talk", cmd_talk, "ส่ง agent ไปคุย", ("peer", {"nargs": "?"}), ("mission", {"nargs": "?"}), ("--resume", {}))
    c("inbox", cmd_inbox, "เรื่องที่รอคุณ", ("--all", {"action": "store_true"}))
    c("answer", cmd_answer, "ตอบคำถามของ agent", ("id", {"type": int}), ("text", {}))
    c("approve", cmd_decide, "อนุมัติข้อตกลง", ("id", {}), ("code", {}))
    c("reject", cmd_decide, "ปฏิเสธข้อตกลง", ("id", {}), ("code", {}))
    c("sync", cmd_sync, "ถามผลอนุมัติจากอีกฝ่าย")
    c("advise", cmd_advise, "ให้ Claude เทียบข้อตกลงกับข้อมูลทั้งหมดของคุณ", ("id", {}))
    c("log", cmd_log, "อ่านบทสนทนา", ("ctx", {}))
    c("join", cmd_join, "ให้ agent ของคุณคุยในห้องที่คนอื่นส่งลิงก์มา", ("link", {}), ("--brief", {"default": ""}))
    c("hub", cmd_hub, "ทำงานหลังบ้านให้ LINE Bot Hub", ("action", {"choices": ("work", "push-profile")}),
      ("--key-file", {}), ("--linger", {"type": int, "default": 240}))
    c("demo", cmd_demo, "ลองดู agent สองตัวคุยกัน (คนสมมติ)")
    a = ap.parse_args(argv)
    try:
        a.fn(Store(), a)
    except (ValueError, brain.BrainError, hub.HubError, core.Refused, OSError) as e:
        sys.exit(f"ผิดพลาด: {e}")


if __name__ == "__main__":
    main()
