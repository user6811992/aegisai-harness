#!/bin/sh
# scripts/install-quarscope-re.sh
# Installs QuarScope RE static triage for the current user on Linux/macOS.
# No root, no telemetry. Downloads a pinned source tag; use --archive on an
# air-gapped machine.

set -eu

VERSION="2.0.0"
REPO="user6811992/quarscope-re"
DEFAULT_PREFIX="${XDG_DATA_HOME:-$HOME/.local/share}/quarscope-re"
PREFIX="$DEFAULT_PREFIX"
ARCHIVE=""
SHA256=""
SKIP_SELF_TEST=0

usage() {
  cat <<EOF
QuarScope RE $VERSION installer

Usage:
  ./install-quarscope-re.sh [options]

Options:
  --prefix DIR       Install under DIR (default: $DEFAULT_PREFIX)
  --archive FILE     Use a local .tar.gz/.tgz/.zip instead of downloading
  --sha256 HASH      Verify the archive SHA-256 before installing
  --skip-self-test   Skip the post-install triage self-test
  --version          Print the installer version
  -h, --help         Show this help
EOF
}

need_arg() {
  if [ $# -lt 2 ]; then
    echo "missing value for $1" >&2
    exit 2
  fi
}

while [ $# -gt 0 ]; do
  case "$1" in
    --prefix) need_arg "$@"; PREFIX="$2"; shift 2 ;;
    --archive) need_arg "$@"; ARCHIVE="$2"; shift 2 ;;
    --sha256) need_arg "$@"; SHA256="$2"; shift 2 ;;
    --skip-self-test) SKIP_SELF_TEST=1; shift ;;
    --version) echo "$VERSION"; exit 0 ;;
    -h|--help) usage; exit 0 ;;
    *) echo "unknown option: $1" >&2; usage >&2; exit 2 ;;
  esac
done

