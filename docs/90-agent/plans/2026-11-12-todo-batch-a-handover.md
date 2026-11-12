---
status: design-intent
last_verified: 2026-11-12
---

# A 交棒與排隊 Implementation Plan

**Goal:** `later:` 備註改存 registry 專屬欄 `later`、交棒後的排隊清單不再截斷，並讓 `scripts/drive.js` 在 station 答交棒時寫下 `handoverAt` 與預答。
**Architecture:** `lib/registry.js` 的 `addNote` 認出 `later: ` 前綴，改寫進 `data.later`（不設筆數上限，每筆 ≤120 字）；`setStopped` 只對非排隊（asked）的項目套 `STOPPED_LIST_MAX`，`queued: true` 的全部保留；`lib/queued.js` 的 `landList` 讀 `later` 欄並相容舊的 `later: ` 備註。`scripts/drive.js` 在推進分支裡，若答的是 `handoverLabels` 的交棒標籤，呼叫與 `hooks/resume.js:105` 同一個 `registry.handover`、同一組參數。
**Tech Stack:** Node `>=22.13`、`node:test`、無依賴。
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

- `tests/land-queue.test.js:16-19` 與 `:80` 的 fixture 仍把 `later: ` 寫在 `notes` 裡 — Task 1 — 先讀該檔確認：`landList` 保留舊格式讀法（先舊備註、後 `later` 欄、去重），該檔不改也照綠；parent 的 `suite.js --fast` 會跑到它。
- `tests/away-leave.test.js:97-106` 斷言非排隊項目仍截在 `STOPPED_LIST_MAX` — Task 1 — 先讀該段：新的截斷只排除 `queued: true`，那段全是非排隊的 `rm f<i>`，結果不變。
- `scripts/task.js:1177` 的 `noted. <n> of 5 kept` 只數 `notes`，寫 `later:` 時數字不動 — Task 1 — 這是 D 組擁有的檔，本組不碰；`task.js note "later: …"` 照舊回 0 退出、內容進 `later`，訊息字面不算錯。
- drive 測試的交棒關卡要過 `handoff.readGate` 的形狀檢查（`lib/handoff.js:311-359`）— Task 2 — 關卡由 `handoverLabels(ROUTE)` 組出，選項二 `Go to Build — 每站照問` 符合 `:321` 的 `handing` 例外，問句以 `，交棒嗎？` 結尾符合 `:347`。

## Task 1: later 專屬欄與不截斷的排隊清單

**Files:**
- Modify: `lib/registry.js` — 新常數 `MAX_LATER_LEN`、`laterOf`；`addNote` 把 `later: ` 改寫進 `later`；`setStopped` 只截非排隊項目；export 兩個新名字
- Modify: `lib/queued.js` — `landList` 讀 `laterOf`，相容舊 `later: ` 備註
- Read: `tests/tmp.js` — `tmp(prefix)` 回一個新暫存根目錄
- Read: `tests/land-queue.test.js` — 舊格式 fixture 與 `landLines` 的輸出形狀
- Read: `tests/away-leave.test.js` — `:97-106` 非排隊截斷的既有斷言
- Test: `tests/registry-later.test.js`

**Interfaces:**
- Consumes: none（只用 `lib/registry.js` 既有的 `stringsOf`、`trim`、`appendUnique`、`update`、`stoppedOf`）
- Produces: registry entry 欄 `later: string[]`（每筆 ≤120 字，不設筆數上限）；`registry.laterOf(data) → string[]`；`registry.MAX_LATER_LEN = 120`；`registry.addNote(root, id, 'later: <text>')` 寫進 `later` 而非 `notes`，回 `true`/`false`（重複時 `false`）；`setStopped` 保留全部 `queued: true` 項目，非排隊項目保留最後 `STOPPED_LIST_MAX`（20）筆；`landList(data).later` 依序為舊 `notes` 裡的 `later: ` 再接 `later` 欄、去重

**Dispatch:** implementer, opus, high — architectural 類的 floor（lib/profile.js dispatchFor：opus、effort high）。

