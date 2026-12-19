#!/usr/bin/env sh

uvicorn playlister.api:app --root-path /api &
nginx
python3 ./playlister.py

echo "done"
