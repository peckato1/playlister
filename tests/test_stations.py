from playlister import model
from playlister.stations import Station, sync_stations
from tests.DBTest import DBTest


NO_STATUS = {'last_success_at': None, 'last_error_at': None, 'last_error': None}


class TestSyncStations(DBTest):
    def test_insertAndUpdate(self):
        sync_stations(self.db, [Station(10, 'A', 'L', {'k1': 'v1', 'k2': 'v2'})])
        sync_stations(self.db, [Station(10, 'B', 'L', {'k1': 'v3'}),
                                Station(11, 'C', 'L', {}, active=False, category='regional', url='https://c.example/')])

        self.assertDbEqual(model.Station, [
            {'id': 1, 'name': 'station1', 'loader_class': 'loader1', 'loader_interval': None, 'active': True, 'category': 'national', 'url': None, **NO_STATUS},
            {'id': 2, 'name': 'station2', 'loader_class': 'loader1', 'loader_interval': None, 'active': True, 'category': 'national', 'url': None, **NO_STATUS},
            {'id': 10, 'name': 'B', 'loader_class': 'L', 'loader_interval': None, 'active': True, 'category': 'national', 'url': None, **NO_STATUS},
            {'id': 11, 'name': 'C', 'loader_class': 'L', 'loader_interval': None, 'active': False, 'category': 'regional', 'url': 'https://c.example/', **NO_STATUS},
        ])
        self.assertDbEqual(model.LoaderParams, [
            {'station': 10, 'key': 'k1', 'value': 'v3'},
        ])
