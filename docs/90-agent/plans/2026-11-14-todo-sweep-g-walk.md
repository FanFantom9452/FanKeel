---
status: design-intent
last_verified: 2026-11-14
---

# 設計走查 Implementation Plan

**Goal:** design.md 的流程表加編號與「看到什麼算完成」，render-reviewer 在 design gate 前、build、verify 逐列走每條流程，走不通回 `stuck:`，而帶 `stuck:` 的回覆讓 `ledger.js complete --render` 拒絕完成。
**Architecture:** 走查的形狀寫在 `agents/fankeel-render-reviewer.md`，拒絕寫在 `lib/shots.js` 的 `renderFileRefusal`（`ledger.js` 的 `renderNote` 與 `task.js stage --render` 都經過它，所以有 plan 與無 plan 兩條路一起擋）；三個 skill 只改交給審查的東西與證據表。`tests/fixtures/broken-flow/` 種一頁存檔按鈕失效、沒有取消的購物清單，當驗收頁。
**Tech Stack:** Node `>=22.13`（`package.json` engines），`node --test`，無任何 dependency；瀏覽器那一條測試走 `scripts/render.js --act`，沒有 Chromium 系瀏覽器時 skip。
**Spec:** [2026-11-14-todo-sweep-index.md](2026-11-14-todo-sweep-index.md)
**Planned at:** ce8a70565

## Global Constraints

本 repo 沒有 `CLAUDE.md`，`CONTRIBUTING.md` 代替它（`.fankeel/map.md` 的 tree 列）。以下逐字取自來源：

- `lib/*.js`：「Pure functions, tested directly. Nothing in `lib/` reaches into `scripts/` or `hooks/` — only the other direction.」（`CONTRIBUTING.md:20`）
- Skills：「Keep an operation's skill thin. Do not copy routing tables, domain rules, or shared conventions out of the skill that owns them and into a wrapper.」（`CONTRIBUTING.md:23`）
- Tests：「`node --test`. Every exported name needs an importer, and a new file has to be staged (`git add`) before `tests/source.test.js` can see it.」（`CONTRIBUTING.md:24`）——新的 `stuckLines` 由 `tests/render-walk.test.js` import；新測試檔與 fixture 建好就 `git add`。
- Version numbers：「Run it to move the number. … hand-editing any one of them is how they stop agreeing.」（`CONTRIBUTING.md:29`）——本組不動版本號，land 時跑 `scripts/version.js`。
- `package.json` 沒有 `dependencies` 也沒有 `devDependencies`；不得新增。`engines.node` 是 `>=22.13`。
- 測試指令：`npm test` 是 `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`；`test:fast` 另加 `--test-skip-pattern=@slow`。需要瀏覽器的測試名稱尾端帶 ` @slow`，並以 `findBrowser()`（`scripts/render.js`）決定 skip，比照 `tests/render-act-key.test.js:24`。
- skill 大小上限由 group A 改成（`## 共用介面`）：`'fankeel-build': 44600`、`'fankeel-verify': 19500`、`'fankeel-design': 19400`；改動前的實測是 build 43984、verify 18597、design 17773 bytes。超過就在本組任務裡縮字，不得再改 `tests/skill-size.test.js`。
- `lib/shots.js` 用四格縮排、`'use strict'`、`node:` 前綴的 require。
- 檔案歸屬：`.fankeel/map.md` 的 filing——`tests/fixtures` 是 `data (raw data, not documents)`，`docs/90-agent/plans` 是 `plan`。
- 派出去的 implementer 只跑自己的測試檔（`node --test tests/render-walk.test.js`），全套由 parent 在 commit 前以 `suite.js --fast` 跑。

## Risks

