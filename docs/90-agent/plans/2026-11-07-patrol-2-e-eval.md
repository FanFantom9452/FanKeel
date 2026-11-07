---
status: design-intent
last_verified: 2026-11-07
---

# eval 回歸閘門 Implementation Plan

**Goal:** 讓 `scripts/eval.js` 能把每個可無頭執行的案例各跑三次、寫出一份釘在 `docs/90-agent/reports/` 的基準 summary，並以 `compare` 判定一次 skill 改動是否「一樣或更好」。
**Architecture:** 純函式（`denialsOf`、`runPassed`、`summarise`、`listCases`、`summaryDoc`、`compareSummaries` 與判準常數 `MAX_DROP`）加在 `lib/eval.js` 檔尾，不花錢、直接測；`scripts/eval.js` 只多 `--all`、`--summary` 兩個旗標與 `compare` 子命令，把它們接起來。真的花額度的三次重跑與基準釘選是使用者親手跑的最後兩個 task。
**Tech Stack:** Node `>=22.13`（`package.json` 的 `engines.node`），只用 `node:` 內建模組，沒有任何 dependency；測試是 `node --test`。
**Spec:** `../records/task-20261107T032623/survey.md`

TODO 條目：`docs/90-agent/todo/eval-3.md`（eval 重跑三次當回歸閘門）。survey 的判斷：「eval-3 — scripts/eval.js 已有 `--runs`，但沒有基準 json 與 compare，條目其餘部分仍成立；do now」。

## 設計：summary 檔與 compare

**summary 檔**（`--summary <path>` 寫出；基準就是一份被釘住的 summary，路徑固定為 `docs/90-agent/reports/eval-baseline.json`）：

| 欄位 | 型別 | 意義 |
|---|---|---|
| `kind` | `"fankeel-eval-summary"` | compare 拒收任何別的檔 |
| `date` | `"YYYY-MM-DD"` | 跑的日期 |
| `sha` | string \| null | `git rev-parse --short HEAD` |
| `model` | string | `--model`；compare 要求兩邊相同 |
| `runs` | number | `--runs`；compare 要求兩邊相同 |
| `maxBudgetUsd` | string \| null | `--max-budget-usd` 原樣 |
| `totalCostUsd` | number | 各案 `costUsd` 加總，四位小數 |
| `excluded` | `[{ case, why }]` | prompt.md 帶 `exclude:` 而沒跑的案例 |
| `cases` | `[{ case, runs, passed, errors, denials, costUsd, failed }]` | 每案一列：`passed` 是全部 grader 沒失敗且沒 error 的次數；`errors` 是有 error 的次數；`denials` 是 `permission_denials` 總數；`failed` 是 grader 名 → 失敗次數 |

**判準**（寫進 `lib/eval.js` 的 `MAX_DROP = 1`）：同 model、同 runs 下，基準裡的每一案，候選的 `passed` 不得比基準少超過 1。基準有而候選沒有的案例算回歸（案例要離開閘門，就重釘基準）；候選多出的案例印 `new`，不計入判定。

**compare**：`node scripts/eval.js compare <baseline.json> <candidate.json>`，全部印在 stdout：

- 每個基準案例一行：`<case> <基準 passed>/<runs> → <候選 passed>/<runs> (<差>)`，差寫 `+2`、`-1` 或 `±0`；掉超過 1 時行尾加兩個空格與 `REGRESSION`；候選沒有該案時是 `<case> <基準 passed>/<runs> → missing  REGRESSION`。
- 候選多出的案例：`<case> new <passed>/<runs>`。
- 最後一行與 exit code：
  - `compare: same-or-better — <n> cases, none dropped more than 1 of <runs>` → exit 0
  - `compare: regression — <case, case> — more than 1 of <runs> runs lost, or the case is missing` → exit 1
  - `compare: refused — <原因>` → exit 2（model 不同、runs 不同、`kind` 不對、檔案讀不到或不是 JSON、引數不是兩個）

## Global Constraints

由 `node F:/ymlab/fankeel-dist/scripts/map.js`（HEAD 969ba5d9e，`.fankeel/map.md`）、`CONTRIBUTING.md`、`package.json` 與測試套件取出；本 repo 沒有 `CLAUDE.md`（`CONTRIBUTING.md`：「There is no `CLAUDE.md` and no `AGENTS.md` in this repository.」）。

- `package.json`：`"engines": { "node": ">=22.13" }`；沒有 `dependencies` 欄，不得新增任何 dependency（`lib/eval.js` 自己的註解：「A real YAML parser is a dependency, and the plugin has none.」）。
- 測試命令：`npm test` 是 `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`；快速集 `npm run test:fast` 多一個 `--test-skip-pattern=@slow`。實作者只跑自己的測試檔，例如 `node --test tests/eval-baseline.test.js`。
- `CONTRIBUTING.md`：`lib/*.js` 是 "Pure functions, tested directly. Nothing in `lib/` reaches into `scripts/` or `hooks/` — only the other direction."；`scripts/*.js` 是 "Thin wrappers over `lib/`."
- `CONTRIBUTING.md`：「Every exported name needs an importer, and a new file has to be staged (`git add`) before `tests/source.test.js` can see it.」——新測試檔在 commit 前 `git add`。
- `CONTRIBUTING.md`：「A new or renamed page gets its index row in the same change.」——索引是 `docs/README.md`。
- `CONTRIBUTING.md`：版本號只用 `scripts/version.js` 動；本計畫沒有任何 task 動版本，發版是 land 的事。
- `.fankeel/map.md` filing：`evals` 是 `fixture`、`docs/90-agent/reports` 是 `report`、`docs/90-agent/reference` 是 `reference`、`docs/90-agent/plans` 是 `plan`。reference 頁的 `path:line` 引用會被 `node scripts/docs-check.js` 逐行比對旁邊的引號（`moved`、`unquoted`），`docs/90-agent/reference/evals.md` 正是這種頁。
- 程式風格照 `scripts/eval.js`／`lib/eval.js`：`'use strict';`、四格縮排、單引號、分號；註解只寫程式說不出的理由，中英皆可（`scripts/eval.js:63` 起就是中文註解）。
- `tests/eval.test.js` 的既有契約不可改：`--model` 沒有預設、缺了在 spawn 前 exit 1（`eval.js refuses to run without --model, before anything is spawned`）；`runs` 小於 1 在 spawn 前 exit 1（`runs must be at least 1`）；不帶 case dir 時 exit 1 且訊息含 `case dir`；`--help` 第一行含 `eval.js <case dir>` 與 `--setting-sources project`。
- 每次真實 eval 都經 `claude -p` 花登入方案的額度（`docs/90-agent/reference/evals.md` `## Not run in CI`）：只有 `**Dispatch:** user` 的 task 可以真跑；其餘 task 的測試必須在 spawn 之前就停下或根本不 spawn `claude`。
- commit 訊息照近期慣例 `feat:`／`fix:`／`docs:`／`test:` 前綴，結尾加 `Co-Authored-By:` 一行。

