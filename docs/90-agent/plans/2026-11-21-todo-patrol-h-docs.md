---
status: design-intent
task: task-20261120T223132
---

# TODO 全表盤點 — H docs Implementation Plan

**Goal:** 頁面 task 的 implementer 在動工前就拿到 render 探針的量尺與自跑指令（render-9）；k-ready 計畫 Task 3 的兩處文件寫完（group brain 的審查檔名、users.md 的 `nature:` 與 `## Screens`），遠端 chip 的實按確認已交給 G 組後，封存 k-ready 計畫並關掉 station-ui-21。
**Architecture:** render-9 只改 `skills/fankeel-build/SKILL.md`：在 implementer 回傳規則之後加一段，說頁面 task 的「where it fits」那一行帶上 `lib/probes/a11y.js` 的 `TAP = 44`、`GAP = 8`、`mobile: false`、412 與 1280 兩個寬度，回傳多每個寬度一行 `a11y <width>: <n> findings`；同檔刪掉 reviewer prompt 裡三段事故括號，淨變化 -2 bytes，守住 46900 的上限。k-ready 的文件照該計畫 Task 3 第 1 步的文字寫，Shell 句原文不動、行尾補一句 `/m` 的兩分頁。封存與關檔要在 session 裡做，因為要在另一份計畫的 ledger 記 `complete 3`、跑 `archive.js` 與 `todo.js done`。
**Tech Stack:** Node ≥ 22.13（`package.json` engines），`node --test`；沒有新依賴，沒有新程式碼。
**Spec:** [survey.md](../records/task-20261120T223132/survey.md)
**Planned at:** 3dfa3bc99

## Global Constraints

- 這個 repo 沒有 `CLAUDE.md`；慣例在 `CONTRIBUTING.md`：skill 保持薄（`CONTRIBUTING.md:23`）；版本號只由 `scripts/version.js` 改（`CONTRIBUTING.md:29`），不手改任何 `version:` 行。
- `skills/fankeel-build/SKILL.md` 的上限是 46900 bytes（`tests/skill-size.test.js:19`），planned-at 時是 46895。Task 1 的增刪算好是 +484、-486，改完應是 46893；超過 46900 就是 `tests/skill-size.test.js` 紅，不能靠改上限解決（那個檔不歸這組）。
- `skills/fankeel-build/SKILL.md` 已被測試鎖住的字：`no way past`（`tests/skills.test.js:1459`、`tests/render-json-repo.test.js:61`）、`design.md, whose flow table it walks row by row (with no plan too)`（`tests/render-walk.test.js:150`）、`**A task that changes a page gets a second reviewer**`（`tests/skill-task-check.test.js:43`）、第 4 步的 `review-<n>.txt`（`tests/skills.test.js:928`）：這幾句不改。
- `lib/probes/a11y.js:11-12` 是 `TAP = 44`、`GAP = 8`；`:118`、`:120` 量的時候是 `mobile: false`；探針輸出寫在 `<out>/render.a11y.json` 的 `findings`（`scripts/render.js:604-608`，單頁的 stem 是 `render`）。SKILL.md 寫的數字照抄這幾行。
- `agents/fankeel-brain.md`：`tests/agents.test.js:424` 鎖著 `that group's own, named in your brief — no `json gate` block` 一句；`tests/brief.test.js:130`、`:132` 鎖著 group 與 `build close` 兩句：新規則不插進這幾句中間。
- `docs/02-architecture/users.md`：`last_verified: 2026-11-18` 不能動（`tests/worktree-land-order.test.js:53`）；要留著 `` `/v2` ``、`` `station-ui/` ``、`React 19.3.1`、`Vite 8.3.8`、`` `assets/station-v2/` ``、`roles ↔ render.json: match`（同檔 :44-52）；`## Frame`、`## Roles` 與角色表頭照舊（`tests/users-doc.test.js:15-21`）。頁面本身是英文。
- `nature:` 是一行、不加清單符號，值取 `tool`、`saas`、`app`、`landing`（`lib/designtraits.js:12`、`:43`）；`## Screens` 每行 `- <screen> — kind: <kind>`，kind 只用 `skills/fankeel-design/rules/screen-jobs.md:16-22` 表上的（`dashboard`、`pricing`、`sign-in`、`sign-up`、`onboarding`、`integrations`、`phone-home`）。
- 每個 task 做完關它那條 TODO：`node F:/ymlab/fankeel-dist/scripts/todo.js done <id>`，在 `F:/ymlab/fankeel` 下跑（index 的說明）。
- dispatch 的實作者只跑自己的測試指令，不跑全套。

