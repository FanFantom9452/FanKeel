---
status: design-intent
last_verified: 2026-11-13
---

# TODO 條目讓人看懂缺口 — B 組：規則文件 Implementation Plan

**Goal:** 讓 docs/90-agent/reference/todo.md 與六個技能檔寫明新規則：標題寫成 `對象｜狀態`，description 寫成一行 `現在：… 缺什麼：… 不補會怎樣：…`。
**Architecture:** reference/todo.md 是規則全文（title、description 兩列的定義，加上 `todo.js new` 會拒絕什麼、todo-check 報哪兩個 error、station 面板怎麼顯示）；六個技能檔只在原本講 body 規則的那一行裡多加一句短句，指回 reference/todo.md。技能檔的新句子都接在原本那一行的同一行上，不新增行，所以既有 wording 測試的行號窗口不會移動。
**Tech Stack:** Node.js >=22.13（package.json `engines.node`），`node:test` + `node:assert/strict`，不加任何相依套件。
**Spec:** [2026-11-13-todo-gap-design.md](2026-11-13-todo-gap-design.md)

## Global Constraints

- Node 版本：`>=22.13`（package.json:7-9 `"engines": { "node": ">=22.13" }`）。
- 測試一律以單檔執行：`node --test <file>`；implementer 只跑自己任務的測試檔，不跑整套。
- commit 訊息格式（.fankeel/profile.json `commit.format`）：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`。本組的 commit 用 `docs(todo): …`。
- 不升版本：tests/contract.test.js:261-284 要求 package.json、.claude-plugin/plugin.json 與 18 個 skills/*/SKILL.md 的 `version:` 完全一致；版本在 land 時統一升，本組任何任務都不動 `version:` 行。
- 既有 wording 測試要保持綠燈，行號窗口不能移動：
  - tests/todo-skill-wording-a.test.js:12-23 — `read(rel).slice(line - 2, line + 2)`，skills/fankeel/SKILL.md:300、skills/fankeel-build/SKILL.md:623、skills/fankeel-audit/SKILL.md:217 的窗口要含 `todo.js new` 與 `「完成條件：」`，且不含 `at least 200 characters`。
  - tests/todo-skill-wording-b.test.js:12-26 — skills/fankeel-land/SKILL.md:240、skills/fankeel-retro-all/SKILL.md:77 窗口同上，且不含 `` `要做成：` is not reason ``；skills/fankeel-init/SKILL.md `slice(175, 190)` 要含 `thin body`、`「完成條件：」`，不含 `at least 200 characters together`。
  - tests/todo-reference-wording.test.js:12-20 — reference/todo.md 要含 `「完成條件：」` 與 `warning`，不含四句舊的 200 字下限說法。
  - tests/todo-plain-rule.test.js:10-22 — reference/todo.md 要含 `under 200 characters`、`plain language`、`token use is not a reason to shorten`、`plain-language.md`，不含 `at most 200 characters`、`a line over 200 characters`；skills/fankeel/SKILL.md 要含 `plain-language.md`。
- 語言：reference/todo.md 與技能檔是英文句子夾 CJK 標記，新句子照這個寫法；plan 本身用繁體中文。
- reference 頁會被 `scripts/docs-check.js` 檢查：反引號裡寫成 `name()` 的呼叫形式必須是 repo 裡已宣告的符號（scripts/docs-check.js:418-427）。A 組的 `gapOf`、`barTitle` 與本組同時建，本組文字不寫 `gapOf()` / `barTitle()`。
- 錯誤名稱照索引 `## 共用介面`：todo-check 的 kind 是 `no gap` 與 `no bar title`，都是 error。

## Risks

