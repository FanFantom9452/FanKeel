---
status: design-intent
last_verified: 2026-11-18
---

# Station rework H1 — 5h 用完預估 Implementation Plan

**Goal:** `lib/quota.js` 算出每個帳號 5h 額度照最近 1 小時速度約幾點用完（`forecast5h`），首頁 KPI「5h 剩 %（約幾點用完）」與額度卡的預估線有數字可畫。
**Architecture:** 照既有 7d `forecast`（`lib/quota.js:248`）的寫法新增 `forecast5h(rows, steps)`：讀 `five` 欄位、上升速度只取最近 1 小時、重置之前到不了 100 就回 `out: null`。`quotaOf` 不變；H2 直接呼叫 `quota.forecast5h(rows, quota.stepsOf(rows, 'five', nowMs))` 取 `out5`（`## 共用介面`）。
**Tech Stack:** Node `>=22.13`（`package.json` `engines`），CommonJS、`node:test` + `node:assert/strict`，不加任何依賴。
**Spec:** [../../../.fankeel/build/task-20261118T051205/design.md](../../../.fankeel/build/task-20261118T051205/design.md)
**Planned at:** d33c7abd4

索引：[2026-11-18-station-rework-index.md](2026-11-18-station-rework-index.md)。本組產出 `## 共用介面` 的 `lib/quota.js` `forecast5h`，使用組 H2。

## Global Constraints

- 本 repo 沒有 `CLAUDE.md`；慣例在 `CONTRIBUTING.md`（`CONTRIBUTING.md:8`）。
- `lib/*.js` 是純函式、直接測；`lib/` 不得 require `scripts/` 或 `hooks/`（`CONTRIBUTING.md:20`）。
- 每個 export 的名字都要有 importer；新檔要先 `git add` 才看得到（`tests/source.test.js`，`CONTRIBUTING.md:24`）。新測試檔 `tests/quota-forecast5h.test.js` 寫完即 `git add`。
- 不加新依賴、不在 `hooks/` 加新檔（`CONTRIBUTING.md:41`）。
- Node `>=22.13`（`package.json:8`）；測試是 `node --test`，跑單檔：`node --test tests/quota-forecast5h.test.js`。implementer 只跑自己的測試檔，不跑全套。
- 檔頭 `'use strict';`、四格縮排、單引號，與 `lib/quota.js` 現有程式一致。
- 時間一律 epoch 毫秒（`limitsRows` 的 `at`、`fiveResets` 已是 ms，`lib/quota.js:89-92`）。
- 現有 7d `forecast` 的行為與回傳形狀不變（`tests/quota-series.test.js:76-87` 斷言它）；`quotaOf` 的回傳形狀也不變。
- 每次 fankeel 變更都要 bump 版本：功能變更 bump minor，在 source repo 跑 `node scripts/version.js`（land 時由主 session 做，不在本任務內）。

## Risks

- `stepsOf(rows, 'five', now)` 跨多個 5h 視窗畫一條線：重置處掉到 0 再爬升，若把掉落算成負速度，預估會被拉低 — Task 1 — 照 7d `forecast` 只加正的差（`Math.max(0, …)`），測試「最近 1 小時內有重置」一例鎖住。
- 共用介面寫 `→ { last: number, out: number | null }`，沒寫「沒有 5h 讀數」時回什麼；7d `forecast` 這時回 `null`，照抄會讓 H2 的 `forecast5h(...).out` 丟例外 — Task 1 — 沒有讀數回 `{ last: 0, out: null }`，形狀不變；寫在 notes 檔給 H2。
- `forecast5h` 只在 H2 才有 importer；H1 先 land 時 `tests/source.test.js` 的「每個 export 有 importer」檢查靠新測試檔 `tests/quota-forecast5h.test.js` 滿足 — Task 1 — 測試檔 `require('../lib/quota.js')` 並呼叫 `quota.forecast5h`，寫完即 `git add`。