## Risks

- `scripts/eval.js` 變長後，`docs/90-agent/reference/evals.md` 裡八處 `scripts/eval.js:N` 的行號會位移 — Task 2 — 改完先跑 `node scripts/docs-check.js`，照 `moved` 行給的「it is at :N」把行號改對；`lib/eval.js:91` 的 `costOf` 因為新函式只加在檔尾而不動，Task 1 照樣跑一次確認。
- `--all` 的拒絕條件若被排到 `listCases`／`runOnce` 之後，測試會真的 spawn `claude` 花錢 — Task 2 — 先寫測試斷言三種拒絕都 exit 1 且 stdout 沒有任何 ` run 1 ` 行，再實作；`allMain` 裡四個檢查全部在 `ev.listCases` 之前。
- `permission_denials` 在 result 訊息上的欄位名若不同，`denials` 永遠是 0 — Task 1／Task 3 — Task 1 照 `docs/90-agent/reports/2026-09-28-allow-rule-probe.md:39` 讀的欄位名 `permission_denials`（陣列）實作；Task 3 用 `--json` 的 `raw` 實際看一次 result 行。
- `gate-shape`、`handoff`、`stage-skip-said` 在 eval-2（`d802bce6a`）預先授權後是否仍被無頭權限擋住，現在不知道 — Task 3 — 先各跑一次看 `denied` 行與 transcript，仍被擋才加 `exclude:`。
- 三次 × 全部案例的額度：11-04 的單次全跑是 $1.4994（`docs/90-agent/reports/2026-11-04-skill-slim-eval-before.json` 的 `totalCostUsd`），三次約 $4.5 — Task 4 — 帶 `--max-budget-usd 1` 封住每次上限，開跑前告訴使用者這個數字。

## Task 1: lib/eval.js 的 summary 與 compare 純函式

**Files:**
- Modify: `lib/eval.js` — 檔尾 `module.exports` 之前加 `denialsOf`、`runPassed`、`MAX_DROP`、`summarise`、`listCases`、`summaryDoc`、`compareSummaries`，並加進 exports
- Test: `tests/eval-baseline.test.js`

**Interfaces:**
- Consumes: 同檔既有的 `parseLines(lines)`、`parseCase(dir) → { name, dir, prompt: { meta, body }, scaffold, graders }`
- Produces:
  - `denialsOf(lines: string[]) → number` — result 訊息的 `permission_denials.length`，沒有就 0
  - `runPassed(run: { error, graders: [{ pass }] }) → boolean`
  - `MAX_DROP: 1`
  - `summarise(c: { name, graders: [{ name }] }, runs: [{ error, graders, cost: { costUsd } | null, denials }]) → { case, runs, passed, errors, denials, costUsd, failed }`
  - `listCases(dir: string) → { run: Case[], excluded: [{ case, why }] }`
  - `summaryDoc(head: { date, sha, model, runs, maxBudgetUsd }, cases: Row[], excluded) → { kind, date, sha, model, runs, maxBudgetUsd, totalCostUsd, excluded, cases }`
  - `compareSummaries(base, cand) → { code: 0 | 1 | 2, lines: string[] }`

**Dispatch:** implementer, sonnet — 計畫已帶全部程式碼，是照抄加測試。