- 新句子接在原行時若不小心斷行，既有 wording 測試的窗口會移位 — Task 2、Task 3 — 改完先跑 tests/todo-skill-wording-a.test.js / tests/todo-skill-wording-b.test.js，確認原行號仍含 `todo.js new` 與 `「完成條件：」`。
- reference/todo.md 的新內容被 docs-check 的 prose 檢查（lib/plain.js `proseFindings`）挑出問題 — Task 1 — 改完跑 `node scripts/docs-check.js`，確認沒有指向 docs/90-agent/reference/todo.md 的 finding。
- `todo.js migrate` 產出的條目沒有三段標記，C 組上線後一個剛遷移的專案每條都會被 todo-check 報 `no gap` / `no bar title` — Task 3（init 那句）— init 的新句子明講遷移後要把標題與 description 改寫成新格式，讓 agent 知道這些 error 是預期要補的；migrate 本身是否要改不在本組範圍。
- 表格列裡的全形 `｜`（U+FF5C）若被誤打成半形 `|` 會切壞 markdown 表格 — Task 1、Task 2 — 新測試直接比對含 `｜` 的字串，打錯就紅。

## Task 1: reference/todo.md 寫明標題與 description 的格式

**Files:**
- Modify: `docs/90-agent/reference/todo.md:1-131` — frontmatter `last_verified`；表格 `title`、`description` 兩列（29-30）；body 段落末（61-63）加 station 面板三行顯示；`todo.js new` 那條（89-94）加拒絕條件；todo-check 段（122-131）加兩個 error
- Read: `docs/90-agent/plans/2026-11-13-todo-gap-index.md` — `## 共用介面` 的 `no gap`、`no bar title` 名稱與 detail 文字
- Read: `scripts/docs-check.js` — 418-427 行，reference 頁裡 `name()` 形式的符號檢查
- Test: `tests/todo-gap-wording-a.test.js`

**Interfaces:**
- Consumes: 索引共用介面的 `todo-check.js` kind 名稱 `no gap`、`no bar title`（C 組產出；本任務只在文件裡寫出名字，不呼叫程式）
- Produces: none

**Dispatch:** implementer, opus, high — 架構類任務（class architectural）一律 high

1. Write the failing test. 在 `tests/todo-gap-wording-a.test.js` 寫入：

   In `tests/todo-gap-wording-a.test.js`, the whole file:

   ```js
   'use strict';

   // todo-gap: the reference page states the title and description format —
   // 對象｜狀態, and one line 現在：… 缺什麼：… 不補會怎樣：… — and what refuses it.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');

   const page = () => fs.readFileSync(path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'todo.md'), 'utf8');
   const flat = () => page().replace(/\s+/g, ' ');

   test('the title row says 對象｜狀態 with one full-width ｜', () => {
     const row = page().split(/\r?\n/).find((l) => l.startsWith('| `title` |'));
     assert.ok(row, 'no title row');
     assert.ok(row.includes('對象｜狀態'), 'title row lacks 對象｜狀態');
     assert.ok(row.includes('28 columns'), 'title row lost the 28-column cap');
     assert.ok(row.includes('U+FF5C'), 'title row does not name the full-width bar');
   });

   test('the description row gives the three markers, the length and the code-term rule', () => {
     const row = page().split(/\r?\n/).find((l) => l.startsWith('| `description` |'));
     assert.ok(row, 'no description row');
     assert.ok(row.includes('`現在：<what happens today> 缺什麼：<what is missing> 不補會怎樣：<what it costs if nobody does it>`'), 'description row lacks the three-part line');
     assert.ok(row.includes('80 to 150 CJK characters'), 'description row lacks the length');
     assert.ok(row.includes('plain language'), 'description row lost plain language');
     assert.ok(row.includes('followed by a plain sentence saying what it is'), 'description row lacks the code-term rule');
   });

   test('todo.js new refuses a missing marker or ｜, and todo-check names both errors', () => {
     const text = flat();
     assert.ok(text.includes('a `--description` missing any of 現在：, 缺什麼： or 不補會怎樣：'), 'todo.js new rule missing');
     assert.ok(text.includes('a `--title` without exactly one ｜'), 'todo.js new title rule missing');
     assert.ok(text.includes('(`no gap`)'), 'todo-check no gap missing');
     assert.ok(text.includes('(`no bar title`)'), 'todo-check no bar title missing');
   });

   test('the station panel shows the three parts on three rows', () => {
     assert.ok(flat().includes('shows the three parts on three rows under the title'), 'station rule missing');
   });

   test('the existing plain-language rule stays', () => {
     const text = flat();
     assert.ok(text.includes('under 200 characters'));
     assert.ok(text.includes('token use is not a reason to shorten'));
     assert.ok(text.includes('plain-language.md'));
     assert.ok(text.includes('「完成條件：」'));
   });
   ```

