---
status: design-intent
last_verified: 2026-11-29
task: task-20261129T142248
---

# J2 PM 任務表 Implementation Plan

**Goal:** PM 任務表在跑的列寫出「在跑 N 分前」（station-123），並替已經做完的 station-ui-30、station-124、station-ui-33 重跑驗收、把輸出存成 land 時 `todo.js done --ran` 要的證據檔。
**Architecture:** 資料那半已在 5ab08e4d6（`lib/station-v3-tasks.js` taskRow 回 `updatedAt`，`tests/station-v3-task-updated.test.js` 已綠）；只剩 `station-ui/src/v3/pm/Tasks.tsx` 的狀態格。station-ui-30（aadf47d52，Shell 在 capture 階段攔 Escape）、station-124（64eb7e2fd，summaryOf 改用 threadFrom 的 gapsOf）、station-ui-33（1065eb90b、b20d8e498）程式都已在 main，這組不再改它們，只跑測試留輸出；條目的 `todo.js done` 留到 land（index 開頭那段）。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2、vitest 5.1.0（jsdom，`station-ui/vite.config.ts:176`）、@testing-library/react 16.3.3；Node `>=22.13` 的 `node --test`。
**Spec:** [2026-11-29-handoff-sweep-design.md](2026-11-29-handoff-sweep-design.md)
**Planned at:** 8c5cc0390

## Global Constraints

- 不加依賴：`package.json` 與 `station-ui/package.json` 都是 `private`，版本鎖在 `station-ui/package-lock.json`；`station-ui/` 只有 devDependencies。
- 縮排照檔案現狀：`.tsx`／`.ts` 兩格，`lib/`、`tests/` 的 `.js` 四格、`'use strict';` 開頭（`lib/station-v3-tasks.js:1`）。
- 每個測試檔第一行是註解，寫自己的路徑與它驗的條目 id（`station-ui/src/v3/pm/escape-layers.test.tsx:1` 的寫法）。
- PM 頁的假資料只用 `station-ui/src/v3/pm/fixtures.ts` 的 `rowOf`、`serve`；每個測試 `beforeEach` 呼叫 `resetApi()`，`afterEach` 呼叫 `vi.unstubAllGlobals()` 並清 `location.hash`（`station-ui/src/v3/pm/Tasks.test.tsx:12-13`）。
- `station-ui/src/v3/pm/api.ts` 不在任何一組的 owns：要多的欄位在本地加寬型別，照 `station-ui/src/v3/pm/Shell.tsx:27` 的 `Counted`（`TasksPage & { counts?: … }`）。
- vitest 只能在 `station-ui/` 目錄下跑、路徑寫 `src/v3/pm/…`：從 repo 根跑 `npx vitest run station-ui/…` 會讀不到 `station-ui/vite.config.ts`，2026-11-29 在 main 實測 5 個檔全 fail、no tests。
- 實作者只跑自己的測試指令，不跑整套；`npm run check`（`tsc --noEmit`，`station-ui/package.json`）在 Task 1 commit 前跑一次。
- `assets/station-v3/` 只在 Task 3 由 build 寫，不手改；`assets/station-v2/` 歸 I，build 寫到它就還原。
- `.fankeel/build/` 被 git 忽略、住在主 checkout：證據檔寫到 `F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/evidence/`，不 commit。

## Risks

- worktree 的 `station-ui/` 沒有 `node_modules`（2026-11-29 實測，vitest 報 `ERR_MODULE_NOT_FOUND`） — Task 1、Task 2 — 先 `ls station-ui/node_modules`，沒有就在 `station-ui/` 跑 `npm ci`（只照 lockfile 裝，不改它）。
- 既有 `station-ui/src/v3/pm/Tasks.test.tsx:49` 逐格比對 T1 的文字 — Task 1 — `rowOf` 不帶 `updatedAt`，沒有 `updatedAt` 的列照舊只寫「在跑」，所以那條不動；Task 1 第 4 步把 `Tasks.test.tsx` 與 `escape-layers.test.tsx` 一起跑一次確認。
- 輪詢回 304 時 `usePoll` 不重畫，「N 分前」會停住 — Task 1 — 由 `useMinute` 每 60 秒換一次 `now`。
- station-ui-30 的 `escape-layers.test.tsx` 經過 `Tasks.tsx` 的 Escape 監聽，Task 2 可能與 Task 1 同時跑、量到改之前的那份 — Task 1、Task 2 — Task 1 只動狀態格、不碰 Escape 監聽（:113-118），且 Task 1 第 4 步在改完後再跑一次 `escape-layers.test.tsx`；land 前要最新證據時，重跑 Task 2 第 2 步。
- Task 3 在 J1 之前跑，bundle 仍含舊 Home／GatePage — Task 3 — 第 1 步查 J1 的測試在、J1 刪的兩個檔不在，否則停。