## Risks

- 三段事故括號的原文若在 planned-at 之後被別人改過，Task 1 的刪除對不上，位元組預算就不夠 — Task 1 — 第 3 步刪之前先確認三段原文逐字都在；第 4 步印的大小不是 46893 就停下回報 `blocked:`，不要另找別段刪。
- users.md 加了 `nature: tool, app` 與 `kind:` 之後，`scripts/design-traits.js` 在這個 repo 會多載 `screen-jobs` 與 `app` 兩個模組；有測試若從 repo 根目錄跑它並比對整串輸出就會紅 — Task 2 — 第 4 步跑 `tests/design-traits*.test.js` 與 `tests/design-screen-jobs-docs.test.js`（`tests/design-traits-phone.test.js:36-39` 已刻意從空資料夾跑）。
- G 組的計畫若沒寫 k-ready Task 3 的遠端 chip 實按，這組封存 k-ready 就會把那項弄丟 — Task 2 — 第 6 步先 grep G 的計畫，沒有就停在那裡，不記 `complete`、不封存、不關 station-ui-21。
- `archive.js` 只接 git 認得的檔（`scripts/archive.js` 的 `git ls-files --error-unmatch`）；k-ready 計畫與它的 notes 都已提交過 — Task 2 — 第 7 步它印錯誤就照錯誤處理，不要手動 `git mv`。

## Task 1: 頁面 task 的 dispatch 帶上 render 探針的量尺，implementer 交回前自己跑一次

**Files:**
- Modify: `skills/fankeel-build/SKILL.md` — :249 之後加量尺與自跑指令一段；:386、:407、:408 各刪一段事故括號
- Test: `tests/build-page-rulers.test.js` — 新檔，鎖住量尺段落，數字比對 `lib/probes/a11y.js` 的 `TAP`、`GAP`
- Read: `lib/probes/a11y.js` — `TAP`、`GAP`（:11-12）與 `mobile: false`（:118、:120），量尺的數字從這裡抄
- Read: `scripts/render.js` — `--viewport`、`--a11y`、`--out` 的用法（:12、:41-42）與 `render.a11y.json` 寫在哪（:604-608）
- Read: `tests/skill-size.test.js` — :19 的 46900 上限

**Interfaces:**
- Consumes: none
- Produces: none

**Flows:** none

**Dispatch:** implementer, sonnet — 文字由計畫給齊，照抄加位元組檢查。

1. Write the failing test. 新建 `tests/build-page-rulers.test.js`：

```js
'use strict';
// render-9: a page task's dispatch carries the render probe's rulers before
// any code is written, and the implementer returns the probe's findings.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const flat = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\s+/g, ' ');

test('the build skill hands a page task the a11y probe\'s numbers and its self-run command', () => {
    const t = flat('skills/fankeel-build/SKILL.md');
    const probe = fs.readFileSync(path.join(ROOT, 'lib', 'probes', 'a11y.js'), 'utf8');
    const tap = /const TAP = (\d+);/.exec(probe)[1];
    const gap = /const GAP = (\d+);/.exec(probe)[1];
    assert.ok(t.includes('the render probe\'s rulers'), 'the where-it-fits line names the rulers');
    assert.ok(t.includes('every control ' + tap + 'x' + tap + 'px, ' + gap + 'px apart'), 'rulers drifted from lib/probes/a11y.js');
    assert.match(t, /measured with `mobile: false` at 412 and 1280 wide/);
    assert.match(t, /`a11y <width>: <n> findings` line per width/);
    assert.match(t, /render\.js <page> --viewport <width>,900 --a11y --out \.fankeel\/build\/render\/self/);
    assert.match(t, /`a11y <width>: unreached — <why>`/);
});

test('the three incident asides that paid for the rulers stay out of the reviewer prompt', () => {
    const t = flat('skills/fankeel-build/SKILL.md');
    assert.doesNotMatch(t, /2026-11-10: verify found/);
    assert.doesNotMatch(t, /2026-11-03: a warn-mode/);
    assert.doesNotMatch(t, /2026-11-06: two verify rounds/);
});
```

