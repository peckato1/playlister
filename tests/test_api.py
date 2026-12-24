import concurrent.futures
import datetime
import os
import pathlib
import re
import sqlite3
import tempfile
import threading
import unittest
import unittest.mock

import fastapi.testclient
import loguru

import playlister.api
import playlister.db
import playlister.migrations
from playlister import model
from playlister.api.limit import ExpensiveRequestsMiddleware, ResponseCache
from playlister.daemon import data
from playlister.daemon.loaders import Loader
from playlister.daemon.persist import DatabaseWriter


T0 = datetime.datetime(2025, 2, 6, 12, 0, tzinfo=datetime.UTC)


class NowTestLoader(Loader):
    responses: dict[str, data.NowPlaying | Exception] = {}

    def now(self):
        res = self.responses[self.station.name]
        if isinstance(res, Exception):
            raise res
        return res


class TestApi(unittest.TestCase):
    def setUp(self):
        self.tmpdir = tempfile.TemporaryDirectory()
        self.path = path = str(pathlib.Path(self.tmpdir.name) / 'test.sqlite')

        db = playlister.db.open_database(path)
        with db:
            playlister.migrations.migrate(db)
            station1 = model.Station.create(name='Radiožurnál', loader_class='NowTestLoader')
            station2 = model.Station.create(name='Dvojka', loader_class='NowTestLoader')
            model.Station.create(name='Vltava', loader_class='NowTestLoader', active=False)
            DatabaseWriter(db, station1).write(T0, [
                data.Played(start=T0, interpret_name='ČECHOMOR', track_name='Proměny'),
                data.Played(start=T0 + datetime.timedelta(minutes=5), interpret_name='A_B', track_name='X'),
            ])
            DatabaseWriter(db, station2).write(T0, [
                data.Played(start=T0 + datetime.timedelta(hours=1), interpret_name='Čechomor', track_name='PROMĚNY'),
            ])

        self.client = fastapi.testclient.TestClient(playlister.api.create_app(path))

    def tearDown(self):
        self.tmpdir.cleanup()

    def get(self, url, status_code=200, **params):
        r = self.client.get(url, params=params)
        self.assertEqual(r.status_code, status_code, r.text)
        return r.json()

    def played_ids(self, url='/api/v1/played', **params):
        return [(e['station']['id'], e['track']['id']) for e in self.get(url, **params)['data']]

    def test_played(self):
        res = self.get('/api/v1/played')
        self.assertEqual(res['pagination'], {'total': 3, 'page': 1, 'last_page': 1, 'limit': 500})
        self.assertEqual(res['data'][0], {
            'start': '2025-02-06T13:00:00Z',
            'synced_at': '2025-02-06T12:00:00Z',
            'station': {'id': 2, 'name': 'Dvojka', 'loader_interval': None, 'active': True, 'category': 'national', 'url': None},
            'track': {'id': 1, 'name': 'Proměny', 'interpret': {'id': 1, 'name': 'ČECHOMOR'}},
            'simulcast': False,
        })

    def test_endpoints(self):
        self.assertEqual(self.played_ids('/api/v1/stations/1/played'), [(1, 2), (1, 1)])
        self.assertEqual(self.played_ids('/api/v1/interprets/1/played'), [(2, 1), (1, 1)])
        self.assertEqual(self.played_ids('/api/v1/tracks/2/played'), [(1, 2)])
        self.assertEqual(self.played_ids('/api/v1/interprets/1/played', station=2), [(2, 1)])
        self.assertEqual(self.played_ids('/api/v1/tracks/1/played', station=1), [(1, 1)])
        self.assertEqual(self.played_ids('/api/v1/tracks/2/played', station=2), [])
        self.assertEqual(self.played_ids('/api/v1/interprets/1/played', since='2025-02-06T12:00:00Z',
                                         until='2025-02-06T13:00:00Z'), [(1, 1)])  # until is exclusive
        self.assertEqual(self.played_ids('/api/v1/tracks/1/played', since='2025-02-06T12:30:00Z', station=1), [])
        self.get('/api/v1/tracks/1/played', 400, since='2025-02-06T12:30:00')  # without a timezone
        self.assertEqual(self.get('/api/v1/stations/2')['name'], 'Dvojka')
        self.assertEqual(self.get('/api/v1/interprets/2')['name'], 'A_B')
        self.assertEqual(self.get('/api/v1/tracks/2')['interpret']['name'], 'A_B')
        self.assertEqual([e['id'] for e in self.get('/api/v1/stations')['data']], [1, 2, 3])
        self.assertEqual([e['id'] for e in self.get('/api/v1/interprets')['data']], [1, 2])
        self.assertEqual([e['id'] for e in self.get('/api/v1/interprets/1/tracks')['data']], [1])
        self.assertEqual([e['id'] for e in self.get('/api/v1/tracks')['data']], [1, 2])

    def test_pagination(self):
        res = self.get('/api/v1/played', limit=2, page=2)
        self.assertEqual(res['pagination'], {'total': 3, 'page': 2, 'last_page': 2, 'limit': 2})
        self.assertEqual(len(res['data']), 1)

        self.get('/api/v1/played', 422, limit=0)
        self.get('/api/v1/played', 422, limit=1001)
        self.get('/api/v1/played', 422, page=0)

    def test_sort(self):
        self.assertEqual(self.played_ids(sort='+synced;+start'), [(1, 1), (1, 2), (2, 1)])
        self.assertEqual([e['name'] for e in self.get('/api/v1/stations', sort='+station')['data']],
                         ['Dvojka', 'Radiožurnál', 'Vltava'])
        self.assertEqual([e['name'] for e in self.get('/api/v1/stations', sort='-station')['data']],
                         ['Vltava', 'Radiožurnál', 'Dvojka'])

    def test_readonly(self):
        with self.assertRaises(Exception):
            model.Station.create(name='x', loader_class='L')

    def test_searchDatetime(self):
        self.assertEqual(self.played_ids(query='start>=2025-02-06T12:30:00Z'), [(2, 1)])
        self.assertEqual(self.played_ids(query='start>=2025-02-06T12:30:00.000Z'), [(2, 1)])  # dayjs.toISOString()
        self.assertEqual(self.played_ids(query='start<=2025-02-06T13:04:00+01:00'), [(1, 1)])
        self.assertEqual(self.played_ids(query='start>=2025-02-06T12:01:00Z;start<2025-02-06T13:00:00Z'), [(1, 2)])

    def test_searchName(self):
        self.assertEqual(self.played_ids(query='interpret~=čech'), [(2, 1), (1, 1)])
        self.assertEqual(self.played_ids(query='track~=PROMĚ'), [(2, 1), (1, 1)])
        self.assertEqual(self.played_ids(query='station~=dvoj'), [(2, 1)])
        self.assertEqual(self.played_ids(query='interpret~=_'), [(1, 2)])
        self.assertEqual(self.played_ids(query='interpret~=%'), [])
        self.assertEqual([e['id'] for e in self.get('/api/v1/interprets', query='interpret~=ČECH')['data']], [1])

    def test_search(self):
        def search(q, **params):
            res = self.get('/api/v1/search', q=q, **params)
            return ([(e['interpret']['name'], e['plays']) for e in res['interprets']],
                    [(e['track']['name'], e['plays']) for e in res['tracks']])

        self.assertEqual(search('čech'), ([('ČECHOMOR', 2)], [('Proměny', 2)]))  # track by its interpret's name
        self.assertEqual(search('ČECHOMOR proměny'), ([], [('Proměny', 2)]))
        self.assertEqual(search('prom'), ([], [('Proměny', 2)]))
        self.assertEqual(search('_'), ([('A_B', 1)], [('X', 1)]))
        self.assertEqual(search('%'), ([], []))
        self.assertEqual(search('o', limit=1), ([('ČECHOMOR', 2)], [('Proměny', 2)]))
        self.get('/api/v1/search', 422, q='')

    def test_searchRanking(self):
        db = playlister.db.open_database(self.path)
        with db:
            station = model.Station.get_by_id(1)
            DatabaseWriter(db, station).write(T0, [
                data.Played(start=T0 + datetime.timedelta(minutes=i), interpret_name='Moře', track_name='Bouřka')
                for i in range(10, 15)
            ] + [data.Played(start=T0 + datetime.timedelta(minutes=20), interpret_name='Nemoře', track_name='Moře')])

        res = self.get('/api/v1/search', q='moře')
        self.assertEqual([e['interpret']['name'] for e in res['interprets']], ['Moře', 'Nemoře'])  # exact match first
        self.assertEqual([e['track']['name'] for e in res['tracks']], ['Moře', 'Bouřka'])
        res = self.get('/api/v1/search', q='mo')
        self.assertEqual([e['interpret']['name'] for e in res['interprets']], ['Moře', 'ČECHOMOR', 'Nemoře'])  # prefix first
        self.assertEqual([e['track']['name'] for e in res['tracks']], ['Moře', 'Bouřka', 'Proměny'])
        res = self.get('/api/v1/search', q='ř')
        self.assertEqual([e['interpret']['name'] for e in res['interprets']], ['Moře', 'Nemoře'])  # then most played

    def test_invalidQuery(self):
        self.get('/api/v1/played', 400, query='interpret')
        self.get('/api/v1/played', 400, query='foo~=x')
        self.get('/api/v1/played', 400, sort='-foo')
        self.get('/api/v1/played', 400, query='start>=yesterday')
        self.get('/api/v1/played', 400, query='start>=2025-19-01T00:00:00Z')
        self.get('/api/v1/stations', 400, query='track~=x')  # not joined in this endpoint
        self.get('/api/v1/interprets', 400, sort='+track')

    def test_topTracks(self):
        def top(**params):
            return [(e['track']['id'], e['plays']) for e in self.get('/api/v1/stats/top-tracks', **params)]

        self.assertEqual(self.get('/api/v1/stats/top-tracks', limit=1), [{
            'track': {'id': 1, 'name': 'Proměny', 'interpret': {'id': 1, 'name': 'ČECHOMOR'}},
            'plays': 2,
        }])
        self.assertEqual(top(), [(1, 2), (2, 1)])
        self.assertEqual(top(station=1), [(1, 1), (2, 1)])
        self.assertEqual(top(interpret=2), [(2, 1)])
        self.assertEqual(top(since='2025-02-06T12:30:00Z'), [(1, 1)])
        self.assertEqual(top(until='2025-02-06T13:00:00+01:00'), [])
        self.assertEqual(top(until='2025-02-06T12:05:00Z'), [(1, 1)])
        self.get('/api/v1/stats/top-tracks', 400, since='2025-02-06T12:30:00')
        self.get('/api/v1/stats/top-tracks', 422, limit=0)

    def test_topInterprets(self):
        self.assertEqual(self.get('/api/v1/stats/top-interprets'), [
            {'interpret': {'id': 1, 'name': 'ČECHOMOR'}, 'plays': 2},
            {'interpret': {'id': 2, 'name': 'A_B'}, 'plays': 1},
        ])
        self.assertEqual([e['plays'] for e in self.get('/api/v1/stats/top-interprets', station=2)], [1])

    def test_playsByMonth(self):
        now = datetime.datetime.now(datetime.UTC)
        months_since_feb_2025 = (now.year - 2025) * 12 + now.month - 2

        res = self.get('/api/v1/tracks/1/plays-by-month')
        self.assertEqual(len(res), months_since_feb_2025 + 1)  # up to the current month
        self.assertEqual(res[0], {'month': '2025-02', 'plays': 2})
        self.assertEqual(set(e['plays'] for e in res[1:]), {0})

        self.assertEqual(self.get('/api/v1/interprets/1/plays-by-month', station=2)[0], {'month': '2025-02', 'plays': 1})
        self.assertEqual(self.get('/api/v1/tracks/1/plays-by-month', station=999), [])

    def test_playsByDay(self):
        db = playlister.db.open_database(self.path)
        with db:
            DatabaseWriter(db, model.Station.get_by_id(1)).write(T0, [
                # in Prague already the next day
                data.Played(start=datetime.datetime(2025, 2, 6, 23, 30, tzinfo=datetime.UTC),
                            interpret_name='ČECHOMOR', track_name='Proměny'),
            ])

        self.assertEqual(self.get('/api/v1/tracks/1/plays-by-day'), [
            {'day': '2025-02-06', 'plays': 2},
            {'day': '2025-02-07', 'plays': 1},
        ])
        self.assertEqual(self.get('/api/v1/tracks/1/plays-by-day', station=2), [{'day': '2025-02-06', 'plays': 1}])
        self.assertEqual(self.get('/api/v1/interprets/1/plays-by-day', since='2025-02-06T12:30:00Z',
                                  until='2025-02-07T00:00:00+01:00'), [{'day': '2025-02-06', 'plays': 1}])
        self.assertEqual(self.get('/api/v1/interprets/2/plays-by-day'), [{'day': '2025-02-06', 'plays': 1}])
        self.get('/api/v1/tracks/1/plays-by-day', 400, since='2025-02-06T12:30:00')

    def test_category(self):
        with sqlite3.connect(self.path) as conn:
            conn.execute("UPDATE station SET category = 'regional' WHERE name = 'Dvojka'")
        conn.close()
        # the plays: track 1 at 12:00 on Radiožurnál and 13:00 on Dvojka, track 2 at 12:05 on Radiožurnál
        self.assertEqual(self.played_ids('/api/v1/interprets/1/played', category='regional'), [(2, 1)])
        self.assertEqual(self.played_ids('/api/v1/interprets/1/played', category='national'), [(1, 1)])
        self.assertEqual(self.played_ids('/api/v1/interprets/1/played', category='foo'), [])
        self.assertEqual(self.get('/api/v1/stats/summary', category='national')['plays'], 2)
        self.assertEqual([e['track']['id'] for e in self.get('/api/v1/stats/top-tracks', category='regional')], [1])
        self.assertEqual(self.get('/api/v1/tracks/1/plays-by-month', category='regional')[0]['plays'], 1)
        self.assertEqual(self.get('/api/v1/interprets/1/plays-by-day', category='national'), [{'day': '2025-02-06', 'plays': 1}])
        # new on the regional stations, though played on a national one before
        self.assertEqual([e['track']['id'] for e in self.get('/api/v1/stats/new-tracks', since='2025-02-06T12:30:00Z',
                                                             category='regional')['data']], [1])
        self.assertEqual([e['track']['id'] for e in self.get('/api/v1/stats/trending', since='2025-02-06T12:30:00Z',
                                                             until='2025-02-06T13:30:00Z', category='regional')], [1])

    def test_playsByStation(self):
        def by_station(url, **params):
            return [(e['station']['name'], e['plays']) for e in self.get(url, **params)]

        self.assertEqual(by_station('/api/v1/interprets/1/plays-by-station'), [('Dvojka', 1), ('Radiožurnál', 1)])
        self.assertEqual(by_station('/api/v1/tracks/2/plays-by-station'), [('Radiožurnál', 1)])
        self.assertEqual(by_station('/api/v1/tracks/99/plays-by-station'), [])
        self.assertEqual(by_station('/api/v1/interprets/1/plays-by-station', until='2025-02-06T12:30:00Z'), [('Radiožurnál', 1)])

    def test_playsByHour(self):
        # T0 is Thursday 13:00 in Prague
        self.assertEqual(self.get('/api/v1/interprets/1/plays-by-hour'), [
            {'weekday': 3, 'hour': 13, 'plays': 1}, {'weekday': 3, 'hour': 14, 'plays': 1}])
        self.assertEqual(self.get('/api/v1/tracks/2/plays-by-hour'), [{'weekday': 3, 'hour': 13, 'plays': 1}])
        self.assertEqual(self.get('/api/v1/stations/1/plays-by-hour'), [{'weekday': 3, 'hour': 13, 'plays': 2, 'hours': 1}])
        self.assertEqual(self.get('/api/v1/stations/1/plays-by-hour', since='2025-02-06T12:01:00Z'),
                         [{'weekday': 3, 'hour': 13, 'plays': 1, 'hours': 1}])
        self.assertEqual(self.get('/api/v1/stations/3/plays-by-hour'), [])

    def test_stationPlaysByHourWithHours(self):
        """The hours of a station from its first play to the last one, for the plays in an hour on average"""
        db = playlister.db.open_database(self.path)
        with db:  # station 2 played at 14:00 on Thursday, then at 14:30 and at 14:00 the next Thursday
            DatabaseWriter(db, model.Station.get_by_id(2)).write(T0, [
                data.Played(start=T0 + datetime.timedelta(hours=1, minutes=30), interpret_name='A_B', track_name='X'),
                data.Played(start=T0 + datetime.timedelta(days=7, hours=1), interpret_name='A_B', track_name='X'),
            ])
        playlister.db.open_database(self.path, readonly=True)  # the models bound to the database of the API again

        cells = {(c['weekday'], c['hour']): (c['plays'], c['hours']) for c in self.get('/api/v1/stations/2/plays-by-hour')}
        self.assertEqual(cells, {(3, 14): (3, 2)})  # 1.5 plays in such an hour on average
        # of the period, a day of it: Thursday 14:00 once
        self.assertEqual(self.get('/api/v1/stations/2/plays-by-hour', until='2025-02-07T00:00:00Z'),
                         [{'weekday': 3, 'hour': 14, 'plays': 2, 'hours': 1}])

    def summary(self, url, **params):
        """The summary with only the ids of the first and the last station"""
        res = self.get(url, **params)
        for key in ('first_station', 'last_station'):
            res[key] = res[key] and res[key]['id']
        return res

    def test_summary(self):
        self.assertEqual(self.summary('/api/v1/interprets/1/summary'), {
            'plays': 2, 'stations': 2, 'tracks': 1,
            'first_played': '2025-02-06T12:00:00Z', 'first_station': 1, 'last_played': '2025-02-06T13:00:00Z',
            'last_station': 2,
        })
        self.assertEqual(self.summary('/api/v1/tracks/2/summary'), {
            'plays': 1, 'stations': 1, 'tracks': 1,
            'first_played': '2025-02-06T12:05:00Z', 'first_station': 1, 'last_played': '2025-02-06T12:05:00Z',
            'last_station': 1,
        })
        # the plays of interpret 1: 12:00 on Radiožurnál, 13:00 on Dvojka
        self.assertEqual(self.summary('/api/v1/interprets/1/summary', since='2025-02-06T12:30:00Z'), {
            'plays': 1, 'stations': 1, 'tracks': 1,
            'first_played': '2025-02-06T13:00:00Z', 'first_station': 2, 'last_played': '2025-02-06T13:00:00Z',
            'last_station': 2,
        })
        self.assertEqual(self.get('/api/v1/tracks/1/summary', station=1)['plays'], 1)
        self.get('/api/v1/tracks/99/summary', 404)
        self.get('/api/v1/interprets/99/summary', 404)

    def test_simulcast(self):
        """A broadcast shared by the stations is counted once, unless of one station"""
        db = playlister.db.open_database(self.path)
        with db:
            for station, offset in ((1, 0), (2, 1)):
                start = T0 + datetime.timedelta(hours=3, minutes=offset)
                DatabaseWriter(db, model.Station.get_by_id(station)).write(T0, [
                    data.Played(start=start, interpret_name='Shared', track_name='A'),
                    data.Played(start=start + datetime.timedelta(minutes=4), interpret_name='Shared', track_name='B'),
                ])
            track = model.Track.get(model.Track.name == 'A').id
            interpret = model.Interpret.get(model.Interpret.name == 'Shared').id
        playlister.db.open_database(self.path, readonly=True)  # the models bound to the database of the API again
        since = (T0 + datetime.timedelta(hours=2)).isoformat()

        def plays(entries):
            return {e['track']['name'] if 'track' in e else e['interpret']['name']: e['plays'] for e in entries}

        self.assertEqual([e['simulcast'] for e in self.get('/api/v1/played', since=since)['data'][:4]],
                         [True, False, True, False])
        self.assertEqual(plays(self.get('/api/v1/stats/top-tracks', since=since)), {'A': 1, 'B': 1})
        self.assertEqual(plays(self.get('/api/v1/stats/top-tracks', since=since, station=2)), {'A': 1, 'B': 1})
        self.assertEqual(plays(self.get('/api/v1/stats/top-interprets', since=since)), {'Shared': 2})
        self.assertEqual(plays(self.get('/api/v1/stats/new-tracks', since=since)['data']), {'A': 1, 'B': 1})
        self.assertEqual(plays(self.get('/api/v1/stats/trending', since=since)), {'A': 1, 'B': 1})
        self.assertEqual(plays(self.get('/api/v1/search', q='shared')['interprets']), {'Shared': 2})
        self.assertEqual(self.summary(f'/api/v1/tracks/{track}/summary'), {
            'plays': 1, 'stations': 2, 'tracks': 1,
            'first_played': '2025-02-06T15:00:00Z', 'first_station': 1, 'last_played': '2025-02-06T15:01:00Z',
            'last_station': 2,
        })
        self.assertEqual(self.get(f'/api/v1/tracks/{track}/summary', station=2)['plays'], 1)
        self.assertEqual(self.get('/api/v1/stats/summary', since=since)['plays'], 2)
        self.assertEqual(self.get(f'/api/v1/interprets/{interpret}/summary', station=2)['plays'], 2)
        self.assertEqual([e['plays'] for e in self.get(f'/api/v1/tracks/{track}/plays-by-station')], [1, 1])
        self.assertEqual(self.get(f'/api/v1/tracks/{track}/plays-by-day')[0]['plays'], 1)
        self.assertEqual(self.get(f'/api/v1/tracks/{track}/plays-by-hour')[0]['plays'], 1)
        self.assertEqual(self.get(f'/api/v1/tracks/{track}/plays-by-month')[0]['plays'], 1)
        self.assertEqual(self.get(f'/api/v1/interprets/{interpret}/plays-by-month', station=2)[0]['plays'], 2)
        self.assertEqual(sum(e['plays'] for e in self.get('/api/v1/stations/2/plays-by-hour', since=since)), 2)

    def test_statsSpan(self):
        self.assertEqual(self.get('/api/v1/stats/span'), {
            'first_played': '2025-02-06T12:00:00Z', 'last_played': '2025-02-06T13:00:00Z'})

    def test_statsSummary(self):
        self.assertEqual(self.summary('/api/v1/stats/summary', since='2025-02-06T12:05:00Z'), {
            'plays': 2, 'stations': 2, 'tracks': 2,
            'first_played': '2025-02-06T12:05:00Z', 'first_station': 1, 'last_played': '2025-02-06T13:00:00Z',
            'last_station': 2,
        })
        self.assertEqual(self.summary('/api/v1/stats/summary', since='2025-02-06T12:30:00Z')['first_station'], 2)
        self.assertEqual(self.summary('/api/v1/stats/summary', until='2025-02-06T12:30:00Z')['last_station'], 1)
        self.assertEqual(self.get('/api/v1/stats/summary', station=2)['plays'], 1)
        self.assertEqual(self.get('/api/v1/stats/summary', since='2026-01-01T00:00:00Z'), {
            'plays': 0, 'stations': 0, 'tracks': 0, 'first_played': None, 'first_station': None, 'last_played': None,
            'last_station': None,
        })

    def test_trending(self):
        def trending(**params):
            return [(e['track']['id'], e['plays'], e['previous_plays']) for e in self.get('/api/v1/stats/trending', **params)]

        # the plays: track 1 at 12:00 (station 1) and 13:00 (station 2), track 2 at 12:05 (station 1)
        self.assertEqual(trending(since='2025-02-06T11:00:00Z', until='2025-02-06T14:00:00Z'), [(1, 2, 0), (2, 1, 0)])
        self.assertEqual(trending(since='2025-02-06T11:00:00Z', until='2025-02-06T14:00:00Z', limit=1), [(1, 2, 0)])
        # track 1 once before and once in the period: no rise
        self.assertEqual(trending(since='2025-02-06T12:03:00Z', until='2025-02-06T13:30:00Z'), [(2, 1, 0)])
        self.assertEqual(trending(since='2025-02-06T12:03:00Z', until='2025-02-06T13:30:00Z', station=2), [(1, 1, 0)])
        self.assertEqual(trending(since='2025-02-06T12:30:00Z', until='2025-02-06T13:30:00Z'), [])
        self.get('/api/v1/stats/trending', 400)

    def test_newTracks(self):
        def new(**params):
            res = self.get('/api/v1/stats/new-tracks', **params)
            return res['pagination']['total'], [(e['track']['id'], e['plays']) for e in res['data']]

        self.assertEqual(new(since='2025-02-06T00:00:00Z'), (2, [(1, 2), (2, 1)]))
        self.assertEqual(new(since='2025-02-06T12:05:00Z'), (1, [(2, 1)]))  # track 1 was played at 12:00
        self.assertEqual(new(since='2025-02-06T12:05:00Z', limit=1, page=2), (1, []))
        self.assertEqual(new(since='2025-02-06T12:30:00Z', station=2), (1, [(1, 1)]))  # new on that station
        self.assertEqual(new(since='2025-02-06T12:30:00Z'), (0, []))
        self.get('/api/v1/stats/new-tracks', 400)

    def test_queryDeadline(self):
        """A query taking longer than PLAYLISTER_QUERY_TIMEOUT is interrupted, also while its rows are read"""
        with unittest.mock.patch.dict(os.environ, {'PLAYLISTER_QUERY_TIMEOUT': '0.1'}):
            app = playlister.api.create_app(self.path)
        numbers = 'WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n) '

        @app.get('/slow/{part}')
        def slow(part: str):
            db = model.Station._meta.database
            if part == 'execute':  # all the work before the first row
                return db.execute_sql(numbers + 'SELECT count(*) FROM (SELECT x FROM n LIMIT 1000000000)').fetchall()
            return len(list(db.execute_sql(numbers + 'SELECT x FROM n LIMIT 1000000000')))  # the rows

        client = fastapi.testclient.TestClient(app)
        for part in ('execute', 'rows'):
            r = client.get(f'/slow/{part}')
            self.assertEqual((r.status_code, r.json()), (503, {'detail': 'The query took too long'}), part)
        self.assertEqual(client.get('/api/v1/stations').status_code, 200)  # each request has its own deadline

    def test_statsCached(self):
        with self.assertLogs('peewee', level='DEBUG') as logs:
            first = self.get('/api/v1/stats/summary', station=1)
            queries = len(logs.records)
            self.assertEqual(self.get('/api/v1/stats/summary', station=1), first)
            self.assertEqual(len(logs.records), queries)
            self.assertNotEqual(self.get('/api/v1/stats/summary', station=2), first)
            queries = len(logs.records)
            self.get('/api/v1/played')
            queries_played = len(logs.records) - queries
            self.get('/api/v1/played')  # a playlist is not
            self.assertEqual(len(logs.records), queries + 2 * queries_played)

        self.get('/api/v1/stats/trending', 400)
        self.get('/api/v1/stats/trending', 400)  # nor an error, but it is the same

    def test_responseCache(self):
        def response(size):
            return [{'type': 'http.response.start', 'status': 200}, {'type': 'http.response.body', 'body': b'x' * size}]

        cache = ResponseCache(ttl=60, max_bytes=10_000)
        for name in ('a', 'b'):
            cache.put((name, b''), response(3000))
        self.assertIsNotNone(cache.get(('a', b'')))
        cache.put(('c', b''), response(3000))  # b is the least recently used one
        self.assertEqual([cache.get((name, b'')) is not None for name in 'abc'], [True, False, True])
        cache.put(('d', b''), response(20_000))
        self.assertEqual(cache.size, 0)

        with unittest.mock.patch('playlister.api.limit.time.monotonic', return_value=0):
            cache.put(('a', b''), response(1))
        self.assertIsNone(cache.get(('a', b'')))
        self.assertEqual(cache.size, 0)

    def test_expensiveRequestsLimited(self):
        app = fastapi.FastAPI()
        app.add_middleware(ExpensiveRequestsMiddleware, max_running=2, cache_ttl=0, max_wait=0.2)
        started, finish = threading.Semaphore(0), threading.Event()

        @app.get('/api/v1/stats/slow')
        def slow():
            started.release()
            finish.wait(10)

        @app.get('/api/v1/stations')
        def cheap():
            pass

        with fastapi.testclient.TestClient(app) as client, concurrent.futures.ThreadPoolExecutor() as executor:
            try:
                running = [executor.submit(client.get, '/api/v1/stats/slow') for _ in range(2)]
                for _ in running:
                    self.assertTrue(started.acquire(timeout=5))
                r = client.get('/api/v1/stats/slow')
                self.assertEqual((r.status_code, r.headers['retry-after']), (503, '10'))
                self.assertEqual(client.get('/api/v1/stations').status_code, 200)
            finally:
                finish.set()
            self.assertEqual([r.result().status_code for r in running], [200, 200])
            self.assertEqual(client.get('/api/v1/stats/slow').status_code, 200)

    def test_slowRequestLogged(self):
        messages = []
        handler = loguru.logger.add(lambda m: messages.append(m.record['message']), level='WARNING')
        try:
            self.get('/api/v1/stations', limit=1)
            with unittest.mock.patch('playlister.api.slowlog.SLOW', 0):
                self.get('/api/v1/stations', limit=2)
        finally:
            loguru.logger.remove(handler)
        self.assertEqual(len(messages), 1, messages)
        self.assertRegex(messages[0], r'^Slow request: GET /api/v1/stations\?limit=2 200 in \d+\.\d s$')

    def test_newTracksOfStationByTrackIndex(self):
        """Whether a station played a track before is looked up by the track, not in the whole history of the station"""
        with self.assertLogs('peewee', level='DEBUG') as logs:
            self.get('/api/v1/stats/new-tracks', since='2025-02-06T12:30:00Z', station=2)
        sql, params = next(r.msg for r in logs.records if isinstance(r.msg, tuple) and 'NOT EXISTS' in r.msg[0])
        plan = [row[3] for row in sqlite3.connect(self.path).execute('EXPLAIN QUERY PLAN ' + sql, params)]
        self.assertIn('trackplayed_track_id_simulcast (track_id=?)', ' '.join(plan), plan)

    def test_now(self):
        now = datetime.datetime.now(datetime.UTC)
        NowTestLoader.responses = {
            'Radiožurnál': data.NowPlaying(since=T0, updated_at=now, track_name='PROMĚNY', interpret_name='čechomor'),
            'Dvojka': Loader.LoaderException('timeout'),
        }
        self.assertEqual(self.get('/api/v1/now'), [
            {'station': {'id': 1, 'name': 'Radiožurnál', 'loader_interval': None, 'active': True, 'category': 'national', 'url': None},
             'status': 'music', 'since': '2025-02-06T12:00:00Z', 'track_name': 'PROMĚNY', 'interpret_name': 'čechomor',
             'interpret': {'id': 1, 'name': 'ČECHOMOR'},
             'track': {'id': 1, 'name': 'Proměny', 'interpret': {'id': 1, 'name': 'ČECHOMOR'}}},
            {'station': {'id': 2, 'name': 'Dvojka', 'loader_interval': None, 'active': True, 'category': 'national', 'url': None},
             'status': 'unknown', 'since': None, 'track_name': None, 'interpret_name': None,
             'interpret': None, 'track': None},
        ])

        # cached
        NowTestLoader.responses['Dvojka'] = data.NowPlaying(since=T0, updated_at=now)
        self.assertEqual(self.get('/api/v1/stations/2/now')['status'], 'unknown')

        self.client.app.state.now.ttl = datetime.timedelta(0)
        self.assertEqual(self.get('/api/v1/stations/2/now')['status'], 'no_music')
        NowTestLoader.responses['Radiožurnál'] = data.NowPlaying(since=T0, updated_at=now, track_name='New',
                                                                interpret_name='Čechomor')
        res = self.get('/api/v1/stations/1/now')
        self.assertEqual((res['status'], res['interpret']['id'], res['track']), ('music', 1, None))
        # not updated by the source for a long time
        NowTestLoader.responses['Dvojka'] = data.NowPlaying(since=T0, updated_at=T0)
        self.assertEqual(self.get('/api/v1/stations/2/now')['status'], 'unknown')
        self.get('/api/v1/stations/3/now', 404)  # inactive

    def test_health(self):
        res = self.get('/api/v1/health', 503)
        self.assertEqual(res['ok'], False)
        self.assertEqual(res['max_age_seconds'], 1800)
        self.assertEqual([s['ok'] for s in res['stations']], [False, False])

        now = datetime.datetime.now(datetime.UTC)
        self.set_status(1, last_success_at=now - datetime.timedelta(minutes=5))
        self.set_status(2, last_success_at=now - datetime.timedelta(hours=1), last_error_at=now, last_error='boom')
        res = self.get('/api/v1/health', 503)
        self.assertEqual([(s['ok'], s['last_error_at'] is not None) for s in res['stations']], [(True, False), (False, True)])
        self.assertNotIn('boom', str(res))

        self.set_status(2, last_success_at=now)
        self.assertEqual(self.get('/api/v1/health')['ok'], True)

        # inactive stations are ignored
        self.set_status(2, last_success_at=None, active=0)
        res = self.get('/api/v1/health')
        self.assertEqual([s['id'] for s in res['stations']], [1])

    def set_status(self, station_id, **values):
        # the models are bound to the read-only database of the app
        with sqlite3.connect(self.path) as conn:
            for key, value in values.items():
                if isinstance(value, datetime.datetime):
                    value = model.UTCDateTimeField().db_value(value)
                conn.execute(f'UPDATE station SET {key} = ? WHERE id = ?', (value, station_id))

    def test_notFound(self):
        self.get('/api/v1/stations/999', 404)
        self.get('/api/v1/interprets/999', 404)
        self.get('/api/v1/tracks/999', 404)

    def test_tooLargeNumbers(self):
        large = 10 ** 30
        self.get(f'/api/v1/tracks/{large}', 422)
        self.get('/api/v1/stats/summary', 422, station=large)
        self.get('/api/v1/played', 422, page=large)


