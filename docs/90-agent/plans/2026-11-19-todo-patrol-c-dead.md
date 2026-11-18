---
status: design-intent
---

# TODO 全表盤點 — C 組：死程式碼 Implementation Plan

**Goal:** 刪掉 station 重做後沒人用的程式碼（live.ts 那半歸 B1）：未追蹤的臨時 render harness 兩個檔、`route.ts` 的 `OldKey`、`Weekly.tsx` 沒掛載的 `Weekly`、`List.tsx` 只剩 `StaleCard`、`useStale` 兩個匯出，連同只測它們的測試。
**Architecture:** 純刪除，不改任何畫面行為。harness 兩個檔從沒提交，直接刪；`hrefOf` 只收新頁鍵，舊網址照舊由 `parseRoute` 轉；`Weekly` 的測試改用 Docs 頁真正的接法（`useWeekly` + `WeeklyPane`）；`List.tsx` 的內部 helper 拿掉 `export`，只測它們的 `List helpers` 一段刪掉。`model.js` 的 `spendToday` 連同它唯一的測試一起刪（Task 1）。
**Tech Stack:** station-ui：TypeScript 7.0.2（`tsc --noEmit`，`strict`、`isolatedModules`，`include: ["src", "vite.config.ts"]`），vitest 5.1.0 + jsdom 31.0.0，React 19.3.1，@testing-library/react 16.3.3（`station-ui/package.json`）。
**Spec:** [../records/task-20261118T155556/design.md](../records/task-20261118T155556/design.md) — 本組的範圍是 TODO `docs/90-agent/todo/station-105.md` 與 `docs/90-agent/todo/station-108.md`（live.ts 以外）。
**Planned at:** 13ff4537a

## Global Constraints

- 這個 repo 沒有 `CLAUDE.md`、`AGENTS.md`；慣例在 `CONTRIBUTING.md:18-29`。`.fankeel/map.md` 在 HEAD 13ff4537a 產生：plan 歸 `docs/90-agent/plans`，索引 `docs/README.md`（本組不新增頁面，不動索引）。
- 不加依賴：`station-ui/package.json` 只有 `devDependencies`，版本照釘死的寫（typescript 7.0.2、vitest 5.1.0）。
- station-ui 的指令在 `station-ui/` 下跑：型別檢查 `npm run check`（= `tsc --noEmit`），測試 `npx vitest run <檔>`；implementer 只跑自己的測試檔與 `npm run check`，不跑整套 suite。
- `tsconfig.json` 的 `include` 有 `src`：測試檔也被 `tsc` 檢查，所以 `// @ts-expect-error` 會在多餘時報錯——Task 1 的失敗測試靠這點。
- 縮排與寫法照檔案現有的：TS/TSX 兩個空白、單引號、分號。
- `CONTRIBUTING.md:24`：每個匯出的名字要有 importer——本組把沒有 importer 的匯出拿掉，正是這條。
- commit 標題 `type: what changed, under 60 characters`；升版不在本組，land 時在 main 做（`scripts/version.js`，`CONTRIBUTING.md:29`）。
- 刪檔一律列在 `Delete:`；刪之前 grep 確認沒有引用（下面每個任務的第一步）。

## Risks

- `tests/station-v2-model.test.js:141-152` 測 `spendToday` — Task 1 — 索引已把這個檔補進 C 的 owns；Task 1 先改測試再刪函式，刪後 grep 確認沒有引用。
- 拿掉 `Weekly` 後 `Weekly.css:3` 的 `.sd-wk` 變成死 class — Task 2 — `Weekly.css` 歸 D 組，D 排在 C 之後跑 `css-dead.js`，本組不動 CSS。
- `assets/station-v2/app.js` 是提交進 repo 的 bundle，`hrefOf` 變短後重 build 會改它；沒有任何組 owns 它 — Task 1 — 本組不跑 `npm run build`，寫在 notes。
- 有呼叫端把變數（非字面值）丟給 `hrefOf` — Task 1 — 已 grep：`Shell.tsx:163`、`:191` 傳的是 `PageKey`，`Shell.test.tsx:281` 也轉成 `PageKey`；`npm run check` 綠就代表沒有舊鍵呼叫端。
- 刪 `List helpers` 那段會少掉 `rowsOf` 未知 state → `down`、`relLabel` 跨年日期兩個只在那裡測的行為 — Task 3 — 兩者仍被 `Stale card` 段間接走到（`ses('d1', { state: 'down' })`、`1 小時前還有動作`）；不為內部函式留匯出。

