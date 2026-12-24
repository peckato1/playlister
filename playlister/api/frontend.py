import html
import pathlib
import re
import typing

import fastapi
import fastapi.responses
import fastapi.staticfiles
import peewee

from playlister import model

APP = 'Playlister'


class PageMeta(typing.NamedTuple):
    """What a page is about, for the previews of links and for search engines"""
    title: str | None  # None of the home page, which has the name of the app
    description: str


def station_meta(station_id: int) -> PageMeta:
    name = model.Station.get_by_id(station_id).name
    return PageMeta(name, f'Co hraje a hrálo na stanici {name}: playlist po dnech a nejhranější skladby a interpreti.')


def interpret_meta(interpret_id: int) -> PageMeta:
    name = model.Interpret.get_by_id(interpret_id).name
    return PageMeta(name, f'Kdy a na kterých stanicích Českého rozhlasu se hraje {name} a které skladby nejčastěji.')


def track_meta(track_id: int) -> PageMeta:
    track = model.Track.select(model.Track, model.Interpret).join(model.Interpret).where(model.Track.id == track_id).get()
    name = f'{track.interpret.name}: {track.name}'
    return PageMeta(name, f'Kdy a na kterých stanicích Českého rozhlasu se hraje skladba {name}.')


# In Czech, the server does not know the language of who gets the link. The titles are like those of the frontend.
STATIC_PAGES = {
    '': PageMeta(None, 'Co právě hraje na stanicích Českého rozhlasu, jejich playlisty a nejhranější skladby a interpreti.'),
    'stations': PageMeta('Stanice', 'Stanice Českého rozhlasu a jejich playlisty.'),
    'charts': PageMeta('Žebříčky', 'Nejhranější skladby a interpreti na stanicích Českého rozhlasu.'),
}

# The routes of frontend/src/App.tsx with an id, which match in any case and with a slash at the end, too. The ids of up
# to 18 digits, larger ones do not fit into an integer of SQLite.
ID_PAGES: list[tuple[re.Pattern, typing.Callable[[int], PageMeta]]] = [
    (re.compile(pattern + '/?', re.ASCII | re.IGNORECASE), meta) for pattern, meta in [
        (r'stations/(\d{1,18})(?:/[^/]+(?:/charts)?)?', station_meta),
        (r'interprets/(\d{1,18})(?:/.*)?', interpret_meta),
        (r'tracks/(\d{1,18})(?:/.*)?', track_meta),
    ]
]


def page_meta(path: str) -> PageMeta | None:
    """Of the page at the path, without the slash at the start; None when the frontend has nothing to show there"""
    if meta := STATIC_PAGES.get(path.removesuffix('/').lower()):
        return meta
    for pattern, id_meta in ID_PAGES:
        if match := pattern.fullmatch(path):
            try:
                return id_meta(int(match[1]))
            except peewee.DoesNotExist:
                return None
    return None


def meta_tags(meta: PageMeta) -> str:
    """The title and the description, also as Open Graph, which chats make the preview of a link from"""
    title = f'{meta.title} – {APP}' if meta.title else APP
    tags = [f'<title>{html.escape(title)}</title>',
            f'<meta name="description" content="{html.escape(meta.description)}" />']
    for name, content in [('type', 'website'), ('site_name', APP), ('locale', 'cs_CZ'),
                          ('title', meta.title or APP), ('description', meta.description)]:
        tags.append(f'<meta property="og:{name}" content="{html.escape(content)}" />')
    return '\n    '.join(tags)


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

    title = f'<title>{APP}</title>'
    if title not in index:
        raise RuntimeError(f"{title} not found in index.html")
    before_title, after_title = index.split(title, 1)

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
        meta = page_meta(path)
        if meta is None:
            return fastapi.responses.HTMLResponse(index, status_code=404)
        return fastapi.responses.HTMLResponse(before_title + meta_tags(meta) + after_title)
