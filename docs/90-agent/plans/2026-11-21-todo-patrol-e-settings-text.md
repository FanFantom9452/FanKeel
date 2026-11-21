---
status: design-intent
task: task-20261120T223132
---

# TODO 全表盤點 E settings-text Implementation Plan

**Goal:** 設定頁 mockup `auto` 的說明對得上「auto 照樣問關卡 A」，並照使用者的答覆把 `ui.landing` 這個鍵整個刪掉。
**Architecture:** 兩條 TODO 各一個 task。Task 1 只改 `station-ui/src/lib/profile-setup.ts` 第 58 行的一個字串，加一條 vitest。Task 2 從 `lib/profile.js` 的 `KEYS` 拿掉 `ui.landing`，連帶拿掉 `station-ui/src/lib/layout.ts` 裡讀它的型別與分支；`ui.landing` 走了之後 `saveUi` 沒有任何呼叫者（station-ui-19 把它列為死碼，見 `2026-11-21-todo-patrol-d-shell-cleanup-notes.md` 第 2 項），grep 確認沒有 importer 就連它和它的測試一起刪。再用 `scripts/profile-table.js` 重產 `docs/01-guide/profile.md` 的表，刪掉表下那段「只存不用」的說明。
**Tech Stack:** Node `node:test`（`tests/*.test.js`，CommonJS，4 格縮排）；station-ui 是 React 19.3.1、TypeScript 7.0.2、vitest 5.1.0（`station-ui/package.json`），2 格縮排。
**Spec:** [survey.md](../records/task-20261120T223132/survey.md)
**Planned at:** 3dfa3bc99

## Global Constraints

- 驗收是各條 TODO 檔的「完成條件：」：`docs/90-agent/todo/station-ui-14.md`（`profile-setup.ts` 與 `assets/station-v2/app.js` 都不再出現「不問就畫」）、`docs/90-agent/todo/station-ui-15.md`（鍵與表列已刪、`profile.md` 不再提它）。
- 不重建 `assets/station-v2/`：那是 group F 的檔（index `## 共用介面`），F 在 E 之後跑 `npm --prefix station-ui run build`。
- `lib/profile.js` 的 `KEYS` 是共用介面：E 刪掉 `KEYS['ui.landing']`，group B 的手機寫入白名單只列 `KEYS` 裡還有的鍵，所以 B 等 E。
- `docs/01-guide/profile.md` 在 `<!-- PROFILE_TABLE:START -->` 與 `<!-- PROFILE_TABLE:END -->` 之間的表是產生的（`scripts/profile-table.js`，來源 `lib/profile.js` 的 `profileTableMarkdown`）；`tests/profile-table.test.js:15` 斷言提交的表等於重產的表，所以表只能用腳本改，不能手改。
- `lib/profile.js` `read()`（`lib/profile.js:660`）只走 `Object.keys(KEYS)`，所以機器層檔裡留下的舊 `ui.landing` 值在刪鍵後被忽略，不需要遷移。
- `tests/profile.test.js:628-629` 已斷言 `KEYS['design.mockup'].desc` 不含「不問就畫」、含「關卡 A」；Task 1 的說明要跟那句 desc 同義：「auto 一樣先問關卡 A，答完不再多問、畫完開頁面」（`lib/profile.js:44`）。
- 實作者只跑自己的測試指令，不跑整套：`node --test tests/profile-ui.test.js tests/profile-table.test.js`、`npm --prefix station-ui test -- src/lib/layout.test.ts`、`npm --prefix station-ui test -- src/lib/profile-setup.test.ts`、`npm --prefix station-ui run check`。
- 每個 task 最後在 `F:/ymlab/fankeel` 下跑 `node F:/ymlab/fankeel-dist/scripts/todo.js done <id>` 關掉它那條 TODO。
- 沒有 `CLAUDE.md`；commit 訊息照 repo 慣例 `<type>: <中文說明>`（見 `git log`，例 `docs: …`、`chore: …`），結尾加 `Co-Authored-By` 那行。

## Risks

