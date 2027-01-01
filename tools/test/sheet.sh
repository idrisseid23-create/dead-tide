#!/bin/bash
# Join pictures in out/ into one sheet: sheet.sh name columns a b c ...
cd "$(dirname "$0")/../../out"; n=$1; c=$2; shift 2; L=""; i=0; I=""; for f in "$@"; do I="$I -i $f.png"; x=$((i % c)); y=$((i / c)); L="$L|$([ $x = 0 ] && echo 0 || (for ((k=0;k<x;k++)); do printf '%sw0' "$([ $k = 0 ] || echo +)"; done))_$([ $y = 0 ] && echo 0 || (for ((k=0;k<y;k++)); do printf '%sh0' "$([ $k = 0 ] || echo +)"; done))"; i=$((i+1)); done
ffmpeg -loglevel error -y $I -filter_complex "xstack=inputs=$i:layout=${L:1}:fill=black" -frames:v 1 $n.png && echo out/$n.png
