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

    def test_failedMigrationRollsBack(self):
        with self.assertRaises(peewee.OperationalError):
            migrate(self.db, [['CREATE TABLE a (x INTEGER)', 'syntax error']])
        self.assertEqual(schema_version(self.db), 0)
        self.assertEqual(self.db.get_tables(), [])

    def test_newerSchema(self):
        self.db.pragma('user_version', 99)
        with self.assertRaises(RuntimeError):
            migrate(self.db)
