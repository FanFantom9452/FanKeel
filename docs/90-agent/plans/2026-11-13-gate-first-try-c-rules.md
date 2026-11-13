---
status: design-intent
last_verified: 2026-11-13
---

# Gate 一次寫對 — C 組：注入規則、說明文件與發版 Implementation Plan

**Goal:** 注入給 session 的 option one 改成字面的 `Go to <Next>`，controller 規則與說明文件改成「四行由 `hooks/gate.js` 放進題目卡片」，再發 0.217.0 並記一條量首次通過率的 Watch TODO。
**Architecture:** `lib/stages.js` 的 ALWAYS[0] 改用新的 render token `{{NEXT_LABEL}}`，`rulesFor` 從 `subs.next` 推出它，所以只傳 `{ next }` 的呼叫端也拿得到；`lib/render.js` 的 END_CLAUSE 跟著新字面，路線末站仍只剩 `Wrap up — 收工`。說明文件（enforcement、plain-language、layout、pipeline、fankeel SKILL）照 B 組的新 hook 行為改寫。最後用 `scripts/version.js` 一次改 18 處版本，`scripts/todo.js new` 記 Watch 條目。
**Tech Stack:** Node.js >=22.13（`package.json` `engines`），`node:test`，沒有任何 dependency。
**Spec:** [2026-11-13-gate-first-try-design.md](2026-11-13-gate-first-try-design.md)

本組照 [索引](2026-11-13-gate-first-try-index.md) 的 build order 最後做：A（Task 1-3）、B（Task 4-6）都完成後才開始。本組是 Task 7-9，發版是 Task 9，整份計畫的最後一個任務。

## Global Constraints

- `package.json`：`"engines": { "node": ">=22.13" }`，`"private": true`，沒有 `dependencies`。不得新增 dependency。
- `lib/` 用 4 格縮排；`tests/stages.test.js`、`tests/render.test.js`、`tests/render-approval.test.js`、`tests/pipeline-doc.test.js` 用 2 格；`tests/render-machine.test.js` 用 4 格。照各檔現有縮排。
- 檔案分類（`.fankeel/map.md` filing）：`docs/90-agent/reference`、`docs/02-architecture` 是 reference，`docs/90-agent/todo` 是 todo，`docs/90-agent/plans` 是 plan。reference 頁裡反引號的路徑必須存在，反引號的 `name()` 必須有宣告（`scripts/docs-check.js:418-427`）。
- 注入字數上限，全部以 `sizeAtReference`（`lib/render.js:797`）量，比較都是嚴格小於：
  - 一般 stage 區塊：`tests/render.test.js:579`，survey `< 2660`，其他 `< 2640`；`BLOCK_CAP = 2640`（`lib/render.js:796`）。實測（HEAD 77e9869be，`PLAIN_RULE` 仍是 216 字）：survey 2650、audit 2621、build 2602、land 2602、design 2580、plan 2577、verify 2527。
  - 受控 stage 區塊：`tests/render.test.js:823` `< 2400`；實測最大 build renderResume 2320。
  - machine 區塊：`tests/render-machine.test.js:42` `< 1400`；實測 1339。
  - 單站 rules：`tests/stages.test.js:102` `rulesFor(name).join('\n').length < 2000`。
- `docs/02-architecture/pipeline.md` 兩個區塊必須逐字各帶一份 build 的 ALWAYS（`tests/render.test.js:286-300`，以 `rulesFor('build', { next: 'verify' })` 比），以及 build 的全部 rules（`tests/pipeline-doc.test.js:98-111`，以 `rulesFor('build', {}, {})` 經 `onPage` 比）。
- `docs/90-agent/reference/enforcement.md` 的 frontmatter 必須是 `status: current` / `last_verified: 2026-11-13`（`tests/enforcement-handover.test.js:77`），`## 換站順序` 必須依序有 `| plain |`…`| hands |`，並含 `做了什麼`、`結果`、`要你決定`、`還沒驗過或有風險`（同檔 `:27-38`）。
- `docs/90-agent/reference/plain-language.md` 的 `\n## 完成紀錄\n` 後的段落由 `tests/record-docs.test.js:11` 讀；`skills/fankeel/SKILL.md` 必須還連到 `plain-language.md`（`tests/todo-plain-rule.test.js:19`）。
- 版本 18 處一致（2 個 manifest：`package.json`、`.claude-plugin/plugin.json`，加 16 個 skill frontmatter），`tests/contract.test.js` 檢查；現值 0.216.0（`node scripts/version.js` 印 `fankeel version — 0.216.0, in all 18 places.`）。發版規則：新功能 bump minor，major 不動。`scripts/version.js` 要用本 worktree 的那支，不用 fankeel-dist 的。
- TODO 條目只用 `node scripts/todo.js new` 寫（`scripts/todo.js:46-74`）；`watch` 條目要 `--group`（至多 28 欄）、`--timing "if: <event>"`，stamp 自動填今天；新檔會被 `checkFile(root, file, 'todo')` 檢查，命中就刪檔退回。
- 中文字直接寫進 tool input，不用 `\u` escape。
- 實作者只跑自己的測試指令，不跑全套。