2. Run it and watch it fail.

   ```
   node --test tests/todo-gap-wording-a.test.js
   ```

   預期：前四個 test 失敗（`title row lacks 對象｜狀態` 等），第五個通過。

3. Write the minimal implementation — 改 docs/90-agent/reference/todo.md 五處。

   (a) frontmatter 第 3 行 `last_verified: 2026-11-09` 改成：

   In `docs/90-agent/reference/todo.md`, line 3:

   ```md
   last_verified: 2026-11-13
   ```

   (b) 表格第 29、30 行整列換成下面兩列（其他列不動）：

   In `docs/90-agent/reference/todo.md`, lines 29-30:

   ```md
   | `title` | at most 28 columns, a CJK character counting two, written `對象｜狀態`: the thing the reader knows it by — 測試, 權限, station, 通知 — then one full-width ｜ (U+FF5C), then where it stands now, as in `測試｜整套才紅的兩個測試偶發` |
   | `description` | one line in plain language, in three parts, each once and in this order: `現在：<what happens today> 缺什麼：<what is missing> 不補會怎樣：<what it costs if nobody does it>`, about 80 to 150 CJK characters together, written for a reader who was not there; a code term such as `stage.agents` stays as it is, followed by a plain sentence saying what it is; no trailing link, since `link` carries it. `orient`, `todo.js list` and the station show it |
   ```

   (c) 第 61-63 行那段（`A \`done\` entry needs none. The station's project page opens a row's body under it on click. …`）換成：

   In `docs/90-agent/reference/todo.md`, lines 61-63:

   ```md
   A `done` entry needs none. The station's project page opens a row's body
   under it on click. Where a description carries the three markers, the
   station's TODO panel shows the three parts on three rows under the title —
   現在, 缺什麼, 不補會怎樣, the last one in bold — and one line where it does
   not. A reference page about the system is not where the work's own detail
   goes.
   ```

   (d) 第 89-94 行 `todo.js new` 那條換成（第一行指令不變，加第二句拒絕條件）：

   In `docs/90-agent/reference/todo.md`, lines 89-94:

   ```md
   - `node scripts/todo.js new --label <word> --title <title> --description <line> --state <state> --body <text>`,
     with `--link`, and `--group`, `--timing` and `--stamp` for a timed one,
     writes the file. It refuses an entry with no `--body`, a ready or decision entry whose body has no line beginning 「完成條件：」, and one that `scripts/docs-check.js` would fail as a reference
     page — a path that is gone, a symbol nothing declares, a cited line that no
     longer holds its quote — and leaves no file behind. In every state it also
     refuses a `--description` missing any of 現在：, 缺什麼： or 不補會怎樣：, or
     holding one twice or out of order, naming the marker that is wrong, and
     a `--title` without exactly one ｜ with text on both sides. A file the entry asks
     for, not yet written, is named without backticks.
   ```

   注意：測試把空白壓成一格後比對 `a \`--description\` missing any of 現在：, 缺什麼： or 不補會怎樣：` 與 `a \`--title\` without exactly one ｜`，換行位置可以不同，字要一樣。

   (e) 第 122-127 行 todo-check 的失敗清單，在 `a missing description;` 之後插入兩個 error，整段開頭改成：

   In `docs/90-agent/reference/todo.md`, lines 122-127:

   ```md
   `node scripts/todo-check.js` reads the folder and fails on: a `TODO.md` at the
   root beside a todo folder, which nothing reads; a committed entry file that is gone; an id that is not a
   kebab slug; a state outside the five; a missing title;
   a missing description; an entry that is not `done` whose description lacks
   現在：, 缺什麼： and 不補會怎樣：, each once and in that order (`no gap`), or
   whose title is not `對象｜狀態`, one full-width ｜ with text on both sides
   (`no bar title`); a `blocked` or `watch`
   entry with no `stamp`, no `group`, or a timing of the other state's kind; an
   `on:` with no `MM-DD`; a `done` entry with no `sha`; an open entry's `count:` or `refs:` line the tree no longer agrees with; a link that does not
   ```

   第 128-131 行（`resolve or lands on a plan, …` 到結尾）不動。

