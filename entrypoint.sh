#!/usr/bin/env sh

uvicorn --factory playlister.api:create_app &
nginx
python3 ./playlister.py

echo "done"
