---
status: design-intent
last_verified: 2026-11-12
---

# C plan 相依與分組規則 Implementation Plan

**Goal:** Interfaces 裡的字面值不再造假相依，且 `ledger.js --plan <index> lint` 依「共用介面、擁有不重疊、每組 3 任務 800 行」三條規則檢查 plan 索引。
**Architecture:** `lib/plantasks.js` 的 `parsePlan` 在 Interfaces 區塊只留識別字或路徑形狀的反引號內容（新 `isName`），並匯出 `EXEMPT`、`barePath`。新的純函式模組 `lib/planindex.js` 讀索引的「分組」表與「共用介面」表，再讀索引連到的各組 plan，產出四種錯誤行；`scripts/ledger.js` 的 `lint` 遇到索引就改走它，rationale 頁同時改寫分組的理由。plan skill、build skill 與 planner agent 寫明新規則。
**Tech Stack:** Node `>=22.13`，`node:test`，不加依賴。
**Spec:** [2026-11-12-todo-batch-design.md](2026-11-12-todo-batch-design.md)

## Global Constraints

每份組 plan 照抄這一節，數值取自 `node scripts/map.js`、`CONTRIBUTING.md`、`package.json` 與測試：

- 執行環境 Node `>=22.13`（`package.json` 的 `engines`）；不加任何依賴。
- `lib/*.js` 是純函式、直接測；`lib/` 不得 require `scripts/` 或 `hooks/`，只能反方向（`CONTRIBUTING.md:20`「Core logic」列）。
- 每支 hook 在每條路徑都 exit `0`，連自己的錯誤也是（`CONTRIBUTING.md:22`「Hooks」列）。
- 每個 export 出去的名字都要有東西 import 它，測試算數（`tests/source.test.js:144`）；新的測試檔要先 `git add` 才看得到（`CONTRIBUTING.md:24`）。
- 每一站的規則區塊注入後要小於 `BLOCK_CAP = 2640` 字元（`lib/render.js:795`）。
- 新頁面在同一個變更裡補 `docs/README.md` 的索引列（`CONTRIBUTING.md:25`）；報告進 `docs/90-agent/reports`，參考頁進 `docs/90-agent/reference`（`.fankeel/map.md` filing）。
- 縮排：`lib/`、`hooks/`、`scripts/` 四個空白；測試檔沿用所在檔的縮排（新檔四個空白）。`lib/chartroom/` 沿用它自己的兩個空白。
- 版本號只用 `scripts/version.js` 動（`CONTRIBUTING.md:29`）；發版在 land，不在任何組的任務裡。
- Commit：`type: what changed`，60 字元以內（`lib/stages.js:219` `COMMIT`）。
- 被派出的 implementer 只跑自己任務的測試檔；整套由 parent 跑 `node scripts/suite.js --fast`。
- `READ_CAP = 1500`、`FILE_CAP = 3`（`lib/plantasks.js:387-388`）：`scripts/task.js` 有 2022 行，`Modify:` 一律帶行號範圍；每個任務最多三個 `Modify:`。
- CJK 字元直接寫進工具輸入，不轉義；暫存檔寫 brief 的 `scratch:` 目錄（`lib/render.js:677`），不寫系統暫存。

## Risks

- 過濾字面值會改變每份既有 plan 的 interface 邊：一條只用引號字串或單字指令名寫的真相依會消失 — Task 1 — 先跑 `grep -rnE "(Consumes|Produces): .*\`(git|node|null|true|false|'')\`" tests/`，確認既有測試沒有靠這種 token 成立的相依；有的話把它列進 Step 1 的測試並回報。
- `tests/plan-skill-caps.test.js:29-37`、`tests/plan-planner.test.js:12`、`tests/build-split-plan.test.js:18-19` 斷言兩份 SKILL.md 的字面（`more than 8 tasks`、舊表頭 `| group | plan file | spec sections | files | interface it exposes | depends on |`、`except through the interface column`、`` dispatches one `fankeel:fankeel-planner` per group ``、`` `task.js intends` once, on the design ``、`` only through the index's `interface it exposes` cell ``），這些測試不屬任何組 — Task 3 — 改寫時逐字保留（Step 3 的新段落已含全部），Step 4 連這三個測試檔一起跑。
- 一份組 plan 裡的 fenced 範例索引表會被誤認成索引（本計畫 Task 2 Step 2 就有一張） — Task 2 — `tables()` 跳過 fence 內容，`isIndex` 另要求沒有 `## Task` 標題；Step 8 對本計畫跑一次 `ledger.js lint` 確認仍走一般 plan 的 lint。
- `tests/skill-size.test.js:19,23` 的位元組上限：fankeel-plan 現 20355／上限 20400，Task 3 後約 21560；fankeel-build 現 43800／上限 43800，Task 3 加約 30 bytes — Task 3 — 同一變更把兩個上限調到 21600 與 43900 並寫明原因。這個測試檔不在索引 C 列的 `owns`，要由主 session 加進 C 列。
- `parseIndex` 把共用介面表每一格的反引號 token 都當名字，`精確形狀` 裡順帶提到的路徑（`scripts/task.js`、`lib/stages.js`）也算列入 — Task 2 — 這只會少報、不會多報；Step 8 對真索引的輸出原樣回報。
- fixture 複製的是 2026-11-12 當下的索引，主 session 之後改索引不會改 fixture — Task 2 — 測試只斷言「照當時寫的格式讀得通、沒有擁有重疊」，不比對組數；a-core 的 2,268 行 fixture 不進 docs-audit（`scripts/docs-audit.js:714` 排除 fixtures）。

## Task 1: Interfaces 只比對名字，不比對字面值

**Files:**
- Modify: `lib/plantasks.js` — 新 `LITERALS`、`SHELL_WORDS`、`isName`；`parsePlan` 的 Interfaces 分支（137 行）過濾；`module.exports` 加 `isName`、`EXEMPT`、`barePath`
- Read: `tests/plantasks-shared-files.test.js` — task 文字的組法
- Test: `tests/plantasks-literal.test.js`