## Task 1: 在跑的列寫「在跑 N 分前」

**Covers:** R18
**Components:** none
**Files:**
- Modify: `station-ui/src/v3/pm/Tasks.tsx` — 加 `ageOf`、`useMinute`，`Line` 在跑的列在狀態格後面接 `N 分前`
- Test: `station-ui/src/v3/pm/Tasks-age.test.tsx`
- Read: `station-ui/src/v3/pm/fixtures.ts` — `rowOf`、`serve`
- Read: `station-ui/src/v3/pm/api.ts` — `TaskRow` 沒有 `updatedAt`，不改它
- Read: `lib/station-v3-tasks.js` — `taskRow`（:137）回的 `updatedAt` 是 ms
- Read: `tests/station-v3-task-updated.test.js` — 資料那半的驗收，已綠，本任務只重跑

**Interfaces:**
- Consumes: `GET /station/v3/tasks` 每列的 `updatedAt: number`（ms，最新一個 session 的 `updated`，`lib/station-v3-tasks.js:153`）
- Produces: `export function ageOf(at: number, now: number): string`（`station-ui/src/v3/pm/Tasks.tsx`）— `'剛剛'` \| `'<n> 分前'` \| `'<n> 小時前'` \| `'<n> 天前'`；狀態格裡 `<span data-age="">`，文字是一個空白加 `ageOf` 的結果

**Dispatch:** implementer, sonnet — 計畫帶了全部程式碼，照抄加測試。

1. Write the failing test. Create `station-ui/src/v3/pm/Tasks-age.test.tsx`:

   In `station-ui/src/v3/pm/Tasks-age.test.tsx`, the whole file:

   ```tsx
   // station-ui/src/v3/pm/Tasks-age.test.tsx — station-123：在跑的列在狀態格寫「在跑 N 分前」，N 從列的 updatedAt（ms）算到現在；
   // 等你批准、停了，和沒有 updatedAt 的列（舊 server）照舊只寫狀態。
   import { render, waitFor } from '@testing-library/react';
   import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
   import { resetApi } from '../api';
   import { rowOf, serve } from './fixtures';
   import { ageOf, TasksTab } from './Tasks';

   beforeEach(() => resetApi());
   afterEach(() => { vi.unstubAllGlobals(); location.hash = ''; });

   const CLOCK = Date.parse('2026-11-28T12:00:00.000Z');
   const MIN = 60e3;
   const cells = () => [...document.querySelectorAll('[data-block="task-table"] tbody tr')].map((tr) => tr.children[0].textContent);

   describe('ageOf', () => {
     it('counts whole minutes, then hours, then days', () => {
       expect(ageOf(CLOCK - 30e3, CLOCK)).toBe('剛剛');
       expect(ageOf(CLOCK - 5 * MIN, CLOCK)).toBe('5 分前');
       expect(ageOf(CLOCK - 59 * MIN - 59e3, CLOCK)).toBe('59 分前');
       expect(ageOf(CLOCK - 60 * MIN, CLOCK)).toBe('1 小時前');
       expect(ageOf(CLOCK - 3 * 60 * MIN, CLOCK)).toBe('3 小時前');
       expect(ageOf(CLOCK - 2 * 24 * 60 * MIN, CLOCK)).toBe('2 天前');
     });

     it('a clock behind updatedAt says 剛剛, not a negative count', () => {
       expect(ageOf(CLOCK + 5 * MIN, CLOCK)).toBe('剛剛');
     });
   });

   describe('TasksTab age', () => {
     it('a running row says 在跑 N 分前; gate, stopped and a row with no updatedAt do not', async () => {
       // 減掉多 1 秒：render 比這裡晚幾毫秒，整數分鐘仍是 7。
       const at = Date.now() - 7 * MIN - 1000;
       serve(() => ({ rows: [
         { ...rowOf('T1', { state: 'running', stage: 'build' }), updatedAt: at },
         { ...rowOf('T2', { state: 'gate' }), updatedAt: at },
         { ...rowOf('T3', { state: 'stopped', stage: 'design' }), updatedAt: at },
         rowOf('T4', { state: 'running', stage: 'build' }),
       ], next: null }));
       render(<TasksTab id={null} query={new URLSearchParams('seg=all')} />);
       await waitFor(() => expect(cells()).toHaveLength(4));
       expect(cells()).toEqual(['在跑 7 分前', '等你批准', '停了', '在跑']);
       expect(document.querySelectorAll('tbody [data-age]')).toHaveLength(1);
     });
   });
   ```

