---
status: design-intent
last_verified: 2026-11-18
---

# 花費頁帳號名 Implementation Plan

**Goal:** 花費頁上沒取名的帳號改叫「週四 12:00 重置的帳號」，不再是「12:00 帳號」；使用者取的名字與「未知帳號」不變。
**Architecture:** `station-ui/src/lib/spend.ts` 的 `accountsOf` 用一個小 helper `unnamedOf(a)` 產生 `name` 的預設值與 `fallback`，跟 `reset` 欄位用同一個 `WD[a.wd] ?? a.wd`。station-ui 的單元測試是 vitest（`station-ui/src/lib/spend.test.ts`，repo suite 由 `tests/station-v2-ui.test.js` 跑），另加一支 node 測試確認 commit 進 repo 的 bundle `assets/station-v2/app.js` 已重 build。
**Tech Stack:** station-ui：TypeScript 7.0.2、vitest 5.1.0、vite 8.3.8（`station-ui/package.json`）；repo 測試：node:test，Node v24.21.0。
**Spec:** [../../../.fankeel/build/task-20261117T232931/design.md](../../../.fankeel/build/task-20261117T232931/design.md)
**Planned at:** 06785d682

## Global Constraints

- `station-ui/package.json:5`：「`npm run build` writes ../assets/station-v2/{index.html,app.js,app.css}; nothing in this directory ships.」——station 送出去的是 build 出來的 bundle，改了 `spend.ts` 不重 build，頁面上看不到改變。
- `station-ui/vite.config.ts:4`：三個檔「都進 ../assets/station-v2/，commit 進 repo」——build 完的 bundle 要跟原始碼一起 commit。
- `tests/station-v2-bundle.test.js:31`：`assets/station-v2` 只能有 `app.css`、`app.js`、`index.html` 三個檔；`:41-47` app.js 必須是 classic script（不能有 `import.meta`、`import(`、`process.env`）。用 `npm --prefix station-ui run build`，不要自己手改 bundle。
- `tests/station-v2-ui.test.js:13`：repo suite 在 `station-ui/node_modules` 有裝時跑整個 vitest（@slow），所以 `spend.test.ts` 的舊斷言（`:62`、`:65` 的 `'03:00 帳號'`）必須一起改，否則 suite 紅。
- station-ui 原始碼縮排 2 格、單引號；`tests/*.js` 是 `'use strict'`、4 格縮排、`node:test` + `node:assert/strict`。
- 不加任何依賴；`station-ui/package.json` 的版本都是精確版本。
- 鄰居 session 正在改 `hooks/gate.js`、`scripts/sessions.js`、`tests/sessions-intercepts.test.js`、`lib/handoff.js`（index 第 13 行）；本組不碰。
- 升版（minor）在 land 時於 main 做（index 第 36 行），不是本組任務。

## Risks

- 工作樹裡有別人未 commit 的 `station-ui/src/render-main.tsx`、`station-ui/vite.render.config.ts`（git status 為 untracked）——`npm run build` 用的是 `vite.config.ts`，不應打包它們，但若有別人改了已追蹤的 `station-ui/src/**`，那些改動會被一起 build 進 bundle — Task 1 — Step 5 build 前先跑 `git status --short station-ui`，除了上面兩個 untracked 檔和本任務的兩個檔以外有任何變動就停下回報。
- bundle 可能本來就比原始碼舊，重 build 會帶出與本任務無關的差異 — Task 1 — Step 6 看 `git diff --stat assets/station-v2`：預期只有 `app.js` 幾行；`app.css` 或 `index.html` 有變、或 `app.js` 差異超過 20 行，就停下回報，不 commit。
- `重置的帳號` 這幾個字在 bundle 裡已經出現在別處（另一段說明文字），node 測試若只找這幾個字會假通過 — Task 1 — 測試改找 `.hm} 重置的帳號\``（模板字串的結尾），並確認舊的 `.hm+\` 帳號\`` 不在了。