case "$PREFIX" in
  /*) ;;
  *) PREFIX="$(pwd)/$PREFIX" ;;
esac

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js 22.13 or newer is required. Install the LTS build from https://nodejs.org and rerun." >&2
  exit 1
fi
NODE_VERSION="$(node -p 'process.versions.node')"
if ! node -e 'const v=process.versions.node.split(".").map(Number); process.exit(v[0]>22 || (v[0]===22 && v[1]>=13) ? 0 : 1)'; then
  echo "Node.js $NODE_VERSION is too old. Install 22.13 or newer from https://nodejs.org and rerun." >&2
  exit 1
fi
echo "Node.js $NODE_VERSION detected."

TMP="$(mktemp -d "${TMPDIR:-/tmp}/quarscope-re.XXXXXX")"
cleanup() { rm -rf "$TMP"; }
trap cleanup EXIT HUP INT TERM

if [ -n "$ARCHIVE" ]; then
  SRC="$ARCHIVE"
  if [ ! -f "$SRC" ]; then
    echo "archive not found: $SRC" >&2
    exit 1
  fi
  echo "Using local archive: $SRC"
else
  SRC="$TMP/quarscope-re-$VERSION.tar.gz"
  URL="https://github.com/$REPO/archive/refs/tags/v$VERSION.tar.gz"
  echo "Downloading $URL"
  if command -v curl >/dev/null 2>&1; then
    curl -fsSL "$URL" -o "$SRC"
  elif command -v wget >/dev/null 2>&1; then
    wget -qO "$SRC" "$URL"
  else
    echo "curl or wget is required." >&2
    exit 1
  fi
fi

if command -v sha256sum >/dev/null 2>&1; then
  ACTUAL="$(sha256sum "$SRC" | awk '{print $1}')"
elif command -v shasum >/dev/null 2>&1; then
  ACTUAL="$(shasum -a 256 "$SRC" | awk '{print $1}')"
else
  ACTUAL=""
fi

if [ -n "$SHA256" ]; then
  if [ -z "$ACTUAL" ]; then
    echo "sha256sum or shasum is required to verify --sha256." >&2
    exit 1
  fi
  EXPECTED="$(printf '%s' "$SHA256" | tr 'A-Z' 'a-z')"
  if [ "$ACTUAL" != "$EXPECTED" ]; then
    echo "SHA-256 mismatch." >&2
    echo " expected: $EXPECTED" >&2
    echo " actual:   $ACTUAL" >&2
    exit 1
  fi
  echo "Archive checksum verified."
elif [ -n "$ACTUAL" ]; then
  echo "Archive SHA-256: $ACTUAL"
fi

mkdir -p "$TMP/expanded"
case "$SRC" in
  *.zip)
    if ! command -v unzip >/dev/null 2>&1; then
      echo "unzip is required for .zip archives." >&2
      exit 1
    fi
    unzip -q "$SRC" -d "$TMP/expanded"
    ;;
  *)
    tar -xzf "$SRC" -C "$TMP/expanded"
    ;;
esac

ROOT="$(find "$TMP/expanded" -mindepth 1 -maxdepth 1 -type d | head -n 1)"
if [ -z "${ROOT:-}" ] || [ ! -f "$ROOT/src/re_triage.js" ]; then
  echo "Archive layout was not recognised (src/re_triage.js missing)." >&2
  exit 1
fi

mkdir -p "$PREFIX"
for dir in src bin schemas; do
  if [ ! -d "$ROOT/$dir" ]; then
    echo "Archive is missing $dir/." >&2
    exit 1
  fi
  rm -rf "$PREFIX/$dir"
  cp -R "$ROOT/$dir" "$PREFIX/$dir"
done
for file in package.json README.md LICENSE CHANGELOG.md; do
  if [ -f "$ROOT/$file" ]; then
    cp "$ROOT/$file" "$PREFIX/$file"
  fi
done
printf '%s\n' "$VERSION" > "$PREFIX/VERSION"

WRAPPER="$PREFIX/quarscope-triage"
cat > "$WRAPPER" <<EOF
#!/bin/sh
set -eu
QUARSCOPE_DATA_DIR="\${QUARSCOPE_DATA_DIR:-$PREFIX/data}"
export QUARSCOPE_DATA_DIR
AEGISAI_DATA_DIR="\${AEGISAI_DATA_DIR:-\$QUARSCOPE_DATA_DIR}"
export AEGISAI_DATA_DIR
if [ -f "$PREFIX/bin/quarscope-re.js" ]; then
  exec node "$PREFIX/bin/quarscope-re.js" triage --print "\$@"
fi
exec node "$PREFIX/src/index.js" --re-triage "\$@"
EOF
chmod 755 "$WRAPPER"
cp "$WRAPPER" "$PREFIX/aegis-triage"
chmod 755 "$PREFIX/aegis-triage"

if [ "$SKIP_SELF_TEST" -eq 0 ]; then
  DATA_DIR="$PREFIX/data"
  QUARSCOPE_DATA_DIR="$DATA_DIR" AEGISAI_DATA_DIR="$DATA_DIR" \
    node "$PREFIX/bin/quarscope-re.js" triage "$PREFIX/src/re_triage.js" --json > "$TMP/selftest.json"
  node -e 'const fs=require("fs");const j=JSON.parse(fs.readFileSync(process.argv[1],"utf8"));if(!j.ok||!j.evidence||!j.report||!fs.existsSync(j.evidence)||!fs.existsSync(j.report))process.exit(1)' "$TMP/selftest.json"
  EVIDENCE="$(node -p 'JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).evidence' "$TMP/selftest.json")"
  echo "Self-test passed: $(basename "$EVIDENCE")"
fi

case ":$PATH:" in
  *":$HOME/.local/bin:"*)
    mkdir -p "$HOME/.local/bin"
    ln -sf "$WRAPPER" "$HOME/.local/bin/quarscope-triage"
    ln -sf "$PREFIX/aegis-triage" "$HOME/.local/bin/aegis-triage"
    echo "Linked: $HOME/.local/bin/quarscope-triage"
    ;;
esac

printf '\nQuarScope RE v%s installed to %s\n' "$VERSION" "$PREFIX"
printf 'Triage a file:  %s /path/to/sample\n' "$WRAPPER"
printf 'Evidence:       %s/data/re-evidence\n' "$PREFIX"
printf 'No PATH changes were made. Add %s to PATH or call the wrapper by full path.\n' "$PREFIX"
printf 'No sample is executed or uploaded.\n'
