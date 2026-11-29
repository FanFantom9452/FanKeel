---
status: design-intent
task: task-20261129T020731
date: 2026-11-29
---

# TODO 全表盤點 — D eval-after Implementation Plan

**Goal:** rerun the 14-case eval after the injection cut and compare it with the baseline, re-measure the design stage's per-turn block to decide inject-10, and check the design skill split (inject-8) from real session transcripts.
**Architecture:** three report-producing tasks and no code change. Task 1 spends the second user-approved eval run (about 4.35 USD) and writes `docs/90-agent/reports/eval-after-cut.json`; `compare` against group A's `eval-before-cut.json` is the verdict. Task 2 measures the design block from `lib/stages.js` and `lib/render.js` as group C left them and writes the segment decision. Task 3 reads post-split design sessions through `scripts/conversation.js` and records whether `skills/fankeel-design/mockup.md` was read where it should be and skipped where it should not.
**Tech Stack:** Node >=22.13 (package.json `engines`), no new dependencies; `claude -p` through scripts/eval.js; Git Bash for the commands.
**Spec:** [2026-11-29-todo-patrol-design.md](2026-11-29-todo-patrol-design.md)
**Planned at:** a6c1576db

## Global Constraints

- Group D starts only after A and C have landed on main (index `build order:` — "then D (after C)"). `docs/90-agent/reports/eval-before-cut.json` (A) and the caps `HEADER_CAP = 360`, `ALWAYS_CAP = 880`, `STAGE_CAP = 1750`, `BLOCK_CAP = HEADER_CAP + ALWAYS_CAP + STAGE_CAP` exported by lib/render.js (C) are the only names this group takes from others (index `## 共用介面`).
- The eval command is fixed by the judgement (docs/90-agent/judgements/2026-11-29-inject-regression-eval.md:56) and must match A's exactly except the summary path: `node scripts/eval.js --all --model sonnet --runs 3 --max-budget-usd 1 --summary docs/90-agent/reports/eval-after-cut.json`. `compare` refuses (exit 2) when model or runs differ (lib/eval.js:271-272).
- Regression rule: `MAX_DROP = 1` (lib/eval.js:202); a case is a regression when it passes more than 1 of 3 runs fewer (lib/eval.js:285). `compare` prints `compare: same-or-better — <n> cases, none dropped more than 1 of 3` on success (lib/eval.js:295), `compare: regression — …` and exit 1 otherwise (lib/eval.js:292).
- The user approved one second run of about 4.35 USD (11-07 measured $4.3486). A third run to separate causes costs another ~4.35 USD and is **not** approved: on a regression, stop and ask at the gate.
- A run with `denials` or `errors` above 0 measures permissions, not the skill (docs/90-agent/reference/evals.md:98-99).
- `summary.sha` is taken from the repo root (scripts/eval.js:270-273), so it names main's HEAD at the run; the file name carries the version.
- Segment decision threshold (docs/90-agent/judgements/2026-11-29-inject-cut-or-segment.md:199): segmenting must save at least 10% of the post-cut design block (about 200 characters) per turn, measured on the post-cut text. Met: inject-10 stays open with the number. Not met: inject-10 closes.
- inject-8's check reads real transcripts and adds no eval case (inject-regression-eval.md:182, user answer). The split is `ba1f1fc92` (2026-11-27 19:37 +0800, 11:37:14Z); only design tasks started after it count.
- TODO entries close through `record.js write` at land, not by editing entry files (index line 46). docs/90-agent/todo/ is not this group's to modify; the amend lines in Tasks 2 and 3 are run at land.
- Scratch files go under `F:/ymlab/fankeel/.fankeel/build/task-20261129T020731/scratch/`, never the system temp, and are not committed.
- Report pages under docs/90-agent/reports are filed `report` (.fankeel/map.md filing); frontmatter `status: current` and `last_verified: 2026-11-29`, prose in 繁體中文 like docs/90-agent/reports/2026-11-07-eval-baseline.md.
- No `find` from a drive root; search only inside the repo or the Claude config `projects/` directory.