## Task 1: `forecast5h` — 5h 照最近 1 小時速度推到 100 的時刻

**Files:**
- Modify: `lib/quota.js` — 新增 `HOUR_MS`、`forecast5h`；`module.exports` 加 `forecast5h`
- Read: `tests/quota-series.test.js` — 既有 `forecast` 測試的寫法（不改它）
- Test: `tests/quota-forecast5h.test.js`

**Interfaces:**
- Consumes: `stepsOf(rows, field, now)`（`lib/quota.js:211`，`field` 為 `'five'`）、`limitsRows`／`accountsOf` 的列形狀 `{ at, five, fiveResets, … }`（ms epoch，缺值為 `null`）
- Produces: `forecast5h(rows, steps) → { last: number, out: number | null }` — `last` 是最後一筆 `five` 讀數（沒有讀數時 `0`）；`out` 是照最近 1 小時上升速度（每點正的上升相加，重置的掉落不扣）推到 100 的 ms epoch，四捨五入到整數；速度不大於 0、或 `out` 不早於最後一筆的 `fiveResets` 時為 `null`。H2 以 `quota.forecast5h(rows, quota.stepsOf(rows, 'five', nowMs))` 呼叫。

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. Write the failing test. Create `tests/quota-forecast5h.test.js`:

   In `tests/quota-forecast5h.test.js`, the whole file:

   ```js
   'use strict';
   // H1 of docs/90-agent/plans/2026-11-18-station-rework-index.md: the 5h reading carried
   // to 100 at the last hour's climb (design §0, 5h 剩 % 約幾點用完).
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const quota = require('../lib/quota.js');

   // Local wall-clock times, 2026-10-30.
   const T = (h, m) => new Date(2026, 9, 30, h, m || 0).getTime();
   const f5 = (rows, now) => quota.forecast5h(rows, quota.stepsOf(rows, 'five', now));

   test('the last hour\'s climb per hour carries the last reading to 100 before the reset', () => {
       const rows = [
           { at: T(10), five: 40, fiveResets: T(16) },
           { at: T(10, 30), five: 46, fiveResets: T(16) },
           { at: T(11), five: 52, fiveResets: T(16) },
       ];
       // 6 + 6 points in the hour; 48 left is 4 hours
       assert.deepEqual(f5(rows, T(11)), { last: 52, out: T(15) });
   });

   test('no climb is null; 100 at or after the reset is null', () => {
       const flat = [{ at: T(10), five: 52, fiveResets: T(16) }, { at: T(11), five: 52, fiveResets: T(16) }];
       assert.deepEqual(f5(flat, T(11)), { last: 52, out: null });
       const soon = [
           { at: T(10), five: 40, fiveResets: T(14) },
           { at: T(10, 30), five: 46, fiveResets: T(14) },
           { at: T(11), five: 52, fiveResets: T(14) },
       ];
       assert.deepEqual(f5(soon, T(11)), { last: 52, out: null });
   });

   test('a reset inside the hour: its fall is not subtracted, the climb after it counts', () => {
       const rows = [
           { at: T(10), five: 90, fiveResets: T(10, 20) },
           { at: T(10, 30), five: 5, fiveResets: T(15, 20) },
           { at: T(11), five: 20, fiveResets: T(15, 20) },
       ];
       // 0 → 5 → 20 is 20 points in the hour; 80 left is 4 hours, before 15:20
       assert.deepEqual(f5(rows, T(11)), { last: 20, out: T(15) });
   });

   test('a climb older than the last hour does not count', () => {
       const rows = [
           { at: T(8), five: 10, fiveResets: T(18) },
           { at: T(9, 30), five: 30, fiveResets: T(18) },
           { at: T(11), five: 40, fiveResets: T(18) },
       ];
       // only the 9:30 → 11:00 step starts inside (10:00, 11:00]: 10 an hour, 60 left
       assert.deepEqual(f5(rows, T(11)), { last: 40, out: T(17) });
   });

   test('no reset known caps nothing; no 5h reading is last 0, out null', () => {
       const rows = [{ at: T(10, 30), five: 50, fiveResets: null }, { at: T(11), five: 60, fiveResets: null }];
       assert.deepEqual(f5(rows, T(11)), { last: 60, out: T(15) });
       assert.deepEqual(quota.forecast5h([], []), { last: 0, out: null });
       assert.deepEqual(quota.forecast5h([{ at: T(11), five: null, fiveResets: null }], []), { last: 0, out: null });
   });
   ```

