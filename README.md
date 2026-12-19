# Playlister

Fetch playlists from various radios.

The daemon (`playlister.py`) periodically downloads playlists and stores them in an SQLite database.
The API (`playlister.api`) serves the data and the web frontend.

## Running with podman compose

```sh
podman compose up -d
```

Both containers run from the same image and share the database in the `data` volume.
The web UI listens on `127.0.0.1:8771`; see the top of `compose.yaml` for the variables to change that,
the image tag, or the path when the app runs behind a reverse proxy under a prefix
(e.g. `PLAYLISTER_BASE_PATH=/playlister` when the proxy maps `/playlister/` to the container's `/`).

`/api/v1/health` responds 503 when some station has not been fetched successfully for
`PLAYLISTER_HEALTH_MAX_AGE` (30 minutes by default) and lists the last error of each station.
The API container's health check uses it, so `podman ps` shows the stack as unhealthy;
point an external monitor at it to get notified.

To build the image locally instead of pulling it from ghcr.io, run `podman compose up -d --build`.

To fetch older days (YYYY-MM-DD, up to today when the end is omitted):

```sh
podman compose run --rm daemon python playlister.py --sync-date-start 2025-01-01
```

Backup:

```sh
podman compose exec daemon python -c "import sqlite3; sqlite3.connect('/data/playlister.sqlite').backup(sqlite3.connect('/data/backup.sqlite'))"
```

## Development

```sh
python -m venv .venv
.venv/bin/pip install -r requirements-dev.txt
.venv/bin/pytest
(cd frontend && npm ci)
mprocs  # daemon, API on :8000 and the frontend dev server
```