1. Write the failing test. 新檔 `tests/registry-later.test.js`，`git add` 它：

   In `tests/registry-later.test.js`, the whole file:

   ```js
   'use strict';

   // docs/90-agent/plans/2026-11-12-todo-batch-design.md §1: `later:` notes live in
   // their own field, and the queued list after the handover is not cut at
   // STOPPED_LIST_MAX — the 收工清單 lists every one.

   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const registry = require('../lib/registry.js');
   const { landList, writeLandList, landLines } = require('../lib/queued.js');
   const tmp = require('./tmp.js');

   const SID = 'aaaaaaaa-0000-4000-8000-0000000000a1';

   function fresh(extra) {
       const root = tmp('fankeel-registry-later-');
       registry.writeSession(root, SID, Object.assign({
           task: 'later test', route: ['plan', 'build', 'verify', 'land'], stage: 'verify', active: true,
           started: '2026-11-12T00:00:00.000Z', updated: new Date().toISOString(),
       }, extra));
       return root;
   }
   const read = (root) => registry.readSession(root, SID);

   test('21 queued after the handover: all kept, and the 收工清單 lists all 21', () => {
       const root = fresh({ handoverAt: '2026-11-12T01:00:00.000Z' });
       for (let i = 1; i <= 21; i++) registry.setStopped(root, SID, 'push', 'git push origin b' + i, { queued: true, cwd: '/w' });
       const data = read(root);
       assert.equal(registry.stoppedOf(data).length, 21);
       const file = path.join(root, 'queued.sh');
       const list = writeLandList(file, data, () => null);
       assert.equal(list.queued.length, 21);
       const lines = landLines(file, list);
       assert.match(lines, /21 條排隊/);
       assert.match(lines, /\n {2}1\. push · git push origin b1\n/);
       assert.match(lines, /\n {2}21\. push · git push origin b21$/);
       assert.match(fs.readFileSync(file, 'utf8'), /21 command\(s\) queued/);
   });

   test('asked entries stay capped at STOPPED_LIST_MAX while queued ones are all kept', () => {
       const root = fresh();
       for (let i = 0; i < 3; i++) registry.setStopped(root, SID, 'push', 'git push q' + i, { queued: true });
       for (let i = 0; i < registry.STOPPED_LIST_MAX + 5; i++) registry.setStopped(root, SID, 'delete', 'rm f' + i);
       const list = registry.stoppedOf(read(root));
       assert.equal(list.filter((e) => e.queued === true).length, 3);
       const asked = list.filter((e) => e.queued !== true);
       assert.equal(asked.length, registry.STOPPED_LIST_MAX);
       assert.equal(asked[0].command, 'rm f5');
       assert.equal(list[list.length - 1].command, 'rm f' + (registry.STOPPED_LIST_MAX + 4));
   });

   test('later notes, then 5 more notes after verify: notes keep their five, later keeps every one', () => {
       const root = fresh();
       assert.equal(registry.addNote(root, SID, 'later: Task 3 — 在手機上按一次'), true);
       assert.equal(registry.addNote(root, SID, 'later: Task 5 — 在 Chrome 標一個 node'), true);
       for (let i = 1; i <= 5; i++) registry.addNote(root, SID, 'verify note ' + i);
       const data = read(root);
       assert.deepEqual(registry.notesOf(data), ['verify note 1', 'verify note 2', 'verify note 3', 'verify note 4', 'verify note 5']);
       const want = ['Task 3 — 在手機上按一次', 'Task 5 — 在 Chrome 標一個 node'];
       assert.deepEqual(registry.laterOf(data), want);
       assert.deepEqual(landList(data).later, want);
   });

   test('a later entry is cut at MAX_LATER_LEN, a repeat is dropped, and a legacy later: note still reaches the 收工清單', () => {
       const root = fresh({ notes: ['later: Task 9 — 舊格式'] });
       assert.equal(registry.addNote(root, SID, 'later: ' + 'x'.repeat(200)), true);
       assert.equal(registry.addNote(root, SID, 'later: ' + 'x'.repeat(200)), false);
       const data = read(root);
       assert.equal(registry.MAX_LATER_LEN, 120);
       assert.equal(registry.laterOf(data)[0].length, registry.MAX_LATER_LEN);
       assert.deepEqual(landList(data).later, ['Task 9 — 舊格式', 'x'.repeat(120)]);
   });
   ```

2. Run it and watch it fail（`laterOf` 不存在、第 21 筆被截掉）：

   ```
   node --test tests/registry-later.test.js
   ```

3. Write the minimal implementation. 先加常數與讀取器：

   In `lib/registry.js`, directly below `const MAX_NOTE_LEN = 100;` (line 42), add:

   ```js
   // docs/90-agent/plans/2026-11-12-todo-batch-design.md §1: a `later: ` note —
   // what the user will do by hand, from the hands question — is kept in its own
   // field, so the notes written after it never push it out. No cap on the count.
   const MAX_LATER_LEN = 120;
   const LATER_NOTE = /^later:\s*/;
   ```

