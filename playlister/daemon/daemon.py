import datetime
from loguru import logger
import peewee
import sched
import time

from .loaders import Loader
from .. import model


def _date_range(start_date: datetime.date, end_date: datetime.date):
    while start_date <= end_date:
        yield start_date
        start_date += datetime.timedelta(days=1)


class PlaylisterDaemon:
    DEFAULT_FETCH_INTERVAL = datetime.timedelta(minutes=5)

    def __init__(self, db: peewee.Database):
        self.db = db
        self.scheduler = sched.scheduler(time.time, time.sleep)

        with self.db.atomic():
            self.loaders = list(map(lambda s: self._create_loader(s), model.Station.select().where(model.Station.active).execute()))

    @classmethod
    def _create_loader(cls, station: model.Station):
        params = model.LoaderParams.select().where(model.LoaderParams.station == station)
        params = dict(map(lambda p: (p.key, p.value), list(params)))

        loader = Loader.create(station.loader_class, station, station.loader_interval, **params)
        logger.info(f'Initialized loader {loader.__class__.__name__} for station {station.name}, interval {loader.interval}')
        return loader

    def run(self):
        for loader in self.loaders:
            self.scheduler.enter(1, 0, self._loader_fetch, (loader,))

        self.scheduler.run()
        return 0

    def sync(self, start_date: datetime.date, end_date: datetime.date | None = None):
        for loader in self.loaders:
            for date in _date_range(start_date, end_date if end_date is not None else loader.today()):
                logger.info(f'Syncing {loader.station.name} for {date}')
                self._loader_fetch(loader, date=date, fetch_yesterday=False)

    def _schedule_next(self, loader: Loader, sync_time: datetime.datetime):
        if loader.interval is None:
            interval = self.DEFAULT_FETCH_INTERVAL
        else:
            interval = loader.interval

        next_sync_time = sync_time + interval
        logger.debug(f'Scheduling next fetch for {loader.station.name} at {next_sync_time} ({interval} from now)')
        self.scheduler.enter(interval.total_seconds(), 0, self._loader_fetch, (loader,))

    def _loader_fetch(self, loader: Loader, date: datetime.date | None = None, fetch_yesterday: bool = True):
        now = datetime.datetime.now(datetime.UTC)

        error = None
        try:
            fetch_date = date if date is not None else loader.today()
            logger.debug(f'Fetching data from {loader.station.name}, {fetch_date}')
            loader.fetch_and_persist(self.db, fetch_date, fetch_yesterday)
        except Loader.LoaderException as e:
            logger.exception(f'Failed to fetch data from {loader.station.name}: {e}')
            error = f'{e}: {e.__cause__}' if e.__cause__ else str(e)
        except Exception as e:
            logger.exception(f'Unexpected error while fetching data from {loader.station.name}: {e}')
            error = f'{type(e).__name__}: {e}'

        # only the regular fetches report the status, not syncing of past days
        if date is None:
            self._set_status(loader.station, now, error)

        self._schedule_next(loader, now)

    def _set_status(self, station: model.Station, time: datetime.datetime, error: str | None):
        if error is None:
            values = {model.Station.last_success_at: time}
        else:
            values = {model.Station.last_error_at: time, model.Station.last_error: error}

        try:
            model.Station.update(values).where(model.Station.id == station.id).execute()
        except Exception:
            logger.exception(f'Failed to store the fetch status of {station.name}')
