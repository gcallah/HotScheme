#!/usr/bin/env bash
# Paradev run command: serve the HotScheme site (index.html, docs, source pages)
# on a free port so parallel workspaces never collide.
set -euo pipefail

WS="${SUPERSET_WORKSPACE_PATH:-${PARADEV_WORKSPACE_PATH:-$(pwd)}}"
cd "$WS"

# Pick a free port: honour $PORT if set, otherwise start at 8000 and walk up.
PORT="$(python3 - "${PORT:-8000}" <<'PY'
import socket, sys
start = int(sys.argv[1])
for p in range(start, start + 1000):
    s = socket.socket()
    try:
        s.bind(("127.0.0.1", p))
    except OSError:
        continue
    finally:
        s.close()
    print(p); break
else:
    sys.exit("no free port found")
PY
)"

mkdir -p .paradev
echo "$PORT" > .paradev/.port
echo "$$" > .paradev/.server.pid

echo "HotScheme site for workspace '${SUPERSET_WORKSPACE_NAME:-local}': http://localhost:$PORT/"
exec python3 -m http.server "$PORT" --bind 127.0.0.1 --directory "$WS"