## Task 1: 刪臨時 render harness，hrefOf 不再收舊鍵

`station-ui/src/render-main.tsx` 是從沒提交的臨時 harness（它的第 1 行自己寫的），還 import 已刪的 `Live`、`Home`、`Project`，`tsc` 在它身上失敗；`station-ui/vite.render.config.ts` 是唯一指向它的設定檔（`:54`）。兩個一起刪。`route.ts` 的 `OldKey` 只剩 `route.test.ts:74-83` 在用。

**Files:**
- Delete: `station-ui/src/render-main.tsx` — 未追蹤的臨時 render harness
- Delete: `station-ui/vite.render.config.ts` — 只為 render-main.tsx 存在的 vite 設定
- Modify: `station-ui/src/lib/route.ts` — 刪 `OldKey`（:7），`hrefOf`（:53-61）只收 `PageKey`，改檔頭第 2 行
- Test: `station-ui/src/lib/route.test.ts`
- Modify: `station-ui/src/lib/model.js` — 刪 `spendToday`（:166-186，JSDoc 連函式）與 typedef `SpendToday`（:24-25）；唯一的呼叫端是本 task 刪掉的 render-main.tsx
- Test: `tests/station-v2-model.test.js` — :141-152 那條測試只留 `usd`、`dayOf` 三條 assert
- Read: `station-ui/src/components/Shell.tsx` — :163、:191 以 `PageKey` 呼叫 `hrefOf`
- Read: `station-ui/vite.config.ts` — 正式 build 的入口不是 render-main.tsx

**Interfaces:**
- Consumes: none
- Produces: `hrefOf(page: PageKey, ...parts: string[]): string`（簽名收窄，新頁鍵的輸出不變）；`model.js` 少一個匯出 `spendToday`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 確認沒有引用。

```
cd F:/ymlab/fankeel
git ls-files station-ui/src/render-main.tsx station-ui/vite.render.config.ts   # 應該沒有輸出：兩個都沒追蹤
grep -rn "render-main\|vite.render" station-ui --include=*.ts --include=*.tsx --include=*.json -l | grep -v node_modules
# 只該印 station-ui/vite.render.config.ts（它指向 render-main.tsx）
grep -rn "hrefOf('\(home\|live\|list\|project\|weekly\)'" station-ui/src
# 只該印 station-ui/src/lib/route.test.ts 的 :75-82
```

2. Write the failing test. 在 `station-ui/src/lib/route.test.ts`，把 `describe('hrefOf', …)` 裡的 `it('an old key still writes a link, and it is the new address', …)`（:74-83）整段換成：

```ts
  it('takes only the new page keys; an old address is parseRoute’s to turn', () => {
    // @ts-expect-error 舊鍵（home、live、list、project、weekly）不再是 hrefOf 的參數。
    expect(hrefOf('home')).toBe('#/home');
    expect(parseRoute('#/weekly/2026-11-14').query.get('until')).toBe('2026-11-14');
  });
```

3. Run it and watch it fail.

```
cd F:/ymlab/fankeel/station-ui
npx vitest run src/lib/route.test.ts   # 紅：hrefOf('home') 現在是 '#/'
```

4. Write the minimal implementation. 在 `station-ui/src/lib/route.ts`，第 2 行換成：

```ts
// hrefOf 是 parseRoute 的反函式，只收新頁鍵；舊網址只由 parseRoute 轉。各頁元件的 props 也在這裡（PageProps）。
```

刪掉第 7 行 `type OldKey = 'home' | 'live' | 'list' | 'project' | 'weekly';`，`station-ui/src/lib/route.ts` 的 `hrefOf`（:53-61）整個換成：

```ts
export function hrefOf(page: PageKey, ...parts: string[]): string {
  if (page === 'now') return '#/';
  if (page === 'session') return '#/s/' + join(parts);
  if (page === 'gate') return '#/s/' + join(parts.slice(0, 1)) + '/gate';
  return '#/' + join([page, ...parts]);
}
```

