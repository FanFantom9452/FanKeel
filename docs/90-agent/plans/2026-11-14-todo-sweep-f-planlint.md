---
status: design-intent
last_verified: 2026-11-14
---

# 計畫的版本章與流程認領 Implementation Plan

**Goal:** 計畫表頭帶 `**Planned at:** <sha>`，lint 擋缺章的新計畫、brief 對章後被改過的任務檔案多印一行提醒；畫面任務用 `**Flows:**` 認領 design.md 流程表的列，lint 印出沒人認領的列。

**Architecture:** 版本章是表頭層的事，和既有的 `## Risks` 檢查放在一起，寫在 `scripts/ledger.js`（它已經有 `paragraph()`、`specPath()` 這類表頭讀法，而且只有 script 這一層可以叫 git）；流程認領要同時讀計畫與設計，放進 `lib/plantasks.js` 的 `parsePlan()` 與 `lint()`。加上 skill 文字一共三個任務。Task 2 的 CLI 測試會載入 Task 1 正在改的 `lib/plantasks.js`，所以先送 Task 1，落地後再同時送 Task 2 與 Task 3。

**Tech Stack:** Node >=22.13（`package.json` engines），`node:test`，`node:child_process` 的 `execFileSync` 呼叫 git，不加任何依賴。

**Spec:** [2026-11-14-todo-sweep-index.md](2026-11-14-todo-sweep-index.md)

**Planned at:** ce8a70565

## Global Constraints

- `lib/*.js` 是純函式、直接測；`lib/` 不得 require `scripts/` 或 `hooks/`，只能反方向（CONTRIBUTING.md「Scope and ownership」表 Core logic 列）。`lib/plantasks.js` 開頭註解寫明它「does not know about git」（`lib/plantasks.js:13-14`），所以 git 呼叫只放在 `scripts/ledger.js`。
- `scripts/*.js` 是 `lib/` 之上的薄包裝（CONTRIBUTING.md CLI entry points 列）。
- 測試用 `node --test`；新測試檔要先 `git add` 才會被 `tests/source.test.js` 看見；每個 export 的名字都要有 importer（CONTRIBUTING.md Tests 列）。本計畫新增的函式一律不 export，從 CLI 或既有 export（`parsePlan`、`lint`）測。
- 縮排：`lib/`、`scripts/` 四個空白；`tests/*.test.js` 兩個空白（照各檔現狀，`scripts/ledger.js`、`tests/ledger-lint.test.js`）。
- 測試的暫存資料夾一律取自 `tests/tmp.js`，不得自己 `mkdtemp`。
- 測試裡呼叫 `scripts/ledger.js` 前要把 `CLAUDE_CONFIG_DIR` 指到暫存資料夾並刪掉 `CLAUDE_PROJECT_DIR`（`tests/ledger-lint.test.js:21-25`）。
- `package.json` 沒有任何 dependencies，不得新增（CONTRIBUTING.md Issue first 的 Maintenance 條）。
- 版本號只由 `scripts/version.js` 改，不手改 `skills/fankeel-plan/SKILL.md` frontmatter 的 `version:`（CONTRIBUTING.md Version numbers 列）。
- `skills/fankeel-plan/SKILL.md` 的大小上限是 `'fankeel-plan': 22800` bytes（共用介面 `tests/skill-size.test.js`，A 組調整），目前 21598 bytes；不得改 `tests/skill-size.test.js`。
- 被派出的 implementer 只跑自己的測試檔，不跑全套（`scripts/ledger.js:160` 的 brief footer）。
- commit 訊息照 repo 慣例 `fix:` / `feat:` / `docs:` / `chore:` 開頭（`git log` 近五筆）。

## Risks

