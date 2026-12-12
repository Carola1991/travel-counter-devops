#!/usr/bin/env bash
# Checks that secrets are really separated from the repository.
# Run it locally (npm run verify:secrets) and in CI. It never prints secret values:
# for pattern matches it only lists "revision:file".
set -uo pipefail

cd "$(git rev-parse --show-toplevel)"
FAIL=0
ok() { echo "  [ok]   $1"; }
ko() { echo "  [FAIL] $1"; FAIL=1; }

ENV_FILE_RE='(^|/)\.env(\..*)?$'
SECRET_RE='https://[0-9a-f]{32}@[a-z0-9.-]+/[0-9]+|(API_TOKEN|SENTRY_AUTH_TOKEN|PASSWORD|SECRET)[[:space:]]*[:=][[:space:]]*["'"'"']?[A-Za-z0-9+/_=-]{16,}'

echo "Secret separation checks"

# 1. .env must be ignored
if git check-ignore -q .env; then ok ".env is ignored by .gitignore"; else ko ".env is NOT ignored by .gitignore"; fi

# 2. no env file currently tracked (.env.example is allowed)
TRACKED="$(git ls-files | grep -E "$ENV_FILE_RE" | grep -vE '\.env\.example$' || true)"
if [ -z "$TRACKED" ]; then ok "no .env file is tracked"; else ko "tracked env file(s): $TRACKED"; fi

# 3. no env file anywhere in the history of any branch
HISTORY="$(git log --all --name-only --pretty=format: 2>/dev/null | grep -E "$ENV_FILE_RE" | grep -vE '\.env\.example$' | sort -u || true)"
if [ -z "$HISTORY" ]; then ok "no .env file in the git history"; else ko "history contains env file(s): $HISTORY"; fi

# 4. no secret-looking value in any revision (files are listed, values are never printed)
REVS="$(git rev-list --all 2>/dev/null || true)"
if [ -n "$REVS" ]; then
  # shellcheck disable=SC2086
  HITS="$(git grep -I -l -E "$SECRET_RE" $REVS -- . ':!.env.example' ':!README.md' ':!scripts/verify-secrets.sh' 2>/dev/null || true)"
  if [ -z "$HITS" ]; then ok "no secret-looking value in any revision"; else ko "secret-looking value found in: $(echo "$HITS" | tr '\n' ' ')"; fi
fi

# 5. .env must never reach the Docker build context
if [ ! -f .dockerignore ]; then
  ko ".dockerignore file not found in the project root"
elif tr -d '\r' < .dockerignore | grep -qxE '\.env|\.env\*'; then   # tr strips Windows (CRLF) line endings
  ok ".env is excluded by .dockerignore"
else
  ko ".env is not excluded by .dockerignore (add a line containing only: .env)"
fi

if [ "$FAIL" -eq 0 ]; then echo "All checks passed."; else echo "Secret separation check FAILED." >&2; fi
exit "$FAIL"