然後刪兩個未追蹤的檔：

```
rm F:/ymlab/fankeel/station-ui/src/render-main.tsx F:/ymlab/fankeel/station-ui/vite.render.config.ts
```

5. Run it and watch it pass.

```
cd F:/ymlab/fankeel/station-ui
npx vitest run src/lib/route.test.ts
npm run check     # 0 個診斷；不再有 render-main.tsx，@ts-expect-error 有用到
grep -rn "OldKey" src   # 沒有輸出
```

6. 刪 `spendToday`。在 `tests/station-v2-model.test.js`，把 :141-152 整條測試換成：

```js
test('usd prints dollars and dayOf is the local day', async () => {
    const M = await load();
    assert.equal(M.usd(0.42), '$0.42');
    assert.equal(M.usd(null), null);
    assert.equal(M.dayOf(NOW), '2026-11-12');
});
```

再在 `station-ui/src/lib/model.js` 刪掉 :24-25 兩行（` * @typedef {{ total: number|null, main: number|null, agents: number|null,` 與 ` *   top: { id: string, task: string|null, usd: number }[] }} SpendToday`），以及 :166-186（`/** @returns {SpendToday} …` 那行 JSDoc 到 `spendToday` 函式結尾的 `}`）。行號以內容為準，刪前先 `grep -n "SpendToday\|spendToday" station-ui/src/lib/model.js` 對一次。

```
cd F:/ymlab/fankeel
node --test tests/station-v2-model.test.js   # 綠
grep -rn "spendToday\|SpendToday" station-ui/src tests   # 沒有輸出
cd station-ui && npm run check   # 0 個診斷
```

7. Commit：`git add -u station-ui/src/lib tests/station-v2-model.test.js` 後 `git commit -m "refactor: drop OldKey and spendToday, no callers left"`（兩個刪掉的檔沒追蹤，不進 commit）。

## Task 2: 刪沒掛載的 Weekly，測試改走 WeeklyPane

`Weekly.tsx:445` 的 `Weekly` 只有 `Weekly.test.tsx` 與已刪的 render-main.tsx 在用；Docs 頁（`Docs.tsx:194`）用的是 `useWeekly` + `WeeklyPane`。測試照 Docs 的接法畫，原本每一條都留著。

**Files:**
- Modify: `station-ui/src/components/Weekly.tsx` — 刪 `Weekly`（:444-448），`:11` 的 import 拿掉 `PageProps`
- Test: `station-ui/src/components/Weekly.test.tsx`
- Read: `station-ui/src/components/Docs.tsx` — :194 `useWeekly(weeklyUntil(route))`，WeeklyPane 的真正接法
- Read: `station-ui/src/components/Weekly.css` — :3 `.sd-wk` 之後會變死 class，D 組處理

**Interfaces:**
- Consumes: none
- Produces: none（`Weekly.tsx` 少一個匯出 `Weekly`；`WeeklyPane`、`useWeekly`、`weeklyUntil` 不變）

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 確認沒有引用。

```
cd F:/ymlab/fankeel
grep -rnw "Weekly" station-ui/src --include=*.tsx --include=*.ts | grep -v "components/Weekly\."
# 只該印 Docs.tsx:3 與 :11（那是模組路徑 @/components/Weekly，import 的是 WeeklyPane、useWeekly）；render-main.tsx 若還在，表示 Task 1 還沒做，先做 Task 1
```

2. Write the failing test. 在 `station-ui/src/components/Weekly.test.tsx`：

第 8 行的 import 換成：

```tsx
import { WeeklyCopy, WeeklyPane, WeeklyQuestions, dayAfter, parseQuestions, rangeText, spanDays, stamp, useWeekly, weeklyHref, weeklyUntil } from './Weekly';
```

`station-ui/src/components/Weekly.test.tsx` 的 `const LOAD = …` 到 `drawSeen` 結束（:49-65）整段換成：