- `**Planned at:**` 若對所有計畫都強制，`tests/bench-projects.test.js:92` 對 bench 計畫 `2026-01-01-truncate.md` 跑 lint 斷言 exit 0 會轉紅，而 `bench/` 不在本組 owns — Task 2 — 改成依檔名日期判定：檔名開頭日期早於 `2026-11-14` 的豁免，沒有日期的（測試 fixture 的 `plan.md`）照樣要求；Task 2 先跑 `node --test tests/bench-projects.test.js` 確認仍綠。
- `tests/ledger-lint.test.js` 的 `PLAN_HEAD` 被斷言精確 finding 數的測試共用（`lint: 2 findings`、`lint: clean`、`lint: 1 findings`，`tests/ledger-lint.test.js:210,224,248`），缺章會讓每個數字加一 — Task 2 — 在 `PLAN_HEAD` 加一行 `**Planned at:** 0123abc`，再跑整個 `tests/ledger-lint.test.js`；`plantasks-lint-cap.test.js` 的 CLI 測試只斷言 exit 1 與特定行，多一條 finding 不影響，Task 2 也跑它確認。
- 版本章的 sha 是 git 不認得的值（打錯、別的 repo、不在 git 裡）時 brief 不能失敗 — Task 2 — `movedSince` 把 git 的任何錯誤當成「沒有變動」，brief 照舊寫出；lint 只檢查 7 到 40 位十六進位的格式，不驗證 commit 是否存在（測試在非 git 暫存資料夾跑，無法分辨）。
- 規格寫的條件是 `git diff --stat <sha>..HEAD` 非空；實作用 `--name-only` 取檔名，兩者對同一組路徑的空與非空完全一致，`--stat` 會把長路徑截成 `...` 而無法列出檔名 — Task 2 — 測試以「改了 Files 裡的檔」與「只改 Files 以外的檔」兩種情況釘住非空與空。
- design.md 流程表的表頭由 G 組定（共用介面「design.md 流程表」：`| # | role | most frequent task | ...`，`#` 欄是 `F1`、`F2`…）；G 組改的是 design skill 的文字，不是解析程式 — Task 1 — 只認表頭前三欄 `#`、`role`、`most frequent task`，後面欄位怎麼變都不影響；沒有這種表的 design 一條 flow 都不報。
- `skills/fankeel-plan/SKILL.md` 在 A 組把上限調到 22800 之前只有 21600，剩 2 bytes — Task 3 — 依 build order 等 A 組落地；動手前先跑 `node --test tests/skill-size.test.js` 確認上限已是 22800。

## Task 1: 流程認領：`**Flows:**` 與沒人認領的流程

**Files:**
- Modify: `lib/plantasks.js` — `parsePlan()` 的任務物件加 `flows`，讀 `**Flows:**` 行；新增內部 `FLOWS`、`FLOW_HEAD`、`flowRows()`；`lint()` 在 `sharedFileFindings` 之前加流程檢查
- Read: `tests/tmp.js` — 暫存資料夾
- Read: `scripts/ledger.js` — the lint verb the CLI test spawns
- Test: `tests/plan-flows.test.js`

**Interfaces:**
- Consumes: none
- Produces: `parsePlan` — 每個任務多一個 `flows: string[]`（大寫 `F<n>`，依出現順序）；`flowRows` — `flowRows(designText: string) → Array<{ id: string, task: string }>`（內部，不 export）；`lint` — 對每個沒人認領的列多回一行 `flow F3 (<most frequent task>): no task claims it`（共用介面 `**Flows:**` 的精確字樣）

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:455).

