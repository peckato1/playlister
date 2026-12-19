import datetime
import json
import os
import tempfile

import requests

from playlister import backfill, model
from playlister.daemon.data import Played
from playlister.daemon.loaders import Loader
from tests.DBTest import DBTest

END = datetime.date(2025, 6, 30)


def day(days_ago):
    return END - datetime.timedelta(days=days_ago)


def http_error(status, headers=None):
    response = requests.Response()
    response.status_code = status
    response.headers.update(headers or {})
    return requests.exceptions.HTTPError(response=response)


class ScriptedLoader(Loader):
    """Days in `errors` fail with the listed causes first, days from `first_day` on have one play"""

    def __init__(self, station, first_day=datetime.date.min, errors=None):
        super().__init__(station, None)
        self.first_day = first_day
        self.errors = errors or {}
        self.requests = []

    def fetch(self, day, fetch_yesterday):
        assert not fetch_yesterday
        self.requests.append(day)
        if self.errors.get(day):
            raise Loader.LoaderException('Failed') from self.errors[day].pop(0)
        if day < self.first_day:
            raise Loader.LoaderException('Invalid') from requests.exceptions.JSONDecodeError('Expecting value', '', 0)
        return [Played(datetime.datetime.combine(day, datetime.time(12), datetime.UTC), 'track', 'interpret')]


class TestBackfill(DBTest):
    def setUp(self):
        super().setUp()
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = os.path.join(tmp.name, 'journal')
        self.sleeps = []

    def run_backfill(self, loader, days):
        job = backfill.Backfill(self.db, [loader], backfill.Journal(self.path), delay=5, sleep=self.sleeps.append)
        return job.run(day(days - 1), END)

    def test_fromTheMostRecentDayWithPauses(self):
        loader = ScriptedLoader(self.station1)
        self.assertEqual(self.run_backfill(loader, 3), 0)
        self.assertEqual(loader.requests, [day(0), day(1), day(2)])
        self.assertEqual(model.TrackPlayed.select().count(), 3)
        self.assertEqual(len(self.sleeps), 3)
        self.assertTrue(all(4 <= s <= 6 for s in self.sleeps))

    def test_continuesAfterRestart(self):
        self.run_backfill(ScriptedLoader(self.station1), 2)
        with open(self.path, 'a') as f:
            f.write('2025-06-2')  # torn by a crash

        loader = ScriptedLoader(self.station1)
        self.run_backfill(loader, 4)
        self.assertEqual(loader.requests, [day(2), day(3)])
        self.assertEqual(len(backfill.Journal(self.path).done), 4)

    def test_retriesServerErrors(self):
        loader = ScriptedLoader(self.station1, errors={day(0): [
            http_error(503), http_error(429, {'Retry-After': '1000'}), requests.exceptions.ConnectTimeout()]})
        self.assertEqual(self.run_backfill(loader, 1), 0)
        self.assertEqual(self.sleeps[:3], [60, 1000, 300])
        self.assertEqual(model.TrackPlayed.select().count(), 1)

    def test_failedDaysAreSkippedAndRetriedByTheNextRun(self):
        invalid = requests.exceptions.JSONDecodeError('Expecting value', '<html>', 0)
        loader = ScriptedLoader(self.station1, errors={
            day(0): [http_error(404)], day(1): [KeyError('track')], day(2): [invalid],
            day(3): [http_error(500) for _ in range(len(backfill.RETRY_DELAYS) + 1)]})
        self.assertEqual(self.run_backfill(loader, 5), 4)
        self.assertEqual(model.TrackPlayed.select().count(), 1)

        self.assertEqual(self.run_backfill(loader, 5), 0)
        self.assertEqual(model.TrackPlayed.select().count(), 5)

    def test_stopsBeforeTheStationExisted(self):
        loader = ScriptedLoader(self.station1, first_day=day(9))
        self.run_backfill(loader, 300)
        self.assertEqual(len(loader.requests), 10 + backfill.MAX_MISSING_DAYS)

        again = ScriptedLoader(self.station1, first_day=day(9))
        self.run_backfill(again, 300)
        self.assertEqual(again.requests, [])

    def test_continuesToTheDaysOfAStationWhichEnded(self):
        errors = {day(i): [json.JSONDecodeError('Expecting value', '', 0)] for i in range(100)}
        loader = ScriptedLoader(self.station1, errors=errors)
        self.run_backfill(loader, 101)
        self.assertEqual(model.TrackPlayed.select().count(), 1)
