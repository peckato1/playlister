import datetime
import fastapi
import math
import typing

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


Pagination = typing.Annotated[PaginationQ, fastapi.Depends(PaginationQ)]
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
    ) for s in m.Station.select().order_by(m.Station.id)]

    ok = len(stations) > 0 and all(s.ok for s in stations)
    if not ok:
        response.status_code = 503
    return apimodel.Health(ok=ok, max_age_seconds=int(max_age.total_seconds()), stations=stations)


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