2. Run it and watch it fail (`ageOf` is not exported yet):

   ```sh
   cd station-ui && npx vitest run src/v3/pm/Tasks-age.test.tsx
   ```

3. Write the minimal implementation in `station-ui/src/v3/pm/Tasks.tsx`.

   In `station-ui/src/v3/pm/Tasks.tsx`, right after the `SORTS` line (:21), add:

   ```tsx
   // station-123：列的 updatedAt 是 lib/station-v3-tasks.js taskRow 帶的 ms（最新一個 session 的 updated）。
   // api.ts 的 TaskRow 不歸這組，在這裡加寬，與 Shell.tsx 的 Counted 同一個做法；舊 server 沒送就不寫時間。
   type Aged = TaskRow & { updatedAt?: number };

   // 「N 分前」：不到 1 分是剛剛，60 分起換小時，24 小時起換天；本機鐘比 updatedAt 早（兩台機器鐘差）也算剛剛。
   export function ageOf(at: number, now: number): string {
     const m = Math.floor((now - at) / 60e3);
     if (m < 1) return '剛剛';
     if (m < 60) return m + ' 分前';
     const h = Math.floor(m / 60);
     return h < 24 ? h + ' 小時前' : Math.floor(h / 24) + ' 天前';
   }

   // 每 60 秒換一次 now：輪詢回 304 時資料不變、表不重畫，「N 分前」會停在上一次。
   function useMinute(): number {
     const [now, setNow] = useState(() => Date.now());
     useEffect(() => {
       const t = setInterval(() => setNow(Date.now()), 60e3);
       return () => clearInterval(t);
     }, []);
     return now;
   }
   ```

   In `station-ui/src/v3/pm/Tasks.tsx`, replace the head of `Line` and its state cell (:46-50):

   ```tsx
   function Line({ r, on, href, now }: { r: Aged; on: boolean; href: string; now: number }) {
     const early = r.stage === 'survey' || r.stage === 'design';
     const at = r.state === 'running' && typeof r.updatedAt === 'number' && Number.isFinite(r.updatedAt) ? r.updatedAt : null;
     return (
       <tr className="pm-row" data-on={on || undefined}>
         <td><span className="pm-st" data-s={r.state}><i />{STATE[r.state]}{at !== null && <span data-age="" title={new Date(at).toLocaleString()}>{' ' + ageOf(at, now)}</span>}</span></td>
   ```

   In `station-ui/src/v3/pm/Tasks.tsx`, in `TasksTab`, after `const [loadingMore, setLoadingMore] = useState(false);` (:65), add:

   ```tsx
     const now = useMinute();
   ```

   In `station-ui/src/v3/pm/Tasks.tsx`, change the `tbody` line (:156) so each `Line` gets `now`:

   ```tsx
                 <tbody>{shown.map((r) => <Line key={r.stamp} r={r} on={sel?.stamp === r.stamp} href={hrefPm('tasks', r.stamp, query)} now={now} />)}</tbody>
   ```