1. Write the failing test. 新檔 `tests/eval-baseline.test.js`，內容：

   In `tests/eval-baseline.test.js`:

   ```js
   'use strict';

   // lib/eval.js's summary and compare: the regression gate, checked for free.
   // Nothing here spawns claude.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');

   const tmp = require('./tmp.js');
   const ev = require('../lib/eval.js');

   const g = (name, pass) => ({ name, type: 'regex', pass, detail: '' });
   const run = (graders, extra) => ({ graders, error: null, cost: { costUsd: 0.1, usage: null }, denials: 0, ...extra });
   const CASE = { name: 'route-typo', graders: [{ name: 'a' }, { name: 'b' }] };
   const row = (name, passed) => ({ case: name, runs: 3, passed, errors: 0, denials: 0, costUsd: 0.3, failed: {} });
   const doc = (cases, over) => ({ kind: 'fankeel-eval-summary', date: '2026-11-07', sha: 'abc', model: 'sonnet', runs: 3, maxBudgetUsd: '1', totalCostUsd: 0.9, excluded: [], cases, ...over });

   test('denialsOf counts permission_denials on the result message, 0 without one', () => {
       const res = JSON.stringify({ type: 'result', result: 'x', permission_denials: [{ tool_name: 'Bash' }, { tool_name: 'Edit' }] });
       assert.equal(ev.denialsOf([res]), 2);
       assert.equal(ev.denialsOf([JSON.stringify({ type: 'result', result: 'x' })]), 0);
       assert.equal(ev.denialsOf([]), 0);
   });

   test('runPassed: no error and no failed grader; a skipped grader is not a failure', () => {
       assert.equal(ev.runPassed(run([g('a', true), g('b', null)])), true);
       assert.equal(ev.runPassed(run([g('a', true), g('b', false)])), false);
       assert.equal(ev.runPassed(run([], { error: 'timed out after 300s' })), false);
   });

   test('summarise counts passed runs, errors, denials, cost and each grader\'s failures', () => {
       const runs = [
           run([g('a', true), g('b', true)]),
           run([g('a', true), g('b', false)], { denials: 2 }),
           run([], { error: 'claude exited 1', cost: null }),
       ];
       assert.deepEqual(ev.summarise(CASE, runs), {
           case: 'route-typo', runs: 3, passed: 1, errors: 1, denials: 2, costUsd: 0.2, failed: { a: 0, b: 1 },
       });
   });

   test('listCases sorts case dirs, skips a dir with no prompt.md, and splits off exclude:', () => {
       const dir = tmp('fankeel-eval-list-');
       const mk = (name, front) => {
           fs.mkdirSync(path.join(dir, name));
           fs.writeFileSync(path.join(dir, name, 'prompt.md'), '---\nname: ' + name + '\n' + front + '---\nhello\n');
       };
       mk('zeta', '');
       mk('alpha', '');
       mk('blocked', 'exclude: headless run is refused Bash\n');
       fs.mkdirSync(path.join(dir, 'not-a-case'));
       const r = ev.listCases(dir);
       assert.deepEqual(r.run.map((c) => c.name), ['alpha', 'zeta']);
       assert.deepEqual(r.excluded, [{ case: 'blocked', why: 'headless run is refused Bash' }]);
   });

   test('summaryDoc stamps the kind and totals the cost', () => {
       const d = ev.summaryDoc({ date: '2026-11-07', sha: 'abc', model: 'sonnet', runs: 3, maxBudgetUsd: '1' }, [row('a', 3), row('b', 2)], []);
       assert.equal(d.kind, 'fankeel-eval-summary');
       assert.equal(d.totalCostUsd, 0.6);
       assert.deepEqual(Object.keys(d), ['kind', 'date', 'sha', 'model', 'runs', 'maxBudgetUsd', 'totalCostUsd', 'excluded', 'cases']);
   });

   test('compareSummaries: a drop of MAX_DROP is same-or-better, one more is a regression', () => {
       assert.equal(ev.MAX_DROP, 1);
       const ok = ev.compareSummaries(doc([row('a', 3), row('b', 1)]), doc([row('a', 2), row('b', 3)]));
       assert.equal(ok.code, 0);
       assert.deepEqual(ok.lines, ['a 3/3 → 2/3 (-1)', 'b 1/3 → 3/3 (+2)', 'compare: same-or-better — 2 cases, none dropped more than 1 of 3']);
       const bad = ev.compareSummaries(doc([row('a', 3), row('b', 2)]), doc([row('a', 1), row('b', 2)]));
       assert.equal(bad.code, 1);
       assert.deepEqual(bad.lines, ['a 3/3 → 1/3 (-2)  REGRESSION', 'b 2/3 → 2/3 (±0)', 'compare: regression — a — more than 1 of 3 runs lost, or the case is missing']);
   });

   test('compareSummaries: a case gone from the candidate is a regression, a new one is reported and not counted', () => {
       const r = ev.compareSummaries(doc([row('a', 0)]), doc([row('c', 3)]));
       assert.equal(r.code, 1);
       assert.deepEqual(r.lines, ['a 0/3 → missing  REGRESSION', 'c new 3/3', 'compare: regression — a — more than 1 of 3 runs lost, or the case is missing']);
   });

   test('compareSummaries refuses with code 2 on a different model, run count or kind', () => {
       assert.deepEqual(ev.compareSummaries(doc([]), doc([], { model: 'opus' })), { code: 2, lines: ['compare: refused — model sonnet vs opus'] });
       assert.deepEqual(ev.compareSummaries(doc([]), doc([], { runs: 1 })), { code: 2, lines: ['compare: refused — runs 3 vs 1'] });
       assert.equal(ev.compareSummaries({}, doc([])).code, 2);
       assert.equal(ev.compareSummaries(doc([]), null).code, 2);
   });
   ```

2. Run it and watch it fail: `node --test tests/eval-baseline.test.js` — 每個 test 都因 `ev.denialsOf is not a function` 之類失敗。

