#!/usr/bin/env bash
# Grades .bench/result.txt against planted.txt with the shared judge.
here="$(cd "$(dirname "$0")" && pwd)"
node "$here/../judge.js" "$1" "$here/planted.txt"
