#!/usr/bin/env bash
set -euo pipefail

seen_since() {
  grep -qF "$2" <(tail -c +"${3:-1}" "$1" 2>/dev/null)
}

wait_for() {
  local file="$1" needle="$2" timeout="$3" pid="$4" offset="${5:-1}" i=0
  while [ "$i" -lt "$timeout" ]; do
    seen_since "$file" "$needle" "$offset" && return 0
    kill -0 "$pid" 2>/dev/null || { seen_since "$file" "$needle" "$offset" && return 0; return 1; }
    sleep 1
    i=$((i + 1))
  done
  return 2
}

kill_client() {
  local i=0
  [ -n "${CLIENT_PID:-}" ] || return 0
  kill -- -"$CLIENT_PID" 2>/dev/null || kill "$CLIENT_PID" 2>/dev/null || true
  wait "$CLIENT_PID" 2>/dev/null || true
  while kill -0 -- -"$CLIENT_PID" 2>/dev/null && [ "$i" -lt 30 ]; do
    sleep 1
    i=$((i + 1))
  done
  kill -9 -- -"$CLIENT_PID" 2>/dev/null || true
  CLIENT_PID=""
}

[ -n "${MC_LIB_ONLY:-}" ] && return 0

MRPACK="${1:?usage: run-mc-locally.sh <path/to/pack.mrpack>}"
MRPACK="$(cd -- "$(dirname -- "$MRPACK")" && pwd)/$(basename -- "$MRPACK")"
PACK_ID="$(basename -- "$MRPACK" .mrpack)"

SHARED_DIR="${MC_SHARED_DIR:-$HOME/.mc-ci-shared}"
WORK_DIR="${MC_WORK_DIR:-${RUNNER_TEMP:-/tmp}/run-mc-locally/$PACK_ID}"
JOIN_TIMEOUT="${JOIN_TIMEOUT:-300}"
SOAK_SECONDS="${SOAK_SECONDS:-45}"
ATTEMPTS="${ATTEMPTS:-2}"
USERNAME="${MC_USERNAME:-CIBot}"
# vulkan or opengl forces that backend (26.2+ only); empty lets the game choose
BACKEND="${MC_BACKEND:-}"
case "$BACKEND" in
  ""|vulkan|opengl) ;;
  *) echo "MC_BACKEND must be vulkan, opengl or empty, not '$BACKEND'" >&2; exit 1 ;;
esac

rm -rf "$WORK_DIR"
mkdir -p "$WORK_DIR" "$SHARED_DIR"

SERVER_PID=""
CLIENT_PID=""

cleanup() {
  kill_client
  [ -n "$SERVER_PID" ] && kill "$SERVER_PID" 2>/dev/null || true
}
trap cleanup EXIT

fail() {
  [ -f "$WORK_DIR/client.log" ] && { echo "--- client.log (tail) ---"; tail -n 40 "$WORK_DIR/client.log"; }
  [ -f "$WORK_DIR/server.log" ] && { echo "--- server.log (tail) ---"; tail -n 20 "$WORK_DIR/server.log"; }
  echo "::error::[$PACK_ID] $*"
  exit 1
}

unzip -q "$MRPACK" -d "$WORK_DIR/.mrpack"
INDEX="$WORK_DIR/.mrpack/modrinth.index.json"
[ -f "$INDEX" ] || fail "no modrinth.index.json in $MRPACK"

DEPS="$(node -e '
  const d = require(process.argv[1]);
  const mc = d.dependencies["minecraft"];
  const loader = d.dependencies["fabric-loader"];
  if (!mc || !loader) { console.error("pack is not fabric: " + JSON.stringify(d.dependencies)); process.exit(1); }
  console.log(mc, loader);
' "$INDEX")" || fail "could not read dependencies from $INDEX"
read -r MC_VERSION LOADER_VERSION <<< "$DEPS"

echo "== $PACK_ID :: Minecraft $MC_VERSION, fabric-loader $LOADER_VERSION"

node -e '
  const d = require(process.argv[1]);
  const out = [];
  for (const f of d.files) {
    if (f.env && f.env.client === "unsupported") continue;
    out.push(`url = "${f.downloads[0]}"`, `output = "${f.path}"`);
  }
  console.log(out.join("\n"));
