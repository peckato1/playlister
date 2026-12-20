import datetime
import unittest

import peewee

import playlister.db
from playlister import model
from playlister.migrations import MIGRATIONS, migrate, schema_version


def schema(db):
    return sorted(db.execute_sql("SELECT type, name, tbl_name, sql FROM sqlite_master").fetchall(), key=str)


class TestMigrations(unittest.TestCase):
    def setUp(self):
        self.db = playlister.db.open_database(':memory:')
        self.db.connect()

    def tearDown(self):
        self.db.close()

    def test_matchesModels(self):
        """Migrations must produce the schema peewee would create from the models"""
        migrate(self.db)
        self.assertEqual(schema_version(self.db), len(MIGRATIONS))

        expected_db = peewee.SqliteDatabase(':memory:')
        with expected_db.bind_ctx(model.MODELS):
            expected_db.create_tables(model.MODELS)
        self.assertEqual(schema(self.db), schema(expected_db))

    def test_playsWithIntegerTimes(self):
        """Migration 5 converts the stored plays"""
        migrate(self.db, MIGRATIONS[:4])
        self.db.execute_sql("INSERT INTO station (id, name, loader_class) VALUES (1, 's', 'L')")
        self.db.execute_sql("INSERT INTO interpret (id, name, name_norm) VALUES (1, 'i', 'i')")
        self.db.execute_sql("INSERT INTO track (id, name, name_norm, interpret_id) VALUES (1, 't', 't', 1)")
        self.db.execute_sql("INSERT INTO trackplayed (start, station_id, track_id, synced_at) VALUES "
                            "('2025-02-06 12:00:05.000000+00:00', 1, 1, '2025-02-06 12:03:00.000000+00:00')")
        migrate(self.db)

        self.assertEqual(self.db.execute_sql('SELECT station_id, start, track_id, synced_at FROM trackplayed').fetchall(),
                         [(1, 1738843205, 1, 1738843380)])
        played = model.TrackPlayed.get()
        self.assertEqual(played.start, datetime.datetime(2025, 2, 6, 12, 0, 5, tzinfo=datetime.UTC))
        self.assertEqual(played.synced_at, datetime.datetime(2025, 2, 6, 12, 3, tzinfo=datetime.UTC))

    def test_idempotent(self):
        migrate(self.db)
        migrate(self.db)
        self.assertEqual(schema_version(self.db), len(MIGRATIONS))

    def test_incremental(self):
        migrations = [['CREATE TABLE a (x INTEGER)'], ['ALTER TABLE a ADD COLUMN y INTEGER']]
        migrate(self.db, migrations[:1])
        self.db.execute_sql('INSERT INTO a (x) VALUES (1)')
        migrate(self.db, migrations)
        self.assertEqual(schema_version(self.db), 2)
        self.assertEqual(self.db.execute_sql('SELECT x, y FROM a').fetchall(), [(1, None)])

    def test_functionStep(self):
        def fill(db):
            db.execute_sql('INSERT INTO a (x) VALUES (1)')
        migrate(self.db, [['CREATE TABLE a (x INTEGER)', fill]])
        self.assertEqual(self.db.execute_sql('SELECT x FROM a').fetchall(), [(1,)])

    def test_failedMigrationRollsBack(self):
        with self.assertRaises(peewee.OperationalError):
            migrate(self.db, [['CREATE TABLE a (x INTEGER)', 'syntax error']])
        self.assertEqual(schema_version(self.db), 0)
        self.assertEqual(self.db.get_tables(), [])

    def test_newerSchema(self):
        self.db.pragma('user_version', 99)
        with self.assertRaises(RuntimeError):
            migrate(self.db)