- `## 共用介面` 的 `stuck:` 列寫的是「`lib/shots.js` 的 `verdictRefusal` 遇到 `stuck:` 行拒絕」，但 `--render <file>` 的內容其實由 `renderFileRefusal`（`lib/shots.js:178`）讀，`ledger.js:558` 的 `renderNote` 呼叫它；`verdictRefusal`（`lib/shots.js:269`）只在沒給 `--render` 時出場，手上沒有檔案文字 — Task 1 — 先讀 `scripts/ledger.js:553-605` 確認這條路徑，把檢查放在 `renderFileRefusal`，`verdictRefusal` 只在訊息裡多說一句「不得有 `stuck:` 行」。
- `tests/render-reviewer-layout.test.js:21-22` 釘住 build 與 verify 交給審查的句子前半，`tests/render-reviewer-layout.test.js:32,53` 釘住 `## Return` 的 `fix` 條件原文，`tests/design-use-block.test.js:26-62` 釘住 Flow 段落與 `## Return` 必須含 `stuck:`、`polish` — Task 1、Task 2 — 改動只在這些被釘字串之後插入，改完先跑這兩個測試檔。
- group A 還沒落地時，build 只剩 16 bytes、design 127 bytes — Task 2 — 動筆前先看 `tests/skill-size.test.js` 的 `CAPS` 是否已是 44600／19500／19400，不是就停下等 A。
- 瀏覽器測試依賴 `render.js` 在 `expect` 失敗時丟出 `step <n> (expect <sel>): <why>`（`scripts/render.js:506,520`），且本機要有瀏覽器（使用者記憶：suite 需要 `FANKEEL_BROWSER` 指向 Chrome 全路徑） — Task 1 — 沒有瀏覽器時該測試 skip，其餘四條不靠瀏覽器仍會紅綠。
- 判決 2 的翻案條件：逐列走查讓 render-reviewer 單次超過約 60 次 request，或漏抓種下的斷流程，就要把外觀與流程拆成兩次派工 — 不在本組任務 — land 時記一條 watch，不在這裡拆。

## Task 1: 走不通就擋——`stuckLines`、斷流程測試頁、render-reviewer 逐列走查

**Files:**
- Modify: `lib/shots.js` — 新增並匯出 `stuckLines(text)`；`renderFileRefusal` 遇到任何 `stuck:` 行就拒絕；`verdictRefusal` 的訊息多一句
- Modify: `agents/fankeel-render-reviewer.md` — `## Input` 加 design.md 流程表；`## Walkthrough` 改成逐列走每條流程、多一欄「can go back or cancel」、文案一致與鍵盤；`## Return` 把 `stuck:` 併入 `fix`，加 `walk F<n>: ok` 行與 `notes:`（品味不擋）
- Read: `lib/ledger.js` — `renderShips`（:121）的判定照舊，不改
- Read: `scripts/ledger.js` — `renderNote`（:556-561）呼叫 `renderFileRefusal`；`renderRefusal`（:571-605）
- Read: `scripts/task.js` — :938 同樣呼叫 `renderFileRefusal`，無 plan 路線因此一起擋
- Read: `scripts/render.js` — `findBrowser` 的匯出、`--act` 失敗訊息（:506,520）
- Read: `lib/act.js` — steps 檔的格式（`click`、`type`、`expect`）
- Read: `tests/ledger-render.test.js` — `pageRepo`、`inRepo` 的寫法（:59-146），本任務照抄一份進自己的測試檔
- Read: `tests/tmp.js` — tmp(prefix) helper
- Read: `tests/task-render-gate-shared.js` — `A`、`run`、`atBuild`（:13-41），task.js 那條測試直接 require 它
- Read: `lib/registry.js` — `readSession`（:209），確認被拒後 task 仍在 build
- Test: `tests/render-walk.test.js`
- Test: `tests/fixtures/broken-flow/index.html`
- Test: `tests/fixtures/broken-flow/design.md`
- Test: `tests/fixtures/broken-flow/F1.act.json`
- Test: `tests/fixtures/broken-flow/F2.act.json`
- Test: `tests/fixtures/broken-flow/review-stuck.md`
- Test: `tests/fixtures/broken-flow/review-ok.md`

**Interfaces:**
- Consumes: none（group A 的上限與本任務無關：本任務不改 skill）。
- Produces: `stuckLines(text: string) → string[]`（`lib/shots.js`，每個去頭尾空白後以 `stuck:` 或 `- stuck:`、`* stuck:` 開頭的行）；`renderFileRefusal(file)` 遇到非空的 `stuckLines` 回傳以 `--render <file>: the walk is stuck — ` 開頭、列出每條 `stuck:` 行的拒絕字串；render-reviewer 的走查行形狀 `walk F<n>: ok` 與 `stuck: F<n> <the step> — <what you saw>`（`## 共用介面` 的 `stuck:` 列）；流程表 fixture 照 `## 共用介面` 的 design.md 流程表表頭。

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:455).