4. Run it and watch it pass, with the neighbours that render the same rows and the data half:

   ```sh
   cd station-ui && npx vitest run src/v3/pm/Tasks-age.test.tsx src/v3/pm/Tasks.test.tsx src/v3/pm/escape-layers.test.tsx && npm run check
   node --test tests/station-v3-task-updated.test.js
   ```

   Then keep the acceptance output for land (station-123's two `run:` lines):

   ```sh
   mkdir -p F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/evidence
   { node --test tests/station-v3-task-updated.test.js; (cd station-ui && npx vitest run src/v3/pm/Tasks-age.test.tsx); } > F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/evidence/station-123.txt 2>&1; echo "exit $?"
   ```

   `exit 0` is the pass; anything else is a failure to fix before committing.

5. Commit `station-ui/src/v3/pm/Tasks.tsx` and `station-ui/src/v3/pm/Tasks-age.test.tsx`: `feat: PM task rows say how long ago a running task moved`.

## Task 2: 已做完的三條重跑驗收、存證據

**Covers:** R18
**Components:** none
**Files:**
- Modify: `.fankeel/build/task-20261129T142248/evidence/station-ui-30.txt` — 在主 checkout，`escape-layers.test.tsx` 這次的輸出（不 commit，build/ 被忽略）
- Modify: `.fankeel/build/task-20261129T142248/evidence/station-124.txt` — `thread-gap-agree.test.js` 這次的輸出
- Modify: `.fankeel/build/task-20261129T142248/evidence/station-ui-33.txt` — `station-v3-tasks-counts.test.js` 與 `shell-counts.test.tsx` 這次的輸出
- Read: `station-ui/src/v3/pm/Shell.tsx` — station-ui-30（:61-68）與 station-ui-33（:25-27、:101-103）已在 aadf47d52、b20d8e498
- Read: `station-ui/src/v3/pm/escape-layers.test.tsx` — station-ui-30 的驗收
- Read: `lib/thread.js` — station-124 的 summaryOf（:120）已改用 gapsOf（:135），64eb7e2fd
- Read: `tests/thread-gap-agree.test.js` — station-124 的驗收
- Read: `lib/station-v3-tasks.js` — station-ui-33 的 countsOf（:168），1065eb90b
- Read: `tests/station-v3-tasks-counts.test.js` — station-ui-33 路由那半的驗收
- Read: `station-ui/src/v3/pm/shell-counts.test.tsx` — station-ui-33 殼層那半的驗收

**Interfaces:**
- Consumes: none — 只跑既有測試
- Produces: 三個證據檔，每檔是該條目 `## 驗收` 每一行 `run:` 這次的原樣輸出；land 拿它跑 `node scripts/todo.js done <id> --ran <檔>`（index `## 共用介面` 的 `todo.js done` 證據旗標）

**Dispatch:** implementer, sonnet — 只跑指令、存輸出；不通過時要讀懂是哪一條壞、回報，不是照抄。

1. 確認三條的程式確實在這個 tree：

   ```sh
   git merge-base --is-ancestor aadf47d52 HEAD && git merge-base --is-ancestor 64eb7e2fd HEAD && git merge-base --is-ancestor 1065eb90b HEAD && git merge-base --is-ancestor b20d8e498 HEAD && echo all-in
   ```

   沒印 `all-in` 就停，回報缺哪一個 sha。

2. Run each entry's 驗收 and keep its output (vitest from `station-ui/`, see Global Constraints):

   ```sh
   E=F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/evidence
   mkdir -p "$E"
   (cd station-ui && npx vitest run src/v3/pm/escape-layers.test.tsx) > "$E/station-ui-30.txt" 2>&1; echo "station-ui-30 exit $?"
   node --test tests/thread-gap-agree.test.js > "$E/station-124.txt" 2>&1; echo "station-124 exit $?"
   { node --test tests/station-v3-tasks-counts.test.js; (cd station-ui && npx vitest run src/v3/pm/shell-counts.test.tsx); } > "$E/station-ui-33.txt" 2>&1; echo "station-ui-33 exit $?"
   ```

3. 三行都是 `exit 0` 就完成。任何一行不是 0：不改程式（那些檔不歸這組），把那個檔的最後 30 行放進回報，該條目在 land 不能關。

4. 沒有可 commit 的東西（證據在 build/）；`ledger.js complete 2` 時回報三個檔的路徑與三個 exit。

## Task 3: rebuild the v3 bundle

**Covers:** R18
**Components:** none
**Files:**
- Modify: `assets/station-v3/app.js` — `npm run build` 寫出，含 J1 刪掉 v3 Home／GatePage 後與 Task 1 的「在跑 N 分前」
- Modify: `assets/station-v3/app.css` — 同一次 build 寫出
- Read: `station-ui/vite.config.ts` — v2 寫進 `assets/station-v2/`（:15），v3 由 `v3Bundle()` 寫進旁邊的 `assets/station-v3/`（:3）；`assets/station-v3/index.html` 也會被寫
- Read: `station-ui/src/v3/task/GatePage.tsx` — J1 刪；`gp3-crumb`（:37）只在這個 tsx 與 `gate.css`，CSS 進 app.css，所以 app.js 裡有它就表示舊頁還在 bundle
- Read: `station-ui/src/v3/home/Home.tsx` — J1 刪；`hm-gate-t`（:27）同理

**Interfaces:**
- Consumes: J1 的 `Detail-head.test.tsx`、`jump.test.tsx` 與五個 `Delete:`；本組 Task 1 的 `Tasks-age.test.tsx` 與它在 `Tasks.tsx` 加的 `data-age`（今天的 `assets/station-v3/app.js` 裡是 0 次）
- Produces: commit 進 repo 的 `assets/station-v3/app.js`、`assets/station-v3/app.css`；`assets/station-v2/` 不動（歸 I）

**Dispatch:** implementer, sonnet — 只跑 build、檢查、commit 兩個檔；前置不齊就停下回報，不自己補。
**Blocked:** delete — role fankeel-mover

1. 前置：J1 與 Task 1 都已落在這個 tree，否則停下回報缺哪個：

   ```sh
   cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
   miss=0
   for f in station-ui/src/v3/pm/Detail-head.test.tsx station-ui/src/v3/pm/jump.test.tsx station-ui/src/v3/pm/Tasks-age.test.tsx; do
     [ -f "$f" ] || { echo "missing $f"; miss=1; }
   done
   for f in station-ui/src/v3/home/Home.tsx station-ui/src/v3/task/GatePage.tsx; do
     [ -f "$f" ] && { echo "J1 not landed: $f still here"; miss=1; }
   done
   [ $miss = 0 ] && echo ready
   ```

   沒印 `ready` 就停。`Detail-head.test.tsx` 在 J1 之前就有，所以另查 J1 刪的兩個檔不在了。

2. 裝依賴（只在沒有時）並 build：

   ```sh
   cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
   [ -d station-ui/node_modules ] || npm --prefix station-ui ci
   npm --prefix station-ui run build; echo "build exit $?"
   ```

   `build exit 0` 才往下。

3. 只留 v3 的兩個檔，其餘 build 寫的還原（`assets/station-v2/` 由 I 組 commit）：

   ```sh
   cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
   git status --short assets/
   git checkout -- assets/station-v2 assets/station-v3/index.html
   git status --short assets/
   ```

   第二次 `git status` 只該剩 ` M assets/station-v3/app.js`、` M assets/station-v3/app.css`（或其中一個）。有 `??` 新檔就停下回報檔名，不刪。

4. 檢查 bundle 內容：舊頁的 class 不在、新的年齡格在：

   ```sh
   cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
   A=assets/station-v3/app.js
   ok=1
   for s in gp3-crumb hm-gate-t; do grep -q "$s" "$A" && { echo "still in bundle: $s"; ok=0; }; done
   grep -q 'data-age' "$A" || { echo "missing in bundle: data-age"; ok=0; }
   [ $ok = 1 ] && echo bundle-ok
   ```

   沒印 `bundle-ok`：不改 source、不 commit，回報那一行。

5. Commit `assets/station-v3/app.js` and `assets/station-v3/app.css`: `build: rebuild station v3 bundle without old home and gate page`.

## Coverage

| R | promise | task |
|---|---|---|
| R18 | PM 頁：先「全文沒渲染表格」（抽出 renderer），再「舊首頁閘門頁到不了」；其餘「詳情頭行多分隔點」「任務表列沒有時間」「缺數和詳情不同」「程式跳轉捲整頁」「Escape 連關更多選單」照各條目的驗收；「四個分頁沒有數量」已有 1065eb90b 與 shell-counts.test.tsx，跑過測試後關。 | Task 1（任務表列沒有時間）、Task 2（Escape 連關更多選單、缺數和詳情不同、四個分頁沒有數量）、Task 3（舊首頁閘門頁到不了、任務表時間進 bundle：重 build `assets/station-v3/`，等 J1）；其餘三項歸 J1，渲染器的 render.json 兩頁歸 K |
