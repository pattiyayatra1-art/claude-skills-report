"""A2A v1.0 server and client, on the official SDK."""
import asyncio
import logging
import uuid
from urllib.parse import urlparse

import httpx
from a2a.client import ClientConfig, create_client
from a2a.server.agent_execution import AgentExecutor
from a2a.server.request_handlers import DefaultRequestHandler
from a2a.server.routes import create_agent_card_routes, create_jsonrpc_routes
from a2a.server.tasks import InMemoryTaskStore
from a2a.types import (AgentCapabilities, AgentCard, AgentExtension, AgentInterface, AgentSkill,
                       HTTPAuthSecurityScheme, Message, Part, Role, SecurityRequirement, SecurityScheme,
                       SendMessageRequest, StringList)
from google.protobuf.json_format import MessageToDict, ParseDict
from google.protobuf.struct_pb2 import Value
from starlette.applications import Starlette
from starlette.authentication import SimpleUser
from starlette.responses import JSONResponse

from . import brain, core, guard
from .store import Store

log = logging.getLogger("my_agent")
EXTENSION = "urn:my-agent:agreement:v1"
MAX_BODY = 64 * 1024


def make_message(text, data=None, ctx=None, role=Role.ROLE_AGENT) -> Message:
    parts = [Part(text=text)] if text else []
    if data:
        parts.append(Part(data=ParseDict(data, Value()), media_type="application/json"))
    return Message(message_id=str(uuid.uuid4()), context_id=ctx or "", role=role, parts=parts,
                   extensions=[EXTENSION] if data else [])


def read_message(m: Message) -> tuple[str, dict]:
    text = "\n".join(p.text for p in m.parts if p.WhichOneof("content") == "text")
    datas = [MessageToDict(p.data) for p in m.parts if p.WhichOneof("content") == "data"]
    return text, next((d for d in datas if isinstance(d, dict) and "type" in d), {})


def card(profile, url) -> AgentCard:
    """Public to anyone who asks, so it holds only the agent's name and what it can do."""
    return AgentCard(
        name=profile["agent_name"], version="0.1.0",
        description="Personal AI agent. Arranges things on its owner's behalf; the owner approves every agreement.",
        supported_interfaces=[AgentInterface(url=url.rstrip("/") + "/a2a", protocol_binding="JSONRPC",
                                             protocol_version="1.0")],
        capabilities=AgentCapabilities(streaming=False, push_notifications=False, extensions=[
            AgentExtension(uri=EXTENSION, description="Draft agreements that both owners approve", required=False)]),
        default_input_modes=["text/plain", "application/json"],
        default_output_modes=["text/plain", "application/json"],
        skills=[AgentSkill(id="arrange", name="Arrange with my owner", tags=["scheduling", "coordination"],
                           description="Discuss appointments, shared work and requests, and draft an agreement.")],
        security_schemes={"bearer": SecurityScheme(
            http_auth_security_scheme=HTTPAuthSecurityScheme(scheme="Bearer"))},
        security_requirements=[SecurityRequirement(schemes={"bearer": StringList()})])


class Executor(AgentExecutor):
    def __init__(self, store: Store):
        self.store, self.lock = store, asyncio.Lock()

    async def execute(self, context, event_queue):
        # Look the peer up again: it may have been unpaired since the request arrived.
        peer = self.store.peer(context.call_context.user.user_name)
        text, data = read_message(context.message)
        ctx = context.context_id
        try:
            if not peer:
                raise core.Refused("not paired")
            if data.get("type") in ("decision", "status"):
                reply, out = "", core.handle_decision(self.store, peer, data)
            else:
                draft = data.get("draft") if data.get("type") == "draft" else None
                async with self.lock:
                    reply, out = await asyncio.to_thread(core.handle_talk, self.store, peer, ctx, text, draft)
        except core.Refused as e:
            reply, out = f"ไม่สามารถดำเนินการได้: {e}", {"type": "refused", "reason": str(e)}
        except brain.BrainError as e:
            log.error("brain: %s", e)  # details stay on the owner's side
            reply, out = "ตอนนี้ agent ยังตอบไม่ได้ ลองใหม่ภายหลัง", {"type": "refused", "reason": "unavailable"}
        await event_queue.enqueue_event(make_message(reply, out, ctx))

    async def cancel(self, context, event_queue):
        raise NotImplementedError


