import datetime
import fastapi
import fastapi.responses
import os
import peewee
import sqlite3

import playlister.db
from .deadline import QueryDeadlineMiddleware
from .frontend import mount_frontend
from .limit import ExpensiveRequestsMiddleware
from .now import NowPlayingCache
from .slowlog import SlowRequestLogMiddleware
from .v1.main import router as v1


def create_app(db_path: str | None = None):
    if db_path is None:
        db_path = os.environ['PLAYLISTER_DB_PATH']
    playlister.db.open_database(db_path, readonly=True)

    app = fastapi.FastAPI(redirect_slashes=False)
    # how long a station may go without a successful fetch before the health check fails
    app.state.health_max_age = datetime.timedelta(seconds=int(os.environ.get('PLAYLISTER_HEALTH_MAX_AGE', 1800)))
    # what is playing now is asked from the sources at most once per PLAYLISTER_NOW_TTL seconds
    app.state.now = NowPlayingCache(ttl=datetime.timedelta(seconds=int(os.environ.get('PLAYLISTER_NOW_TTL', 15))),
                                    max_age=datetime.timedelta(minutes=10))

    # a query taking longer is interrupted, so that it does not hold one of the threads of the requests
    app.add_middleware(QueryDeadlineMiddleware, seconds=float(os.environ.get('PLAYLISTER_QUERY_TIMEOUT', 10)))
    # outside of the deadline, which is of the queries, not of the waiting for them
    app.add_middleware(ExpensiveRequestsMiddleware, max_running=int(os.environ.get('PLAYLISTER_MAX_QUERIES', 4)),
                       cache_ttl=float(os.environ.get('PLAYLISTER_STATS_TTL', 300)))
    # added last, so the outermost: the time of the whole request, the 503 of an interrupted query included
    app.add_middleware(SlowRequestLogMiddleware)

    @app.exception_handler(peewee.DoesNotExist)
    def not_found(request, exc):
        return fastapi.responses.JSONResponse(status_code=404, content={"detail": "Not found"})

    # an id or a page which does not fit into an integer of SQLite
    @app.exception_handler(OverflowError)
    def too_large(request, exc):
        return fastapi.responses.JSONResponse(status_code=422, content={"detail": "Number too large"})

    # peewee wraps the errors of executing a query, not those of reading its rows
    @app.exception_handler(peewee.OperationalError)
    @app.exception_handler(sqlite3.OperationalError)
    def interrupted(request, exc):
        if not playlister.db.is_interrupted(exc):
            raise exc
        return fastapi.responses.JSONResponse(status_code=503, content={"detail": "The query took too long"})

    app.include_router(v1, prefix="/api/v1")

    # the frontend's catch-all route must come after the API
    if frontend_dir := os.environ.get('PLAYLISTER_FRONTEND_DIR'):
        mount_frontend(app, frontend_dir, os.environ.get('PLAYLISTER_BASE_PATH', '/'))

    return app
