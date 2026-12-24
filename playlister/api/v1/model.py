import datetime
import pydantic
import typing


T = typing.TypeVar("T")


class Station(pydantic.BaseModel):
    model_config = pydantic.ConfigDict(ser_json_timedelta='float')

    id: int
    name: str
    loader_interval: datetime.timedelta | None
    active: bool
    category: str
    url: str | None  # web page of the station


class Interpret(pydantic.BaseModel):
    id: int
    name: str


class Track(pydantic.BaseModel):
    id: int
    name: str
    interpret: Interpret


class TrackPlayed(pydantic.BaseModel):
    start: datetime.datetime
    synced_at: datetime.datetime
    station: Station
    track: Track
    simulcast: bool  # a copy of the broadcast of another station, which played it before


class TrackPlays(pydantic.BaseModel):
    track: Track
    plays: int


class TrendingTrack(pydantic.BaseModel):
    track: Track
    plays: int
    previous_plays: int  # in the period of the same length before


class InterpretPlays(pydantic.BaseModel):
    interpret: Interpret
    plays: int


class StationPlays(pydantic.BaseModel):
    station: Station
    plays: int


class SearchResult(pydantic.BaseModel):
    interprets: list[InterpretPlays]
    tracks: list[TrackPlays]


class DayPlays(pydantic.BaseModel):
    day: datetime.date
    plays: int


class PlaysSpan(pydantic.BaseModel):
    first_played: datetime.datetime | None  # the oldest play in the database, of any station
    last_played: datetime.datetime | None


class HourPlays(pydantic.BaseModel):
    weekday: int  # 0 is Monday
    hour: int  # 0 to 23
    plays: int


class StationHourPlays(HourPlays):
    # how many hours of the period are on the weekday and hour, from that of the first play of the station in the
    # period to that of the last one; the plays divided by them are the plays in such an hour on average
    hours: int


class PlaysSummary(pydantic.BaseModel):
    plays: int
    stations: int  # on which it was played
    tracks: int  # which were played
    first_played: datetime.datetime | None
    first_station: Station | None  # of the first play
    last_played: datetime.datetime | None
    last_station: Station | None  # of the last play


class MonthPlays(pydantic.BaseModel):
    month: str  # YYYY-MM
    plays: int


class StationNow(pydantic.BaseModel):
    station: Station
    status: typing.Literal['music', 'no_music', 'unknown']
    since: datetime.datetime | None  # start of the track, or of the programme without music
    track_name: str | None
    interpret_name: str | None
    # if already in the database
    interpret: Interpret | None
    track: Track | None


class StationStatus(pydantic.BaseModel):
    id: int
    name: str
    ok: bool
    last_success_at: datetime.datetime | None
    last_error_at: datetime.datetime | None  # what the error was is only in the log of the daemon, the API is public


class Health(pydantic.BaseModel):
    ok: bool
    max_age_seconds: int
    stations: typing.List[StationStatus]


class PaginatedResponseMeta(pydantic.BaseModel):
    total: int
    page: int
    last_page: int
    limit: int


class PaginatedResponse(pydantic.BaseModel, typing.Generic[T]):
    pagination: PaginatedResponseMeta | None
    data: typing.List[T]