## Risks

- Group C has not landed, or exports differ from the 共用介面 shape — Task 2 — its first command prints the four caps and exits 1 when any is not a number.
- `eval-before-cut.json` was run with a different model alias or runs count — Task 1 — `compare` exits 2; Task 1 checks `model` and `runs` of both files before spending.
- The `sonnet` alias changed model between A's run and this one — Task 1 — compare both summaries' `date`; when A ran on another day, say so on the report line, the result is then not a clean comparison.
- A case drops because its fixture or grader is broken rather than the cut — Task 1 — read that case's section in `docs/90-agent/reports/eval-zero-cases.md` before calling a drop a regression.
- A post-split design session has no transcript (a terminal inheriting `CLAUDE_CODE_CHILD_SESSION` writes none, or the session ran in another checkout) — Task 3 — `conversation.js` exits 1 with `no transcript for session`; the row says `no transcript`, it is not counted either way.
- No post-split design task had a screen — Task 3 — the report says the "with screen reads mockup.md" direction is unchecked, and inject-8 stays open on that half.
- The mockup step was read by a subagent, not the main session — Task 3 — the script also scans the session's `subagents/` transcripts.

## Task 1: Second eval run and compare

**Files:**
- Modify: `docs/90-agent/reports/eval-after-cut.json` — the summary the run writes
- Read: `docs/90-agent/reports/eval-before-cut.json` — group A's baseline summary
- Read: `docs/90-agent/reports/eval-zero-cases.md` — group A's per-case causes for gate-shape, handoff, stage-skip-said, subagent-no-entry
- Read: `scripts/eval.js` — the runner and `compare`
- Read: `lib/eval.js` — `compareSummaries`, `MAX_DROP`
- Read: `lib/render.js` — step 1 checks group C's commit on it

**Interfaces:**
- Consumes: `docs/90-agent/reports/eval-before-cut.json` — a `fankeel-eval-summary` (`kind`, `date`, `sha`, `model`, `runs`, `cases[]` with `case`, `passed`, `failed`, `denials`, `errors`, `costUsd`); `docs/90-agent/reports/eval-zero-cases.md` — `## <case>` sections ending `verdict: fixed <path>` or `verdict: flow defect — <one line>`
- Produces: `docs/90-agent/reports/eval-after-cut.json`, same shape; the `compare` output line for the land record

**Dispatch:** in-session — spends the 4.35 USD the user approved in this session, about 30 minutes of `claude -p` runs, and a regression stops at a gate only this session holds.

1. Check that A and C have landed and that the baseline is comparable before any money is spent:

```sh
cd F:/ymlab/fankeel
git log --oneline -1 -- docs/90-agent/reports/eval-before-cut.json
git log --oneline -1 -- lib/render.js
node -e 'const r=require("./lib/render.js");for(const k of ["HEADER_CAP","ALWAYS_CAP","STAGE_CAP","BLOCK_CAP"])console.log(k,r[k]);process.exit([r.HEADER_CAP,r.ALWAYS_CAP,r.STAGE_CAP,r.BLOCK_CAP].every(Number.isFinite)?0:1)'
node -e 'const b=require("./docs/90-agent/reports/eval-before-cut.json");console.log(b.kind,b.date,b.sha,b.model,b.runs,b.cases.length+" cases");process.exit(b.model==="sonnet"&&b.runs===3?0:1)'
```

Expected: both `git log` lines print a commit; the caps print `360`, `880`, `1750`, `2990`; the baseline prints `fankeel-eval-summary <date> <sha> sonnet 3 14 cases`. Any exit 1: stop, say which, do not run the eval.

2. Run the eval, in the background, and wait for it to exit:

