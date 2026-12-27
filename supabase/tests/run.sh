#!/usr/bin/env bash
# Applies every migration to a throwaway Postgres and checks the result.
set -euo pipefail
cd "$(dirname "$0")/.."
name="financeos-migration-test-$$"
docker run -d --rm --name "$name" -e POSTGRES_PASSWORD=test postgres:16-alpine >/dev/null
trap 'docker rm -f "$name" >/dev/null 2>&1' EXIT
# The image restarts once during init; only the final server listens on TCP.
for _ in $(seq 60); do docker exec "$name" pg_isready -h 127.0.0.1 -U postgres >/dev/null 2>&1 && break; sleep 1; done
run() { docker exec -i "$name" psql -h 127.0.0.1 -U postgres -v ON_ERROR_STOP=1 -q "$@"; }
versions=$(ls migrations/*.sql | sed -E 's#.*/([0-9]+)_.*#\1#' | sort | uniq -d)
[ -z "$versions" ] || { echo "duplicate migration version: $versions"; exit 1; }
run < tests/stub.sql
for f in migrations/*.sql; do echo "apply $f"; run -1 < "$f"; done
run < tests/assertions.sql