它比對 `lib/probes/a11y.js` 的 `TAP`、`GAP`，探針的數字改了、skill 沒跟著改就會紅。跑：

```
cd F:/ymlab/fankeel && node --test tests/build-page-rulers.test.js
```

預期：兩條都紅（第一條停在 `the where-it-fits line names the rulers`，第二條停在 `2026-11-10: verify found`）。

2. Write the rulers. 在 `skills/fankeel-build/SKILL.md`，:249 這一行

```
   naming what reddens it is a finding before the reviewer reads anything.
```

之後、:250 的 `   Save the return as it came, to` 之前，插入這六行（每行開頭三個空格，和上下文一樣），寫進 `skills/fankeel-build/SKILL.md`：

```md
   A page task's where-it-fits line carries the render probe's rulers:
   every control 44x44px, 8px apart, measured with `mobile: false` at 412
   and 1280 wide (`lib/probes/a11y.js`), so `pointer-coarse:` never counts.
   Its return adds one `a11y <width>: <n> findings` line per width, from
   `node <plugin>/scripts/render.js <page> --viewport <width>,900 --a11y --out .fankeel/build/render/self`
   (the `findings` in `render.a11y.json`), or `a11y <width>: unreached — <why>`.
```

3. Write the cuts that pay for it. 在 `skills/fankeel-build/SKILL.md`，刪掉下面三段（每段連同開頭的一個空格，句尾的 `.` 留著）：

:386 句尾，從 ` (2026-11-10:` 到 `changed files' tests)`：

```
 (2026-11-10: verify found tests/map-reading-order.test.js red because a new inline require merged two import loops, and tests/inject-machine.test.js red only at the worktree path, while build's review ran only the changed files' tests)
```

:407 句尾，從 ` (2026-11-03:` 到 `was tested)`：

```
 (2026-11-03: a warn-mode verdict with no decision suppressed a pre-answer ask; only block was tested)
```

:408 句尾，從 ` (2026-11-06:` 到 `was green)`：

```
 (2026-11-06: two verify rounds caught a hook that never passed `sight` and unreached Desktop and fallback branches while every unit test was green)
```

改完 :386 的句尾是 `not the short main path.`，:407 是 `is a finding.`，:408 是 `needs a test through the public entry that reaches it, since a green leaf helper proves neither.`

4. Run it and watch it pass：

```
cd F:/ymlab/fankeel && node --test tests/build-page-rulers.test.js tests/skill-size.test.js tests/skills.test.js tests/skill-task-check.test.js tests/render-walk.test.js tests/render-json-repo.test.js tests/brief-build-rules.test.js tests/skills-refs.test.js
cd F:/ymlab/fankeel && node -p "require('fs').statSync('skills/fankeel-build/SKILL.md').size"
```

預期：測試全綠；第二行印 `46893`（不可超過 46900）。紅了回報 `blocked:` 並附輸出，不要改別的檔。

5. Commit：

```
skills/fankeel-build/SKILL.md
tests/build-page-rulers.test.js

docs(build): a page task's dispatch carries the render probe's rulers, and its return the probe's findings per width (render-9)
```

6. 關 TODO（session，commit 之後）：

