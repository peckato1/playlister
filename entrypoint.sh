#!/usr/bin/env sh

uvicorn --factory playlister.api:create_app --root-path /api &
nginx
python3 ./playlister.py

echo "done"