2. Run it and watch it fail:

   ```
   node --test tests/quota-forecast5h.test.js
   ```

   Expected: every test fails with `quota.forecast5h is not a function`.

3. Write the implementation. In `lib/quota.js`, beside `const DAY_MS = 24 * 3600e3;` (line 78), add the constant:

   In `lib/quota.js`, after `const DAY_MS = 24 * 3600e3;`:

   ```js
   const HOUR_MS = 3600e3;
   ```

4. In `lib/quota.js`, directly after the closing `}` of `forecast` (line 260) and before the `// Everything the 花費 page's quota tabs draw` comment, add:

   In `lib/quota.js`, after `function forecast(rows, steps) { … }`:

   ```js
   // The 5h line's last reading and when it reaches 100 at the last hour's pace: the
   // climb of `steps` (stepsOf(rows, 'five', now)) over the hour before the last reading
   // — every rise, a reset's fall not subtracted — per hour. `out` is null when the pace
   // is not above zero or 100 comes only at or after that reading's reset (station
   // rework design §0, 5h 剩 % 約幾點用完). With no 5h reading, `last` is 0 and `out` null.
   function forecast5h(rows, steps) {
       const list = (rows || []).filter((r) => r.five !== null && r.five !== undefined);
       if (!list.length) return { last: 0, out: null };
       const last = list[list.length - 1];
       let rise = 0;
       for (let i = 1; i < (steps || []).length; i++) {
           if (steps[i].from > last.at - HOUR_MS && steps[i].from <= last.at) rise += Math.max(0, steps[i].v - steps[i - 1].v);
       }
       const out = rise > 0 ? Math.round(last.at + (100 - last.five) / rise * HOUR_MS) : null;
       const resets = last.fiveResets === undefined ? null : last.fiveResets;
       return { last: last.five, out: out !== null && (resets === null || out < resets) ? out : null };
   }
   ```

5. In `lib/quota.js`, the export list becomes:

   In `lib/quota.js`, `module.exports`:

   ```js
   module.exports = {
       MIN_POINTS, readings, limitsText, span,
       limitsRows, resetKey, accountsOf, stepsOf, forecast, forecast5h, quotaOf,
   };
   ```

6. Run it and watch it pass, then keep the neighbouring quota tests green:

   ```
   node --test tests/quota-forecast5h.test.js
   node --test tests/quota-series.test.js tests/quota.test.js tests/quota-share.test.js tests/account-record.test.js tests/station-quota-data.test.js
   ```

   Expected: all pass.

7. Commit:

   ```
   git add lib/quota.js tests/quota-forecast5h.test.js
   git commit -m "feat: forecast5h — 5h quota out-time at the last hour's pace"
   ```

## Coverage

| promise | task |
|---|---|
| 2. 額度今天夠不夠？各帳號 5h／7d 剩多少、照現在速度幾點用完。（用完全部停） | Task 1（5h 的「幾點用完」；7d 已有 `forecast`，畫面在 L） |
| 首頁 KPI 四磚：等你（最久等多久）· 5h 剩 %（約幾點用完） | Task 1 供 `forecast5h`；KPI 磚與預估線由 H2（`out5`）與 L 畫 |
| assumed：5h「約幾點用完」的預估（目前沒有人在算） | Task 1 |
| 1. 有沒有事卡在我身上？哪些關卡等我、等多久 | 他組（L now） |
| 3. 任務進度怎樣？每個任務走到第幾站 | 他組（L now、H2 `series`） |