```sh
cd F:/ymlab/fankeel
node scripts/eval.js --all --model sonnet --runs 3 --max-budget-usd 1 --summary docs/90-agent/reports/eval-after-cut.json > .fankeel/build/task-20261129T020731/scratch/eval-after-cut.log 2>&1; echo "exit $?"
```

Expected: `exit 0` or `exit 1` (1 means some grader failed somewhere, which the baseline already had); the summary file exists. Exit with no summary written: read the log's last lines and stop.

3. Check cost, denials and errors per case:

```sh
cd F:/ymlab/fankeel
node -e 'const c=require("./docs/90-agent/reports/eval-after-cut.json");console.log("total $"+c.cases.reduce((s,r)=>s+r.costUsd,0).toFixed(4));for(const r of c.cases)if(r.denials||r.errors)console.log(r.case,"denials",r.denials,"errors",r.errors)'
```

Expected: a total near $4.35 and no case line. A case with denials or errors is named on the report line as measuring permissions.

4. Compare:

```sh
cd F:/ymlab/fankeel
node scripts/eval.js compare docs/90-agent/reports/eval-before-cut.json docs/90-agent/reports/eval-after-cut.json; echo "exit $?"
```

Expected: the last line `compare: same-or-better — 14 cases, none dropped more than 1 of 3` and `exit 0`.
On `compare: regression — <cases>`: for each named case, open its section in `docs/90-agent/reports/eval-zero-cases.md` and its `failed` graders in both summaries; write one line per case — grader, before/after counts, and whether eval-zero-cases.md names a broken fixture. Do not rerun. Put those lines in the gate report and ask the user whether to spend another ~4.35 USD on a separating run.

5. Commit the summary:

```sh
cd F:/ymlab/fankeel
git add docs/90-agent/reports/eval-after-cut.json
git commit -m "docs: eval after the injection cut (task-20261129T020731 D)"
```

## Task 2: Design block re-measure and the segment decision

**Files:**
- Modify: `docs/90-agent/reports/inject-segment-measure.md` — new; the measurement, the step map and the inject-10 decision
- Read: `lib/stages.js` — `byName('design')` rules and `when` texts after group C's cut
- Read: `lib/render.js` — `blockSizes`, `HEADER_CAP`, `ALWAYS_CAP`, `STAGE_CAP`, `BLOCK_CAP`
- Read: `lib/profile.js` — `read(projectRoot, configDir)`
- Read: `docs/90-agent/reports/eval-before-cut.json` — its `sha`, the before-cut commit step 2 measures
- Read: `docs/90-agent/judgements/2026-11-29-inject-cut-or-segment.md` — the threshold, :199
- Read: `docs/90-agent/todo/inject-10.md` — the entry the decision closes or keeps

**Interfaces:**
- Consumes: lib/render.js `HEADER_CAP`, `ALWAYS_CAP`, `STAGE_CAP`, `BLOCK_CAP` (numbers, UTF-8 bytes), `blockSizes(profile, root) → { [stage]: bytes }` (UTF-8 bytes after group C); lib/stages.js `byName(name) → { rules: string[], when: { when, text }[] }`
- Produces: `docs/90-agent/reports/inject-segment-measure.md` with a line `decision: inject-10 open — saves <n> of <block> (<p>%)` or `decision: inject-10 close — saves <n> of <block> (<p>%), under 10%`

**Dispatch:** implementer, sonnet — the plan carries the measuring script and the step map; transcription plus a report.

1. Write the measuring script to scratch and run it. Each design rule line is mapped to the steps it serves by its opening words; a line that matches no pattern serves every step, which can only lower the saving. Steps follow docs/90-agent/records/task-20261127T011637/design-2.md:112 (情境 → 方向 → 畫圖 → 審查/gate):

