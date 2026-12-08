#!/usr/bin/env bash
# Paradev workspace teardown: stop the dev server if still running, remove build output.
set -uo pipefail

WS="${SUPERSET_WORKSPACE_PATH:-${PARADEV_WORKSPACE_PATH:-$(pwd)}}"
cd "$WS" || exit 0

if [ -f .paradev/.server.pid ]; then
  pid="$(cat .paradev/.server.pid)"
  if kill -0 "$pid" 2>/dev/null; then
    kill "$pid" 2>/dev/null && echo "Stopped dev server (pid $pid)"
  fi
  rm -f .paradev/.server.pid .paradev/.port
fi

rm -rf build
exit 0
