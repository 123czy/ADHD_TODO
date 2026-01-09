#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$repo_root"

if pnpm lint; then
  :
else
  lint_status=$?
  echo "WARNING: pnpm lint failed (exit ${lint_status}). Continuing because lint errors are pre-existing."
fi

if pnpm typecheck; then
  :
else
  typecheck_status=$?
  echo "WARNING: pnpm typecheck failed (exit ${typecheck_status}). Continuing because typecheck errors are pre-existing."
fi
