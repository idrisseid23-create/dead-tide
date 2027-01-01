#!/bin/bash
# Every area's tests that need no browser, P at a time (default 2). Logs in out/w3/<name>.log. Each part is its own process.
cd "$(dirname "$0")/../.."; mkdir -p out/w3; rm -f out/w3/*.log
{ echo "shopui node tools/test/feat-shopui.mjs"
  for p in four n1 n1b n2 n2b n3 n3b n4 n4b n5 n5b rolls few dark keep open story people signs p3 p4 p5 p5b; do echo "story-$p node tools/test/feat-story.mjs $p"; done
  for p in climb mob crowe caught ships bodies night1 night2 night3 night4 night5 people; do echo "dead-$p node tools/test/feat-dead.mjs $p"; done
  for p in map dock yard shore morgue horn rock home throat pools wreck north land door; do echo "outside-$p node tools/test/feat-outside.mjs $p"; done
  for p in lamp climb rooms mirrors wick walk lights size redraws; do echo "tower-$p node tools/test/feat-tower.mjs $p"; done
  for p in "events 1,2,3,4,5,6,7,8,9" "events 10,11,12,13,14,15,16,17,18" "events 19,20,21,22,23,24,25,26,27" "events 28,29,30,31,32,33,34,35,36" cool big memory dread; do echo "scares-${p//[ ,]/_} env NODE=1 node tools/test/feat-scares.mjs $p"; done
  echo "looks-rules node tools/test/feat-looks-rules.mjs"; echo "body-run node tools/test/feat-body.mjs run"
} | grep -E "${ONLY:-.}" | xargs -P "${P:-2}" -I{} bash -c 'set -- {}; n=$1; shift; s=$SECONDS; timeout 420 "$@" > "out/w3/$n.log" 2>&1; echo "$n exit $? $((SECONDS-s))s"' 
