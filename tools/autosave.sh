#!/usr/bin/env bash
# Checkpoint every N seconds while agents work: tools/autosave.sh [seconds] [times]
cd "$(dirname "$0")/.." || exit 1
for _ in $(seq "${2:-20}"); do sleep "${1:-900}"; tools/checkpoint.sh "Autosave during a wave" || true; done
