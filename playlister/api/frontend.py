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

    @app.get('/{path:path}', include_in_schema=False)
    def spa(path: str):
        if path == 'api' or path.startswith('api/'):
            raise fastapi.HTTPException(status_code=404)
        # client-side routes, the router resolves the path
        return fastapi.responses.HTMLResponse(index)
