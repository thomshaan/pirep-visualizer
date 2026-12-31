#!/usr/bin/env bash
# Puts the download together: docs/downloads/AbelJetsSimLink.zip. The Windows runtime comes from nodejs.org, checked against its published checksum.
set -euo pipefail
cd "$(dirname "$0")"
V=v22.12.0; NAME="Abel Jets Sim Link"; OUT=../docs/downloads/AbelJetsSimLink.zip; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
mkdir -p "$T/$NAME/app" "$T/$NAME/runtime" "$(dirname "$OUT")"
curl -fsS "https://nodejs.org/dist/$V/win-x64/node.exe" -o "$T/$NAME/runtime/node.exe"
curl -fsS "https://nodejs.org/dist/$V/SHASUMS256.txt" | awk '$2=="win-x64/node.exe"{print $1}' > "$T/sum"
echo "$(cat "$T/sum")  $T/$NAME/runtime/node.exe" | sha256sum -c - >/dev/null
curl -fsS "https://raw.githubusercontent.com/nodejs/node/$V/LICENSE" -o "$T/$NAME/runtime/LICENSE"
cp app.js landing.js relay.js package.json package-lock.json "$T/$NAME/app"
(cd "$T/$NAME/app" && npm ci --omit=dev --silent)
cp "Start Sim Link.bat" "Read me first.txt" "$T/$NAME"
rm -f "$OUT"; O=$(realpath -m "$OUT"); (cd "$T" && zip -qr9 "$O" "$NAME")
ls -l "$OUT"
