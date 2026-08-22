#!/usr/bin/env bash
set -euo pipefail

base_url="${SOURCELAB_URL:-http://localhost:3000}"

for attempt in {1..30}; do
  if curl --fail --silent --show-error --output /dev/null \
    "$base_url/health/ready"; then
    echo "smoke: ready after ${attempt} attempt(s)"
    exit 0
  fi
  sleep 1
done

echo "smoke: readiness unavailable after 30 attempts" >&2
exit 1