**Interfaces:**
- Consumes: none
- Produces: `isName(token) → boolean`；`EXEMPT`、`barePath`（既有，改為匯出）；`parsePlan(text)` 回傳的 `task.consumes`、`task.produces` 不再含 `''`、`""`、`null`、`undefined`、`true`、`false`、數字、引號字串與單字 shell 指令名

**Dispatch:** implementer, opus, high — architectural 類的 floor（lib/profile.js dispatchFor：opus、effort high）。

1. Write the failing test.

   In `tests/plantasks-literal.test.js`, new file:

   ```js
   'use strict';

   const test = require('node:test');
   const assert = require('node:assert/strict');

   const { parseTasks, conflict, isName, EXEMPT, barePath } = require('../lib/plantasks.js');

   const task = (n, file, interfaces) => [
       '## Task ' + n + ': t' + n, '',
       '**Files:**', '- Modify: `lib/' + file + '.js`', '',
       '**Interfaces:**', ...interfaces, '',
   ].join('\n');

   // The two blocks of the 2026-11-06 patrol plan (docs/90-agent/todo/speed-9.md):
   // they shared `''` and nothing else, and task 5 waited 23 minutes for it.
   const FOUR = task(4, 'four', [
       "- Consumes: `git` returns `null` when the command fails, and `''` for a successful empty answer",
       '- Produces: `gitOut(root, args)`',
   ]);
   const FIVE = task(5, 'five', [
       '- Consumes: nothing.',
       "- Produces: `branchOf(root)` — `''` when absent",
   ]);

   test('a literal two Interfaces blocks share is no edge', () => {
       const [a, b] = parseTasks(FOUR + '\n' + FIVE);
       assert.equal(conflict(a, b), null);
       assert.deepEqual(a.consumes, []);
       assert.deepEqual(b.produces, ['branchOf(root)']);
   });

   test('a name two blocks share is still an interface edge', () => {
       const p = task(1, 'one', ['- Consumes: nothing.', '- Produces: `gateErrors`']);
       const c = task(2, 'two', ['- Consumes: `gateErrors`, `null` on none', '- Produces: nothing.']);
       const [a, b] = parseTasks(p + '\n' + c);
       assert.equal(conflict(a, b), 'interface');
   });

   test('isName keeps identifiers, paths and signatures, drops values and shell words', () => {
       for (const s of ['gateErrors', 'lib/plantasks.js', 'record(root, row) → boolean', 'registry.handover']) {
           assert.equal(isName(s), true, s);
       }
       for (const s of ["''", '""', 'null', 'true', 'false', 'undefined', '0', '[]', 'git', 'node', 'rm', "'migrations'"]) {
           assert.equal(isName(s), false, s);
       }
   });

   test('the two helpers lib/planindex.js reads are exported', () => {
       assert.equal(barePath('lib/a.js:3-9'), 'lib/a.js');
       assert.equal(EXEMPT.has('sh'), true);
       assert.equal(EXEMPT.has('js'), false);
   });
   ```

2. Run it and watch it fail.

   ```sh
   node --test tests/plantasks-literal.test.js
   ```

   第一個測試 `conflict(a, b)` 得 `'interface'`，第三個 `isName` 不是函式。

3. Write the minimal implementation.

   In `lib/plantasks.js`, directly above `// The whole plan, not only its declarations.` (57 行), add:

   ```js
   // Interface tokens that are values, not names. A `Consumes:` sentence saying
   // "`git` returns `null` ... `''` for an empty answer" and a `Produces:` saying
   // "`''` when absent" share no name, but `ticked` hands both a `''`, and
   // `conflict()` read that as an edge: on the 2026-11-06 patrol plan a task
   // waited 23 minutes for it (docs/90-agent/todo/speed-9.md). Only the
   // Interfaces block is filtered; a `Files:` entry is a path by construction.
   const LITERALS = new Set(['null', 'undefined', 'true', 'false', 'nan']);
   const SHELL_WORDS = new Set(['git', 'node', 'npm', 'npx', 'sh', 'bash', 'rm', 'ls', 'cat', 'cd', 'cp', 'mv',
       'grep', 'sed', 'awk', 'echo', 'find', 'mkdir', 'touch', 'curl', 'gh', 'claude']);

   function isName(token) {
       const s = String(token || '').trim();
       // '', "", 0, [], {} — nothing a name could be spelled with.
       if (!/[A-Za-z_$]/.test(s)) return false;
       // 'migrations', "x": a string value, whatever it spells.
       if (/^(['"]).*\1$/.test(s)) return false;
       const word = s.toLowerCase();
       return !LITERALS.has(word) && !SHELL_WORDS.has(word);
   }
   ```

   In `lib/plantasks.js`, in `parsePlan`, replace line 137
   (`if (inFiles || inInterfaces) task[key].push(...ticked(e[2], inInterfaces));`) with:

   ```js
           if (inFiles) task[key].push(...ticked(e[2], false));
           if (inInterfaces) task[key].push(...ticked(e[2], true).filter(isName));
   ```

   In `lib/plantasks.js`, the last line, add `isName`, `EXEMPT` and `barePath` after `workflowScript` — Task 2's new module reads the last two:

   ```js
   module.exports = { parsePlan, parseTasks, conflict, groups, ready, proseConflicts, surfaces, missingInterfaces, fences, lint, filedPaths, requireConflicts, readSize, workflowScript, isName, EXEMPT, barePath, REVIEWER_MODEL, READ_CAP, FILE_CAP };
   ```

4. Run it and watch it pass.

   ```sh
   node --test tests/plantasks-literal.test.js
   ```

5. Commit.

   ```sh
   git add tests/plantasks-literal.test.js lib/plantasks.js
   git commit -m "fix: interface literals no longer make plan edges"
   ```

## Task 2: `lib/planindex.js` 與 `ledger.js --plan <index> lint`