- station-ui-14 的完成條件有一半在 `assets/station-v2/app.js`，Task 1 不能動它，卻要在 F 重建 bundle 之前就關掉 station-ui-14 — Task 1 — 關的時候 `app.js` 裡還有「不問就畫」，這半由 group F 補上：F 的 Task 1 重建後檢查 `grep -c 不問就畫 assets/station-v2/app.js` 等於 0（index build order 寫著 `F after C, D, E and I`）。Task 1 只驗原始碼那半（`rg -n "不問就畫" station-ui/src` 沒有輸出），commit 訊息註明 bundle 由 F 重建。
- `tests/profile.test.js:532` 的精靈過濾清單仍寫著 `'ui.landing'` — Task 2 — 那是 `.includes(k)` 的排除清單，鍵不在 `KEYS` 時只是多一個不會命中的字串，測試照樣過；這個檔不歸 E，不改。
- `Landing`、`PAGE_KEYS`、`saveUi` 可能還有別的呼叫者 — Task 2 — 在 3dfa3bc99 只有 `layout.ts` 與 `layout.test.ts` 用到 `Landing`／`saveUi`（`Files.tsx:11` 只 import `machineUi`、`PanelMenu`、`useLayoutSync`、`usePanel`），`PAGE_KEYS` 另有 `route.ts`、`Shell.test.tsx` 自己用，不受影響。Task 2 第 3 步刪 `saveUi` 之前先跑 grep；C、D 同時在改 station-ui，若有人新加了 `saveUi` 的 importer，就不刪它，改成只留 `'ui.files.mode'` 鍵（步驟裡寫了這條退路）。
- 刪 `saveUi` 後 `layout.ts` 的 `type Got` import 沒人用 — Task 2 — `station-ui/tsconfig.json` 沒開 noUnusedLocals，留著不會壞 build，但它就是死 import；第 3 步把 import 改成只剩 `postForm`（`flush()` 還用它），第 4 步跑 `npm --prefix station-ui run check`（`tsc --noEmit`）確認型別沒斷。

## Task 1: mockup auto 的說明改成照樣問關卡 A（station-ui-14）

**Files:**
- Modify: `station-ui/src/lib/profile-setup.ts` — 第 58 行 `screen` 題 `auto` 選項的說明字串
- Test: `station-ui/src/lib/profile-setup.test.ts`

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, sonnet — 一個字串加一條測試。

1. Write the failing test. In `station-ui/src/lib/profile-setup.test.ts`, inside `describe('profile-setup', ...)`, right after the `'push is asked only for direct or merge; screen only once a front end was found'` test, add:

   ```ts
     it('the screen question says auto still asks gate A, as lib/profile.js design.mockup does', () => {
       const auto = Q('screen').opts.find((a) => a.o === 'auto')!;
       expect(auto.e).toMatch(/關卡 A/);
       expect(auto.e).not.toMatch(/不問就畫/);
       expect(auto.w).toEqual({ 'design.mockup': 'auto' });
     });
   ```

2. Run it and watch it fail:

   ```
   npm --prefix station-ui test -- src/lib/profile-setup.test.ts
   ```

   Expected: the new test fails on `toMatch(/關卡 A/)`, the received string is `不問就畫，畫完打開頁面`.

3. Write the implementation. In `station-ui/src/lib/profile-setup.ts`, replace line 58:

   ```text
       O('auto', '有，直接畫', '不問就畫，畫完打開頁面', '直接畫', { 'design.mockup': 'auto' }, { cost: true })] },
   ```

   with, in `station-ui/src/lib/profile-setup.ts` (same meaning as the design.mockup desc quoted in Global Constraints):

   ```ts
       O('auto', '有，直接畫', '照樣先問關卡 A，答完不再多問，畫完打開頁面', '直接畫', { 'design.mockup': 'auto' }, { cost: true })] },
   ```

