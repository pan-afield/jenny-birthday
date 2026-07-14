#!/usr/bin/env bash
# Loads the project's NVM-managed Node version, then runs the supplied command
# from the repository root. Used internally by local database npm scripts.
set -euo pipefail

export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
# shellcheck disable=SC1091
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"

cd "$(dirname "$0")/.."
nvm use >/dev/null

exec "$@"