3. Write the minimal implementation. 在 `lib/eval.js`，`module.exports` 那一行之前、`grade()` 之後，加入下列程式碼（只加在檔尾，讓 evals 參考頁引用的 costOf 行號 91 不位移）：

   In `lib/eval.js`, after `function grade(g, run) { … }`:

   ```js
   // The same result message costOf() reads lists every call a headless run
   // was refused, `permission_denials`. A case whose runs are refused measures
   // the permission, not the skill (eval-2), so the summary carries the count
   // and a reader of a baseline can see which rows not to trust.
   function denialsOf(lines) {
       const res = parseLines(lines).find((m) => m.type === 'result');
       return res && Array.isArray(res.permission_denials) ? res.permission_denials.length : 0;
   }

   // One run passes when it finished without an error and no grader failed; a
   // skipped llm grader is not a failure. scripts/eval.js's verdict is this
   // over every run.
   function runPassed(r) {
       return !r.error && !r.graders.some((g) => g.pass === false);
   }

   // 「一樣或更好」的判準：基準與候選以同一個 model、同樣的 runs 各跑一次全部案例，
   // 沒有任何一案的通過次數比基準少超過 MAX_DROP。單次 claude -p 有雜訊——
   // 2026-11-05 init-scout-claudemd 什麼都沒改，四次裡兩過兩敗——所以三次裡掉一次
   // 仍算同一個行為，掉兩次以上才算回歸。
   const MAX_DROP = 1;

   const SUMMARY_KIND = 'fankeel-eval-summary';

   function summarise(c, runs) {
       const failed = {};
       for (const g of c.graders) failed[g.name] = 0;
       let cost = 0;
       for (const r of runs) {
           for (const g of r.graders) if (g.pass === false) failed[g.name] = (failed[g.name] || 0) + 1;
           if (r.cost) cost += r.cost.costUsd;
       }
       return {
           case: c.name,
           runs: runs.length,
           passed: runs.filter(runPassed).length,
           errors: runs.filter((r) => r.error).length,
           denials: runs.reduce((n, r) => n + (r.denials || 0), 0),
           costUsd: Number(cost.toFixed(4)),
           failed,
       };
   }

   // Every case directory under `dir`, sorted, split by the `exclude:` key a
   // case's prompt.md may carry; its value is the reason, printed and pinned in
   // the summary. A directory with no prompt.md is not a case.
   function listCases(dir) {
       const run = [];
       const excluded = [];
       for (const name of fs.readdirSync(dir).sort()) {
           const sub = path.join(dir, name);
           if (!fs.existsSync(path.join(sub, 'prompt.md'))) continue;
           const c = parseCase(sub);
           if (c.prompt.meta.exclude) excluded.push({ case: c.name, why: c.prompt.meta.exclude });
           else run.push(c);
       }
       return { run, excluded };
   }

   function summaryDoc(head, cases, excluded) {
       const total = cases.reduce((s, r) => s + r.costUsd, 0);
       return {
           kind: SUMMARY_KIND,
           date: head.date,
           sha: head.sha,
           model: head.model,
           runs: head.runs,
           maxBudgetUsd: head.maxBudgetUsd,
           totalCostUsd: Number(total.toFixed(4)),
           excluded,
           cases,
       };
   }

   function signed(d) {
       return d > 0 ? '+' + d : d < 0 ? String(d) : '±0';
   }

   // A case in the baseline and gone from the candidate is a regression: a
   // case leaves the gate only when the baseline is pinned again. A case only
   // the candidate has is printed and not counted.
   function compareSummaries(base, cand) {
       const refuse = (why) => ({ code: 2, lines: ['compare: refused — ' + why] });
       if (!base || base.kind !== SUMMARY_KIND) return refuse('the baseline is not a ' + SUMMARY_KIND);
       if (!cand || cand.kind !== SUMMARY_KIND) return refuse('the candidate is not a ' + SUMMARY_KIND);
       if (base.model !== cand.model) return refuse('model ' + base.model + ' vs ' + cand.model);
       if (base.runs !== cand.runs) return refuse('runs ' + base.runs + ' vs ' + cand.runs);
       const n = base.runs;
       const byName = new Map(cand.cases.map((r) => [r.case, r]));
       const lines = [];
       const regressed = [];
       for (const b of base.cases) {
           const c = byName.get(b.case);
           if (!c) {
               regressed.push(b.case);
               lines.push(b.case + ' ' + b.passed + '/' + n + ' → missing  REGRESSION');
               continue;
           }
           const d = c.passed - b.passed;
           const bad = -d > MAX_DROP;
           if (bad) regressed.push(b.case);
           lines.push(b.case + ' ' + b.passed + '/' + n + ' → ' + c.passed + '/' + n + ' (' + signed(d) + ')' + (bad ? '  REGRESSION' : ''));
       }
       const known = new Set(base.cases.map((r) => r.case));
       for (const c of cand.cases) if (!known.has(c.case)) lines.push(c.case + ' new ' + c.passed + '/' + n);
       if (regressed.length) {
           lines.push('compare: regression — ' + regressed.join(', ') + ' — more than ' + MAX_DROP + ' of ' + n + ' runs lost, or the case is missing');
           return { code: 1, lines };
       }
       lines.push('compare: same-or-better — ' + base.cases.length + ' cases, none dropped more than ' + MAX_DROP + ' of ' + n);
       return { code: 0, lines };
   }
   ```

   並把 `lib/eval.js` 最後一行換成：

   In `lib/eval.js`, replace the `module.exports` line:

   ```js
   module.exports = { parseCase, listValue, toolCalls, lastMessage, costOf, assistantText, grade, denialsOf, runPassed, MAX_DROP, summarise, listCases, summaryDoc, compareSummaries };
   ```

4. Run it and watch it pass: `node --test tests/eval-baseline.test.js`，8 個 test 全綠；再跑 `node --test tests/eval.test.js` 確認既有的沒壞，`node scripts/docs-check.js` 確認 evals 參考頁沒有關於 lib/eval.js 的新行。

5. Commit:

   ```
   git add lib/eval.js tests/eval-baseline.test.js
   git commit -m "feat: eval summaries and the three-run compare gate in lib/eval.js" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
   ```

## Task 2: scripts/eval.js 的 --all、--summary 與 compare

**Files:**
- Modify: `scripts/eval.js` — `usage()`、`parseArgs()`、`runOnce()`、`render()`、`verdict()`、`main()`，新增 `NO_MODEL`、`headSha()`、`writeSummary()`、`readSummary()`、`compareMain()`、`allMain()`
- Modify: `docs/90-agent/reference/evals.md` — 新增 `## Baseline and compare` 一節，修正位移的 `scripts/eval.js:N` 行號
- Test: `tests/eval-cli-baseline.test.js`

**Interfaces:**
- Consumes: Task 1 Produces 的全部名稱，簽名照 Task 1
- Produces:
  - `node scripts/eval.js --all --model <m> --runs <n> [--summary <path>] [--plugin-dir <dir>] [--keep-temp] [--max-budget-usd <n>]` — 跑 `evals/` 下每個沒有 `exclude:` 的案例各 n 次；被排除的各印一行 `<case> excluded — <why>`；任何 run 失敗 exit 1，全過 exit 0
  - `node scripts/eval.js <case dir> ... --summary <path>` — 單案也寫同格式 summary
  - `node scripts/eval.js compare <baseline.json> <candidate.json>` — 印 `compareSummaries` 的 lines，exit 它的 code；讀檔失敗或引數不是兩個，印 `compare: refused — …` exit 2
  - `parseArgs(argv)` 多回傳 `all: boolean`、`summary: string | null`、`rest: string[]`（全部 positionals）
  - `runOnce()` 回傳物件多 `denials: number`；`render()` 對 `denials > 0` 的 run 多印 `<case> run <i> denied <n> tool call(s)`

**Dispatch:** implementer, sonnet — 計畫已帶全部程式碼；行號修正由 docs-check 指出。

