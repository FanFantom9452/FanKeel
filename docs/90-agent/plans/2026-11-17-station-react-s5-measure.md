---
status: design-intent
last_verified: 2026-11-17
---

# Station React — S5 measure (test-19, quota-4, profile-4) Implementation Plan

**Goal:** Three TODO entries get their results written into their own entry files. test-19 gets the idle-machine suite timing. quota-4 gets the stage-agent spend medians and a verdict on `stage.agents`. profile-4 gets its closing note, and a narrow follow-up entry is filed.
**Architecture:** Each task runs one measurement or one filing command and appends one dated line to its entry's body. The command is the test, and the line it writes is the deliverable. No source file changes. The tasks never close an entry: `todo.js done` and the version bump happen at land.
**Tech Stack:** Node `>=22.13` (`package.json` `engines`), Git Bash on Windows 11 (`tasklist`), `F:/ymlab/fankeel-dist/lib/prices.js` `costOf`, `scripts/todo.js new`.
**Spec:** [2026-11-17-station-react-design.md](2026-11-17-station-react-design.md)
**Planned at:** e9a7cd3e7

Index: [2026-11-17-station-react-index.md](2026-11-17-station-react-index.md), row `S5 measure` (design Files 表「15 條小修」列: test-19, quota-4, profile-4). This group runs last, after X, P2, S2, S3 and S4, so no other group's tests are running while Task 3 times the suite.

## Global Constraints

- The full suite is `npm test` = `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js` (`package.json` `scripts.test`), run from `F:/ymlab/fankeel`, the main checkout. A run under `.claude/worktrees/…` turns `tests/brief.test.js` red on path length (test-19 entry, 2026-11-08 and 2026-11-09 lines).
- test-19's done condition (entry `完成條件：`): wall time under 4 minutes (240 s), green three runs in a row. The idle condition (entry `timing:`): the `node.exe` count in Task Manager is single digits, that is ≤ 9.
- quota-4's thresholds are copied from the entry. Plan median total ≤ $3.9 (above it means revert). Plan main median ≤ $1.0. Plan main turns median ≤ 16. Audit median total ≤ $1.2. Audit main turns ≤ 10. Control: survey median total and turns were $2.74 and 27. When the control moves more than 20%, the thresholds above scale by the same ratio. The revert target is `stage.agents` = `survey,build,verify`.
- Spend data shape, read at e9a7cd3e7. In `.fankeel/sessions/<id>.json`, `spend[<stage>]` is `{ requests, models, subagents: { requests, models } }`, and the stage-agents snapshot is `profile['stage.agents']` (an array). `costOf(models).usd` is the dollar figure (`F:/ymlab/fankeel-dist/lib/prices.js:75`).
- TODO entries (`lib/todo.js`, `scripts/todo.js`):
  - The description is `現在：… 缺什麼：… 不補會怎樣：…`, each once and in that order.
  - The title is `對象｜狀態` with one full-width `｜`, at most 28 columns (`MAX_TITLE_WIDTH`, `lib/todo.js:108`), and a CJK character counts as two.
  - A `ready` or `decision` body needs a line beginning `完成條件：`.
  - Ids are never reused (`lib/todo.js:553`).
  - `todo.js new` runs the docs check on the new file and refuses it (removing the file) if it names a path or symbol the tree lacks. A file that is still to be written is named without backticks.
- Entries are not closed here. `todo.js done` belongs to land, along with the minor version bump through `scripts/version.js` (index, 「TODO 條目的關閉與升版（minor）在 land 時做」).
- CJK text is written directly, not escaped. Scratch output goes under `F:/ymlab/fankeel/.fankeel/build/task-20261116T163417/scratch/s5/`, never the system temp.
- `.fankeel/profile.json` is not in this row's `owns`. quota-4 records a verdict and does not edit `stage.agents`. The user changes the profile.

## Risks

