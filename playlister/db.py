import peewee

from . import model


def open_database(path: str, readonly: bool = False) -> peewee.SqliteDatabase:
    """
    Open the SQLite database and bind the models to it.

    The daemon is the only writer. The API opens the database with
    query_only so that it can never modify the data.
    """
    pragmas = {
        'foreign_keys': 1,
        'busy_timeout': 5000,
    }
    if readonly:
        pragmas['query_only'] = 1
    else:
        pragmas['journal_mode'] = 'wal'  # readers do not block the writer and vice versa
        pragmas['synchronous'] = 'normal'

    db = peewee.SqliteDatabase(path, pragmas=pragmas)
    model.bind_models(db)
    return db


def create_schema(db: peewee.Database):
    with db.atomic():
        db.create_tables(model.MODELS, safe=True)