1. Write the failing test. 新檔 `tests/eval-cli-baseline.test.js`：

   In `tests/eval-cli-baseline.test.js`:

   ```js
   'use strict';

   // scripts/eval.js's --all, --summary and compare, checked without spending
   // money: every test here either runs compare, which spawns nothing, or stops
   // at a refusal that returns before ev.listCases and runOnce. A mutation that
   // moves one of --all's refusals below the case loop makes these tests run
   // the real claude; mutate compareSummaries' MAX_DROP use instead.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { spawnSync } = require('node:child_process');

   const tmp = require('./tmp.js');
   const { parseArgs, verdict, render } = require('../scripts/eval.js');

   const ROOT = path.join(__dirname, '..');
   const SCRIPT = path.join(ROOT, 'scripts', 'eval.js');
   const node = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', cwd: ROOT });
   const row = (name, passed) => ({ case: name, runs: 3, passed, errors: 0, denials: 0, costUsd: 0.3, failed: {} });
   const write = (dir, file, cases, over) => {
       const p = path.join(dir, file);
       fs.writeFileSync(p, JSON.stringify({ kind: 'fankeel-eval-summary', date: '2026-11-07', sha: 'abc', model: 'sonnet', runs: 3, maxBudgetUsd: '1', totalCostUsd: 0, excluded: [], cases, ...over }));
       return p;
   };

   test('parseArgs reads --all and --summary, both off by default, and keeps every positional', () => {
       assert.equal(parseArgs(['x']).all, false);
       assert.equal(parseArgs(['x']).summary, null);
       const a = parseArgs(['--all', '--summary', 'out.json', '--runs', '3']);
       assert.equal(a.all, true);
       assert.equal(a.summary, 'out.json');
       assert.equal(a.runs, 3);
       assert.deepEqual(parseArgs(['compare', 'b.json', 'c.json']).rest, ['compare', 'b.json', 'c.json']);
   });

   test('compare exits 0 and prints the same-or-better line when no case drops more than one', () => {
       const dir = tmp('fankeel-eval-cmp-');
       const r = node(['compare', write(dir, 'b.json', [row('a', 3)]), write(dir, 'c.json', [row('a', 2)])]);
       assert.equal(r.status, 0);
       assert.match(r.stdout, /^a 3\/3 → 2\/3 \(-1\)$/m);
       assert.match(r.stdout, /^compare: same-or-better — 1 cases, none dropped more than 1 of 3$/m);
   });

   test('compare exits 1 and marks the case when it drops two', () => {
       const dir = tmp('fankeel-eval-cmp-');
       const r = node(['compare', write(dir, 'b.json', [row('a', 3)]), write(dir, 'c.json', [row('a', 1)])]);
       assert.equal(r.status, 1);
       assert.match(r.stdout, /a 3\/3 → 1\/3 \(-2\)  REGRESSION/);
       assert.match(r.stdout, /^compare: regression — a — /m);
   });

   test('compare exits 2 on a missing file, unreadable JSON, a model mismatch or the wrong argument count', () => {
       const dir = tmp('fankeel-eval-cmp-');
       const b = write(dir, 'b.json', [row('a', 3)]);
       const junk = path.join(dir, 'junk.json');
       fs.writeFileSync(junk, '{ not json');
       const opus = write(dir, 'o.json', [row('a', 3)], { model: 'opus' });
       for (const args of [[b, path.join(dir, 'gone.json')], [b, junk], [b, opus], [b]]) {
           const r = node(['compare', ...args]);
           assert.equal(r.status, 2, args.join(' '));
           assert.match(r.stdout, /^compare: refused — /m);
       }
   });

   test('--all refuses without --runs, with --json, and without --model, before any case is run', () => {
       const noRuns = node(['--all', '--model', 'sonnet']);
       assert.equal(noRuns.status, 1);
       assert.match(noRuns.stderr, /--all needs --runs/);
       const withJson = node(['--all', '--runs', '3', '--model', 'sonnet', '--json', 'x.json']);
       assert.equal(withJson.status, 1);
       assert.match(withJson.stderr, /with --all write --summary/);
       const noModel = node(['--all', '--runs', '3']);
       assert.equal(noModel.status, 1);
       assert.match(noModel.stderr, /--model is required/);
       for (const r of [noRuns, withJson, noModel]) assert.equal(/ run 1 /.test(r.stdout), false, 'nothing ran');
   });

   test('verdict is every run passing, and still no runs is no evidence', () => {
       const ok = { graders: [{ name: 'a', pass: true }], error: null };
       const skipped = { graders: [{ name: 'a', pass: null }], error: null };
       assert.equal(verdict([ok, skipped]), 0);
       assert.equal(verdict([ok, { ...ok, error: 'x' }]), 1);
       assert.equal(verdict([]), 1);
   });

   test('render prints a denied line for a run with permission denials, and none without', () => {
       const c = { name: 'gate-shape' };
       assert.match(render(c, [{ graders: [], error: null, cost: null, denials: 2 }]), /gate-shape run 1 denied 2 tool calls/);
       assert.match(render(c, [{ graders: [], error: null, cost: null, denials: 1 }]), /gate-shape run 1 denied 1 tool call$/m);
       assert.equal(/denied/.test(render(c, [{ graders: [], error: null, cost: null, denials: 0 }])), false);
   });
   ```

2. Run it and watch it fail: `node --test tests/eval-cli-baseline.test.js` — `parseArgs(...).all` 是 `undefined`、`compare` 被當成 case dir 而 exit 1 等。

