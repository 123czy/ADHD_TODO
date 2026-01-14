#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$repo_root"

bash tools/acceptance/accept.sh
bash tools/acceptance/test.sh
pnpm -F nextjs test
