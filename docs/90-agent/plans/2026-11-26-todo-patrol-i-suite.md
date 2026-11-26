---
status: design-intent
task: task-20261126T144538
date: 2026-11-26
---

# TODO 全表盤點 group I — suite timing Implementation Plan

**Goal:** measure the whole suite three times in the main checkout on an idle machine, after every other group has landed, and record whether test-19's 完成條件 hold.
**Architecture:** no product code changes. One task counts `node.exe`, runs `scripts/suite.js` three times back to back, copies each run's `suite.json` into an evidence folder, and judges the three copies with a small checker kept beside them. The checker's verdict is what closes test-19 at land, or what land appends to the entry when it does not hold.
**Tech Stack:** Node >=22.13 (`package.json` engines), `node --test` through `package.json`'s `test` script, Chrome through `FANKEEL_BROWSER`.
**Spec:** [survey.md](../records/task-20261126T144538/survey.md)
**Planned at:** cf4e5fd27

## Global Constraints

- Run in the main checkout `F:/ymlab/fankeel`, never under `.claude/worktrees/`: `tests/brief.test.js:1086`, `:1107`, `:1136` are red only under a worktree path, because the brief grows past `BRIEF_MAX = 9500` (`lib/render.js:910`) with the longer path (docs/90-agent/todo/test-19.md, 2026-11-08 and 2026-11-09 notes).
- `FANKEEL_BROWSER` must be Chrome's full path, `C:\Program Files\Google\Chrome\Application\chrome.exe`; unset, `scripts/suite.js:316` only warns and 14 render tests go red on Edge; set to a non-file, `scripts/suite.js:319` refuses the run.
- `scripts/suite.js` needs `--session <id>` (`scripts/suite.js:641`) and prints `suite: <pass> pass, <fail> fail @ <sha8>`; do not pipe it through `tail`, which hides the exit code.
- Do not pass `--fast` or `--concurrency`: the measure is the default whole suite. `.fankeel/suite.json` has no `concurrency` key and no `daily` tier, so the run is `package.json`'s `test`: `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js "tests/*.test.js"`. The entry says the concurrency sweep was measured before and is not redone.
- The record is `.fankeel/build/task-20261126T144538/suite.json`, `{ sha, at, command, pass, fail, failed, ok, ms, runs, slowest: [{ file, ms }] }` plus `retried`/`flaky` on a retried green (`lib/suite.js:7-17`); each run overwrites it, so copy it before the next run.
- `slowest` holds the ten longest files, slowest first (`lib/suite.js:12`).
- Idle means fewer than 10 `node.exe` (index `## 共用介面`, suite timing; entry `timing:` 個位數), counted right before each run.
- 完成條件, verbatim from docs/90-agent/todo/test-19.md: 整套全跑牆鐘從約 7 分鐘降到 4 分鐘以下，連續三次綠；沒有單一測試檔超過 90 秒；ab-build-verify 在整套裡不再超過 60 秒。
- This group writes only under `docs/90-agent/reports/evidence/2026-11-26-suite-timing/`; `docs/90-agent/todo/test-19.md` is J's, and test-19 closes through `record.js write` at land (index, build-order note).

## Risks

- Another session starts node work mid-run and pushes the wall clock up — Task 1 — the count is taken before each run and again right after it; a run whose after-count is 10 or more is recorded but marked `busy` and does not count toward the three.
- `tests/ab-build-verify.test.js` is not in the ten `slowest` — Task 1 — the checker then bounds it by the tenth entry's `ms`, and says `bounded` instead of a number; it fails the line only when that bound is itself 60 s or more.
- A retried green (`retried` in the record) reads as green to `suite.js` — Task 1 — the checker counts it as not green, since the entry asks for 三次綠 with no load red.
- A group before this one left the suite red — Task 1 — that is a finding for land, not a reason to fix code here: record it and stop after the first red run.

## Task 1: three idle whole-suite runs and their verdict

**Files:**
- Modify: `docs/90-agent/reports/evidence/2026-11-26-suite-timing/summary.md` — the three runs' lines, the node counts and the checker's verdict
- Modify: `docs/90-agent/reports/evidence/2026-11-26-suite-timing/run-1.json` — copy of the first run's suite.json (run-2.json and run-3.json the same)
- Test: `docs/90-agent/reports/evidence/2026-11-26-suite-timing/check.js`
- Read: `scripts/suite.js` — its flags and printed line
- Read: `lib/suite.js` — the suite.json record shape
- Read: `docs/90-agent/todo/test-19.md` — the 完成條件 and the earlier measurements the summary compares against