```sh
cd F:/ymlab/fankeel
mkdir -p .fankeel/build/task-20261129T020731/scratch
cat > .fankeel/build/task-20261129T020731/scratch/segment-measure.js <<'EOF'
'use strict';
const path = require('node:path');
const ROOT = process.argv[2];
const st = require(path.join(ROOT, 'lib/stages.js'));
const r = require(path.join(ROOT, 'lib/render.js'));
const prof = require(path.join(ROOT, 'lib/profile.js'));
const caps = { HEADER_CAP: r.HEADER_CAP, ALWAYS_CAP: r.ALWAYS_CAP, STAGE_CAP: r.STAGE_CAP, BLOCK_CAP: r.BLOCK_CAP };
if (!Object.values(caps).every(Number.isFinite)) { console.log('caps missing', JSON.stringify(caps)); process.exit(1); }
const STEPS = ['situation', 'approach', 'mockup', 'gate'];
const MAP = [
    [/Situation/, ['situation']],
    [/^Cut whatever/, ['approach']],
    [/^Name what would prove/, ['approach', 'gate']],
    [/map\.md/, ['approach']],
    [/independent work|task\.js route/, ['approach', 'gate']],
    [/^Mockup first/, ['mockup']],
    [/^Output:/, ['gate']],
];
const stepsOf = (line) => { const hit = MAP.find(([re]) => re.test(line)); return hit ? hit[1] : STEPS; };
const d = st.byName('design');
const lines = d.rules.map((t) => ({ t, from: 'rules' })).concat((d.when || []).map((w) => ({ t: w.text, from: 'when ' + w.when })));
const rows = lines.map(({ t, from }) => ({ bytes: Buffer.byteLength(t, 'utf8'), steps: stepsOf(t), from, open: t.slice(0, 48) }));
const block = r.blockSizes(prof.read(ROOT), ROOT).design;
const save = STEPS.map((s) => ({ step: s, saves: rows.filter((x) => !x.steps.includes(s)).reduce((n, x) => n + x.bytes, 0) }));
const least = Math.min(...save.map((x) => x.saves));
const pct = (100 * least / block).toFixed(1);
console.log('caps', JSON.stringify(caps));
console.log('design block', block);
for (const x of rows) console.log(String(x.bytes).padStart(4), x.steps.join('+').padEnd(28), x.from.padEnd(18), x.open);
for (const x of save) console.log('step', x.step.padEnd(10), 'drops', x.saves);
console.log('least saving', least, 'of', block, '=', pct + '%', least >= 0.1 * block ? 'meets 10%' : 'under 10%');
EOF
node .fankeel/build/task-20261129T020731/scratch/segment-measure.js F:/ymlab/fankeel
```

Expected: a `caps` line with 360, 880, 1750, 2990; `design block <n>` with n at most 2990; one line per design rule with its bytes and steps; four `step` lines; a `least saving` line ending `meets 10%` or `under 10%`. `caps missing`: group C has not landed — stop.

2. Measure the same block before the cut, in UTF-8 bytes like step 1, at the commit group A's baseline names. The old `blockSizes` counts characters, so the script renders the block and counts its bytes itself, with the same root adjustment as `sizeAtReference`. `git archive` copies that commit's files into scratch; no worktree is made and no branch moves:

```sh
cd F:/ymlab/fankeel
base=$(node -e 'console.log(require("./docs/90-agent/reports/eval-before-cut.json").sha)')
d=.fankeel/build/task-20261129T020731/scratch/before-cut-$(date +%s)
mkdir -p "$d" && git archive "$base" | tar -x -C "$d"
node -e '
const p=require("path").resolve(process.argv[1]);
const r=require(p+"/lib/render.js"), prof=require(p+"/lib/profile.js").read(p);
const t=Date.now(), route=["survey","design","plan","build","verify","audit","land"];
const data={task:"rework the colour ramp",claims:["statusline.ps1","statusline.sh"],stage:"design",class:"architectural",route,active:true,started:new Date(t-7200e3).toISOString(),updated:new Date(t-60e3).toISOString()};
const out=r.render({mine:{sessionId:"aaaaaaaa-0000-4000-8000-000000000001",data},others:[],now:t,root:p,profile:prof});
const roots=out.split(r.PLUGIN_ROOT).length-1;
console.log("before-cut design block", Buffer.byteLength(out,"utf8")+roots*(r.REFERENCE_ROOT-r.PLUGIN_ROOT.length), "bytes");
' "$d"
```