## Risks

- 一般 stage 區塊的字數餘裕很小。A 組的 `PLAIN_RULE`（索引 `## 共用介面` 的 217 字字面）比現行 216 字多 1 字，`lib/render.js:257` 把它接在每個非受控 stage 區塊後面；本任務的 option one 字面每站少 5 字。兩者合計（plan 階段用 scratch 腳本把兩項改動套在 HEAD 77e9869be 上量）：survey 2646（上限 2660，剩 13 字）、audit 2617（剩 22）、land 2603（剩 36）、build 2598（剩 41）、design 2576、plan 2573、verify 2523 — Task 7 — 第 1 步先跑 `tests/render.test.js` 的 `no stage’s rules cost more than a readable preamble`，A 做完後預期 survey 是 2651；這條在動手前就紅，代表 A 的字面不是索引那 217 字，停下回報給 controller，不要調高上限。本任務改完 survey 應該落在 2646；之後任何人往 ALWAYS 或 survey rules 加字，survey 只剩 13 字可用。
- B 組還沒刪掉 `tests/gate-plain.test.js:114` 斷言舊 controller 字面的那行 — Task 7 — 第 1 步先 grep `printed above`，還在就停下回報（索引 `## 共用介面` 的 `tests/gate-plain.test.js` 列是 B 的責任）。
- `docs/90-agent/reference/plain-language.md` 從 commit 86ca67d46 起是壞的：`## Gate 前的白話說明` 整節插在第 24 行一個 bullet 的反引號中間，切斷了 `## 完成紀錄` — Task 8 — 本任務把那節搬出來、把 bullet 接回原句。
- `todo.js new` 會用 docs-check 檢查條目，body 寫了不存在的路徑就整筆退回 — Task 9 — body 只寫存在的路徑（`docs/90-agent/plans/2026-11-13-gate-first-try-design.md`、`scripts/sessions.js`）。
- `scripts/sessions.js --intercepts` 加總整段日期範圍，不會自己停在第 30 個 stage gate；`--until` 只能切到「天」，第 30 個那天若還有更多 gate，數字會超過 30 — Task 9 — Watch 條目寫明從上線日 `--since` 起量，`stage gates` 到 30 時讀；超過 30 就加 `--until` 切在第 30 個那天，那天若仍超過 30，就以那次的 `first try` 比例換算 30 個裡的數量。

## Task 7: 注入字面的 option one 與 controller 規則

**Files:**
- Modify: `lib/stages.js:120-805` — ALWAYS[0] 改用 `{{NEXT_LABEL}}`；RENDER_TOKENS 加 `nextLabel`；新增 `nextLabelOf`，`rulesFor` 推 `nextLabel`；controller 的 Print 規則與 CONTROL_TEMPLATE 拿掉「印四行」
- Modify: `lib/render.js:178-190` — END_CLAUSE 與它上面的註解跟著新字面
- Modify: `docs/02-architecture/pipeline.md:1-533` — frontmatter、第 122、207 行的 ALWAYS[0] 引文，以及第 526-533 行的 render token 清單加 `{{NEXT_LABEL}}`
- Read: `lib/handoff.js` — `stageWord`（:292）是 gate 檢查 option one 用的大寫法；`nextLabelOf` 要產生同一個字
- Read: `lib/plain.js` — A 組的 `PLAIN_RULE` 長度決定字數上限有沒有空間
- Read: `tests/gate-plain.test.js` — 確認 B 已刪掉 `/\`plain\` lines printed above/` 的斷言
- Test: `tests/stages.test.js`
- Test: `tests/render.test.js`
- Test: `tests/render-machine.test.js`
- Test: `tests/render-approval.test.js`
- Test: `tests/pipeline-doc.test.js`