1. 寫失敗的測試。建立 `tests/plan-flows.test.js`：

   In `tests/plan-flows.test.js`, write the whole file:

   ```js
   'use strict';

   // A screen task claims design.md's flow rows with `**Flows:** F1, F3`;
   // lint names every row of the flow table no task claims.

   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync } = require('node:child_process');
   const plantasks = require('../lib/plantasks.js');
   const tmp = require('./tmp.js');

   process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-flows-cfg-');
   delete process.env.CLAUDE_PROJECT_DIR;

   const SCRIPT = path.join(__dirname, '..', 'scripts', 'ledger.js');

   // The flow table group G's design skill writes, right under `## Use`.
   const DESIGN = [
     '# A design', '',
     '## Use', '',
     '| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |',
     '|---|---|---|---|---|---|---|---|',
     '| F1 | owner | file a request | 2 | list | list (new) | form | the row shows |',
     '| F2 | reviewer | approve a request | 1 | inbox | inbox (new) | queue | the badge clears |',
     '| `F3` | owner | cancel a request | 2 | list | list | row | the row is gone |',
     '',
   ].join('\n');

   const task = (n, file, flows) => [
     '## Task ' + n + ': screen ' + n, '',
     '**Files:**', '- Modify: `' + file + '`', '',
     '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
     ...(flows ? ['**Flows:** ' + flows, ''] : []),
     '**Dispatch:** implementer, sonnet — transcription.', '',
   ].join('\n');

   const plan = (...tasks) => ['# A plan', '', '**Spec:** design.md', '', '**Planned at:** 0123abc', '', '## Risks', '', '- none found', '', ...tasks].join('\n');

   const flowLines = (out) => out.filter((l) => l.startsWith('flow '));

   test('parsePlan reads a Flows line into the task, and a fenced example declares nothing', () => {
     const text = plan(
       task(1, 'lib/a.js', 'F1, f3'),
       ['## Task 2: example', '', '**Files:**', '- Modify: `lib/b.js`', '', '```markdown', '**Flows:** F2', '```', ''].join('\n'),
     );
     const [one, two] = plantasks.parsePlan(text).tasks;
     assert.deepEqual(one.flows, ['F1', 'F3']);
     assert.deepEqual(two.flows, []);
   });

   test('three flows with two claimed: lint names the third, with its most frequent task', () => {
     const out = plantasks.lint(plan(task(1, 'lib/a.js', 'F1'), task(2, 'lib/b.js', 'F3')), DESIGN);
     assert.deepEqual(flowLines(out), ['flow F2 (approve a request): no task claims it']);
   });

   test('every flow claimed, across tasks and with one claimed twice: no flow line', () => {
     const out = plantasks.lint(plan(task(1, 'lib/a.js', 'F1, F2'), task(2, 'lib/b.js', 'F2 F3')), DESIGN);
     assert.deepEqual(flowLines(out), []);
   });

   test('a design with no flow table asks nothing of the plan, Flows line or not', () => {
     const design = '# A design\n\n## Use\n\n| role | most frequent task |\n|---|---|\n| owner | file a request |\n';
     assert.deepEqual(flowLines(plantasks.lint(plan(task(1, 'lib/a.js', null)), design)), []);
     assert.deepEqual(flowLines(plantasks.lint(plan(task(1, 'lib/a.js', 'F1')), design)), []);
   });

   test('ledger.js lint prints the unclaimed flow and exits non-zero', () => {
     const dir = tmp('fankeel-flows-');
     fs.writeFileSync(path.join(dir, 'design.md'), DESIGN);
     const file = path.join(dir, 'plan.md');
     fs.writeFileSync(file, plan(task(1, 'lib/a.js', 'F1'), task(2, 'lib/b.js', 'F3')));
     let out = '';
     let code = 0;
     try {
       out = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', file, 'lint'], { encoding: 'utf8' });
     } catch (e) {
       out = String(e.stdout || '');
       code = e.status;
     }
     assert.equal(code, 1);
     assert.match(out, /flow F2 \(approve a request\): no task claims it/);
     assert.doesNotMatch(out, /flow F1|flow F3/);
   });
   ```

2. 跑它，看它失敗：

   ```
   node --test tests/plan-flows.test.js
   ```

   預期：第一個在 `one.flows` 是 `undefined` 上紅；第二、五個找不到 flow 行而紅；第三、四個綠。

3. 寫實作。In `lib/plantasks.js`, below the `DISPATCH` constant (after `const DISPATCH = /^\*\*Dispatch:\*\*\s*(.*)$/;`), add:

   ```js
   // A screen task's `**Flows:** F1, F3`: the rows of design.md's flow table it
   // walks. Comma or space separated, case folded; anything not `F<n>` is prose.
   const FLOWS = /^\*\*Flows:\*\*\s*(.*)$/;
   // That table's header, as fankeel-design writes it under `## Use`. Only the
   // first three columns are read, so the later ones may change freely.
   const FLOW_HEAD = /^\|\s*#\s*\|\s*role\s*\|\s*most frequent task\s*\|/i;
   ```

   In `lib/plantasks.js`, in `parsePlan()`, add `flows: [],` to the task literal so it reads:

   ```js
               task = { n: Number(t[1]), name: t[2].trim(), line: n, modify: [], test: [], read: [], consumes: [], produces: [], consumesText: [], producesText: [], interfaces: false, dispatch: null, dispatchNote: '', model: '', effort: '', flows: [], lines: [] };
   ```

   In `lib/plantasks.js`, in `parsePlan()`, after the `if (dl) { ... continue; }` block and before `const b = BLOCK.exec(line);`, add:

   ```js
           const fl = FLOWS.exec(line);
           if (fl) {
               for (const word of fl[1].split(/[\s,]+/)) {
                   const id = word.replace(/`/g, '').toUpperCase();
                   if (/^F\d+$/.test(id) && !task.flows.includes(id)) task.flows.push(id);
               }
               block = null;
               continue;
           }
   ```

   In `lib/plantasks.js`, directly below `filedPaths()`, add:

   ```js
   // design.md's flow table: each body row's first cell is the flow's number
   // and its third the most frequent task. A design with no such table has no
   // flows, and lint asks nothing of the plan's `**Flows:**` lines.
   function flowRows(designText) {
       const out = [];
       let inTable = false;
       let fenceLen = 0;
       for (const raw of String(designText || '').split(/\r?\n/)) {
           const line = raw.trim();
           const f = /^`{3,}/.exec(line);
           if (f) {
               if (fenceLen === 0) fenceLen = f[0].length;
               else if (f[0].length >= fenceLen) fenceLen = 0;
               continue;
           }
           if (fenceLen) continue;
           if (FLOW_HEAD.test(line)) { inTable = true; continue; }
           if (!line.startsWith('|')) { inTable = false; continue; }
           if (!inTable || /^\|\s*:?-{2,}/.test(line)) continue;
           const cells = line.split('|').slice(1, -1).map((c) => c.trim());
           const id = (cells[0] || '').replace(/`/g, '').toUpperCase();
           if (/^F\d+$/.test(id)) out.push({ id, task: cells[2] || '' });
       }
       return out;
   }
   ```

   In `lib/plantasks.js`, in `lint()`, replace the last two lines of the function body (`out.push(...sharedFileFindings(tasks));` and `return out;`) with:

   ```js
       // A flow no screen task walks is a flow nobody builds; the design names
       // it, so the plan has to say which task carries it.
       const claimed = new Set(tasks.flatMap((t) => t.flows));
       for (const f of flowRows(designText)) {
           if (!claimed.has(f.id)) out.push('flow ' + f.id + ' (' + f.task + '): no task claims it');
       }
       out.push(...sharedFileFindings(tasks));
       return out;
   ```

   `flowRows` 不加進 `module.exports`（沒有 importer 的 export 會被 `tests/source.test.js` 擋），測試從 `lint()` 走。

4. 跑它，看它通過：

   ```
   node --test tests/plan-flows.test.js tests/plantasks-lint-cap.test.js tests/ledger-lint.test.js
   ```

   預期全綠；後兩個是確認既有 lint 行為沒變。

5. Commit：`feat: plan tasks claim design flows with **Flows:**, lint names unclaimed ones`。

## Task 2: 計畫版本章：lint 檢查與 brief 提醒

**Files:**
- Modify: `scripts/ledger.js` — 新增 `STAMP_FROM`、`plannedAt()`、`stampFinding()`、`movedSince()`；`lint` 動詞在 Risks 檢查後加版本章檢查；`writeBrief()` 在標題下加提醒行
- Modify: `tests/ledger-lint.test.js:161-168` — `PLAN_HEAD` fixture 加 `**Planned at:**` 一行
- Read: `tests/tmp.js` — 暫存資料夾
- Read: `tests/bench-projects.test.js` — 確認 bench 計畫的 lint 仍 exit 0
- Test: `tests/plan-stamp.test.js`

**Interfaces:**
- Consumes: `parsePlan`, `lint` from Task 1 — 簽名不變（`parsePlan(text) → { header, tasks }`，`lint(planText, designText, root) → string[]`）；scripts/ledger.js 載入 lib/plantasks.js，Task 1 改它時本任務的 CLI 測試會讀到改到一半的檔，所以排在 Task 1 之後
- Produces: `plannedAt` — `plannedAt(header: string) → string | null`（小寫 sha）；`stampFinding` — `stampFinding(planFile: string, header: string) → string | null`；`movedSince` — `movedSince(root: string, sha: string | null, files: string[]) → string[]`；皆為 `scripts/ledger.js` 內部函式，不 export。lint 行文字：``the plan header has no `**Planned at:** <sha>` line — …``；brief 第二行：``> **Changed since the plan was written** (`<sha>..HEAD`): `<file>`, … — re-read them before trusting a line number in this brief.``

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:455).

1. 寫失敗的測試。建立 `tests/plan-stamp.test.js`：

   In `tests/plan-stamp.test.js`, write the whole file:

   ```js
   'use strict';

   // `**Planned at:** <sha>`: the commit a plan's path:line references were read
   // at. lint holds a plan without one; brief names the task's files that moved
   // since, so an implementer re-reads them before trusting a line number.

   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync } = require('node:child_process');
   const tmp = require('./tmp.js');

   process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-stamp-cfg-');
   delete process.env.CLAUDE_PROJECT_DIR;

   const SCRIPT = path.join(__dirname, '..', 'scripts', 'ledger.js');

   const DESIGN = ['# A design', '', '## 1. The area', '', '- the stamp promise stands alone here', ''].join('\n');

   const plan = (stamp) => [
     '# A plan', '',
     '**Goal:** one line.', '',
     '**Spec:** [design.md](design.md)', '',
     ...(stamp ? ['**Planned at:** ' + stamp, ''] : []),
     '## Global Constraints', '', '- four-space indent', '',
     '## Risks', '', '- none found', '',
     '## Task 1: the first', '',
     '**Files:**', '- Modify: `lib/a.js`', '- Read: `lib/b.js` — beside it', '',
     '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
     '**Dispatch:** implementer, sonnet — transcription.', '',
     '## Coverage', '', '| promise | task |', '|---|---|',
     '| the stamp promise stands alone here | Task 1 |', '',
   ].join('\n');

   const run = (dir, file, ...args) => {
     try {
       return { out: execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', file, ...args], { encoding: 'utf8' }), code: 0 };
     } catch (e) {
       return { out: String(e.stdout || ''), code: e.status };
     }
   };

   const git = (dir, ...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

   // A repository with lib/a.js, lib/b.js, lib/c.js and the design committed;
   // its short HEAD is the stamp a plan written now would carry.
   function repo() {
     const dir = tmp('fankeel-stamp-');
     git(dir, 'init', '-q');
     git(dir, 'config', 'user.email', 'test@example.invalid');
     git(dir, 'config', 'user.name', 'test');
     git(dir, 'config', 'commit.gpgsign', 'false');
     fs.mkdirSync(path.join(dir, 'lib'));
     for (const f of ['a', 'b', 'c']) fs.writeFileSync(path.join(dir, 'lib', f + '.js'), f + '\n');
     fs.writeFileSync(path.join(dir, 'design.md'), DESIGN);
     git(dir, 'add', '-A');
     git(dir, 'commit', '-qm', 'base');
     return { dir, sha: git(dir, 'rev-parse', '--short', 'HEAD') };
   }

   const commitChange = (dir, rel) => {
     fs.writeFileSync(path.join(dir, rel), 'moved\n');
     git(dir, 'add', '-A');
     git(dir, 'commit', '-qm', 'move ' + rel);
   };

   const briefLines = (dir, file) => {
     const { out, code } = run(dir, file, 'brief', '1');
     assert.equal(code, 0, out);
     return fs.readFileSync(out.trim().replace(/^fankeel ledger — /, ''), 'utf8').split('\n');
   };

   test('lint names a plan header with no Planned at line, and is clean once it carries one', () => {
     const dir = tmp('fankeel-stamp-');
     fs.writeFileSync(path.join(dir, 'design.md'), DESIGN);
     const file = path.join(dir, 'plan.md');
     fs.writeFileSync(file, plan(null));
     const missing = run(dir, file, 'lint');
     assert.equal(missing.code, 1);
     assert.match(missing.out, /lint: 1 findings/);
     assert.match(missing.out, /the plan header has no `\*\*Planned at:\*\* <sha>` line/);
     fs.writeFileSync(file, plan('ce8a705'));
     const present = run(dir, file, 'lint');
     assert.equal(present.code, 0, present.out);
     assert.match(present.out, /lint: clean/);
     fs.writeFileSync(file, plan('`ce8a70565`'));
     assert.equal(run(dir, file, 'lint').code, 0);
   });

   test('lint does not take a word that is not a sha for the stamp', () => {
     const dir = tmp('fankeel-stamp-');
     fs.writeFileSync(path.join(dir, 'design.md'), DESIGN);
     const file = path.join(dir, 'plan.md');
     for (const bad of ['later', 'ce8a7', 'HEAD']) {
       fs.writeFileSync(file, plan(bad));
       const r = run(dir, file, 'lint');
       assert.equal(r.code, 1, bad);
       assert.match(r.out, /no `\*\*Planned at:\*\* <sha>` line/, bad);
     }
   });

   test('lint leaves a plan dated before 2026-11-14 by its name alone, and holds one dated on or after it', () => {
     const dir = tmp('fankeel-stamp-');
     fs.writeFileSync(path.join(dir, 'design.md'), DESIGN);
     const old = path.join(dir, '2026-11-13-old.md');
     fs.writeFileSync(old, plan(null));
     const before = run(dir, old, 'lint');
     assert.equal(before.code, 0, before.out);
     const fresh = path.join(dir, '2026-11-14-new.md');
     fs.writeFileSync(fresh, plan(null));
     const after = run(dir, fresh, 'lint');
     assert.equal(after.code, 1);
     assert.match(after.out, /no `\*\*Planned at:\*\* <sha>` line/);
   });

   test('brief opens with a line naming the task files changed since the plan was written', () => {
     const { dir, sha } = repo();
     const file = path.join(dir, 'plan.md');
     fs.writeFileSync(file, plan(sha));
     commitChange(dir, 'lib/b.js');
     commitChange(dir, 'lib/c.js');
     const lines = briefLines(dir, file);
     assert.match(lines[0], /^# Task 1 — the first$/);
     assert.match(lines[1], /^> \*\*Changed since the plan was written\*\* \(`[0-9a-f]{7,40}\.\.HEAD`\): `lib\/b\.js` — re-read them/);
     // lib/c.js moved too, but it is in no Files block of this task.
     assert.doesNotMatch(lines[1], /lib\/c\.js/);
   });

   test('brief carries no such line when the task files are untouched, or the stamp is no commit git knows', () => {
     const { dir, sha } = repo();
     const file = path.join(dir, 'plan.md');
     fs.writeFileSync(file, plan(sha));
     commitChange(dir, 'lib/c.js');
     const untouched = briefLines(dir, file);
     assert.equal(untouched[1], '');
     assert.ok(!untouched.join('\n').includes('Changed since the plan was written'));
     fs.writeFileSync(file, plan('0000000'));
     const unknown = briefLines(dir, file);
     assert.ok(!unknown.join('\n').includes('Changed since the plan was written'));
   });
   ```

2. 跑它，看它失敗：

   ```
   node --test tests/plan-stamp.test.js
   ```

   預期：第一、二、三個測試在 `lint: clean`（或 `code 0`）與 `no **Planned at:**` 的斷言上紅；第四個在 `lines[1]` 上紅；第五個綠（今天 brief 本來就沒有這一行）。

3. 寫實作。In `scripts/ledger.js`, directly below `specPath()` (after its closing `}`, before `function readPlan`), add:

   ```js
   // The commit a plan was written against: `**Planned at:** <sha>` in its
   // header, 7 to 40 hex, backticks allowed. A plan's path:line references were
   // read at that commit, and other sessions keep committing to the same
   // checkout. Held of every plan dated on or after STAMP_FROM by its file name,
   // and of an undated one; a plan named for an earlier day predates the rule
   // (bench/add-feature's 2026-01-01 plan among them) and is left alone.
   const STAMP_FROM = '2026-11-14';
   const STAMP = /^\s*\*\*Planned at:\*\*\s*`?([0-9a-fA-F]{7,40})`?\s*$/m;

   function plannedAt(header) {
       const m = STAMP.exec(String(header || ''));
       return m ? m[1].toLowerCase() : null;
   }

   function stampFinding(planFile, header) {
       const dated = /^(\d{4}-\d{2}-\d{2})-/.exec(path.basename(String(planFile)));
       if (dated && dated[1] < STAMP_FROM) return null;
       if (plannedAt(header)) return null;
       return 'the plan header has no `**Planned at:** <sha>` line — the commit the plan was written against, 7 to 40 hex, so `brief` can name a task whose files moved since';
   }

   // The task's files git says changed between the plan's commit and HEAD.
   // `--name-only` is empty exactly when `--stat` is, and keeps whole paths
   // where `--stat` would elide them. No stamp, no repository, a sha git does
   // not know: [] — the brief goes out as it always did.
   function movedSince(root, sha, files) {
       if (!sha || !files.length) return [];
       try {
           const out = execFileSync('git', ['-C', root, 'diff', '--name-only', sha + '..HEAD', '--', ...files], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
           return out.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
       } catch (e) {
           return [];
       }
   }
   ```

   In `scripts/ledger.js`, in the `lint` verb, replace the Risks block and the line after it:

   ```js
           if (!/^##\s+Risks\s*$/m.test(header)) {
               lines.push('the plan header has no `## Risks` section — one bullet per thing that could make a task wrong, or `none found`');
           }
           // And the commit it was written against, so `brief` can say what moved.
           const stamp = stampFinding(file, header);
           if (stamp) lines.push(stamp);
           if (!lines.length) return 'fankeel ledger — lint: clean';
   ```

   In `scripts/ledger.js`, in `writeBrief()`, after the `produced` loop and before `const out = [`, add:

   ```js
       // A task whose files moved after the plan's commit: its line numbers may
       // point at the wrong lines now, and the implementer is told before step 1.
       const files = [...new Set([...task.modify, ...task.test, ...task.read].map(plantasks.barePath))];
       const sha = plannedAt(header);
       const moved = movedSince(root, sha, files);
       const stale = moved.length
           ? ['> **Changed since the plan was written** (`' + sha + '..HEAD`): ' + moved.map((f) => '`' + f + '`').join(', ') + ' — re-read them before trusting a line number in this brief.']
           : [];
   ```

   In `scripts/ledger.js`, in the same function, change the head of the `out` array so the line sits directly under the title:

   ```js
       const out = [
           '# Task ' + n + ' — ' + task.name,
           ...stale,
           '',
           planOpt + ', Task ' + n + '. This file is your whole brief.',
   ```

   In `tests/ledger-lint.test.js`, in `PLAN_HEAD`, after the `'**Spec:** [design.md](design.md)', '',` line add the stamp so every count-asserting lint test keeps its count:

   ```js
     '**Spec:** [design.md](design.md)', '',
     '**Planned at:** 0123abc', '',
   ```

4. 跑它，看它通過：

   ```
   node --test tests/plan-stamp.test.js tests/ledger-lint.test.js tests/plantasks-lint-cap.test.js tests/bench-projects.test.js
   ```

   預期全綠。`tests/bench-projects.test.js` 若因本機沒有 bash 而跳過或失敗，回報裡寫明，不算通過。

5. Commit：`feat: plan header Planned at stamp — lint holds it, brief names moved files`。

## Task 3: plan skill 寫進兩條規則

**Files:**
- Modify: `skills/fankeel-plan/SKILL.md` — 表頭範本加 `**Planned at:**`；`**Spec:**` 段後加版本章規則；Interfaces 段後加 `**Flows:**` 規則
- Read: `tests/skill-size.test.js` — `'fankeel-plan': 22800` 的上限（A 組已調），本任務不改它
- Read: `tests/plan-skill-caps.test.js` — 既有對本 skill 的斷言，要保持綠

**Interfaces:**
- Consumes: none — 只寫規則文字，不呼叫程式；`**Flows:**` 的行形與 lint 字樣照索引的共用介面，版本章的字樣照本計畫的 Interfaces
- Produces: none

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:455).

1. 先確認上限已調：

   ```
   node --test tests/skill-size.test.js
   node -e "console.log(require('fs').statSync('skills/fankeel-plan/SKILL.md').size)"
   ```

   `tests/skill-size.test.js` 裡 `'fankeel-plan'` 必須是 22800；若仍是 21600，回報 `blocked: tests/skill-size.test.js — group A not landed`，不動手。

2. 寫一個會失敗的檢查（文字規則用一次性的 node 斷言當紅燈，不新增測試檔——本組 owns 沒有可放 skill 斷言的測試檔）：

   ```
   node -e "const s=require('fs').readFileSync('skills/fankeel-plan/SKILL.md','utf8');for(const r of [/\*\*Planned at:\*\* the short sha/,/dateds+befores+2026-11-14/,/\*\*Flows:\*\* F1, F3/,/no task claims it/]){if(!r.test(s)){console.log('missing',r);process.exitCode=1}}"
   ```

   預期四行 `missing`，exit 1。

3. 寫內容。In `skills/fankeel-plan/SKILL.md`, in the header template under `## The header`, after the line `**Spec:** path to the design this argues from.` add:

   ```md
   **Planned at:** the short sha of HEAD when the plan is written.
   ```

   In `skills/fankeel-plan/SKILL.md`, after the paragraph that begins `` `**Spec:**` is read by a script`` and ends `a plan with no such line is refused.`, add a paragraph:

   ```md
   `**Planned at:** <sha>` (7 to 40 hex) is the commit the plan's `path:line`s
   were read at. `ledger.js lint` reports a header without it — a plan dated
   before 2026-11-14 by its file name is exempt — and `ledger.js brief` puts a
   line under the brief's title naming the task's Files that changed since.
   ```

   In `skills/fankeel-plan/SKILL.md`, after the paragraph ending `a reviewer reads it either way.` (the end of the Interfaces block's explanation) and before `And one line saying whether that implementer is dispatched at all.`, add:

   ```md
   A task that draws or changes a screen also carries `**Flows:** F1, F3` — the
   rows of design.md's flow table it walks; a task with no screen writes none.
   `ledger.js lint` prints `flow F3 (<most frequent task>): no task claims it`
   for every row no task claims.
   ```

4. 跑檢查與既有測試，看它通過：

   ```
   node -e "const s=require('fs').readFileSync('skills/fankeel-plan/SKILL.md','utf8');for(const r of [/\*\*Planned at:\*\* the short sha/,/dateds+befores+2026-11-14/,/\*\*Flows:\*\* F1, F3/,/no task claims it/]){if(!r.test(s)){console.log('missing',r);process.exitCode=1}}"
   node --test tests/skill-size.test.js tests/plan-skill-caps.test.js tests/skills.test.js
   ```

   預期第一行無輸出、exit 0；三個測試檔全綠。加的文字約 650 bytes，落在 22800 內（目前 21598）。

5. Commit：`docs: plan skill — Planned at stamp and Flows claim rules`。

## Coverage

| promise | task |
|---|---|
| 計畫表頭加 `**Planned at:** <sha>`，`ledger.js lint` 對缺這一行的表頭報錯，有測試。 | Task 2 |
| 計畫寫好後某任務 Files 裡的檔案被改過（`git diff --stat <sha>..HEAD` 非空），`ledger.js brief` 產生的該任務 brief 開頭多一行提醒，有測試。 | Task 2 |
| plan 的畫面任務用 `**Flows:**` 認領流程編號，design.md 有三條流程而只認領兩條時 lint 印出第三條，有測試。 | Task 1 |
| `skills/fankeel-plan/SKILL.md` 寫進 `**Planned at:**` 與 `**Flows:**` 兩條規則，大小在新上限內。 | Task 3 |
