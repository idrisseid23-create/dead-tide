#!/bin/bash
# Plays Night 5 alone on the seeds given and prints how it went: n5pair.sh 5 9
cd "$(dirname "$0")/../.."
for s in "$@"; do SEED=$s MAX=260 tools/test/lock.sh timeout 420 node tools/test/play.mjs ${NIGHT:-5} > out/p5-$s.txt 2>&1 & done; wait
for f in "$@"; do echo; echo "== $f"; grep -v "a climber$\|hurt 15\|enemy:glass" out/p5-$f.txt | awk '/\] night n5 [5-9]|1[0-9]\.[0-9]|^ *[6-9]\.|ending|errors|achiev|THREW|Error|lamp 0/' | cut -c1-165 | tail -${LINES_:-32}; done
