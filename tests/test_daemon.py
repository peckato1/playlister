import datetime
import unittest.mock

from playlister import model
from playlister.daemon import PlaylisterDaemon
from playlister.daemon.loaders import Loader
from tests.DBTest import DBTest


class FakeLoader(Loader):
    def fetch(self, day, fetch_yesterday):
        if self.station.name == 'station2':
            raise Loader.LoaderException('Failed to fetch') from ConnectionError('timed out')
        return []


class TestDaemon(DBTest):
    def setUp(self):
        super().setUp()
        model.Station.update(loader_class='FakeLoader').execute()
        self.daemon = PlaylisterDaemon(self.db)

    def status(self):
        return [(s.last_success_at is not None, s.last_error_at is not None, s.last_error)
                for s in model.Station.select().order_by(model.Station.id)]

    def test_status(self):
        for loader in self.daemon.loaders:
            self.daemon._loader_fetch(loader)
        self.assertEqual(self.status(), [(True, False, None), (False, True, 'Failed to fetch: timed out')])

    def test_inactiveStationsAreNotFetched(self):
        model.Station.update(active=False).where(model.Station.name == 'station2').execute()
        self.assertEqual([loader.station.name for loader in PlaylisterDaemon(self.db).loaders], ['station1'])

    def test_syncDoesNotReportStatus(self):
        with unittest.mock.patch.object(FakeLoader, 'fetch', return_value=[]):
            self.daemon.sync(datetime.date(2025, 1, 1), datetime.date(2025, 1, 2))
        self.assertEqual(self.status(), [(False, False, None), (False, False, None)])