```
cd F:/ymlab/fankeel && node F:/ymlab/fankeel-dist/scripts/todo.js done render-9
cd F:/ymlab/fankeel && git add -u docs/90-agent/todo && git commit -m "docs: 關 render-9" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Task 2: group brain 的審查檔名、users.md 的 nature 與 Screens；確認 chip 實按在 G 組後封存 k-ready

**Files:**
- Modify: `agents/fankeel-brain.md` — `## On a build stage` 的 `hands:` 那條（:128-133）之後加一條 group brain 的審查檔名；:144 的 `review-<n>.txt` 改成 `review-<plan stem>-<n>.txt`
- Modify: `docs/02-architecture/users.md` — 第 9 行後加 `nature: tool, app`；第 14 行 Shell 句行尾補一句 `/m` 兩分頁；檔尾加 `## Screens`
- Test: `tests/brief-group.test.js` — 檔尾加 brain 規則那條（k-ready 計畫 :570-578 的原文）
- Delete: `docs/90-agent/plans/2026-11-19-station-redesign-k-ready.md` — 由 `scripts/archive.js` 搬進封存區（只在第 6 步確認 G 組接手 chip 實按之後）
- Delete: `docs/90-agent/plans/2026-11-19-station-redesign-k-ready-notes.md` — 和計畫一起被 `archive.js` 搬走
- Read: `docs/90-agent/plans/2026-11-21-todo-patrol-g-scripts.md` — G 組的實按 task 有沒有列 k-ready Task 3 的遠端 chip（只 grep，不改）
- Modify: `docs/90-agent/plans/2026-11-19-station-redesign-index.md:99` — K ready 列的連結改到封存區
- Read: `scripts/archive.js` — 用法 `node scripts/archive.js <page.md>...`，它 `git mv` 並把 `status:` 改成 `current`
- Read: `lib/designtraits.js` — `nature:`（:43）與 `kind:`（:58）怎麼被讀
- Read: `skills/fankeel-design/rules/screen-jobs.md` — :16-22 可用的 kind
- Read: `station-ui/src/components/Shell.tsx` — Shell 句點名的檔，不改
- Read: `station-ui/src/components/Mobile.tsx` — :78、:85 `/m` 的兩個分頁 現在、完成與 session 頁

**Interfaces:**
- Consumes: none
- Produces: `docs/02-architecture/users.md` 的遠端 chip 句 — 這組寫完 `nature:`、Shell 句與 `## Screens` 並 commit 之後，G 才在實按看到 `hooks/pane.ts:758` 的 toast 時，於 `The chip is a dot when connected, …` 那行之後插入 chip 句；這組不寫那一句

**Flows:** none

**Dispatch:** in-session — 最後兩步要在另一份計畫的 ledger 記 `complete 3`、跑 `archive.js` 與 `todo.js done`，這些由握著 ledger 的 session 做；前面的兩處文件是照抄，分出去反而要多交接一次。

1. Write the failing test. 在 `tests/brief-group.test.js` 檔尾（:94 之後）空一行加上：

```js
test('a group brain saves each review under its plan stem, on the Agents path and the Workflow path', () => {
  const text = fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-brain.md'), 'utf8').replace(/\s+/g, ' ');
  assert.match(text, /A group brain saves each review as `review-<plan stem>-<n>\.txt`, not the skill's `review-<n>\.txt`/);
  assert.match(text, /Save each `implementer` to `review-<plan stem>-<n>\.txt` beside your report/);
});
```

`test`、`assert`、`fs`、`path` 檔頭已經 require 過（:9-12）。跑：

```
cd F:/ymlab/fankeel && node --test tests/brief-group.test.js
```

預期：只有這條紅，前四條照舊綠。users.md 的三處不加常駐測試：鎖 users.md 的測試檔都不歸這組，第 4 步用 design-traits 的輸出與 `git grep` 確認。

2. Write the brain rule. 在 `agents/fankeel-brain.md` 的 `## On a build stage`，:133 那行 `` `hands: <n>, <n>`. `` 之後、:134 `- A group goes as one Workflow` 之前，插入這條，寫進 `agents/fankeel-brain.md`：

