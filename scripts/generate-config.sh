#!/bin/sh
# Generates config.js (runtime configuration) from environment variables.
# Used by the Docker entrypoint (no argument) and by the CI/CD pipeline (output path as argument).
# It never prints the values it writes, so secrets do not end up in logs.
set -eu

OUT="${1:-/usr/share/nginx/html/config.js}"

# Escapes backslashes and double quotes so the values are safe inside a JS string.
esc() { printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g'; }

APP_ENV_V="$(esc "${APP_ENV:-development}")"
RELEASE_V="$(esc "${APP_VERSION:-local}")"
DSN_V="$(esc "${SENTRY_DSN:-}")"
SDK_V="$(esc "${SENTRY_SDK_VERSION:-8.33.1}")"

cat > "$OUT" <<EOF
// Generated from environment variables. Do not edit or commit.
window.APP_CONFIG = {
  environment: "$APP_ENV_V",
  release: "$RELEASE_V",
  sentryDsn: "$DSN_V",
  sentrySdkVersion: "$SDK_V"
};
EOF

if [ -n "${SENTRY_DSN:-}" ]; then STATE="enabled"; else STATE="disabled"; fi
echo "config.js written to $OUT (environment: ${APP_ENV:-development}, Sentry: $STATE)"
