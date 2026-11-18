---
status: design-intent
last_verified: 2026-11-18
---

# station 重排 — M 組：Sessions（併入全部清單）Implementation Plan

**Goal:** 把 `sessions`（最近）與 `list`（全部清單）併成一頁 Sessions：要你做的事、四格 KPI、「最近的 session」卡（篩選、十筆一頁、勾 2–3 個在同一張卡裡並排比較）、側欄「停了沒收」（一鍵清掉、8 秒可復原）與「哪種做法比較貴」，照 `mockup-sessions.html`。
**Architecture:** 純函式留在 `station-ui/src/lib/sessions.ts`（狀態分類、KPI、路線分組）；`List.tsx` 不再是一頁，改成「停了沒收」卡與既有的清掉機制（`useClear` 原樣留下）並匯出 `useStale`／`StaleCard`；`Sessions.tsx` 用 K 組的 `AskBanner`、`KpiTile`、`ToolCard` 排版，握著清掉狀態，讓 banner、KPI、清單與卡片同一刻一起變。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2、Vite 8.3.8、vitest 5.1.0 + @testing-library/react 16.3.3 + jsdom 31.0.0、Tailwind 4.3.5、lucide-react 1.72.0（`station-ui/package.json`）。
**Spec:** [../../../.fankeel/build/task-20261118T051205/design.md](../../../.fankeel/build/task-20261118T051205/design.md)
**Planned at:** d33c7abd4

## Global Constraints

- 這個 repo 沒有 `CLAUDE.md`；`node F:/ymlab/fankeel/scripts/map.js` 在 HEAD d33c7abd4 產生 `.fankeel/map.md`：`station-ui/` 是 station v2 的 React + Vite 原始碼，建置結果提交在 `assets/station-v2/`，那個資料夾屬 V 組，本組不跑 `npm run build`、不改 `assets/`（map.md:88）。
- 不加依賴：`station-ui/package.json` 只有 `devDependencies`，圖示只用已裝的 `lucide-react`。
- 測試：在 `station-ui/` 下 `npx vitest run <檔>`；型別：`npm run check`（`tsc --noEmit`）。implementer 只跑自己的測試檔，parent 收組前跑全套。
- 縮排兩個空白、單引號、分號，照 `station-ui/src` 現有檔案。
- 各頁 CSS 打成同一支 `app.css`，類名要帶頁的前綴才不撞（`station-ui/src/components/List.css:1`）：本組新類名用 `ss-`，沿用的留 `ssv-`、`ls-`。
- 顏色只用 `index.css` 的 token（`var(--muted)`、`var(--sd-warn)`…），間距 4/8/16/24/32（`Sessions.css:1`）；粗指標的手刻點擊目標 44px（`Sessions.css:61-62`）；`Sessions.css` 不寫 `overflow-x`，橫捲只在 `.sd-scroll` 裡（`Sessions.test.tsx:184`）。
- 桌機 1440×900、typical 資料下整頁不捲：並排欄位，資料多時只在卡片內部捲（design §1）。
- 每頁開頭一條「要你做的事」（有框、帶 icon），沒有就說「沒有要你處理的」（design §1、Review fixes 第一條）——用 K 組的 `AskBanner`，不自己畫。
- 跨組名字只照索引 `## 共用介面`：`Dash.tsx` 的 `AskBanner`、`KpiTile`、`ToolCard`、`SegTabs`，`route.ts` 的 `PageKey`、`hrefOf`、`PageProps`，station data 的 `series` 與 `sessions[].account`。
- 手機（640px 以下）用 K 的 `SegTabs` 切換卡片，一次一張，不把卡片疊成長條（design §1、mockup-sessions `?frame=phone`）。
- commit 標題 `type: what changed`，照 `git log` 的寫法（例：`docs: task-20261118T051205 design conclusion`）。

## Risks

- K 組的 `App.tsx` 還 `import { List } from '@/components/List'`，Task 2 拿掉 `List` 頁後 `npm run check` 會報這一處 — Task 2、Task 3 — 不停下、不改 `App.tsx`：K 的 Task 3 在本組之後跑，拿掉這個匯入（索引 build order）；`npm run check` 只容許這一個錯。
- `SegTabs` 的分頁按鈕是不是 `role="tab"`，索引沒寫 — Task 3 — 先讀 `station-ui/src/components/Dash.tsx`；若是一般按鈕，412px 測試裡的 `getByRole('tab', …)` 改成 `getByRole('button', …)`，其他不動。
- H2 還沒合進來時 `data.series` 不存在 — Task 1、Task 3 — `kpisOf(all, null, now)` 回空的走勢陣列，`KpiTile` 收 `spark: []`；Task 1 的測試釘住這一點。
- 狀態判斷兩處不一致（KPI 用 `needOf`，卡片用 `List.tsx` 的 `stateOf`）— Task 1、Task 2 — `needOf` 先看 `state === 'stale'` 再看關卡，與 `stateOf` 只看 `state` 一樣；Task 3 的 F3 測試同時檢查 banner、KPI、卡片與列。
- `ss-` 類名和別組撞 — Task 3 — 動手前 `grep -rn "\.ss-" station-ui/src --include=*.css`，只能找到本組的 `Sessions.css`、`List.css`。

## Task 1: sessions.ts — 狀態分類、KPI、停了沒收與路線分組

`lib/sessions.ts` 多出狀態篩選 `st`、`needOf`、`staleOf`、`kpisOf`、`routesOf`、`median`、`since`；既有函式與 `FRESH` 的期間不變（期間預設改 7 天在 Task 3，與頁面一起改）。

**Files:**
- Modify: `station-ui/src/lib/sessions.ts` — 新型別 `Need`、`Series`、`Kpis`、`RouteRow`；`Sess.root`；`Query.st`；`needOf`、`staleOf`、`median`、`kpisOf`、`routesOf`、`since`；`match`、`itemsOf` 認得 `st`
- Read: `station-ui/src/lib/model.js` — `dayOf`（`firstDay` 已在用）
- Test: `station-ui/src/lib/sessions.test.ts`

**Interfaces:**
- Consumes: station data `series`（H2）：`{ days: string[], landed: number[], usd: number[], sessions: number[] }`，14 天舊到新
- Produces: `type Need = 'run' | 'wait' | 'stop' | 'land' | 'done'`；`NEEDS: Need[]`；`NEED_WORD: Record<Need, string>`；`DAYS: Period[]`（`['7', '1', '30', '']`）；`needOf(s: Sess) → Need`；`staleOf(all: Sess[]) → Sess[]`（停最久的在前）；`median(xs: number[]) → number | null`；`type Series`；`type Kpis = { n7, land7, run, stale: number; oldest, usd7, med7, each30: number | null; sparkN, sparkUsd: number[] }`；`kpisOf(all: Sess[], series: Series | null, now: number) → Kpis`；`type RouteRow = { stops: boolean[]; each: number; n: number; pct: number }`；`routesOf(all: Sess[], now: number) → RouteRow[]`；`since(ms: number) → string | null`；`itemsOf('st' | 'p' | 'g' | 'c', …)`；`Query.st: '' | Need`；`Sess.root?: string`

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

**Flows:** none

1. Write the failing test. In `station-ui/src/lib/sessions.test.ts`, replace the import on line 2 with:

   ```ts
   import { FRESH, NEED_WORD, compareOf, itemsOf, kpisOf, median, needOf, pageOf, pagesShown, quotaParts, routesOf, since, staleOf, tokensOf, view } from './sessions';
   ```

   In `station-ui/src/lib/sessions.test.ts`, append after the last `});`:

   ```ts
   describe('sessions page parts', () => {
     it('needOf reads stale before a gate, then gate, live, land and the rest', () => {
       expect([
         mk(0, { state: 'stale', gateAt: NOW }), mk(1, { state: 'live', gateAt: NOW }), mk(2, { state: 'live' }),
         mk(3), mk(4, { stage: 'plan' }),
       ].map(needOf)).toEqual(['stop', 'wait', 'run', 'land', 'done']);
       expect(NEED_WORD.done).toBe('已結束，沒走完');
     });
     it('the state filter keeps one kind and its items count each kind', () => {
       const all = [mk(0, { state: 'stale' }), mk(1, { state: 'live' }), mk(2)];
       expect(view(all, { ...FRESH, st: 'stop' }, NOW).list.map((s) => s.id)).toEqual(['id0']);
       expect(itemsOf('st', all, FRESH, NOW).map((it) => it.v + ':' + it.n)).toEqual([':3', 'run:1', 'wait:0', 'stop:1', 'land:1', 'done:0']);
     });
     it('staleOf puts the longest stopped first; median and since read plainly', () => {
       expect(staleOf([mk(1, { state: 'stale' }), mk(5, { state: 'stale' }), mk(2)]).map((s) => s.id)).toEqual(['id5', 'id1']);
       expect([median([]), median([3, 1, 2]), median([4, 1])]).toEqual([null, 2, 2.5]);
       expect([30e3, 5 * 6e4, 15 * 36e5, 3 * DAY, -1].map(since)).toEqual(['1 分', '5 分', '15 小時', '3 天', null]);
     });
     it('kpisOf counts the last 7 days, the stale, the 7-day spend and median, and the 30-day cost per landing', () => {
       const all = [
         mk(0, { state: 'live', stage: 'build', usd: 2, days: [{ day: '2026-11-17', usd: 2 }] }),
         mk(1, { usd: 4, days: [{ day: '2026-11-16', usd: 4 }] }),
         mk(3, { state: 'stale', stage: 'plan', usd: 0 }),
         mk(20, { usd: 10 }),
       ];
       const series = { days: [], landed: [], usd: [1, 2, 3, 4, 5, 6, 7, 8], sessions: [9, 8, 7, 6, 5, 4, 3, 2] };
       expect(kpisOf(all, series, NOW)).toEqual({
         n7: 3, land7: 1, run: 1, stale: 1, oldest: 3 * DAY, usd7: 6, med7: 3, each30: 7,
         sparkN: [8, 7, 6, 5, 4, 3, 2], sparkUsd: [2, 3, 4, 5, 6, 7, 8],
       });
       expect(kpisOf([], null, NOW)).toMatchObject({ n7: 0, oldest: null, usd7: null, med7: null, each30: null, sparkN: [], sparkUsd: [] });
     });
     it('routesOf groups 30-day landings by the stops they went through, the dearer median first', () => {
       const full = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
       const all = [mk(0, { usd: 2 }), mk(1, { usd: 6 }), mk(2, { usd: 8, route: full }), mk(3, { stage: 'plan', usd: 50 }), mk(40, { usd: 99 })];
       expect(routesOf(all, NOW)).toEqual([
         { stops: [true, true, true, true, true, true, true], each: 8, n: 1, pct: 100 },
         { stops: [true, false, true, false, false, false, true], each: 4, n: 2, pct: 50 },
       ]);
     });
   });
   ```

