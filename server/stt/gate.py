# Mọi yêu cầu phải kèm đúng STT_KEY, trừ /healthz. Để trống STT_KEY thì không hỏi key.
import hmac
import os

from parakeet_service.main import app as parakeet

KEY = os.getenv("STT_KEY", "").strip()
WANT = f"Bearer {KEY}".encode()


async def app(scope, receive, send):
    if KEY and scope["type"] != "lifespan" and scope.get("path") != "/healthz":
        got = dict(scope.get("headers") or []).get(b"authorization", b"")
        if not hmac.compare_digest(got, WANT):
            if scope["type"] == "http":
                await send({"type": "http.response.start", "status": 401, "headers": [(b"content-type", b"application/json")]})
                await send({"type": "http.response.body", "body": b'{"detail":"Invalid API key"}'})
            else:
                await send({"type": "websocket.close", "code": 1008})
            return
    await parakeet(scope, receive, send)
