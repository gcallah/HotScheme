#!/usr/bin/env bash
# Compile the interpreter and run the Scheme test files against it on the JVM.
# Usage: tests/run-java.sh [-v] [file.scm ...]   (default: tests/scheme/*.scm)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/build/test-classes"

rm -rf "$OUT"
mkdir -p "$OUT"
javac -nowarn -encoding ISO-8859-1 -d "$OUT" "$ROOT"/*.java "$ROOT"/tests/SchemeTests.java \
  2>&1 | grep -v '^Note:' || true
[ -f "$OUT/SchemeTests.class" ] || { echo "compile failed" >&2; exit 1; }

args=()
files=()
for a in "$@"; do
  if [ "$a" = "-v" ]; then args+=("$a"); else files+=("$a"); fi
done
[ ${#files[@]} -gt 0 ] || files=("$ROOT"/tests/scheme/*.scm)

exec java -cp "$OUT" SchemeTests ${args[@]+"${args[@]}"} "${files[@]}"
