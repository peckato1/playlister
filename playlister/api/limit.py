"""The requests with expensive queries: only a few of them at once, and the statistics kept for a while"""
import asyncio
import collections
import re
import time

import fastapi.responses

API = '/api/v1/'
# Those which are quick whatever the parameters; any other of the API is expensive, so that a new one is as well
CHEAP = re.compile(r'health|now|stations|(stations|interprets|tracks)/[^/]+|stations/[^/]+/now')
# Not the playlists, a new play is to be seen in them at once
CACHED = re.compile(r'stats/[^/]+|(stations|interprets|tracks)/[^/]+/(summary|plays-by-[a-z]+)')


class ResponseCache:
    """Responses by their URL for the seconds of ttl, the least recently used ones dropped above max_bytes"""

    def __init__(self, ttl: float, max_bytes: int):
        self.ttl = ttl
        self.max_bytes = max_bytes
        self.size = 0
        self._entries: collections.OrderedDict[tuple, tuple[float, list[dict], int]] = collections.OrderedDict()

    def get(self, key: tuple) -> list[dict] | None:
        if key not in self._entries:
            return None
        expires, messages, _ = self._entries[key]
        if time.monotonic() >= expires:
            self._remove(key)
            return None
        self._entries.move_to_end(key)
        return messages

    def put(self, key: tuple, messages: list[dict]):
        if self.ttl <= 0:
            return
        if key in self._entries:
            self._remove(key)
        size = sum(len(m.get('body', b'')) for m in messages) + len(key[1]) + 1000  # and about the objects around
        self._entries[key] = (time.monotonic() + self.ttl, messages, size)
        self.size += size
        while self.size > self.max_bytes:
            self._remove(next(iter(self._entries)))

    def _remove(self, key: tuple):
        self.size -= self._entries.pop(key)[2]


class ExpensiveRequestsMiddleware:
    """
    ASGI middleware: at most max_running expensive requests run at once. The others wait without holding a thread, so
    the cheap ones are answered meanwhile, and fail with 503 when their turn does not come in max_wait seconds, or at
    once when there are max_waiting of them already.
    """

    def __init__(self, app, max_running: int, cache_ttl: float, max_wait: float = 5, max_waiting: int = 100,
                 cache_bytes: int = 32 * 1024 * 1024):
        self.app = app
        self.max_wait = max_wait
        self.max_waiting = max_waiting
        self.waiting = 0
        self.running = asyncio.Semaphore(max_running)
        self.cache = ResponseCache(cache_ttl, cache_bytes)

    async def __call__(self, scope, receive, send):
        if scope['type'] != 'http' or scope['method'] != 'GET' or not scope['path'].startswith(API):
            return await self.app(scope, receive, send)
        resource = scope['path'].removeprefix(API)
        if CHEAP.fullmatch(resource):
            return await self.app(scope, receive, send)

        key = (scope['path'], scope.get('query_string', b'')) if CACHED.fullmatch(resource) else None
        if await self._send_cached(key, send):
            return

        if not await self._wait():
            response = fastapi.responses.JSONResponse(status_code=503, content={"detail": "Too many requests at once"},
                                                      headers={'Retry-After': '10'})
            return await response(scope, receive, send)
        try:
            # the same request could finish in the meantime
            if not await self._send_cached(key, send):
                await self._run(key, scope, receive, send)
        finally:
            self.running.release()

    async def _wait(self) -> bool:
        if self.running.locked() and self.waiting >= self.max_waiting:
            return False
        self.waiting += 1
        try:
            async with asyncio.timeout(self.max_wait):
                await self.running.acquire()
            return True
        except TimeoutError:
            return False
        finally:
            self.waiting -= 1

    async def _send_cached(self, key: tuple | None, send) -> bool:
        messages = self.cache.get(key) if key else None
        if messages is None:
            return False
        for message in messages:
            await send(message)
        return True

    async def _run(self, key: tuple | None, scope, receive, send):
        messages = []

        async def send_and_keep(message):
            if key:
                messages.append(message)
            await send(message)

        await self.app(scope, receive, send_and_keep)
        if messages and messages[0].get('status') == 200 and not messages[-1].get('more_body'):
            self.cache.put(key, messages)