4. Write the `setStopped` change. 改寫 `:906-912` 的註解末句並換掉 `data.stopped = list.slice(-STOPPED_LIST_MAX);`：

   In `lib/registry.js`, in `setStopped()`, replace `data.stopped = list.slice(-STOPPED_LIST_MAX);` with:

   ```js
           // §1 of the 2026-11-12 batch design: a queued entry belongs to the
           // 收工清單 and is kept whole; only the asked ones are capped, oldest out.
           let over = list.filter((e) => e.queued !== true).length - STOPPED_LIST_MAX;
           data.stopped = list.filter((e) => e.queued === true || over-- <= 0);
   ```

   並把 `:910` 的 `STOPPED_LIST_MAX are kept.` 改成 `STOPPED_LIST_MAX asked entries are kept, every queued one.`。

5. Write `laterOf` and the `addNote` branch. 換掉整個 `addNote`（`:978-986`）：

   In `lib/registry.js`, replace `function addNote` and its comment with:

   ```js
   function laterOf(data) {
       return stringsOf(data, 'later').map((n) => trim(n, MAX_LATER_LEN));
   }

   // A note that repeats one already held is dropped rather than pushing a
   // still-useful one out — the same lesson learned twice is not two lessons.
   // A `later: ` note goes to `later` instead, prefix off, never evicted.
   function addNote(projectRoot, sessionId, note) {
       const raw = String(note == null ? '' : note).trim();
       if (LATER_NOTE.test(raw)) {
           const later = trim(raw.replace(LATER_NOTE, ''), MAX_LATER_LEN);
           if (!later) return false;
           return appendUnique(projectRoot, sessionId, 'later', later, laterOf, Infinity);
       }
       const text = trim(note, MAX_NOTE_LEN);
       if (!text) return false;
       return appendUnique(projectRoot, sessionId, 'notes', text,
           (data) => Array.isArray(data.notes) ? data.notes.filter((n) => typeof n === 'string') : [],
           MAX_NOTES);
   }
   ```

   `appendUnique` 的 `list.slice(-Infinity)` 回整個陣列，所以 `later` 不截。

6. Write the exports. 在 `module.exports` 的 `MAX_NOTE_LEN,` 下一行與 `notesOf,` 下一行：

   In `lib/registry.js`, in `module.exports`, add `MAX_LATER_LEN,` after `MAX_NOTE_LEN,` and `laterOf,` after `notesOf,`:

   ```js
       MAX_NOTE_LEN,
       MAX_LATER_LEN,
   ```

   In `lib/registry.js`, in `module.exports`, the second insertion:

   ```js
       notesOf,
       laterOf,
   ```

7. Write the `landList` change. 換掉 `lib/queued.js:10` 的 require 與 `:51-58` 的 `landList`：

   In `lib/queued.js`, replace the line that requires ./registry.js with:

   ```js
   const { stoppedOf, notesOf, laterOf } = require('./registry.js');
   ```

   In `lib/queued.js`, replace `landList` and the comment above it with:

   ```js
   // docs/99-archive/2026-11-11-plan-handover-design.md §3: the 收工清單.
   // What was queued (hooks/guard.js) and what the user chose to do by hand
   // later, written when the task enters land — not only when the user comes
   // back and types. `later` is the registry's own field since the 2026-11-12
   // batch (§1); a record from before it still holds `later: ` notes, read first.
   const LATER = /^later: /;
   function landList(data) {
       const legacy = notesOf(data).filter((n) => LATER.test(n)).map((n) => n.replace(LATER, ''));
       const later = legacy.concat(laterOf(data).filter((l) => !legacy.includes(l)));
       return { queued: queuedOf(data), later };
   }
   ```

8. Run it and watch it pass：

   ```
   node --test tests/registry-later.test.js
   ```

9. Commit：

   ```
   git add tests/registry-later.test.js lib/registry.js lib/queued.js
   git commit -m "fix: later notes own field, queued list uncapped"
   ```

## Task 2: drive 答交棒就交棒