**Interfaces:**
- Consumes: B 組刪掉 `tests/gate-plain.test.js` 裡斷言 controller 印 `plain` 的兩行（索引 `## 共用介面` 的 `tests/gate-plain.test.js` 列）；A 組的 `PLAIN_RULE` 字串（只讀長度，索引記為 217 字）。
- Produces: `RENDER_TOKENS.nextLabel === '{{NEXT_LABEL}}'`；`rulesFor(stage, subs, values)` 在 `subs.next` 是非空字串且沒給 `subs.nextLabel` 時，以 `nextLabelOf(subs.next)` 填 `{{NEXT_LABEL}}`；`nextLabelOf(next: string) → string`，`next` 去空白轉小寫後在 `NAMES` 裡就回 `'Go to ' + 首字大寫`，否則回 `'Go to'`。ALWAYS[0] 裡不再有 `{{NEXT}}`；`RENDER_TOKENS.next` 保留。

**Dispatch:** implementer, opus

字面跟指派時給的 ``{{NEXT}} — `{{NEXT_LABEL}}` with this exact case, or`` 不同，原因是字數：那個寫法每站多 26 字，survey 會超過 2660。本任務改成 `` `{{NEXT_LABEL}}` or ``，每站少 5 字。label 本身已經是字面的正確大小寫，所以拿掉 `{{NEXT}} — ` 不會少任何資訊。

1. 先確認前置條件。在本 worktree 跑：

   ```
   grep -n "printed above" tests/gate-plain.test.js
   node --test --test-name-pattern="no stage’s rules cost more than a readable preamble" tests/render.test.js
   ```

   第一行有輸出（B 還沒刪），或第二行在動手前就紅，就停下，把輸出回報給 controller，不改任何檔。第二行綠時，診斷裡 survey 預期是 2651（HEAD 2650 加上 A 的 `PLAIN_RULE` 多出的 1 字）；survey 已經是 2655 以上時也停下回報，因為那代表 A 的 `PLAIN_RULE` 比索引的 217 字長，本任務改完的餘裕會不到 10 字。

2. 先寫會失敗的測試。在 `tests/stages.test.js` 第 262 行（`the always-on block carries the gate-19 format` 測試裡比對舊句 Go to it 的那一行）換成：

   ```js
     assert.match(all, /Option one is the approval: `\{\{NEXT_LABEL\}\}` or `Wrap up — 收工`; mark it/);
   ```

3. 在 `tests/stages.test.js`，把整個 `test('option one is a token, so the route decides what it says', …)`（第 271-279 行）換成下面兩個測試：

   ```js
   test('option one is a token, so the route decides what it says', () => {
     const { RENDER_TOKENS } = require('../lib/stages.js');
     assert.equal(RENDER_TOKENS.nextLabel, '{{NEXT_LABEL}}');
     assert.ok(ALWAYS.join(' ').includes(RENDER_TOKENS.nextLabel),
       'ALWAYS names no render-time token, so option one is still a description');
     // Same contract as the script tokens: a caller that supplies nothing sees the
     // token, rather than a rule that reads as though it had been filled in.
     assert.ok(rulesFor('build').join(' ').includes(RENDER_TOKENS.nextLabel));
     assert.equal(rulesFor('build', { next: 'verify' }).join(' ').includes(RENDER_TOKENS.nextLabel), false);
   });

   // docs/90-agent/plans/2026-11-13-gate-first-try-design.md §2: option one is
   // injected as the literal label, so the first try has the case right.
   test('option one is the literal label, its case taken from the next stage', () => {
     assert.match(rulesFor('build', { next: 'verify' })[0], /Option one is the approval: `Go to Verify` or `Wrap up — 收工`; mark it/);
     assert.match(rulesFor('survey', { next: ' Design ' })[0], /: `Go to Design` or /);
     assert.match(rulesFor('land', { next: 'standing the task down' })[0], /Option one is the approval: `Go to` or `Wrap up — 收工`/);
     assert.match(rulesFor('plan', { next: 'build', nextLabel: 'Go to Build — 交棒' })[0], /: `Go to Build — 交棒` or /);
   });
   ```

4. 在 `tests/stages.test.js` 第 903 行，把 template 斷言換成：

   ```js
     assert.equal(c.template, '<the path the agent returned>\nthen AskUserQuestion');
   ```

5. 在 `tests/stages.test.js`，緊接在 `test('controlFor fills every token it is given, and only survey has one', …)` 結束的 `});`（第 911 行）之後加：

   ```js

   // docs/90-agent/plans/2026-11-13-gate-first-try-design.md §1: hooks/gate.js
   // puts the four plain lines into the question card, so the controller is not
   // told to print them and its output shape has no slot for them.
   test('the controller is told hooks/gate.js puts the plain lines into the card', () => {
     const { controlFor } = require('../lib/stages.js');
     const c = controlFor('survey', { 'stage.agents': ['survey'] }, { task: 't.js', await: 'a.js', handoff: '/r/h.md', answer: '/r/a.md', session: 'sid' });
     const text = c.rules.join('\n');
     assert.match(text, /with `questions` copied verbatim; hooks\/gate\.js puts its `plain` lines into the question card\. A `relay-<id>\.md` path/);
     assert.doesNotMatch(text, /printed above/);
     assert.equal(c.template.includes('plain'), false);
   });
   ```

