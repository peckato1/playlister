"""The queries of a request interrupted when they take too long, so that a slow one does not hold a thread"""
import playlister.db


class QueryDeadlineMiddleware:
    """ASGI middleware: the queries of each HTTP request must finish in the seconds, see playlister.db.query_deadline"""

    def __init__(self, app, seconds: float):
        self.app = app
        self.seconds = seconds

    async def __call__(self, scope, receive, send):
        if scope['type'] != 'http':
            return await self.app(scope, receive, send)
        # the synchronous endpoints run in threads with a copy of the context, the deadline included
        with playlister.db.query_deadline(self.seconds):
            await self.app(scope, receive, send)