- **Other tasks' node processes can make the machine look busy.** Tasks 1 and 2 share no file with Task 3, so `ledger.js ready` could send all three at once. Their node processes would then inflate Task 3's count and load. This hits Task 3. The build session sends Task 3 only after Tasks 1 and 2 are complete. Task 3 counts `node.exe` before every run and stops with `not idle` when the count is over 9.
- **A run can outlast the shell timeout.** One suite run took 359 to 841 s in past measurements, and the Bash tool caps a foreground call at 600 s. This hits Task 3. It runs the three-run loop with `run_in_background` and reads the summary file when the loop exits.
- **`requests` may not equal the entry's "主對話回合".** `spend[stage].requests` counts API requests, which can exceed user-visible turns. This hits Task 1. The line it writes says `回合（requests）`, so a reader knows which count it is.
- **Some quota-4 thresholds have no source in the session files.** These are the prefix increase (≤ 25K), the build-start prefix (≤ 80K), the design-stage main share (≤ 35%), and plan wall time ≤ 1.2×. None of them is in `.fankeel/sessions/*.json`. This hits Task 1. Its line names them as `未量（sessions 檔沒有）` instead of guessing.
- **The brief says `todo.js new` writes TODO.md, but it does not.** This repository is in folder mode: there is no `TODO.md` at the root at e9a7cd3e7, and `todo.add` (`lib/todo.js:536-559`) writes only `docs/90-agent/todo/<id>.md`. So Task 2 lists only the new entry file. This hits Task 2. If `git status --short` shows a `TODO.md` when it runs, the task stops and reports it rather than staging it, because the repository is in folder mode at e9a7cd3e7.
- **The id `profile-5` may already be taken.** S2 or S3 could file one before this group runs. This hits Task 2. It first checks with `ls docs/90-agent/todo/profile-5.md` and, if the file exists, uses the next free `profile-<n>` in both the command and the profile-4 note.

## Task 1: quota-4 — stage-agent spend medians and the stage.agents verdict

**Files:**
- Modify: `docs/90-agent/todo/quota-4.md` — append one dated line to the body: the medians, pass or fail per threshold, and the verdict
- Read: `F:/ymlab/fankeel-dist/lib/prices.js` — `costOf`
- Read: `.fankeel/sessions/` — `spend[stage]` and `profile['stage.agents']` per session
- Read: `.fankeel/profile.json` — the current `stage.agents` value (`survey, plan, build, verify, audit`)

**Interfaces:**
- Consumes: `costOf(models) → { usd, priced, unpriced, estimated }` (`F:/ymlab/fankeel-dist/lib/prices.js:75`)
- Produces: none

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Run the check and watch it fail. The entry has no S5 line yet:

```sh
grep -c '^20[0-9-]* S5 量' F:/ymlab/fankeel/docs/90-agent/todo/quota-4.md
```

It prints `0` and exits 1.

2. Measure. The cohort is the sessions whose snapshot `profile['stage.agents']` includes `plan`, that is, the sessions run under the new setting. Run:

```sh
cd F:/ymlab/fankeel && node - <<'EOF' | tee .fankeel/build/task-20261116T163417/scratch/s5/quota-4.txt
const fs = require('fs');
const path = require('path');
const { costOf } = require('F:/ymlab/fankeel-dist/lib/prices.js');
const dir = 'F:/ymlab/fankeel/.fankeel/sessions';
const med = (a) => {
    if (!a.length) return null;
    const s = [...a].sort((x, y) => x - y);
    const m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const by = {};
let unpriced = new Set();
for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.json')) continue;
    let s;
    try { s = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { continue; }
    const agents = (s.profile && s.profile['stage.agents']) || [];
    if (!Array.isArray(agents) || !agents.includes('plan') || !s.spend) continue;
    for (const stage of ['survey', 'plan', 'audit']) {
        const sp = s.spend[stage];
        if (!sp) continue;
        const own = costOf(sp.models);
        const sub = costOf(sp.subagents && sp.subagents.models);
        own.unpriced.concat(sub.unpriced).forEach((id) => unpriced.add(id));
        const r = (by[stage] ||= { total: [], own: [], turns: [] });
        r.total.push(own.usd + sub.usd);
        r.own.push(own.usd);
        r.turns.push(sp.requests || 0);
    }
}
const m = (stage, k) => (by[stage] ? med(by[stage][k]) : null);
const n = (stage) => (by[stage] ? by[stage].total.length : 0);
const usdRatio = m('survey', 'total') == null ? 1 : m('survey', 'total') / 2.74;
const turnRatio = m('survey', 'turns') == null ? 1 : m('survey', 'turns') / 27;
const scaleUsd = Math.abs(usdRatio - 1) > 0.2 ? usdRatio : 1;
const scaleTurn = Math.abs(turnRatio - 1) > 0.2 ? turnRatio : 1;
const gates = [
    ['plan 總', m('plan', 'total'), 3.9 * scaleUsd, '$'],
    ['plan 主', m('plan', 'own'), 1.0 * scaleUsd, '$'],
    ['plan 回合（requests）', m('plan', 'turns'), 16 * scaleTurn, ''],
    ['audit 總', m('audit', 'total'), 1.2 * scaleUsd, '$'],
    ['audit 回合（requests）', m('audit', 'turns'), 10 * scaleTurn, ''],
];
const fmt = (v, u) => (v == null ? '無資料' : u === '$' ? '$' + v.toFixed(2) : String(Math.round(v)));
const parts = gates.map(([k, v, cap, u]) => k + ' ' + fmt(v, u) + '（≤' + fmt(cap, u) + (v == null ? '，未量' : v <= cap ? '，過' : '，未過') + '）');
const planTotal = gates[0];
const keep = planTotal[1] != null && planTotal[1] <= planTotal[2];
const day = new Date().toISOString().slice(0, 10);
console.log(day + ' S5 量（.fankeel/sessions，stage.agents 含 plan：plan ' + n('plan') + ' 筆、audit ' + n('audit')
    + ' 筆、survey ' + n('survey') + ' 筆；costOf 取自 fankeel-dist/lib/prices.js）：' + parts.join('、')
    + '；survey 對照 ' + fmt(m('survey', 'total'), '$') + '／' + fmt(m('survey', 'turns'), '') + ' 回合'
    + (scaleUsd !== 1 || scaleTurn !== 1 ? '，變動超過 20%，門檻已同比例調整（金額 ×' + scaleUsd.toFixed(2) + '、回合 ×' + scaleTurn.toFixed(2) + '）' : '，變動未超過 20%，門檻不調')
    + (unpriced.size ? '；未定價模型：' + [...unpriced].join(', ') : '')
    + '；前綴增量、build 開頭前綴、design 站主對話佔比、plan 站耗時 sessions 檔沒有，未量'
    + '；結論：' + (keep ? 'plan 總花費未超過門檻，stage.agents 留現值（survey, plan, build, verify, audit）' : 'plan 總花費超過門檻，建議退回 survey,build,verify（改 profile 由使用者決定）') + '。');
EOF
```