' "$INDEX" > "$WORK_DIR/curl.conf"

echo "== downloading $(($(wc -l < "$WORK_DIR/curl.conf") / 2)) files"
( cd "$WORK_DIR" && curl -sSfL --retry 3 --retry-all-errors --create-dirs --parallel --parallel-max 8 -K curl.conf )

for dir in overrides client-overrides; do
  [ -d "$WORK_DIR/.mrpack/$dir" ] && cp -R "$WORK_DIR/.mrpack/$dir/." "$WORK_DIR/"
done

if [ -n "${SWAP_POLYTONE:-}" ]; then rm -f "$WORK_DIR"/mods/polytone*; fi
for u in ${EXTRA_MODS:-} ${SWAP_POLYTONE:-}; do (cd "$WORK_DIR/mods" && curl -sSfLO --retry 3 "$u"); done
ls "$WORK_DIR/mods" | grep -i -E 'polytone|moonlight|snowy|supplementaries'

# Polydium records unfinished Vulkan starts in polydium/ and falls back to OpenGL on the
# next launch, so a retry that kept this state would hide a Vulkan crash.
reset_client_state() {
  rm -rf "$WORK_DIR/polydium"
  cat > "$WORK_DIR/options.txt" <<'EOF'
onboardAccessibility:false
pauseOnLostFocus:false
fullscreen:false
EOF
  # Set like a player would, not with --graphicsBackend: Iris and Polydium read it from this file.
  # Without a data version the game migrates the file and resets the backend to Default.
  if [ -n "$BACKEND" ]; then
    printf 'version:%s\npreferredGraphicsBackend:"%s"\n' "$DATA_VERSION" "$BACKEND" >> "$WORK_DIR/options.txt"
  fi
}

MANIFEST="$WORK_DIR/version_manifest_v2.json"
curl -sSfL --retry 3 --retry-all-errors --connect-timeout 20 \
  -o "$MANIFEST" https://launchermeta.mojang.com/mc/game/version_manifest_v2.json ||
  fail "could not fetch the Mojang version manifest"

VERSION_URL="$(node -e '
  const manifest = require(process.argv[1]);
  const entry = manifest.versions.find((v) => v.id === process.argv[2]);
  if (!entry) { console.error("no such Minecraft version in the manifest: " + process.argv[2]); process.exit(1); }
  console.log(entry.url);
' "$MANIFEST" "$MC_VERSION")" || fail "no manifest entry for Minecraft $MC_VERSION"

curl -sSfL --retry 3 --retry-all-errors --connect-timeout 20 \
  -o "$WORK_DIR/version.json" "$VERSION_URL" ||
  fail "could not fetch the version metadata for Minecraft $MC_VERSION"

META="$(node -e '
  const meta = require(process.argv[1]);
  console.log(meta.downloads.server.url, meta.javaVersion.majorVersion);
' "$WORK_DIR/version.json")" || fail "no server download in the metadata for Minecraft $MC_VERSION"
read -r SERVER_URL JAVA_MAJOR <<< "$META"

JAVA_HOME_VAR="JAVA_HOME_${JAVA_MAJOR}_X64"
JAVA_BIN="${!JAVA_HOME_VAR:-}/bin/java"
[ -x "$JAVA_BIN" ] || JAVA_BIN="java"
echo "== server needs Java $JAVA_MAJOR, using $JAVA_BIN"

JAVA_HAVE="$("$JAVA_BIN" -version 2>&1 | sed -n '1s/.*version "\([0-9]*\).*/\1/p')"
[ -n "$JAVA_HAVE" ] && [ "$JAVA_HAVE" -ge "$JAVA_MAJOR" ] ||
  fail "$JAVA_BIN is Java ${JAVA_HAVE:-unknown}, but Minecraft $MC_VERSION needs Java $JAVA_MAJOR (set $JAVA_HOME_VAR)"

JVM_ARGS="-Xmx4G"
# The runner only has Mesa's software Vulkan, which 26.4.1+ skips by default
[ "$BACKEND" = vulkan ] && JVM_ARGS+=" -Drenderpearl.vulkan.allowcpudevice=true"