```md
- A group brain saves each review as `review-<plan stem>-<n>.txt`, not
  the skill's `review-<n>.txt`: two plans built at once share one task
  directory, and each has a task 1.
```

`agents/fankeel-brain.md` :144 的 `` per task. Save each `implementer` to `review-<n>.txt` beside your report, `` 這一行換成：

```md
  per task. Save each `implementer` to `review-<plan stem>-<n>.txt` beside your report,
```

3. Write users.md. 在 `docs/02-architecture/users.md`，第 9 行（`fankeel keeps long Claude Code tasks …`）之後空一行插入：

```md
nature: tool, app
```

`docs/02-architecture/users.md` 第 14 行（`- Shell:` 那行）原文不動，只在行尾、`?full=1` 與它後面的括號引用之後接一個空格，加上這一句：

```md
The phone page at `/m` has two tabs, 現在 and 完成, and opens a session from its row.
```

`docs/02-architecture/users.md` 檔尾 `roles ↔ render.json: match` 之後空一行加上：

```md
## Screens

- 現在 (Now: the sessions waiting at a gate and what is running, on one screen) — kind: dashboard
- 工作 (Work: a task card with its tabs Diff, Gate, Dispatch, Trail and Chat, and the drawer of changed files)
- 檔案 (Files: the tree, search, content and diff against HEAD, and editing)
- 回顧 (Review: overview, dashboard, explore and spend over tasks and versions) — kind: dashboard
- 偏好 (Preferences: the settings page, moved into the frame as it was)
- /m 現在 (phone: the gate cards on top, then the running sessions) — kind: phone-home
- /m 完成 (phone: the tasks that finished)
- /m session (phone: one session, its chat and its changed files)
- /m 檔案 (phone: a changed file, read only)
- Pane overview (the side pane inside Claude Code: does this session need me now) — kind: dashboard
```

4. Run it and watch it pass, then the tests that lock these two files, and see the app rules load：

```
cd F:/ymlab/fankeel && node --test tests/brief-group.test.js tests/agents.test.js tests/brief.test.js tests/brief-build-rules.test.js tests/users-doc.test.js tests/worktree-land-order.test.js tests/design-traits.test.js tests/design-traits-nature.test.js tests/design-traits-phone.test.js tests/design-screen-jobs-docs.test.js
cd F:/ymlab/fankeel && node scripts/design-traits.js
cd F:/ymlab/fankeel && git grep -n -e "^nature: tool, app$" -e "^## Screens$" -e "The phone page at .*/m.* has two tabs" -- docs/02-architecture/users.md
```

預期：測試全綠；`design-traits.js` 印出的行裡有 `operate	…	nature: tool, app`、`screen-jobs	…	users.md declares kind:`、`app	…	nature: tool, app` 三行。`git grep` 印三行。紅了先看是不是 Risks 第二條；只有 `tests/brief-group.test.js` 歸這組，別的測試檔不改。

5. Commit：

```
agents/fankeel-brain.md
docs/02-architecture/users.md
tests/brief-group.test.js

docs(users): users.md declares nature, screens and the /m tabs; group brains name review files by plan stem (station-ui-21)
```

記下這個 commit 的 sha 與它的父 sha，第 7 步的 `--range` 用。

6. 確認遠端 chip 的實按已寫在 G 組（只讀）：

```
cd F:/ymlab/fankeel && git grep -n -i -e "chip" -e "遠端" -- docs/90-agent/plans/2026-11-21-todo-patrol-g-scripts.md
```

要有一行落在 G 的 `Dispatch: user` task 裡，寫明 k-ready Task 3 的遠端 chip 實按（閒置按一次、跑 turn 時再按一次、記下 toast 原文）。沒有這行、或 G 的計畫檔還不存在：停在這裡，不做第 7 步，回報 `blocked: G 的計畫沒有接 k-ready Task 3 的遠端 chip 實按`；station-ui-21 保持開著。