Run `mkdir -p F:/ymlab/fankeel/.fankeel/build/task-20261116T163417/scratch/s5` first. The printed line looks like this, with the measured numbers in place of the angle-bracket slots:

In `docs/90-agent/todo/quota-4.md`, the line appended at the end of the body has this shape:

```md
<YYYY-MM-DD> S5 量（.fankeel/sessions，stage.agents 含 plan：plan <n> 筆、audit <n> 筆、survey <n> 筆；costOf 取自 fankeel-dist/lib/prices.js）：plan 總 $<x>（≤$3.90，過）、plan 主 $<x>（≤$1.00，過）、plan 回合（requests） <n>（≤16，未過）、audit 總 $<x>（≤$1.20，過）、audit 回合（requests） <n>（≤10，過）；survey 對照 $<x>／<n> 回合，變動未超過 20%，門檻不調；前綴增量、build 開頭前綴、design 站主對話佔比、plan 站耗時 sessions 檔沒有，未量；結論：plan 總花費未超過門檻，stage.agents 留現值（survey, plan, build, verify, audit）。
```

3. Append the printed line to the entry, after a blank line:

```sh
cd F:/ymlab/fankeel && { echo; cat .fankeel/build/task-20261116T163417/scratch/s5/quota-4.txt; } >> docs/90-agent/todo/quota-4.md
```

4. Run the check and watch it pass. The entry's frontmatter is unchanged and the entry still parses:

```sh
cd F:/ymlab/fankeel && grep -c '^20[0-9-]* S5 量' docs/90-agent/todo/quota-4.md && node scripts/todo.js list | grep 'quota-4'
```

It prints `1`, then the line `watch quota-4 — 額度｜站 agent 新設定待驗收`.

5. Commit:

```sh
cd F:/ymlab/fankeel && git add docs/90-agent/todo/quota-4.md && git commit -m "docs: quota-4 stage-agent spend medians measured"
```

## Task 2: profile-4 — closing note and the narrow key-to-rule TODO

**Files:**
- Modify: `docs/90-agent/todo/profile-4.md` — append the closing note: the user's choice, what already reads the profile, and where the table went
- Modify: `docs/90-agent/todo/profile-5.md` — new entry, written by `node scripts/todo.js new`
- Read: `scripts/todo.js` — the `new` flags and their refusals
- Read: `lib/todo.js` — `add`, `MAX_TITLE_WIDTH`, folder mode
- Read: `lib/guard.js:925-945` — `landAllows` reads `land.integration` (`:931`), and the `extra` comment (`:945`)
- Read: `tests/guard-preanswer.test.js:265-290` — the existing hook-reads-profile test for `land.integration: merge`
- Read: `lib/profile.js` — the file the new entry links to; only its path is used

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Run the check and watch it fail. There is no follow-up entry, and profile-4 has no S5 note:

```sh
cd F:/ymlab/fankeel && ls docs/90-agent/todo/profile-5.md; grep -c 'S5：' docs/90-agent/todo/profile-4.md
```

`ls` reports `No such file or directory`, and `grep` prints `0`. If `profile-5.md` does exist, see Risks: use the next free `profile-<n>` everywhere below.

2. File the narrow entry. Every path it names exists at e9a7cd3e7, and the test it asks for is named without backticks because it is not written yet:

```sh
cd F:/ymlab/fankeel && node scripts/todo.js new --id profile-5 --label profile --state ready \
  --title 'profile｜鍵對規則對照表' \
  --description '現在：profile-4 關掉了，lib/guard.js:931 交棒中已讀 land.integration（1777a3ce5），但其餘 profile 鍵有沒有被 hook 或 stage 規則默默蓋掉沒人查過。 缺什麼：一張「profile 鍵 → 讀它的檔:行 → 影響的規則或注入文字」表，以及每個不一致處一條 hook 依 profile 行事的測試。 不補會怎樣：使用者設的 profile 在 hook 被蓋掉時沒人發現，「人當下的話 > profile > 交棒預答 > hook 預設」守不住。' \
  --link lib/profile.js \
  --body '來源：2026-11-17 survey，使用者選關掉 profile-4、對照表另開一條窄的（.fankeel/build/task-20261116T163417/survey-answer.md）。
要做：(1) 列出 node scripts/task.js profile show 印的每一個鍵；(2) 每個鍵 grep lib/、hooks/、scripts/，記下讀它的檔:行，以及它影響的 stage 規則（lib/stages.js）、hook 行為或注入文字（UserPromptSubmit、PostToolUse）；(3) 標出 hook 或規則沒讀該鍵、或和它打架的地方，每處判「改 hook 讀 profile」或「改規則」。
已有的：tests/guard-preanswer.test.js:279 證明 land.integration=merge 時 landAllows 放行 land 的 merge 與自己的 clean。
完成條件：表寫進 docs/90-agent/reference/ 下一頁（新頁在 docs/README.md 加一列）；每個不一致處有判決，判「改 hook」的各有一條測試證明 hook 依 profile 行事，測試檔名為 tests/hook-reads-profile.test.js。'
```

It prints `fankeel todo: docs/90-agent/todo/profile-5.md`. A refusal names the flag or the missing path. Fix only that part and rerun.

3. Append the closing note to profile-4, after a blank line:

In `docs/90-agent/todo/profile-4.md`, append at the end of the body:

```md

2026-11-17 S5：使用者在 survey 選關掉這條。交棒中 merge 被擋的那一處已修：lib/guard.js:931 的 landAllows 讀 land.integration，值是 merge 時放行 land 的 merge 與本 session 的 land.js clean（1777a3ce5），測試在 tests/guard-preanswer.test.js:279。「profile 鍵 → 讀它的檔:行 → 影響的規則／注入文字」對照表與每個不一致處的測試，另開 profile-5，範圍只有那張表。關閉在 land 做。
```

Append it with this command, which writes exactly that text:

```sh
cd F:/ymlab/fankeel && printf '\n%s\n' '2026-11-17 S5：使用者在 survey 選關掉這條。交棒中 merge 被擋的那一處已修：lib/guard.js:931 的 landAllows 讀 land.integration，值是 merge 時放行 land 的 merge 與本 session 的 land.js clean（1777a3ce5），測試在 tests/guard-preanswer.test.js:279。「profile 鍵 → 讀它的檔:行 → 影響的規則／注入文字」對照表與每個不一致處的測試，另開 profile-5，範圍只有那張表。關閉在 land 做。' >> docs/90-agent/todo/profile-4.md
```

4. Run the check and watch it pass:

```sh
cd F:/ymlab/fankeel && grep -c 'S5：' docs/90-agent/todo/profile-4.md && node scripts/todo.js list | grep -E 'profile-(4|5) '
```

It prints `1`, then `decision profile-4 — profile｜hook不讀profile` and `ready profile-5 — profile｜鍵對規則對照表`.

5. Commit. `git status --short` is checked first in case a `TODO.md` was written (Risks):

```sh
cd F:/ymlab/fankeel && git status --short docs/90-agent/todo TODO.md && git add docs/90-agent/todo/profile-4.md docs/90-agent/todo/profile-5.md && git commit -m "docs: profile-4 closing note, profile-5 filed for the key-to-rule table"
```

