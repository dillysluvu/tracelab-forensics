#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

if [ ! -f "data/artifacts/manifest.json" ]; then
  echo "[TraceLab] Generating 12 Forensics binary labs..."
  python3 scripts/generate_labs.py
fi

if [ ! -d "server/node_modules" ]; then
  echo "[TraceLab] Installing server dependencies..."
  pnpm --dir server install
fi

if [ ! -d "client/dist" ]; then
  if [ ! -d "client/node_modules" ]; then
    echo "[TraceLab] Installing client dependencies..."
    pnpm --dir client install --config.strictDepBuilds=false
  fi
  echo "[TraceLab] Building frontend..."
  pnpm --dir client build
fi

PORT="${PORT:-4173}"
echo "[TraceLab] Starting server at http://127.0.0.1:${PORT}"
exec env PORT="$PORT" node server/index.js
