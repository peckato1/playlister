"""
Plays which are copies of a broadcast shared by several stations.

The regional stations of Czech Radio broadcast a common program for parts of the day: mostly the same tracks in the
same order, each station a few minutes off the others, some tracks moved by up to half an hour. Each of them played
the track, so the plays are kept, but a count over several stations would count the broadcast once for each of them.

The plays of a track on the stations of a category which follow each other at most WINDOW apart are a broadcast,
until a station plays it a second time, which begins another one. The first play of the broadcast is not a copy,
the others are, so counting the plays which are not copies counts the broadcast once. In the playlists of 2025 and
2026 the next play of the track on another regional station is within 10 minutes for 61 % of the plays, within
30 minutes for 65 %, and further it is seldom more than chance.
"""

import datetime

import peewee
from loguru import logger

from . import model

WINDOW = datetime.timedelta(minutes=30)

_WINDOW = int(WINDOW.total_seconds())


def mark(db: peewee.Database, since: datetime.datetime, until: datetime.datetime) -> int:
    """Marks the plays of the broadcasts with a play starting in the range, both inclusive, as copies or not, e.g.
    of the plays just added; returns how many changed"""
    lo, hi = (model.TrackPlayed.start.db_value(t) for t in (since, until))
    return _mark(db, lo, hi)


def mark_all(db: peewee.Database):
    """Marks all the plays, those of a day at a time"""
    lo, hi = db.execute_sql('SELECT MIN("start"), MAX("start") FROM "trackplayed"').fetchone()
    if lo is None:
        return
    logger.info('Marking the plays of broadcasts shared by several stations')
    changed = sum(_mark(db, day, min(day + 86399, hi)) for day in range(lo, hi + 1, 86400))
    logger.info(f'{changed} plays are copies of a broadcast of another station')


def _mark(db: peewee.Database, lo: int, hi: int) -> int:
    # the plays of a track with no other within the window before and after are a run of broadcasts, independent
    # of the others; the plays around are read again, further, until the runs with a play in the range are all read
    margin = 2 * _WINDOW
    while True:
        rows, runs = _runs(db, lo - margin, hi + margin)
        runs = [run for run in runs if any(lo <= rows[i][1] <= hi for i in run)]
        if all(rows[run[0]][1] - _WINDOW >= lo - margin and rows[run[-1]][1] + _WINDOW <= hi + margin for run in runs):
            break
        margin *= 2

    changes = []
    for run in runs:
        stations = set()  # of the current broadcast
        for i in run:
            station, start, track, simulcast = rows[i]
            if station in stations:
                stations = set()
            copy = bool(stations)
            stations.add(station)
            if copy != bool(simulcast):
                changes.append((int(copy), station, start, track))

    db.cursor().executemany('UPDATE "trackplayed" SET "simulcast" = ? '
                            'WHERE "station_id" = ? AND "start" = ? AND "track_id" = ?', changes)
    return len(changes)


def _runs(db: peewee.Database, lo: int, hi: int) -> tuple[list[tuple], list[list[int]]]:
    """The plays starting in the range, and the runs of the plays of a track on the stations of a category, each
    the indexes of the plays ordered by the start and the station"""
    rows = db.execute_sql('SELECT p."station_id", p."start", p."track_id", p."simulcast", s."category" '
                          'FROM "trackplayed" p JOIN "station" s ON s."id" = p."station_id" '
                          'WHERE p."start" BETWEEN ? AND ? ORDER BY s."category", p."track_id", p."start", p."station_id"',
                          (lo, hi)).fetchall()

    runs = []
    for i, (_, start, track, _, category) in enumerate(rows):
        if i == 0 or (category, track) != (rows[i - 1][4], rows[i - 1][2]) or start - rows[i - 1][1] > _WINDOW:
            runs.append([])
        runs[-1].append(i)
    return [row[:4] for row in rows], runs
