import datetime
import fastapi
import math
import peewee
import typing
import zoneinfo

import playlister.model as m
from . import model as apimodel
from . import grammars


router = fastapi.APIRouter(
    tags=["v1"],
    responses={404: {"description": "Not found"}},
)


class PaginationQ:
    def __init__(self,
                 limit: typing.Annotated[int, fastapi.Query(ge=1, le=1000)] = 500,
                 page: typing.Annotated[int, fastapi.Query(ge=1)] = 1):
        self.limit = limit
        self.page = page

    def __call__(self, query) -> apimodel.PaginatedResponse:
        total_count = query.count()

        return apimodel.PaginatedResponse(
            data=list(query.paginate(self.page, self.limit)),
            pagination=apimodel.PaginatedResponseMeta(
                limit=self.limit,
                page=self.page,
                last_page=math.ceil(total_count / self.limit),
                total=total_count,
            ),
        )


def search_sort(*fields: str):
    """Dependency parsing the query and sort parameters, allowing only the given fields"""

    class SearchSortQ:
        def __init__(self, query: str | None = None, sort: str | None = None):
            try:
                self.whereCond = grammars.parseSearchQ(query, fields)
                self.orderByCond = grammars.parseSortQ(sort, fields)
            except grammars.QueryError as e:
                raise fastapi.HTTPException(status_code=400, detail=str(e))

        def __call__(self, query):
            if self.whereCond:
                query = query.where(self.whereCond)
            if self.orderByCond:
                query = query.order_by(*self.orderByCond)
            return query

    return typing.Annotated[SearchSortQ, fastapi.Depends(SearchSortQ)]


class StatsQ:
    """Filters of the statistics endpoints"""

    def __init__(self,
                 since: datetime.datetime | None = None,
                 until: datetime.datetime | None = None,
                 station: int | None = None,
                 limit: typing.Annotated[int, fastapi.Query(ge=1, le=500)] = 50):
        for name, value in (('since', since), ('until', until)):
            if value is not None and value.tzinfo is None:
                raise fastapi.HTTPException(status_code=400, detail=f"'{name}' must include a timezone")
        self.since = since
        self.until = until
        self.station = station
        self.limit = limit

    def __call__(self, query):
        if self.since is not None:
            query = query.where(m.TrackPlayed.start >= self.since)
        if self.until is not None:
            query = query.where(m.TrackPlayed.start < self.until)
        if self.station is not None:
            query = query.where(m.TrackPlayed.station == self.station)
        return query


# months of the statistics are in local time of the radios
STATS_TIMEZONE = zoneinfo.ZoneInfo('Europe/Prague')


def plays_by_month(query, station: int | None) -> list[apimodel.MonthPlays]:
    """Plays per month, from the first play up to the current month, including months without plays"""
    if station is not None:
        query = query.where(m.TrackPlayed.station == station)

    counts: dict[tuple[int, int], int] = {}
    for (start,) in query.select(m.TrackPlayed.start).tuples():
        start = start.astimezone(STATS_TIMEZONE)
        counts[(start.year, start.month)] = counts.get((start.year, start.month), 0) + 1
    if not counts:
        return []

    now = datetime.datetime.now(STATS_TIMEZONE)
    year, month = min(counts)
    end = max(max(counts), (now.year, now.month))

    res = []
    while (year, month) <= end:
        res.append(apimodel.MonthPlays(month=f'{year:04d}-{month:02d}', plays=counts.get((year, month), 0)))
        year, month = (year + 1, 1) if month == 12 else (year, month + 1)
    return res


Pagination = typing.Annotated[PaginationQ, fastapi.Depends(PaginationQ)]
Stats = typing.Annotated[StatsQ, fastapi.Depends(StatsQ)]
SearchSortPlayed = search_sort("interpret", "track", "station", "start", "synced")
SearchSortStation = search_sort("station")
SearchSortInterpret = search_sort("interpret")
SearchSortTrack = search_sort("interpret", "track")


@router.get("/health", responses={503: {"description": "Some station was not fetched successfully recently"}})
def health(request: fastapi.Request, response: fastapi.Response) -> apimodel.Health:
    max_age: datetime.timedelta = request.app.state.health_max_age
    now = datetime.datetime.now(datetime.UTC)

    stations = [apimodel.StationStatus(
        id=s.id,
        name=s.name,
        ok=s.last_success_at is not None and now - s.last_success_at <= max_age,
        last_success_at=s.last_success_at,
        last_error_at=s.last_error_at,
        last_error=s.last_error,
    ) for s in m.Station.select().where(m.Station.active).order_by(m.Station.id)]

    ok = len(stations) > 0 and all(s.ok for s in stations)
    if not ok:
        response.status_code = 503
    return apimodel.Health(ok=ok, max_age_seconds=int(max_age.total_seconds()), stations=stations)


@router.get("/stats/top-tracks")
def top_tracks(stats: Stats, interpret: int | None = None) -> list[apimodel.TrackPlays]:
    plays = peewee.fn.COUNT(m.TrackPlayed.start).alias('plays')
    query = stats(m.TrackPlayed
                  .select(m.Track, m.Interpret, plays)
                  .join(m.Track)
                  .join(m.Interpret)
                  .group_by(m.Track.id)
                  .order_by(plays.desc(), m.Track.name_norm)
                  .limit(stats.limit))
    if interpret is not None:
        query = query.where(m.Track.interpret == interpret)
    return [apimodel.TrackPlays.model_validate(row, from_attributes=True) for row in query]


