"""
Slowly fetch the playlists of past days, next to the running daemon.

    python -m playlister.backfill --years 2

Goes from yesterday to the past, one request at a time with a pause after each, so the most recent years
are complete first. What is done is recorded in a journal next to the database: the program can be stopped
at any time and continues where it ended when started again. Days which failed are not in the journal,
so another run retries them.
"""

import argparse
import collections
import datetime
import os
import random
import sys
import time

import peewee
import requests
from loguru import logger

import playlister.db
import playlister.migrations
from playlister import model
from playlister.daemon.loaders import Loader
from playlister.daemon.persist import DatabaseWriter

# Czech Radio has no playlists before this day, of any station (checked 2026-12-19)
FIRST_DAY = datetime.date(2020, 11, 29)

DELAY = 5.0  # seconds between requests; the daemon itself makes one in about 6 seconds
RETRY_DELAYS = [60, 120, 300, 900, 1800]  # seconds, when the server or the network fails
MAX_MISSING_DAYS = 60  # in a row, then the station is taken as not existing yet

ONE_DAY = datetime.timedelta(days=1)


class Journal:
    """Finished days of stations, a line for each: day, station id, number of plays or '-' without a playlist"""

    def __init__(self, path: str):
        self.path = path
        self.done: dict[tuple[datetime.date, int], int | None] = {}
        if os.path.exists(path):
            with open(path) as f:
                for line in f:
                    if not line.endswith('\n'):
                        break  # torn by a crash, the day is fetched again
                    day, station_id, plays = line.split()
                    key = datetime.date.fromisoformat(day), int(station_id)
                    self.done[key] = None if plays == '-' else int(plays)
            self._drop_torn_line()

    def _drop_torn_line(self):
        with open(self.path, 'rb+') as f:
            f.truncate(f.read().rfind(b'\n') + 1)

    def add(self, day: datetime.date, station_id: int, plays: int | None):
        self.done[day, station_id] = plays
        with open(self.path, 'a') as f:
            f.write(f"{day} {station_id} {'-' if plays is None else plays}\n")


def is_missing(error: Loader.LoaderException) -> bool:
    """The source has no playlist for the day: Czech Radio responds 200 with an empty body"""
    return getattr(error.__cause__, 'doc', None) == ''


def retry_after(error: Exception) -> float | None:
    """
    Seconds to wait before another attempt, at least; None when it would not help.
    """
    cause = error.__cause__ if isinstance(error, Loader.LoaderException) else error
    if isinstance(cause, peewee.OperationalError):  # the database is locked
        return 0
    if isinstance(cause, requests.exceptions.JSONDecodeError) or not isinstance(cause, requests.exceptions.RequestException):
        return None
    if cause.response is None:  # timeout, no connection
        return 0
    if cause.response.status_code != 429 and cause.response.status_code < 500:
        return None
    value = cause.response.headers.get('Retry-After', '')
    return int(value) if value.isdigit() else 0


class Backfill:
    def __init__(self, db: peewee.Database, loaders: list[Loader], journal: Journal, delay: float = DELAY, sleep=time.sleep):
        self.db = db
        self.loaders = loaders
        self.journal = journal
        self.delay = delay
        self.sleep = sleep

    def remaining(self, start: datetime.date, end: datetime.date) -> int:
        days = (end - start).days + 1
        ids = {loader.station.id for loader in self.loaders}
        return days * len(ids) - sum(1 for day, station_id in self.journal.done if start <= day <= end and station_id in ids)

    def run(self, start: datetime.date, end: datetime.date) -> int:
        """Returns the number of failed days of stations"""
        failed = 0
        active = list(self.loaders)
        seen = set()  # stations with some playlist, only these can end
        missing = collections.Counter()  # days without a playlist in a row

        day = end
        while day >= start and active:
            requested = plays = 0
            for loader in list(active):
                station = loader.station
                key = day, station.id

                # the finished days are gone through too, to count the missing ones the same way after a restart
                if key not in self.journal.done:
                    requested += 1
                    try:
                        self.journal.add(day, station.id, self._fetch(loader, day))
                    except Exception as e:
                        failed += 1
                        logger.error(f'{station.name} {day} failed, skipping: {e!r}, caused by {e.__cause__!r}')
                    self.sleep(self.delay * random.uniform(0.8, 1.2))

                if key not in self.journal.done:
                    continue
                count = self.journal.done[key]
                if count is None:
                    missing[station.id] += 1
                else:
                    plays += count
                    seen.add(station.id)
                    missing[station.id] = 0

                if station.id in seen and missing[station.id] >= MAX_MISSING_DAYS:
                    logger.info(f'{station.name} has no playlist for {MAX_MISSING_DAYS} days before '
                                f'{day + MAX_MISSING_DAYS * ONE_DAY}, not going further')
                    active.remove(loader)

            if requested:
                left = (day - start).days * len(active)
                logger.info(f'{day}: {plays} plays, {requested} requests, {failed} failed so far; '
                            f'at most {left} requests left, {duration(left * self.delay)}')
            day -= ONE_DAY

        return failed

    def _fetch(self, loader: Loader, day: datetime.date) -> int | None:
        """Number of plays, None if there is no playlist"""
        for retry_delay in [*RETRY_DELAYS, None]:
            try:
                tracks = loader.fetch(day, fetch_yesterday=False)
                # IMMEDIATE waits for the daemon's writes; a read transaction could not be upgraded after them
                with self.db.atomic('IMMEDIATE'):
                    DatabaseWriter(self.db, loader.station).write(datetime.datetime.now(datetime.UTC), tracks)
                return len(tracks)
            except Exception as e:
                if isinstance(e, Loader.LoaderException) and is_missing(e):
                    return None
                wait = retry_after(e)
                if wait is None or retry_delay is None:
                    raise
                wait = max(wait, retry_delay)
                logger.warning(f'{loader.station.name} {day}: {e.__cause__ or e!r}, next attempt in {wait} s')
                self.sleep(wait)


