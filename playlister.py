import argparse
import datetime
import loguru
import os
import sys

import playlister
import playlister.db
import playlister.migrations
import playlister.stations


def parse_date(date_str):
    try:
        return datetime.datetime.strptime(date_str, '%Y-%m-%d').date()
    except ValueError:
        raise argparse.ArgumentTypeError("Invalid date format, expected YYYY-MM-DD")


def param(arg, env_var, default=None):
    """Command line argument, then environment variable, then default"""
    if arg is not None:
        return arg
    if val := os.environ.get(env_var):
        return val
    if default is not None:
        return default

    sys.exit(f"Neither the argument nor the environment variable '{env_var}' is set")


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Playlister daemon')
    parser.add_argument('--log-level', help='Log level, info by default', choices=['trace', 'debug', 'info', 'warning', 'error', 'critical'])
    parser.add_argument('--db-path', help='Path to the SQLite database file')

    parser.add_argument('--sync-date-end', action='store', help='End date for sync', type=parse_date, required=False)
    parser.add_argument('--sync-date-start', action='store', help='Start date for sync',  type=parse_date, required="--sync-date-end" in sys.argv)

    args = parser.parse_args()

    loguru.logger.remove()
    loguru.logger.add(sys.stderr, level=param(args.log_level, 'PLAYLISTER_LOG_LEVEL', 'info').upper())

    db = playlister.db.open_database(param(args.db_path, 'PLAYLISTER_DB_PATH'))
    playlister.migrations.migrate(db)
    playlister.stations.sync_stations(db)

    daemon = playlister.PlaylisterDaemon(db)

    if args.sync_date_start is None and args.sync_date_end is None:
        sys.exit(daemon.run())
    elif args.sync_date_start is not None:
        sys.exit(daemon.sync(args.sync_date_start, args.sync_date_end))
    else:
        raise argparse.ArgumentTypeError("End date for sync provided without start date")
