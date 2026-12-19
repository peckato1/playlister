import abc
import datetime
from loguru import logger
import peewee

from playlister.daemon.data import NowPlaying, Played
from playlister.daemon.persist import DatabaseWriter
from playlister import model


class Loader(metaclass=abc.ABCMeta):
    interval: datetime.timedelta | None = None
    timezone: datetime.tzinfo = datetime.UTC  # in which the source's days are defined

    class LoaderException(Exception):
        pass

    def __init__(self, station: model.Station, interval: datetime.timedelta | None, **kwargs):
        self.station = station
        self.interval = interval

    @classmethod
    def create(cls, cls_name, station, interval, *args, **kwargs):
        for subcls in cls.__subclasses__():
            if subcls.__name__ == cls_name:
                return subcls(station, interval, *args, **kwargs)
        raise ValueError(f"No Loader subclass with name '{cls_name}'")

    @classmethod
    def for_station(cls, station: model.Station):
        """The station's loader, with the parameters stored in the database"""
        params = model.LoaderParams.select().where(model.LoaderParams.station == station)
        return cls.create(station.loader_class, station, station.loader_interval, **{p.key: p.value for p in params})

    def fetch(self, day: datetime.date, fetch_yesterday: bool) -> list[Played]:
        raise NotImplementedError()

    def now(self) -> NowPlaying:
        """What is on air right now"""
        raise NotImplementedError()

    def today(self) -> datetime.date:
        return datetime.datetime.now(self.timezone).date()

    def fetch_and_persist(self, db: peewee.Database, day: datetime.date, fetch_yesterday: bool):
        sync_time = datetime.datetime.now(datetime.UTC)

        tracks = self.fetch(day, fetch_yesterday)
        logger.debug(f'Fetched {len(tracks)} tracks from {self.station.name}')

        dbwriter = DatabaseWriter(db, self.station)
        dbwriter.write(sync_time, tracks)
