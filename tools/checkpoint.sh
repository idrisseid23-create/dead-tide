#!/usr/bin/env bash
# Commit everything and push, then check GitHub has it: tools/checkpoint.sh "message"
cd "$(dirname "$0")/.." || exit 1
exec 9>/tmp/dt-git.lock; flock 9
sed -i "s/^last checkpoint (UTC):.*/last checkpoint (UTC): $(date -u +%FT%TZ)/" STATE.md
big=$(git ls-files -mo --exclude-standard | tr '\n' '\0' | xargs -0 -r du -m 2>/dev/null | awk '$1>40{print $2}'); [ -n "$big" ] && { echo "TOO BIG, not saved: $big"; exit 1; }
git add -A && git commit -qm "$1

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_012sGQWpMpCqhUugEPZeFJad"
for i in 1 2 3 4; do git push -q origin main && break; sleep $((i*4)); done
[ "$(git ls-remote origin refs/heads/main | cut -f1)" = "$(git rev-parse HEAD)" ] && echo "saved $(git rev-parse --short HEAD)" || { echo "SAVE NOT ON GITHUB"; exit 1; }
