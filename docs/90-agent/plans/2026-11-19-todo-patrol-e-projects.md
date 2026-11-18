---
status: design-intent
---

# TODO 全表盤點 — E 專案頁 Implementation Plan

**Goal:** 專案頁 `Projects.tsx` 不再出現「Blocked」，chip 與相關文案改成全中文；它自己的 `median` 與 `waitOf` 換成 `station-ui/src/lib/format.ts` 的 `median` 與 `dur`。
**Architecture:** 兩個 task，都只動 `station-ui/src/components/Projects.tsx` 與它的測試，依序做。Task 1 只改字串；Task 2 刪掉檔內的兩個 helper，改從 B1 產出的 `@/lib/format` import，並把測試裡的時長字改成 `dur` 的輸出。
**Tech Stack:** React 19.3.1, TypeScript 7.0.2, vitest 5.1.0, @testing-library/react 16.3.3, jsdom 31.0.0（`station-ui/package.json`）。
**Spec:** [../records/task-20261118T155556/design.md](../records/task-20261118T155556/design.md)
**Planned at:** 13ff4537a

TODO 條目：`docs/90-agent/todo/station-ui-3.md`（專案頁 chip｜Blocked 夾雜）、`docs/90-agent/todo/station-107.md`（時長 helper｜四處各寫一份，Projects 那半）。

## Global Constraints

- 不加任何 dependency：`CONTRIBUTING.md:40`「no new dependency」；`station-ui/package.json` 的 devDependencies 不動。
- 每個 export 都要有 importer（`CONTRIBUTING.md:24`，knip.json 檢查）：`Projects.tsx` 的 `median` 與 `waitOf` 只有檔內在用（`grep` 過：沒有別的檔從 `./Projects` import 它們，`Projects.test.tsx:3` 只 import `Projects, byNeed, gatesOf, kpisOf, mid, rowsOf`），刪掉而不是留成轉手 export。
- vitest 把 `.css` import 變空，要斷言原始碼時從磁碟讀（`Projects.test.tsx:10-11` 的寫法）。
- 寫法照現有檔：兩格縮排、單引號、分號、`@/` 路徑別名不帶副檔名（`Projects.tsx:6-13`）。註解與畫面文字用中文，測試標題用英文（`Projects.test.tsx` 現況）。
- `station-ui/src/lib/format.ts` 是 B1 的檔，這裡只讀；形狀照 index 的 `## 共用介面`：`export function dur(t: number): string`、`export function median(xs: number[]): number | null`。
- 只跑自己的測試檔：`cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/Projects.test.tsx`，外加型別檢查 `npx tsc --noEmit`（`station-ui/package.json` 的 `check`）。

## Risks

- `waitOf`（`Projects.tsx:51`）與 `dur`（`station-ui/src/lib/live.ts:32`，B1 照搬進 `format.ts`）輸出不同：`waitOf` 用 `Math.round`、不到 1 分寫「剛剛」、小時寫「小時」、整點省略「0 分」、天寫「N 天 M 小時」；`dur` 用 `Math.floor`、寫「不到 1 分」「N 分」「N 時 M 分」（0 分也寫）「N 天 M 時」。**換掉後測試期待 `dur` 的輸出**：`Projects.test.tsx:73` 的「1 小時 12 分」改成「1 時 12 分」；`:81` 的「這站中位等 5 分」不變；新加的斷言用「9 分」「不到 1 分」「1 天 2 時」。— Task 2 — 動手前先開 `station-ui/src/lib/format.ts` 確認 `dur` 的四段字與上面一致，不一致就以 `format.ts` 為準改測試字串並在回報裡寫出差異。
- B1 還沒落地時 `@/lib/format` 不存在，Task 2 會 import 失敗。— Task 2 — 第一步先確認 `station-ui/src/lib/format.ts` 存在且 export `dur` 與 `median`；不存在就停下回報，不要自己寫一份。
- 右欄 TODO 卡的狀態字來自 `station-ui/src/components/TodoPanel.tsx:15`（`SNAME.blocked = 'Blocked'`）與 `:67`（`'Blocked ' + a + ' 天'`），不在本組 owns；改完後專案頁右欄的未到期 Blocked 條目仍顯示「Blocked N 天」。完成條件只要求 `Projects.tsx` 沒有「Blocked」，所以本組不碰它。— Task 1 — 全頁不含「Blocked」的斷言只用預設 `DATA`（FK 的兩條 TODO 一條 ready、一條到期，右欄不會畫出 `todoTone` 的 Blocked 字）；「今天起卡住」的斷言只看該列的「要你處理」格。
- 「落地天數」（`Projects.tsx:177`、`:243`）是以天為單位的小數，不是毫秒時長，不換成 `dur`。— Task 2 — 只換 `waitOf` 的三個呼叫點（`:200`、`:201`、`:258`）。

