FROM docker.io/library/node:24-alpine AS frontend
WORKDIR /build
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
# shown in the footer, `git describe --tags` of the build, e.g. v0.4.1 or v0.4.1-4-g360cb7d; dev when not given
ARG VERSION
RUN VITE_VERSION=$VERSION npm run build


FROM docker.io/library/python:3.13-slim
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PLAYLISTER_DB_PATH=/data/playlister.sqlite \
    PLAYLISTER_FRONTEND_DIR=/app/frontend

WORKDIR /app
COPY requirements.txt ./
RUN pip install --no-cache-dir --root-user-action=ignore --disable-pip-version-check -r requirements.txt

COPY playlister.py ./
COPY playlister ./playlister
COPY --from=frontend /build/dist ./frontend

RUN useradd --system --no-create-home playlister && \
    mkdir /data && \
    chown playlister /data
USER playlister
VOLUME /data
EXPOSE 8000

# the API; the daemon runs from the same image with `python playlister.py`
CMD ["uvicorn", "--factory", "playlister.api:create_app", "--host", "0.0.0.0", "--port", "8000"]