**Files:**
- Modify: `lib/planindex.js` — 新檔：`isIndex`、`parseIndex`、`lintIndex`、`codeLines`、`TASK_CAP`、`LINE_CAP`
- Modify: `scripts/ledger.js` — 35 行旁 require `lib/planindex.js`；`lint` 分支（802-822）遇到索引改走 `lintIndex`
- Modify: `docs/90-agent/reference/rationale-plan.md:1-31` — frontmatter；22-31 行改寫：共用介面表與大小上限取代「interface column 是唯一管道」與「8 tasks」
- Read: `docs/99-archive/2026-11-11-plan-handover-index.md` — 舊格式索引，原樣複製成 fixture
- Read: `docs/99-archive/2026-11-11-plan-handover-a-core.md` — 12 任務的 A 組，原樣複製成 fixture
- Read: `docs/90-agent/plans/2026-11-12-todo-batch-index.md` — 新格式索引，原樣複製成 fixture
- Read: `tests/tmp.js` — `tmp(prefix) → dir`
- Read: `tests/rationale.test.js` — 54-56 行：rationale 頁的 `source_of_truth` 要含 skill 的每一項
- Read: `tests/ledger-lint.test.js` — 跑 `scripts/ledger.js` 的方式；`fail()` 寫 stdout、exit 1（`scripts/ledger.js:42-45`）
- Test: `tests/planindex.test.js`
- Test: `tests/fixtures/planindex/handover-resplit-index.md`
- Test: `tests/fixtures/planindex/2026-11-11-plan-handover-index.md`
- Test: `tests/fixtures/planindex/2026-11-11-plan-handover-a-core.md`
- Test: `tests/fixtures/planindex/2026-11-12-todo-batch-index.md`

**Interfaces:**
- Consumes: `parsePlan(text)`（Task 1 過濾後的 `consumes`、`produces`）、`EXEMPT`、`barePath`（Task 1 匯出）
- Produces: `isIndex(text) → boolean`；`parseIndex(text) → { groups: [{ group: string, plan: string, owns: string[], est: number }], shared: Set<string> }`；`lintIndex(text, read: (rel) → string | null) → string[]`，四種行 `group <g>: <n> tasks > 3`、`group <g>: est. <n> lines > 800`、`<path>: owned by <g1> and <g2>`、`group <g>: <name> from group <g2> is not in 共用介面`；`codeLines(text) → number`；`TASK_CAP = 3`、`LINE_CAP = 800`

**Dispatch:** implementer, opus, high — architectural 類的 floor（lib/profile.js dispatchFor：opus、effort high）。

1. 複製三份 fixture，原樣不改：

   ```sh
   mkdir -p tests/fixtures/planindex
   cp docs/99-archive/2026-11-11-plan-handover-index.md docs/99-archive/2026-11-11-plan-handover-a-core.md docs/90-agent/plans/2026-11-12-todo-batch-index.md tests/fixtures/planindex/
   ```

2. Write the re-split fixture — 舊索引 A 組照 spec 的編號段落（§1 日誌、§2 誤判、§3 交棒）切成五組，舊 A 列的 17 個路徑每個恰有一組擁有。

   In `tests/fixtures/planindex/handover-resplit-index.md`, new file:

   ```md
   ---
   status: design-intent
   ---

   # 攔截日誌、誤判清理、plan 關卡交棒 — 依 2026-11-12 規則重拆的索引

   **Spec:** [2026-11-11-plan-handover-design.md](2026-11-11-plan-handover-design.md)

   ## 共用介面

   | 名字 | 產出組 | 使用組 | 精確形狀 |
   |---|---|---|---|
   | `lib/intercepts.js` | A1 | A2、B | `record(root, row) → boolean`；`summary(root, opts) → {total, byRule, recent}` |
   | registry 欄 `handoverAt` | A4 | A2、A5 | `handover(root, sid, answers, rules)`；`handedOver(data) → boolean` |

   ## 分組

   | group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
   |---|---|---|---|---|---|---|
   | A1 日誌 | [a1.md](a1.md) | §1 日誌、掛點、彙總 | `lib/intercepts.js`、`lib/hook.js`、`hooks/stop.js`、`scripts/sessions.js`、`tests/intercepts.test.js`、`tests/sessions-intercepts.test.js` | 600 | `lib/intercepts.js` | none |
   | A2 誤判 | [a2.md](a2.md) | §2 | `lib/guard.js`、`hooks/guard.js`、`lib/plain.js`、`lib/askreply.js`、`tests/guard-false-positives.test.js`、`tests/stop-ask-reply.test.js`、`tests/guard-scratch-writes.test.js`、`tests/guard-split.test.js` | 700 | none | A1、A4 |
   | A3 交棒選項 | [a3.md](a3.md) | §3 關卡選項 | `lib/stages.js`、`lib/render.js`、`lib/handoff.js`、`tests/stages-preanswer.test.js` | 500 | none | none |
   | A4 交棒寫入與換站 | [a4.md](a4.md) | §3 resume、換站順序 | `lib/registry.js`、`hooks/resume.js`、`scripts/task.js`、`tests/gate-preanswer.test.js`、`tests/task-stage-order.test.js` | 700 | `handoverAt` | A3 |
   | A5 收工清單與站內題 | [a5.md](a5.md) | §3 收工清單、站內題 | `lib/queued.js`、`hooks/gate.js`、`skills/fankeel-build/SKILL.md`、`tests/gate-plain.test.js`、`tests/land-queue.test.js`、`tests/gate-handover.test.js` | 600 | none | A4 |
   | B station 攔截摘要 | [b.md](b.md) | §1 第五個 bullet | `lib/station.js`、`assets/station/session-page.js`、`assets/station/session-page.css`、`assets/station/live-page.js`、`assets/station/live-page.css` | 500 | none | A1 |
   | C 決定頁與規則頁 | [c.md](c.md) | §3 最後兩個 bullet | `docs/03-decisions/2026-11-11-plan-handover.md`、`docs/90-agent/reference/enforcement.md` | 200 | none | A1、A2、A3、A4、A5 |

   build order: A1、A3、B 同時開工；A4 等 A3；A2 與 A5 等 A4；C 最後。
   ```