1. **Write the fixture.** 種一頁存檔失效、沒有取消鈕的清單頁。

   In `tests/fixtures/broken-flow/index.html`, write:

   ```html
   <!doctype html>
   <html lang="zh-Hant">
   <meta charset="utf-8">
   <title>購物清單（斷流程測試頁）</title>
   <style>
       body { font: 16px/1.5 system-ui, sans-serif; margin: 2rem; }
       li { padding: .25rem 0; }
       button { min-width: 44px; min-height: 44px; }
   </style>
   <body>
   <main data-block="list">
       <h1>購物清單</h1>
       <ul id="items"><li class="item">雞蛋</li><li class="item">吐司</li></ul>
       <button type="button" id="add" data-action="add">新增一項</button>
   </main>
   <form id="form" data-block="add-form" hidden>
       <label>品名 <input id="name" name="name"></label>
       <button type="button" id="save" data-action="save">儲存</button>
   </form>
   <script>
   document.getElementById('add').addEventListener('click', () => {
       document.getElementById('form').hidden = false;
       document.getElementById('name').focus();
   });
   // The seeded break (tests/render-walk.test.js): 儲存 closes the form and
   // drops what was typed, so flow F2 never reaches its "done when"; and the
   // form has no 取消, so the walk's "can go back or cancel" column is no too.
   document.getElementById('save').addEventListener('click', () => {
       document.getElementById('form').hidden = true;
       document.getElementById('name').value = '';
   });
   </script>
   </body>
   </html>
   ```

   In `tests/fixtures/broken-flow/design.md`, write the flow table the page is reviewed against:

   ```md
   # 購物清單（斷流程測試頁）

   ## Use

   - When 出門前, 購物者 wants to 看清單, so that 不漏買。
   - When 想到缺什麼, 購物者 wants to 加一項, so that 到店裡不會忘。

   | # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |
   |---|---|---|---|---|---|---|---|
   | F1 | 購物者 | 看清單 | 1 | 清單 | 清單 | list | 清單列出雞蛋與吐司 |
   | F2 | 購物者 | 加一項 | 3 | 清單 | 清單、新增表單（new） | add-form | 清單多出剛輸入的那一項 |
   ```

   In `tests/fixtures/broken-flow/F1.act.json`, write:

   ```json
   [{ "expect": "#items .item", "text": "雞蛋", "within": 2000 }]
   ```

   In `tests/fixtures/broken-flow/F2.act.json`, write:

   ```json
   [{ "click": "#add" }, { "type": "#name", "text": "牛奶" }, { "click": "#save" }, { "expect": "#items .item", "text": "牛奶", "within": 1500 }]
   ```

   In `tests/fixtures/broken-flow/review-stuck.md`, write the return a reviewer that walked this page would give — its head deliberately says `ship`, so only the `stuck:` line can refuse it:

   ```md
   disposition: ship
   quality: ship

   walk F1: ok
   stuck: F2 儲存 — 按下後表單關閉，清單仍只有雞蛋與吐司，沒有新的一列；表單也沒有取消
   keep: 清單一進來就看得到
   ```

   In `tests/fixtures/broken-flow/review-ok.md`, write:

   ```md
   disposition: ship
   quality: ship

   walk F1: ok
   walk F2: ok
   keep: 清單一進來就看得到
   ```