2. Run it and watch it fail: `cd station-ui && npx vitest run src/lib/sessions.test.ts` — the new names are not exported.

3. Write the implementation. In `station-ui/src/lib/sessions.ts`, in `type Sess` add `root?: string;` right after `id: string;`, and replace the `Query` line (line 17) with:

   ```ts
   export type Need = 'run' | 'wait' | 'stop' | 'land' | 'done';
   export type Query = { st: '' | Need; d: Period; p: string; g: string; c: string; sort: SortKey; dir: 1 | -1; pg: number };
   export type Series = { days: string[]; landed: number[]; usd: number[]; sessions: number[] };
   export type Kpis = { n7: number; land7: number; run: number; stale: number; oldest: number | null; usd7: number | null; med7: number | null; each30: number | null; sparkN: number[]; sparkUsd: number[] };
   export type RouteRow = { stops: boolean[]; each: number; n: number; pct: number };
   ```

   In `station-ui/src/lib/sessions.ts`, replace the `FRESH` line (line 34) with:

   ```ts
   export const FRESH: Query = { st: '', d: '30', p: '', g: '', c: '', sort: 'last', dir: -1, pg: 0 };
   export const NEEDS: Need[] = ['run', 'wait', 'stop', 'land', 'done'];
   export const NEED_WORD: Record<Need, string> = { run: '在跑', wait: '等你回答', stop: '停了沒收', land: '走到 land', done: '已結束，沒走完' };
   export const DAYS: Period[] = ['7', '1', '30', ''];
   ```

   In `station-ui/src/lib/sessions.ts`, after `const midway = …` (line 45), add:

   ```ts
   // 停了沒收先看：登記還開著卻沒有 Claude Code，關卡也沒人回得了（List.tsx 的 stateOf 一樣只看 state）。
   export function needOf(s: Sess): Need {
     if (s.state === 'stale') return 'stop';
     if (s.gateAt && s.state !== 'down') return 'wait';
     if (s.state === 'live') return 'run';
     return landed(s) ? 'land' : 'done';
   }
   ```

   In `station-ui/src/lib/sessions.ts`, replace the first two lines of `match` (the signature and the `skip !== 'p'` check) with:

   ```ts
   function match(s: Sess, q: Query, skip: '' | 'st' | 'p' | 'g' | 'c' | 'd', now: number): boolean {
     if (skip !== 'st' && q.st && needOf(s) !== q.st) return false;
     if (skip !== 'p' && q.p && s.pkey !== q.p) return false;
   ```

   In `station-ui/src/lib/sessions.ts`, replace the first two lines of `itemsOf` (the signature and `const base = …`) with:

   ```ts
   export function itemsOf(key: 'st' | 'p' | 'g' | 'c', all: Sess[], q: Query, now: number): Item[] {
     const base = all.filter((s) => match(s, q, key, now));
     if (key === 'st') return [{ v: '', label: '全部狀態', n: base.length }, ...NEEDS.map((k) => ({ v: k, label: NEED_WORD[k], n: base.filter((s) => needOf(s) === k).length }))];
   ```

   In `station-ui/src/lib/sessions.ts`, after the `nowCounts` function, add:

   ```ts
   /** 停了沒收，停最久的在前（mockup-sessions 的 ss-stale「最久的在上」）。 */
   export const staleOf = (all: Sess[]) => all.filter((s) => needOf(s) === 'stop').sort((a, b) => lastOf(a) - lastOf(b));
   export function median(xs: number[]): number | null {
     if (!xs.length) return null;
     const v = [...xs].sort((a, b) => a - b), m = v.length >> 1;
     return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
   }
   const cents = (v: number) => Math.round(v * 100) / 100;

   /** Sessions 頁的四格 KPI；series 是 H2 的 14 天計數，還沒有時走勢線是空的。 */
   export function kpisOf(all: Sess[], series: Series | null, now: number): Kpis {
     const in7 = all.filter((s) => inPeriod(s, '7', now));
     const land30 = all.filter((s) => landed(s) && inPeriod(s, '30', now));
     const stale = staleOf(all);
     return {
       n7: in7.length, land7: in7.filter(landed).length, run: all.filter((s) => needOf(s) === 'run').length,
       stale: stale.length, oldest: stale.length ? now - lastOf(stale[0]) : null,
       usd7: in7.length ? cents(in7.reduce((n, s) => n + spendIn(s, '7', now), 0)) : null,
       med7: median(in7.map(costOf).filter((v) => v > 0)),
       each30: land30.length ? cents(land30.reduce((n, s) => n + costOf(s), 0) / land30.length) : null,
       sparkN: (series?.sessions ?? []).slice(-7), sparkUsd: (series?.usd ?? []).slice(-7),
     };
   }

   /** 近 30 天走到 land 的，按走過哪幾站分組：每件花費的中位，貴的在前。 */
   export function routesOf(all: Sess[], now: number): RouteRow[] {
     const by = new Map<string, number[]>();
     for (const s of all) {
       if (!landed(s) || !inPeriod(s, '30', now)) continue;
       const k = ROUTE.map((g) => ((s.route || []).includes(g) ? '1' : '0')).join('');
       by.set(k, [...(by.get(k) ?? []), costOf(s)]);
     }
     const rows = [...by].map(([k, v]) => ({ stops: [...k].map((c) => c === '1'), each: cents(median(v) ?? 0), n: v.length, pct: 0 }));
     const top = Math.max(0, ...rows.map((r) => r.each));
     return rows.map((r) => ({ ...r, pct: top > 0 ? Math.max(1, Math.round((r.each / top) * 100)) : 0 })).sort((a, b) => b.each - a.each || b.n - a.n);
   }
   ```

   In `station-ui/src/lib/sessions.ts`, after the `dur` formatter, add:

   ```ts
   export const since: Fmt = (ms) => (!Number.isFinite(ms) || ms < 0 ? null : ms < 36e5 ? Math.max(1, Math.floor(ms / 6e4)) + ' 分'
     : ms < 864e5 ? Math.floor(ms / 36e5) + ' 小時' : Math.floor(ms / 864e5) + ' 天');
   ```

4. Run it and watch it pass: `cd station-ui && npx vitest run src/lib/sessions.test.ts`.

5. Commit: `feat: sessions lib states, KPIs and route groups`.

## Task 2: List.tsx 變成「停了沒收」卡

`List` 這一頁拿掉（舊網址 `#/list` 由 K 的 `parseRoute` 轉到 `sessions`）；檔案留下清掉的機制 `useClear`（行為不變：8 秒倒數、滑過停住、離開就送、一列 `/clear`、整批 `/clear-stale`），加上 `useStale` 與 `StaleCard`。卡片最多 5 列、停最久的在上，每列寫停了多久；12 小時內還有動作的列有自己的「仍然清掉」；沒有停了沒收時整張卡不畫。

**Files:**
- Modify: `station-ui/src/components/List.tsx` — 刪 `List` 頁與它的篩選、表格、分頁、registry 卡；留 `rowsOf`、`stateOf`、`isFresh`、`relLabel`、`whyWord`、`rowOutcome`、`staleOutcome`、`Cmd`、`useClear`；新 `HOME`、`useStale`、`StaleCard`
- Modify: `station-ui/src/components/List.css` — 整檔換成卡片列與 toast
- Read: `station-ui/src/components/Dash.tsx` — `ToolCard` 的 props（K 組）
- Read: `station-ui/src/lib/fetch.ts` — `postForm`、`Got`（`useClear` 已在用）
- Test: `station-ui/src/components/List.test.tsx`

**Interfaces:**
- Consumes: `ToolCard(p: { title: string; count?: number; more?: string; block: string; children: ReactNode; scroll?: boolean })`（K，`共用介面`）；`hrefOf('sessions' | 'session', …)`（K 的 `route.ts`，`PageKey` 有 `sessions`、`session`）；`since(ms) → string | null`（Task 1）
- Produces: `HOME = '#ss-f-st'`；`type Act = { cleared: Cleared; errors: ReadonlyMap<string, string>; offline: boolean; clear(keys: string[], force: boolean, bulk: boolean): void; toast: ReactNode }`；`type Stale = { stale: Row[]; old: Row[]; act: Act; plugin: string }`；`useStale(p: PageProps) → Stale`；`StaleCard(p: { s: Stale; now: number }) → JSX.Element | null`（`data-block="ss-stale"`，整批按鈕 `data-action="clear-stale"`）；toast 的 `data-block` 改成 `toast-undo`；`Row.key` 仍是 `id + '|' + root`

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

**Flows:** F3