4. Run it and watch it pass:

   ```
   npm --prefix station-ui test -- src/lib/profile-setup.test.ts
   ```

   Then confirm the source half of the acceptance:

   ```
   rg -n "不問就畫" station-ui/src
   ```

   Expected: no output. (`assets/station-v2/app.js` still has it until group F rebuilds; F's Task 1 checks `grep -c 不問就畫 assets/station-v2/app.js` = 0. Do not rebuild here.)

5. Commit, then close the TODO:

   ```
   git add station-ui/src/lib/profile-setup.ts station-ui/src/lib/profile-setup.test.ts
   git commit -m "fix: 設定頁 mockup auto 的說明改成照樣問關卡 A（bundle 由 F 重建）"
   node F:/ymlab/fankeel-dist/scripts/todo.js done station-ui-14
   ```

## Task 2: 刪掉 `ui.landing` 鍵、它的讀取、沒人用的 `saveUi` 與文件（station-ui-15）

**Files:**
- Modify: `lib/profile.js` — 刪掉第 927 行 `KEYS['ui.landing']`
- Modify: `station-ui/src/lib/layout.ts` — 拿掉 `Landing` 型別、`machineUi` 的 `landing` 欄、整個 `saveUi`，以及因此用不到的 `PAGE_KEYS`／`PageKey`／`Got` import
- Modify: `docs/01-guide/profile.md` — 重產 PROFILE_TABLE（少 `ui.landing` 那列），刪第 88 行那段說明
- Read: `scripts/profile-table.js` — 重產表的腳本，不改
- Read: `station-ui/src/lib/route.ts` — `PAGE_KEYS`／`PageKey` 在這裡定義，刪 import 後不改它
- Read: `station-ui/src/components/Files.tsx` — `machineUi(data).filesMode` 的唯一外部呼叫者（`:109`），回傳少了 `landing` 不影響它
- Test: `tests/profile-ui.test.js`
- Test: `station-ui/src/lib/layout.test.ts`

**Interfaces:**
- Consumes: none
- Produces: `KEYS` in `lib/profile.js` without `'ui.landing'` — `profile.parseValue('ui.landing', v)` returns `{ error: 'unknown key: ui.landing. Keys: …' }`; group B 的白名單只列 `KEYS` 還有的鍵。`machineUi(data: StationData | null): { panels: Panels; filesMode: FilesMode }`。`saveUi` 不再存在（station-ui-19 死碼清單裡的 `layout.ts:76` 那項由這裡收掉）。

**Dispatch:** implementer, sonnet — 刪一個鍵、它的讀取和一個沒人呼叫的函式，計畫附全部程式碼。

1. Write the failing tests. In `tests/profile-ui.test.js`, replace everything from line 18 (`test('ui.files.mode and ui.landing are enums ...`) to the end of the file with:

   ```js
   test('ui.files.mode is an enum whose builtin is changes; ui.landing is no longer a key', () => {
       assert.deepEqual(profile.parseValue('ui.files.mode', 'tree'), { value: 'tree' });
       assert.ok(profile.parseValue('ui.files.mode', 'list').error);
       assert.match(profile.parseValue('ui.landing', 'now').error, /^unknown key: ui\.landing\b/);
       assert.equal(profile.KEYS['ui.landing'], undefined);
       const got = profile.read(tmp('fankeel-profile-ui-'), null);
       assert.equal(got.values['ui.files.mode'], 'changes');
       assert.equal('ui.landing' in got.values, false);
       assert.equal(got.values['ui.panels'], undefined);
   });

   test('a ui.landing left in a machine profile file is ignored on read and cannot be written again', () => {
       const config = tmp('fankeel-profile-ui-stale-');
       const mFile = profile.machineFile(config);
       fs.mkdirSync(path.dirname(mFile), { recursive: true });
       fs.writeFileSync(mFile, JSON.stringify({ 'ui.landing': 'work', 'ui.files.mode': 'flat' }));
       const got = profile.read(tmp('fankeel-profile-ui-stale-p-'), config);
       assert.equal('ui.landing' in got.values, false);
       assert.equal(got.values['ui.files.mode'], 'flat');
       assert.equal(profile.write(mFile, 'ui.landing', 'work').ok, false);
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
       fs.writeFileSync(pFile, JSON.stringify({ 'ui.files.mode': 'tree', guard: 'deny' }));
       assert.equal(profile.write(profile.machineFile(config), 'ui.panels', 'changes:left').ok, true);
       const got = profile.read(project, config);
       assert.deepEqual(got.values['ui.panels'], { changes: 'left' });
       assert.equal(got.sources['ui.panels'], 'machine');
       assert.equal(got.values['ui.files.mode'], 'changes');
       assert.equal(got.sources['ui.files.mode'], 'builtin');
       assert.equal(got.values.guard, 'deny');
   });

   test('display prints ui.panels in the form it is written; the keys stay off the wizard', () => {
       assert.equal(profile.display({ changes: 'bottom', sessions: 'right' }), 'changes:bottom,sessions:right');
       for (const k of ['ui.panels', 'ui.files.mode']) {
           assert.ok(profile.KEYS[k], k);
           assert.equal(Object.keys(profile.WIZARD_KEYS).includes(k), false, k);
           assert.match(profile.KEYS[k].desc, /^[^\n]+只讀機器層[^\n]*$/, k);
       }
   });

   test('the generated settings table lists the two ui.* keys and profile.md no longer mentions ui.landing', () => {
       const page = fs.readFileSync(path.join(__dirname, '..', 'docs', '01-guide', 'profile.md'), 'utf8');
       for (const k of ['ui.panels', 'ui.files.mode']) assert.ok(page.includes('| `' + k + '` |'), k);
       assert.equal(page.includes('ui.landing'), false);
   });
   ```

   In `station-ui/src/lib/layout.test.ts`, replace line 7:

   ```text
   import { PanelMenu, machineUi, resetLayoutForTest, saveUi, useLayoutSync, usePanel } from './layout';
   ```

   with, in `station-ui/src/lib/layout.test.ts`:

   ```ts
   import { PanelMenu, machineUi, resetLayoutForTest, useLayoutSync, usePanel } from './layout';
   ```

   and in `station-ui/src/lib/layout.test.ts` replace the whole `describe('machineUi and saveUi', ...)` block (lines 94-103) with:

   ```ts
   describe('machineUi', () => {
     it('reads the machine ui.* values, falling back to the builtins', () => {
       expect(machineUi(data({ changes: 'left', x: 'top' }))).toEqual({ panels: { changes: 'left' }, filesMode: 'tree' });
       expect(machineUi(null)).toEqual({ panels: {}, filesMode: 'changes' });
     });
     it('does not read a ui.landing left in the machine profile', () => {
       const stale: StationData = { sessions: [], nonce: 'n1', profiles: { machine: { values: { 'ui.landing': 'work' } } } };
       expect(machineUi(stale)).toEqual({ panels: {}, filesMode: 'changes' });
     });
   });
   ```

2. Run them and watch them fail:

   ```
   node --test tests/profile-ui.test.js
   npm --prefix station-ui test -- src/lib/layout.test.ts
   ```

   Expected: `profile-ui` fails on `unknown key: ui.landing` (the key still parses) and on the page still including `ui.landing`; `layout.test.ts` fails because `machineUi` still returns `landing: 'now'`.

3. Write the implementation.

   In `lib/profile.js`, delete line 927 — the whole line:

   ```text
   KEYS['ui.landing'] = { values: ['now', 'work', 'files', 'review', 'prefs'], builtin: 'now', desc: '打開監控站、網址沒指定頁時先到哪一頁；只讀機器層' };
   ```

   leaving `KEYS['ui.files.mode']` (line 926) as the last `KEYS` line before the blank line and `module.exports`.

   Before touching `saveUi`, confirm nothing outside `layout.ts`／`layout.test.ts` imports it:

   ```
   rg -n "saveUi" station-ui/src hooks scripts lib --glob "!station-ui/src/lib/layout.ts" --glob "!station-ui/src/lib/layout.test.ts"
   ```

   Expected: no output (at 3dfa3bc99 there is none). If it prints a line, someone added a caller since the plan: do not delete `saveUi`; instead apply the replacement below but keep, right after `machineUi`, the two lines `/** 寫一個機器層 ui.* 鍵（G 的檔案頁列法）；不丟例外，回 postForm 的 Got。 */` and `export const saveUi = (key: 'ui.files.mode', value: string, nonce: string): Promise<Got<string>> =>` followed by the unchanged `  post('/profile', { nonce, scope: 'machine', key, value });`, keep `type Got` in the fetch import, and say so in the build report.

   In `station-ui/src/lib/layout.ts`, replace lines 9-10:

   ```text
   import { postForm, type Got } from '@/lib/fetch';
   import { PAGE_KEYS, type PageKey, type StationData } from '@/lib/route';
   ```

   with, in `station-ui/src/lib/layout.ts`:

   ```ts
   import { postForm } from '@/lib/fetch';
   import type { StationData } from '@/lib/route';
   ```

   In `station-ui/src/lib/layout.ts`, delete line 16 (`export type Landing = PageKey;`), and replace lines 70-77 (from `/** 機器層的 ui.*（F0）；不認得的值退回內建。 */` through `  post('/profile', { nonce, scope: 'machine', key, value });`, the last line of `saveUi`) with:

   ```ts
   /** 機器層的 ui.*（F0）；不認得的值退回內建。 */
   export function machineUi(data: StationData | null): { panels: Panels; filesMode: FilesMode } {
     const v = valuesOf(data), m = v['ui.files.mode'] as FilesMode;
     return { panels: clean(v['ui.panels']), filesMode: MODES.includes(m) ? m : 'changes' };
   }
   ```

   leaving the blank line and `async function flush()` after it unchanged.

   Regenerate the profile table and remove the paragraph under it:

   ```
   node scripts/profile-table.js
   ```

   Expected: `docs/01-guide/profile.md written.`, and the `| \`ui.landing\` |` row is gone from between the markers. Then in `docs/01-guide/profile.md` delete this paragraph (line 88 at 3dfa3bc99) together with the one blank line after it, so `<!-- PROFILE_TABLE:END -->`, a blank line, then the `preanswer.rules` paragraph follow each other:

   ```text
   `ui.landing` 目前只存不用：`task.js profile set` 與監控站都收得下這個值，但沒有一頁讀它，打開監控站、網址沒指定頁時一律先到「現在」。上表那一列寫的是它預定的用途。
   ```

4. Run them and watch them pass, plus the table check that guards the generated rows and a type check for the dropped imports:

   ```
   node --test tests/profile-ui.test.js tests/profile-table.test.js
   npm --prefix station-ui test -- src/lib/layout.test.ts
   npm --prefix station-ui run check
   rg -n "ui\.landing|saveUi" lib station-ui/src docs/01-guide scripts hooks
   ```

   Expected: both test runs pass; `check` exits 0 with no type errors; `rg` prints nothing (the leftover exclusion list at `tests/profile.test.js:532` is under `tests/`, outside these directories, and stays; if the fallback in step 3 kept `saveUi`, `rg` lists only its `layout.ts` line and the caller grep found).

5. Commit, then close the TODO:

   ```
   git add lib/profile.js station-ui/src/lib/layout.ts station-ui/src/lib/layout.test.ts tests/profile-ui.test.js docs/01-guide/profile.md
   git commit -m "fix: 刪掉沒人讀的 ui.landing 設定鍵、沒人呼叫的 saveUi 與文件"
   node F:/ymlab/fankeel-dist/scripts/todo.js done station-ui-15
   ```

## Coverage

| promise | task |
|---|---|
| station-ui-14 mockup auto｜說明會變錯 — station-ui/src/lib/profile-setup.ts:58 還寫「不問就畫」，它等的設計關卡分支已在 503e40543 合進來 — do now | Task 1（`assets/station-v2/app.js` 那半由 group F 重建並以 `grep -c 不問就畫` = 0 驗） |
| station-ui-15 `ui.landing`｜存了但沒人讀 — lib/profile.js:927 還留著這個鍵，外殼卻不讀它 — needs the user | Task 2（使用者答覆：刪掉這個鍵） |
| station-ui-19 的 `layout.ts:76` `saveUi` 死碼（D notes 第 2 項） | Task 2（只收這一項；station-ui-19 本身由別組關） |