## Task 1: 專案頁文案全中文，不再出現「Blocked」

**Files:**
- Modify: `station-ui/src/components/Projects.tsx` — 第 106 行註解、159 行 chip、165 行 sr-only 原因、212 行 aria-label、260 行 KPI 副字、277 行 caption，把「Blocked」換成「卡住」
- Test: `station-ui/src/components/Projects.test.tsx`
- Read: `station-ui/src/components/TodoPanel.tsx` — `ageOf(stamp, now)` 同一天回 0，決定 chip 走「今天起卡住」那支

**Interfaces:**
- Consumes: none
- Produces: none

**Flows:** none

**Dispatch:** implementer, sonnet — 字串替換與測試，程式碼都在下面。

1. Write the failing test. In `station-ui/src/components/Projects.test.tsx`, under the `const css = readFileSync(...)` line (line 11), add:

```tsx
const src = readFileSync(resolve(__dirname, 'Projects.tsx'), 'utf8');
```

2. Write the failing test. In `station-ui/src/components/Projects.test.tsx`, right after the `it('the most urgent project is on top: ...')` block (ends line 61), add:

```tsx
  it('the stuck chip and every other line on the page are Chinese: 卡住 N 天, 今天起卡住, never Blocked', () => {
    const c = draw().container;
    const need = (pkey: string) => trs(c).find((t) => t.getAttribute('data-pkey') === pkey)!.querySelector('td[data-label="要你處理"]')!.textContent;
    expect(need(FK)).toContain('卡住 47 天');
    expect(need(DUE)).toContain('卡住 7 天');
    expect(block(c, 'proj-kpi')?.textContent).toContain('卡住最久 47 天');
    expect(c.querySelector('caption')?.textContent).toContain('（關卡、到期、卡住）');
    expect(c.textContent).not.toContain('Blocked');
    const today: StationData = { sessions: [], projects: [{ root: 'r', todos: [{ pkey: FK, mode: 'folder', folder: null, open: [{ id: 'b-0', state: 'blocked', title: '今天卡的', stamp: dayOf(NOW) }] }] }] };
    const row = trs(draw('#/projects', today).container)[0];
    expect(row.querySelector('td[data-label="要你處理"]')?.textContent).toBe('今天起卡住');
    expect(row.querySelector('.sr-only')?.textContent).toBe('有卡住的 TODO：');
    expect(src).not.toContain('Blocked');
  });
```

3. Run it and watch it fail:

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/Projects.test.tsx
```

Expected: the new test fails on `卡住 47 天`（目前是「Blocked 47 天」）。

4. Write the minimal implementation. In `station-ui/src/components/Projects.tsx`, replace line 106 (the `byNeed` comment) with:

```tsx
/** 最急的在上面：關卡數 → 到期數 → 卡住最久 → 花費（mockup-projects.html sorted）。 */
```

5. Write the minimal implementation. In `station-ui/src/components/Projects.tsx`, in `Need`, replace line 159 with:

```tsx
  if (r.blockedOldest !== null) c.push(<span key="b" className="pj-chip">{r.blockedOldest ? '卡住 ' + r.blockedOldest + ' 天' : '今天起卡住'}</span>);
