#!/bin/bash
# Ten careful and ten careless runs of every night, three at a time: winnable.sh [nights] [seeds]   -> out/winnable.txt
cd "$(dirname "$0")/../.."; : > out/winnable.txt
for n in ${1:-1 2 3 4 5}; do for s in ${2:-1 2 3 4 5 6 7 8 9 10}; do for k in careful careless; do echo "$n $s $k"; done; done; done | xargs -P ${P:-3} -L 1 sh -c 'timeout 500 node tools/test/winnable.mjs $0 $1 $2 2>/dev/null | grep "^care" >> out/winnable.txt || echo "$2 n$0 s$1 FAILED TO RUN" >> out/winnable.txt'
for k in careful careless; do for n in ${1:-1 2 3 4 5}; do echo "$k night $n: $(grep -c "^$k n$n .*WON" out/winnable.txt) won of $(grep -c "^$k n$n " out/winnable.txt)"; done; done | tee -a out/winnable.txt
