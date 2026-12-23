#!/usr/bin/env bash
set -euo pipefail

echo "=== PhysiqueLog Local Setup ==="

for cmd in git node npm; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "ERROR: '$cmd' is required but not installed." >&2
    exit 1
  fi
done

echo "Node: $(node -v) | npm: $(npm -v)"

if command -v uv >/dev/null 2>&1; then
  echo "uv: $(uv --version)"
else
  echo "WARN: 'uv' not found (needed for 'npm run api', 'npm run ml', and Python tests)."
fi

if command -v ollama >/dev/null 2>&1; then
  echo "Ollama: installed (pull vision model with: ollama pull qwen2.5vl:3b)"
else
  echo "INFO: 'ollama' not installed (optional, only needed for local AI suggestions)."
fi

if command -v podman >/dev/null 2>&1; then
  echo "Podman: $(podman --version) (for production-parity container checks only)"
fi

echo ""
echo "Installing npm dependencies..."
npm install

echo ""
echo "Setup complete! Start the app with:"
echo "  1) npm run dev                          # Frontend: http://127.0.0.1:5173"
echo "  2) npm run api                          # Backend API (optional): http://127.0.0.1:8000"
echo "  3) OLLAMA_MODEL=qwen2.5vl:3b npm run ml # Local Vision AI (optional): http://127.0.0.1:8001"
echo ""
echo "Podman production check:"
echo "  podman build -t fitness-tracker . && podman run --rm -p 8080:80 localhost/fitness-tracker:latest"
