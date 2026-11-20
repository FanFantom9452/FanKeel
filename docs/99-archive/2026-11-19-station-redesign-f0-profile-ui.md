---
status: current
task: task-20261119T031644
---

# station 版面重新設計 F0 profile-ui Implementation Plan

**Goal:** 在 profile 加上 `ui.panels`、`ui.files.mode`、`ui.landing` 三個只讀寫機器層的鍵，並重產 `docs/01-guide/profile.md` 的設定表。
**Architecture:** `lib/profile.js` 在 KEYS literal 之後加三個鍵（不進精靈），`ui.panels` 由新的 `parsePanels` 收「id:side」字串或物件、回物件；機器層限定改成同一個 `machineOnly(key)`，讀（:644）與寫（:661）共用，涵蓋 `ui.lang`、`pane.lang`、`local.dir` 與每個 `ui.` 開頭的鍵；`display()` 把物件印回寫入時的形狀。最後跑 `node scripts/profile-table.js` 讓產生表跟上。
**Tech Stack:** Node ≥ 22.13（`node:test`、`node:assert/strict`）；CommonJS；不加任何套件。
**Spec:** [2026-11-19-station-redesign-design.md](2026-11-19-station-redesign-design.md)
**Planned at:** cd81a774d

判決：`docs/90-agent/judgements/2026-11-19-station-profile-prefs.md`（位置自動記住、寫 profile 機器層、寬度只記 localStorage）。前端 store、`usePanel`、`PanelMenu` 是 F1（`2026-11-19-station-redesign-f1-work-shell.md`），它讀本組的鍵。

## Global Constraints

- `package.json` `engines.node` 是 `>=22.13`；根目錄測試是 `node --test`，檔頭 `'use strict'`，用 `node:test` 與 `node:assert/strict`，暫存目錄一律 `require('./tmp.js')`（`tests/tmp.js`）。
- `lib/*.js` 是 CommonJS、4 格縮排。新 KEYS 照 `lib/profile.js:884-897` 的做法加在 literal 之後：別頁引用的行號不動，也因為 `WIZARD_KEYS`（`lib/profile.js:168`）在 literal 之後就算好，新鍵不進 station 的精靈。
- 機器層限定鍵今天寫死在兩處：讀 `lib/profile.js:644`、寫 `lib/profile.js:661`；改成同一個 `machineOnly(key)`。
- 值沒有列舉的 KEYS 用 `values: []` 加 `free` 說明（`lib/profile.js:30`、`:71` 的寫法）；`profileTable()`（`lib/profile.js:177-199`）讀 `values`／`free`／`builtin`／`desc` 產表，`builtin: null` 不印「內建」。
- `docs/01-guide/profile.md` 是 `profileTableMarkdown()` 的產物，`tests/profile-table.test.js:13-18` 斷言它跟重產結果一字不差；重產指令 `node scripts/profile-table.js`（`scripts/profile-table.js:29` 寫回檔案）。
- `POST /profile` 收表單欄位 `nonce`、`scope=machine`、`key`、`value`；空字串是清除該鍵；每一對先過 `profile.parseValue` 才寫（`scripts/station.js:1444-1477`，cd81a774d、C 改之前的行號），本組不改 `scripts/station.js`。
- 實作者只跑本組的測試：`node --test tests/profile-ui.test.js tests/profile-table.test.js tests/profile.test.js`。commit 訊息要符合 `commit.format` `^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`（`.fankeel/profile.json`）。

## Risks

- `display()` 加了物件分支，其他回物件的鍵（若有）在 `profile show` 的印法會從 `[object Object]` 變成 `k:v,k:v` — Task 1 — 跑 `node --test tests/profile.test.js` 確認沒有測試依賴舊印法；有就停下回報，不改那個測試。
- `machineOnly` 取代寫死三鍵時把 `ui.lang` 也收進 `ui.` 前綴；`station.*` 等其他「只讀機器層」的鍵是在各自讀取端只讀機器層、不經這裡 — Task 1 — 不把它們加進 `machineOnly`，行為照舊。
- 重產表格會整段改寫 `docs/01-guide/profile.md` 的表；若 build 時別的組也動了 KEYS（K 只讀 `lib/profile.js`，照 index 不會），表會多出別組的列 — Task 1 — 重產後 `git diff docs/01-guide/profile.md` 只應多出三列 `ui.*`，多出別的就停下回報。

## Task 1: `ui.*` profile 鍵、機器層限定與設定表

**Files:**
- Modify: `lib/profile.js` — `ui.panels`、`ui.files.mode`、`ui.landing` 三個 KEYS（literal 之後）；`parsePanels`；`machineOnly` 取代 :644 與 :661 的寫死三鍵；`display` 印物件。
- Modify: `docs/01-guide/profile.md` — 以 `node scripts/profile-table.js` 重產，不手改。
- Read: `tests/tmp.js` — 暫存目錄。
- Read: `scripts/profile-table.js` — 重產設定表。
- Read: `tests/profile-table.test.js` — 設定表一字不差的檢查。
- Read: `scripts/station.js` — `POST /profile` 怎麼驗與寫（:1444-1477，cd81a774d、C 改之前的行號；F0 先於 C 建），不改。
- Test: `tests/profile-ui.test.js`

