#!/usr/bin/env bash
# Usage: scripts/smoke-test.sh <url> [keyword] [attempts]
# Succeeds only if the URL answers HTTP 200 AND the page contains the keyword.
set -euo pipefail

URL="${1:?usage: smoke-test.sh <url> [keyword] [attempts]}"
KEYWORD="${2:-Travel counter}"
ATTEMPTS="${3:-15}"
PAUSE="${SMOKE_SLEEP:-5}"
BODY="$(mktemp)"
trap 'rm -f "$BODY"' EXIT

for i in $(seq 1 "$ATTEMPTS"); do
  CODE="$(curl -s -o "$BODY" -w '%{http_code}' --max-time 10 "$URL" || true)"
  if [ "$CODE" = "200" ] && grep -q "$KEYWORD" "$BODY"; then
    echo "OK: $URL answered 200 and contains '$KEYWORD' (attempt $i)"
    exit 0
  fi
  echo "Attempt $i/$ATTEMPTS: HTTP $CODE, keyword not confirmed. Retrying in ${PAUSE}s"
  sleep "$PAUSE"
done

echo "FAIL: $URL did not return 200 with '$KEYWORD' after $ATTEMPTS attempts" >&2
exit 1