6. 在 `tests/render.test.js`，把第 254-257 行的測試換成：

   ```js
   test('option one names the stage the route actually goes to next, as the literal label', () => {
     const out = render({ mine: entry(MINE, { stage: 'build' }), others: [], now: NOW });
     assert.match(out, /Option one is the approval: `Go to Verify` or `Wrap up — 收工`; mark it/);
   });
   ```

7. 在 `tests/render.test.js` 第 283 行（`a short route gets its own next stage` 測試裡），把 `assert.match(out, /Option one is the approval: build —/);` 換成：

   ```js
     assert.match(out, /Option one is the approval: `Go to Build` or /);
   ```

8. 在 `tests/render-machine.test.js` 第 27 行，換成：

   ```js
       assert.match(out, /output shape:\n {2}<the path the agent returned>\n {2}then AskUserQuestion$/);
   ```

9. 在 `tests/render-approval.test.js`，把第 13-17 行的第一個測試換成（多一行確認末站不留 `` `Go to` or ``）：

   ```js
   test('the last stage approves with Wrap up, not "standing the task down — Go to it"', () => {
     const rules = endOfRoute(rulesFor('land', { next: 'standing the task down' }, {})).join('\n');
     assert.match(rules, /Option one is the approval: `Wrap up — 收工`; mark it/);
     assert.doesNotMatch(rules, /standing the task down/);
     assert.doesNotMatch(rules, /`Go to` or/);
   });
   ```

10. 在 `tests/pipeline-doc.test.js`，把第 96-102 行（註解與 `onPage`）換成：

    ```js
    // `{{NEXT_LABEL}}` is `Go to Verify` and `{{NEXT}}` is `verify` on the page,
    // and a script token is `<plugin>/scripts/` plus its name, so the rules are
    // compared as the page prints them.
    test('the build block on the page carries every build rule and every build template line, verbatim', () => {
      const doc = fs.readFileSync(PIPELINE, 'utf8');
      const onPage = (s) => s
        .replace(/\{\{NEXT_LABEL\}\}/g, 'Go to Verify')
        .replace(/\{\{NEXT\}\}/g, 'verify')
        .replace(/\{\{([A-Z_]+)\}\}/g, (m, name) => '<plugin>/scripts/' + name.toLowerCase().replace(/_/g, '-') + '.js');
    ```

11. 跑測試，看它們失敗：

    ```
    node --test tests/stages.test.js tests/render.test.js tests/render-machine.test.js tests/render-approval.test.js tests/pipeline-doc.test.js
    ```

    預期紅的：stages 的 gate-19 格式、`option one is a token`、`option one is the literal label`、controlFor template、新的 controller 測試；render 的兩個 option one 測試；render-machine 第一個測試。

12. 改實作。在 `lib/stages.js` 第 125 行，ALWAYS[0] 整行換成：

    ```js
        'Never end a stage silently or in prose: AskUserQuestion, 3 at least, never dropping the pause. Header: `This→Next`, `→Next` past 12 columns; stem `This -> Next | project : task，<決定>？`, initial capital. Option one is the approval: `{{NEXT_LABEL}}` or `Wrap up — 收工`; mark it `(Recommended)`, never moved. Option two names the open decision, or none — never unfinished work. Label: `Stay in This`.',
    ```

13. 在 `lib/stages.js` 的 `RENDER_TOKENS`（第 467 行起），`next: '{{NEXT}}',` 下面加一行：

    ```js
        nextLabel: '{{NEXT_LABEL}}',
    ```

14. 在 `lib/stages.js`，`function rulesFor` 上面（`const DESIGN_TO_BUILD = …` 那行之後）加：

    ```js
    // docs/90-agent/plans/2026-11-13-gate-first-try-design.md §2: option one is
    // injected as the literal label — `Go to Plan`, cased the way lib/handoff.js
    // stageWord cases it — so the first try has it right; hooks/gate.js fixing
    // the case is the second line. Derived here rather than in lib/render.js so a
    // caller passing only `{ next }` gets it too. Not a stage (the route's end,
    // 'standing the task down'): a bare `Go to`, which lib/render.js endOfRoute
    // turns into the wrap-up.
    function nextLabelOf(next) {
        const name = String(next || '').trim().toLowerCase();
        return NAMES.includes(name) ? 'Go to ' + name.charAt(0).toUpperCase() + name.slice(1) : 'Go to';
    }
    ```

    `lib/stages.js` 的 `rulesFor` 最後一行 `return substitute(all, subs);` 換成：

    ```js
        const filled = subs && subs.next && !subs.nextLabel ? Object.assign({}, subs, { nextLabel: nextLabelOf(subs.next) }) : subs;
        return substitute(all, filled);
    ```

    `toBuild` 那行照舊讀 `subs.next`。`module.exports` 加上 `nextLabelOf`。

