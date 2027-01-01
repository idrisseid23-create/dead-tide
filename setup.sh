#!/usr/bin/env bash
# Rebuilds the DEAD TIDE build tools on a fresh machine, then starts the game server.
#   ./setup.sh          install what is missing, start server on :8080
#   ./setup.sh tools    install only
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
T="${DT_TOOLS:-/opt/dt-tools}"; mkdir -p "$T"
# 1. Blender as a Python module
if [ ! -x "$T/bpy/bin/python" ]; then python3.13 -m venv "$T/bpy"; fi
"$T/bpy/bin/python" -c 'import bpy' 2>/dev/null || "$T/bpy/bin/pip" install -q bpy==5.3.1 numpy pillow
# 2. Kokoro voices
if [ ! -x "$T/voice/bin/python" ]; then python3.13 -m venv "$T/voice"; fi
"$T/voice/bin/python" -c 'import kokoro_onnx,scipy,soundfile' 2>/dev/null || "$T/voice/bin/pip" install -q kokoro-onnx numpy scipy soundfile pyloudnorm
SHA=fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478
if [ ! -f "$T/kokoro/model.onnx" ]; then
  mkdir -p "$T/kokoro/a" "$T/kokoro/b"; cd "$T/kokoro"
  npm pack kokoro-q8-shards --silent; npm pack kokoro-js --silent
  tar xzf kokoro-q8-shards-*.tgz -C a; tar xzf kokoro-js-*.tgz -C b
  find a -type f | sort
  find a -type f -size +1M | sort -V | xargs cat > model.tmp
  echo "$SHA  model.tmp" | sha256sum -c - && mv model.tmp model.onnx
  "$T/voice/bin/python" - <<'P'
import numpy as np,glob,os
np.savez('voices.npz',**{os.path.basename(f)[:-4]:np.fromfile(f,np.float32).reshape(510,1,256) for f in glob.glob('b/package/voices/*.bin')})
P
fi
# 3. MakeHuman CC0 base data
M="$T/mh"; B=https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data
if [ ! -f "$M/.ok" ]; then
  mkdir -p "$M/targets" && cd "$M"
  curl -sfL "$B/3dobjs/base.obj" -o base.obj
  curl -sfL "$B/rigs/default.mhskel" -o default.mhskel
  curl -sfL "$B/rigs/default_weights.mhw" -o default_weights.mhw
  curl -sfL "$B/eyes/high-poly/high-poly.obj" -o eyes.obj
  touch .ok
fi
# 4. Node tools
cd "$ROOT/tools" && { [ -d node_modules ] || npm ci --silent || npm install --silent; }
[ "${1:-}" = tools ] && exit 0
exec node "$ROOT/tools/serve.mjs"
