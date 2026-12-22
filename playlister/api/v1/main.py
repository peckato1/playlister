import datetime
import fastapi
import math
import peewee
import typing
import zoneinfo

import playlister.model as m
from .. import now as nowplaying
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


def of_stations(query, station: int | None, category: str | None, column=None):
    """Only the plays of the station, or of the stations of the category, when given; of the station column of
    TrackPlayed unless another is given, e.g. of an alias"""
    column = column or m.TrackPlayed.station
    if station is not None:
        query = query.where(column == station)
    if category is not None:
        query = query.where(column.in_(m.Station.select(m.Station.id).where(m.Station.category == category)))
    return query


def once(query, station: int | None):
    """
    The plays counting a broadcast shared by several stations once (see playlister.simulcast), unless of one
    station, which played it.
    """
    return query if station is not None else query.where(~m.TrackPlayed.simulcast)


class PeriodQ:
    """Plays since and until a time, optionally of one station or of the stations of a category"""

    def __init__(self,
                 since: datetime.datetime | None = None,
                 until: datetime.datetime | None = None,
                 station: int | None = None,
                 category: typing.Annotated[str | None, fastapi.Query(description="e.g. national or regional")] = None):
        for name, value in (('since', since), ('until', until)):
            if value is not None and value.tzinfo is None:
                raise fastapi.HTTPException(status_code=400, detail=f"'{name}' must include a timezone")
        self.since = since
        self.until = until
        self.station = station
        self.category = category

    def __call__(self, query):
        if self.since is not None:
            query = query.where(m.TrackPlayed.start >= self.since)
        if self.until is not None:
            query = query.where(m.TrackPlayed.start < self.until)
        return of_stations(query, self.station, self.category)

    def counted(self, query):
        """The plays to count: a broadcast shared by the stations once"""
        return once(self(query), self.station)


class StatsQ(PeriodQ):
    """Filters of the statistics endpoints"""

    def __init__(self,
                 since: datetime.datetime | None = None,
                 until: datetime.datetime | None = None,
                 station: int | None = None,
                 category: typing.Annotated[str | None, fastapi.Query(description="e.g. national or regional")] = None,
                 limit: typing.Annotated[int, fastapi.Query(ge=1, le=500)] = 50):
        super().__init__(since, until, station, category)
        self.limit = limit


# months and days of the statistics are in local time of the radios
STATS_TIMEZONE = zoneinfo.ZoneInfo('Europe/Prague')


def plays_by_day(query) -> list[apimodel.DayPlays]:
    """Plays per day, only the days with plays"""
    counts: dict[datetime.date, int] = {}
    for (start,) in query.select(m.TrackPlayed.start).tuples():
        day = start.astimezone(STATS_TIMEZONE).date()
        counts[day] = counts.get(day, 0) + 1
    return [apimodel.DayPlays(day=day, plays=plays) for day, plays in sorted(counts.items())]


def plays_by_hour(query) -> list[apimodel.HourPlays]:
    """Plays per weekday and hour of the day, only those with plays"""
    # counted per hour since the epoch in the database, not play by play; the offsets of the timezone are whole hours,
    # so each such hour is one hour of the local time
    epoch_hour = peewee.NodeList((m.TrackPlayed.start, peewee.SQL('/ 3600')))
    counts: dict[tuple[int, int], int] = {}
    for number, plays in query.select(epoch_hour, peewee.fn.COUNT(m.TrackPlayed.start)).group_by(epoch_hour).tuples():
        start = datetime.datetime.fromtimestamp(number * 3600, STATS_TIMEZONE)
        counts[(start.weekday(), start.hour)] = counts.get((start.weekday(), start.hour), 0) + plays
    return [apimodel.HourPlays(weekday=weekday, hour=hour, plays=plays) for (weekday, hour), plays in sorted(counts.items())]