2. **Write the failing test.**

   In `tests/render-walk.test.js`, write:

   ```js
   'use strict';
   // docs/90-agent/plans/2026-11-14-todo-sweep-index.md §7 (design-17): the
   // render reviewer walks every row of design.md's flow table, and a return
   // with a `stuck:` line is refused by `ledger.js complete --render` whatever
   // its first line says, and so is `task.js stage --render` on the no-plan
   // route. tests/fixtures/broken-flow/ is the seeded page.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync, spawnSync } = require('node:child_process');
   const { stuckLines, renderFileRefusal } = require('../lib/shots.js');
   const { ledgerPath } = require('../lib/ledger.js');
   const registry = require('../lib/registry.js');
   const { A, run, atBuild } = require('./task-render-gate-shared.js');
   const { findBrowser } = require('../scripts/render.js');
   const tmp = require('./tmp.js');

   const ROOT = path.join(__dirname, '..');
   const FIX = path.join(__dirname, 'fixtures', 'broken-flow');
   const LEDGER = path.join(ROOT, 'scripts', 'ledger.js');
   const RENDER = path.join(ROOT, 'scripts', 'render.js');
   const flat = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8').replace(/\s+/g, ' ');

   // `groups` reads the machine profile under the config directory: an empty one.
   process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-walk-cfg-');
   delete process.env.CLAUDE_PROJECT_DIR;

   function git(dir, args) {
       execFileSync('git', args, { cwd: dir, stdio: ['ignore', 'ignore', 'ignore'] });
   }
   const head = (dir) => execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim();

   // A repository whose render.json names site/** as page `home`, with the
   // seeded page committed over a base, so the range reaches `home`.
   function pageRepo() {
       const dir = tmp('fankeel-walk-');
       git(dir, ['init', '-q']);
       git(dir, ['config', 'user.email', 'test@example.invalid']);
       git(dir, ['config', 'user.name', 'test']);
       git(dir, ['config', 'commit.gpgsign', 'false']);
       fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
       fs.writeFileSync(path.join(dir, '.fankeel', 'render.json'), JSON.stringify({
           pages: [{ name: 'home', url: 'site/index.html', src: ['site/**'] }],
           roles: [{ name: 'guest' }],
       }));
       fs.writeFileSync(path.join(dir, 'base.txt'), 'base\n');
       git(dir, ['add', '-A']);
       git(dir, ['commit', '-qm', 'base']);
       const base = head(dir);
       fs.mkdirSync(path.join(dir, 'site'));
       fs.copyFileSync(path.join(FIX, 'index.html'), path.join(dir, 'site', 'index.html'));
       git(dir, ['add', '-A']);
       git(dir, ['commit', '-qm', 'the list page']);
       return { dir, range: base + '..' + head(dir) };
   }

   function complete(dir, range, render) {
       const args = [LEDGER, '--plan', 'p.md', '--range', range, '--render', render, 'complete', '1', 'the list page'];
       try {
           return { out: execFileSync(process.execPath, args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }), code: 0 };
       } catch (e) {
           return { out: String(e.stdout || '') + String(e.stderr || ''), code: e.status };
       }
   }

   test('stuckLines finds every stuck: line, bare or listed, and nothing else', () => {
       const text = 'disposition: fix\nquality: polish\nwalk F1: ok\n  stuck: F2 儲存 — 沒有新的一列\n- stuck: F3 返回 — 沒有返回鈕\npolish: stuck: is quoted here\nkeep: x\n';
       assert.deepEqual(stuckLines(text), ['stuck: F2 儲存 — 沒有新的一列', '- stuck: F3 返回 — 沒有返回鈕']);
       assert.deepEqual(stuckLines('disposition: ship\nquality: ship\nwalk F1: ok\n'), []);
       assert.deepEqual(stuckLines(''), []);
   });

   test('renderFileRefusal refuses the seeded stuck return though its head says ship, and passes the walked-through one', () => {
       const said = renderFileRefusal(path.join(FIX, 'review-stuck.md'));
       assert.match(said, /the walk is stuck — stuck: F2 儲存/);
       assert.match(said, /review-stuck\.md/);
       assert.equal(renderFileRefusal(path.join(FIX, 'review-ok.md')), null);
   });

   test('ledger.js complete --render refuses the seeded broken flow and records nothing', () => {
       const { dir, range } = pageRepo();
       const { out, code } = complete(dir, range, path.join(FIX, 'review-stuck.md'));
       assert.equal(code, 1, out);
       assert.match(out, /stuck: F2 儲存/);
       assert.equal(fs.existsSync(ledgerPath(dir, 'p.md')), false, 'nothing was recorded');
   });

   test('ledger.js complete --render records the same page once every flow walks', () => {
       const { dir, range } = pageRepo();
       const { out, code } = complete(dir, range, path.join(FIX, 'review-ok.md'));
       assert.equal(code, 0, out);
       assert.match(fs.readFileSync(ledgerPath(dir, 'p.md'), 'utf8'), /^Task 1: complete \[[0-9a-f]+\.\.[0-9a-f]+\] — the list page — render: /m);
   });

   test('task.js stage --render refuses the seeded broken flow with no plan, and the task stays at build', () => {
       const dir = atBuild('build,verify', ['site/index.html']);
       const stuck = run(dir, ['stage', 'verify', '--render', path.join(FIX, 'review-stuck.md'), '--session', A]);
       assert.equal(stuck.code, 1, stuck.out);
       assert.match(stuck.out, /the walk is stuck — stuck: F2 儲存/);
       assert.equal(registry.readSession(dir, A).stage, 'build');
       const ok = run(dir, ['stage', 'verify', '--render', path.join(FIX, 'review-ok.md'), '--session', A]);
       assert.equal(ok.code, 0, ok.out);
       assert.equal(registry.readSession(dir, A).stage, 'verify');
   });

   test('the seeded design.md carries the shared flow table, F1 and F2', () => {
       const text = fs.readFileSync(path.join(FIX, 'design.md'), 'utf8');
       assert.ok(text.includes('| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |'));
       assert.match(text, /^\| F1 \|/m);
       assert.match(text, /^\| F2 \|/m);
   });

   test('in a browser, F1 walks and F2 sticks at its expect step @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
       const page = path.join(FIX, 'index.html');
       const shoot = (flow) => spawnSync(process.execPath, [RENDER, page, '--act', path.join(FIX, flow + '.act.json'), '--out', path.join(tmp('fankeel-walk-shot-'), flow), '--size', '800,600'],
           { encoding: 'utf8', windowsHide: true, timeout: 90000 });
       const one = shoot('F1');
       assert.equal(one.status, 0, one.stderr);
       const two = shoot('F2');
       assert.notEqual(two.status, 0, 'the seeded break let F2 through');
       assert.match(two.stderr, /step 4 \(expect #items \.item\)/);
   });

   test('the render reviewer walks every flow row, answers each, and a stuck: walk is a fix', () => {
       const agent = flat('agents', 'fankeel-render-reviewer.md');
       assert.ok(agent.includes('`walk F<n>: ok`'));
       assert.ok(agent.includes('`stuck: F<n> <the step> — <what you saw>`'));
       assert.ok(agent.includes('| can go back or cancel |'));
       assert.ok(agent.includes('or any walk ended in a `stuck:` line'));
       assert.ok(agent.includes('**Taste is a note.**'));
       assert.ok(agent.includes('Tab to it, Enter or Space to press it, Escape to leave'));
       assert.ok(agent.includes('names one thing two ways'));
       assert.ok(agent.includes('The brief also names design.md.'));
   });
   ```

