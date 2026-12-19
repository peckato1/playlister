import datetime
import requests
import zoneinfo

from ._loader import Loader
from playlister.model import Station
from playlister.daemon.data import NowPlaying, Played


class CzechRadioLoader(Loader):
    TIMEOUT = 30  # seconds
    timezone = zoneinfo.ZoneInfo('Europe/Prague')
    NOW_TIMEOUT = 5  # seconds, asked while a page is loading
    URL_TEMPLATE = 'https://api.rozhlas.cz/data/v2/playlist/day/{:04d}/{:02d}/{:02d}/{}.json'
    NOW_URL_TEMPLATE = 'https://api.rozhlas.cz/data/v2/playlist/now/{}.json'

    def __init__(self, station: Station, interval: datetime.timedelta | None, **kwargs):
        super().__init__(station, interval, **kwargs)
        self.station_url = kwargs['stationname']

    def now(self) -> NowPlaying:
        url = self.NOW_URL_TEMPLATE.format(self.station_url)
        try:
            r = requests.get(url, timeout=self.NOW_TIMEOUT)
            r.raise_for_status()
        except requests.exceptions.RequestException as e:
            raise Loader.LoaderException(f'Failed to fetch data from {url}') from e

        def parse_time(value):
            return datetime.datetime.fromisoformat(value) if value else None

        try:
            body = r.json()
            now = body['data']
            res = NowPlaying(since=parse_time(now.get('since')), updated_at=parse_time(body.get('timestamp')))
            # 'quiet' when no music is playing
            if now['status'] == 'onair':
                res.track_name = now['track']
                res.interpret_name = now['interpret']
            return res
        except (ValueError, KeyError, TypeError) as e:
            raise Loader.LoaderException(f'Invalid response from {url}') from e

    def fetch(self, day: datetime.date, fetch_yesterday: bool):
        # Czech Radio API uses date only, fetch data for previous day too so we don't miss anything at midnight

        if fetch_yesterday:
            dates = [day - datetime.timedelta(days=1), day]
        else:
            dates = [day]

        entries = []
        for date in dates:
            url = self.URL_TEMPLATE.format(date.year, date.month, date.day, self.station_url)

            try:
                r = requests.get(url, timeout=self.TIMEOUT)
                r.raise_for_status()
            except requests.exceptions.RequestException as e:
                raise Loader.LoaderException(f'Failed to fetch data from {url}') from e

            try:
                for e in r.json()['data']:
                    entries.append(Played(
                        start=datetime.datetime.fromisoformat(e['since']),
                        interpret_name=e['interpret'],
                        track_name=e['track'],
                        interpret_meta=dict(czechradio_id=e['interpret_id']),
                        track_meta=dict(czechradio_id=e['track_id'])))
            except (ValueError, KeyError, TypeError) as e:
                # e.g. an empty body for stations without a playlist
                raise Loader.LoaderException(f'Invalid response from {url}') from e

        return entries
