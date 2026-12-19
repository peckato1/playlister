from playlister import model
from playlister.stations import Station, sync_stations
from tests.DBTest import DBTest


class TestSyncStations(DBTest):
    def test_insertAndUpdate(self):
        sync_stations(self.db, [Station(10, 'A', 'L', {'k1': 'v1', 'k2': 'v2'})])
        sync_stations(self.db, [Station(10, 'B', 'L', {'k1': 'v3'}), Station(11, 'C', 'L', {})])

        self.assertDbEqual(model.Station, [
            {'id': 1, 'name': 'station1', 'loader_class': 'loader1', 'loader_interval': None},
            {'id': 2, 'name': 'station2', 'loader_class': 'loader1', 'loader_interval': None},
            {'id': 10, 'name': 'B', 'loader_class': 'L', 'loader_interval': None},
            {'id': 11, 'name': 'C', 'loader_class': 'L', 'loader_interval': None},
        ])
        self.assertDbEqual(model.LoaderParams, [
            {'station': 10, 'key': 'k1', 'value': 'v3'},
        ])
