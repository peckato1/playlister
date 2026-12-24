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

`/robots.txt` lets crawlers index the pages, but not their variants with a filter in the query.
Crawlers read it only at the root of the host, so under a prefix let the proxy serve the app's one there.

`/api/v1/health` responds 503 when some station has not been fetched successfully for
`PLAYLISTER_HEALTH_MAX_AGE` (30 minutes by default) and lists the time of the last error of each
station; what it was is in the log of the daemon (`podman compose logs daemon`).
The API container's health check uses it, so `podman ps` shows the stack as unhealthy;
point an external monitor at it to get notified.

To build the image locally instead of pulling it from ghcr.io, run `podman compose up -d --build`;
the footer shows the version of the build when given,
`PLAYLISTER_BUILD_VERSION=$(git describe --tags --always --dirty) podman compose up -d --build`.

To fetch a few past days at once (YYYY-MM-DD, up to today when the end is omitted):

```sh
podman compose run --rm daemon python playlister.py --sync-date-start 2025-01-01
```

To fetch years of them, use the backfill, which is slow on purpose (a request in 5 seconds, a year takes
half a day) and runs next to the daemon:

```sh
podman compose run -d --name playlister-backfill daemon python -m playlister.backfill --years 2
podman logs -f playlister-backfill
```

It goes from yesterday to the past. Czech Radio has playlists from 2020-11-29 on, so going further back makes no
sense: without `--years` (or `--start YYYY-MM-DD`) the backfill goes back to that day, which takes about 3 days.
Stations which started later are left out once they have no playlist for 60 days in a row.
It can be stopped at any time; `podman start playlister-backfill` continues where it ended and retries
the days which failed. The finished days are recorded in `/data/playlister.sqlite.backfill`.

Backup:

```sh
podman compose exec daemon python -c "import sqlite3; sqlite3.connect('/data/playlister.sqlite').backup(sqlite3.connect('/data/backup.sqlite'))"
```

## Development

With [dekit](https://github.com/pvolok/dekit):

```sh
dekit up      # installs the dependencies, fetches the last 3 days of playlists on the first run, starts everything
dekit attach  # the TUI with the output of each task
dekit down
```

The frontend with hot reload runs on http://localhost:5173, the API (auto-reload) on http://localhost:8000
(docs at `/docs`), and the daemon fetches new playlists every 5 minutes into `.dev/playlister.sqlite`.
Delete that file to start over, or fetch more days with
`PLAYLISTER_DB_PATH=.dev/playlister.sqlite .venv/bin/python playlister.py --sync-date-start YYYY-MM-DD`.
The backfill runs the same way,
`PLAYLISTER_DB_PATH=.dev/playlister.sqlite .venv/bin/python -m playlister.backfill --years 1`;
add `--dry-run` to only see how many requests it would make, `--help` lists the other options.

`dekit start test` runs the Python tests and the frontend lint and type check.