3. Write the failing test.

   In `tests/planindex.test.js`, new file:

   ```js
   'use strict';

   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync } = require('node:child_process');

   const { isIndex, parseIndex, lintIndex, codeLines, TASK_CAP, LINE_CAP } = require('../lib/planindex.js');
   const tmp = require('./tmp.js');

   const SCRIPT = path.join(__dirname, '..', 'scripts', 'ledger.js');
   const FIX = path.join(__dirname, 'fixtures', 'planindex');
   const fixture = (name) => fs.readFileSync(path.join(FIX, name), 'utf8');
   const readIn = (dir) => (rel) => {
       try { return fs.readFileSync(path.join(dir, rel), 'utf8'); } catch (e) { return null; }
   };

   const plan = (n) => Array.from({ length: n }, (_, i) => '## Task ' + (i + 1) + ': t\n\n**Files:**\n- Modify: `lib/t' + i + '.js`\n').join('\n');

   const index = (rows, sharedRows) => [
       '## 共用介面', '', '| 名字 | 產出組 | 使用組 | 精確形狀 |', '|---|---|---|---|', ...(sharedRows || []), '',
       '## 分組', '',
       '| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |',
       '|---|---|---|---|---|---|---|',
       ...rows.map((r) => '| ' + r.g + ' x | [' + r.g + '.md](' + r.g + '.md) | §1 | '
           + r.owns.map((p) => '`' + p + '`').join('、') + ' | ' + r.est + ' | none | none |'),
       '',
   ].join('\n');

   test('a group over TASK_CAP tasks is one line', () => {
       const text = index([{ g: 'A', owns: ['lib/a.js'], est: 100 }]);
       assert.deepEqual(lintIndex(text, (rel) => (rel === 'A.md' ? plan(TASK_CAP + 1) : null)), ['group A: 4 tasks > 3']);
   });

   test('est. lines is the row number or the plan code lines, whichever is larger', () => {
       const row = index([{ g: 'A', owns: ['lib/a.js'], est: LINE_CAP + 1 }]);
       assert.deepEqual(lintIndex(row, () => null), ['group A: est. 801 lines > 800']);
       const code = '## Task 1: t\n\n```js\n' + 'x;\n'.repeat(LINE_CAP + 5) + '```\n\n```sh\nnode x\n```\n';
       assert.equal(codeLines(code), LINE_CAP + 5);
       const small = index([{ g: 'A', owns: ['lib/a.js'], est: 100 }]);
       assert.deepEqual(lintIndex(small, () => code), ['group A: est. 805 lines > 800']);
   });

   test('two groups owning one path, or nested directories, are one line each', () => {
       const text = index([
           { g: 'A', owns: ['lib/a.js', 'lib/chartroom/'], est: 1 },
           { g: 'B', owns: ['lib/a.js', 'lib/chartroom/core/'], est: 1 },
           { g: 'C', owns: ['lib/chartroom/core/x.js'], est: 1 },
       ]);
       assert.deepEqual(lintIndex(text, () => null), ['lib/a.js: owned by A and B', 'lib/chartroom/: owned by A and B']);
   });

   test('a name one group takes from another must be in 共用介面', () => {
       const producer = '## Task 1: p\n\n**Files:**\n- Modify: `lib/a.js`\n\n**Interfaces:**\n- Consumes: nothing.\n- Produces: `gateErrors(root)`, `listed(x)`\n';
       const consumer = '## Task 1: c\n\n**Files:**\n- Modify: `lib/b.js`\n- Read: `lib/a.js` — calls it\n\n**Interfaces:**\n- Consumes: `gateErrors(root)`, `listed(x)`\n- Produces: nothing.\n';
       const plans = { 'A.md': producer, 'B.md': consumer };
       const read = (rel) => plans[rel] || null;
       const rows = [{ g: 'A', owns: ['lib/a.js'], est: 1 }, { g: 'B', owns: ['lib/b.js'], est: 1 }];
       assert.deepEqual(lintIndex(index(rows), read), [
           'group B: lib/a.js from group A is not in 共用介面',
           'group B: gateErrors from group A is not in 共用介面',
           'group B: listed from group A is not in 共用介面',
       ]);
       const listed = index(rows, ['| `lib/a.js` | A | B | `gateErrors(root: string) → string[]`；`listed(x) → boolean` |']);
       assert.deepEqual(lintIndex(listed, read), []);
   });

   test('the 2026-11-11 index reads as written, and its A group is over both caps', () => {
       const text = fixture('2026-11-11-plan-handover-index.md');
       assert.equal(isIndex(text), true);
       const out = lintIndex(text, readIn(FIX));
       assert.ok(out.includes('group A: 12 tasks > 3'), out.join('\n'));
       const est = out.map((l) => /^group A: est\. (\d+) lines > 800$/.exec(l)).find(Boolean);
       assert.ok(est && Number(est[1]) > LINE_CAP, out.join('\n'));
       assert.deepEqual(out.filter((l) => / owned by /.test(l)), []);
   });

   test('re-split by its spec sections, the old A group is at least three groups and none is over', () => {
       const old = parseIndex(fixture('2026-11-11-plan-handover-index.md')).groups.find((g) => g.group === 'A');
       const text = fixture('handover-resplit-index.md');
       const parts = parseIndex(text).groups.filter((g) => /^A\d+$/.test(g.group));
       assert.ok(parts.length >= 3, parts.map((g) => g.group).join(' '));
       for (const p of old.owns) assert.ok(parts.some((g) => g.owns.includes(p)), p + ' is owned by no part of A');
       assert.deepEqual(lintIndex(text, readIn(FIX)), []);
   });

   test('the 2026-11-12 index, copied as written, has no owner overlap', () => {
       const text = fixture('2026-11-12-todo-batch-index.md');
       assert.equal(isIndex(text), true);
       assert.deepEqual(lintIndex(text, () => null), []);
   });

   test('a plan carrying an index table inside a fence is not an index', () => {
       const text = plan(1) + '\n```md\n| group | plan file | owns |\n|---|---|---|\n| A | [a.md](a.md) | `x/y.js` |\n```\n';
       assert.equal(isIndex(text), false);
   });

   test('ledger.js lint reads an index as an index', () => {
       const dir = tmp('fankeel-planindex-');
       const run = (rows) => {
           fs.writeFileSync(path.join(dir, 'i.md'), index(rows));
           try {
               return { code: 0, out: execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', path.join(dir, 'i.md'), 'lint'], { encoding: 'utf8', stdio: 'pipe' }) };
           } catch (e) {
               return { code: e.status, out: String(e.stdout) };
           }
       };
       const over = run([{ g: 'A', owns: ['lib/a.js'], est: 900 }]);
       assert.equal(over.code, 1);
       assert.match(over.out, /lint: 1 findings\n  group A: est\. 900 lines > 800/);
       const clean = run([{ g: 'A', owns: ['lib/a.js'], est: 300 }]);
       assert.equal(clean.code, 0, clean.out);
       assert.match(clean.out, /lint: clean/);
   });

   test('a name the consumer group makes itself is not looked up, and a constant written with its value keys as its name', () => {
       const task = (n, mod, consumes, produces) => '## Task ' + n + ': t\n\n**Files:**\n- Modify: `' + mod + '`\n\n**Interfaces:**\n- Consumes: ' + consumes + '\n- Produces: ' + produces + '\n';
       const a = task(1, 'lib/a.js', 'nothing.', "`FLOW_NAMES = ['route', 'hooks']`, `listed(x)`");
       const b = task(1, 'lib/b.js', 'nothing.', '`listed(x) → boolean`') + '\n' + task(2, 'lib/b2.js', '`listed(x)`, `FLOW_NAMES`', 'nothing.');
       const plans = { 'A.md': a, 'B.md': b };
       const read = (rel) => plans[rel] || null;
       const rows = [{ g: 'A', owns: ['lib/a.js'], est: 1 }, { g: 'B', owns: ['lib/b.js', 'lib/b2.js'], est: 1 }];
       // B makes `listed` itself; `FLOW_NAMES` it takes from A.
       assert.deepEqual(lintIndex(index(rows), read), ['group B: FLOW_NAMES from group A is not in 共用介面']);
       const listed = index(rows, ["| `lib/flows.js` | A | B | `FLOW_NAMES = ['route', 'hooks']` |"]);
       assert.deepEqual(lintIndex(listed, read), []);
   });
   ```

