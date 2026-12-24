import html
import pathlib

import fastapi
import fastapi.responses
import fastapi.staticfiles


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
        # client-side routes, the router resolves the path
        return fastapi.responses.HTMLResponse(index)
