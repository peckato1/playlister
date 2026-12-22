"""Slow requests in the log, to find the queries to make faster before they reach the deadline"""
import time

from loguru import logger

SLOW = 1.0  # seconds


class SlowRequestLogMiddleware:
    """ASGI middleware: a warning of each HTTP request which took longer than SLOW, with its URL, status and time"""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope['type'] != 'http':
            return await self.app(scope, receive, send)
        start = time.monotonic()
        status = None

        async def send_status(message):
            nonlocal status
            if message['type'] == 'http.response.start':
                status = message['status']
            await send(message)

        try:
            await self.app(scope, receive, send_status)
        finally:
            elapsed = time.monotonic() - start
            if elapsed > SLOW:
                query = scope.get('query_string', b'').decode('latin-1')
                url = scope['path'] + (f'?{query}' if query else '')
                logger.warning(f'Slow request: {scope["method"]} {url} {status or "no response"} in {elapsed:.1f} s')