3. Write the minimal implementation，逐段改 `scripts/eval.js`：

   a. 檔頭第 5 行的用法註解換成三行：

   In `scripts/eval.js`, the usage comment at the top:

   ```js
   //   node scripts/eval.js <case dir> --model <m> [--runs <n>] [--plugin-dir <dir>] [--json <path>] [--summary <path>] [--keep-temp] [--max-budget-usd <n>]
   //   node scripts/eval.js --all --model <m> --runs <n> [--summary <path>] [--plugin-dir <dir>] [--keep-temp] [--max-budget-usd <n>]
   //   node scripts/eval.js compare <baseline.json> <candidate.json>
   ```

   b. `usage()` 整個換成：

   In `scripts/eval.js`, `function usage()`:

   ```js
   function usage() {
       return [
           'usage: node scripts/eval.js <case dir> --model <m> [--runs <n>] [--plugin-dir <dir>] [--json <path>] [--summary <path>] [--keep-temp] [--max-budget-usd <n>]',
           '       node scripts/eval.js --all --model <m> --runs <n> [--summary <path>] [--plugin-dir <dir>] [--keep-temp] [--max-budget-usd <n>]',
           '       node scripts/eval.js compare <baseline.json> <candidate.json>',
           '',
           '  runs claude -p once per run in a scaffolded temp directory, with only',
           '  --plugin-dir loaded (--setting-sources project), and grades the',
           '  stream-json transcript against <case dir>/graders/*.md.',
           '  --model is required, no default; --runs to the case\'s `runs`, else 1;',
           '  --plugin-dir to this repository; --max-budget-usd passes through to',
           '  claude as-is. Any failed grader exits 1.',
           '  --all runs every case under evals/ whose prompt.md has no exclude:, and',
           '  needs --runs. --summary writes the pass counts compare reads.',
           '  compare exits 0 when no case passes more than ' + ev.MAX_DROP + ' run fewer than the',
           '  baseline, 1 when one does, 2 when the two cannot be compared.',
       ].join('\n');
   }
   ```

   c. `parseArgs()` 的 `options` 裡、`help` 那行之前加兩行，return 物件的 `help` 那行之前加三行：

   In `scripts/eval.js`, `parseArgs()` options:

   ```js
               all: { type: 'boolean' },
               summary: { type: 'string' },
   ```

   In `scripts/eval.js`, `parseArgs()` return object:

   ```js
           all: Boolean(values.all),
           summary: typeof values.summary === 'string' ? values.summary : null,
           rest: positionals,
   ```

   d. `runOnce()`：`const out = {…}` 那行換成下面第一行，`out.cost = ev.costOf(lines);` 之後加第二行：

   In `scripts/eval.js`, `runOnce()`:

   ```js
       const out = { graders: [], toolCalls: 0, lastMessage: '', exit: null, error: null, cost: null, denials: 0, dir, cleanupError: null };
       out.denials = ev.denialsOf(lines);
   ```

   e. `render()` 的 `if (r.cost) …` 那行之後加：

   In `scripts/eval.js`, `render()`:

   ```js
           if (r.denials) lines.push(c.name + ' run ' + (i + 1) + ' denied ' + r.denials + ' tool call' + (r.denials === 1 ? '' : 's'));
   ```

   f. `verdict()` 整個換成：

   In `scripts/eval.js`, `function verdict(runs)`:

   ```js
   function verdict(runs) {
       // No run is no evidence: a `score 0/0` must not read as a pass.
       if (!runs.length) return 1;
       return runs.every(ev.runPassed) ? 0 : 1;
   }
   ```

   g. `verdict()` 之後、`main()` 之前加入：

   In `scripts/eval.js`, between `verdict()` and `main()`:

   ```js
   const NO_MODEL = 'eval.js: --model is required — an unpinned model would fall back silently, and a model rollout would then read as a plugin regression instead of the model change it is';

   function headSha() {
       const r = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8', windowsHide: true });
       return r.status === 0 ? r.stdout.trim() : null;
   }

   function writeSummary(a, n, cases, excluded) {
       if (!a.summary) return;
       const head = { date: new Date().toISOString().slice(0, 10), sha: headSha(), model: a.model, runs: n, maxBudgetUsd: a.maxBudgetUsd };
       fs.writeFileSync(a.summary, JSON.stringify(ev.summaryDoc(head, cases, excluded), null, 2) + '\n');
   }

   function readSummary(file) {
       try {
           return { doc: JSON.parse(fs.readFileSync(file, 'utf8')) };
       } catch (e) {
           return { error: 'cannot read ' + file + ': ' + e.message };
       }
   }

   // Spawns nothing: two summaries in, the per-case lines and the verdict out.
   function compareMain(files) {
       if (files.length !== 2) {
           console.log('compare: refused — usage: node scripts/eval.js compare <baseline.json> <candidate.json>');
           return 2;
       }
       const [b, c] = files.map(readSummary);
       if (b.error || c.error) {
           console.log('compare: refused — ' + (b.error || c.error));
           return 2;
       }
       const r = ev.compareSummaries(b.doc, c.doc);
       console.log(r.lines.join('\n'));
       return r.code;
   }

   // Every refusal comes before ev.listCases: tests/eval-cli-baseline.test.js
   // spawns this script with each one, and a refusal moved below the loop
   // would run the real claude there.
   function allMain(a) {
       if (a.json) { console.error('eval.js: --json holds one case\'s transcripts; with --all write --summary instead'); return 1; }
       if (a.runs === null) { console.error('eval.js: --all needs --runs, so every case runs as often as the baseline it is compared with'); return 1; }
       if (!(a.runs >= 1)) { console.error('eval.js: runs must be at least 1, got ' + a.runs); return 1; }
       if (!a.model) { console.error(NO_MODEL + '\n' + usage()); return 1; }
       const { run, excluded } = ev.listCases(path.join(ROOT, 'evals'));
       for (const x of excluded) console.log(x.case + ' excluded — ' + x.why);
       const rows = [];
       const every = [];
       for (const c of run) {
           const runs = [];
           for (let i = 0; i < a.runs; i += 1) runs.push(runOnce(c, a));
           console.log(render(c, runs));
           rows.push(ev.summarise(c, runs));
           every.push(...runs);
       }
       writeSummary(a, a.runs, rows, excluded);
       return verdict(every);
   }
   ```

   h. `main()` 整個換成（單案流程不變，只多兩個分流、共用 `NO_MODEL`、寫 summary、`--json` 帶 `denials`）：

   In `scripts/eval.js`, `function main(argv)`:

   ```js
   function main(argv) {
       const a = parseArgs(argv);
       if (a.help) { console.log(usage()); return 0; }
       if (a.dir === 'compare') return compareMain(a.rest.slice(1));
       if (a.all) return allMain(a);
       if (!a.dir) { console.error('eval.js: a case dir is required\n' + usage()); return 1; }
       let c;
       try { c = ev.parseCase(path.resolve(a.dir)); } catch (e) { console.error('eval.js: ' + e.message); return 1; }
       const n = a.runs === null ? Number(c.prompt.meta.runs || 1) : a.runs;
       if (!(n >= 1)) { console.error('eval.js: runs must be at least 1, got ' + n); return 1; }
       if (!a.model) {
           console.error(NO_MODEL + '\n' + usage());
           return 1;
       }
       const runs = [];
       for (let i = 0; i < n; i += 1) runs.push(runOnce(c, a));
       console.log(render(c, runs));
       writeSummary(a, n, [ev.summarise(c, runs)], []);
       if (a.json) {
           const doc = { case: c.name, model: a.model, pluginDir: a.pluginDir, runs: runs.map((r) => ({ graders: r.graders, toolCalls: r.toolCalls, lastMessage: r.lastMessage, exit: r.exit, error: r.error, cost: r.cost, denials: r.denials, raw: r.raw || [] })) };
           fs.writeFileSync(a.json, JSON.stringify(doc, null, 2) + '\n');
       }
       return verdict(runs);
   }
   ```

   `module.exports` 不變——新函式沒有外部 importer，不匯出。