3. **Run it and watch it fail.**

   ```
   node --test tests/render-walk.test.js
   ```

   紅在 `stuckLines` 不是 function（`lib/shots.js` 尚未匯出）、`renderFileRefusal` 對 review-stuck.md 回 `null`、`complete` 與 `task.js stage` 以 0 結束，以及 agent 字串缺漏。瀏覽器那條在有瀏覽器時已綠（頁面本來就斷），它證明的是種下的頁面真的走不通。

4. **Write `stuckLines` and the refusal.**

   In `lib/shots.js`, directly above `// \`--render <file>\`, the render reviewer's return:` (the comment over `renderFileRefusal`), add:

   ```js
   // The walk's `stuck:` lines in a render reviewer's return
   // (agents/fankeel-render-reviewer.md ## Walkthrough): a flow of design.md's
   // flow table it could not finish. Any one refuses the return, whatever its
   // first line says — a `disposition: ship` above a stuck walk is a return
   // that contradicts itself, and the walk is the part that was observed.
   function stuckLines(text) {
       return String(text || '').split(/\r?\n/).map((l) => l.trim()).filter((l) => /^(?:[-*]\s+)?stuck:/.test(l));
   }

   ```

   In `lib/shots.js`, replace the body of `renderFileRefusal` after its `try`/`catch` — the line `return renderShips(text) ? null` and the one after it — with:

   ```js
       const stuck = stuckLines(text);
       if (stuck.length) {
           return '--render ' + file + ': the walk is stuck — ' + stuck.join('; ')
               + '. A flow that does not finish goes back to the implementer like a `fix`; no ruling stands in for it.';
       }
       return renderShips(text) ? null
           : '--render ' + file + ': its first line is not `disposition: ship`, or its `quality:` line is not `quality: ship`. What it found goes back to the implementer before this is recorded.';
   ```

   In `lib/shots.js`, in `verdictRefusal`, replace its second string line with:

   ```js
           + '\nPass ' + pass + ', the render reviewer\'s return, whose first line is `disposition: ship`, which carries `quality: ship` and no `stuck:` line. No ruling stands in for it.';
   ```

   In `lib/shots.js`, add `stuckLines` to `module.exports`, after `verdictRefusal`:

   ```js
   module.exports = { parseTargets, cells, mobileDeclared, pagesTouched, loadTargets, renderFileRefusal, nearestTargets, pagesReached, renderScope, realPath, verdictRefusal, stuckLines, NAME };
   ```

