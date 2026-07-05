#!/usr/bin/env bash
# Oche release wrapper - delegates to scripts/release.mjs (works on Git Bash, Linux, macOS).
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec node "$SCRIPT_DIR/release.mjs" "$@"