1. Write the failing test. In `station-ui/src/components/List.test.tsx`:
   - line 3 becomes `import { HOME, StaleCard, relLabel, rowOutcome, rowsOf, staleOutcome, useStale, whyWord } from './List';`, and line 4 (`hrefOf`) is deleted;
   - lines 44-57 (the two helper tests on `viewOf` and `filterWords`) become the one test below;
   - lines 70-80 (fixtures through `ids`) become the fixtures below;
   - lines 82-211 (the whole `describe('List', …)` up to the 複製指令 test) become the `describe('Stale card', …)` below; the 複製指令 test (lines 212-225) moves inside it unchanged.

   In `station-ui/src/components/List.test.tsx`, in place of lines 44-57:

   ```tsx
   it('relLabel reads the way the mockup prints it', () => {
     expect([30e3, 3 * H, 50 * H, 8 * 24 * H].map((d) => relLabel(NOW - d, NOW))).toEqual(['剛剛', '3 小時前', '2 天前', '11-09']);
   });
   ```

   In `station-ui/src/components/List.test.tsx`, in place of lines 70-80:

   ```tsx
   const OK = { loading: false, hasData: true, error: null, readAt: NOW };
   const STALE = [ses('s-old1', { state: 'stale', updated: NOW - 30 * H }), ses('s-old2', { state: 'stale', updated: NOW - 20 * H, root: 'F:\\r2', project: 'eval' }), ses('s-new', { state: 'stale', updated: NOW - H })];
   const DATA = (sessions = [...STALE, ses('l1'), ses('d1', { state: 'down', updated: NOW - 5 * H })], over: Record<string, unknown> = {}) =>
     ({ serve: true, nonce: 'n1', plugin: 'P', sessions, ...over }) as unknown as PageProps['data'];
   const ROUTE = { page: 'sessions' as const, parts: [], query: new URLSearchParams() };
   // Sessions 頁的接法：卡、toast，與 HOME 那個狀態篩選。
   function Harness(p: PageProps) {
     const s = useStale(p);
     return <><select id={HOME.slice(1)} aria-label="狀態" /><StaleCard s={s} now={p.now} />{s.act.toast}</>;
   }
   function draw(over: Partial<PageProps> = {}) {
     const props: PageProps = { data: DATA(), load: OK, now: NOW, route: ROUTE, go: vi.fn(), reload: vi.fn(), openGate: vi.fn(), ...over };
     return { ...render(<Harness {...props} />), props };
   }
   const ids = (c: HTMLElement) => [...c.querySelectorAll('[data-block="ss-stale"] li[data-key]')].map((t) => t.getAttribute('data-key')!.split('|')[0]);
   ```

   In `station-ui/src/components/List.test.tsx`, in place of lines 82-211:

   ```tsx
   describe('Stale card', () => {
     it('lists the stopped sessions longest first with how long each stopped; the bulk button counts only the old ones', () => {
       const { container } = draw();
       expect(ids(container)).toEqual(['s-old1', 's-old2', 's-new']);
       expect([...container.querySelectorAll('.ss-row-v')].map((v) => v.textContent)).toEqual(['停了 1 天', '停了 20 小時', '停了 1 小時']);
       expect(container.querySelector('[data-action="clear-stale"]')!.textContent).toBe('清掉其中 2 個');
       const fresh = container.querySelector('li[data-key^="s-new"] [data-action="clear-row"]')!;
       expect([fresh.getAttribute('data-force'), fresh.textContent]).toEqual(['1', '仍然清掉「任務 s-new」']);
       expect(screen.getByText(/1 小時前還有動作/)).toBeTruthy();
     });
     it('no stale session draws no card at all', () => {
       const { container } = draw({ data: DATA([ses('l1')]) });
       expect(container.querySelector('[data-block="ss-stale"]')).toBeNull();
     });
     it('more than five draws the five longest stopped and says how many wait behind them', () => {
       const many = Array.from({ length: 7 }, (_, i) => ses('s' + i, { state: 'stale', updated: NOW - (20 + i) * H }));
       const { container } = draw({ data: DATA(many) });
       expect(ids(container)).toEqual(['s6', 's5', 's4', 's3', 's2']);
       expect(container.querySelector('.ss-more')!.textContent).toContain('其餘 2 個');
       expect(container.querySelector('[data-action="clear-stale"]')!.textContent).toBe('清掉這 7 個');
     });
     it('clear takes the old rows off the card at once and leaves the fresh one', () => {
       const { container } = draw();
       fireEvent.click(container.querySelector('[data-action="clear-stale"]')!);
       expect(ids(container)).toEqual(['s-new']);
     });
     it('a page saved to disk cannot post: the clear buttons are disabled and the terminal command is offered', () => {
       const { container } = draw({ data: DATA(undefined, { serve: false }) });
       expect((container.querySelector('[data-action="clear-stale"]') as HTMLButtonElement).disabled).toBe(true);
       const row = container.querySelector('li[data-key^="s-new"] [data-action="clear-row"]') as HTMLButtonElement;
       expect(row.disabled).toBe(true);
       fireEvent.click(row);
       expect([ids(container), container.querySelector('[data-block="toast-undo"]')]).toEqual([['s-old1', 's-old2', 's-new'], null]);
       expect(container.textContent).toContain('node P/scripts/task.js clear <id> --root "<registry>"');
     });
   ```

   Then in `describe('List clear', …)` (old lines 228-401), make exactly these changes:
   - every `'[data-action="clear"]'` becomes `'[data-action="clear-stale"]'`; `'[data-block="list-undo"]'` becomes `'[data-block="toast-undo"]'`; every `tr[data-key^=` becomes `li[data-key^=`; every `ids(container, 'list-stale')` becomes `ids(container)`;
   - the expected stale order `['s-new', 's-old2', 's-old1']` (復原清除 test, no-answer test) becomes `['s-old1', 's-old2', 's-new']`, and `['s-old2', 's-old1']` (仍然清掉 test) becomes `['s-old1', 's-old2']`;
   - delete the test `a filtered bulk clear posts each row…` and the test `a cleared row leaves the compare tray`;
   - in `closing the toast mid-countdown…`, `rowBtn(container, 's-old1')` becomes `rowBtn(container, 's-new')`, `[['/clear', 's-old1']]` becomes `[['/clear', 's-new']]`, and `'list-q'` becomes `HOME.slice(1)`;
   - in the 502 test, the last-but-one `expect` becomes `expect([ids(container), container.querySelector('[data-block="ss-stale"] [data-key^="s-old2"]')]).toEqual([['s-old1', 's-new'], null]);`;
   - the focus test and the gone-row test become the two below.

   In `station-ui/src/components/List.test.tsx`, in place of the focus test and the `a row gone from the data…` test:

   ```tsx
   it('clear moves focus to the next clear button, or to 復原清除 when none is left; undo puts it back on 清掉', async () => {
     vi.useFakeTimers();
     const a = draw();
     bulk(a.container);
     expect(document.activeElement).toBe(rowBtn(a.container, 's-new'));
     fireEvent.click(screen.getByRole('button', { name: '復原清除' }));
     expect(document.activeElement).toBe(a.container.querySelector('[data-action="clear-stale"]'));
     a.unmount();
     const b = draw({ data: DATA([STALE[0], ses('l1')]) });
     bulk(b.container);
     expect(document.activeElement).toBe(screen.getByRole('button', { name: '復原清除' }));
   });
   it('a row gone from the data before the send posts nothing and never says it was sent', async () => {
     vi.useFakeTimers();
     const { container, rerender, props } = draw({ data: DATA([STALE[0], STALE[2], ses('l1')]) });
     bulk(container);
     rerender(<Harness {...props} data={DATA([STALE[2], ses('l1')])} />);
     await tick(8);
     expect(calls).toEqual([]);
     expect(toast(container)!.textContent).not.toMatch(/一次|已送給/);
   });
   ```

2. Run it and watch it fail: `cd station-ui && npx vitest run src/components/List.test.tsx` — `useStale`, `StaleCard`, `HOME` are not exported.