class PeerAuth:
    """Only paired agents get past the public card."""

    def __init__(self, app, store: Store):
        self.app, self.store = app, store

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope["path"] == "/.well-known/agent-card.json":
            return await self.app(scope, receive, send)
        headers = {k.lower(): v.decode("latin-1") for k, v in scope["headers"]}
        kind, _, token = headers.get(b"authorization", "").partition(" ")
        peer = self.store.peer_by_token(token) if kind.lower() == "bearer" and token else None
        if not peer:
            r = JSONResponse({"error": "unauthorized"}, 401, {"WWW-Authenticate": "Bearer"})
            return await r(scope, receive, send)
        length = headers.get(b"content-length", "")
        if not length.isdigit() or int(length) > MAX_BODY:
            return await JSONResponse({"error": "too large"}, 413)(scope, receive, send)
        scope["user"] = SimpleUser(peer["name"])
        await self.app(scope, receive, send)


def build_app(store: Store, url: str):
    c = card(store.profile(), url)
    handler = DefaultRequestHandler(agent_executor=Executor(store), task_store=InMemoryTaskStore(), agent_card=c)
    return PeerAuth(Starlette(routes=[*create_agent_card_routes(c), *create_jsonrpc_routes(handler, "/a2a")]), store)


def check_url(url: str) -> str:
    u = urlparse(url)
    if u.scheme == "https" or (u.scheme == "http" and u.hostname in ("127.0.0.1", "localhost", "::1")):
        return url.rstrip("/")
    raise ValueError("ที่อยู่ agent ต้องเป็น https (ยกเว้นในเครื่องตัวเอง)")


async def send(peer: dict, text, data=None, ctx=None) -> tuple[str, dict]:
    """One message to a peer's agent; returns its reply."""
    if not peer["url"] or not peer["token_out"]:
        raise ValueError(f"ยังไม่มีที่อยู่หรือ token ของ {peer['name']}")
    headers = {"Authorization": f"Bearer {peer['token_out']}"}
    async with httpx.AsyncClient(headers=headers, timeout=240) as http:
        client = await create_client(check_url(peer["url"]), ClientConfig(streaming=False, httpx_client=http))
        request = SendMessageRequest(message=make_message(text, data, ctx, Role.ROLE_USER))
        async for event in client.send_message(request):
            if event.HasField("message"):
                return read_message(event.message)
            if event.HasField("task"):  # other vendors' agents may answer with a task
                t = event.task
                parts = [p for a in t.artifacts for p in a.parts] or list(t.status.message.parts)
                return read_message(Message(parts=parts))
    raise ValueError("อีกฝ่ายไม่ตอบกลับ")


async def talk(store: Store, peer_name: str, ctx: str, show=print) -> dict | None:
    """Our agent leads a conversation until a draft is agreed, it needs the owner, or it ends."""
    peer = store.peer(peer_name)
    while True:
        conv = store.conv(ctx)
        if sum(m["who"] == "me" for m in store.msgs(ctx)) >= core.MAX_TURNS:
            show("หยุด: คุยครบจำนวนรอบที่กำหนดแล้ว")
            return None
        out = await asyncio.to_thread(core.think, store, conv)
        if out["action"] == "ask_owner":
            show("หยุดรอคุณ: " + store.open_questions()[-1]["text"])
            return None
        draft, text = None, out["reply"]
        if out["action"] == "propose" and out["terms"]:
            draft = store.draft(out["title"] or "ข้อตกลง", out["terms"])
            text += "\n\nร่างข้อตกลง: " + draft["title"] + "".join(f"\n- {t}" for t in draft["terms"])
        show(f"[agent ของฉัน] {text}")
        reply, data = await send(peer, text, {"type": "draft", "draft": draft} if draft else None, ctx)
        # Saved only after delivery, so a failed send can simply be continued.
        store.add_msg(ctx, "me", text)
        reply = guard.clean_inbound(reply)
        store.add_msg(ctx, "them", reply)
        show(f"[{peer_name}] {reply}")
        if data.get("type") == "refused":
            return None
        if draft and data.get("type") == "draft_accepted" and data.get("hash") == draft["hash"]:
            store.save_agreement(draft, ctx, peer_name)
            return store.agreement(draft["id"])
        if out["action"] == "end":
            return None


async def sync(store: Store, a: dict) -> dict:
    """Tell the peer our owner's decision and learn theirs."""
    data = {"id": a["id"], "hash": a["hash"]}
    data |= {"type": "status"} if a["mine"] == "pending" else {"type": "decision", "decision": a["mine"]}
    _, got = await send(store.peer(a["peer"]), "", data, a["ctx"])
    if got.get("type") == "status" and got.get("hash") == a["hash"] and got.get("decision") in ("approved", "rejected"):
        store.decide(a["id"], "theirs", got["decision"])
    return store.agreement(a["id"])