4. Run it and watch it pass，連同既有的三個 reference 測試與 docs-check：

   ```
   node --test tests/todo-gap-wording-a.test.js
   node --test tests/todo-plain-rule.test.js
   node --test tests/todo-reference-wording.test.js
   node scripts/docs-check.js
   ```

   預期：三個測試檔全綠；docs-check 沒有指向 docs/90-agent/reference/todo.md 的 finding。

5. Commit.

   ```
   git add docs/90-agent/reference/todo.md tests/todo-gap-wording-a.test.js
   git commit -m "docs(todo): reference states the 對象｜狀態 title and three-part description"
   ```

## Task 2: fankeel、fankeel-build、fankeel-audit 三個技能指回新格式

**Files:**
- Modify: `skills/fankeel/SKILL.md:300-300` — Task memory 表格「Work deliberately deferred」那一列，同一行內加一句
- Modify: `skills/fankeel-build/SKILL.md:623-623` — 「A new ask」第 1 點，同一行內加一句
- Modify: `skills/fankeel-audit/SKILL.md:217-217` — Drift 段開 TODO 的括號，同一行內加一句
- Read: `tests/todo-skill-wording-a.test.js` — 12-23 行的窗口（line−2 到 line+2），必須仍含 `todo.js new` 與 `「完成條件：」`
- Test: `tests/todo-gap-wording-b.test.js`

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, opus, high — 架構類任務（class architectural）一律 high

1. Write the failing test.

   In `tests/todo-gap-wording-b.test.js`, the whole file:

   ```js
   'use strict';

   // todo-gap: the three skills that state the TODO body rule also state the
   // title and description format, on the same line, pointing at reference/todo.md.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');

   const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8').split(/\r?\n/);

   for (const [rel, line] of [
     ['skills/fankeel/SKILL.md', 300],
     ['skills/fankeel-build/SKILL.md', 623],
     ['skills/fankeel-audit/SKILL.md', 217],
   ]) {
     test(rel + ':' + line + ' states 對象｜狀態 and the three-part description', () => {
       const text = read(rel)[line - 1];
       assert.ok(text.includes('todo.js new'), 'line moved: ' + rel);
       assert.ok(text.includes('「完成條件：」'), 'line moved: ' + rel);
       assert.ok(text.includes('`對象｜狀態`'), rel + ' lacks the title rule');
       assert.ok(text.includes('`現在：… 缺什麼：… 不補會怎樣：…`'), rel + ' lacks the description rule');
       assert.ok(text.includes('[reference/todo.md](../../docs/90-agent/reference/todo.md)'), rel + ' does not point at reference/todo.md');
     });
   }
   ```

2. Run it and watch it fail.

   ```
   node --test tests/todo-gap-wording-b.test.js
   ```

   預期：三個 test 都以 `lacks the title rule` 失敗。