15. 在 `lib/stages.js` 第 796 行，controller 的 Print 規則換成：

    ```js
        'Print a returned path' + (linked(stage, values) ? LINK_RULE : REPORT_RULE) + ', then read {{HANDOFF}}\'s last `json gate` block and call AskUserQuestion with `questions` copied verbatim; hooks/gate.js puts its `plain` lines into the question card. A `relay-<id>.md` path: dispatch a fresh one, prompt plus that path; no path: wait.',
    ```

16. 在 `lib/stages.js` 第 800 行換成：

    ```js
    const CONTROL_TEMPLATE = ['<the path the agent returned>', 'then AskUserQuestion'].join('\n');
    ```

17. 在 `lib/render.js` 第 180-185 行，註解與 END_CLAUSE 換成：

    ```js
    // Where the route ends, `subs.next` falls back to "standing the task down",
    // which is no stage, so lib/stages.js nextLabelOf gives ALWAYS[0] a bare
    // `Go to` and it would read "the approval: `Go to` or `Wrap up — 收工`"
    // (2026-11-04 judgement, S9, for the wording before it). The clause is
    // rewritten here rather than in the rule, so `subs.next` stays the bare stage
    // name that lib/stages.js toBuild and the pipeline page compare against.
    const END_CLAUSE = '`Go to` or `Wrap up — 收工`';
    ```

18. 在 `docs/02-architecture/pipeline.md` 第 122 行與第 207 行，兩行都換成同一行（frontmatter 的 `last_verified` 改成 `2026-11-13`）：

    ```md
      - Never end a stage silently or in prose: AskUserQuestion, 3 at least, never dropping the pause. Header: `This→Next`, `→Next` past 12 columns; stem `This -> Next | project : task，<決定>？`, initial capital. Option one is the approval: `Go to Verify` or `Wrap up — 收工`; mark it `(Recommended)`, never moved. Option two names the open decision, or none — never unfinished work. Label: `Stay in This`.
    ```

19. 在 `docs/02-architecture/pipeline.md` 第 526-533 行（`no root hard-coded here. A **render token**'s value …` 到 `` `lib/profile.js`'s `mockupClause` the same way, per stage. ``），換成下面這段，把 `{{NEXT_LABEL}}` 加進 render token 清單並說明誰填它：

    ```md
    no root hard-coded here. A **render token**'s value is computed per stage and differs —
    `{{NEXT}}`, `{{NEXT_LABEL}}`, `{{PROFILE_LAND}}`, and `{{DESIGN_MOCKUP_CLAUSE}}` among them:
    `lib/stages.js`'s `rulesFor` fills `{{NEXT_LABEL}}` from `{{NEXT}}` through
    `nextLabelOf`, so option one reads `Go to Verify` after `build`, cased the way
    `hooks/gate.js` checks it;
    `land`'s own rules carry `{{PROFILE_LAND}}` as `Integration — {{PROFILE_LAND}}.`;
    `lib/profile.js`'s `landClause` fills it with `profile: land merge, no push —
    do that, say so, skip the menu` when the profile already answered, or `no
    land answer in the profile: open the menu` when it has not, and
    `lib/render.js`'s `subsFor` fills `{{DESIGN_MOCKUP_CLAUSE}}` from
    `lib/profile.js`'s `mockupClause` the same way, per stage.
    ```

20. 跑測試，看它們通過，並讀字數診斷：

    ```
    node --test tests/stages.test.js tests/render.test.js tests/render-machine.test.js tests/render-approval.test.js tests/pipeline-doc.test.js
    node --test --test-name-pattern="no stage’s rules cost more than a readable preamble|every controlled stage" tests/render.test.js
    node -e "const {checkFile}=require('./scripts/docs-check.js'); console.log(JSON.stringify(checkFile('.', 'docs/02-architecture/pipeline.md', 'reference')))"
    ```

    全綠；診斷裡每站比第 1 步少 5 字（land 不變，因為末站的 option one 本來就被 END_CLAUSE 換成 `Wrap up — 收工`），survey 落在 2646。`tests/render.test.js:250` 的「沒有 token 原樣留下」也要綠，代表每站都填了 `{{NEXT_LABEL}}`。checkFile 印 `[]`。