**Files:**
- Modify: `scripts/drive.js` — 新函式 `handoverAnswered`；`run()` 推進分支在 `gateClose` 之前呼叫 `registry.handover`；export `handoverAnswered`
- Read: `hooks/resume.js` — `:95-109` 互動路徑的 `registry.handover` 呼叫與參數，照抄
- Read: `lib/stages.js` — `handoverLabels(route)`（`:646-658`）、`normaliseRoute`
- Read: `lib/handoff.js` — `gateHeader`、`formatProblems`（`:311-359`）的關卡形狀
- Read: `lib/profile.js` — `profileFor(root, data).values['preanswer.rules']`
- Test: `tests/drive.test.js`

**Interfaces:**
- Consumes: `registry.handover(root, id, answers, rules) → boolean`、`registry.awayAnswers(route, stage) → { [stage]: 'Recommended' }`、`registry.handedOver(data) → boolean`、`registry.preanswerOf(data) → { answers, stops, at, rules } | null`（皆 lib/registry.js 既有、本組 Task 1 不動這四個；implementer 不必開該檔，簽名即此）；`handoverLabels(route) → { stage, next, handover, each, stay, pause }`、`normaliseRoute(route)`（`lib/stages.js` 既有）
- Produces: `handoverAnswered(data, answers) → boolean`（`scripts/drive.js` export；`data.stage === handoverLabels(data.route).stage` 且某個答案等於 `handover` 標籤）；drive 答交棒後 registry 有 `handoverAt`（ISO 字串）與 `preanswer`

**Dispatch:** implementer, opus, high — architectural 類的 floor（lib/profile.js dispatchFor：opus、effort high）。

1. Write the failing test. 先讓 `setup` 與 `fakeSpawn` 可指定站與關卡內容：

   In `tests/drive.test.js`, replace `function setup()` with:

   ```js
   function setup(stage = 'survey') {
       const root = tmp('fankeel-drive-');
       const config = tmp('fankeel-drive-config-');
       registry.writeSession(root, ID, {
           task: 'drive test', route: ROUTE, stage, active: true,
           started: '2026-10-10T00:00:00.000Z', updated: '2026-10-10T00:00:00.000Z',
           moves: [[stage, Date.now(), null]], configDir: config,
       });
       return { root, env: { ...process.env, CLAUDE_CONFIG_DIR: config } };
   }
   ```

2. Write the `fakeSpawn` body option. 簽名改成 `fakeSpawn(root, { status = 'done', usd = 0.1, delayMs = 0, body = null } = {})`，寫檔那行改成：

   In `tests/drive.test.js`, in `fakeSpawn()`, replace `fs.writeFileSync(file, gateBlock(status, data.stage));` with:

   ```js
               fs.writeFileSync(file, body || gateBlock(status, data.stage));
   ```

3. Write the handover gate and the three tests. 檔頭 require 區把 `handoverAnswered` 加進 scripts/drive.js 那行的解構，並加一行 `const { handoverLabels } = require('../lib/stages.js');`；`gateBlock` 之後加 `handoverBlock`，檔尾加三例：

   In `tests/drive.test.js`, below `function gateBlock`, add:

   ```js
   // The plan gate as lib/stages.js handoverLabels writes it: option one hands over.
   function handoverBlock() {
       const l = handoverLabels(ROUTE);
       const gate = {
           status: 'done',
           questions: [{
               header: handoff.gateHeader('plan', 'build'),
               question: 'Plan -> Build | fankeel : drive test，交棒嗎？',
               options: [
                   { label: l.handover, description: '之後全部走 Recommended。' },
                   { label: l.each, description: '每站照問。' },
                   { label: l.stay, description: '留在本站。' },
                   { label: l.pause, description: 'next 設為暫停。' },
               ],
               multiSelect: false,
           }],
           next: 'paused at plan',
       };
       return '報告。\n\n```json gate\n' + JSON.stringify(gate) + '\n```\n';
   }
   ```

   In `tests/drive.test.js`, at the end of the file, add:

   ```js
   test('handoverAnswered: only the handover label, only at the handover stage', () => {
       const l = handoverLabels(ROUTE);
       assert.equal(handoverAnswered({ stage: 'plan', route: ROUTE }, { q: l.handover }), true);
       assert.equal(handoverAnswered({ stage: 'plan', route: ROUTE }, { q: l.each }), false);
       assert.equal(handoverAnswered({ stage: 'survey', route: ROUTE }, { q: l.handover }), false);
       assert.equal(handoverAnswered({ stage: 'plan', route: ROUTE }, null), false);
   });

   test('drive answers the plan gate\'s handover on the station: handoverAt and preanswer are written, then the stage moves', async () => {
       const { root, env } = setup('plan');
       const calls = [];
       const out = await drive(base(root, env, { maxRounds: 1 }), { spawn: fakeSpawn(root, { body: handoverBlock() }), sleep: answerer(root, (q) => q.options[0].label), pollMs: 5, task: (args) => { calls.push(args); } });
       assert.equal(out.stopped, 'rounds');
       assert.deepEqual(calls, [['stage', 'build']]);
       const data = registry.readSession(root, ID);
       assert.equal(registry.handedOver(data), true);
       assert.equal(typeof data.handoverAt, 'string');
       const pre = registry.preanswerOf(data);
       assert.ok(pre, 'preanswer written');
       assert.equal(pre.answers.build, 'Recommended');
   });

   test('drive on an ordinary option one before the handover stage writes no handoverAt', async () => {
       const { root, env } = setup();
       const out = await drive(base(root, env, { maxRounds: 1 }), { spawn: fakeSpawn(root), sleep: answerer(root, (q) => q.options[0].label), pollMs: 5, task: () => {} });
       assert.equal(out.stopped, 'rounds');
       const data = registry.readSession(root, ID);
       assert.equal(registry.handedOver(data), false);
       assert.equal(registry.preanswerOf(data), null);
   });
   ```