**Interfaces:**
- Consumes: none from other groups; it waits for A, B, C, D, E, F, G, H and J to land (index `depends on`)
- Produces: `node docs/90-agent/reports/evidence/2026-11-26-suite-timing/check.js` printing one line per run, `run <n>: <wall s> s, <pass>/<fail>, nodes <before>/<after>, slowest <file> <s> s, ab-build-verify <s> s|bounded <s> s — ok|<misses>`, then `test-19: met` (exit 0) or `test-19: not met — <misses>` (exit 1)

**Dispatch:** in-session — the task is three whole-suite runs, which the implementer brief forbids ("Run only your own test command, never the full suite"), and whether the machine is idle is judged between runs.

1. Write the checker first.

In `docs/90-agent/reports/evidence/2026-11-26-suite-timing/check.js`, write:

```js
#!/usr/bin/env node
'use strict';
// check.js: judges test-19's 完成條件 over run-1..3.json, copies of
// .fankeel/build/task-20261126T144538/suite.json, and run-<n>.nodes, a line
// "<before> <after>" with the node.exe counts around each run.
const fs = require('node:fs');
const path = require('node:path');

const WALL_MS = 240000;
const FILE_MS = 90000;
const AB_MS = 60000;
const IDLE = 10;
const AB = 'tests/ab-build-verify.test.js';
const s = ms => Math.round(ms / 1000);

function judge(n, run, nodes) {
    const misses = [];
    if (!run.ok) misses.push('red ' + run.fail + ': ' + (run.failed || []).slice(0, 3).join('; '));
    if (run.retried) misses.push('retried ' + (run.retriedFiles || [run.retriedFile]).join(', '));
    if (!(run.ms < WALL_MS)) misses.push('wall ' + s(run.ms) + ' s >= 240 s');
    if (!(nodes.before < IDLE && nodes.after < IDLE)) misses.push('busy: node.exe ' + nodes.before + '/' + nodes.after);
    const slow = run.slowest || [];
    const over = slow.filter(f => f.ms > FILE_MS);
    if (over.length) misses.push('over 90 s: ' + over.map(f => f.file + ' ' + s(f.ms)).join(', '));
    const ab = slow.find(f => f.file === AB);
    const bound = slow.length ? slow[slow.length - 1].ms : Infinity;
    const abMs = ab ? ab.ms : bound;
    if (!(abMs < AB_MS)) misses.push('ab-build-verify ' + (ab ? '' : 'bounded ') + s(abMs) + ' s >= 60 s');
    const top = slow[0] ? slow[0].file + ' ' + s(slow[0].ms) + ' s' : 'none';
    const abText = ab ? s(ab.ms) + ' s' : 'bounded ' + s(bound) + ' s';
    return {
        line: 'run ' + n + ': ' + s(run.ms) + ' s, ' + run.pass + '/' + run.fail + ', nodes ' + nodes.before + '/' + nodes.after +
            ', slowest ' + top + ', ab-build-verify ' + abText + ' — ' + (misses.length ? misses.join('; ') : 'ok'),
        misses,
    };
}

function readNodes(file) {
    const [before, after] = fs.readFileSync(file, 'utf8').trim().split(/\s+/).map(Number);
    return { before, after };
}

function main(dir) {
    const lines = [];
    const all = [];
    for (const n of [1, 2, 3]) {
        const json = path.join(dir, 'run-' + n + '.json');
        if (!fs.existsSync(json)) { all.push('run ' + n + ' missing'); lines.push('run ' + n + ': missing'); continue; }
        const r = judge(n, JSON.parse(fs.readFileSync(json, 'utf8')), readNodes(path.join(dir, 'run-' + n + '.nodes')));
        lines.push(r.line);
        for (const m of r.misses) all.push('run ' + n + ' ' + m);
    }
    lines.push(all.length ? 'test-19: not met — ' + all.join('; ') : 'test-19: met');
    return { text: lines.join('\n'), ok: all.length === 0 };
}

module.exports = { judge, main };

if (require.main === module) {
    const r = main(process.argv[2] || __dirname);
    console.log(r.text);
    process.exit(r.ok ? 0 : 1);
}
```

