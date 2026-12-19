import unittest

import playlister.db
import playlister.migrations
from playlister import model
from playlister.model import Station


class DBTest(unittest.TestCase):
    def setUp(self):
        # in-memory database lives only as long as the connection, keep it open for the whole test
        self.db = playlister.db.open_database(':memory:')
        self.db.connect()
        playlister.migrations.migrate(self.db)

        self.station1 = Station.create(name="station1", loader_class="loader1")
        self.station2 = Station.create(name="station2", loader_class="loader1")

    def tearDown(self):
        self.db.close()

    def assertDbEqual(self, model: model.BaseModel, expected):
        db_entries = list(model.select())
        self.assertEqual(list(map(lambda x: x.__data__, db_entries)), expected)
