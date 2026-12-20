import datetime
import math
import unicodedata

import peewee


def normalize_name(name: str) -> str:
    """
    Key for case-insensitive matching of interpret and track names.

    SQLite's LIKE and lower() only fold ASCII letters, which is not enough
    for names like 'Čechomor', so the normalized form is stored alongside.
    """
    return ' '.join(unicodedata.normalize('NFC', name).casefold().split())


class UTCDateTimeField(peewee.DateTimeField):
    """
    Timezone-aware datetime stored as a fixed-width UTC string.

    SQLite has no datetime type and compares the stored strings
    lexicographically, so all values must share the same offset and format.
    """

    def db_value(self, value):
        if value is None:
            return None
        if not isinstance(value, datetime.datetime):
            raise TypeError(f"Expected datetime, got {type(value).__name__}")
        if value.tzinfo is None:
            raise ValueError("Naive datetimes are not allowed")
        return value.astimezone(datetime.UTC).isoformat(sep=' ', timespec='microseconds')

    def python_value(self, value):
        if value is None:
            return None
        return datetime.datetime.fromisoformat(value)


class UnixTimeField(peewee.IntegerField):
    """
    Timezone-aware datetime stored as whole seconds since the epoch, in UTC.

    Used for the plays, of which there are millions: an integer takes 4 to 6
    bytes in the table and its indexes, the UTC string 32. Fractions of a
    second are dropped.
    """

    def db_value(self, value):
        if value is None:
            return None
        if not isinstance(value, datetime.datetime):
            raise TypeError(f"Expected datetime, got {type(value).__name__}")
        if value.tzinfo is None:
            raise ValueError("Naive datetimes are not allowed")
        return math.floor(value.timestamp())

    def python_value(self, value):
        if value is None:
            return None
        return datetime.datetime.fromtimestamp(value, datetime.UTC)


class IntervalField(peewee.IntegerField):
    """timedelta stored as whole seconds"""

    def db_value(self, value):
        if value is None:
            return None
        return int(value.total_seconds())

    def python_value(self, value):
        if value is None:
            return None
        return datetime.timedelta(seconds=value)


class BaseModel(peewee.Model):
    pass


class Station(BaseModel):
    id = peewee.AutoField(primary_key=True)
    name = peewee.CharField(unique=True)
    loader_class = peewee.CharField()
    loader_interval = IntervalField(null=True)  # Default daemon interval if not set by loader
    # status of the daemon's fetches
    last_success_at = UTCDateTimeField(null=True)
    last_error_at = UTCDateTimeField(null=True)
    last_error = peewee.TextField(null=True)
    active = peewee.BooleanField(default=True, constraints=[peewee.SQL('DEFAULT 1')])  # fetched by the daemon
    category = peewee.CharField(default='national', constraints=[peewee.SQL("DEFAULT 'national'")])  # for grouping in the UI
    url = peewee.CharField(null=True)  # web page of the station


class LoaderParams(BaseModel):
    station = peewee.ForeignKeyField(Station, backref='loader_params', column_name='station_id')
    key = peewee.CharField()
    value = peewee.CharField()

    class Meta:
        primary_key = False
        indexes = (
            (('station', 'key'), True),
        )


class NormalizedNameMixin:
    def save(self, *args, **kwargs):
        self.name_norm = normalize_name(self.name)
        return super().save(*args, **kwargs)


class Interpret(NormalizedNameMixin, BaseModel):
    id = peewee.AutoField(primary_key=True)
    name = peewee.CharField(index=True)
    name_norm = peewee.CharField(unique=True)


class InterpretMetadata(BaseModel):
    interpret = peewee.ForeignKeyField(Interpret, backref='metadata', column_name='interpret_id')
    key = peewee.CharField()
    value = peewee.CharField()

    class Meta:
        primary_key = False
        indexes = (
            (('interpret', 'key'), True),
        )


class Track(NormalizedNameMixin, BaseModel):
    id = peewee.AutoField(primary_key=True)
    name = peewee.CharField(index=True)
    name_norm = peewee.CharField(index=True)
    interpret = peewee.ForeignKeyField(Interpret, backref='tracks', column_name='interpret_id')

    class Meta:
        indexes = (
            (('interpret', 'name_norm'), True),
        )


class TrackMetadata(BaseModel):
    track = peewee.ForeignKeyField(Track, backref='metadata', column_name='track_id')
    key = peewee.CharField()
    value = peewee.CharField()

    class Meta:
        primary_key = False
        indexes = (
            (('track', 'key'), True),
        )


class TrackPlayed(BaseModel):
    # the largest table by far: stored without a rowid, ordered by the primary key, so that the key is not
    # stored twice; it also serves the queries by station, which need no index of their own
    station = peewee.ForeignKeyField(Station, backref='played', column_name='station_id', index=False)
    start = UnixTimeField()
    track = peewee.ForeignKeyField(Track, backref='played', column_name='track_id', index=False)
    synced_at = UnixTimeField()
    # a copy of the broadcast of another station, see simulcast.py
    simulcast = peewee.BooleanField(default=False, constraints=[peewee.SQL('DEFAULT 0')])

    class Meta:
        primary_key = peewee.CompositeKey('station', 'start', 'track')
        without_rowid = True
        # with the copies in them, so that the counts of several stations which leave them out are read from the
        # indexes only, not from the table
        indexes = (
            (('start', 'simulcast'), False),
            (('track', 'simulcast'), False),
        )


MODELS = [Station, LoaderParams, Interpret, InterpretMetadata, Track, TrackMetadata, TrackPlayed]


def bind_models(database):
    database.bind(MODELS)