```tsx
// Docs.tsx:194 的接法：路由 → weeklyUntil → useWeekly → WeeklyPane。
function Page({ hash }: { hash: string }) {
  const w = useWeekly(weeklyUntil(parseRoute(hash)));
  return <WeeklyPane w={w} nonce="n0nce" />;
}
function draw(hash = '#/docs?tab=weekly') {
  return render(<Page hash={hash} />);
}
// 每次 commit 後、effect 之前記下整頁文字：act 會一併跑完 effect，只看最後的 DOM 看不到中間那一次 render。
function drawSeen(hash: string) {
  const seen: string[] = [];
  function Probe({ h }: { h: string }) {
    const box = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => { seen.push(box.current!.textContent ?? ''); });
    return <div ref={box}><Page hash={h} /></div>;
  }
  const r = render(<Probe h={hash} />);
  return { ...r, seen, go: (h: string) => r.rerender(<Probe h={h} />) };
}
```

`station-ui/src/components/Weekly.test.tsx` 的 `Weekly controls` 第一條（:231）選擇器 `[data-block="weekly-page"] button` 改成 `[data-block="weekly-pane"] button`：

```tsx
    const ctrls = [...container.querySelectorAll('[data-block="weekly-pane"] button, [data-block="weekly-doc"] a')];
```

在 `station-ui/src/components/Weekly.test.tsx` 最後的 `describe('Weekly pane', …)` 裡，第一條 `it` 之前加：

```tsx
  it('Weekly.tsx no longer exports the unmounted Weekly page; Docs hosts WeeklyPane', async () => {
    const m = await import('./Weekly');
    expect('Weekly' in m).toBe(false);
    expect(typeof m.WeeklyPane).toBe('function');
  });
```

3. Run it and watch it fail.

```
cd F:/ymlab/fankeel/station-ui
npx vitest run src/components/Weekly.test.tsx   # 只有新加那條紅：'Weekly' in m 是 true
```

4. Write the minimal implementation. 在 `station-ui/src/components/Weekly.tsx` 刪掉 :444-448（`/** 單獨畫週報分頁…*/` 註解與 `export function Weekly…` 整個函式），檔尾停在 `WeeklyPane` 的 `}`。第 11 行換成：

```tsx
import type { Route } from '@/lib/route';
```

5. Run it and watch it pass.

```
cd F:/ymlab/fankeel/station-ui
npx vitest run src/components/Weekly.test.tsx src/components/Docs.test.tsx
npm run check
```

6. Commit：`git commit -am "refactor: drop the unmounted Weekly page component"`。

## Task 3: List.tsx 只匯出 StaleCard 與 useStale

`Sessions.tsx:9` 只 import `StaleCard`、`useStale`；其餘十五個匯出只有 `List.test.tsx` 在用。內部仍要用它們，所以只拿掉 `export`，不刪函式。

**Files:**
- Modify: `station-ui/src/components/List.tsx` — :15-29、:33、:45-46、:53、:62、:72、:79、:215 拿掉 `export`
- Test: `station-ui/src/components/List.test.tsx`
- Read: `station-ui/src/components/Sessions.tsx` — :9 的 import、:140 `Pick id="ss-f-st"`（HOME 指向它）

**Interfaces:**
- Consumes: none
- Produces: none（`List.tsx` 的匯出只剩 `StaleCard({ s, now })`、`useStale(p: PageProps)`，兩個簽名不變）

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 確認沒有引用。

```
cd F:/ymlab/fankeel
grep -rn "from '[@./a-z/]*List'" station-ui/src
# 只該印 Sessions.tsx:9（StaleCard, useStale）與 List.test.tsx:3
```

2. Write the failing test. 在 `station-ui/src/components/List.test.tsx`，第 3 行換成：

```tsx
import { StaleCard, useStale } from './List';
```

`station-ui/src/components/List.test.tsx` 刪掉 `type In = …`（:35）與整段 `describe('List helpers', …)`（:37-56），在那個位置放：

```tsx
// List.tsx 的 HOME：清掉後焦點沒處去時回到 Sessions.tsx:140 的狀態篩選。
const HOME = '#ss-f-st';
const RUNNING_WHY = '沒清掉：它又在跑了。';

describe('List exports', () => {
  it('only StaleCard and useStale leave the file', async () => {
    const m = await import('./List');
    expect(Object.keys(m).sort()).toEqual(['StaleCard', 'useStale']);
  });
});
```