## Task 1: 沒取名的帳號叫「週X HH:MM 重置的帳號」

**Files:**
- Modify: `station-ui/src/lib/spend.ts` — 新增 `unnamedOf`，`accountsOf` 的 `name` 預設值與 `fallback` 改用它
- Modify: `station-ui/src/lib/spend.test.ts` — `:62`、`:65` 的舊名字改新名字，加一個沒取名帳號的測試（不在本組 owns，見 notes）
- Modify: `assets/station-v2/app.js` — `npm --prefix station-ui run build` 重新產生（不在本組 owns，見 notes）
- Test: `tests/station-spend-account-name.test.js`
- Read: `station-ui/src/components/Spend.tsx` — `:77`、`:317`、`:321` 用 `a.fallback`（「清空改回 …」與改名比對），新字串直接帶過去，不改
- Read: `station-ui/vite.config.ts` — build 輸出到 `../assets/station-v2/`

**Interfaces:**
- Consumes: none
- Produces: `accountsOf(data, names?) → Account[]`，形狀不變；沒取名帳號的 `name` 與每個帳號的 `fallback` 變成 `` `週${WD[a.wd] ?? a.wd} ${a.hm} 重置的帳號` ``，`未知帳號` 那一筆不變。

**Flows:** F3

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing vitest. In `station-ui/src/lib/spend.test.ts`, replace line 62:

   ```ts
       expect(accountsOf(DATA).map((a) => [a.key, a.name, a.reset])).toEqual([['4 12:00', '實驗室', '週四 12:00 重置'], ['5 03:00', '週五 03:00 重置的帳號', '週五 03:00 重置'], ['unknown', '未知帳號', '']]);
   ```

   In `station-ui/src/lib/spend.test.ts`, replace line 65:

   ```ts
       expect(quotaRows(DATA, accountsOf(DATA)).map((x) => [x.name, x.state, x.pct7, x.last5])).toEqual([['實驗室', 'out', 100, NOW - 36e5], ['週五 03:00 重置的帳號', 'none', null, null]]);
   ```

   In `station-ui/src/lib/spend.test.ts`, after the `it('a rename writes the reset key …')` block (it ends at line 66), add:

   ```ts
     it('an account nobody named is called by its reset weekday and time; a given name and 未知帳號 stay', () => {
       const one = { sessions: [], quota: { accounts: [{ key: '4 12:00', wd: 4, hm: '12:00' }, { key: '9 08:00', wd: 9, hm: '08:00' }] } } as unknown as StationData;
       expect(accountsOf(one).map((a) => [a.name, a.fallback])).toEqual([['週四 12:00 重置的帳號', '週四 12:00 重置的帳號'], ['週9 08:00 重置的帳號', '週9 08:00 重置的帳號'], ['未知帳號', '未知帳號']]);
       expect(accountsOf(one, { '4 12:00': '實驗室' }).map((a) => [a.name, a.fallback])[0]).toEqual(['實驗室', '週四 12:00 重置的帳號']);
     });
   ```