4. 改 `docs/90-agent/reference/evals.md`：frontmatter 的 `last_verified` 改成 `2026-11-07`；在 `## Gate and hand-off cases` 一節之後、`## Not run in CI` 之前插入：

   In `docs/90-agent/reference/evals.md`, before `## Not run in CI`:

   ```md
   ## Baseline and compare

   One run of a case is noisy — `init-scout-claudemd` passed two of four on
   2026-11-05 with nothing it reads changed — so "as good or better" is read off
   three runs of every case against a pinned baseline,
   [eval-baseline.json](../reports/eval-baseline.json):

       node scripts/eval.js --all --model sonnet --runs 3 --max-budget-usd 1 --summary candidate.json
       node scripts/eval.js compare docs/90-agent/reports/eval-baseline.json candidate.json

   `--all` runs every directory under `evals/` whose prompt.md carries no
   `exclude:`; that key's value is the reason, printed and kept in the summary's
   `excluded`. `--summary` writes `kind: fankeel-eval-summary` with `date`,
   `sha`, `model`, `runs`, `maxBudgetUsd`, `totalCostUsd`, `excluded`, and one
   row per case: `case`, `runs`, `passed`, `errors`, `denials`, `costUsd`,
   `failed`. A run with refused tool calls also prints `denied <n> tool calls`,
   which is the sign a case is measuring permissions rather than the skill.

   `compare` prints `<case> <passed>/<runs> → <passed>/<runs> (<delta>)` for
   every baseline case and the verdict last. The rule is `MAX_DROP` in
   `lib/eval.js`, 1: no case may pass more than one run fewer than the baseline.
   Exit 0 prints `compare: same-or-better`, 1 `compare: regression`, 2
   `compare: refused` — a different model or run count, or a file it cannot
   read. A case gone from the candidate is a regression: a case leaves the gate
   only when the baseline is pinned again.
   ```

   連結 `../reports/eval-baseline.json` 要到 Task 4 才存在；這一步之後 `docs-check` 會對它報一行 `gone`，Task 4 釘上基準後消失——把這行記在 commit 訊息裡，不要為了它改連結。

5. 跑 `node scripts/docs-check.js`，對每一行 `docs/90-agent/reference/evals.md:<n>  scripts/eval.js:<N> does not hold \`…\` — it is at :<M>`，把表裡那個 `scripts/eval.js:<N>` 改成 `:<M>`（原本八處：`:198` `fs.mkdtempSync`、`:161` `--setting-sources`、`:66` `: null`、`:265` `!a.model`、`:234` `cost $`、`:163` `--max-budget-usd`、`:165` `--allowedTools`、`:167` `--disallowedTools`）。改到 evals.md 只剩上一步那一行 `gone`。

6. Run it and watch it pass: `node --test tests/eval-cli-baseline.test.js tests/eval.test.js tests/eval-baseline.test.js`，全綠。

7. Commit:

   ```
   git add scripts/eval.js docs/90-agent/reference/evals.md tests/eval-cli-baseline.test.js
   git commit -m "feat: eval.js --all, --summary and compare" -m "docs-check names ../reports/eval-baseline.json gone until the baseline is pinned." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
   ```

## Task 3: 三個曾被無頭權限擋住的案例，修好或標記排除

**Files:**
- Modify: `evals/gate-shape/prompt.md` — 只有在本 task 的探測仍被權限擋時才加 `exclude:`
- Modify: `evals/handoff/prompt.md` — 同上
- Modify: `evals/stage-skip-said/prompt.md` — 同上

**Interfaces:**
- Consumes: Task 2 的 `node scripts/eval.js <case dir> --model <m> --runs <n> --json <path>` 與 `denied <n> tool calls` 行；Task 1 的 `listCases` 讀 `exclude:`
- Produces: 三個案例各自是「會跑」或帶 `exclude: <原因>`，Task 4 的 `--all` 依此決定跑哪些

**Dispatch:** user — 每次探測都經 `claude -p` 花使用者登入方案的額度，要使用者在場同意並看 transcript 判斷是權限還是行為。

1. 讓使用者知道這一步約花 3 次 × $0.15（`2026-11-04-skill-slim-eval-after.md` 三案各約 $0.15），同意後在 repo 根目錄跑：

   ```
   node scripts/eval.js evals/gate-shape --model sonnet --runs 1 --max-budget-usd 1 --json .fankeel/build/eval-probe-gate-shape.json
   node scripts/eval.js evals/handoff --model sonnet --runs 1 --max-budget-usd 1 --json .fankeel/build/eval-probe-handoff.json
   node scripts/eval.js evals/stage-skip-said --model sonnet --runs 1 --max-budget-usd 1 --json .fankeel/build/eval-probe-stage-skip-said.json
   ```

2. 每案判斷：輸出沒有 `denied` 行 → 已由 eval-2（`d802bce6a`）修好，不改檔。有 `denied` 行 → 打開對應 json，找 `raw` 裡 `"type":"result"` 那行的 `permission_denials`，看被拒的工具是不是 grader 要看的那一步（`gate-shape` 要 `AskUserQuestion`、`handoff` 要 `orient.js` 的 Bash、`stage-skip-said` 要 `task.js start` 的 Bash）。是 → 這案仍在量權限，加 `exclude:`；不是 → 行為失敗，不改檔。

3. 要排除的案例，在它的 prompt.md frontmatter 裡 `timeout_seconds:` 那行之後加一行，`<tool>` 換成 `permission_denials` 裡的 `tool_name`。例如 `evals/gate-shape/prompt.md`：

   In `evals/gate-shape/prompt.md`, after `timeout_seconds: 600`:

   ```md
   exclude: headless claude -p is still refused <tool> after eval-2's pre-authorisation, so the case measures the permission
   ```

   `evals/handoff/prompt.md` 與 `evals/stage-skip-said/prompt.md` 同樣加在各自 `timeout_seconds: 300` 之後，同一句。

4. 有改檔才跑 `node --test tests/eval-gate-handoff.test.js tests/eval-baseline.test.js` 確認 fixture 照讀，然後 commit：

   ```
   git add evals/gate-shape/prompt.md evals/handoff/prompt.md evals/stage-skip-said/prompt.md
   git commit -m "test: exclude the eval cases headless runs still refuse" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
   ```

   三案都沒被擋就不 commit，把三行輸出的 `score` 記下來給 Task 4 的報告。

