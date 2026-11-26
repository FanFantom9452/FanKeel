#!/bin/bash
# run.sh <task> <variant> <rep>
t=$1; v=$2; r=$3; B=/tmp/pl-bench; id=$(node -e "console.log(require('crypto').randomUUID())")
unset CLAUDE_CODE_CHILD_SESSION CLAUDE_CODE_EXPERIMENTAL_CODE_MODE
echo $id > $B/out/$t-$v$r.id
cd /f/ymlab/fankeel
claude -p "$(sed "s/@RUN@/$r/" $B/$t-$v.txt)" --agent fankeel:fankeel-planner --session-id $id --permission-mode auto --output-format json < /dev/null > $B/out/$t-$v$r.json 2> $B/out/$t-$v$r.err