2. Write the failing node test. Create `tests/station-spend-account-name.test.js`:

   ```js
   'use strict';
   // design §3 / F3: an account nobody named reads `週<wd> <hm> 重置的帳號`. accountsOf itself is checked by
   // station-ui/src/lib/spend.test.ts (vitest); this checks the source dropped the old name and that the
   // committed bundle assets/station-v2/app.js — what the station actually serves — was rebuilt after it.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');

   const ROOT = path.join(__dirname, '..');
   const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

   test('spend.ts names an unnamed account by the weekday and time it resets', () => {
       const src = read('station-ui/src/lib/spend.ts');
       assert.ok(src.includes('`週${WD[a.wd] ?? a.wd} ${a.hm} 重置的帳號`'), 'the unnamed-account template is in spend.ts');
       assert.ok(!src.includes("a.hm + ' 帳號'"), 'the old `HH:MM 帳號` name is gone');
       assert.ok(src.includes("name: '未知帳號', fallback: '未知帳號'"), '未知帳號 is unchanged');
   });

   test('the committed station bundle carries the new name, not the old one', () => {
       const js = read('assets/station-v2/app.js');
       assert.match(js, /\.hm\} 重置的帳號`/, 'rebuild with: npm --prefix station-ui run build');
       assert.doesNotMatch(js, /\.hm\+` 帳號`/, 'app.js still names an account `HH:MM 帳號`; rebuild it');
   });
   ```

3. Run both and watch them fail:

   ```
   npm --prefix station-ui test -- src/lib/spend.test.ts
   node --test tests/station-spend-account-name.test.js
   ```

   Expected: vitest fails on the three changed/added expectations (it still sees `03:00 帳號`); the node test fails both cases.

4. Write the implementation. In `station-ui/src/lib/spend.ts`, after line 72 (`const ownUid8s = …`), add:

   ```ts
   /** 沒取名的帳號叫它幾時重置：`週四 12:00 重置的帳號`，與 `reset` 欄位同一個 WD。 */
   const unnamedOf = (a: QAcc) => `週${WD[a.wd] ?? a.wd} ${a.hm} 重置的帳號`;
   ```

   In `station-ui/src/lib/spend.ts`, replace the `return` line of `accountsOf` (line 75) with:

   ```ts
     return [...all.map((a) => ({ key: a.key, name: names[a.key] || unnamedOf(a), fallback: unnamedOf(a), reset: `週${WD[a.wd] ?? a.wd} ${a.hm} 重置`, uuids: ownUid8s(a, all), unknown: false })),
   ```

   Line 76 (`{ key: UNKNOWN, name: '未知帳號', … }`) stays as it is.

5. Rebuild the bundle. First confirm nobody else's tracked edits under `station-ui/` would be baked in:

   ```
   git status --short station-ui
   ```

   Allowed lines only: `?? station-ui/src/render-main.tsx`, `?? station-ui/vite.render.config.ts`, ` M station-ui/src/lib/spend.ts`, ` M station-ui/src/lib/spend.test.ts`. Anything else: stop and report. Then:

   ```
   npm --prefix station-ui run check
   npm --prefix station-ui run build
   ```

   (`check` is `tsc --noEmit`; if it fails only inside the untracked `render-main.tsx`/`vite.render.config.ts`, that is the neighbour's file — note it in the report and continue with `build`.)

6. Check the bundle diff is only this change:

   ```
   git diff --stat assets/station-v2
   ```

   Expected: `assets/station-v2/app.js` only, a few lines. `app.css` or `index.html` changed, or more than 20 lines in `app.js`: stop and report, do not commit.

7. Run and watch them pass:

   ```
   npm --prefix station-ui test -- src/lib/spend.test.ts
   node --test tests/station-spend-account-name.test.js tests/station-v2-bundle.test.js
   ```

8. Commit:

   ```
   git add station-ui/src/lib/spend.ts station-ui/src/lib/spend.test.ts assets/station-v2/app.js tests/station-spend-account-name.test.js
   git commit -m "fix(station-ui): unnamed spend account reads 週X HH:MM 重置的帳號"
   ```

## Coverage

| promise | task |
|---|---|
| `station-ui/src/lib/spend.ts:75` names an unnamed account `週<wd> <hm> 重置的帳號`, from the same `WD[a.wd]` the `reset` field already uses. | Task 1 |
| F3 — an unnamed account reads `週四 12:00 重置的帳號`, not `12:00 帳號` | Task 1 |
| account name: 週四 12:00 重置的帳號 / a user-given name (kept as is) / unknown account: 未知帳號 | Task 1 |
| proves it done (3): `accountsOf` 對 `{hm:'12:00', wd:4}` 改後回 `週四 12:00 重置的帳號` | Task 1 |