2. Run it with no runs recorded and watch it fail.

```sh
node docs/90-agent/reports/evidence/2026-11-26-suite-timing/check.js
```

Expected: `run 1: missing`, `run 2: missing`, `run 3: missing`, then `test-19: not met — run 1 missing; run 2 missing; run 3 missing`, exit 1.

3. Count `node.exe`, run the suite, count again, copy the record; three times. Before each run the count must be under 10; if it is not, wait and count again rather than starting. Use the session id the build loop holds for this task in place of `<session>`.

```sh
cd F:/ymlab/fankeel
export FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe'
EV=docs/90-agent/reports/evidence/2026-11-26-suite-timing
for n in 1 2 3; do
  before=$(tasklist //FI "IMAGENAME eq node.exe" //NH | grep -ci 'node.exe')
  echo "run $n before: $before"
  node scripts/suite.js --session <session>; code=$?
  after=$(tasklist //FI "IMAGENAME eq node.exe" //NH | grep -ci 'node.exe')
  cp .fankeel/build/task-20261126T144538/suite.json "$EV/run-$n.json"
  echo "$before $after" > "$EV/run-$n.nodes"
  [ $code -eq 0 ] || break
done
```

Each run can take up to 14 minutes (the 11-08 runs were 711 to 841 s); run the loop in the background and wait for it to exit. A red run stops the loop: the next two would not make three green in a row.

4. Run the checker on what was recorded.

```sh
node docs/90-agent/reports/evidence/2026-11-26-suite-timing/check.js
```

Expected on success: three `— ok` lines and `test-19: met`, exit 0. Otherwise the last line names every miss; that is the result, not something to fix in this task.

5. Write the summary.

In `docs/90-agent/reports/evidence/2026-11-26-suite-timing/summary.md`, write the checker's output and the comparison with the earlier measurements, filling each `<…>` from step 3 and step 4:

```md
# test-19 整套牆鐘重量 — 2026-11-26

在主目錄 F:/ymlab/fankeel，A 到 H 與 J 組都落地之後，HEAD <sha8>，FANKEEL_BROWSER 設為 chrome.exe 全路徑，`node scripts/suite.js --session <session>` 連跑三次，不帶 --fast、不帶 --concurrency。

| run | 開跑前 / 跑完 node.exe | 牆鐘 | pass / fail | 最長檔 | ab-build-verify |
|---|---|---|---|---|---|
| 1 | <before>/<after> | <s> 秒 | <pass>/<fail> | <file> <s> 秒 | <s> 秒 |
| 2 | <before>/<after> | <s> 秒 | <pass>/<fail> | <file> <s> 秒 | <s> 秒 |
| 3 | <before>/<after> | <s> 秒 | <pass>/<fail> | <file> <s> 秒 | <s> 秒 |

check.js 輸出：

    <the lines check.js printed>

對照：11-08 三次 711、841、810 秒，開跑前另有 39、63、86 個 node 行程；11-02 紅跑 407 秒。

結論：<test-19: met — 三條完成條件都達到 | test-19: not met — 哪幾條沒達到，各差多少>。
```

6. Close or annotate at land. On `test-19: met`, land closes test-19 through `record.js write`, linking `summary.md`. On `not met`, land appends one dated line to docs/90-agent/todo/test-19.md quoting the checker's last line (J's file, written by the land session, not this task).

7. Commit the evidence folder: `summary.md`, `check.js`, `run-1.json` … `run-3.json`, `run-1.nodes` … `run-3.nodes`, with `docs: test-19 suite timing, three idle runs`.

## Coverage

| promise | task |
|---|---|
| test-19 測試｜整套太慢，等閒時重量 — reader 數到 6 個 node.exe，已在個位數（11-24 是 9 個）— do now，移到 Ready（開跑前再數一次） | Task 1 measures; the entry is not moved to Ready because it closes this round on `met`, and on `not met` it stays `state: blocked` under its 整套變快 timing with one dated line (step 6) |
| 完成條件：整套全跑牆鐘從約 7 分鐘降到 4 分鐘以下，連續三次綠；沒有單一測試檔超過 90 秒；ab-build-verify 在整套裡不再超過 60 秒。 | Task 1 |
