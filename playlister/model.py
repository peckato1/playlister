import datetime

import peewee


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


class LoaderParams(BaseModel):
    station = peewee.ForeignKeyField(Station, backref='loader_params', column_name='station_id')
    key = peewee.CharField()
    value = peewee.CharField()

    class Meta:
        primary_key = False
        indexes = (
            (('station', 'key'), True),
        )


class Interpret(BaseModel):
    id = peewee.AutoField(primary_key=True)
    name = peewee.CharField(index=True)


class InterpretMetadata(BaseModel):
    interpret = peewee.ForeignKeyField(Interpret, backref='metadata', column_name='interpret_id')
    key = peewee.CharField()
    value = peewee.CharField()

    class Meta:
        primary_key = False
        indexes = (
            (('interpret', 'key'), True),
        )


class Track(BaseModel):
    id = peewee.AutoField(primary_key=True)
    name = peewee.CharField(index=True)
    interpret = peewee.ForeignKeyField(Interpret, backref='tracks', column_name='interpret_id')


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
    start = UTCDateTimeField(index=True)
    station = peewee.ForeignKeyField(Station, backref='played', column_name='station_id')
    track = peewee.ForeignKeyField(Track, backref='played', column_name='track_id')
    synced_at = UTCDateTimeField()

    class Meta:
        primary_key = peewee.CompositeKey('station', 'start', 'track')


MODELS = [Station, LoaderParams, Interpret, InterpretMetadata, Track, TrackMetadata, TrackPlayed]


def bind_models(database):
    database.bind(MODELS)