5. **Write the walk into the render reviewer.**

   In `agents/fankeel-render-reviewer.md`, at the end of `## Input`'s first paragraph (after `one line naming both spellings.`), add a new paragraph:

   ```md
   The brief also names design.md. Read its flow table — the table right after
   `## Use`, `| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |`,
   rows `F1`, `F2`… — before any shot: it is what the Walkthrough walks. No
   design.md, or one with no flow table, is said on the top line too.
   ```

   In `agents/fankeel-render-reviewer.md`, replace the whole `## Walkthrough` section (from `For each role, take the thing` to `step the shots cannot show is \`no\`, never assumed.`) with:

   ```md
   Walk every row of design.md's flow table, `F1` first: start at the row's
   entry screen as the row's role, and go through its steps from that role's
   shots. A step that shows only after a click or typing is driven with `--act`
   on the single-page form, step 1 above, from the steps file the brief names
   for that flow. One table per flow:

   | step | control visible without scrolling or opening a menu | label says what it does | screen shows it worked | can go back or cancel |
   |---|---|---|---|---|

   Cells are `yes` or `no`; a step the shots cannot show is `no`, never
   assumed. After each table, one line: `walk F<n>: ok` when every cell is
   `yes` and the last screen shows the row's `done when`, else
   `stuck: F<n> <the step> — <what you saw>` at the first `no`. Along the way,
   a label that names one thing two ways across the screens, and a step the
   keyboard cannot do (Tab to it, Enter or Space to press it, Escape to leave),
   are fixes naming their block. With no flow table, walk each role's most
   frequent task (the ask or `users.md` names it) the same way, numbered
   `F1`… in the order walked.
   ```

   In `agents/fankeel-render-reviewer.md`, in `## Return`'s first paragraph, replace `listed as a note, never a reason for \`fix\` — \`ship\` only when none is.` with:

   ```md
   listed as a note, never a reason for `fix` — or any walk ended in a `stuck:` line; `ship` only when none is.
   ```

   In `agents/fankeel-render-reviewer.md`, in the same paragraph, replace `then the Walkthrough tables, one per role, each followed by its \`stuck:\` line,` with `then the Walkthrough tables, one per flow, each followed by its \`walk F<n>: ok\` or \`stuck:\` line,`, and replace `` `keep:` naming what a fix must not dilute. `` with `` `keep:` naming what a fix must not dilute, then `notes:`. ``

   In `agents/fankeel-render-reviewer.md`, replace the paragraph `A \`stuck:\` row keeps the result from \`ship\`: …listed as a \`polish:\` fix.` with:

   ```md
   A `stuck:` line keeps the result from `ship` twice over: the disposition is
   `fix`, `quality` is at least `polish`, and the stuck line is listed among the
   fixes. `ledger.js --render` and `task.js stage --render` refuse a return
   carrying one, whatever its first line says.

   **Taste is a note.** What a visitor would not trip over — a look, a spacing
   or a word you would choose differently, that no rule in the design guide or
   `exclude.json` names — goes under a last `notes:` heading, one line each,
   and decides neither the disposition nor `quality`.
   ```

6. **Run it and watch it pass**, with the two neighbours that pin this agent's wording:

   ```
   node --test tests/render-walk.test.js tests/render-reviewer-layout.test.js tests/design-use-block.test.js tests/render-quality.test.js tests/shots.test.js
   ```

7. **Commit** — `git add tests/render-walk.test.js tests/fixtures/broken-flow lib/shots.js agents/fankeel-render-reviewer.md`，訊息 `feat: render reviewer walks every flow row; a stuck: walk refuses --render`。

## Task 2: 三個 skill 交流程表給審查——流程表編號、首件先驗、build 帶 design.md、verify 每條流程一列

**Files:**
- Modify: `skills/fankeel-design/SKILL.md` — :86-91 流程表加 `#` 與 `done when`；:98-102 後加首件先驗規則；:176-179 gate 前審查帶 design.md、`stuck:` 退回；:272 自我檢查第 6 項
- Modify: `skills/fankeel-build/SKILL.md` — :429-431 交審查加 design.md；:445 `--render` 檔不得有 `stuck:` 行
- Modify: `skills/fankeel-verify/SKILL.md` — :265-270 審查帶 design.md；證據表每條流程一列
- Read: `agents/fankeel-render-reviewer.md` — Task 1 寫下的 `walk F<n>: ok`／`stuck: F<n> …` 形狀與 `## Input` 的 design.md 句
- Read: `tests/skill-size.test.js` — group A 的新 `CAPS`（44600／19500／19400）
- Read: `tests/render-reviewer-layout.test.js` — :21-22 釘住的 build、verify 句子前半
- Read: `tests/design-use-block.test.js` — Flow 段落與自我檢查 `6. **Use**` 的釘子
- Test: `tests/render-walk.test.js`