**Interfaces:**
- Consumes: none
- Produces: `ui.panels`（值 `{ [panelId: string]: 'left'|'right'|'bottom'|'hidden' }`；寫入時收 `"<id>:<side>,<id>:<side>"` 字串或物件，空字串清除）、`ui.files.mode`（`'changes'|'flat'|'path'|'tree'`，內建 `changes`）、`ui.landing`（`'now'|'work'|'files'|'review'|'prefs'`，內建 `now`）；都只讀寫機器層，隨 `profiles.machine.values` 進 station-data。`profile.display(obj)` → `'id:side,id:side'`。

**Flows:** none

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. Write the failing test.

   在 `tests/profile-ui.test.js`：

   ```js
   'use strict';
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const profile = require('../lib/profile.js');
   const tmp = require('./tmp.js');

   test('ui.panels takes id:side pairs or an object and refuses anything else', () => {
       assert.deepEqual(profile.parseValue('ui.panels', 'changes:bottom,sessions:right'), { value: { changes: 'bottom', sessions: 'right' } });
       assert.deepEqual(profile.parseValue('ui.panels', { changes: 'hidden' }), { value: { changes: 'hidden' } });
       assert.deepEqual(profile.parseValue('ui.panels', ''), { value: {} });
       for (const bad of ['changes:top', 'Changes:left', 'changes', ':left', 'a:left,a:right', 'a:left:x']) {
           assert.match(profile.parseValue('ui.panels', bad).error, /^ui\.panels is /, bad);
       }
   });

   test('ui.files.mode and ui.landing are enums whose builtins are changes and now', () => {
       assert.deepEqual(profile.parseValue('ui.files.mode', 'tree'), { value: 'tree' });
       assert.ok(profile.parseValue('ui.files.mode', 'list').error);
       assert.deepEqual(profile.parseValue('ui.landing', 'review'), { value: 'review' });
       assert.ok(profile.parseValue('ui.landing', 'sessions').error);
       const got = profile.read(tmp('fankeel-profile-ui-'), null);
       assert.equal(got.values['ui.files.mode'], 'changes');
       assert.equal(got.values['ui.landing'], 'now');
       assert.equal(got.values['ui.panels'], undefined);
   });

   test('every ui.* key is machine-only: refused in a project file, ignored there on read', () => {
       const project = tmp('fankeel-profile-ui-p-');
       const config = tmp('fankeel-profile-ui-m-');
       const pFile = profile.projectFile(project);
       const refused = profile.write(pFile, 'ui.panels', 'changes:left');
       assert.equal(refused.ok, false);
       assert.match(refused.reason, /machine-wide/);
       assert.equal(profile.write(pFile, 'ui.lang', 'en').ok, false);
       assert.equal(profile.write(pFile, 'local.dir', 'D:/x').ok, false);
       fs.mkdirSync(path.dirname(pFile), { recursive: true });
       fs.writeFileSync(pFile, JSON.stringify({ 'ui.landing': 'review', guard: 'deny' }));
       assert.equal(profile.write(profile.machineFile(config), 'ui.panels', 'changes:left').ok, true);
       const got = profile.read(project, config);
       assert.deepEqual(got.values['ui.panels'], { changes: 'left' });
       assert.equal(got.sources['ui.panels'], 'machine');
       assert.equal(got.values['ui.landing'], 'now');
       assert.equal(got.sources['ui.landing'], 'builtin');
       assert.equal(got.values.guard, 'deny');
   });

   test('display prints ui.panels in the form it is written; the keys stay off the wizard', () => {
       assert.equal(profile.display({ changes: 'bottom', sessions: 'right' }), 'changes:bottom,sessions:right');
       for (const k of ['ui.panels', 'ui.files.mode', 'ui.landing']) {
           assert.ok(profile.KEYS[k], k);
           assert.equal(Object.keys(profile.WIZARD_KEYS).includes(k), false, k);
           assert.match(profile.KEYS[k].desc, /^[^\n]+只讀機器層[^\n]*$/, k);
       }
   });

   test('the generated settings table lists the three ui.* keys', () => {
       const page = fs.readFileSync(path.join(__dirname, '..', 'docs', '01-guide', 'profile.md'), 'utf8');
       for (const k of ['ui.panels', 'ui.files.mode', 'ui.landing']) assert.ok(page.includes('| `' + k + '` |'), k);
   });
   ```

2. Run it and watch it fail: `node --test tests/profile-ui.test.js` — `unknown key: ui.panels`（最後一條是 `ui.panels` 不在表裡）。