3. Write the implementation. In `station-ui/src/components/List.tsx`, keep verbatim: lines 32-50 (`Raw` … `stateOf`), 96-100 (`pad`, `dateLabel`), 102-137 (`relLabel` … `staleOutcome`), 144-145 (`CODE`, `nameOf`), 152-164 (`Cmd`), 361-467 (`Job` … `useClear`). Delete everything else. Lines 1-31 become:

   ```tsx
   // station-ui/src/components/List.tsx — Sessions 頁的「停了沒收」卡（mockup-sessions.html ss-stale）與清掉的機制：清掉不跳確認框，
   // 列先移走，UNDO_S 秒內可復原，之後才 POST（一列 /clear，整批每個 registry 一次 /clear-stale）。舊的全部清單併進 Sessions（F3、F4）。
   import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
   import { CircleCheck, Hourglass, Trash2, X } from 'lucide-react';
   import { postForm } from '@/lib/fetch';
   import { Button } from '@/components/ui/button';
   import { ToolCard } from '@/components/Dash';
   import { hrefOf } from '@/lib/route';
   import { since } from '@/lib/sessions';
   import type { PageProps } from '@/lib/route';
   import type { Session } from '@/lib/model.js';
   import type { Got } from '@/lib/fetch';
   import './List.css';

   export const FRESH_MS = 12 * 3600e3; // lib/registry.js:24 STALE_MS
   export const UNDO_S = 8;
   /** 清掉之後焦點沒有別處可去時，回到清單的狀態篩選（Sessions.tsx 的 Pick id）。 */
   export const HOME = '#ss-f-st';
   type St = 'live' | 'stale' | 'down';
   export type Row = {
     key: string; id: string; root: string; reg: string; task: string; stage: string | null; step: number; steps: number;
     burn: number | null; usd: number; state: St; started: number; updated: number; hasDetail: boolean; ask: string; running: number | null;
   };
   /** 按了清掉、station 還沒回報的列：只把 stale 蓋成 down；資料一說 live 或 down 就照資料。 */
   export type Cleared = ReadonlySet<string>;
   export type Act = { cleared: Cleared; errors: ReadonlyMap<string, string>; offline: boolean; clear(keys: string[], force: boolean, bulk: boolean): void; toast: ReactNode };
   ```

   In `station-ui/src/components/List.tsx`, inside `useClear` (kept lines 361-467) change these lines and nothing else:

   ```tsx
   const T = '[data-block="ss-stale"] ';
   ```

   In `station-ui/src/components/List.tsx`, the `focusTo.current = …` line in `clear` becomes:

   ```tsx
       focusTo.current = () => find(`${T}[data-action="clear-stale"], ${T}[data-action="clear-row"]`) ?? find('[data-block="toast-undo"] [data-action="undo"]');
   ```

   In `station-ui/src/components/List.tsx`, the two `focusTo.current = …` lines in `undo` and the one in `dismiss` become:

   ```tsx
       focusTo.current = () => [...document.querySelectorAll(T + 'li[data-key]')].find((t) => t.getAttribute('data-key') === j.keys[0])?.querySelector<HTMLElement>('[data-action="clear-row"]')
         ?? find(T + '[data-action="clear-stale"]') ?? find(HOME);
     };
     const dismiss = () => { if (job.current) commit(); setNote(null); focusTo.current = () => find(HOME); };
   ```

   and in the toast JSX `data-block="list-undo"` becomes `data-block="toast-undo"`.

   In `station-ui/src/components/List.tsx`, append after `useClear`:

   ```tsx
   export type Stale = { stale: Row[]; old: Row[]; act: Act; plugin: string };

   /** Sessions 頁握著清掉的狀態：要你做的事、KPI、清單與這張卡照同一份 cleared 算，按下清掉四處一起變。 */
   export function useStale(p: PageProps): Stale {
     const rows = useMemo(() => rowsOf(p.data?.sessions ?? []), [p.data]);
     const act = useClear(rows, p, () => {});
     const stale = rows.filter((r) => stateOf(r, act.cleared) === 'stale')
       .sort((a, b) => Number(act.errors.has(b.key)) - Number(act.errors.has(a.key)) || a.updated - b.updated);
     const plugin = typeof p.data?.plugin === 'string' ? p.data.plugin : '<plugin>';
     return { stale, old: stale.filter((r) => !isFresh(r, p.now)), act, plugin };
   }

   /** 停了沒收卡：最多 5 列，停最久的在上；一個都沒有就整張不畫（F3 done when：群組消失）。 */
   export function StaleCard({ s, now }: { s: Stale; now: number }) {
     const { stale, old, act, plugin } = s;
     if (!stale.length) return null;
     const nf = stale.length - old.length;
     return (
       <ToolCard title="停了沒收" count={stale.length} more={hrefOf('sessions') + '?st=stop'} block="ss-stale">
         <ul className="ss-rows" aria-label="停了沒收的 session：登記還開著，卻找不到在跑的 Claude Code；停最久的在最上面">
           {stale.slice(0, 5).map((r) => {
             const fresh = isFresh(r, now), err = act.errors.get(r.key), fr = 'fr-' + r.id;
             return (
               <li key={r.key} className="ss-row" data-key={r.key}>
                 <Hourglass className="ss-row-ic" aria-hidden="true" />
                 <span className="ss-row-main">
                   <a className={'ss-row-t' + (r.task ? '' : ' ssv-un')} href={hrefOf('session', r.id)} dir="auto">{r.task || '未命名 session'}</a>
                   <span className="ss-row-meta" dir="auto">{r.reg}{r.stage ? ` · ${r.stage}${r.steps ? ` ${r.step}/${r.steps}` : ''}` : ''}</span>
                   {fresh && <span className="ls-fresh" id={fr}>{relLabel(r.updated, now)}還有動作。確定那個 Claude Code 已經關了，再按「仍然清掉」。</span>}
                   {err && <span className="ls-err" role="alert">{err}</span>}
                 </span>
                 <span className="ss-row-v"><span className="sr-only">停了 </span>{since(now - r.updated) ?? '—'}</span>
                 {fresh && (
                   <Button variant="outline" size="sm" data-action="clear-row" data-force="1" aria-describedby={fr} disabled={act.offline}
                     onClick={() => act.clear([r.key], true, false)}>仍然清掉<span className="sr-only">{nameOf(r)}</span></Button>
                 )}
               </li>
             );
           })}
         </ul>
         {stale.length > 5 && <p className="ss-more">先列停最久的 5 個；清掉後其餘 {stale.length - 5} 個會補上來。</p>}
         <div className="ss-stale-f">
           {old.length > 0 && (
             <Button data-action="clear-stale" disabled={act.offline} aria-describedby={act.offline ? 'ro-why' : undefined}
               onClick={() => act.clear(old.map((r) => r.key), false, true)}><Trash2 aria-hidden="true" />{(nf ? '清掉其中 ' : '清掉這 ') + old.length + ' 個'}</Button>
           )}
           {act.offline && <><p className="m-0" id="ro-why">這一頁是存成檔案的副本，送不出清除。到終端機一個一個清：</p><Cmd text={`node ${plugin}/scripts/task.js clear <id> --root "<registry>"`} /></>}
         </div>
       </ToolCard>
     );
   }
   ```

   In `station-ui/src/components/List.css`, replace the whole file with:

   ```css
   /* station-ui/src/components/List.css — Sessions 頁「停了沒收」卡與清掉的 toast（mockup-sessions.html ss-stale、toast-undo）。類名 ss-row／ls-：各頁 CSS 打成同一支 app.css，不跟別頁撞。 */
   .ss-rows { display: flex; flex-direction: column; margin: 0; padding: 0; list-style: none; }
   .ss-row { display: grid; grid-template-columns: 16px minmax(0, 1fr) auto; align-items: start; gap: 4px 8px; padding-block: 8px; border-block-end: 1px solid var(--border); font-size: 13px; line-height: 1.5; }
   .ss-row:last-child { border-block-end: 0; }
   .ss-row > [data-action="clear-row"] { grid-column: 2 / -1; justify-self: start; }
   .ss-row-ic { inline-size: 16px; block-size: 16px; margin-block-start: 2px; color: var(--sd-warn); }
   .ss-row-main { display: flex; flex-direction: column; gap: 4px; min-inline-size: 0; }
   .ss-row-t { color: var(--foreground); font-weight: 500; overflow-wrap: anywhere; text-underline-offset: 4px; }
   .ss-row-t:hover { text-decoration: underline; }
   .ss-row-t:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
   .ss-row-meta { font-size: 12px; color: var(--muted-foreground); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
   .ss-row-v { font-size: 12px; color: var(--sd-muted-ink); white-space: nowrap; font-variant-numeric: tabular-nums; }
   .ss-more { margin: 8px 0 0; font-size: 12px; color: var(--muted-foreground); }
   .ss-stale-f { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding-block-start: 16px; }
   .ls-fresh { max-inline-size: 60ch; font-size: 12px; line-height: 1.5; color: var(--sd-warn); }
   .ls-err { max-inline-size: 65ch; padding: 4px 8px; font-size: 12px; background: color-mix(in oklch, var(--destructive) 6%, transparent); }
   .ls-toast { position: fixed; inset-block-end: 24px; inset-inline-end: 24px; z-index: 40; display: flex; align-items: center; gap: 8px 16px; max-inline-size: min(36rem, calc(100vw - 32px)); padding-block: 8px; padding-inline: 16px 8px; border: 1px solid var(--border); border-radius: 10px; background: var(--popover); color: var(--popover-foreground); box-shadow: 0 4px 12px color-mix(in oklch, var(--foreground) 12%, transparent); animation: ls-in 180ms ease-out; }
   .ls-toast[data-state="error"] { border-color: color-mix(in oklch, var(--destructive) 50%, var(--border)); }
   @keyframes ls-in { from { opacity: 0; translate: 0 8px; } }
   @media (pointer: coarse) { .ss-row-t { display: flex; align-items: center; min-block-size: 44px; } }
   @media (max-width: 639px) { .ls-toast { inset-block-end: 16px; } }
   @media (prefers-reduced-motion: reduce) { .ls-toast { animation: none; } }
   ```

4. Run it and watch it pass: `cd station-ui && npx vitest run src/components/List.test.tsx`, then `npm run check` — the one error allowed is `App.tsx` importing `List`; K Task 3 drops that import after this group, so do not stop and do not edit `App.tsx`.

5. Commit: `feat: stale sessions card replaces the full list page`.

## Task 3: Sessions 頁 — 要你做的事、KPI、清單卡內比較、側欄

`Sessions.tsx` 換成 mockup 的版型：`AskBanner`、四格 `KpiTile`、`ToolCard` 的「最近的 session」（狀態／專案／期間三個篩選，期間預設近 7 天；勾 2–3 個按「比較」，同一張卡換成並排表，「回到清單」換回來）、側欄 `StaleCard` 與「哪種做法比較貴」。舊的現在列、四格期間、右邊比較托盤拿掉。

**Files:**
- Modify: `station-ui/src/components/Sessions.tsx` — 刪 `NowStrip`、`Periods`、`Picks`、`CompareTray`；換 `Pick`、`Row`、`whyEmpty`、`SessionList`（→ `ListCard`）、`Sessions`；新 `CmpView`、`RoutesCard`
- Modify: `station-ui/src/components/Sessions.css` — 刪現在列、期間格、托盤的規則；加 `ss-` 版型
- Modify: `station-ui/src/lib/sessions.ts` — `FRESH.d` 改 `'7'`；刪 `nowCounts`
- Read: `station-ui/src/components/Dash.tsx` — `AskBanner`、`KpiTile`、`ToolCard`、`SegTabs`（K）
- Read: `station-ui/src/components/GateDrawer.tsx` — `useNarrow` 的 `matchMedia` 寫法（本組的 `usePhone` 照抄）
- Read: `station-ui/src/components/BlockState.tsx` — `BlockState`、`Missing`
- Read: `station-ui/src/lib/route.ts` — `PageProps`、`hrefOf`（K 改過的 `PageKey`）
- Test: `station-ui/src/components/Sessions.test.tsx`
- Test: `station-ui/src/lib/sessions.test.ts`