Expected: `before-cut design block <n> bytes`, a little above the 2,613 characters scripts/input-check.js read on a6c1576db, since the header's CJK counts three. If `render` throws on the copied tree, record `before-cut: not measured — <error line>` in the report instead of a number.

3. Write the report. In `docs/90-agent/reports/inject-segment-measure.md`, fill the numbers from steps 1 and 2:

```md
---
status: current
last_verified: 2026-11-29
---

# 縮減後的 design 每輪注入，分段還能省多少（inject-10）

量法：`.fankeel/build/task-20261129T020731/scratch/segment-measure.js`（不入庫）讀 lib/stages.js 的 design 規則與 `when` 行，每行依開頭字對到它服務的步驟（情境、方向、畫圖、gate；對不到的行算每步都要，只會讓省的變少），再用 lib/render.js `blockSizes` 量整塊。門檻照 docs/90-agent/judgements/2026-11-29-inject-cut-or-segment.md:199：分段每輪至少要省縮減後整塊的一成（約 200 字）。

| | 縮減前（<before sha>） | 縮減後（<HEAD sha>） |
|---|---|---|
| design 整塊（bytes） | <before-cut design block> | <design block> |
| 上限（bytes） | 2990（同一把尺） | header 360 + ALWAYS 880 + 站規則 1750 = 2990 |

## 每行對到的步驟

| bytes | 步驟 | 來源 | 開頭 |
|---|---|---|---|
| <bytes> | <steps> | <from> | <open> |

## 每一步能少送多少

| 步驟 | 少送（bytes） |
|---|---|
| situation | <n> |
| approach | <n> |
| mockup | <n> |
| gate | <n> |

最少的一步省 <least>，是整塊 <block> 的 <pct>%。

decision: inject-10 <open|close> — saves <least> of <block> (<pct>%)<, under 10% when closing>

沒量到的：每站實際幾輪完整注入（只有 11-06 的一筆舊數字）；token 與快取後的花費；`when` 行裡的範本代號沒有展開（每個約多 60 字元，算在每步都要的那邊之外）。
```

Every table row comes from the script output; no placeholder `<…>` stays in the committed file.

4. Commit the report:

```sh
cd F:/ymlab/fankeel
git add docs/90-agent/reports/inject-segment-measure.md
git commit -m "docs: design block re-measure after the cut, inject-10 decision (task-20261129T020731 D)"
```

5. For land, write the inject-10 line into the plan's land notes (the session runs it, not this task): when the decision is `open`, `node scripts/todo.js amend inject-10 --append "2026-11-29 縮減後量：分段每輪最少省 <least>／<block>（<pct>%），過一成門檻，條目留著，見 docs/90-agent/reports/inject-segment-measure.md"`; when `close`, inject-10 is closed in the land record (`record.js write`) with `measured-no-change` and the same numbers.

## Task 3: inject-8 — design split checked from real transcripts

**Files:**
- Modify: `docs/90-agent/reports/design-split-transcripts.md` — new; one row per post-split design task
- Read: `scripts/conversation.js` — `--session <id> --tools --format jsonl --out <file>`
- Read: `scripts/record.js` — `show <task> --json`, whose `id` is the session id
- Read: `lib/detail.js` — `transcriptOf(configDir, session)`
- Read: `lib/usage.js` — `agentFiles`, `sessionDirOf`, `entriesOf`
- Read: `lib/live.js` — `liveConfigDir()`
- Read: `docs/90-agent/todo/inject-8.md` — what the entry asks to be checked
- Read: `docs/90-agent/todo/inject-9.md` — its `timing: after:` line that this check ends