@router.get("/stats/top-interprets")
def top_interprets(stats: Stats) -> list[apimodel.InterpretPlays]:
    plays = peewee.fn.COUNT(m.TrackPlayed.start).alias('plays')
    query = stats(m.TrackPlayed
                  .select(m.Interpret, plays)
                  .join(m.Track)
                  .join(m.Interpret)
                  .group_by(m.Interpret.id)
                  .order_by(plays.desc(), m.Interpret.name_norm)
                  .limit(stats.limit))
    return [apimodel.InterpretPlays(interpret=apimodel.Interpret.model_validate(row.track.interpret, from_attributes=True),
                                   plays=row.plays) for row in query]


@router.get("/played")
def played(pagination: Pagination, search: SearchSortPlayed) -> apimodel.PaginatedResponse[apimodel.TrackPlayed]:
    return pagination(search(m.TrackPlayed
                             .select(m.TrackPlayed, m.Track, m.Interpret, m.Station)
                             .join(m.Station)
                             .switch(m.TrackPlayed)
                             .join(m.Track)
                             .join(m.Interpret)
                             .order_by(m.TrackPlayed.start.desc())))


@router.get("/stations")
def stations(pagination: Pagination, search: SearchSortStation) -> apimodel.PaginatedResponse[apimodel.Station]:
    return pagination(search(m.Station.select()))


@router.get("/stations/{station_id}")
def station(station_id: int) -> apimodel.Station:
    return m.Station.get(m.Station.id == station_id)


@router.get("/stations/{station_id}/played")
def station_played(station_id: int, pagination: Pagination, search: SearchSortPlayed) -> apimodel.PaginatedResponse[apimodel.TrackPlayed]:
    return pagination(search(m.TrackPlayed
                             .select(m.TrackPlayed, m.Track, m.Interpret, m.Station)
                             .where(m.TrackPlayed.station == station_id)
                             .join(m.Station)
                             .switch(m.TrackPlayed)
                             .join(m.Track)
                             .join(m.Interpret)
                             .order_by(m.TrackPlayed.start.desc())))


@router.get("/interprets")
def interprets(pagination: Pagination, search: SearchSortInterpret) -> apimodel.PaginatedResponse[apimodel.Interpret]:
    return pagination(search(m.Interpret.select()))


@router.get("/interprets/{interpret_id}")
def interpret(interpret_id: int) -> apimodel.Interpret:
    return m.Interpret.get(m.Interpret.id == interpret_id)


@router.get("/interprets/{interpret_id}/tracks")
def interpret_tracks(interpret_id: int, pagination: Pagination, search: SearchSortTrack) -> apimodel.PaginatedResponse[apimodel.Track]:
    return pagination(search(m.Track
                             .select(m.Track, m.Interpret)
                             .join(m.Interpret)
                             .where(m.Track.interpret == interpret_id)))


@router.get("/interprets/{interpret_id}/played")
def interpret_played(interpret_id: int, pagination: Pagination, search: SearchSortPlayed) -> apimodel.PaginatedResponse[apimodel.TrackPlayed]:
    return pagination(search(m.TrackPlayed
                             .select(m.TrackPlayed, m.Track, m.Interpret, m.Station)
                             .join(m.Track)
                             .where(m.Track.interpret == interpret_id)
                             .join(m.Interpret)
                             .switch(m.TrackPlayed)
                             .join(m.Station)
                             .order_by(m.TrackPlayed.start.desc())))

@router.get("/interprets/{interpret_id}/plays-by-month")
def interpret_plays_by_month(interpret_id: int, station: int | None = None) -> list[apimodel.MonthPlays]:
    return plays_by_month(m.TrackPlayed.select().join(m.Track).where(m.Track.interpret == interpret_id), station)


@router.get("/tracks")
def tracks(pagination: Pagination, search: SearchSortTrack) -> apimodel.PaginatedResponse[apimodel.Track]:
    return pagination(search(m.Track.select(m.Track, m.Interpret).join(m.Interpret)))


@router.get("/tracks/{track_id}")
def track(track_id: int) -> apimodel.Track:
    return m.Track.select(m.Track, m.Interpret).where(m.Track.id == track_id).join(m.Interpret).get()


@router.get("/tracks/{track_id}/played")
def track_played(track_id: int, pagination: Pagination, search: SearchSortPlayed) -> apimodel.PaginatedResponse[apimodel.TrackPlayed]:
    return pagination(search(m.TrackPlayed
                             .select(m.TrackPlayed, m.Station, m.Track, m.Interpret)
                             .where(m.TrackPlayed.track == track_id)
                             .join(m.Station)
                             .switch(m.TrackPlayed)
                             .join(m.Track)
                             .join(m.Interpret)
                             .order_by(m.TrackPlayed.start.desc())))


@router.get("/tracks/{track_id}/plays-by-month")
def track_plays_by_month(track_id: int, station: int | None = None) -> list[apimodel.MonthPlays]:
    return plays_by_month(m.TrackPlayed.select().where(m.TrackPlayed.track == track_id), station)
