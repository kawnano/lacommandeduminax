#!/bin/sh
# Cuit puis regarde un ou plusieurs décors : ./faire.sh poste ring
cd "$(dirname "$0")" || exit 1
for n in "$@"; do nice -n 5 /tmp/b3d/bin/python cuire.py "$n" 2>&1 | grep --line-buffered -v "^Fra\|Saved\|^$\|Deprec\|use_nodes\|CUEW" && node voir.mjs "$n"; done
