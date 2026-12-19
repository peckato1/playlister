import fastapi
import os

import playlister.db
from .v1.main import router as v1


def create_app():
    app = fastapi.FastAPI(redirect_slashes=False)
    app.include_router(v1, prefix="/v1")
    return app


db = playlister.db.open_database(os.environ['PLAYLISTER_DB_PATH'], readonly=True)
app = create_app()