def hours_between(first: datetime.datetime, last: datetime.datetime) -> dict[tuple[int, int], int]:
    """How many hours of the local time are on each weekday and hour, from the hour of the first time to that of the
    last one, both included; as plays_by_hour counts them, by the hours since the epoch"""
    counts: dict[tuple[int, int], int] = {}
    for number in range(math.floor(first.timestamp()) // 3600, math.floor(last.timestamp()) // 3600 + 1):
        start = datetime.datetime.fromtimestamp(number * 3600, STATS_TIMEZONE)
        counts[(start.weekday(), start.hour)] = counts.get((start.weekday(), start.hour), 0) + 1
    return counts


def plays_by_month(query, station: int | None, category: str | None) -> list[apimodel.MonthPlays]:
    """Plays per month, from the first play up to the current month, including months without plays"""
    query = once(of_stations(query, station, category), station)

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


SEARCH_CANDIDATES = 50  # matches ranked by name, of which the most played are returned


def search_candidates(query, name_norm, needle: str):
    """Rows whose name equals the needle, then those starting with it, then the shortest names"""
    rank = peewee.Case(None, [(name_norm == needle, 0),
                              (grammars.pw_like(name_norm, f'{grammars.escape_like(needle)}%'), 1)], 2)
    return list(query.order_by(rank, peewee.fn.LENGTH(name_norm), name_norm).limit(SEARCH_CANDIDATES))


def plays_of(column, ids: list[int]) -> dict[int, int]:
    query = (m.TrackPlayed
             .select(column, peewee.fn.COUNT(m.TrackPlayed.start))
             .join(m.Track)
             .where(column.in_(ids), ~m.TrackPlayed.simulcast)
             .group_by(column))
    return dict(query.tuples())


def plays_by_station(query) -> list[apimodel.StationPlays]:
    """Plays on each station which played it, the most first"""
    plays = peewee.fn.COUNT(m.TrackPlayed.start).alias('plays')
    query = (query.select(m.Station, plays).switch(m.TrackPlayed).join(m.Station)
             .group_by(m.Station.id).order_by(plays.desc(), m.Station.name))
    return [apimodel.StationPlays(station=apimodel.Station.model_validate(row.station, from_attributes=True), plays=row.plays)
            for row in query]


def plays_summary(query, station: int | None) -> apimodel.PlaysSummary:
    """Of the plays of the station, when given, otherwise of several stations, counting a shared broadcast once"""
    if station is not None:
        plays = peewee.fn.COUNT(m.TrackPlayed.start)
    else:
        plays = peewee.fn.COALESCE(peewee.fn.SUM(~m.TrackPlayed.simulcast), 0)
    plays, stations, tracks, first, last = query.select(
        plays,
        peewee.fn.COUNT(m.TrackPlayed.station.distinct()),
        peewee.fn.COUNT(m.TrackPlayed.track.distinct()),
        peewee.fn.MIN(m.TrackPlayed.start),
        peewee.fn.MAX(m.TrackPlayed.start),
    ).tuples().get()
    # peewee converts MIN and MAX of the field to datetimes
    return apimodel.PlaysSummary(plays=plays, stations=stations, tracks=tracks, first_played=first, last_played=last,
                                 first_station=station_of(query.order_by(m.TrackPlayed.start)),
                                 last_station=station_of(query.order_by(m.TrackPlayed.start.desc())))


def station_of(query) -> apimodel.Station | None:
    """The station of the first play of the query"""
    play = query.select(m.TrackPlayed.station).limit(1).first()
    return play and apimodel.Station.model_validate(m.Station.get_by_id(play.station_id), from_attributes=True)


def station_now(entry: nowplaying.StationNow) -> apimodel.StationNow:
    now = entry.now
    interpret = track = None
    if now is not None and now.interpret_name:
        interpret = m.Interpret.get_or_none(m.Interpret.name_norm == m.normalize_name(now.interpret_name))
    if interpret is not None and now.track_name:
        track = m.Track.get_or_none(m.Track.interpret == interpret, m.Track.name_norm == m.normalize_name(now.track_name))

    return apimodel.StationNow(
        station=apimodel.Station.model_validate(entry.station, from_attributes=True),
        status='unknown' if now is None else 'music' if now.track_name else 'no_music',
        since=now.since if now else None,
        track_name=now.track_name if now else None,
        interpret_name=now.interpret_name if now else None,
        interpret=apimodel.Interpret.model_validate(interpret, from_attributes=True) if interpret else None,
        track=apimodel.Track(id=track.id, name=track.name, interpret=apimodel.Interpret(id=interpret.id, name=interpret.name))
        if track else None,
    )


Pagination = typing.Annotated[PaginationQ, fastapi.Depends(PaginationQ)]
Stats = typing.Annotated[StatsQ, fastapi.Depends(StatsQ)]
Period = typing.Annotated[PeriodQ, fastapi.Depends(PeriodQ)]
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


@router.get("/now")
def now(request: fastapi.Request) -> list[apimodel.StationNow]:
    """What the active stations are playing, asked from the source with a short cache"""
    return [station_now(e) for e in request.app.state.now.get()]


@router.get("/stations/{station_id}/now")
def station_now_playing(station_id: int, request: fastapi.Request) -> apimodel.StationNow:
    for entry in request.app.state.now.get():
        if entry.station.id == station_id:
            return station_now(entry)
    raise fastapi.HTTPException(status_code=404, detail="Not found")


@router.get("/stats/top-tracks")
def top_tracks(stats: Stats, interpret: int | None = None) -> list[apimodel.TrackPlays]:
    plays = peewee.fn.COUNT(m.TrackPlayed.start).alias('plays')
    query = stats.counted(m.TrackPlayed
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
    query = stats.counted(m.TrackPlayed
                          .select(m.Interpret, plays)
                          .join(m.Track)
                          .join(m.Interpret)
                          .group_by(m.Interpret.id)
                          .order_by(plays.desc(), m.Interpret.name_norm)
                          .limit(stats.limit))
    return [apimodel.InterpretPlays(interpret=apimodel.Interpret.model_validate(row.track.interpret, from_attributes=True),
                                   plays=row.plays) for row in query]


@router.get("/stats/span")
def stats_span() -> apimodel.PlaysSpan:
    """The first and the last play in the database, e.g. the bounds of a date picker; cheap, by the index of the start"""
    # each in its own query: SQLite reads a MIN or a MAX from the index only when it is alone, both would scan the table
    first = m.TrackPlayed.select(peewee.fn.MIN(m.TrackPlayed.start)).scalar()
    last = m.TrackPlayed.select(peewee.fn.MAX(m.TrackPlayed.start)).scalar()
    # peewee converts MIN and MAX of the field to datetimes
    return apimodel.PlaysSpan(first_played=first, last_played=last)


@router.get("/stats/summary")
def stats_summary(period: Period) -> apimodel.PlaysSummary:
    """Plays, stations and different tracks in the period, of all stations or the given ones"""
    return plays_summary(period(m.TrackPlayed.select()), period.station)


@router.get("/stats/trending")
def trending(stats: Stats) -> list[apimodel.TrendingTrack]:
    """Tracks played more in the period than in the period of the same length before it, the biggest rise first;
    'since' is required, 'until' is now by default"""
    if stats.since is None:
        raise fastapi.HTTPException(status_code=400, detail="'since' is required")
    until = stats.until or datetime.datetime.now(datetime.UTC)
    in_period = m.TrackPlayed.start >= stats.since
    plays = peewee.fn.SUM(peewee.Case(None, [(in_period, 1)], 0))
    previous = peewee.fn.SUM(peewee.Case(None, [(in_period, 0)], 1))
    query = (m.TrackPlayed
             .select(m.Track, m.Interpret, plays.alias('plays'), previous.alias('previous_plays'))
             .join(m.Track)
             .join(m.Interpret)
             .where(m.TrackPlayed.start >= stats.since - (until - stats.since), m.TrackPlayed.start < until)
             .group_by(m.Track.id)
             .having(plays > previous)
             .order_by((plays - previous).desc(), plays.desc(), m.Track.name_norm)
             .limit(stats.limit))
    query = once(of_stations(query, stats.station, stats.category), stats.station)
    return [apimodel.TrendingTrack.model_validate(row, from_attributes=True) for row in query]


@router.get("/stats/new-tracks")
def new_tracks(pagination: Pagination, period: Period) -> apimodel.PaginatedResponse[apimodel.TrackPlays]:
    """Tracks first played in the period, of all stations or on the given ones, the most played first; 'since' is
    required. First as far as the database goes back."""
    if period.since is None:
        raise fastapi.HTTPException(status_code=400, detail="'since' is required")
    earlier = m.TrackPlayed.alias()
    # of the track of the group: in HAVING it is looked up once for each track, not for each of its plays in the
    # period, of which a year has millions
    played_before = earlier.select(earlier.track).where(earlier.track == m.Track.id, earlier.start < period.since)
    # the + keeps SQLite from searching the earlier plays of a station by the primary key, which reads all its history
    # for each play of the period, minutes in the production database; the index of the track has the few plays of
    # the track, the station is checked in it
    played_before = of_stations(played_before, period.station, period.category,
                                peewee.NodeList((peewee.SQL('+'), earlier.station), glue=''))

    plays = peewee.fn.COUNT(m.TrackPlayed.start).alias('plays')
    return pagination(period.counted(m.TrackPlayed
                                     .select(m.Track, m.Interpret, plays)
                                     .join(m.Track)
                                     .join(m.Interpret)
                                     .group_by(m.Track.id)
                                     .having(~peewee.fn.EXISTS(played_before))
                                     .order_by(plays.desc(), m.Track.name_norm)))


@router.get("/search")
def search(q: typing.Annotated[str, fastapi.Query(min_length=1, max_length=200)],
           limit: typing.Annotated[int, fastapi.Query(ge=1, le=50)] = 5) -> apimodel.SearchResult:
    """Interprets and tracks containing the text, the best matches and then the most played first.

    Tracks also match the interpret's name followed by the track's name, e.g. "chinaski každý".
    """
    needle = m.normalize_name(q)
    contains = f'%{grammars.escape_like(needle)}%'

    def best(rows, rank_of, plays):
        return sorted(rows, key=lambda r: (rank_of(r), -plays.get(r.id, 0), len(r.name_norm), r.name_norm))[:limit]

    def rank_of(name_norm):
        return 0 if name_norm == needle else 1 if name_norm.startswith(needle) else 2

    interprets = search_candidates(m.Interpret.select().where(grammars.pw_like(m.Interpret.name_norm, contains)),
                                   m.Interpret.name_norm, needle)
    interpret_plays = plays_of(m.Track.interpret, [i.id for i in interprets])

    full_name = m.Interpret.name_norm.concat(' ').concat(m.Track.name_norm)
    tracks = search_candidates(m.Track
                               .select(m.Track, m.Interpret)
                               .join(m.Interpret)
                               .where(grammars.pw_like(m.Track.name_norm, contains)
                                      | grammars.pw_like(full_name, contains)),
                               m.Track.name_norm, needle)
    track_plays = plays_of(m.Track.id, [t.id for t in tracks])

    return apimodel.SearchResult(
        interprets=[apimodel.InterpretPlays(interpret=apimodel.Interpret.model_validate(i, from_attributes=True),
                                            plays=interpret_plays.get(i.id, 0))
                    for i in best(interprets, lambda i: rank_of(i.name_norm), interpret_plays)],
        tracks=[apimodel.TrackPlays(track=apimodel.Track.model_validate(t, from_attributes=True),
                                    plays=track_plays.get(t.id, 0))
                for t in best(tracks, lambda t: rank_of(t.name_norm), track_plays)],
    )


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


@router.get("/stations/{station_id}/plays-by-hour")
def station_plays_by_hour(station_id: int, period: Period) -> list[apimodel.StationHourPlays]:
    """Also with how many such hours the period has, for the plays in an hour on average"""
    query = period(m.TrackPlayed.select().where(m.TrackPlayed.station == station_id))
    first, last = query.select(peewee.fn.MIN(m.TrackPlayed.start), peewee.fn.MAX(m.TrackPlayed.start)).scalar(as_tuple=True)
    if first is None:
        return []
    hours = hours_between(first, last)
    return [apimodel.StationHourPlays(**cell.model_dump(), hours=hours[(cell.weekday, cell.hour)])
            for cell in plays_by_hour(query)]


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
def interpret_played(interpret_id: int, pagination: Pagination, search: SearchSortPlayed,
                     period: Period) -> apimodel.PaginatedResponse[apimodel.TrackPlayed]:
    return pagination(search(period(m.TrackPlayed
                                    .select(m.TrackPlayed, m.Track, m.Interpret, m.Station)
                                    .join(m.Track)
                                    .where(m.Track.interpret == interpret_id)
                                    .join(m.Interpret)
                                    .switch(m.TrackPlayed)
                                    .join(m.Station)
                                    .order_by(m.TrackPlayed.start.desc()))))

@router.get("/interprets/{interpret_id}/plays-by-month")
def interpret_plays_by_month(interpret_id: int, station: int | None = None,
                             category: str | None = None) -> list[apimodel.MonthPlays]:
    return plays_by_month(m.TrackPlayed.select().join(m.Track).where(m.Track.interpret == interpret_id), station, category)


@router.get("/interprets/{interpret_id}/plays-by-day")
def interpret_plays_by_day(interpret_id: int, period: Period) -> list[apimodel.DayPlays]:
    return plays_by_day(period.counted(m.TrackPlayed.select().join(m.Track).where(m.Track.interpret == interpret_id)))


@router.get("/interprets/{interpret_id}/plays-by-hour")
def interpret_plays_by_hour(interpret_id: int, period: Period) -> list[apimodel.HourPlays]:
    return plays_by_hour(period.counted(m.TrackPlayed.select().join(m.Track).where(m.Track.interpret == interpret_id)))


@router.get("/interprets/{interpret_id}/plays-by-station")
def interpret_plays_by_station(interpret_id: int, period: Period) -> list[apimodel.StationPlays]:
    return plays_by_station(period(m.TrackPlayed.select().join(m.Track).where(m.Track.interpret == interpret_id)))


@router.get("/interprets/{interpret_id}/summary")
def interpret_summary(interpret_id: int, period: Period) -> apimodel.PlaysSummary:
    """Of the period and stations when given, otherwise of all the plays"""
    m.Interpret.get_by_id(interpret_id)
    return plays_summary(period(m.TrackPlayed.select().join(m.Track).where(m.Track.interpret == interpret_id)), period.station)


@router.get("/tracks")
def tracks(pagination: Pagination, search: SearchSortTrack) -> apimodel.PaginatedResponse[apimodel.Track]:
    return pagination(search(m.Track.select(m.Track, m.Interpret).join(m.Interpret)))


@router.get("/tracks/{track_id}")
def track(track_id: int) -> apimodel.Track:
    return m.Track.select(m.Track, m.Interpret).where(m.Track.id == track_id).join(m.Interpret).get()


@router.get("/tracks/{track_id}/played")
def track_played(track_id: int, pagination: Pagination, search: SearchSortPlayed,
                 period: Period) -> apimodel.PaginatedResponse[apimodel.TrackPlayed]:
    return pagination(search(period(m.TrackPlayed
                                    .select(m.TrackPlayed, m.Station, m.Track, m.Interpret)
                                    .where(m.TrackPlayed.track == track_id)
                                    .join(m.Station)
                                    .switch(m.TrackPlayed)
                                    .join(m.Track)
                                    .join(m.Interpret)
                                    .order_by(m.TrackPlayed.start.desc()))))


@router.get("/tracks/{track_id}/plays-by-month")
def track_plays_by_month(track_id: int, station: int | None = None, category: str | None = None) -> list[apimodel.MonthPlays]:
    return plays_by_month(m.TrackPlayed.select().where(m.TrackPlayed.track == track_id), station, category)


@router.get("/tracks/{track_id}/plays-by-day")
def track_plays_by_day(track_id: int, period: Period) -> list[apimodel.DayPlays]:
    return plays_by_day(period.counted(m.TrackPlayed.select().where(m.TrackPlayed.track == track_id)))


@router.get("/tracks/{track_id}/plays-by-hour")
def track_plays_by_hour(track_id: int, period: Period) -> list[apimodel.HourPlays]:
    return plays_by_hour(period.counted(m.TrackPlayed.select().where(m.TrackPlayed.track == track_id)))


@router.get("/tracks/{track_id}/plays-by-station")
def track_plays_by_station(track_id: int, period: Period) -> list[apimodel.StationPlays]:
    return plays_by_station(period(m.TrackPlayed.select().where(m.TrackPlayed.track == track_id)))


@router.get("/tracks/{track_id}/summary")
def track_summary(track_id: int, period: Period) -> apimodel.PlaysSummary:
    """Of the period and stations when given, otherwise of all the plays"""
    m.Track.get_by_id(track_id)
    return plays_summary(period(m.TrackPlayed.select().where(m.TrackPlayed.track == track_id)), period.station)