4. Run it and watch it fail.

   ```sh
   node --test tests/planindex.test.js
   ```

   `Cannot find module '../lib/planindex.js'`。

5. Write the minimal implementation.

   In `lib/planindex.js`, new file:

   ```js
   'use strict';

   // A split plan's index, read as the 2026-11-12 rules state it
   // (docs/90-agent/plans/2026-11-12-todo-batch-design.md §3): no path is owned
   // by two groups, a group is at most TASK_CAP tasks and LINE_CAP lines of
   // code, and a name one group takes from another is in the index's
   // `## 共用介面` table. The 2026-11-11 shape — a `files` column where `owns`
   // is now, no `est. lines`, no table — reads the same way. Pure: the caller
   // hands in how a group plan is read.

   const { parsePlan, EXEMPT, barePath } = require('./plantasks.js');

   const TASK_CAP = 3;
   const LINE_CAP = 800;

   // A table row's cells. `\|` inside a cell is a pipe, not a border.
   function cells(line) {
       return line.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/)
           .map((c) => c.trim().replace(/\\\|/g, '|'));
   }

   // Every table outside a fence, with the `## ` heading it sits under. A plan
   // quoting an index table as an example keeps it inside a fence.
   function tables(text) {
       const out = [];
       let heading = '';
       let cur = null;
       let fenceLen = 0;
       for (const raw of String(text || '').split(/\r?\n/)) {
           const line = raw.trim();
           const f = /^`{3,}/.exec(line);
           if (f && (!fenceLen || f[0].length >= fenceLen)) { fenceLen = fenceLen ? 0 : f[0].length; cur = null; continue; }
           if (fenceLen) continue;
           if (/^##\s/.test(line)) heading = line.replace(/^##\s+/, '');
           if (!line.startsWith('|')) { cur = null; continue; }
           if (!cur) { cur = { heading, head: cells(line).map((c) => c.toLowerCase()), rows: [] }; out.push(cur); continue; }
           if (/^\|\s*:?-{2,}/.test(line)) continue;
           cur.rows.push(cells(line));
       }
       return out;
   }

   const ticks = (s) => Array.from(String(s || '').matchAll(/`([^`]+)`/g), (m) => m[1].trim());
   // An owns entry is path-shaped: a slash or a file extension, no space.
   // `away-10` in a prose owns cell is a TODO name, not a path.
   const isPath = (p) => /^[^\s/][^\s]*\/[^\s]*$/.test(p) || /^[^\s/]+\.[a-z]+$/i.test(p);
   // A name as both sides of the table write it: a call is its identifier
   // (`parseSnapshot(text: string) → …` is `parseSnapshot`), so is a constant
   // written with its value (`FLOW_NAMES = ['route', …]` is `FLOW_NAMES`), a
   // path drops its line range, anything else is itself.
   function nameKey(token) {
       const s = String(token || '').trim();
       const head = /^([A-Za-z_$][\w$.]*)\s*[(=]/.exec(s);
       return head ? head[1] : barePath(s);
   }
   const col = (head, ...names) => head.findIndex((h) => names.includes(h));

   function parseIndex(text) {
       const groups = [];
       const shared = new Set();
       for (const t of tables(text)) {
           const g = col(t.head, 'group');
           const file = col(t.head, 'plan file');
           if (g !== -1 && file !== -1) {
               const owns = col(t.head, 'owns', 'files');
               const est = col(t.head, 'est. lines');
               for (const r of t.rows) {
                   const link = /\]\(([^)]+)\)/.exec(r[file] || '');
                   groups.push({
                       group: String(r[g] || '').split(/\s+/)[0],
                       plan: link ? link[1] : (ticks(r[file])[0] || ''),
                       owns: owns === -1 ? [] : ticks(r[owns]).map(barePath).filter(isPath),
                       est: est === -1 ? 0 : Number((/\d+/.exec(r[est] || '') || ['0'])[0]),
                   });
               }
           } else if (t.heading === '共用介面') {
               const skip = [col(t.head, '產出組'), col(t.head, '使用組')];
               for (const r of t.rows) {
                   r.forEach((c, i) => {
                       if (skip.includes(i)) return;
                       if (i === 0) shared.add(nameKey(c.replace(/`/g, '')));
                       for (const tok of ticks(c)) shared.add(nameKey(tok));
                   });
               }
           }
       }
       return { groups, shared };
   }

   // An index: a table with `group` and `plan file` columns, and no task of
   // its own.
   const isIndex = (text) => !parsePlan(text).tasks.length
       && tables(text).some((t) => t.head.includes('group') && t.head.includes('plan file'));

   // Lines inside every fence whose info string is a language — the code a
   // plan lands — openers and closers not counted, nested fences closed the
   // way `parsePlan` closes them.
   function codeLines(text) {
       let n = 0;
       let fenceLen = 0;
       let code = false;
       for (const raw of String(text || '').split(/\r?\n/)) {
           const f = /^(`{3,})(.*)$/.exec(raw.trim());
           if (f && !fenceLen) { fenceLen = f[1].length; code = !EXEMPT.has(f[2].trim().toLowerCase()); continue; }
           if (f && f[1].length >= fenceLen) { fenceLen = 0; continue; }
           if (fenceLen && code) n++;
       }
       return n;
   }

   // Two owns entries meet when they are one path, or two directories one
   // inside the other. A file under another group's directory does not: that
   // is how an index carves one file out of a directory a group otherwise owns.
   const meets = (a, b) => a === b || (a.endsWith('/') && b.endsWith('/') && (a.startsWith(b) || b.startsWith(a)));

   // One line per finding; empty is clean. `read(rel)` is a group plan's text,
   // `rel` as the index links it, or null when there is none yet — a group
   // whose writer has not finished is not a finding.
   function lintIndex(text, read) {
       const { groups, shared } = parseIndex(text);
       const out = [];
       for (let i = 0; i < groups.length; i++) {
           for (let j = i + 1; j < groups.length; j++) {
               for (const a of groups[i].owns) {
                   if (groups[j].owns.some((b) => meets(a, b))) out.push(a + ': owned by ' + groups[i].group + ' and ' + groups[j].group);
               }
           }
       }
       const plans = new Map();
       for (const g of groups) {
           const planText = g.plan ? read(g.plan) : null;
           const tasks = planText === null ? null : parsePlan(planText).tasks;
           plans.set(g.group, tasks || []);
           if (tasks && tasks.length > TASK_CAP) out.push('group ' + g.group + ': ' + tasks.length + ' tasks > ' + TASK_CAP);
           const est = Math.max(g.est, planText === null ? 0 : codeLines(planText));
           if (est > LINE_CAP) out.push('group ' + g.group + ': est. ' + est + ' lines > ' + LINE_CAP);
       }
       // The most specific owner: a file one row names inside another row's
       // directory belongs to the row naming the file.
       const ownerOf = (p) => {
           let best = null;
           for (const g of groups) {
               for (const o of g.owns) {
                   const hit = p === o || (o.endsWith('/') && p.startsWith(o));
                   if (hit && (!best || o.length > best.len)) best = { group: g.group, len: o.length };
               }
           }
           return best && best.group;
       };
       const producer = (name, self) => {
           const g = groups.find((x) => x.group !== self && plans.get(x.group).some((t) => t.produces.some((p) => nameKey(p) === name)));
           return g && g.group;
       };
       for (const g of groups) {
           // A name this group's own tasks produce is its own business, even
           // when another group happens to produce one spelled the same.
           const own = new Set(plans.get(g.group).flatMap((t) => t.produces.map(nameKey)));
           const seen = new Set();
           for (const t of plans.get(g.group)) {
               for (const name of [...t.read.map(barePath), ...t.consumes.map(nameKey)]) {
                   if (seen.has(name) || shared.has(name) || own.has(name)) continue;
                   const from = ownerOf(name) || producer(name, g.group);
                   if (!from || from === g.group) continue;
                   seen.add(name);
                   out.push('group ' + g.group + ': ' + name + ' from group ' + from + ' is not in 共用介面');
               }
           }
       }
       return out;
   }

   module.exports = { isIndex, parseIndex, lintIndex, codeLines, TASK_CAP, LINE_CAP };
   ```

6. In `scripts/ledger.js`, below `const plantasks = require('../lib/plantasks.js');` (35 行), add:

   ```js
   const planindex = require('../lib/planindex.js');
   ```

   In `scripts/ledger.js`, in `main`, the `if (verb === 'lint') {` branch (802 行), right after `const { file, text: planText } = readPlan(root, opts.plan);`, add:

   ```js
           // An index is linted as one: who owns what, each group's size, and
           // which names cross between groups (lib/planindex.js). A group plan
           // not written yet reads as null and is skipped.
           if (planindex.isIndex(planText)) {
               const read = (rel) => {
                   try { return fs.readFileSync(path.resolve(path.dirname(file), rel), 'utf8'); } catch (e) { return null; }
               };
               const found = planindex.lintIndex(planText, read);
               if (!found.length) return 'fankeel ledger — lint: clean';
               return fail('fankeel ledger — lint: ' + found.length + ' findings\n  ' + found.join('\n  '));
           }
   ```

7. In `docs/90-agent/reference/rationale-plan.md`, frontmatter: `last_verified: 2026-11-12`，`source_of_truth` 改為（`tests/rationale.test.js:54-56` 要它含 plan skill 的每一項，Task 3 會在 skill 加 `lib/planindex.js`；多一項先到無妨）：

   ```md
   source_of_truth: lib/stages.js, scripts/map.js, lib/plantasks.js, lib/planindex.js, scripts/ledger.js, skills/fankeel-plan/SKILL.md
   ```

   In `docs/90-agent/reference/rationale-plan.md`, replace lines 22-31 — from `whole plan — a relay writer re-reads all of it.` through `` `docs/99-archive/2026-11-02-professor-index.md`. `` — with（「interface column 是唯一管道」與「8 tasks 是門檻」兩句改寫掉，不是在後面追加）：

   ```md
   whole plan — a relay writer re-reads all of it. Splitting does, because a
   group's writer needs only the index and its own spec sections.

   Groups reach each other through the index's `## 共用介面` table and each
   row's interface cell, so that what one writer had to conclude is written
   where the next can read it, rather than assumed by a writer that never saw
   it. Until 2026-11-12 the interface column was the only channel, and a writer
   inferred a neighbour's names from one cell; the table names each crossing
   once, with the group producing it. The first index written to the older
   shape is `docs/99-archive/2026-11-02-professor-index.md`.

   The cap is on size — 3 tasks and 800 lines of code a group, with as many
   groups as that takes (docs/90-agent/plans/2026-11-12-todo-batch-design.md
   §3). It replaced a trigger of more than 8 tasks in one file group, the
   design's own number then
   (`docs/99-archive/2026-11-01-professor-ci-tiers-design.md` §5), which on
   2026-11-11 left one group
   (`docs/99-archive/2026-11-11-plan-handover-a-core.md`) at 12 tasks and
   1,438 lines of code while the other two writers finished and waited: the
   plan stage ran about 55 minutes and the waiting session's cache lapsed
   twice (TODO plan-3). Writing a plan needs no build order, so nothing kept
   that group's three parts in one writer. Ownership replaces "two groups
   naming one path are one group", the rule that had made the large group
   large; a file named inside another group's directory is carved out rather
   than reported, because that is how an index writes 「除 X 以外」.
   ```

8. Run it and watch it pass; then lint this plan, which carries a fenced index table, and the real index.

   ```sh
   node --test tests/planindex.test.js tests/rationale.test.js
   node scripts/ledger.js --plan docs/90-agent/plans/2026-11-12-todo-batch-c-plan-rules.md lint
   node scripts/ledger.js --plan docs/90-agent/plans/2026-11-12-todo-batch-index.md lint
   ```

   第二行要印一般 plan 的 lint（`promise with no task` 一類），不是索引的四種行；第三行的結果原樣放進回報，不在本任務修。

9. Commit.

   ```sh
   git add lib/planindex.js scripts/ledger.js docs/90-agent/reference/rationale-plan.md tests/planindex.test.js tests/fixtures/planindex/
   git commit -m "feat: ledger lint checks plan index groups"
   ```

## Task 3: plan skill、build skill 與 planner 寫明分組規則

**Files:**
- Modify: `skills/fankeel-plan/SKILL.md` — frontmatter；42-75 行，`## Splitting a plan that will not fit` 到「Each group has its own writer」段的 `It returns one line:` 為止，重寫
- Modify: `skills/fankeel-build/SKILL.md` — frontmatter `last_verified`；83-85 行（「A plan that a `<stem>-index.md` beside it links」段的後半）加共用介面表
- Modify: `agents/fankeel-planner.md` — `## Writing` 加擁有與共用介面兩條；frontmatter `last_verified`
- Read: `lib/planindex.js` — `TASK_CAP`、`LINE_CAP` 兩個數
- Read: `tests/rationale.test.js` — 54-56 行：skill 與 rationale 頁的 `source_of_truth` 一致
- Read: `tests/plan-skill-caps.test.js` — 23-38 行斷言的分組段字面
- Read: `tests/plan-planner.test.js` — 12 行斷言 `` dispatches one `fankeel:fankeel-planner` per group ``
- Read: `tests/build-split-plan.test.js` — 10-20 行斷言 build skill 的 `` only through the index's `interface it exposes` cell `` 與 `## Splitting a plan that will not fit`
- Test: `tests/planindex.test.js`
- Test: `tests/skill-size.test.js` — 19、23 行兩個 skill 的位元組上限

**Interfaces:**
- Consumes: `TASK_CAP`、`LINE_CAP`（Task 2，`lib/planindex.js`）
- Produces: none

**Dispatch:** implementer, opus, high — architectural 類的 floor（lib/profile.js dispatchFor：opus、effort high）。

1. Write the failing test.

   In `tests/planindex.test.js`, append:

   ```js
   test('the plan and build skills and the planner state what the index lint enforces', () => {
       const repo = path.join(__dirname, '..');
       const skill = fs.readFileSync(path.join(repo, 'skills', 'fankeel-plan', 'SKILL.md'), 'utf8');
       const build = fs.readFileSync(path.join(repo, 'skills', 'fankeel-build', 'SKILL.md'), 'utf8').replace(/\s+/g, ' ');
       const planner = fs.readFileSync(path.join(repo, 'agents', 'fankeel-planner.md'), 'utf8');
       for (const line of [
           'group <g>: <n> tasks > ' + TASK_CAP,
           'group <g>: est. <n> lines > ' + LINE_CAP,
           '<path>: owned by <g1> and <g2>',
           'group <g>: <name> from group <g2> is not in 共用介面',
       ]) {
           assert.ok(skill.includes(line), line);
       }
       assert.match(skill, /\| group \| plan file \| spec sections \| owns \| est\. lines \| interface it exposes \| depends on \|/);
       assert.match(skill, /\| 名字 \| 產出組 \| 使用組 \| 精確形狀 \|/);
       assert.match(build, /only through the index's `interface it exposes` cell and its `## 共用介面` table/);
       assert.match(planner, /`owns`/);
       assert.match(planner, /## 共用介面/);
   });
   ```

2. Run it and watch it fail.

   ```sh
   node --test tests/planindex.test.js
   ```

3. Write the minimal implementation.

   In `skills/fankeel-plan/SKILL.md`, frontmatter: `last_verified: 2026-11-12`，`source_of_truth` 改為（Task 2 已把 `lib/planindex.js` 加進 rationale 頁，`tests/rationale.test.js:54-56` 要兩邊一致）：

   ```md
   source_of_truth: lib/stages.js, scripts/map.js, lib/plantasks.js, lib/planindex.js, scripts/ledger.js
   ```

   In `skills/fankeel-plan/SKILL.md`, replace lines 42-75 — from `## Splitting a plan that will not fit` through `except through the interface column. It returns one line:` — with:

   ````md
   ## Splitting a plan that will not fit

   Split it, before any task is written, when either holds:

   - the plan would run to more than `TASK_CAP` (3) tasks or `LINE_CAP` (800)
     lines of code in its language fences (`lib/planindex.js`) — until
     2026-11-12 the bar was more than 8 tasks in one file group;
   - a `context:` line has appeared during this plan stage — `contextLine`
     (`lib/context.js`) prints one once `BUSY` (400000) tokens are in play or
     anything has been dropped.

   The shape is an index plus one ordinary plan per group:

   - `<plan bucket>/<stem>-index.md` — the same frontmatter and `**Spec:**`
     line, then `## 共用介面` — each name one group takes from another, who
     produces it, who uses it, its exact shape — then the groups table and a
     `build order:` line saying which groups run at once and which wait for which:

     ```markdown
     | 名字 | 產出組 | 使用組 | 精確形狀 |
     |---|---|---|---|
     | `lib/suite.js` | A | B | `declared(tree) → { daily, nightly } \| null` |

     | group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
     |---|---|---|---|---|---|---|
     | A suite | [<stem>-a-suite.md](<stem>-a-suite.md) | §1 | `lib/suite.js`, `tests/suite-tiers.test.js` | 300 | `lib/suite.js` | none |
     ```

     An older index reads the same:
     `| group | plan file | spec sections | files | interface it exposes | depends on |`,
     no `est. lines`, no `## 共用介面`.

   - `<plan bucket>/<stem>-<group>.md` per row — header, Global Constraints,
     Risks, tasks and a Coverage of its own spec sections, so
     `ledger.js --plan <group file>` reads it unchanged and keeps it a ledger of
     its own (`ledgerPath`, `lib/ledger.js`, keys on the basename).

   A row's `owns` cell is the only place its paths may appear under `Modify:`
   or `Test:`; another group lists them under `Read:` and waits for that group
   in `depends on`. A directory entry owns what is under it, except a file
   another row names inside it. A group over either cap is cut again along the
   spec's numbered sections; the number of groups has no cap.

   `node <plugin>/scripts/ledger.js --plan <index> lint` checks the written
   group plans, one line each: `group <g>: <n> tasks > 3`;
   `group <g>: est. <n> lines > 800` (the row's number or the fence lines,
   whichever is larger); `<path>: owned by <g1> and <g2>`;
   `group <g>: <name> from group <g2> is not in 共用介面`.

   **Each group has its own writer.** The session holding the plan stage writes
   the index — `## 共用介面` first, every interface cell filled: a signature, a
   file format, a command and the line it prints — then
   dispatches one `fankeel:fankeel-planner` per group — no model, its file pins
   opus — in one response. Its prompt is the index path, its row, its spec sections by
   number and the plan path to write; no conclusion crosses between groups
   except through the interface column and the `## 共用介面` table. It returns one line:
   ````

   保留字面（`tests/plan-skill-caps.test.js:29-37`、`tests/plan-planner.test.js:12`）：`more than 8 tasks`、`` `context:` line ``、`` `<plan bucket>/<stem>-index.md` ``、舊表頭、`` `build order:` ``、`` `ledger.js --plan <group file>` reads it unchanged ``、`` dispatches one `fankeel:fankeel-planner` per group ``、`except through the interface column`、`` `task.js intends` once, on the design ``（76 行之後原樣不動）。

   In `skills/fankeel-build/SKILL.md`, frontmatter `last_verified: 2026-11-12`；replace lines 83-85 — from `once included. What an earlier group built` through `A route with no plan file has no index either.` — with:

   ```md
   once included. What an earlier group built reaches a later one only through
   the index's `interface it exposes` cell and its `## 共用介面` table — read
   those, not the earlier group's plan or ledger. A route with no plan file has
   no index either.
   ```

   `tests/build-split-plan.test.js:18` 的 `` only through the index's `interface it exposes` cell `` 照舊成立。

   In `agents/fankeel-planner.md`, frontmatter `last_verified: 2026-11-12`；in `## Writing`, after the existing paragraph, add:

   ```md
   Your row's `owns` cell is the whole list of paths you may put under
   `Modify:` or `Test:`; every other path is `Read:`. A name you take from
   another group is one the index's `## 共用介面` table lists — when you need
   one it does not, say so in your return rather than inventing it. A group
   is at most 3 tasks and 800 lines of code in its fences (`TASK_CAP`,
   `LINE_CAP`, `lib/planindex.js`); one that will not fit says so in the
   return, not in a fourth task.
   ```

   兩個 skill 的位元組上限：fankeel-plan 現 20355 bytes、改後約 21560；fankeel-build 現 43800 bytes 剛好在上限、改後約 43830。In `tests/skill-size.test.js`, replace line 19 with:

   ```js
       'fankeel-build': 43900, // raised by the ## 共用介面 table in the split-plan paragraph (11-12 todo-batch C)
   ```

   In `tests/skill-size.test.js`, replace line 23 with:

   ```js
       'fankeel-plan': 21600, // raised by the group caps, owns and ## 共用介面 rules in the split section (11-12 todo-batch C)
   ```

   然後跑 `node scripts/input-check.js --skills`；任一個超過，就把該上限改成實測值向上取到 100 的倍數，數字寫進回報。

4. Run it and watch it pass.

   ```sh
   node --test tests/planindex.test.js tests/plan-skill-caps.test.js tests/plan-planner.test.js tests/build-split-plan.test.js tests/skill-size.test.js tests/rationale.test.js
   ```

5. Commit.

   ```sh
   git add skills/fankeel-plan/SKILL.md skills/fankeel-build/SKILL.md agents/fankeel-planner.md tests/planindex.test.js tests/skill-size.test.js
   git commit -m "docs: plan and build skills state group caps"
   ```

## Coverage

| promise | task |
|---|---|
| 「Interfaces 字面值不造假相依」：lib/plantasks.js 比對 Consumes/Produces 時只取識別字或路徑形狀的反引號內容，略過 `''`、`null`、`true`、`false`、單字 shell 指令名。 | Task 1 |
| 測試：報告裡的兩段 Interfaces 文字建兩個 task，`conflict()` 回 null；共用 `gateErrors` 仍回 interface。 | Task 1 |
| 「plan 分組依大小切」，三條規則一起成立： | Task 2（lint、rationale）、Task 3（plan skill、build skill、planner） |
| 測試：`ledger.js lint` 對超過 3 任務的組、對兩組擁有同一檔、對 index 未列的跨組名字各報錯；用 task-20261111T131810 的 spec 重拆，A 組被切成至少三組。 | Task 2 |
