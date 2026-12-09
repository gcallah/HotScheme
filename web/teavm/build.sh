#!/usr/bin/env bash
# Compile the HotScheme interpreter core to JavaScript with TeaVM.
#
# Output: web/teavm/generated/hotscheme.js, loaded by web/teavm/index.html.
# TeaVM 0.14.1 is the newest release that runs on Java 11. Its jars (~35 MB)
# are downloaded once from Maven Central into a per-user cache shared by all
# workspaces ($HOTSCHEME_TOOLS_DIR, default ~/.cache/hotscheme).
set -euo pipefail

TEAVM_VERSION=0.14.1
COMMONS_CLI_VERSION=1.4

HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
TOOLS="${HOTSCHEME_TOOLS_DIR:-${XDG_CACHE_HOME:-$HOME/.cache}/hotscheme}/teavm-$TEAVM_VERSION"
CLASSES="$ROOT/build/teavm-classes"
OUT="$HERE/generated"

MAVEN=https://repo1.maven.org/maven2
TEAVM_JAR="$TOOLS/teavm-cli-$TEAVM_VERSION-all.jar"
CLI_JAR="$TOOLS/commons-cli-$COMMONS_CLI_VERSION.jar"

fetch() {  # url dest
  if [ ! -s "$2" ]; then
    echo "Downloading $(basename "$2")"
    curl -fsSL -o "$2.part" "$1"
    mv "$2.part" "$2"
  fi
}

mkdir -p "$TOOLS"
fetch "$MAVEN/org/teavm/teavm-cli/$TEAVM_VERSION/teavm-cli-$TEAVM_VERSION-all.jar" "$TEAVM_JAR"
fetch "$MAVEN/commons-cli/commons-cli/$COMMONS_CLI_VERSION/commons-cli-$COMMONS_CLI_VERSION.jar" "$CLI_JAR"

# The -all jar's plugin registry lost entries when its jars were merged (it only
# lists JCLPlugin), so put a complete one ahead of it on the classpath.
PLUGINS="$TOOLS/plugin-registry/META-INF/services"
mkdir -p "$PLUGINS"
cat > "$PLUGINS/org.teavm.vm.spi.TeaVMPlugin" <<'LIST'
org.teavm.platform.plugin.PlatformPlugin
org.teavm.classlib.impl.JCLPlugin
org.teavm.jso.impl.JSOPlugin
org.teavm.metaprogramming.impl.MetaprogrammingPlugin
LIST

# 1. Compile to JVM bytecode. All the interpreter sources compile here (the JDK
#    has AWT); TeaVM then only translates what WebScheme can actually reach.
rm -rf "$CLASSES"
mkdir -p "$CLASSES"
javac -nowarn -encoding ISO-8859-1 -cp "$TEAVM_JAR" -d "$CLASSES" \
  "$ROOT"/*.java "$HERE"/src/*.java

# 2. Translate to JavaScript.
mkdir -p "$OUT"
java -cp "$TOOLS/plugin-registry:$TEAVM_JAR:$CLI_JAR" org.teavm.cli.TeaVMRunner \
  -t js -O 2 --minify \
  -p "$CLASSES" -p "$TEAVM_JAR" \
  -d "$OUT" -f hotscheme.js -e hotschemeMain \
  WebScheme

echo "Wrote $OUT/hotscheme.js"
