import datetime
import fastapi
import fastapi.responses
import os
import peewee

import playlister.db
from .frontend import mount_frontend
from .now import NowPlayingCache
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

    @app.exception_handler(peewee.DoesNotExist)
    def not_found(request, exc):
        return fastapi.responses.JSONResponse(status_code=404, content={"detail": "Not found"})

    app.include_router(v1, prefix="/api/v1")

    # the frontend's catch-all route must come after the API
    if frontend_dir := os.environ.get('PLAYLISTER_FRONTEND_DIR'):
        mount_frontend(app, frontend_dir, os.environ.get('PLAYLISTER_BASE_PATH', '/'))

    return app