def duration(seconds: float) -> str:
    hours = round(seconds / 3600)
    return f'{hours // 24} d {hours % 24} h'


def years_ago(day: datetime.date, years: int) -> datetime.date:
    try:
        return day.replace(year=day.year - years)
    except ValueError:  # February 29
        return day.replace(year=day.year - years, day=28)


def main():
    parser = argparse.ArgumentParser(prog='python -m playlister.backfill', description='Slowly fetch the playlists of past days')
    parser.add_argument('--db-path', default=os.environ.get('PLAYLISTER_DB_PATH'), help='default $PLAYLISTER_DB_PATH')
    parser.add_argument('--journal', help='file with the finished days, default <db path>.backfill')
    since = parser.add_mutually_exclusive_group()
    since.add_argument('--years', type=int, help='how many years back')
    since.add_argument('--start', type=datetime.date.fromisoformat, help=f'the oldest day, default {FIRST_DAY}')
    parser.add_argument('--end', type=datetime.date.fromisoformat, help='the most recent day, default yesterday')
    parser.add_argument('--delay', type=float, default=DELAY, help='seconds between requests, default %(default)s')
    parser.add_argument('--inactive', action='store_true', help='also the stations which the daemon does not fetch any more')
    parser.add_argument('--dry-run', action='store_true', help='only print how much there is to fetch')
    args = parser.parse_args()

    if not args.db_path:
        parser.error('--db-path or PLAYLISTER_DB_PATH is required')
    if not os.path.exists(args.db_path):
        parser.error(f'{args.db_path} does not exist, the daemon creates it')
    if args.delay < 1:
        parser.error('--delay under 1 second is not nice to the radio')

    logger.remove()
    logger.add(sys.stderr, level=os.environ.get('PLAYLISTER_LOG_LEVEL', 'info').upper())

    db = playlister.db.open_database(args.db_path)
    if playlister.migrations.schema_version(db) != len(playlister.migrations.MIGRATIONS):
        sys.exit('The database has a different schema version, run the same version as the daemon')

    stations = model.Station.select().order_by(model.Station.id)
    if not args.inactive:
        stations = stations.where(model.Station.active)
    loaders = [Loader.for_station(s) for s in stations]

    yesterday = min(loader.today() for loader in loaders) - ONE_DAY
    end = min(args.end or yesterday, yesterday)  # today is not complete yet
    start = max(args.start or (years_ago(yesterday, args.years) if args.years else FIRST_DAY), FIRST_DAY)

    backfill = Backfill(db, loaders, Journal(args.journal or f'{args.db_path}.backfill'), args.delay)
    remaining = backfill.remaining(start, end)
    logger.info(f'{len(loaders)} stations from {end} back to {start}: at most {remaining} requests, '
                f'{duration(remaining * args.delay)}')
    if args.dry_run:
        return 0

    failed = backfill.run(start, end)
    logger.info(f'Finished, {failed} failed' + (', run again to retry them' if failed else ''))
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