`station-ui/src/components/List.test.tsx` 的 :248 換成：

```tsx
    expect(container.querySelector('.ls-err')!.textContent).toContain(RUNNING_WHY);
```

3. Run it and watch it fail.

```
cd F:/ymlab/fankeel/station-ui
npx vitest run src/components/List.test.tsx   # 'List exports' 紅：還有十五個匯出
```

4. Write the minimal implementation. 在 `station-ui/src/components/List.tsx`，下列各行只刪開頭的 `export `，其餘不動：

```tsx
const FRESH_MS = 12 * 3600e3; // lib/registry.js:24 STALE_MS
const UNDO_S = 8;
/** 清掉之後焦點沒有別處可去時，回到清單的狀態篩選（Sessions.tsx 的 Pick id）。 */
const HOME = '#ss-f-st';
type St = 'live' | 'stale' | 'down';
type Row = {
  key: string; id: string; root: string; reg: string; task: string; stage: string | null; step: number; steps: number;
  burn: number | null; usd: number; state: St; started: number; updated: number; hasDetail: boolean; ask: string; running: number | null;
};
/** 按了清掉、station 還沒回報的列：只把 stale 蓋成 down；資料一說 live 或 down 就照資料。 */
type Cleared = ReadonlySet<string>;
type Act = { cleared: Cleared; errors: ReadonlyMap<string, string>; offline: boolean; clear(keys: string[], force: boolean, bulk: boolean): void; toast: ReactNode };
```

那是 :15-26；再來 `station-ui/src/components/List.tsx` 的這幾個開頭行同樣只刪 `export `：

```tsx
const toMs = (v: unknown) => (typeof v === 'number' ? v : typeof v === 'string' ? Date.parse(v) : NaN);
function rowsOf(sessions: Session[]): Row[] {
const isFresh = (r: Row, now: number) => now - r.updated < FRESH_MS;
const stateOf = (r: Row, cleared: Cleared): St => (r.state === 'stale' && cleared.has(r.key) ? 'down' : r.state);
function relLabel(t: number, now: number) {
function whyWord(reason: string) {
function rowOutcome(got: Got<string>): Outcome {
function staleOutcome(got: Got<string>): Map<string, string> | null {
type Stale = { stale: Row[]; old: Row[]; act: Act; plugin: string };
```

（依序是 :29、:33、:45、:46、:53、:62、:72、:79、:215。）`export function useStale`（:218）與 `export function StaleCard`（:228）保留。

5. Run it and watch it pass.

```
cd F:/ymlab/fankeel/station-ui
npx vitest run src/components/List.test.tsx src/components/Sessions.test.tsx
npm run check
grep -n "^export" src/components/List.tsx   # 只剩 useStale、StaleCard 兩行
```

6. Commit：`git commit -am "refactor: List.tsx exports only StaleCard and useStale"`。

## Coverage

| promise | task |
|---|---|
| station-105 要做成：把 render-main.tsx 改 import 現存的元件，或該檔已無用就移除。 | Task 1 |
| station-105 完成條件：station-ui 跑 tsc 時 render-main.tsx 沒有診斷。 | Task 1 |
| station-108：`station-ui/src/lib/route.ts` 的 OldKey 分支 | Task 1 |
| station-108：`station-ui/src/components/Weekly.tsx:445` 的 Weekly（沒掛載） | Task 2 |
| station-108：`station-ui/src/components/List.tsx` 約十個匯出都沒人用（只剩 StaleCard、useStale） | Task 3 |
| station-108：`station-ui/src/lib/model.js:167` spendToday | Task 1 |
| station-108：`station-ui/src/lib/live.ts` 的 groupsOf、ago、byLast、byGate、acctNames、agentsOf、unregOf、interceptsOf 與型別 | struck — 索引把 live.ts 那半給 B1 |
| station-108 完成條件：grep 上列名稱在 `station-ui/src` 無引用；station-ui 測試與整套 suite 通過。 | Task 1, Task 2, Task 3（各自的 grep 步驟；整套 suite 由主控在合併這組後跑） |