**Interfaces:**
- Consumes: `walk F<n>: ok` 與 `stuck: F<n> <the step> — <what you saw>`（Task 1，`agents/fankeel-render-reviewer.md`）；`stuckLines` 的拒絕（Task 1，`lib/shots.js`），build 那句只描述它；group A 的 `CAPS`（`tests/skill-size.test.js`）。
- Produces: design.md 流程表表頭 `| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |`，`#` 欄 `F1`、`F2`…，緊接在 `## Use` 之後（`## 共用介面` 的 design.md 流程表列，group F 的 `**Flows:**` lint 讀它）。

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:455).

1. **Check the caps first.** 打開 `tests/skill-size.test.js`，`'fankeel-build'`、`'fankeel-verify'`、`'fankeel-design'` 必須已是 `44600`、`19500`、`19400`；不是就停下回報「group A 未落地」，不要自己改那個檔。

2. **Write the failing test.**

   In `tests/render-walk.test.js`, append:

   ```js
   test('design numbers the flow table with done when, draws a first piece before the rest, and reviews with design.md', () => {
       const d = flat('skills', 'fankeel-design', 'SKILL.md');
       assert.ok(d.includes('`| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |`'));
       assert.ok(d.includes('numbered `F1`, `F2`… in `#`'));
       assert.ok(d.includes('not only each role\'s most frequent one'));
       assert.ok(d.includes('**First piece, then the rest.**'));
       assert.ok(d.includes('`mockup-F<n>.html`'));
       assert.ok(d.includes('with design.md\'s path, so it walks every flow row'));
       assert.ok(d.includes('every flow row `F<n>` has its `walk F<n>: ok` or `stuck:` line in mockup-review.md'));
   });

   test('build hands the render reviewer design.md and refuses a stuck walk; verify gives every flow a row', () => {
       const b = flat('skills', 'fankeel-build', 'SKILL.md');
       assert.ok(b.includes('design.md, whose flow table it walks row by row (with no plan too)'));
       assert.ok(b.includes('whose first line is `disposition: ship` and which has no `stuck:` line'));
       const v = flat('skills', 'fankeel-verify', 'SKILL.md');
       assert.ok(v.includes('where the task has one, design.md, and `.fankeel/render.json`'));
       assert.ok(v.includes('one row per flow in design.md\'s flow table'));
       assert.ok(v.includes('a `stuck:` row is a defeated row'));
   });
   ```

3. **Run it and watch it fail.**

   ```
   node --test tests/render-walk.test.js
   ```

   新加的兩條紅，Task 1 的八條照舊綠。

4. **Write the design skill.**

   In `skills/fankeel-design/SKILL.md`, replace lines 86-91 — from `requirement and mark them \`assumed\` so the gate can correct them. Then design.md` through `screens on those flows.` — with:

   ```md
   requirement and mark them `assumed` so the gate can correct them. Then design.md
   gets, right after `## Use`, the flow table
   `| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |`:
   one row per flow the requirement names — not only each role's most frequent
   one — numbered `F1`, `F2`… in `#`, with `done when` saying what the screen
   shows once the flow worked (target: one click; the task's control marked
   `data-action`). The render reviewer walks every row, here, in build and in
   verify, and answers each with `walk F<n>: ok` or `stuck: F<n> <step> — <what it saw>`. Per screen,
   `| field | typical | extreme (longest, most digits) | 0 / 1 / many rows |`
   from the seed, fixtures or tests, else made up. The mockup draws only the
   screens on those flows.
   ```

   In `skills/fankeel-design/SKILL.md`, in the paragraph at line 98, replace `The artefact is one HTML page covering every screen the approach changes, at` with `The artefact is one HTML page covering every screen the approach changes — past the first piece below, one per screen — at`; then after that paragraph (it ends `point at it.`, line 102) add:

   ```md
   **First piece, then the rest.** With two screens or more, the first mockup
   agent draws the shell and the screen of `F1` into `mockup.html`; the review
   below runs on it and the user sees its url before anything else is drawn.
   Once both are clean, the other screens go out in one response, one mockup
   agent per screen, each told to copy that page's shell, stylesheet links and
   `data-block` names into `mockup-F<n>.html` beside it and to change nothing
   outside its own screen. The review and the gate then take every file.
   ```

   In `skills/fankeel-design/SKILL.md`, replace the `**A review before the gate.**` paragraph (lines 176-179) with:

   ```md
   **A review before the gate.** Once the mockup's lint is clean, dispatch
   `subagent_type: fankeel:fankeel-render-reviewer` on it — on the first piece
   alone before the rest are drawn, then on every file — with design.md's path, so it walks every flow row; save its return as
   `.fankeel/build/task-<started>/mockup-review.md`. `polish` goes back to the mockup agent once, and so does a `stuck:` line;
   `rework` is asked of the user. The gate carries `quality: <ship|polish|rework> — <file>`.
   ```

   In `skills/fankeel-design/SKILL.md`, replace self-review item 6 (line 272) with:

   ```md
   6. **Use** — for front-end work the `## Use` block is filled, every flow row `F<n>` has its `walk F<n>: ok` or `stuck:` line in mockup-review.md, and every `stuck:` row carries a fix or a stated trade-off.
   ```

5. **Write the build skill.**

   In `skills/fankeel-build/SKILL.md`, replace lines 429-431 — `Give it the brief path, … — a page path otherwise.` — with:

   ```md
      Give it the brief path, the mockup path from the design's `spec:` line, the
      user map (`users.md`) where the task has one, design.md, whose flow table it
      walks row by row (with no plan too), and `.fankeel/render.json` where
      the project has one — a page path otherwise.
   ```

   In `skills/fankeel-build/SKILL.md`, replace line 445 — `first line is \`disposition: ship\`.` — with:

   ```md
      first line is `disposition: ship` and which has no `stuck:` line.
   ```

