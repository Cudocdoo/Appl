#!/bin/bash
# 여러 장을 네 묶음으로 나눠 동시에 찍는다. 결과는 out/이름/stills/frame-N.png
#   bash scripts/check/shoot.sh round-price 0 84 136      bash scripts/check/shoot.sh round-price $(seq 184 239)
cd "$(dirname "$0")/../.." || exit 1
name=$1; shift; a=("$@"); n=${#a[@]}
for g in 0 1 2 3; do
  part=(); for ((i = g; i < n; i += 4)); do part+=("${a[$i]}"); done
  [ ${#part[@]} -gt 0 ] && { (sleep $((g * 2)); npm run -s stills -- "$name" "${part[@]}" 2>&1 | grep -v '초)') & }
done
wait