4. Run it and watch it fail（`handoverAnswered` 不是函式、`handedOver` 為 false）：

   ```
   node --test tests/drive.test.js
   ```

5. Write the minimal implementation. require 區加 `lib/stages.js`，`taskEnv` 之後加 `handoverAnswered`：

   In `scripts/drive.js`, below `const profileLib = require('../lib/profile.js');`, add:

   ```js
   const { handoverLabels, normaliseRoute } = require('../lib/stages.js');
   ```

   In `scripts/drive.js`, below `function taskEnv`, add:

   ```js
   // The plan gate's option one (lib/stages.js handoverLabels) answered on the
   // station. hooks/resume.js records it when the gate is answered in the
   // session; here no AskUserQuestion ran, so run() records it the same way.
   function handoverAnswered(data, answers) {
       const labels = handoverLabels(data.route);
       return data.stage === labels.stage && Object.values(answers || {}).map(String).includes(labels.handover);
   }
   ```

6. Write the call in `run()`. 在 `if (next.kind === 'advance') {` 的註解之前、`registry.gateClose` 那行之前：

   In `scripts/drive.js`, in `run()`, inside `if (next.kind === 'advance') {` before the `registry.gateClose` line, add:

   ```js
                   // The same write hooks/resume.js:105 makes: every stage
                   // pre-answered, handoverAt set, the profile's preanswer.rules.
                   if (handoverAnswered(data, got.answers)) {
                       const profile = profileLib.profileFor(root, data);
                       const rules = profile && profile.values ? profile.values['preanswer.rules'] : null;
                       if (!registry.handover(root, opts.session, registry.awayAnswers(normaliseRoute(data.route), stage), Array.isArray(rules) ? rules : null)) {
                           return stop('error', { detail: 'the handover at the ' + stage + ' gate could not be recorded' });
                       }
                   }
   ```

7. Write the export. `module.exports` 改成：

   In `scripts/drive.js`, replace the `module.exports` line with:

   ```js
   module.exports = { parse, capReason, afterAnswer, lastJson, argsFor, insidePlugin, taskEnv, handoverAnswered, drive };
   ```

8. Run it and watch it pass：

   ```
   node --test tests/drive.test.js
   ```

9. Commit：

   ```
   git add scripts/drive.js tests/drive.test.js
   git commit -m "fix: drive records the handover answered on station"
   ```

## Coverage

| promise | task |
|---|---|
| 「排隊上限與備註被擠掉」：`later:` 備註移出五筆 `notes`，改存 registry entry 的專屬欄 `later`（陣列，每筆 ≤120 字），不佔 notes 上限；交棒後的排隊清單不再在 `STOPPED_LIST_MAX`（lib/registry.js:912）截斷，收工清單列全部。 | Task 1 |
| 測試：排隊 21 筆與 verify 後再加 5 筆備註兩種情況，收工清單各列全部且 `later` 完整。 | Task 1 |
| 「drive 答交棒不交棒」：scripts/drive.js:199-206 在 station 答案是交棒標籤時呼叫 `registry.handover` 並寫預答，與互動路徑同一函式。 | Task 2 |
| 測試：tests/drive.test.js 加一例，答交棒後 registry 有 `handoverAt` 與 `preanswer`。 | Task 2 |
