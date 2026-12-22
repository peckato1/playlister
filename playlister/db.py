import contextlib
import contextvars
import time

import peewee

from . import model

# the time by which the queries must finish, of the request of the API they are run for, see query_deadline
_deadline: contextvars.ContextVar[float | None] = contextvars.ContextVar('query_deadline', default=None)
PROGRESS_STEPS = 10_000  # instructions of the SQLite virtual machine between the checks of the deadline


@contextlib.contextmanager
def query_deadline(seconds: float):
    """
    The queries run in the context, also in the threads started from it, are interrupted when they take longer than
    the seconds altogether: they raise OperationalError, see is_interrupted. Their thread is free again, which it is not
    when only the client stops waiting.
    """
    token = _deadline.set(time.monotonic() + seconds)
    try:
        yield
    finally:
        _deadline.reset(token)


def is_interrupted(exc: Exception) -> bool:
    """Whether the error is of a query interrupted at the deadline"""
    return str(exc) == 'interrupted'


def _past_deadline() -> bool:
    deadline = _deadline.get()
    return deadline is not None and time.monotonic() > deadline


class Database(peewee.SqliteDatabase):
    """A query of a connection is interrupted when it is past the deadline of its context"""

    def _add_conn_hooks(self, conn):
        super()._add_conn_hooks(conn)
        conn.set_progress_handler(_past_deadline, PROGRESS_STEPS)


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

    db = Database(path, pragmas=pragmas)
    model.bind_models(db)
    return db

