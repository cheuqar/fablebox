#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
WEB_DIR="$ROOT_DIR/web"

if [[ -x "$BACKEND_DIR/.venv/bin/python" ]]; then
  PYTHON_BIN="$BACKEND_DIR/.venv/bin/python"
else
  PYTHON_BIN="$(command -v python3)"
fi

# Detect Mac LAN IP (Wi-Fi en0 or Ethernet en1)
LAN_IP="$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || echo "localhost")"

cleanup() {
  echo ""
  echo "Stopping Kids TV Curator services..."
  [[ -n "${BACKEND_PID:-}" ]] && kill "$BACKEND_PID" 2>/dev/null || true
  [[ -n "${WEB_PID:-}" ]] && kill "$WEB_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

echo "=================================================="
echo "  Kids TV Curator v3 — Starting Family Server"
echo "=================================================="
echo "  Mac TV Mode:     http://localhost:3000/tv"
echo "  Parent Admin:    http://localhost:3000/admin"
echo "  Google TV / LAN: http://${LAN_IP}:3000/tv"
echo "  Phone Admin LAN: http://${LAN_IP}:3000/admin"
echo "  FastAPI Docs:    http://localhost:8000/docs"
echo "=================================================="

(
  cd "$BACKEND_DIR"
  "$PYTHON_BIN" -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
) &
BACKEND_PID=$!

(
  cd "$WEB_DIR"
  BACKEND_INTERNAL_URL="http://127.0.0.1:8000" npm run dev
) &
WEB_PID=$!

wait
