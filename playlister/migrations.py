"""
Database schema migrations.

The schema version is stored in SQLite's user_version. MIGRATIONS[i] brings
the schema from version i to i + 1, by SQL statements or functions which get
the database. Never change a migration once it has been released, append a new
one instead, and keep model.py in sync (a test checks that the migrated schema
matches the models).
"""

import collections.abc

import peewee
from loguru import logger

from . import simulcast

Step = str | collections.abc.Callable[[peewee.SqliteDatabase], None]

MIGRATIONS: list[list[Step]] = [
    # 1: initial schema
    [
        'CREATE TABLE "interpret" ("id" INTEGER NOT NULL PRIMARY KEY, "name" VARCHAR(255) NOT NULL, '
        '"name_norm" VARCHAR(255) NOT NULL)',
        'CREATE INDEX "interpret_name" ON "interpret" ("name")',
        'CREATE UNIQUE INDEX "interpret_name_norm" ON "interpret" ("name_norm")',

        'CREATE TABLE "interpretmetadata" ("interpret_id" INTEGER NOT NULL, "key" VARCHAR(255) NOT NULL, '
        '"value" VARCHAR(255) NOT NULL, FOREIGN KEY ("interpret_id") REFERENCES "interpret" ("id"))',
        'CREATE INDEX "interpretmetadata_interpret_id" ON "interpretmetadata" ("interpret_id")',
        'CREATE UNIQUE INDEX "interpretmetadata_interpret_id_key" ON "interpretmetadata" ("interpret_id", "key")',

        'CREATE TABLE "station" ("id" INTEGER NOT NULL PRIMARY KEY, "name" VARCHAR(255) NOT NULL, '
        '"loader_class" VARCHAR(255) NOT NULL, "loader_interval" INTEGER)',
        'CREATE UNIQUE INDEX "station_name" ON "station" ("name")',

        'CREATE TABLE "loaderparams" ("station_id" INTEGER NOT NULL, "key" VARCHAR(255) NOT NULL, '
        '"value" VARCHAR(255) NOT NULL, FOREIGN KEY ("station_id") REFERENCES "station" ("id"))',
        'CREATE INDEX "loaderparams_station_id" ON "loaderparams" ("station_id")',
        'CREATE UNIQUE INDEX "loaderparams_station_id_key" ON "loaderparams" ("station_id", "key")',

        'CREATE TABLE "track" ("id" INTEGER NOT NULL PRIMARY KEY, "name" VARCHAR(255) NOT NULL, '
        '"name_norm" VARCHAR(255) NOT NULL, "interpret_id" INTEGER NOT NULL, '
        'FOREIGN KEY ("interpret_id") REFERENCES "interpret" ("id"))',
        'CREATE INDEX "track_name" ON "track" ("name")',
        'CREATE INDEX "track_name_norm" ON "track" ("name_norm")',
        'CREATE INDEX "track_interpret_id" ON "track" ("interpret_id")',
        'CREATE UNIQUE INDEX "track_interpret_id_name_norm" ON "track" ("interpret_id", "name_norm")',

        'CREATE TABLE "trackmetadata" ("track_id" INTEGER NOT NULL, "key" VARCHAR(255) NOT NULL, '
        '"value" VARCHAR(255) NOT NULL, FOREIGN KEY ("track_id") REFERENCES "track" ("id"))',
        'CREATE INDEX "trackmetadata_track_id" ON "trackmetadata" ("track_id")',
        'CREATE UNIQUE INDEX "trackmetadata_track_id_key" ON "trackmetadata" ("track_id", "key")',

        'CREATE TABLE "trackplayed" ("start" DATETIME NOT NULL, "station_id" INTEGER NOT NULL, '
        '"track_id" INTEGER NOT NULL, "synced_at" DATETIME NOT NULL, '
        'PRIMARY KEY ("station_id", "start", "track_id"), '
        'FOREIGN KEY ("station_id") REFERENCES "station" ("id"), '
        'FOREIGN KEY ("track_id") REFERENCES "track" ("id"))',
        'CREATE INDEX "trackplayed_start" ON "trackplayed" ("start")',
        'CREATE INDEX "trackplayed_station_id" ON "trackplayed" ("station_id")',
        'CREATE INDEX "trackplayed_track_id" ON "trackplayed" ("track_id")',
    ],
    # 2: fetch status of stations
    [
        'ALTER TABLE "station" ADD COLUMN "last_success_at" DATETIME',
        'ALTER TABLE "station" ADD COLUMN "last_error_at" DATETIME',
        'ALTER TABLE "station" ADD COLUMN "last_error" TEXT',
    ],
    # 3: inactive stations are kept for their history but not fetched
    [
        'ALTER TABLE "station" ADD COLUMN "active" INTEGER NOT NULL DEFAULT 1',
    ],
    # 4: national or regional station
    [
        'ALTER TABLE "station" ADD COLUMN "category" VARCHAR(255) NOT NULL DEFAULT \'national\'',
    ],
    # 5: smaller plays: times as integers, no rowid; the station's index is the primary key
    [
        'DROP INDEX "trackplayed_start"',
        'DROP INDEX "trackplayed_station_id"',
        'DROP INDEX "trackplayed_track_id"',
        'ALTER TABLE "trackplayed" RENAME TO "trackplayed_old"',
        'CREATE TABLE "trackplayed" ("station_id" INTEGER NOT NULL, "start" INTEGER NOT NULL, '
        '"track_id" INTEGER NOT NULL, "synced_at" INTEGER NOT NULL, '
        'PRIMARY KEY ("station_id", "start", "track_id"), '
        'FOREIGN KEY ("station_id") REFERENCES "station" ("id"), '
        'FOREIGN KEY ("track_id") REFERENCES "track" ("id")) WITHOUT ROWID',
        'INSERT INTO "trackplayed" ("station_id", "start", "track_id", "synced_at") '
        'SELECT "station_id", unixepoch("start"), "track_id", unixepoch("synced_at") FROM "trackplayed_old"',
        'DROP TABLE "trackplayed_old"',
        'CREATE INDEX "trackplayed_start" ON "trackplayed" ("start")',
        'CREATE INDEX "trackplayed_track_id" ON "trackplayed" ("track_id")',
    ],
    # 6: web page of the station
    [
        'ALTER TABLE "station" ADD COLUMN "url" VARCHAR(255)',
    ],
    # 7: plays which are copies of a broadcast shared by several stations
    [
        'ALTER TABLE "trackplayed" ADD COLUMN "simulcast" INTEGER NOT NULL DEFAULT 0',
        simulcast.mark_all,
        'DROP INDEX "trackplayed_start"',
        'DROP INDEX "trackplayed_track_id"',
        'CREATE INDEX "trackplayed_start_simulcast" ON "trackplayed" ("start", "simulcast")',
        'CREATE INDEX "trackplayed_track_id_simulcast" ON "trackplayed" ("track_id", "simulcast")',
    ],
]


def schema_version(db: peewee.SqliteDatabase) -> int:
    return db.pragma('user_version')


def migrate(db: peewee.SqliteDatabase, migrations: list[list[Step]] = MIGRATIONS):
    # IMMEDIATE takes the write lock before reading the version, so that two
    # processes starting at once cannot both apply the same migration
    with db.atomic('IMMEDIATE'):
        version = schema_version(db)
        if version > len(migrations):
            raise RuntimeError(f"Database schema version {version} is newer than this program ({len(migrations)})")

        for i, steps in enumerate(migrations[version:], start=version + 1):
            logger.info(f"Migrating database schema to version {i}")
            for step in steps:
                if callable(step):
                    step(db)
                else:
                    db.execute_sql(step)
            db.pragma('user_version', i)