21. Commit：`feat: inject option one as the literal Go to label; controller no longer prints plain`。

## Task 8: 說明文件改成 hook 代印

**Files:**
- Modify: `docs/90-agent/reference/enforcement.md` — `## 換站順序` 的 `| plain |` 列（第 96 行）
- Modify: `docs/90-agent/reference/plain-language.md` — 修好第 24 行被切斷的 bullet，`## Gate 前的白話說明` 搬到 `## 完成紀錄` 前並改寫第 26、42 行的意思
- Modify: `docs/02-architecture/layout.md` — `hooks/gate.js` 的樹狀列（第 115 行；`.fankeel/map.md:55` 由它產生）
- Read: `hooks/gate.js` — B 組完成後的行為（代印四行、`updatedInput` 代送、一次列完、`gate-pass` 列），用來核對新句子；索引 `## 共用介面` 的 `gate-pass` 列與 `hooks/gate.js` 的行為列是它的契約
- Read: `lib/plain.js` — `plainProblem` 仍檢查 `plain` 格式

**Interfaces:**
- Consumes: 索引 `## 共用介面` 的 `gate-pass` 列（B 在 stage gate 放行時 `intercept('gate-pass', 'pass', { digest, fixed })`）、`hooks/gate.js` 的行為列與 `PLAIN_RULE`（四行由 `hooks/gate.js` 放進卡片）。
- Produces: none

**Dispatch:** implementer, opus

1. 先寫會失敗的檢查。在本 worktree 跑下面這段，現在會印出 `missing` 或 `stale`：

   ```
   node -e "
   const fs=require('fs');
   const has=(f,s)=>fs.readFileSync(f,'utf8').includes(s);
   const chk=[
    ['docs/90-agent/reference/enforcement.md','appends them to the first question through \`updatedInput\`',true],
    ['docs/90-agent/reference/enforcement.md','plainUnprinted',false],
    ['docs/90-agent/reference/plain-language.md','主 session 不必另外印這四行',true],
    ['docs/90-agent/reference/plain-language.md','會讀 transcript',false],
    ['docs/90-agent/reference/plain-language.md','以及 TODO 條目 \`## 完成紀錄\` 以下的段落',true],
    ['docs/02-architecture/layout.md','records each pass as a \`gate-pass\` intercepts row',true],
   ];
   for (const [f,s,want] of chk) if (has(f,s)!==want) console.log((want?'missing':'stale')+': '+f+' :: '+s);
   "
   ```

2. 在 `docs/90-agent/reference/enforcement.md` 第 96 行，`| plain |` 整列換成（frontmatter 的 `last_verified: 2026-11-13` 不動）：

   ```md
   | plain | The four lines of the gate's `plain` — 做了什麼、結果、要你決定、還沒驗過或有風險 — shown in the question card, under the first question, one part per line. The session does not print them. | `hooks/gate.js` reads them from the report's `json gate` block and appends them to the first question through `updatedInput` when it lets a stage gate through; a question that already ends in them is left as it is. A malformed `plain` is refused in the one refusal that lists every problem. No transcript is read. |
   ```

3. 在 `docs/90-agent/reference/plain-language.md`，第 24 行到第 44 行（從被切斷的 docs-check bullet 到 `## 完成紀錄\` 以下的段落…` 那行）換成接回原句的一行：

   ```md
   - docs-check：`proseFindings` 檢查 audience 是 `human` 的 reference 頁，以及 TODO 條目 `## 完成紀錄` 以下的段落，回報 `long-sentence`、`bare-code` 與 `stock-opener`（句首用「值得注意的是」「Notably」這類套語）。
   ```

4. 在 `docs/90-agent/reference/plain-language.md`，`句子的切點是 …` 那一段之後、`## 完成紀錄` 之前，插入改寫後的整節（frontmatter 的 `last_verified` 改成 `2026-11-13`）：

   ```md
   ## Gate 前的白話說明

   每個 stage gate 的四行白話說明寫在 `json gate` 區塊的 `plain` 物件，一般 stage 和 stage agent 模式都一樣。主 session 不必另外印這四行。

   - `done`：這一站做了什麼。
   - `result`：結果如何。
   - `decide`：現在要使用者決定什麼。
   - `risk`：還沒驗過或有風險的地方。

   寫法有四條規則：

   1. 主語和動詞緊鄰，中間不塞長修飾語。
   2. 不把活物的動作套在無生命的東西上，要寫清楚誰做了什麼。
   3. 保留「因為」「所以」這類銜接詞。
   4. 不用一個抽象動詞代替整句說明。

   `lib/plain.js` 的 `plainProblem` 檢查第 1、2、4 條能用程式看出來的部分：一個子句最多 60 欄、最多兩個「的」，以及兩份詞表。第 3 條程式查不出來。

   `hooks/gate.js` 放行 stage gate 時，從報告檔的 `json gate` 區塊取出 `plain`。它用 `updatedInput` 把四行接在第一題的題目下方，中間空一行，每部分一行。使用者在題目卡片裡看到這四行。題目已經帶著這四行時，程式不會再接一次。`plain` 的格式不對時，gate 會被退回，退件訊息一次列出所有問題。
   ```