```

6. Write the minimal implementation. In `station-ui/src/components/Projects.tsx`, in `ListRow`, replace line 165 with:

```tsx
  const why = r.gates.length ? '有關卡等你：' : r.overdue ? '有 TODO 到期：' : r.blockedOldest !== null ? '有卡住的 TODO：' : '沒有要你處理的：';
```

7. Write the minimal implementation. In `station-ui/src/components/Projects.tsx`, in `Detail`, replace the `aria-label` of the TODO `<ul>` on line 212 so the line reads:

```tsx
          <ul className="pj-rows" aria-label="這個專案開著的 TODO：到期的在前，再來是卡住、待決定、Ready、Watch">{todos.slice(0, 5).map((x, i) => {
```

（Ready、Watch 留著：它們是右欄看得到的狀態字，來自 `TodoPanel.tsx:15` 的 `SNAME`。）

8. Write the minimal implementation. In `station-ui/src/components/Projects.tsx`, in `Projects`, replace line 260 (the 到期 KPI `sub`) with:

```tsx
          sub={(k.overdue ? '在 ' + k.dueProj + ' 個專案' : '沒有到期的 TODO') + (k.blockedOldest !== null ? ' · 卡住最久 ' + k.blockedOldest + ' 天' : '')} />
```

9. Write the minimal implementation. In `station-ui/src/components/Projects.tsx`, replace the `<caption>` on line 277 with:

```tsx
              <caption className="sr-only">每個專案要你處理的事（關卡、到期、卡住）與近 {days} 天的落地、落地天數（開始到落地的中位）與每件花費；最急的排在最上面，點專案名在右欄看它的關卡與 TODO</caption>
```

10. Run it and watch it pass:

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/Projects.test.tsx
npx tsc --noEmit
```

Expected: every test in the file passes; `tsc` prints nothing.

11. Commit:

```
git add station-ui/src/components/Projects.tsx station-ui/src/components/Projects.test.tsx
git commit -m "station-ui: 專案頁 chip 與文案改成全中文，不再出現 Blocked"
```

## Task 2: Projects 改用 format.ts 的 median 與 dur

**Files:**
- Modify: `station-ui/src/components/Projects.tsx` — 刪掉第 33-36 行的 `median` 與第 50-54 行的 `waitOf`，從 `@/lib/format` import `dur`、`median`；三個 `waitOf(` 呼叫點換成 `dur(`
- Test: `station-ui/src/components/Projects.test.tsx`
- Read: `station-ui/src/lib/format.ts` — `dur(t: number): string` 與 `median(xs: number[]): number | null`（B1 產出）

**Interfaces:**
- Consumes: `export function dur(t: number): string`、`export function median(xs: number[]): number | null`，都在 `station-ui/src/lib/format.ts`（index `## 共用介面`，B1）
- Produces: none

**Flows:** none

**Dispatch:** implementer, sonnet — import 替換與測試字串，程式碼都在下面。

1. 先確認 `station-ui/src/lib/format.ts` 存在、export `dur` 與 `median`，且 `dur(72 * 6e4)` 是「1 時 12 分」、`dur(3e4)` 是「不到 1 分」、`dur(26 * 36e5)` 是「1 天 2 時」。檔不存在就停下回報。

2. Write the failing test. In `station-ui/src/components/Projects.test.tsx`, in the `kpisOf sums gates ...` test, replace line 73 with:

```tsx
    expect(block(draw().container, 'proj-kpi')?.textContent).toContain('最久 1 時 12 分');
```

3. Write the failing test. In `station-ui/src/components/Projects.test.tsx`, right after the `with no project in the route the top row is open ...` test (ends line 84), add:

```tsx
  it('a gate row says how long it waited in the station-wide duration words', () => {
    const waits = [...draw().container.querySelectorAll('[data-block="proj-gates"] li .pj-v')].map((v) => v.textContent);
    expect(waits).toEqual(['等了 1 時 12 分', '等了 9 分']);
    const one = (waitMs: number): StationData => ({
      sessions: [{ id: 'eeee5555-0000', root: 'r', pkey: FK, task: '剛開的關卡', state: 'live', stage: 'plan', updated: NOW, days: [] }] as unknown as StationData['sessions'],
      projects: [{ root: 'r', gates: [{ session: 'eeee5555-0000', stage: 'plan', waitMs }] }],
    });
    expect(draw('#/projects', one(3e4)).container.querySelector('[data-block="proj-gates"] li .pj-v')?.textContent).toBe('等了 不到 1 分');
    expect(draw('#/projects', one(26 * 36e5)).container.querySelector('[data-block="proj-gates"] li .pj-v')?.textContent).toBe('等了 1 天 2 時');
  });
```

4. Run it and watch it fail:

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/Projects.test.tsx
```

Expected: `kpisOf ...` fails on `最久 1 時 12 分`（目前是「1 小時 12 分」），the new test fails on `等了 1 時 12 分`.

5. Write the minimal implementation. In `station-ui/src/components/Projects.tsx`, after the `import { Button } from '@/components/ui/button';` line (line 8), add:

```tsx
import { dur, median } from '@/lib/format';
```

6. Write the minimal implementation. In `station-ui/src/components/Projects.tsx`, delete these lines (33-36):

```tsx
export function median(xs: number[]): number | null {
  const s = [...xs].sort((a, b) => a - b), h = s.length >> 1;
  return !s.length ? null : s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
}
```

and in `station-ui/src/components/Projects.tsx` also delete these lines (50-54):

```tsx
/** 等了多久：分、小時、天。 */
export const waitOf = (t: number) => {
  const n = Math.round(t / 6e4), h = Math.floor(n / 60), m = n % 60;
  return n < 1 ? '剛剛' : n < 60 ? n + ' 分' : h < 24 ? h + ' 小時' + (m ? ' ' + m + ' 分' : '') : Math.floor(h / 24) + ' 天 ' + (h % 24) + ' 小時';
};
```

`rowsOf`、`stageMedians`、`kpisOf` 裡的 `median(...)` 呼叫不用改，改由 import 的那個提供。

7. Write the minimal implementation. In `station-ui/src/components/Projects.tsx`, in `Detail`, the two gate-row lines become:

```tsx
                  <span className="pj-meta"><span className="pj-stage">{g.stage}</span><span>{med[g.stage] !== undefined ? '這站中位等 ' + dur(med[g.stage]) : '這站還沒有中位'}</span></span></span>
                <span className="pj-v"><span className="sr-only">等了 </span>{dur(g.waitMs)}</span>
```

8. Write the minimal implementation. In `station-ui/src/components/Projects.tsx`, in `Projects`, the 關卡 KPI `sub` line becomes:

```tsx
          sub={k.gates ? '最久 ' + dur(k.gateOldest ?? 0) + ' · 在 ' + k.gateProj + ' 個專案' : '沒有關卡在等你'} />
```

9. Run it and watch it pass:

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/Projects.test.tsx
npx tsc --noEmit
```

Expected: every test passes, `tsc` prints nothing, and `grep -n "waitOf\|function median" src/components/Projects.tsx` prints nothing.

10. Commit:

```
git add station-ui/src/components/Projects.tsx station-ui/src/components/Projects.test.tsx
git commit -m "station-ui: Projects 改用 lib/format 的 dur 與 median"
```

## Coverage

| promise | task |
|---|---|
| station-ui-3：把 chip 文案改成全中文（如「卡住 N 天」「今天起卡住」），同步改 Projects 的測試。 | Task 1 |
| station-ui-3 完成條件：Projects.tsx 不再出現「Blocked」字樣，Projects 測試通過並斷言新文案。 | Task 1 |
| station-107：抽一個共用時長 helper 與一個 median helper，四處與兩處改用它（Projects.tsx:33 median、:51 時長） | Task 2 |
| station-107 完成條件：grep 時長與 median 的手寫實作各只剩一處，station-ui 測試全過（Projects 那半） | Task 2 |
| design.md file table：scripts/fanout.js、lib/handoff.js、scripts/await.js、agents/fankeel-brain.md、lib/children.js、tests/await-agents-fanout.test.js | struck — group A 的範圍（index 的 A 等子喚醒列），不在本組 owns |
