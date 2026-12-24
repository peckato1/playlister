import html
import pathlib
import re

import fastapi
import fastapi.responses
import fastapi.staticfiles
import peewee

from playlister import model

# The routes of frontend/src/App.tsx, which match in any case and with a slash at the end, too: those of a station,
# interpret or track with its model. The ids of up to 18 digits, larger ones do not fit into an integer of SQLite.
PAGES: list[tuple[re.Pattern, type[peewee.Model] | None]] = [
    (re.compile(pattern + '/?', re.ASCII | re.IGNORECASE), page_model) for pattern, page_model in [
        (r'(stations|charts)?', None),
        (r'stations/(?P<id>\d{1,18})(/[^/]+(/charts)?)?', model.Station),
        (r'interprets/(?P<id>\d{1,18})(/.*)?', model.Interpret),
        (r'tracks/(?P<id>\d{1,18})(/.*)?', model.Track),
    ]
]


def page_exists(path: str) -> bool:
    """Whether the frontend has something to show at the path, without the slash at the start"""
    for pattern, page_model in PAGES:
        if match := pattern.fullmatch(path):
            return page_model is None or page_model.select().where(page_model.id == int(match['id'])).exists()
    return False


def mount_frontend(app: fastapi.FastAPI, directory: str, base_path: str):
    """
    Serve the built single page application.

    base_path is the path under which the browser sees the app, for example
    when a reverse proxy strips a prefix. It is written into <base href> so
    that assets, routes and API calls resolve against it.
    """
    root = pathlib.Path(directory)
    base_path = '/' + base_path.strip('/') + '/' if base_path.strip('/') else '/'

    index = (root / 'index.html').read_text()
    placeholder = '<base href="/" />'
    if placeholder not in index:
        raise RuntimeError(f"{placeholder} not found in index.html")
    index = index.replace(placeholder, f'<base href="{html.escape(base_path)}" />', 1)

    app.mount('/assets', fastapi.staticfiles.StaticFiles(directory=root / 'assets'), name='assets')

    # Pages without a query only: the filters are in it and links carry them on, so there is no end of such pages.
    # The API has to be allowed, a crawler rendering a page would see it empty; the longer rule wins.
    # Crawlers read it only at the root of the host: under a prefix the proxy has to serve it there.
    robots = f'User-agent: *\nAllow: {base_path}api/\nDisallow: {base_path}*?\n'

    @app.get('/robots.txt', include_in_schema=False)
    def robots_txt():
        return fastapi.responses.PlainTextResponse(robots)

    @app.get('/{path:path}', include_in_schema=False)
    def spa(path: str):
        if path == 'api' or path.startswith('api/'):
            raise fastapi.HTTPException(status_code=404)
        # client-side routes, the router resolves the path; the app also with 404, which is for the crawlers
        return fastapi.responses.HTMLResponse(index, status_code=200 if page_exists(path) else 404)