**Interfaces:**
- Consumes: `AskBanner(p: { items: { text: string; href?: string; action?: string }[]; empty?: string })`、`KpiTile(p: { label: string; value: string; sub?: string; tone?: 'ok' | 'warn' | 'bad'; emphasis?: boolean; spark?: number[] })`、`ToolCard(p: { title: string; count?: number; more?: string; block: string; children: ReactNode; scroll?: boolean })`、`SegTabs(p: { tabs: { key: string; label: string; count?: number }[]; active: string; onPick(key: string): void; block: string })`（K）；station data `series`、`sessions[].account`（H2）；Task 1 的 `Need`、`NEED_WORD`、`DAYS`、`needOf`、`kpisOf`、`routesOf`、`since`、`Series`、`RouteRow`、`itemsOf('st', …)`；Task 2 的 `useStale(p: PageProps) → Stale`、`StaleCard(p: { s: Stale; now: number })`、`HOME = '#ss-f-st'`
- Produces: `export function Sessions(p: PageProps)`（名字不變，K 的 `App.tsx` 照舊把 `sessions` 指到它）；頁上的 `data-block`：`sessions-page`、`ss-need`、`ss-kpi`、`ss-list`、`ss-stale`、`ss-routes`、`ss-tabs`（手機分頁）；`data-pane`：`list`、`stale`、`routes`；`data-action`：`compare`、`compare-back`、`untick-all`、`clear-stale`

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

**Flows:** F3, F4

1. Write the failing test. In `station-ui/src/lib/sessions.test.ts`, in the test `periods count by last move; the list keeps the 30 days, sorts and filters`, the three `view(all, …)` list expectations become (the list now keeps 7 days):

   ```ts
       expect(v.list.map((s) => s.id)).toEqual(['id0', 'id3']);
       expect(view(all, { ...FRESH, sort: 'usd' }, NOW).list.map((s) => s.id)).toEqual(['id3', 'id0']);
       expect(view(all, { ...FRESH, p: 'r/Trovara' }, NOW).list.map((s) => s.id)).toEqual(['id3']);
   ```

   In `station-ui/src/components/Sessions.test.tsx`, replace the whole file with:

   ```tsx
   import { fireEvent, render, screen, within } from '@testing-library/react';
   import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
   import { readFileSync } from 'node:fs';
   import { resolve } from 'node:path';
   import { Sessions } from './Sessions';
   import type { PageProps } from '@/lib/route';

   // vitest blanks every .css import, so the stylesheet is read from disk.
   const css = readFileSync(resolve(__dirname, 'Sessions.css'), 'utf8');
   // 清掉在 8 秒後或卸載時才 POST；這裡的 station 一律回成功。
   beforeEach(() => { vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, text: async () => '{"cleared":1,"refused":[]}' }) as unknown as Response)); });
   afterEach(() => { vi.unstubAllGlobals(); });

   const NOW = new Date(2026, 10, 17, 12, 0, 0).getTime();
   const H = 36e5;
   const OK = { loading: false, hasData: true, error: null, readAt: NOW };
   const mk = (i: number, over: Record<string, unknown> = {}) => ({
     id: 'sess' + String(i).padStart(4, '0') + '-x', root: 'r', task: '任務 ' + i,
     project: i % 2 ? 'Trovara' : 'fankeel', pkey: i % 2 ? 'r/Trovara' : 'r/fankeel', state: 'down', stage: 'land',
     route: ['survey', 'plan', 'land'], updated: NOW - i * H, started: NOW - i * H - 6e5,
     usd: i + 1, agentUsd: 0, agents: 2, requests: 5, clock: 6e5, hasDetail: true, ...over,
   });
   // 十個走到 land，兩個停了沒收超過 12 小時（整批清得掉）。
   const TWELVE = Array.from({ length: 12 }, (_, i) => mk(i, i < 10 ? {} : { state: 'stale', stage: 'build', updated: NOW - (20 + i) * H, started: NOW - (20 + i) * H - 6e5 }));
   function propsOf(sessions: unknown[], over: Record<string, unknown> = {}, query = '') {
     return {
       data: { sessions, serve: true, nonce: 'n1', plugin: 'P' }, load: OK, now: NOW,
       route: { page: 'sessions', parts: [], query: new URLSearchParams(query) },
       go: vi.fn(), reload: vi.fn(), openGate: vi.fn(), ...over,
     } as unknown as PageProps;
   }
   const draw = (sessions: unknown[] = TWELVE, over: Record<string, unknown> = {}, query = '') => render(<Sessions {...propsOf(sessions, over, query)} />);
   const rows = (c: HTMLElement) => [...c.querySelectorAll('[data-block="ss-list"] tbody tr[data-row]')].map((r) => r.getAttribute('data-row'));
   const block = (c: HTMLElement, b: string) => c.querySelector(`[data-block="${b}"]`);
   const tick = (c: HTMLElement, i: number) => fireEvent.click(c.querySelector(`[data-tick="sess${String(i).padStart(4, '0')}-x"]`)!);
   const cmp = (c: HTMLElement) => c.querySelector('[data-block="ss-list"] [data-action="compare"]') as HTMLButtonElement;

   describe('Sessions', () => {
     it('opens on what needs you, four KPI tiles, and ten rows a page of the last 7 days', () => {
       const { container } = draw();
       expect(block(container, 'ss-need')!.textContent).toContain('2 個 session 停了沒收');
       const kpi = block(container, 'ss-kpi')!.textContent;
       for (const w of ['近 7 天', '停了沒收', '近 7 天花費', '近 30 天每件落地']) expect(kpi).toContain(w);
       expect((screen.getByLabelText('期間') as HTMLSelectElement).value).toBe('7');
       expect(rows(container)).toHaveLength(10);
       expect(container.querySelector('[data-block="ss-list"] nav')?.textContent).toContain('第 1–10 筆，共 12 筆');
       fireEvent.click(screen.getByRole('button', { name: '第 2 頁' }));
       expect(rows(container)).toEqual(['sess0010-x', 'sess0011-x']);
     });
     it('a row reads its state, project and stop; sorting by cost flips on a second press', () => {
       const { container } = draw();
       const first = container.querySelector('[data-row="sess0000-x"]')!;
       expect(first.getAttribute('data-need')).toBe('land');
       expect(first.textContent).toContain('走到 land：任務 0');
       expect(first.textContent).toContain('land3/3');
       fireEvent.click(screen.getByRole('button', { name: '花費' }));
       expect(rows(container)[0]).toBe('sess0011-x');
       fireEvent.click(screen.getByRole('button', { name: '花費' }));
       expect(rows(container)[0]).toBe('sess0000-x');
     });
     it('?st=stop opens on the stale rows; the state filter counts each kind; an empty match names the filters', () => {
       const { container } = draw(TWELVE, {}, 'st=stop');
       expect(rows(container)).toEqual(['sess0010-x', 'sess0011-x']);
       const sel = screen.getByLabelText('狀態') as HTMLSelectElement;
       expect([...sel.options].map((o) => o.textContent)).toEqual(['全部狀態（12）', '在跑（0）', '等你回答（0）', '停了沒收（2）', '走到 land（10）', '已結束，沒走完（0）']);
       fireEvent.change(sel, { target: { value: 'run' } });
       const cell = container.querySelector('[data-block="ss-list"] td[colspan="6"]')!;
       expect(cell.textContent).toContain('沒有 session 符合「在跑、近 7 天」');
       fireEvent.click(cell.querySelector('button')!);
       expect(rows(container)).toHaveLength(10);
     });
     it('the project filter counts each project and keeps only its rows', () => {
       const { container } = draw();
       const sel = screen.getByLabelText('專案') as HTMLSelectElement;
       expect([...sel.options].map((o) => o.textContent)).toEqual(['全部專案（12）', 'fankeel（6）', 'Trovara（6）']);
       fireEvent.change(sel, { target: { value: 'r/Trovara' } });
       expect(rows(container)).toHaveLength(6);
     });
     it('a row with no transcript cannot be ticked, and a fourth tick is refused with the reason', () => {
       const { container } = draw([mk(0), mk(1), mk(2), mk(3), mk(4, { hasDetail: false })]);
       const box = (i: number) => container.querySelector(`[data-tick="sess000${i}-x"]`) as HTMLInputElement;
       expect(box(4).disabled).toBe(true);
       expect(box(4).getAttribute('aria-label')).toContain('沒有 transcript');
       [0, 1, 2].forEach((i) => fireEvent.click(box(i)));
       expect(box(3).disabled).toBe(true);
       expect(box(3).getAttribute('aria-label')).toContain('最多比 3 個');
     });
     it('F4: two ticks enable 比較; it lays them side by side in the same card, and 回到清單 brings the list back', () => {
       const { container } = draw([mk(0), mk(1), mk(2)]);
       expect(cmp(container).disabled).toBe(true);
       tick(container, 0);
       tick(container, 1);
       expect(cmp(container).textContent).toBe('比較 2 個');
       fireEvent.click(cmp(container));
       const card = block(container, 'ss-list')!;
       expect(card.textContent).toContain('比較 2 個 session');
       expect(card.querySelectorAll('table.ssv-cmp thead th[scope="col"]')).toHaveLength(3);
       expect(document.activeElement?.getAttribute('data-action')).toBe('compare-back');
       fireEvent.click(screen.getByRole('button', { name: '回到清單' }));
       expect(rows(container)).toHaveLength(3);
       expect(document.activeElement).toBe(cmp(container));
     });
     it('拿掉 down to one closes the compare and keeps the other tick', () => {
       const { container } = draw([mk(0), mk(1), mk(2)]);
       tick(container, 0);
       tick(container, 1);
       fireEvent.click(cmp(container));
       fireEvent.click(screen.getByRole('button', { name: '拿掉「任務 0」' }));
       expect(container.querySelector('table.ssv-cmp')).toBeNull();
       expect([...container.querySelectorAll('[data-tick]:checked')].map((b) => b.getAttribute('data-tick'))).toEqual(['sess0001-x']);
     });
     it('F3: 清掉這 2 個 takes the stale card away, the banner says nothing waits, the rows read done, and 復原清除 puts them back', () => {
       const { container } = draw();
       fireEvent.click(screen.getByRole('button', { name: '清掉這 2 個' }));
       expect(block(container, 'ss-stale')).toBeNull();
       expect(block(container, 'ss-need')!.textContent).toContain('沒有要你處理的');
       fireEvent.click(screen.getByRole('button', { name: '第 2 頁' }));
       expect(container.querySelector('[data-row="sess0010-x"]')!.getAttribute('data-need')).toBe('done');
       fireEvent.click(screen.getByRole('button', { name: '復原清除' }));
       expect(block(container, 'ss-stale')!.textContent).toContain('停了沒收');
       expect(block(container, 'ss-need')!.textContent).toContain('2 個 session 停了沒收');
     });
     it('哪種做法比較貴 groups the 30-day landings by route, the dearer median first', () => {
       const full = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
       const { container } = draw([mk(0, { usd: 2 }), mk(1, { usd: 6 }), mk(2, { usd: 9, route: full })]);
       const trs = [...block(container, 'ss-routes')!.querySelectorAll('tbody tr')];
       expect(trs.map((t) => t.querySelector('[role="img"]')!.getAttribute('aria-label'))).toEqual(['走過 7 站：survey、design、plan、build、verify、audit、land', '走過 3 站：survey、plan、land']);
       expect(trs.map((t) => [...t.querySelectorAll('.ssv-num')].map((d) => d.textContent))).toEqual([['$9.00', '1'], ['$4.00', '2']]);
     });
     it('no session at all: the list says how to start one, no stale card, and the routes card says none has landed', () => {
       const { container } = draw([]);
       expect(container.querySelector('[data-block="ss-list"] td[colspan="6"]')!.textContent).toContain('還沒有任何 session');
       expect(block(container, 'ss-stale')).toBeNull();
       expect(block(container, 'ss-routes')!.textContent).toContain('近 30 天還沒有任務走到 land');
     });
     it('before the first read the list draws loading', () => {
       const { container } = draw([], { data: null, load: { loading: true, hasData: false, error: null, readAt: null } });
       expect(container.querySelector('[data-block="ss-list"] [data-state="loading"]')).not.toBeNull();
     });
     it('a poll that swaps data keeps the filter and the ticks, and drops a tick whose session left', () => {
       const box = (c: HTMLElement, i: number) => c.querySelector(`[data-tick="sess000${i}-x"]`) as HTMLInputElement;
       const { container, rerender } = draw([mk(0), mk(1), mk(2), mk(4), mk(6)]);
       fireEvent.change(screen.getByLabelText('專案'), { target: { value: 'r/fankeel' } });
       [0, 2, 4].forEach((i) => fireEvent.click(box(container, i)));
       expect(box(container, 6).disabled).toBe(true);
       rerender(<Sessions {...propsOf([mk(0), mk(1), mk(4), mk(6), mk(8)])} />);
       expect(rows(container)).toEqual(['sess0000-x', 'sess0004-x', 'sess0006-x', 'sess0008-x']);
       expect(box(container, 0).checked).toBe(true);
       expect(container.querySelectorAll('tr.is-on')).toHaveLength(2);
       expect(box(container, 6).disabled).toBe(false);
     });
     it('at 412px ss-tabs switches the three cards, one shown at a time; the others carry hidden', () => {
       vi.stubGlobal('innerWidth', 412);
       vi.stubGlobal('matchMedia', (q: string) => ({ matches: q === '(max-width: 640px)', media: q, onchange: null, addEventListener() {}, removeEventListener() {} }));
       const { container } = draw();
       const shown = () => ['list', 'stale', 'routes'].map((k) => !(container.querySelector(`[data-pane="${k}"]`) as HTMLElement).hidden);
       const tabs = block(container, 'ss-tabs') as HTMLElement;
       expect(shown()).toEqual([true, false, false]);
       fireEvent.click(within(tabs).getByRole('tab', { name: /停了/ }));
       expect(shown()).toEqual([false, true, false]);
       fireEvent.click(within(tabs).getByRole('tab', { name: /做法/ }));
       expect(shown()).toEqual([false, false, true]);
     });
     it('on a desktop no card is hidden', () => {
       const { container } = draw();
       expect([...container.querySelectorAll('[data-pane]')].map((d) => (d as HTMLElement).hidden)).toEqual([false, false, false]);
     });
     it('styles: no sideways page scroll, coarse 44px targets, the side column folds under 1360px', () => {
       expect(css).not.toMatch(/overflow-x/);
       const coarse = css.slice(css.indexOf('@media (pointer: coarse)'));
       expect(coarse.slice(0, coarse.indexOf('\n'))).toContain('44px');
       expect(css).toMatch(/@media \(max-width: 1359px\) \{ \.ss-grid \{ grid-template-columns: minmax\(0, 1fr\)/);
       const { container } = draw();
       expect(container.querySelector('[data-block="ss-list"] table')?.parentElement?.className).toBe('sd-scroll');
     });
   });
   ```

