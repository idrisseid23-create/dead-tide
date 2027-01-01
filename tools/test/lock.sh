#!/bin/bash
# Run a browser test when one of the two browser slots is free: lock.sh <command...>
while :; do for s in A B; do exec 9>/tmp/dt-browser$s.lock; if flock -n 9; then "$@"; exit $?; fi; done; sleep .5; done
