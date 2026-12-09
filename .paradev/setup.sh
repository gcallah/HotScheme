#!/usr/bin/env bash
# Paradev workspace setup for HotScheme.
# Runs in the new workspace directory. HotScheme has no package manager or
# third-party dependencies; "installing" means compiling the Java sources.
set -euo pipefail

ROOT="${SUPERSET_ROOT_PATH:-${PARADEV_ROOT_PATH:-}}"
WS="${SUPERSET_WORKSPACE_PATH:-${PARADEV_WORKSPACE_PATH:-$(pwd)}}"
cd "$WS"

# 1. Copy untracked local files (env files, local overrides) from the main checkout.
if [ -n "$ROOT" ] && [ -d "$ROOT" ] && [ "$ROOT" != "$WS" ]; then
  for f in .env .env.local .env.development .env.development.local .paradev/config.local.json; do
    if [ -f "$ROOT/$f" ] && [ ! -e "$WS/$f" ]; then
      mkdir -p "$(dirname "$WS/$f")"
      cp "$ROOT/$f" "$WS/$f"
      echo "Copied $f from $ROOT"
    fi
  done
fi

# 2. Compile the interpreter into build/classes (gitignored).
if command -v javac >/dev/null 2>&1; then
  mkdir -p build/classes
  javac -nowarn -encoding ISO-8859-1 -d build/classes *.java
  echo "Compiled Java sources into build/classes"

  # 3. Compile the interpreter to JavaScript for web/teavm/index.html.
  #    Non-fatal: the rest of the workspace is usable without it.
  ./web/teavm/build.sh || echo "warning: TeaVM browser build failed; see output above" >&2
else
  echo "warning: javac not found; skipping compile (install a JDK to build HotScheme)" >&2
fi