2. Run it and watch it fail: `cd station-ui && npx vitest run src/components/Sessions.test.tsx src/lib/sessions.test.ts`.

3. Write the implementation. In `station-ui/src/lib/sessions.ts`, `FRESH`'s `d: '30'` becomes `d: '7'`, and the `nowCounts` function is deleted.

   In `station-ui/src/components/Sessions.tsx`, keep verbatim: line 14 (`titleOf`), 16-35 (`Mid`, `Result`, `Sub`), 37-40 (`Quota`), 90 (`type SetQ`), 106-115 (`Th`), 141-155 (`Pager`), 219-281 (`Cells`, `Head`, `CmpTable`). Delete everything else. Lines 1-12 become:

   ```tsx
   // station-ui/src/components/Sessions.tsx — Sessions（mockup-sessions.html）：舊的「最近」與「全部清單」併成一頁（F3、F4）。
   // 要你做的事、四格 KPI，「最近的 session」卡（篩選、十筆一頁、勾 2–3 個在同一張卡裡並排比較），側欄停了沒收與哪種做法比較貴。
   // 篩選、勾選與比較留在元件裡，3 秒一次的輪詢換 data 時不會丟；不在資料裡的 id 會被濾掉。
   import { useEffect, useMemo, useRef, useState } from 'react';
   import { Activity, ArrowLeft, Check, ChevronDown, ChevronUp, CircleStop, Columns2, Hourglass, Pause, RotateCcw, X } from 'lucide-react';
   import { Button } from '@/components/ui/button';
   import { BlockState, Missing } from '@/components/BlockState';
   import { AskBanner, KpiTile, SegTabs, ToolCard } from '@/components/Dash';
   import { StaleCard, useStale } from '@/components/List';
   import { hrefOf } from '@/lib/route';
   import type { PageProps } from '@/lib/route';
   import { DAYS, FRESH, NEED_WORD, PER, PLABEL, QUOTA_TITLE, ROUTE, SORTS, compareOf, costOf, int, itemsOf, kpisOf, lastOf, midSplit, money, needOf, pageOf, pagesShown, placeOf, quotaParts, routesOf, since, startOf, view, when } from '@/lib/sessions';
   import type { Account, Item, Line, Need, Query, RouteRow, Sess, Series, SortKey } from '@/lib/sessions';
   import './Sessions.css';
   ```

   In `station-ui/src/components/Sessions.tsx`, after `type SetQ`, add:

   ```tsx
   function Pick({ id, label, k, q, set, items }: { id: string; label: string; k: 'st' | 'p' | 'd'; q: Query; set: SetQ; items: Item[] }) {
     return (
       <span className="ssv-sel relative flex min-w-0">
         <label htmlFor={id} className="sr-only">{label}</label>
         <select id={id} data-filter={k} value={q[k]} onChange={(e) => set({ [k]: e.target.value } as Partial<Query>)}>
           {items.map((it) => <option key={it.v} value={it.v}>{it.n < 0 ? it.label : `${it.label}（${int(it.n)}）`}</option>)}
         </select>
         <ChevronDown className="ssv-sel-ic" aria-hidden="true" />
       </span>
     );
   }
   const PERIOD_ITEMS: Item[] = DAYS.map((d) => ({ v: d, label: PLABEL[d], n: -1 }));
   const NEED_ICON: Record<Need, typeof Activity> = { run: Activity, wait: Pause, stop: Hourglass, land: Check, done: CircleStop };

   function Row({ s, picked, onTick, accounts }: { s: Sess; picked: string[]; onTick(id: string): void; accounts: Account[] }) {
     const on = picked.includes(s.id), full = picked.length >= 3 && !on;
     const why = !s.hasDetail ? '沒有 transcript，不能比較' : full ? '最多比 3 個，先取消一個' : '';
     const need = needOf(s), Icon = NEED_ICON[need], p = placeOf(s), c = money(costOf(s));
     return (
       <tr data-row={s.id} data-need={need} className={on ? 'is-on' : undefined}>
         <td className="ssv-c-ck">
           <label className="ssv-ck" title={why || undefined}>
             <input type="checkbox" data-tick={s.id} checked={on} disabled={Boolean(why)} onChange={() => onTick(s.id)}
               aria-label={'勾選「' + (s.task || '未命名 ' + s.id.slice(0, 8)) + '」來比較' + (why ? '：' + why : '')} />
           </label>
         </td>
         <td className="min-w-0">
           <span className="ss-tk">
             <span className="ss-st" title={NEED_WORD[need]}><Icon className="size-4" aria-hidden="true" /><span className="sr-only">{NEED_WORD[need]}：</span></span>
             <a className={'ssv-task' + (s.task ? '' : ' ssv-un')} href={hrefOf('session', s.id)} dir="auto">{titleOf(s)}</a>
           </span>
         </td>
         <td className="ss-proj"><Mid text={s.project || s.pkey || ''} /></td>
         <td>{p ? <span className="ss-at"><span className="font-mono">{p.stage}</span><span className="tabular-nums">{p.at}/{p.of}</span></span> : <Missing />}</td>
         <td className="ssv-num">{c ? <span className="block font-medium tabular-nums">{c}</span> : <Missing />}<Quota s={s} accounts={accounts} /></td>
         <td className="ssv-num ssv-c-at tabular-nums">{when(lastOf(s)) ?? <Missing />}</td>
       </tr>
     );
   }
   ```

   In `station-ui/src/components/Sessions.tsx`, after `Pager`, add:

   ```tsx
   // Every condition that can empty the list, the period included: with no filter set it is the period alone.
   function whyEmpty(all: Sess[], q: Query): string {
     const proj = q.p ? all.find((s) => s.pkey === q.p)?.project || q.p : '';
     return [q.st ? NEED_WORD[q.st] : '', proj, q.d ? PLABEL[q.d] : ''].filter(Boolean).join('、');
   }

   type ListProps = { all: Sess[]; list: Sess[]; q: Query; set: SetQ; picked: string[]; onTick(id: string): void; accounts: Account[]; load: PageProps['load']; now: number; onCompare(): void; onUntickAll(): void };

   function ListCard({ all, list, q, set, picked, onTick, accounts, load, now, onCompare, onUntickAll }: ListProps) {
     const page = pageOf(list, q.pg), n = picked.length;
     const onSort = (k: SortKey) => set(k === q.sort ? { dir: q.dir < 0 ? 1 : -1 } : { sort: k, dir: -1 });
     const say = !n ? '勾 2–3 個來比較（灰掉的沒有 transcript）' : n < 2 ? '已勾 1 個，再勾一個才能比較' : '已勾 ' + n + ' 個';
     return (
       <>
         {load.hasData && (
           <div className="ss-filters" role="group" aria-label="篩選 session">
             <Pick id="ss-f-st" label="狀態" k="st" q={q} set={set} items={itemsOf('st', all, q, now)} />
             <Pick id="ss-f-p" label="專案" k="p" q={q} set={set} items={itemsOf('p', all, q, now)} />
             <Pick id="ss-f-d" label="期間" k="d" q={q} set={set} items={PERIOD_ITEMS} />
           </div>
         )}
         <BlockState load={load} empty={false} emptyText="">
           <div className="sd-scroll">
             <table className="ssv-list">
               <caption className="sr-only">最近的 session，{SORTS[q.sort][0]}，一頁 {PER} 筆；勾兩到三個來比較</caption>
               <colgroup><col className="ssv-col-ck" /><col /><col className="ss-col-proj" /><col className="ss-col-at" /><col className="ssv-col-usd" /><col className="ssv-col-at" /></colgroup>
               <thead>
                 <tr>
                   <th scope="col" className="ssv-c-ck"><span className="sr-only">勾選來比較</span></th>
                   <th scope="col">任務</th><th scope="col">專案</th><th scope="col">停在</th>
                   <Th k="usd" label="花費" q={q} onSort={onSort} cls="ssv-num" />
                   <Th k="last" label="最後動靜" q={q} onSort={onSort} cls="ssv-num" />
                 </tr>
               </thead>
               <tbody>
                 {page.rows.map((s) => <Row key={s.id} s={s} picked={picked} onTick={onTick} accounts={accounts} />)}
                 {list.length === 0 && (
                   <tr><td colSpan={6} className="ssv-empty">
                     {all.length ? <>
                       <p>沒有 session 符合「{whyEmpty(all, q)}」。放寬一個條件，或全部重設。</p>
                       <Button variant="outline" size="sm" onClick={() => set({ st: '', p: '', d: '' })}><RotateCcw aria-hidden="true" />重設篩選</Button>
                     </> : <p>還沒有任何 session。在任何專案的 Claude Code 裡打 <code className="font-mono">/fankeel</code> 開一個任務，3 秒內就會列在這裡。</p>}
                   </td></tr>
                 )}
               </tbody>
             </table>
           </div>
         </BlockState>
         <div className="ss-foot">
           <div className="ss-bulk">
             <span id="ss-bulk-t" role="status">{say}</span>
             <Button variant="outline" size="sm" data-action="compare" disabled={n < 2} aria-describedby="ss-bulk-t" onClick={onCompare}><Columns2 aria-hidden="true" />{n < 2 ? '比較' : '比較 ' + n + ' 個'}</Button>
             {n > 0 && <Button variant="outline" size="sm" data-action="untick-all" onClick={onUntickAll}>取消勾選</Button>}
           </div>
           <Pager total={list.length} pg={page.pg} pages={page.pages} from={page.from} to={page.to} onPage={(pg) => set({ pg })} />
         </div>
       </>
     );
   }
   ```

   In `station-ui/src/components/Sessions.tsx`, after `CmpTable`, add:

   ```tsx
   function CmpView({ list, accounts, onUntick, onBack }: { list: Sess[]; accounts: Account[]; onUntick(id: string): void; onBack(): void }) {
     return (
       <>
         <div className="ss-cmp-bar">
           <span>每一列較大的值標「多」；花費＝主 session＋派工。</span>
           <Button variant="outline" size="sm" data-action="compare-back" onClick={onBack}><ArrowLeft aria-hidden="true" />回到清單</Button>
         </div>
         <CmpTable list={list} accounts={accounts} onUntick={onUntick} />
       </>
     );
   }

   function RoutesCard({ routes }: { routes: RouteRow[] }) {
     return (
       <ToolCard title="哪種做法比較貴" count={routes.reduce((n, r) => n + r.n, 0)} more={hrefOf('spend')} block="ss-routes">
         {routes.length ? (
           <table className="ss-rt">
             <caption className="sr-only">近 30 天走到 land 的任務按路線分組：每件花費的中位與件數，貴的在上面</caption>
             <thead><tr><th scope="col" colSpan={2}>路線<span className="ss-rt-key">（實心＝走過）</span></th><th scope="col" className="ssv-num">每件中位</th><th scope="col" className="ssv-num">件</th></tr></thead>
             <tbody>
               {routes.slice(0, 5).map((r) => {
                 const went = ROUTE.filter((_, i) => r.stops[i]);
                 return (
                   <tr key={r.stops.join('')}>
                     <th scope="row"><span className="ss-route" role="img" aria-label={`走過 ${went.length} 站：${went.join('、')}`} title={went.join(' → ')}>
                       {r.stops.map((on, i) => <span key={i} className="ss-rd" data-at={on ? 'done' : 'todo'} />)}
                     </span></th>
                     <td><span className="ssv-bar" aria-hidden="true"><i style={{ inlineSize: r.pct + '%' }} /></span></td>
                     <td className="ssv-num tabular-nums">{money(r.each) ?? '$0'}</td>
                     <td className="ssv-num tabular-nums">{r.n}</td>
                   </tr>
                 );
               })}
             </tbody>
           </table>
         ) : <p className="ss-p">近 30 天還沒有任務走到 land。走完第一件之後，這裡按路線比每件花費。</p>}
       </ToolCard>
     );
   }

   // 手機（640px 以下，SegTabs 顯示的寬度）一次只看一張卡；寫法同 GateDrawer.tsx 的 useNarrow。
   const PHONE = '(max-width: 640px)';
   function usePhone() {
     const [on, setOn] = useState(() => window.matchMedia(PHONE).matches);
     useEffect(() => {
       const m = window.matchMedia(PHONE);
       const f = () => setOn(m.matches);
       m.addEventListener('change', f);
       return () => m.removeEventListener('change', f);
     }, []);
     return on;
   }

   export function Sessions(props: PageProps) {
     const { data, load, now, route } = props;
     const st = useStale(props);
     const raw = useMemo(() => (data?.sessions ?? []) as unknown as Sess[], [data]);
     // 剛按清掉、還在復原期的列，清單與 KPI 也當它已結束：banner、KPI、清單、卡片同一刻變。
     const all = useMemo(() => raw.map((s) => (st.act.cleared.has(s.id + '|' + s.root) ? { ...s, state: 'down' } : s)), [raw, st.act.cleared]);
     const accounts = (data?.quota as { accounts?: Account[] } | undefined)?.accounts ?? [];
     const series = (data?.series ?? null) as Series | null;
     const want = (route.query.get('st') ?? '') as Query['st'];
     const [q, setQ] = useState<Query>(() => ({ ...FRESH, st: want }));
     useEffect(() => { if (want) setQ((p) => ({ ...p, st: want, pg: 0 })); }, [want]);
     const set: SetQ = (over) => setQ((p) => ({ ...p, pg: 0, ...over }));
     const [ticked, setTicked] = useState<string[]>([]);
     const [cmpIds, setCmpIds] = useState<string[] | null>(null);
     const phone = usePhone();
     const [pane, setPane] = useState('list');
     const byId = useMemo(() => new Map(all.map((s) => [s.id, s])), [all]);
     const picked = ticked.filter((id) => byId.has(id));
     // Against picked, not byId: a compared id unticked while a poll had dropped it must not come back with it.
     const kept = (cmpIds || []).filter((id) => picked.includes(id));
     const compared = kept.length >= 2 ? kept.map((id) => byId.get(id) as Sess) : null;
     const v = useMemo(() => view(all, q, now), [all, q, now]);
     const k = useMemo(() => kpisOf(all, series, now), [all, series, now]);
     const routes = useMemo(() => routesOf(all, now), [all, now]);
     const focusTo = useRef('');
     useEffect(() => { if (focusTo.current) document.querySelector<HTMLElement>(focusTo.current)?.focus(); focusTo.current = ''; });
     const show = (ids: string[] | null) => { focusTo.current = ids ? '[data-action="compare-back"]' : '[data-action="compare"]'; setCmpIds(ids); };
     const untick = (id: string) => {
       setTicked(picked.filter((x) => x !== id));
       const left = kept.filter((x) => x !== id);
       if (compared) show(left.length >= 2 ? left : null);
     };
     const onTick = (id: string) => (picked.includes(id) ? untick(id) : setTicked(picked.length < 3 ? [...picked, id] : picked));
     const oldest = since(k.oldest ?? NaN) ?? '—';
     const need = k.stale ? [{ text: `${k.stale} 個 session 停了沒收，最久的停了 ${oldest}。清掉後移到「已結束」，紀錄都留著。`, href: hrefOf('sessions') + '?st=stop', action: 'show-stale' }] : [];
     const most = routes[0], least = routes[routes.length - 1];
     // 手機三張卡用分頁切換（mockup-sessions ?frame=phone）；沒有停了沒收時那一頁不列，選著它就回清單。
     const tabs = [{ key: 'list', label: '清單', count: v.list.length }, ...(st.stale.length ? [{ key: 'stale', label: '停了', count: st.stale.length }] : []), { key: 'routes', label: '做法' }];
     const on = tabs.some((t) => t.key === pane) ? pane : 'list';
     const off = (key: string) => phone && on !== key;
     return (
       <div data-block="sessions-page" className="ss-page">
         <h1 className="sr-only">Sessions</h1>
         <div data-block="ss-need"><AskBanner items={need} /></div>
         <div data-block="ss-kpi" className="ss-kpis">
           <KpiTile label="近 7 天" value={int(k.n7) + ' 個 session'} sub={`走到 land ${k.land7} · 在跑 ${k.run}`} spark={k.sparkN} />
           <KpiTile label="停了沒收" value={k.stale + ' 個'} sub={k.stale ? '最久停了 ' + oldest : '沒有要清的'} tone={k.stale ? 'warn' : 'ok'} emphasis={k.stale > 0} />
           <KpiTile label="近 7 天花費" value={k.usd7 === null ? '—' : money(k.usd7) ?? '$0'} sub={'每個 session 中位 ' + (k.med7 === null ? '—' : money(k.med7) ?? '$0')} spark={k.sparkUsd} />
           <KpiTile label="近 30 天每件落地" value={k.each30 === null ? '—' : money(k.each30) ?? '$0'}
             sub={most ? `最貴的做法 ${money(most.each) ?? '$0'} · 最省 ${money(least.each) ?? '$0'}` : '近 30 天還沒有走到 land'} />
         </div>
         <SegTabs tabs={tabs} active={on} onPick={setPane} block="ss-tabs" />
         <div className="ss-grid">
           <div className="ss-pane" data-pane="list" hidden={off('list')}>
           <ToolCard title={compared ? `比較 ${compared.length} 個 session` : '最近的 session'} count={compared ? undefined : v.list.length} block="ss-list" scroll>
             {compared
               ? <CmpView list={compared} accounts={accounts} onUntick={untick} onBack={() => show(null)} />
               : <ListCard all={all} list={v.list} q={q} set={set} picked={picked} onTick={onTick} accounts={accounts} load={load} now={now}
                   onCompare={() => show(picked)} onUntickAll={() => { setTicked([]); setCmpIds(null); }} />}
           </ToolCard>
           </div>
           <div className="ss-side">
             <div className="ss-pane" data-pane="stale" hidden={off('stale')}><StaleCard s={st} now={now} /></div>
             <div className="ss-pane" data-pane="routes" hidden={off('routes')}><RoutesCard routes={routes} /></div>
           </div>
         </div>
         {st.act.toast}
       </div>
     );
   }
   ```

   In `station-ui/src/components/Sessions.css`: delete lines 3-22 (`.ssv-now*`, `.ssv-pt*`, `.ssv-pts*`, `.ssv-work`, `.ssv-filters`), lines 63-70 (the three media lines for `.ssv-work`/`.ssv-pts`/`.ssv-filters`, `.ssv-tray*`, `.ssv-cmp-done`) and lines 88-96 (`.ssv-picks`, `.ssv-pick*`, the tray rule and the tray media line); line 28's `min-inline-size: 36rem` becomes `min-inline-size: 42rem` (six columns now); line 2's selector list loses `.ssv-now, .ssv-pt, `; line 62 loses `.ssv-now, `. Then append:

   ```css
   @media (max-width: 639px) { .ssv-cmp-kcol { inline-size: 5rem; } }
   /* Sessions 版型（mockup-sessions.html）：1440×900 整頁不捲，清單卡內部捲（ToolCard scroll）；1360 以下側欄折到下面。 */
   .ss-page { display: flex; flex-direction: column; gap: 16px; max-inline-size: 100rem; }
   .ss-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
   .ss-grid { display: grid; grid-template-columns: minmax(0, 1.7fr) minmax(20rem, 1fr); gap: 16px; align-items: start; }
   .ss-side { display: flex; flex-direction: column; gap: 16px; min-inline-size: 0; }
   .ss-filters { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; padding-block-end: 8px; }
   .ss-tk { display: flex; align-items: flex-start; gap: 8px; min-inline-size: 0; }
   .ss-st { display: inline-flex; flex-shrink: 0; padding-block-start: 4px; color: var(--muted-foreground); }
   tr[data-need="run"] .ss-st { color: var(--sd-ok); }
   tr[data-need="stop"] .ss-st, tr[data-need="wait"] .ss-st { color: var(--sd-warn); }
   .ss-proj { font-size: 12px; color: var(--muted-foreground); }
   .ss-at { display: inline-flex; flex-wrap: wrap; gap: 4px 8px; font-size: 12px; }
   .ss-at > :last-child { color: var(--muted-foreground); }
   .ss-col-proj { inline-size: 8rem; }
   .ss-col-at { inline-size: 6rem; }
   .ss-foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px; padding-block-start: 8px; border-block-start: 1px solid var(--border); }
   .ss-bulk { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 13px; color: var(--muted-foreground); }
   .ss-cmp-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px; padding-block-end: 8px; font-size: 12px; color: var(--muted-foreground); }
   .ss-rt { inline-size: 100%; border-collapse: collapse; font-size: 13px; line-height: 1.5; }
   .ss-rt th, .ss-rt td { padding: 8px 4px; border-block-end: 1px solid var(--border); text-align: start; vertical-align: middle; }
   .ss-rt thead th { font-size: 12px; font-weight: 500; color: var(--muted-foreground); white-space: nowrap; }
   .ss-rt .ssv-num { text-align: end; }
   .ss-rt-key { font-weight: 400; }
   .ss-route { display: inline-flex; gap: 4px; }
   .ss-rd { inline-size: 8px; block-size: 8px; border-radius: 50%; box-shadow: inset 0 0 0 1px var(--muted-foreground); }
   .ss-rd[data-at="done"] { background: var(--foreground); box-shadow: none; }
   .ss-p { margin: 0; font-size: 13px; line-height: 1.7; color: var(--muted-foreground); }
   @media (max-width: 1359px) { .ss-grid { grid-template-columns: minmax(0, 1fr); } }
   @media (max-width: 1099px) { .ss-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
   .ss-pane { min-inline-size: 0; }
   .ss-pane:empty, .ss-pane[hidden] { display: none; }
   @media (max-width: 639px) { .ss-filters { grid-template-columns: minmax(0, 1fr); } }
   ```

