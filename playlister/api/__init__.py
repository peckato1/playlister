import fastapi
import fastapi.responses
import os
import peewee

import playlister.db
from .v1.main import router as v1


def create_app(db_path: str | None = None):
    if db_path is None:
        db_path = os.environ['PLAYLISTER_DB_PATH']
    playlister.db.open_database(db_path, readonly=True)

    app = fastapi.FastAPI(redirect_slashes=False)

    @app.exception_handler(peewee.DoesNotExist)
    def not_found(request, exc):
        return fastapi.responses.JSONResponse(status_code=404, content={"detail": "Not found"})

    app.include_router(v1, prefix="/v1")
    return app
