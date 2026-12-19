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


class TrackPlays(pydantic.BaseModel):
    track: Track
    plays: int


class InterpretPlays(pydantic.BaseModel):
    interpret: Interpret
    plays: int


class SearchResult(pydantic.BaseModel):
    interprets: list[InterpretPlays]
    tracks: list[TrackPlays]


class PlaysSummary(pydantic.BaseModel):
    plays: int
    stations: int  # on which it was played
    tracks: int  # which were played
    first_played: datetime.datetime | None
    last_played: datetime.datetime | None


class MonthPlays(pydantic.BaseModel):
    month: str  # YYYY-MM
    plays: int


class StationStatus(pydantic.BaseModel):
    id: int
    name: str
    ok: bool
    last_success_at: datetime.datetime | None
    last_error_at: datetime.datetime | None
    last_error: str | None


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