4. Run it and watch it pass: `cd station-ui && npx vitest run src/components/Sessions.test.tsx src/lib/sessions.test.ts src/components/List.test.tsx`, then `npm run check` (the `App.tsx` import of `List` is still the one error allowed; K Task 3 drops it).

5. Commit: `feat: Sessions page merges the full list, compare in card`.

## Coverage

| promise | task |
|---|---|
| F3 guest 清掉停了沒收的 session：Sessions → 停了沒收 → 清掉這 N 個 (2)；done when 停了沒收群組消失、toast 可復原；`data-action="clear-stale"` | Task 2（卡與清掉）、Task 3（頁上 banner、KPI、列一起變；F3 測試） |
| F4 guest 比較兩三個 session：Sessions → 勾 2–3 → 比較 (3)；done when 並排出現 2–3 欄；`data-action="compare"` | Task 3 |
| removed screens: sessions 與 list 併成「Sessions」 | Task 2（`List` 頁拿掉）、Task 3（合併後的頁） |
| Sessions｜最近做了哪些、哪些停了沒收、哪種做法比較貴 | Task 1（`kpisOf`、`staleOf`、`routesOf`）、Task 3（KPI、清單、側欄兩張卡） |
| When 停了沒收的 session 堆起來，guest wants to 一次清掉，so that 清單只剩活的。 | Task 2、Task 3 |
| When 想比較兩三個任務的花費和節奏，guest wants to 勾選後並排，so that 看出哪種做法比較貴。 | Task 3（並排）、Task 1 與 Task 3（哪種做法比較貴卡） |
| Sessions 列 10/頁；任務名 80 字、$1,234.56；停了沒收 0 / 23 | Task 3（十筆一頁、`ssv-task` 換行、千分位）、Task 2（0 張卡不畫、超過 5 個寫其餘幾個） |
| 要你做的事 one look on every page: the bordered banner with icon … sessions, spend, projects follow it | Task 3（`AskBanner`，沒有時「沒有要你處理的」） |
| 每頁開頭一條「要你做的事」：這頁有待處理的事就列出（關卡、可清的 session、到期 TODO、超額帳號），沒有就說「沒有要你處理的」。（Sessions 這一頁） | Task 3 |
| 一頁一個最大區塊；其餘收成次要欄或摺疊。（Sessions：最近的 session 卡最大，停了沒收與做法比較在側欄） | Task 3 |
| 同一份資料只在一頁畫完整版，其他頁只放計數與連結（目前 session 列在 home、live、sessions、list 四頁都畫）。（session 完整清單只在 Sessions） | Task 2、Task 3 |
| Dashboard 版型（使用者選「KPI 磚＋小工具格」，kind: dashboard）：每頁上方一列等寬 KPI 磚（數字＋走勢線），下方等大工具卡格（Sessions 這一頁） | Task 3（四格 `KpiTile`、`ToolCard`）、Task 2（停了沒收最多 5 列＋看全部） |
| 少捲動（使用者要求）：桌機 1440×900、typical 資料下整頁不捲動（document 高 ≤ 視窗高）；用並排欄位取代上下堆疊（Sessions 這一頁） | Task 3（`.ss-grid` 並排、清單卡 `scroll`） |
| 一套元件：卡片、表格、篩選 chip、KPI 列共用同一組 class，與 shadcn token（`station-ui/src/index.css:53`）一致。（Sessions 用 K 的 `KpiTile`、`ToolCard`，顏色只取 token） | Task 2、Task 3 |
| 手機用分頁切換區塊（design §1；mockup-sessions `?frame=phone`：清單、停了、做法三張卡一次看一張） | Task 3（`SegTabs` `ss-tabs`、`data-pane` 的 `hidden`；412px 測試） |