5. 在 `docs/02-architecture/layout.md` 第 115 行，`gate.js` 那列的開頭換掉。從 `stamps when a gate opened, so the wait can be timed;` 之後到 `with \`gate.station\` set,` 之前那段（`on a controlled stage it also validates … a malformed file gate;`）換成下面這段，其餘字不動；frontmatter 的 `last_verified` 改成 `2026-11-13`：

   ```md
    on a stage gate it puts the report's four `plain` lines into the question card, under the first question; it sends a gate it could fix — the header, option one's case, or on a controlled stage the file's own gate in place of a copy that drifted — through `updatedInput`, lists every problem it still refuses in one refusal, and records each pass as a `gate-pass` intercepts row;
   ```

6. 重跑第 1 步的檢查，看它不印任何東西。再跑：

   ```
   node --test tests/enforcement-handover.test.js tests/enforcement.test.js tests/record-docs.test.js tests/todo-plain-rule.test.js
   node -e "const {checkFile}=require('./scripts/docs-check.js'); for (const f of ['docs/90-agent/reference/enforcement.md','docs/90-agent/reference/plain-language.md','docs/02-architecture/layout.md']) console.log(f, JSON.stringify(checkFile('.', f, 'reference')))"
   node scripts/map.js
   ```

   測試全綠；三頁的 checkFile 都印 `[]`；重產的 `.fankeel/map.md` 裡 `gate.js` 那列含 `gate-pass`（`.fankeel/map.md` 被 git 忽略，不 commit）。

7. Commit：`docs: hooks/gate.js puts the plain lines into the gate card`。

## Task 9: 發版 0.217.0 與 Watch TODO（最後一個任務）

**Files:**
- Modify: `package.json` — `version` 改成 `0.217.0`。同一支 `scripts/version.js` 也寫 `.claude-plugin/plugin.json` 的 `version` 與另外 15 個 `skills/*/SKILL.md` 的 `version:` 行；這些只由那支 script 改，沒有其他任務碰它們，所以不另列（FILE_CAP 3）
- Modify: `skills/fankeel/SKILL.md` — 第 225-227 行 option one 怎麼填的說明、第 461-462 行的白話說明句、`last_verified`，以及 version.js 改的 `version:`
- Modify: `docs/90-agent/todo/gate-first-try-rate.md` — `todo.js new --id gate-first-try-rate` 新建的 Watch 條目
- Read: `scripts/version.js` — 18 處的清單（第 28 行 `MANIFESTS`）
- Read: `scripts/todo.js` — `new` 的旗標（第 7-8、46-74 行）
- Read: `hooks/gate.js` — 條目的 `--link`，B 組完成後記 `gate-pass` 列的地方
- Read: `scripts/sessions.js` — `--intercepts`、`--since`、`--until` 的用法
- Read: `docs/90-agent/todo/audit-10.md` — Watch 條目的範例

**Interfaces:**
- Consumes: 索引 `## 共用介面` 的 `scripts/sessions.js --intercepts`（`N > 0` 時多印 `stage gates <N>, first try <M> (<P>%)`，`--since`／`--until` 限定日期）；Task 7 的 `nextLabelOf`（SKILL.md 的句子提到它）。本任務在 Task 7、Task 8 都完成後才做，因為版本號是整份計畫最後一步。
- Produces: 版本 `0.217.0`（18 處）；一條 `state: watch` 的 TODO 條目。

**Dispatch:** implementer, opus

1. 先看現況，確認還是 0.216.0：

   ```
   node scripts/version.js
   ```

   預期印 `fankeel version — 0.216.0, in all 18 places.`

2. 在 `skills/fankeel/SKILL.md` 第 225-227 行（`Option one is the one part of this that varies, …` 到 `` `lib/render.js` fills it from `nextStage`. At the **last `` 那行），三行換成下面五行；第 228 行 `stage on the route** there is no next stage, …` 起不動：

   ```md
   Option one is the one part of this that varies, and it varies with the route
   rather than with the stage. `lib/stages.js` substitutes it: the injected rule
   carries `{{NEXT_LABEL}}`, which `rulesFor` fills through `nextLabelOf` from the
   `nextStage` that `lib/render.js` passes — the literal `Go to Plan`, cased the
   way `hooks/gate.js` checks it. At the **last
   ```