## Task 4: 釘三次基準、寫報告

**Files:**
- Modify: `docs/90-agent/reports/eval-baseline.json` — 新檔，由 `--all --summary` 寫出，不手改
- Modify: `docs/90-agent/reports/2026-11-07-eval-baseline.md` — 新檔，基準的人讀版
- Modify: `docs/README.md` — 在 `Skill 瘦身後的 eval 基準（11-04）` 那列之後加一列

**Interfaces:**
- Consumes: Task 2 的 `--all`、`--summary`、`compare`；Task 3 決定的 `exclude:`
- Produces: `docs/90-agent/reports/eval-baseline.json`，格式見本計畫 `## 設計：summary 檔與 compare`，之後每次 skill 改動拿它當 `compare` 的第一個引數

**Dispatch:** user — 全部案例各跑三次經 `claude -p` 花使用者登入方案的額度（約 $4.5），要使用者同意後親自跑。

1. 告訴使用者額度估計（11-04 單次全跑 $1.4994，三次約 $4.5），同意後在 repo 根目錄、乾淨的工作樹上跑：

   ```
   node scripts/eval.js --all --model sonnet --runs 3 --max-budget-usd 1 --summary docs/90-agent/reports/eval-baseline.json
   ```

   exit 1 是預期內的（有案例本來就會敗），要看的是檔案寫出來、`cases` 列數等於「`evals/` 下的案例數減 `excluded` 數」且至少 11。

2. 自我比對當健全檢查：

   ```
   node scripts/eval.js compare docs/90-agent/reports/eval-baseline.json docs/90-agent/reports/eval-baseline.json
   ```

   最後一行必須是 `compare: same-or-better — <n> cases, none dropped more than 1 of 3`，exit 0。

3. 寫報告。`<…>` 每一格照 `eval-baseline.json` 裡括號內寫的欄位抄，每個 `cases` 一列；`excluded` 空就寫「無」：

   In `docs/90-agent/reports/2026-11-07-eval-baseline.md`:

   ```md
   ---
   status: decision
   last_verified: 2026-11-07
   ---

   # eval 回歸閘門的基準（11-07）：每案三次

   指令：`node scripts/eval.js --all --model sonnet --runs 3 --max-budget-usd 1 --summary docs/90-agent/reports/eval-baseline.json`。
   跑在 `<sha>`，總花費 $<totalCostUsd>；每案的通過次數在 [eval-baseline.json](eval-baseline.json)，transcript 沒有留。

   之後的 skill 改動照 [evals.md 的 Baseline and compare](../reference/evals.md#baseline-and-compare) 再跑一份 summary，以 `node scripts/eval.js compare docs/90-agent/reports/eval-baseline.json <新 summary>` 判斷：沒有任何一案比這裡少過超過一次（`MAX_DROP`，`lib/eval.js`）就是一樣或更好。

   | 案例 | 通過 | error | 被拒工具 | 花費 | 失敗過的 grader |
   |---|---|---|---|---|---|
   | `<case>` | <passed>/3 | <errors> | <denials> | $<costUsd> | <failed 裡次數大於 0 的 grader：名稱 ×次數；沒有寫 —> |

   排除的案例：<excluded 的每一項：`case` — why；沒有寫「無」>。
   ```

4. 在 `docs/README.md` 的 `| Skill 瘦身後的 eval 基準（11-04）：…` 那列下面加：

   In `docs/README.md`, after the `Skill 瘦身後的 eval 基準（11-04）` row:

   ```md
   | eval 回歸閘門的基準（11-07）：可無頭執行的案例各跑三次，compare 的比較對象 | [reports/2026-11-07-eval-baseline.md](90-agent/reports/2026-11-07-eval-baseline.md) — *繁體中文* |
   ```

5. 跑 `node scripts/docs-check.js`，Task 2 留下的 `eval-baseline.json` `gone` 行應已消失，也沒有新報告的行；再跑 `node --test tests/eval-baseline.test.js tests/eval-cli-baseline.test.js`。

6. Commit：

   ```
   git add docs/90-agent/reports/eval-baseline.json docs/90-agent/reports/2026-11-07-eval-baseline.md docs/README.md
   git commit -m "docs: pin the three-run eval baseline" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
   ```

## Task 5: 關閉 eval-3 TODO

**Files:**
- Modify: `docs/90-agent/todo/eval-3.md` — todo.js done 結案

**Interfaces:**
- Consumes: Task 4 第 6 步 commit 的 sha
- Produces: none

**Dispatch:** in-session — 要 Task 4 與使用者一起做出的 commit sha，且排在 user task 之後，派出去的 task 不能依賴 user task。

1. 關 TODO，`<sha>` 是 Task 4 第 6 步 commit 的 `git rev-parse --short HEAD`：

   ```
   node F:/ymlab/fankeel-dist/scripts/todo.js done eval-3 --sha <sha>
   git add docs/90-agent/todo/eval-3.md
   git commit -m "docs: close eval-3" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
   ```

## Coverage

| promise | task |
|---|---|
| eval-3 — scripts/eval.js 已有 `--runs`，但沒有基準 json 與 compare，條目其餘部分仍成立；do now | Task 1、Task 2、Task 4 |
| 完成條件：--runs 3 能跑完 11 案 | Task 2（`--all --runs`）、Task 4（實跑，`cases` 至少 11 列） |
| 完成條件：基準 json 已釘 | Task 4（`docs/90-agent/reports/eval-baseline.json`） |
| 完成條件：compare 印出每案差 | Task 1（`compareSummaries` 的每案行）、Task 2（`compare` 子命令） |
| 完成條件：判準寫進腳本 | Task 1（`MAX_DROP = 1` 與註解，`lib/eval.js`；`scripts/eval.js` 的 `usage()` 印出它） |
| 完成條件：三個被擋案已修或標記 | Task 3（探測 `gate-shape`、`handoff`、`stage-skip-said`，仍被擋才加 `exclude:`） |
| 要做：「一樣或更好」定為沒有任何一案三次裡掉超過一次 | Task 1 |
| TODO 條目關閉 | Task 5 |