3. Write the minimal implementation. 在 `lib/profile.js`，`parseRepoPath`（:570-578）之後加：

   在 `lib/profile.js`：

   ```js
   // `ui.panels`（docs/90-agent/plans/2026-11-19-station-redesign-design.md §3）：面板 id 對位置。
   // POST /profile 送「id:side,id:side」字串，profile.json 存成物件；兩種都收，回物件。
   const PANEL_SIDES = ['left', 'right', 'bottom', 'hidden'];
   function parsePanels(raw) {
       const bad = { error: 'ui.panels is comma-separated <panel>:<left|right|bottom|hidden>, such as changes:bottom,sessions:right' };
       const pairs = raw && typeof raw === 'object' && !Array.isArray(raw) ? Object.entries(raw)
           : String(raw === null || raw === undefined ? '' : raw).split(',').map((s) => s.trim()).filter(Boolean).map((s) => s.split(':'));
       const value = {};
       for (const [id, side, extra] of pairs) {
           if (extra !== undefined || !/^[a-z][a-z0-9-]{0,31}$/.test(String(id)) || !PANEL_SIDES.includes(side)) return bad;
           if (Object.prototype.hasOwnProperty.call(value, id)) return bad;
           value[id] = side;
       }
       return { value };
   }

   // 只讀寫機器層的鍵：跟著人和這台機器，不跟專案。read 與 write 共用這一份。
   function machineOnly(key) {
       return key === 'pane.lang' || key === 'local.dir' || key.startsWith('ui.');
   }
   ```

4. 在 `lib/profile.js` 的 `parseValue`，`if (key === 'schema.snapshot' || …)` 那行（:613）之前加一行：

   在 `lib/profile.js`：

   ```js
       if (key === 'ui.panels') return parsePanels(raw);
   ```

5. 在 `lib/profile.js` 的 `read()`，:643-644 兩行換成：

   在 `lib/profile.js`：

   ```js
           // ui.*、pane.lang 與 local.dir 只讀機器層；專案層的值看得到但沒有人用（machineOnly）。
           if (p && !p.error && !machineOnly(key)) { values[key] = p.value; sources[key] = 'project'; continue; }
   ```

   在 `lib/profile.js` 的 `write()`，:661 那行換成：

   ```js
       if (machineOnly(key) && !(path.sep + path.normalize(file)).endsWith(path.sep + path.join(...MACHINE_FILE))) {
   ```

6. 在 `lib/profile.js` 的 `display()`（:818-822），`if (Array.isArray(v))` 那行之後加：

   在 `lib/profile.js`：

   ```js
       if (v && typeof v === 'object') return Object.entries(v).map(([k, s]) => k + ':' + s).join(',');
   ```

   在 `lib/profile.js`，`KEYS['schema.migrations'] = …`（:897）之後加：

   ```js
   // docs/90-agent/plans/2026-11-19-station-redesign-design.md §3、判決 2026-11-19-station-profile-prefs.md：
   // 監控站的版面偏好。在 literal 之後，所以不進 WIZARD_KEYS；machineOnly 讓它們只讀寫機器層。
   KEYS['ui.panels'] = { values: [], builtin: null, free: '逗號分隔的 面板:位置，位置是 left、right、bottom 或 hidden', desc: '監控站各面板放在哪一邊，面板選單一改就自動記住；只讀機器層；不設照各頁預設' };
   KEYS['ui.files.mode'] = { values: ['changes', 'flat', 'path', 'tree'], builtin: 'changes', desc: '檔案頁左側先列什麼：changes 改動、flat 只看檔案、path 路徑、tree 完整樹；只讀機器層' };
   KEYS['ui.landing'] = { values: ['now', 'work', 'files', 'review', 'prefs'], builtin: 'now', desc: '打開監控站、網址沒指定頁時先到哪一頁；只讀機器層' };
   ```

7. 重產設定表，不手改 `docs/01-guide/profile.md`：跑 `node scripts/profile-table.js`，再 `git diff --stat docs/01-guide/profile.md`，diff 只應是三列 `ui.*` 的新增。

8. Run it and watch it pass: `node --test tests/profile-ui.test.js tests/profile-table.test.js tests/profile.test.js`。
9. Commit（含 `docs/01-guide/profile.md`）：`feat(profile): ui.panels, ui.files.mode, ui.landing on the machine layer`。

## Coverage

| promise | task |
|---|---|
| 面板選單：移到左／右／下、隱藏、放回預設位置；分隔線可拖；位置自動記住（寫 profile 機器層 `ui.*`，寬度只記 localStorage）。 | Task 1（機器層 `ui.panels`、`ui.files.mode`、`ui.landing` 與 `machineOnly`）；選單、分隔線、寬度與前端 store 是 F1 |
| 設定說明頁 `docs/01-guide/profile.md` 跟 KEYS 一致（`tests/profile-table.test.js` 保持綠）。 | Task 1 step 7 |
