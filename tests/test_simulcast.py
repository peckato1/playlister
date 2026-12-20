import datetime
import unittest

import playlister.daemon.data as data
import playlister.db
import playlister.migrations
from playlister import model, simulcast
from playlister.daemon.persist import DatabaseWriter
from tests.DBTest import DBTest

T0 = datetime.datetime(2025, 2, 6, 12, 0, tzinfo=datetime.UTC)
MIN = datetime.timedelta(minutes=1)


def plays(*tracks, start=T0, every=4 * MIN):
    """Plays of the tracks one after another, None leaves the slot empty"""
    return [data.Played(start=start + i * every, interpret_name='I', track_name=track)
            for i, track in enumerate(tracks) if track is not None]


class TestSimulcast(DBTest):
    def setUp(self):
        super().setUp()
        self.station3 = model.Station.create(name="station3", loader_class="loader1")

    def write(self, station, entries):
        DatabaseWriter(self.db, station).write(T0, entries)

    def copies(self):
        """(station, track, minutes after T0) of the plays which are copies"""
        return sorted((p.station_id, p.track.name, int((p.start - T0) / MIN))
                      for p in model.TrackPlayed.select().where(model.TrackPlayed.simulcast))

    def test_sharedBroadcast(self):
        self.write(self.station1, plays('A', 'B', 'C'))
        self.write(self.station2, plays('A', 'B', 'C', start=T0 + 2 * MIN))
        self.write(self.station3, plays('A', 'B', 'C', start=T0 + 10 * MIN))
        self.assertEqual(self.copies(), [
            (2, 'A', 2), (2, 'B', 6), (2, 'C', 10),
            (3, 'A', 10), (3, 'B', 14), (3, 'C', 18),
        ])

    def test_independentOfTheOrderOfWriting(self):
        self.write(self.station3, plays('A', 'B', 'C', start=T0 + 10 * MIN))
        self.write(self.station2, plays('A', 'B', 'C', start=T0 + 2 * MIN))
        self.write(self.station1, plays('A', 'B', 'C'))
        self.assertEqual(self.copies(), [
            (2, 'A', 2), (2, 'B', 6), (2, 'C', 10),
            (3, 'A', 10), (3, 'B', 14), (3, 'C', 18),
        ])

    def test_playByPlay(self):
        """As the daemon writes them, a track after another"""
        for entry in plays('A', 'B', 'C'):
            self.write(self.station1, [entry])
            self.write(self.station2, [data.Played(start=entry.start + MIN, interpret_name='I',
                                                   track_name=entry.track_name)])
        self.assertEqual(self.copies(), [(2, 'A', 1), (2, 'B', 5), (2, 'C', 9)])

    def test_reordered(self):
        """Some of the tracks moved by up to the window"""
        self.write(self.station1, plays('A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'))
        self.write(self.station2, plays('H', 'B', 'C', 'D', 'E', 'F', 'G', 'A', start=T0 + MIN))
        self.assertEqual(sorted(c[1] for c in self.copies()), list('ABCDEFGH'))  # H on the first station

    def test_tooLate(self):
        self.write(self.station1, plays('A', 'B'))
        self.write(self.station2, plays('A', 'B', start=T0 + 31 * MIN))
        self.assertEqual(self.copies(), [])

    def test_otherCategory(self):
        """A national and a regional station do not share a broadcast"""
        model.Station.update(category='regional').where(model.Station.id == self.station3.id).execute()
        self.write(self.station1, plays('A'))
        self.write(self.station3, plays('A', start=T0 + MIN))
        self.assertEqual(self.copies(), [])

    def test_stationOnceInABroadcast(self):
        """The track played by a station again begins another broadcast, the plays of the other stations after it
        are its copies"""
        self.write(self.station1, plays('A', None, None, None, 'A'))
        self.write(self.station2, plays('A', None, None, None, 'A', start=T0 + MIN))
        self.write(self.station3, plays(None, None, None, None, None, 'A'))
        self.assertEqual(self.copies(), [(2, 'A', 1), (2, 'A', 17), (3, 'A', 20)])

    def test_longRun(self):
        """The stations take turns in playing the track for hours, each time a broadcast of both"""
        for i in range(20):
            self.write(self.station1 if i % 2 == 0 else self.station2, plays('A', start=T0 + i * 20 * MIN))
        copies = self.copies()
        self.assertEqual(copies, [(2, 'A', 20 + 40 * i) for i in range(10)])

        model.TrackPlayed.update(simulcast=True).execute()
        last = T0 + 19 * 20 * MIN
        simulcast.mark(self.db, last, last)  # of the run beginning hours before
        self.assertEqual(self.copies(), copies)

    def test_sameSecond(self):
        """The station with the lower id has the first play"""
        self.write(self.station2, plays('A', 'B'))
        self.write(self.station1, plays('A', 'B'))
        self.assertEqual(self.copies(), [(2, 'A', 0), (2, 'B', 4)])

    def test_otherStationOnly(self):
        """A track repeated by the same station is not a copy"""
        self.write(self.station1, plays('A', 'B', 'A', 'B', every=2 * MIN))
        self.assertEqual(self.copies(), [])

    def test_mark(self):
        self.write(self.station1, plays('A', 'B'))
        self.write(self.station2, plays('A', 'B', start=T0 + MIN))
        model.TrackPlayed.update(simulcast=False).execute()
        self.assertEqual(simulcast.mark(self.db, T0, T0 + MIN), 1)  # only the range
        self.assertEqual(self.copies(), [(2, 'A', 1)])


class TestMigration(unittest.TestCase):
    def setUp(self):
        self.db = playlister.db.open_database(':memory:')
        self.db.connect()

    def tearDown(self):
        self.db.close()

    def test_marksTheStoredPlays(self):
        """Migration 7 marks the plays stored before"""
        playlister.migrations.migrate(self.db, playlister.migrations.MIGRATIONS[:6])
        self.db.execute_sql("INSERT INTO station (id, name, loader_class) VALUES (1, 's1', 'L'), (2, 's2', 'L')")
        self.db.execute_sql("INSERT INTO interpret (id, name, name_norm) VALUES (1, 'i', 'i')")
        self.db.execute_sql("INSERT INTO track (id, name, name_norm, interpret_id) VALUES (1, 'a', 'a', 1), (2, 'b', 'b', 1)")
        day = 86400
        for station, offset in ((1, 0), (2, 60)):
            for start in (0, day):  # on two days
                self.db.execute_sql('INSERT INTO trackplayed (station_id, start, track_id, synced_at) VALUES '
                                    '(?, ?, 1, 0), (?, ?, 2, 0)',
                                    (station, start + offset, station, start + offset + 240))
        playlister.migrations.migrate(self.db)

        copies = 'SELECT station_id, start, track_id FROM trackplayed WHERE simulcast ORDER BY start'
        self.assertEqual(self.db.execute_sql(copies).fetchall(),
                         [(2, 60, 1), (2, 300, 2), (2, day + 60, 1), (2, day + 300, 2)])

    def test_noPlays(self):
        playlister.migrations.migrate(self.db)
        self.assertEqual(model.TrackPlayed.select().count(), 0)