class TestFrontend(unittest.TestCase):
    def setUp(self):
        self.tmpdir = tempfile.TemporaryDirectory()
        root = pathlib.Path(self.tmpdir.name)
        (root / 'dist' / 'assets').mkdir(parents=True)
        (root / 'dist' / 'index.html').write_text('<head><base href="/" /><title>Playlister</title></head>')
        (root / 'dist' / 'assets' / 'app.js').write_text('js')

        db = playlister.db.open_database(str(root / 'test.sqlite'))
        with db:
            playlister.migrations.migrate(db)
            DatabaseWriter(db, model.Station.create(name='Dvojka', loader_class='NowTestLoader')).write(T0, [
                data.Played(start=T0, interpret_name='Čechomor', track_name='Proměny'),
                data.Played(start=T0 + datetime.timedelta(minutes=5), interpret_name='<b> & "C"', track_name='</title>'),
            ])

        with unittest.mock.patch.dict(os.environ, {'PLAYLISTER_FRONTEND_DIR': str(root / 'dist'),
                                                   'PLAYLISTER_BASE_PATH': '/playlister'}):
            self.client = fastapi.testclient.TestClient(playlister.api.create_app(str(root / 'test.sqlite')))

    def tearDown(self):
        self.tmpdir.cleanup()

    def test_frontend(self):
        for path in ['/', '/tracks/1']:
            r = self.client.get(path)
            self.assertEqual(r.status_code, 200)
            self.assertTrue(r.text.startswith('<head><base href="/playlister/" /><title>'), r.text)

        self.assertEqual(self.client.get('/assets/app.js').text, 'js')
        self.assertEqual(self.client.get('/assets/missing.js').status_code, 404)
        self.assertEqual(self.client.get('/api/v1/stations').status_code, 200)
        self.assertEqual(self.client.get('/api/v2/stations').status_code, 404)

    def test_missingPages(self):
        for path in ['/', '/stations', '/stations/', '/charts', '/charts?period=week', '/stations/1', '/stations/1/charts',
                     '/stations/1/dvojka', '/stations/1/dvojka/charts', '/interprets/1', '/interprets/1/cechomor',
                     '/tracks/1/', '/tracks/1/cechomor-promeny', '/tracks/1/stats', '/Tracks/1']:
            with self.subTest(path):
                self.assertEqual(self.client.get(path).status_code, 200)

        for path in ['/stations/2', '/stations/2/charts', '/stations/1/dvojka/x', '/interprets/3', '/tracks/3/x', '/tracks/x',
                     '/tracks/' + '9' * 30, '/tracks', '/charts/x', '/wp-login.php', '/favicon.ico']:
            with self.subTest(path):
                r = self.client.get(path)
                self.assertEqual(r.status_code, 404)
                self.assertEqual(r.text, '<head><base href="/playlister/" /><title>Playlister</title></head>')

    def test_metaTags(self):
        def tags(path):
            text = self.client.get(path).text
            self.assertEqual(text.count('<title>'), 1)
            return (re.search('<title>(.*?)</title>', text)[1], re.search('property="og:title" content="(.*?)"', text)[1],
                    re.search('property="og:description" content="(.*?)"', text)[1])

        self.assertEqual(tags('/')[:2], ('Playlister', 'Playlister'))
        self.assertEqual(tags('/charts/')[:2], ('Žebříčky – Playlister', 'Žebříčky'))
        self.assertEqual(tags('/stations/1/dvojka/charts')[:2], ('Dvojka – Playlister', 'Dvojka'))
        self.assertEqual(tags('/interprets/1')[:2], ('Čechomor – Playlister', 'Čechomor'))
        self.assertEqual(tags('/tracks/1'), (
            'Čechomor: Proměny – Playlister', 'Čechomor: Proměny',
            'Kdy a na kterých stanicích Českého rozhlasu se hraje skladba Čechomor: Proměny.'))
        # the names come from the playlists
        self.assertEqual(tags('/tracks/2')[1], '&lt;b&gt; &amp; &quot;C&quot;: &lt;/title&gt;')

    def test_robots(self):
        r = self.client.get('/robots.txt')
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.headers['content-type'], 'text/plain; charset=utf-8')
        self.assertEqual(r.text, 'User-agent: *\nAllow: /playlister/api/\nDisallow: /playlister/*?\n')
