#!/bin/bash
# Run a browser test when one of the two browser slots is free: lock.sh <command...>
# Gives up after 30 minutes of waiting (LOCKMAX seconds), so a forgotten run never blocks the slots for others.
T0=$SECONDS
while :; do for s in A B; do exec 9>/tmp/dt-browser$s.lock; if flock -n 9; then "$@"; exit $?; fi; done
  if (( SECONDS - T0 > ${LOCKMAX:-1800} )); then echo "lock.sh: NOT RUN, waited over ${LOCKMAX:-1800} s for a browser slot: $*" >&2; exit 75; fi; sleep 1; done