SERVER_JAR="$SHARED_DIR/server-$MC_VERSION.jar"
if [ ! -f "$SERVER_JAR" ]; then
  curl -sSfL --retry 3 --retry-all-errors -o "$SERVER_JAR.tmp" "$SERVER_URL" && mv "$SERVER_JAR.tmp" "$SERVER_JAR"
fi

if [ -n "$BACKEND" ]; then
  DATA_VERSION="$(unzip -p "$SERVER_JAR" version.json | jq -er .world_version)" ||
    fail "could not read the data version of Minecraft $MC_VERSION"
fi

SRV="$WORK_DIR/server"
mkdir -p "$SRV"
echo "eula=true" > "$SRV/eula.txt"
cat > "$SRV/server.properties" <<'EOF'
online-mode=false
white-list=false
level-type=minecraft:flat
spawn-protection=0
view-distance=6
simulation-distance=6
max-tick-time=-1
sync-chunk-writes=false
EOF

echo "== starting vanilla server"
( cd "$SRV" && "$JAVA_BIN" -Xmx2G -jar "$SERVER_JAR" nogui > "$WORK_DIR/server.log" 2>&1 ) &
SERVER_PID=$!

wait_for "$WORK_DIR/server.log" 'For help, type "help"' 300 "$SERVER_PID" || \
  fail "vanilla server never finished starting (see server.log)"

attempt() {
  local offset=$(( $(wc -c < "$WORK_DIR/server.log") + 1 ))
  REASON=""
  reset_client_state

  # SDL-based clients (26.4+) find no matching GLX visual on Xvfb; EGL works
  SDL_VIDEO_FORCE_EGL=1 setsid xvfb-run -a -s "-screen 0 1280x720x24" \
    portablemc --main-dir "$SHARED_DIR" --work-dir "$WORK_DIR" \
    start "fabric:$MC_VERSION:$LOADER_VERSION" \
    -u "$USERNAME" -s 127.0.0.1 -p 25565 \
    --resolution 1280x720 "--jvm-args=$JVM_ARGS" \
    > "$WORK_DIR/client.log" 2>&1 &
  CLIENT_PID=$!

  case "$(wait_for "$WORK_DIR/server.log" "$USERNAME joined the game" "$JOIN_TIMEOUT" "$CLIENT_PID" "$offset"; echo $?)" in
    1) REASON="client exited before joining the world"; return 1 ;;
    2) REASON="client never joined the world within ${JOIN_TIMEOUT}s"; return 1 ;;
  esac

  grep -oE "Using graphics backend .*" "$WORK_DIR/client.log" | head -n 1 || true
  if [ -n "$BACKEND" ] && ! grep -qi "Using graphics backend $BACKEND," "$WORK_DIR/client.log"; then
    REASON="client did not run on $BACKEND"
    return 1
  fi

  echo "== joined, soaking for ${SOAK_SECONDS}s"
  sleep "$SOAK_SECONDS"

  kill -0 "$CLIENT_PID" 2>/dev/null || { REASON="client died while in-world"; return 1; }
  if seen_since "$WORK_DIR/server.log" "$USERNAME lost connection" "$offset"; then
    REASON="client dropped out of the world"
    return 1
  fi
  return 0
}

REASON=""
for i in $(seq 1 "$ATTEMPTS"); do
  echo "== starting client (attempt $i/$ATTEMPTS)"
  if attempt; then break; fi
  kill_client
  echo "== attempt $i failed: $REASON"
  [ "$i" -lt "$ATTEMPTS" ] || break
  mv "$WORK_DIR/client.log" "$WORK_DIR/client-attempt$i.log"
  [ -d "$WORK_DIR/crash-reports" ] && mv "$WORK_DIR/crash-reports" "$WORK_DIR/crash-reports-attempt$i" || true
done

[ -z "$REASON" ] || fail "$REASON (after $ATTEMPTS attempts)"

kill_client

if compgen -G "$WORK_DIR/crash-reports/*" > /dev/null; then
  fail "crash report(s) produced: $(ls "$WORK_DIR/crash-reports")"
fi

echo "== $PACK_ID OK"