**Interfaces:**
- Consumes: `node scripts/record.js show <task-id> --json` → `{ id: <session uuid>, … }`; `node scripts/conversation.js --session <id> --tools --format jsonl --out <file>` → one turn a line, tool calls as `{ kind: 'tool', name, text: <JSON of input> }`, prints `wrote <n> turns to <file>`, exits 1 with `no transcript for session <id>`
- Produces: `docs/90-agent/reports/design-split-transcripts.md` with a line `result: split holds — <n> with screen read mockup.md, <m> without skipped it` or `result: split leaks — <task ids>` or `result: half checked — <which direction had no task>`

**Dispatch:** implementer, sonnet — the plan carries the script; reading each design record to class it as with or without a screen is a short judgement per row.

1. List the design tasks started after the split commit (11:37:14Z on 2026-11-27) and their session ids:

```sh
cd F:/ymlab/fankeel
for d in docs/90-agent/records/task-2026112[7-9]T*; do
  t=$(basename "$d")
  [[ "$t" > "task-20261127T113714" ]] || continue
  ls "$d"/design*.md >/dev/null 2>&1 || continue
  id=$(node scripts/record.js show "$t" --json 2>/dev/null | node -e 'let s="";process.stdin.on("data",c=>s+=c).on("end",()=>{try{console.log(JSON.parse(s).id)}catch(e){console.log("none")}})')
  echo "$t $id"
done > .fankeel/build/task-20261129T020731/scratch/design-sessions.txt
cat .fankeel/build/task-20261129T020731/scratch/design-sessions.txt
```

Expected (read 2026-11-29): task-20261127T143827, task-20261127T172551, task-20261127T211413, task-20261127T225042, task-20261128T100223, task-20261128T145612, task-20261129T022603, each with a uuid. This task's own (task-20261129T020731) has no design record and is not listed.

2. Class each task as with or without a screen from its design record. A record that names a mockup page (`.html` under a mockup or scratch path, or a `mockup:` line) is `screen`; one that says it has no screen (for example task-20261128T100223/design.md:47 「沒有另畫 mockup」, task-20261128T145612/design.md:3 「沒有畫面，所以沒有 mockup」) is `none`:

```sh
cd F:/ymlab/fankeel
while read t id; do
  echo "== $t"
  grep -n -i -E 'mockup|\.html|沒有畫面|no screen' docs/90-agent/records/$t/design*.md | head -6
done < .fankeel/build/task-20261129T020731/scratch/design-sessions.txt
```

Write `screen` or `none` per task, with the record line that decided it, into the report table in step 4.

3. Export each session's transcript and count reads of `skills/fankeel-design/mockup.md`, in the main transcript and in its subagents:

```sh
cd F:/ymlab/fankeel
S=.fankeel/build/task-20261129T020731/scratch
cat > $S/mockup-reads.js <<'EOF'
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = process.argv[2];
const [file, session] = process.argv.slice(3);
const RE = /fankeel-design[\\/]+mockup\.md/;
const main = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))
    .filter((t) => t.kind === 'tool' && t.name === 'Read' && RE.test(t.text)).length;
const { transcriptOf } = require(path.join(ROOT, 'lib/detail.js'));
const { agentFiles, sessionDirOf, entriesOf } = require(path.join(ROOT, 'lib/usage.js'));
const { liveConfigDir } = require(path.join(ROOT, 'lib/live.js'));
const tr = transcriptOf(liveConfigDir(), session);
let sub = 0;
for (const f of tr ? agentFiles(sessionDirOf(tr)) : []) {
    for (const e of entriesOf(f) || []) {
        const blocks = (e && e.message && Array.isArray(e.message.content)) ? e.message.content : [];
        for (const b of blocks) if (b && b.type === 'tool_use' && b.name === 'Read' && RE.test(JSON.stringify(b.input || {}))) sub += 1;
    }
}
console.log('main', main, 'subagents', sub);
EOF
while read t id; do
  if node scripts/conversation.js --session "$id" --tools --format jsonl --out $S/conv-$t.jsonl; then
    echo "$t $(node $S/mockup-reads.js F:/ymlab/fankeel $S/conv-$t.jsonl $id)"
  else
    echo "$t no transcript"
  fi
done < $S/design-sessions.txt
```