3. Write the minimal implementation — 三處都是在原行內插字，不換行、不新增行。

   (a) skills/fankeel/SKILL.md 第 300 行，把 `(\`todo.js new\` refuses a ready or decision entry without it) — otherwise one \`TODO.md\` line` 中間插入一句，整行變成：

   In `skills/fankeel/SKILL.md`, line 300:

   ```md
   | Work deliberately deferred | one entry: `node <plugin>/scripts/todo.js new ... --body <text>` where the project keeps a `todo` bucket — no `TODO.md` is generated, and the body says where it came from, what it should become, and a 「完成條件：」 line for what counts as done (`todo.js new` refuses a ready or decision entry without it); the title is `對象｜狀態` and the description one plain-language line `現在：… 缺什麼：… 不補會怎樣：…`, as [reference/todo.md](../../docs/90-agent/reference/todo.md) defines them — otherwise one `TODO.md` line, linking to the detail, under the heading for what it is short of — under `## Blocked`, beneath a `### <timing>` whose next line is `on: MM-DD`, `after: <what>` or `upstream: <what>`; under `## Watch`, one whose next line is `if: <the event>`; either line ending in a `MM-DD` stamp |
   ```

   (b) skills/fankeel-build/SKILL.md 第 623 行整行變成：

   In `skills/fankeel-build/SKILL.md`, line 623:

   ```md
   1. **It neither blocks this task nor belongs to it** — one TODO entry (`todo.js new --body` in folder mode, body: source, target, a 「完成條件：」 line; title `對象｜狀態`, description `現在：… 缺什麼：… 不補會怎樣：…`, per [reference/todo.md](../../docs/90-agent/reference/todo.md); a `TODO.md` line in hand-written mode) under
   ```

   (c) skills/fankeel-audit/SKILL.md 第 217 行整行變成：

   In `skills/fankeel-audit/SKILL.md`, line 217:

   ```md
   TODO entry (folder mode: `todo.js new --state decision --body <text>`, body: source, target, a 「完成條件：」 line; title `對象｜狀態`, description `現在：… 缺什麼：… 不補會怎樣：…`, per [reference/todo.md](../../docs/90-agent/reference/todo.md); hand-written `TODO.md`: under `## Needs a decision`) naming what looks wrong, rather
   ```

   `｜` 是全形 U+FF5C，`…` 是 U+2026；skills/fankeel/SKILL.md 那列在 markdown 表格裡，半形 `|` 會多切出一格。

4. Run it and watch it pass，連同既有的窗口測試：

   ```
   node --test tests/todo-gap-wording-b.test.js
   node --test tests/todo-skill-wording-a.test.js
   node --test tests/todo-plain-rule.test.js
   ```

   預期：全綠。若 todo-skill-wording-a 報 `line moved`，代表插字時斷了行，把那行接回去，不要改測試窗口。

5. Commit.

   ```
   git add skills/fankeel/SKILL.md skills/fankeel-build/SKILL.md skills/fankeel-audit/SKILL.md tests/todo-gap-wording-b.test.js
   git commit -m "docs(skills): fankeel, build and audit point TODO titles and descriptions at reference/todo.md"
   ```

## Task 3: fankeel-land、fankeel-retro-all、fankeel-init 三個技能指回新格式

**Files:**
- Modify: `skills/fankeel-land/SKILL.md:240-240` — Task notes 表格「work deliberately deferred」那一列，同一行內加一句
- Modify: `skills/fankeel-retro-all/SKILL.md:77-77` — `backlog:` 轉 TODO 的括號，同一行內加一句
- Modify: `skills/fankeel-init/SKILL.md:182-182` — 遷移後補 body 的那一行，同一行尾加一句
- Read: `tests/todo-skill-wording-b.test.js` — 12-26 行的窗口：land:240、retro-all:77 的 line−2 到 line+2，init 的 `slice(175, 190)`
- Test: `tests/todo-gap-wording-c.test.js`

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, opus, high — 架構類任務（class architectural）一律 high

1. Write the failing test.

   In `tests/todo-gap-wording-c.test.js`, the whole file:

   ```js
   'use strict';

   // todo-gap: land, retro-all and init state the title and description format
   // beside the body rule they already carry, pointing at reference/todo.md.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');

   const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8').split(/\r?\n/);
   const LINK = '[reference/todo.md](../../docs/90-agent/reference/todo.md)';

   for (const [rel, line] of [
     ['skills/fankeel-land/SKILL.md', 240],
     ['skills/fankeel-retro-all/SKILL.md', 77],
   ]) {
     test(rel + ':' + line + ' states 對象｜狀態 and the three-part description', () => {
       const text = read(rel)[line - 1];
       assert.ok(text.includes('todo.js new'), 'line moved: ' + rel);
       assert.ok(text.includes('「完成條件：」'), 'line moved: ' + rel);
       assert.ok(text.includes('`對象｜狀態`'), rel + ' lacks the title rule');
       assert.ok(text.includes('`現在：… 缺什麼：… 不補會怎樣：…`'), rel + ' lacks the description rule');
       assert.ok(text.includes(LINK), rel + ' does not point at reference/todo.md');
     });
   }

   test('init:182 tells a migrated project to rewrite title and description', () => {
     const text = read('skills/fankeel-init/SKILL.md')[181];
     assert.ok(text.includes('「完成條件：」'), 'line moved: skills/fankeel-init/SKILL.md');
     assert.ok(text.includes('`對象｜狀態`'), 'init lacks the title rule');
     assert.ok(text.includes('`現在：… 缺什麼：… 不補會怎樣：…`'), 'init lacks the description rule');
     assert.ok(text.includes('`no gap`') && text.includes('`no bar title`'), 'init does not name the two errors');
     assert.ok(text.includes(LINK), 'init does not point at reference/todo.md');
   });
   ```

2. Run it and watch it fail.

   ```
   node --test tests/todo-gap-wording-c.test.js
   ```

   預期：三個 test 都以 `lacks the title rule` 失敗。

3. Write the minimal implementation — 三處都在原行內插字，不換行、不新增行。

   (a) skills/fankeel-land/SKILL.md 第 240 行整行變成：

   In `skills/fankeel-land/SKILL.md`, line 240:

   ```md
   | work deliberately deferred | folder mode: a new entry via `todo.js new` (title ≤ 28 columns, CJK as two, written `對象｜狀態`; description one plain-language line `現在：… 缺什麼：… 不補會怎樣：…`, per [reference/todo.md](../../docs/90-agent/reference/todo.md); body: source, target, a 「完成條件：」 line); hand-written `TODO.md`: one line, under the heading for what it is short of — under `## Blocked`, beneath a `### <timing>` whose next line is `on: MM-DD`, `after: <what>` or `upstream: <what>`; under `## Watch`, one whose next line is `if: <the event>`; either line ending in a `MM-DD` stamp; step 2's `todo-check` ran before this note existed, so run it again once the notes land |
   ```

   (b) skills/fankeel-retro-all/SKILL.md 第 77 行整行變成：

   In `skills/fankeel-retro-all/SKILL.md`, line 77:

   ```md
   with `todo.js new --state decision` (body ends 「完成條件：」 line; title `對象｜狀態`, description `現在：… 缺什麼：… 不補會怎樣：…`, per [reference/todo.md](../../docs/90-agent/reference/todo.md)); 匯出 ZIP 回傳; or neither. Nothing is
   ```

   (c) skills/fankeel-init/SKILL.md 第 182 行整行變成（原句結尾的 ` A` 留在行尾，接下一行的 `` `no reason` warning ``）：

   In `skills/fankeel-init/SKILL.md`, line 182:

   ```md
     on the old `TODO.md` finds the commit that brought it in) in three parts: where it came from, what it should become, and a 「完成條件：」 line saying what counts as done. Its title is rewritten as `對象｜狀態` and its description as one plain-language line `現在：… 缺什麼：… 不補會怎樣：…`, per [reference/todo.md](../../docs/90-agent/reference/todo.md) — a migrated entry has neither, and todo-check reports each as an error (`no gap`, `no bar title`) until it does. A
   ```

4. Run it and watch it pass，連同既有的窗口測試：

   ```
   node --test tests/todo-gap-wording-c.test.js
   node --test tests/todo-skill-wording-b.test.js
   ```

   預期：全綠。若 todo-skill-wording-b 報 `line moved`，代表插字時斷了行，把那行接回去，不要改測試窗口。

5. Commit.

   ```
   git add skills/fankeel-land/SKILL.md skills/fankeel-retro-all/SKILL.md skills/fankeel-init/SKILL.md tests/todo-gap-wording-c.test.js
   git commit -m "docs(skills): land, retro-all and init point TODO titles and descriptions at reference/todo.md"
   ```

## Coverage

| promise | task |
|---|---|
| docs/90-agent/reference/todo.md:29-51 改寫 title 與 description 的定義。 | Task 1 |
| 重複寫法規則的技能檔一起改：skills/fankeel/SKILL.md（Task memory 那一列）、fankeel-land、fankeel-audit、fankeel-build、fankeel-init、fankeel-retro-all。 | Task 2（fankeel、fankeel-build、fankeel-audit）, Task 3（fankeel-land、fankeel-retro-all、fankeel-init） |