3. 在 `skills/fankeel/SKILL.md` 第 463-464 行（原第 461-462 行，第 2 步多了兩行），兩行換成下面兩行，frontmatter 的 `last_verified: 2026-11-09` 改成 `last_verified: 2026-11-13`：

   ```md
   Before every stage gate, `hooks/gate.js` puts the `json gate` block's four `plain` lines
   into the question card, so the session does not print them ([plain-language.md](../../docs/90-agent/reference/plain-language.md)).
   ```

   改完確認舊句不在、新句都在：

   ```
   node -e "const t=require('fs').readFileSync('skills/fankeel/SKILL.md','utf8'); for (const [s,w] of [['carries \`{{NEXT}}\`',false],['carries \`{{NEXT_LABEL}}\`',true],['puts the \`json gate\` block',true]]) if (t.includes(s)!==w) console.log((w?'missing':'stale')+': '+s)"
   ```

   不印任何東西。

4. Bump minor（新功能），在本 worktree 跑（會改 `package.json`、`.claude-plugin/plugin.json` 與每個 `skills/*/SKILL.md` 的 `version:`）：

   ```
   node scripts/version.js 0.217.0
   node scripts/version.js
   ```

   第二行預期印 `fankeel version — 0.217.0, in all 18 places.`

5. 記 Watch TODO。在本 worktree 跑（中文直接寫，body 第二行開頭是 `完成條件：`）：

   ```
   node scripts/todo.js new --label gate --title "stage gate 首次通過率" --description "0.217.0 上線後量 stage gate 一次過的比例" --id gate-first-try-rate --state watch --link hooks/gate.js --group "gate 首次通過率" --timing "if: 0.217.0 上線後累積 30 個 stage gate" --body "來源：2026-11-13 gate 一次寫對的設計（docs/90-agent/plans/2026-11-13-gate-first-try-design.md 的成功標準）。上線後要量的是 0.217.0 上線後的頭 30 個連續 stage gate：跑 node scripts/sessions.js --intercepts --since <0.217.0 上線日>，等 stage gates 那一行到 30 時讀 first try 的數字；指令加總整段日期，所以超過 30 時加 --until <第 30 個 stage gate 那天> 切在那天，那天仍超過 30 就以 first try 的百分比換算 30 個裡的數量。
   完成條件：上線後連續 30 個 stage gate 至少 24 個一次過（first try ≥ 24/30），用上面的指令量；未達就開一條修正條目。"
   ```

   預期印 `fankeel todo: docs/90-agent/todo/gate-first-try-rate.md`，而且檔案在本 worktree 裡（不是主 checkout；不要加 `--root`）。若印 `not filed`，照它列的項目改 body 再跑一次，`--timing` 與 `完成條件：` 那行的意思不改。

6. 跑測試：

   ```
   node --test tests/contract.test.js tests/todo-plain-rule.test.js
   node scripts/todo-check.js
   ```

   全綠；todo-check 沒有提到新條目。

7. Commit（`docs/90-agent/todo/gate-first-try-rate.md` 用 `git add` 加入，其餘 `git add -u`）：`release: 0.217.0 — gate first try; watch first-try rate`。

## Coverage

| promise | task |
|---|---|
| 注入給 controller 的「先印四行」規則（`lib/stages.js` 的 Every gate 行、controller 的 `its plain lines printed above it`）與 `skills/fankeel/SKILL.md:461`、`enforcement.md:96`、`plain-language.md` 改成「四行由 hook 放進題目卡片，session 不必另印」。 | Task 7（controller 規則與 CONTROL_TEMPLATE）、Task 8（`enforcement.md:96`、`plain-language.md`、`layout.md`）、Task 9（`skills/fankeel/SKILL.md:461`）；Every gate 行是 `lib/plain.js` 的 `PLAIN_RULE`，由 A 組改；`scripts/await.js:225`、`agents/fankeel-brain.md:192`、`docs/90-agent/reference/subagents.md:626` 由 B 組 Task 6 改 |
| `lib/stages.js:125` 的 `{{NEXT}}` 改注入字面的 option one（`Go to Plan`），讓第一次就寫對的機會變高；hook 的大小寫修正是第二道。 | Task 7（含 `pipeline.md` 的 token 清單）、Task 9（`skills/fankeel/SKILL.md:225-227` 的說明） |
| 上線後：連續 30 個 stage gate 至少 24 個一次過，用 `sessions.js --intercepts` 量（另記 Watch TODO）。 | Task 9 |
