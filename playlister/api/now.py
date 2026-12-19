"""What the stations are playing right now, asked from the sources and cached for a short while"""
import concurrent.futures
import dataclasses
import datetime
import threading
import time

from loguru import logger

import playlister.model as m
from playlister.daemon.data import NowPlaying
from playlister.daemon.loaders import Loader


@dataclasses.dataclass
class StationNow:
    station: m.Station
    now: NowPlaying | None  # None if the source could not be asked or is outdated


class NowPlayingCache:
    MAX_WORKERS = 8

    def __init__(self, ttl: datetime.timedelta, max_age: datetime.timedelta):
        self.ttl = ttl
        self.max_age = max_age  # sources not updated for longer are considered broken
        self._lock = threading.Lock()
        self._fetched_at: float | None = None
        self._results: dict[int, NowPlaying | None] = {}

    def get(self) -> list[StationNow]:
        stations = list(m.Station.select().where(m.Station.active).order_by(m.Station.id))

        # one request refreshes the cache, the others wait for it
        with self._lock:
            if self._fetched_at is None or time.monotonic() - self._fetched_at >= self.ttl.total_seconds():
                self._results = self._fetch_all(stations)
                self._fetched_at = time.monotonic()
            results = self._results

        return [StationNow(station=s, now=results.get(s.id)) for s in stations]

    def _fetch_all(self, stations: list[m.Station]) -> dict[int, NowPlaying | None]:
        # loaders are created here, the database must not be used from the workers
        loaders = {}
        for station in stations:
            try:
                loaders[station.id] = Loader.for_station(station)
            except ValueError as e:
                logger.warning(f'No loader for station {station.name}: {e}')

        with concurrent.futures.ThreadPoolExecutor(max_workers=self.MAX_WORKERS) as executor:
            futures = {station_id: executor.submit(self._fetch, loader) for station_id, loader in loaders.items()}
        return {station_id: future.result() for station_id, future in futures.items()}

    def _fetch(self, loader: Loader) -> NowPlaying | None:
        try:
            now = loader.now()
        except NotImplementedError:
            return None
        except Loader.LoaderException as e:
            logger.warning(f'Failed to fetch what is playing on {loader.station.name}: {e}')
            return None

        if now.updated_at is not None and datetime.datetime.now(datetime.UTC) - now.updated_at > self.max_age:
            logger.debug(f'What is playing on {loader.station.name} was last updated at {now.updated_at}')
            return None
        return now