Expected: one line per task, `<task> main <n> subagents <m>` or `<task> no transcript`.

4. Write the report. In `docs/90-agent/reports/design-split-transcripts.md`, one row per task from steps 1–3:

```md
---
status: current
last_verified: 2026-11-29
---

# design 拆分之後，畫圖步驟檔有沒有照該讀才讀（inject-8）

拆分：`ba1f1fc92`（2026-11-27），skills/fankeel-design/SKILL.md 由 22,193 變 12,531 bytes，畫圖步驟搬到 skills/fankeel-design/mockup.md。
量法：照 docs/90-agent/judgements/2026-11-29-inject-regression-eval.md 的使用者回答，不寫新 eval，改翻拆分之後每個 design 任務的真實對話紀錄（`scripts/conversation.js --session <id> --tools --format jsonl`），數主對話與 subagent 的 Read 有沒有讀 mockup.md。
兩個方向都要看：有畫面的任務要讀到（沒漏步驟，這才是拆分的退化風險），沒畫面的任務不讀（省到了）。

| 任務 | session | 畫面 | 判定依據 | 主對話讀 mockup.md | subagent 讀 | 結果 |
|---|---|---|---|---|---|---|
| <task> | <id 前 8 碼> | screen／none | <record path:line> | <n> | <m> | 合／不合／no transcript |

result: <split holds — … | split leaks — … | half checked — …>

沒查到的：別的專案（不在本 repo 的 records）裡的 design 任務；fk 分支還沒併回、records 沒有的 design 任務；沒有對話紀錄的那幾列不算進任何一邊。
```

A `screen` row is 合 when main + subagent reads are at least 1; a `none` row is 合 when both are 0. `split leaks` lists every 不合 row. With no `screen` row, the result is `half checked — 沒有有畫面的任務`.

5. Commit the report:

```sh
cd F:/ymlab/fankeel
git add docs/90-agent/reports/design-split-transcripts.md
git commit -m "docs: design split checked from transcripts, inject-8 (task-20261129T020731 D)"
```

6. For land, write the closing lines into the plan's land notes (the session runs them): on `split holds`, inject-8 closes in the land record (`record.js write`) naming this report and Task 1's compare line, and inject-9's wait ends with `node scripts/todo.js amend inject-9 --timing "now: inject-8 量完，見 docs/90-agent/reports/design-split-transcripts.md"`; on `split leaks` or `half checked`, inject-8 stays open with `node scripts/todo.js amend inject-8 --append "2026-11-29 對話紀錄檢查：<result 行>，見 docs/90-agent/reports/design-split-transcripts.md"` and inject-9 keeps its wait.

## Coverage

| promise | task |
|---|---|
| After §2–§4 land, rerun the same command as §1, with `--summary docs/90-agent/reports/eval-after-cut.json`. `compare` against eval-before-cut.json must print `same-or-better` | Task 1 |
| Re-measure the design stage's per-turn block after the cut. Segmenting still has to save at least 10% | Task 2 |
| inject-8 「design 拆分｜沒量 eval」: check the design skill split by reading real session transcripts through `scripts/conversation.js` | Task 3 |
| cut did not regress — `node scripts/eval.js compare docs/90-agent/reports/eval-before-cut.json docs/90-agent/reports/eval-after-cut.json` prints `same-or-better` | Task 1 |