## Task 3: test-19 — the full suite three times on an idle machine

**Files:**
- Modify: `docs/90-agent/todo/test-19.md` — append one dated line: the node.exe count, the three wall times with pass and fail counts, and whether the done condition was met, or `not idle` with the count
- Read: `package.json` — `scripts.test`
- Read: `tests/subprocess-timeout.js` — the 120 s child timeout the suite runs under

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Run the check and watch it fail. The entry has no S5 line yet:

```sh
grep -c '^20[0-9-]* S5 重量' F:/ymlab/fankeel/docs/90-agent/todo/test-19.md
```

It prints `0` and exits 1.

2. Measure. Run this with `run_in_background`, because three runs can take 45 minutes. Before each run it counts `node.exe` and stops with `not idle` when the count is over 9. Then wait for the exit notification:

```sh
cd F:/ymlab/fankeel
out=F:/ymlab/fankeel/.fankeel/build/task-20261116T163417/scratch/s5
mkdir -p "$out"
count() { tasklist //FI "IMAGENAME eq node.exe" //NH | grep -ci '^node\.exe'; }
for i in 1 2 3; do
  n=$(count)
  if [ "$n" -gt 9 ]; then echo "run $i: not idle, node.exe $n"; break; fi
  s=$(date +%s)
  npm test > "$out/test19-run$i.tap" 2>&1; rc=$?
  e=$(date +%s)
  pass=$(grep -E '^# pass ' "$out/test19-run$i.tap" | tail -1 | awk '{print $3}')
  fail=$(grep -E '^# fail ' "$out/test19-run$i.tap" | tail -1 | awk '{print $3}')
  echo "run $i: node.exe $n, $((e-s)) s, exit $rc, pass $pass, fail $fail"
  grep -E '^not ok ' "$out/test19-run$i.tap" | head -5 | sed "s/^/  run $i red: /"
done > "$out/test19-summary.txt" 2>&1
cat "$out/test19-summary.txt"
```

3. Append one line to the entry, built from `test19-summary.txt`. The line has one of three shapes.

If run 1 printed `not idle`:

In `docs/90-agent/todo/test-19.md`, append at the end of the body:

```md

<YYYY-MM-DD> S5 重量：機器不閒，開跑前 node.exe <n> 個（門檻個位數），沒有量。等 node.exe 降到 9 以下再在主目錄跑 npm test 三次。
```

If all three runs ran: list each run. The verdict is `完成條件達到` only when every run is under 240 s and has exit 0 and fail 0. Otherwise it is `未達`, and the red tests are named from the summary's `red:` lines:

In `docs/90-agent/todo/test-19.md`, append at the end of the body:

```md

<YYYY-MM-DD> S5 重量（主目錄 F:/ymlab/fankeel，HEAD <short sha>）：開跑前 node.exe <n>、<n>、<n> 個；牆鐘 <s>、<s>、<s> 秒；pass/fail <p>/<f>、<p>/<f>、<p>/<f>；完成條件（4 分鐘以下、連三次綠）<達到 | 未達：<哪一項，紅的測試名>>。
```

If a later run stopped `not idle`: record the runs that did run, then `第 <i> 次開跑前 node.exe <n> 個，停在這裡`.

Append the line with `printf '\n%s\n' '<the line>' >> docs/90-agent/todo/test-19.md`, with the measured values written in. Get `<short sha>` from `git rev-parse --short HEAD`.

4. Run the check and watch it pass:

```sh
cd F:/ymlab/fankeel && grep -c '^20[0-9-]* S5 重量' docs/90-agent/todo/test-19.md && node scripts/todo.js list | grep 'test-19'
```

It prints `1`, then the entry's list line, with its state unchanged.

5. Commit:

```sh
cd F:/ymlab/fankeel && git add docs/90-agent/todo/test-19.md && git commit -m "docs: test-19 idle-machine suite timing recorded"
```

## Coverage

| promise | task |
|---|---|
| 15 條小修（survey 的 do-now）: test-19 測試｜整套太慢，等閒時重量 — 整套全跑牆鐘從約 7 分鐘降到 4 分鐘以下，連續三次綠 | Task 3 |
| 15 條小修（survey 的 do-now）: quota-4 額度｜站 agent 新設定待驗收 — 一份量測結果寫進本條或新判決，決定 stage.agents 留現值或退回 survey、build、verify | Task 1 |
| 15 條小修（survey 的 do-now）: profile-4 profile｜hook不讀profile — 你選關掉、對照表另開一條小 TODO | Task 2 |