6. **Write the verify skill.**

   In `skills/fankeel-verify/SKILL.md`, replace lines 265-270 — from `When the claim under evidence is about what a page shows,` through `Leave it off a change with no screen behind it.` — with:

   ```md
   When the claim under evidence is about what a page shows,
   dispatch `subagent_type: fankeel:fankeel-render-reviewer` beside it — its
   file pins `sonnet` — with the ask, the approved mockup's path, the user map
   (`users.md`) where the task has one, design.md, and `.fankeel/render.json`; it shoots every role and page itself, and its first
   line is `disposition: recapture`, `fix` or `ship`. It passes only with a `quality: ship` line; else a
   defeated row. The evidence table takes one row per flow in design.md's flow
   table: the `F<n>`, its `done when`, and the reviewer's `walk F<n>: ok` or
   `stuck:` line as the evidence; a `stuck:` row is a defeated row.
   Leave it off a change with no screen behind it.
   ```

7. **Run it and watch it pass**, with the size cap and the pinned sentences:

   ```
   node --test tests/render-walk.test.js tests/skill-size.test.js tests/render-reviewer-layout.test.js tests/design-use-block.test.js tests/render-quality.test.js
   ```

   `skill-size` 紅就在同一個 skill 裡縮字到上限內（design 約多 950 bytes、build 約多 170、verify 約多 300，三者都在 group A 留的空間內），不得改上限。

8. **Commit** — `git add skills/fankeel-design/SKILL.md skills/fankeel-build/SKILL.md skills/fankeel-verify/SKILL.md tests/render-walk.test.js`，訊息 `feat: design numbers its flows; build and verify walk them with the render reviewer`。

## Coverage

| promise | task |
|---|---|
| design.md 的流程表每列加編號與「看到什麼算完成」欄，列需求點名的每條流程（`skills/fankeel-design/SKILL.md:82-91`）。 | Task 2 |
| render-reviewer 輸入加 design.md 流程表，逐列走每條流程，卡住回 `stuck:`；並併入三點：品味寫 Notes 不擋、走查加「能返回或取消」欄、檢查文案一致與鍵盤操作。 | Task 1 |
| build 交審查時帶 design.md（`skills/fankeel-build/SKILL.md:427-431`），verify 證據表每條流程一列（`skills/fankeel-verify/SKILL.md:265-270`）。 | Task 2 |
| 首件先驗、其餘平行畫寫成 design skill 的規則（`skills/fankeel-design/SKILL.md:98,176-177`）。 | Task 2 |
| 種一條斷流程的測試頁，審查回 `stuck:` 且 `ledger.js complete --render` 拒絕完成，有測試。 | Task 1 |