7. 有那一行才做：在 k-ready 的 ledger 記 Task 3 完成（文件在第 5 步的 commit，chip 實按交給 G），封存計畫與 notes，關 station-ui-21：

```
cd F:/ymlab/fankeel && node F:/ymlab/fankeel-dist/scripts/ledger.js --plan docs/90-agent/plans/2026-11-19-station-redesign-k-ready.md --range <parent sha>..<step 5 sha> complete 3 "brain review file name and users.md nature/Screens landed; the Desktop chip press moved to 2026-11-21-todo-patrol-g-scripts.md"
cd F:/ymlab/fankeel && node F:/ymlab/fankeel-dist/scripts/ledger.js --plan docs/90-agent/plans/2026-11-19-station-redesign-k-ready.md show
cd F:/ymlab/fankeel && node scripts/archive.js docs/90-agent/plans/2026-11-19-station-redesign-k-ready.md docs/90-agent/plans/2026-11-19-station-redesign-k-ready-notes.md
cd F:/ymlab/fankeel && node F:/ymlab/fankeel-dist/scripts/todo.js done station-ui-21
```

封存後，`docs/90-agent/plans/2026-11-19-station-redesign-index.md:99` 的 K ready 列還連到 plans/ 底下的舊位置。把那一列的連結改成和其他已封存列同樣的寫法：`[2026-11-19-station-redesign-k-ready.md](../../99-archive/2026-11-19-station-redesign-k-ready.md)`，再跑 `node F:/ymlab/fankeel-dist/scripts/docs-check.js` 確認沒有死連結，一起 commit。

預期：`show` 印 `done 3 of 3`；`archive.js` 把兩個檔 `git mv` 進封存區並把狀態改成 `current`。`show` 不是 `done 3 of 3` 就不封存，回報它印的內容。然後 commit `archive.js` 搬動的兩個檔與 station-ui-21 的 TODO 檔：

```
docs: 封存 station 重新設計 k-ready 計畫；遠端 chip 的 Desktop 實按交給 todo-patrol G（station-ui-21）
```

## Coverage

| promise | task |
|---|---|
| render-9 渲染審查｜量尺沒先給實作 — skills/fankeel-build/SKILL.md:455 沒先把 44px、8px 等量尺交給實作者 — do now | Task 1 |
| render-9 完成條件：fankeel-build 給頁面 task 的 brief 帶上探針的量尺與自跑指令；implementer 回傳附上探針結果 | Task 1（第 2 步的段落；回傳的 `a11y <width>:` 行） |
| render-9 完成條件：有測試或 lint 驗證 brief 含這段 | Task 1 第 1 步的 `tests/build-page-rulers.test.js` |
| station-ui-21 k-ready 計畫｜第三項沒做 — 計畫 :548 的 Task 3 沒做；兩處文件可以現在改，遠端 chip 要你在 Desktop 實按，併進 Pane Desktop 那條 — do now | Task 2 |
| station-ui-21 完成條件：agents/fankeel-brain.md 寫明 group brain 的審查檔名是 `review-<plan stem>-<n>.txt` | Task 2 第 1 步的測試、第 2 步的文字 |
| station-ui-21 完成條件：docs/02-architecture/users.md 有 `nature: tool, app`、V4 頂列與 /m 的那句、以及 `## Screens` | Task 2 第 3 步 |
| station-ui-21 完成條件：使用者已在 Desktop 按過遠端 chip，被拒的 toast 文字已記下 | struck — 歸 G 組的 `Dispatch: user` task（index 第 41 行），chip 句照 `## 共用介面` 的 users.md 那列由 G 寫；這組只在第 6 步確認 G 有接 |
| station-ui-21 完成條件：已執行 `node scripts/archive.js docs/90-agent/plans/2026-11-19-station-redesign-k-ready.md docs/90-agent/plans/2026-11-19-station-redesign-k-ready-notes.md` | Task 2 第 7 步 |
