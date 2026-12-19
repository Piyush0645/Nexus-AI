
import time
from collections import defaultdict, deque
from threading import Lock

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse


class SecurityMiddleware(BaseHTTPMiddleware):

    RATE_LIMITS = {
        "/auth/login": 5,
        "/auth/register": 3,
        "/chat": 20,
        "/generate-image": 3,
        "/analyze-image": 5,
        "/upload-pdf": 3,
        "/ask-pdf": 15,
    }

    DEFAULT_LIMIT = 60
    WINDOW_SECONDS = 60
    MAX_BUCKETS = 10000

    def __init__(self, app):

        super().__init__(app)

        self.requests = defaultdict(deque)
        self.lock = Lock()
        self.last_cleanup = time.monotonic()


    def get_client_ip(self, request):

        if request.client:
            return request.client.host

        return "unknown"


    def get_rate_limit(self, path):

        return self.RATE_LIMITS.get(
            path,
            self.DEFAULT_LIMIT
        )


    def cleanup(self, now):

        if now - self.last_cleanup < 60:
            return

        expired_keys = []

        for key, timestamps in self.requests.items():

            while timestamps and (
                now - timestamps[0] >= self.WINDOW_SECONDS
            ):
                timestamps.popleft()

            if not timestamps:
                expired_keys.append(key)

        for key in expired_keys:
            del self.requests[key]

        self.last_cleanup = now


    def check_rate_limit(self, key, limit):

        now = time.monotonic()

        with self.lock:

            self.cleanup(now)

            if (
                key not in self.requests
                and len(self.requests) >= self.MAX_BUCKETS
            ):
                return False, 60

            timestamps = self.requests[key]

            while timestamps and (
                now - timestamps[0] >= self.WINDOW_SECONDS
            ):
                timestamps.popleft()

            if len(timestamps) >= limit:

                retry_after = max(
                    1,
                    int(
                        self.WINDOW_SECONDS
                        - (now - timestamps[0])
                    ) + 1
                )

                return False, retry_after

            timestamps.append(now)

            return True, 0


    def add_security_headers(self, response):

        response.headers["X-Content-Type-Options"] = "nosniff"

        response.headers["X-Frame-Options"] = "DENY"

        response.headers["Referrer-Policy"] = "no-referrer"

        return response


    async def dispatch(self, request, call_next):

        path = request.url.path.rstrip("/") or "/"

        # Allow CORS preflight and health checks
        if (
            request.method == "OPTIONS"
            or path in ["/", "/health"]
        ):

            response = await call_next(request)

            return self.add_security_headers(response)


        client_ip = self.get_client_ip(request)

        limit = self.get_rate_limit(path)

        # Group unspecified endpoints into one bucket
        bucket = (
            path
            if path in self.RATE_LIMITS
            else "general"
        )

        key = (client_ip, bucket)

        allowed, retry_after = self.check_rate_limit(
            key,
            limit
        )

        if not allowed:

            response = JSONResponse(
                status_code=429,
                content={
                    "detail": (
                        "Too many requests. "
                        "Please try again later."
                    ),
                    "retry_after": retry_after
                },
                headers={
                    "Retry-After": str(retry_after)
                }
            )

            return self.add_security_headers(response)


        response = await call_next(request)

        return self.add_security_headers(response)
