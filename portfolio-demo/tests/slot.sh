#!/bin/bash
# At most three heavy jobs (a build, a browser) at once on this small machine:  tests/slot.sh <command …>
D="${DEMO_LOCKS:-/tmp/claude-0/s/473929173821/scratchpad/demo/locks}"; mkdir -p "$D"
while :; do for i in 1 2 3; do exec 9>"$D/$i"; if flock -n 9; then "$@"; exit $?; fi; done; sleep 0.$((RANDOM % 9 + 1)); done
