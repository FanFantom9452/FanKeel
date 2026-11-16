---
status: design-intent
last_verified: 2026-11-17
---

# Station React — E list Implementation Plan

**Goal:** 把舊的「清單」頁（`assets/station/list-page.js`、`list-state.js`）照 `mockup-F4.html` 重寫成 React 的 `List` 頁：停了沒收的釘在最上面、按一下就清掉、8 秒內可以復原。
**Architecture:** `station-ui/src/components/List.tsx` 一個檔：上半是純函式（station-data 的 session 轉成列、篩選、排序、分組、`/clear` 與 `/clear-stale` 回應的解讀），下半是頁元件與一個 `useClear` hook。清掉不跳確認框：列先標成已結束、移出「停了沒收」，8 秒倒數結束才用 A 組的 `postForm` 送出；一列走 `POST /clear`（12 小時內的帶 `force=1`），整批每個 registry 一次 `POST /clear-stale`，回應形狀照共用介面「JSON 端點」那一格。樣式放 `List.css`，類名一律 `ls-` 開頭。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2（`tsc --noEmit`）、vitest 5.1.0 + jsdom 31.0.0 + @testing-library/react 16.3.3、tailwindcss 4.3.5、lucide-react 1.72.0、shadcn `Button`（`station-ui/src/components/ui/button.tsx`）。
**Spec:** [2026-11-17-station-react-design.md](2026-11-17-station-react-design.md)
**Planned at:** e9a7cd3e7

## Global Constraints

- 依賴版本照 `station-ui/package.json` 原樣（`react` 19.3.1、`typescript` 7.0.2、`vitest` 5.1.0、`jsdom` 31.0.0、`@testing-library/react` 16.3.3、`lucide-react` 1.72.0、`tailwindcss` 4.3.5）；不加任何依賴——CONTRIBUTING.md「Maintenance — nothing is added that has to be kept working afterward: no new dependency」。
- `station-ui/tsconfig.json`：`strict: true`、`allowJs: true`、`checkJs: false`、`paths: { "@/*": ["./src/*"] }`；`npm run check`（`tsc --noEmit`）與 `npm test`（`vitest run`）在 `station-ui/` 都要綠。
- vitest 設定在 `station-ui/vite.config.ts:59-63`：`environment: 'jsdom'`、`setupFiles: ['./src/vitest-setup.ts']`、`include: ['src/**/*.test.tsx']`——測試檔一定是 `.test.tsx`。
- 每個 task 只跑自己的測試：`cd station-ui && npx vitest run src/components/List.test.tsx`；整套由 parent 跑。這個 checkout 的 `station-ui/node_modules` 不在（2026-11-17 查過），第一次跑前先 `cd station-ui && npm ci`。
- 只改這組的三個檔：`station-ui/src/components/List.tsx`、`List.test.tsx`、`List.css`。`route.ts`、`fetch.ts`、`index.css`、`BlockState.tsx`、`ui/button.tsx` 只讀。不重建 `assets/station-v2/`（只有 W 組重建），不改 `App.tsx`（W 組接路由）。
- 頁元件的 props 就是共用介面的 `PageProps`（`station-ui/src/lib/route.ts`，A 組）：`{ data, load, now, route, go, reload, openGate }`；頁面自己的樣式放 `List.css` 由 `List.tsx` `import`，不改 `index.css`；表格包在 A 組的 `.sd-scroll` 裡（sr-only 標籤撐寬頁面的修法，mockup-review.md「共通」）。
- 介面文字寫繁體中文，照 mockup-F4.html 的字；只用邏輯屬性（`ms-`、`ps-`、`inline-size`、`text-start`），使用者的文字加 `dir="auto"`；間距只用 4/8/16/24/32/48（mockup-F4.html:323）。
- 缺值畫 `Missing`（灰色 `—`，aria-label「沒有資料」，`station-ui/src/components/BlockState.tsx:8`），不寫 0。
- 「12 小時內不清」是 `lib/registry.js:24` 的 `STALE_MS = 12 * 60 * 60 * 1000`，`lib/clear.js:28-29` 在沒帶 force 時回 `reason: 'fresh'`；`/clear-stale` 清掉 registry 裡**每一個** stale（`scripts/station.js:1267-1272`），不只畫面上那幾列。
- 升版、TODO 關閉在 land 做，不在這組。

## Risks

- `/clear-stale` 清整個 registry 的 stale，篩選（搜尋、停在哪一站）藏起來的舊列也會被清 — Task 2 — `send` 先比對：這個 registry 每一個 12 小時以上的 stale 都在這批裡才走 `/clear-stale`，否則改成每列一次 `/clear`；測試「篩選過的整批」斷言這一點。
- `/clear-stale` 沒帶 force，12 小時內的那幾列會被拒（`refused` 裡的 `"<id>: fresh"`），但它們本來就不在這批 — Task 2 — 只把這批裡的 id 當成沒清掉；整批測試讓 r1 回 409 拒掉 `s-new`，斷言 toast 仍是 done。
- `postForm` 的非 2xx 只帶回「回應文字第一行」（共用介面 `fetch.ts`），409 的 JSON 必須是一行才讀得到 `refused` — Task 2 — 第一步先讀 `station-ui/src/lib/fetch.ts`（A 組寫完的版本）的 `postForm`，確定 `why` 是整段單行 JSON、網路錯是 `{ ok: false, status: 0, why: 'network' }`；X 組回的 JSON 若是多行，回報給 parent，不在這組改。
- 「比較這兩個」要連到比較托盤，但 `route.ts` 沒有 `cmp` 頁、D 組的 `Sessions` 沒有承諾讀任何 query — Task 1 — 連結寫 `hrefOf('sessions') + '?cmp=<id>,<id>'`；`?cmp=` 不在共用介面裡，回報給 parent 由 D 組決定讀不讀；不讀時連過去只是打開 Sessions 頁，不會壞。
- 各頁 CSS 最後都打包進同一支 `app.css`，同名類別會互相覆蓋 — Task 1 — `List.css` 的類別一律 `ls-` 開頭，mockup 的 `sd-*` 只當參考不照抄類名；用到的共用名字只有 A 組 `index.css` 的 `.sd-scroll` 與 token `--sd-warn`、`--sd-ok`、`--sd-muted-ink`。
- lucide-react 1.72.0 的圖示名（`ArrowUpDown`、`CircleCheck`）沒在本機 node_modules 驗過（目錄不在） — Task 1、Task 2 — `npm ci` 之後先跑 `npm run check`；名字不在時換成同義的 `ChevronsUpDown`、`CheckCircle`，不加別的套件。
- 8 秒倒數用 `setTimeout` 一秒一跳，測試用 `vi.useFakeTimers()`；React 的 effect 要在每次 `act` 結束才排下一個 timer — Task 2 — 測試的 `tick(n)` 一秒包一個 `act(async () => vi.advanceTimersByTimeAsync(1000))`，不要一次推 8000 ms。

## Task 1: 清單畫面：分組、篩選、排序、分頁、比較托盤

**Files:**
- Modify: `station-ui/src/components/List.tsx` — 新檔：列的型別與純函式、頁元件 `List` 與子元件、只在本地標記的 `useClear`
- Modify: `station-ui/src/components/List.css` — 新檔：表格、分組列、狀態標籤、篩選鈕、選單、比較托盤、toast
- Read: `station-ui/src/lib/route.ts` — `PageProps`、`hrefOf`（A 組，共用介面）
- Read: `station-ui/src/lib/fetch.ts` — `Got<T>` 的形狀（A 組，共用介面）
- Read: `station-ui/src/index.css` — `.sd-scroll` 與 `--sd-warn`、`--sd-ok`、`--sd-muted-ink`（A 組，共用介面）
- Read: `station-ui/src/lib/model.js` — `Session` 的 JSDoc 型別（:6-10）
- Read: `station-ui/src/components/BlockState.tsx` — `Missing`（:8）
- Read: `station-ui/src/lib/poll.js` — `readAtLabel`（:46）
- Read: `station-ui/src/components/ui/button.tsx` — `Button` 的 variant、size 與 `asChild`
- Read: `lib/station.js:1191-1247` — station-data 每個 session 的欄位（`burn`、`usd`、`started`、`hasDetail`、`running`、`record`）
- Read: `scripts/station.js:1237-1279` — `/clear` 與 `/clear-stale` 拒絕時寫的原因字串
- Read: `lib/clear.js` — `reason` 的幾種值（`fresh`、`missing`、`write`…）
- Read: `.fankeel/build/2026-11-17-station-v2/mockup-F4.html` — 結構與字（:550-601）、`L.view`／`L.row`／`L.staleBody`／`L.restBody`／`L.pager`／`L.regNote`（:732-915）、CSS（:323-487）
- Read: `.fankeel/build/task-20261116T163417/mockups.md` — F4 的偏離（:7）
- Read: `assets/station/list-page.js` — 舊頁的 registry 卡（`registryNote` :53）、gone 卡（:36）、離線指令（`clearStaleControl` :233）
- Test: `station-ui/src/components/List.test.tsx`

**Flows:** F4

**Interfaces:**
- Consumes: `PageProps`、`hrefOf(page: PageKey, ...parts: string[]): string`（`@/lib/route`，A 組）；`Got<T> = { ok: true; data: T } | { ok: false; status: number; why: string }`（`@/lib/fetch`，A 組）；`Session`（`@/lib/model.js`）；`Missing`（`@/components/BlockState`）；`readAtLabel(ms: number | null): string`（`@/lib/poll.js`）；`Button`（`@/components/ui/button`）
- Produces: `export function List(props: PageProps): JSX.Element`（共用介面「頁元件」那一格）。匯出的純函式：`FRESH_MS`、`PER`（100）、`UNDO_S`（8）、`type Row`、`type Filter`、`START`、`type Cleared = ReadonlySet<string>`、`toMs(v: unknown): number`、`rowsOf(sessions: Session[]): Row[]`、`isFresh(r: Row, now: number): boolean`、`stateOf(r: Row, cleared: Cleared): St`、`viewOf(rows, f, cleared): { stale: Row[]; rest: Row[]; matched: number }`、`countsOf(rows, cleared)`、`filterWords(f, label)`、`tok(n)`、`relLabel(t, now)`、`whyWord(reason: string): string`、`rowOutcome(got: Got<string>): Outcome`、`staleOutcome(got: Got<string>): Map<string, string> | null`。給 Task 2 的內部名字：`type Act = { cleared: Cleared; errors: ReadonlyMap<string, string>; offline: boolean; clear(keys: string[], force: boolean, bulk: boolean): void; toast: ReactNode }`、`function useClear(rows: Row[], p: PageProps): Act`、`nameOf(r: Row): string`。畫面上的鉤子：`[data-block="list-stale"]`、`[data-block="list-rows"]`、`tr[data-key="<id>|<root>"][data-st]`、`button[data-action="clear"]`、`button[data-action="clear-row"][data-force]`、`[data-block="list-registry"][data-state]`、`[data-block="list-selbar"] [data-action="compare"]`、`[data-block="list-table"][data-state]`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test. 新檔：

In `station-ui/src/components/List.test.tsx`, write:

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { List, START, countsOf, filterWords, relLabel, rowOutcome, rowsOf, staleOutcome, tok, viewOf, whyWord } from './List';
import { hrefOf } from '@/lib/route';
import type { PageProps } from '@/lib/route';

const NOW = new Date(2026, 10, 17, 9, 0, 0).getTime();
const H = 3600e3;
const ses = (id: string, over: Record<string, unknown> = {}) => ({
  id, root: 'F:\\r1', project: 'fankeel', task: '任務 ' + id, state: 'live', stage: 'build', step: 4, steps: 7,
  updated: NOW - H, started: NOW - 2 * H, burn: 94889, usd: 1.5, hasDetail: true, running: 2, ...over,
});
type In = Parameters<typeof rowsOf>[0];

describe('List helpers', () => {
  it('a session becomes a row keyed by id and registry; an unknown state reads as 已結束', () => {
    const [a, b] = rowsOf([ses('a1', { record: { fields: { ask: '修 README' } } }), ses('b1', { state: 'x', project: undefined, root: 'F:\\x\\y' })] as In);
    expect(a).toMatchObject({ key: 'a1|F:\\r1', reg: 'fankeel', ask: '修 README', state: 'live', burn: 94889 });
    expect(b).toMatchObject({ state: 'down', reg: 'y', ask: '' });
  });
  it('stale rows are their own group, the rest newest first, and a cleared stale row joins the rest as 已結束', () => {
    const rows = rowsOf([ses('s1', { state: 'stale', updated: NOW - 20 * H }), ses('l1', { updated: NOW - 3 * H }), ses('d1', { state: 'down', updated: NOW - H })] as In);
    const none = new Set<string>(), gone = new Set(['s1|F:\\r1']);
    expect([viewOf(rows, START, none).stale, viewOf(rows, START, none).rest].map((g) => g.map((r) => r.id))).toEqual([['s1'], ['d1', 'l1']]);
    expect([viewOf(rows, START, gone).stale, viewOf(rows, START, gone).rest].map((g) => g.map((r) => r.id))).toEqual([[], ['d1', 'l1', 's1']]);
    expect(countsOf(rows, gone)).toMatchObject({ all: 3, live: 1, stale: 0, down: 2 });
    expect(viewOf(rows, { ...START, state: 'stale' }, none).rest).toEqual([]);
  });
  it('the empty message names every filter; numbers and dates read the way the mockup prints them', () => {
    expect(filterWords({ ...START, q: 'x', state: 'stale', reg: 'F:\\r1', stage: 'plan' }, () => 'fankeel'))
      .toBe('目前的篩選是搜尋「x」、狀態「停了沒收」、registry「fankeel」、停在「plan」；換個關鍵字，或清掉篩選。');
    expect([tok(null), tok(940), tok(94889), tok(2_300_000)]).toEqual([null, '940', '95k', '2.3M']);
    expect([30e3, 3 * H, 50 * H, 8 * 24 * H].map((d) => relLabel(NOW - d, NOW))).toEqual(['剛剛', '3 小時前', '2 天前', '11-09']);
  });
  it('a /clear reply is ok, refused in words, or lost; a /clear-stale reply maps refused ids to reasons', () => {
    expect(rowOutcome({ ok: true, data: '{"ok":true}' })).toEqual({ ok: true });
    expect(rowOutcome({ ok: false, status: 409, why: '{"ok":false,"why":"that session is running; nothing to clear"}' })).toEqual({ ok: false, lost: false, why: whyWord('running') });
    expect(rowOutcome({ ok: false, status: 0, why: 'network' })).toMatchObject({ ok: false, lost: true });
    expect(staleOutcome({ ok: true, data: '{"cleared":3,"refused":[]}' })).toEqual(new Map());
    expect(staleOutcome({ ok: false, status: 409, why: '{"cleared":1,"refused":["f1: fresh"]}' })).toEqual(new Map([['f1', 'fresh']]));
    expect(staleOutcome({ ok: false, status: 502, why: 'Bad Gateway' })).toEqual(new Map([['*', 'station 回了 502']]));
    expect(staleOutcome({ ok: false, status: 0, why: 'network' })).toBeNull();
    expect(whyWord('running')).toMatch(/^沒清掉：它又在跑了。/);
  });
});

const OK = { loading: false, hasData: true, error: null, readAt: NOW };
const STALE = [ses('s-old1', { state: 'stale', updated: NOW - 30 * H }), ses('s-old2', { state: 'stale', updated: NOW - 20 * H, root: 'F:\\r2', project: 'eval' }), ses('s-new', { state: 'stale', updated: NOW - H })];
const PROJECTS = [{ root: 'F:\\r1', gone: false, unreadable: 2, mapAt: null, build: [{ name: 'task-1', files: 3 }] }, { root: 'F:\\r2', gone: false, unreadable: 0, build: [] }, { root: 'F:\\gone', gone: true }];
const DATA = (sessions = [...STALE, ses('l1'), ses('d1', { state: 'down', updated: NOW - 5 * H })], over: Record<string, unknown> = {}) =>
  ({ serve: true, nonce: 'n1', plugin: 'P', projects: PROJECTS, sessions, ...over }) as unknown as PageProps['data'];
const LIST = { page: 'list' as const, parts: [], query: new URLSearchParams() };
function draw(over: Partial<PageProps> = {}) {
  const props: PageProps = { data: DATA(), load: OK, now: NOW, route: LIST, go: vi.fn(), reload: vi.fn(), openGate: vi.fn(), ...over };
  return { ...render(<List {...props} />), props };
}
const ids = (c: HTMLElement, block: string) => [...c.querySelectorAll(`[data-block="${block}"] tr[data-key]`)].map((t) => t.getAttribute('data-key')!.split('|')[0]);

describe('List', () => {
  it('stale rows are pinned above the rest; the bulk button counts only the old ones, the fresh one asks for 仍然清掉; a header sorts', () => {
    const { container } = draw();
    expect([ids(container, 'list-stale'), ids(container, 'list-rows')]).toEqual([['s-new', 's-old2', 's-old1'], ['l1', 'd1']]);
    expect(container.querySelector('[data-action="clear"]')!.textContent).toBe('清掉其中 2 個');
    const fresh = container.querySelector('tr[data-key^="s-new"] [data-action="clear-row"]')!;
    expect([fresh.getAttribute('data-force'), fresh.textContent]).toEqual(['1', '仍然清掉「任務 s-new」']);
    expect(screen.getByText(/1 小時前還有動作/)).toBeTruthy();
    const on = () => container.querySelector('th[aria-sort]:not([aria-sort="none"])')!;
    expect(on().textContent).toBe('最後動作');
    fireEvent.click(screen.getByRole('button', { name: '任務' }));
    expect([on().getAttribute('aria-sort'), ids(container, 'list-rows')]).toEqual(['ascending', ['d1', 'l1']]);
  });
  it('clear takes the old stale rows out of 停了沒收 at once and they read 已結束 in the rest', () => {
    const { container } = draw();
    fireEvent.click(container.querySelector('[data-action="clear"]')!);
    expect([ids(container, 'list-stale'), ids(container, 'list-rows')]).toEqual([['s-new'], ['l1', 'd1', 's-old2', 's-old1']]);
    expect(container.querySelector('tr[data-key^="s-old1"]')!.getAttribute('data-st')).toBe('down');
  });
  it('a search with no match names the filter and one button puts every filter back', () => {
    const { container } = draw();
    fireEvent.change(screen.getByLabelText('找 session'), { target: { value: 'zzz' } });
    expect(container.querySelector('[data-block="list-stale"]')).toBeNull();
    expect(screen.getByText(/目前的篩選是搜尋「zzz」/)).toBeTruthy();
    fireEvent.click(screen.getByText('清掉篩選，看全部'));
    expect(ids(container, 'list-rows')).toEqual(['l1', 'd1']);
  });
  it('picking a registry narrows the list and shows its card; a gone registry says how to forget it', () => {
    const a = draw();
    fireEvent.click(screen.getByRole('button', { name: /Registry/ }));
    fireEvent.click(screen.getByRole('option', { name: /fankeel/ }));
    expect(a.container.querySelector('[data-block="list-registry"]')!.textContent).toContain('解析不了的 session 檔2 個');
    expect(ids(a.container, 'list-stale')).toEqual(['s-new', 's-old1']);
    a.unmount();
    const b = draw({ route: { ...LIST, query: new URLSearchParams({ reg: 'F:\\gone' }) } });
    expect(b.container.querySelector('[data-block="list-registry"]')!.getAttribute('data-state')).toBe('gone');
    expect(screen.getByText(/station\.js --forget "F:\\gone"/)).toBeTruthy();
  });
  it('ticking rows opens the compare tray, two at most, the oldest tick dropped', () => {
    const { container } = draw();
    const box = (id: string) => container.querySelector(`tr[data-key^="${id}"] input[type="checkbox"]`)!;
    fireEvent.click(box('l1'));
    expect(screen.getByText('再勾一個才能比較')).toBeTruthy();
    fireEvent.click(box('d1'));
    fireEvent.click(box('s-new'));
    const go = container.querySelector('[data-block="list-selbar"] [data-action="compare"]')!;
    expect(go.getAttribute('href')).toBe(hrefOf('sessions') + '?cmp=' + encodeURIComponent('d1,s-new'));
  });
  it('more than 100 rows page by 100', () => {
    const { container } = draw({ data: DATA(Array.from({ length: 150 }, (_, i) => ses('r' + i, { updated: NOW - i * 60e3 }))) });
    expect(ids(container, 'list-rows')).toHaveLength(100);
    fireEvent.click(screen.getByRole('button', { name: '第 2 頁' }));
    expect(ids(container, 'list-rows')[0]).toBe('r100');
    expect(container.querySelector('nav[aria-label="清單的分頁"]')!.textContent).toContain('第 101–150 個，共 150 個');
  });
  it('loading, a lost station with nothing read, and no sessions at all each say what they are', () => {
    const state = (c: HTMLElement) => c.querySelector('[data-block="list-table"]')!.getAttribute('data-state');
    const a = draw({ data: null, load: { loading: true, hasData: false, error: null, readAt: null } });
    expect(state(a.container)).toBe('loading');
    a.unmount();
    const b = draw({ data: null, load: { loading: false, hasData: false, error: { why: '連不上 station serve', next: '確認它還在跑' }, readAt: null } });
    fireEvent.click(screen.getByRole('button', { name: '重新讀取清單' }));
    expect(b.props.reload).toHaveBeenCalled();
    b.unmount();
    const c = draw({ data: DATA([]) });
    expect([state(c.container), screen.getByText('還沒有 session。').tagName]).toEqual(['empty', 'B']);
  });
  it('a page saved to disk cannot post: the clear buttons are disabled and the terminal command is offered', () => {
    const { container } = draw({ data: DATA(undefined, { serve: false }) });
    expect((container.querySelector('[data-action="clear"]') as HTMLButtonElement).disabled).toBe(true);
    expect(container.textContent).toContain('node P/scripts/task.js clear <id> --root "<registry>"');
  });
});
```

2. Run it and watch it fail.

```
cd station-ui && npx vitest run src/components/List.test.tsx
```

Expected: `Failed to resolve import "./List"`.

3. Write the minimal implementation.

In `station-ui/src/components/List.tsx`, write:

```tsx
// station-ui/src/components/List.tsx — F4 全部清單（mockup-F4.html）：停了沒收的釘在最上面、其餘分頁；清掉不跳確認框，
// 列先移走，8 秒內可復原，之後才 POST（一列 /clear，整批每個 registry 一次 /clear-stale；回應照共用介面「JSON 端點」）。
import { useMemo, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, ChevronRight, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Missing } from '@/components/BlockState';
import { readAtLabel } from '@/lib/poll.js';
import { hrefOf } from '@/lib/route';
import type { PageProps } from '@/lib/route';
import type { Session } from '@/lib/model.js';
import type { Got } from '@/lib/fetch';
import './List.css';

export const FRESH_MS = 12 * 3600e3; // lib/registry.js:24 STALE_MS
export const PER = 100;
export const UNDO_S = 8;
const ROUTE = ['初始化中', 'survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
const STATE_WORD = { live: '在跑', stale: '停了沒收', down: '已結束' } as const;
type St = keyof typeof STATE_WORD;
type SortKey = 'task' | 'stage' | 'burn' | 'usd' | 'state' | 'started' | 'updated';
const COLS: [SortKey, string, boolean][] = [['task', '任務', false], ['stage', '停在', false], ['burn', 'context', true], ['usd', '花費', true], ['state', '狀態', false], ['started', '開始', false], ['updated', '最後動作', false]];
export type Row = {
  key: string; id: string; root: string; reg: string; task: string; stage: string | null; step: number; steps: number;
  burn: number | null; usd: number; state: St; started: number; updated: number; hasDetail: boolean; ask: string; running: number | null;
};
export type Filter = { q: string; state: 'all' | St; reg: string; stage: string; sort: SortKey; dir: 1 | -1; page: number };
export const START: Filter = { q: '', state: 'all', reg: '', stage: '', sort: 'updated', dir: -1, page: 1 };
/** 按了清掉、station 還沒回報的列：只把 stale 蓋成 down；資料一說 live 或 down 就照資料。 */
export type Cleared = ReadonlySet<string>;

type Raw = Session & { burn?: unknown; usd?: unknown; started?: unknown; hasDetail?: unknown; running?: unknown; record?: { fields?: { ask?: unknown } } | null };
export const toMs = (v: unknown) => (typeof v === 'number' ? v : typeof v === 'string' ? Date.parse(v) : NaN);
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const tail = (root: string) => root.split(/[\\/]/).filter(Boolean).pop() ?? root;

export function rowsOf(sessions: Session[]): Row[] {
  return sessions.map((x) => {
    const s = x as Raw, ask = s.record?.fields?.ask;
    const state: St = s.state === 'live' ? 'live' : s.state === 'stale' ? 'stale' : 'down';
    return {
      key: s.id + '|' + s.root, id: s.id, root: s.root, reg: s.project || tail(s.root), task: s.task || '',
      stage: s.stage || null, step: num(s.step) ?? 0, steps: num(s.steps) ?? 0, burn: num(s.burn), usd: num(s.usd) ?? 0,
      state, started: toMs(s.started) || 0, updated: toMs(s.updated) || 0, hasDetail: s.hasDetail === true,
      ask: typeof ask === 'string' ? ask : '', running: num(s.running),
    };
  });
}
export const isFresh = (r: Row, now: number) => now - r.updated < FRESH_MS;
export const stateOf = (r: Row, cleared: Cleared): St => (r.state === 'stale' && cleared.has(r.key) ? 'down' : r.state);

function val(r: Row, k: SortKey, cleared: Cleared): string | number {
  if (k === 'task') return r.task || '\uffff';
  if (k === 'stage') return ROUTE.indexOf(r.stage ?? '');
  if (k === 'burn') return r.burn ?? -1;
  if (k === 'state') return { live: 0, stale: 1, down: 2 }[stateOf(r, cleared)];
  return r[k];
}
const hit = (r: Row, f: Filter) => {
  if ((f.reg && r.root !== f.reg) || (f.stage && r.stage !== f.stage)) return false;
  const q = f.q.trim().toLowerCase();
  return !q || [r.task, r.id, r.reg, r.ask].join(' ').toLowerCase().includes(q);
};
export function viewOf(rows: Row[], f: Filter, cleared: Cleared) {
  const m = rows.filter((r) => hit(r, f));
  const cmp = (a: Row, b: Row) => {
    const x = val(a, f.sort, cleared), y = val(b, f.sort, cleared);
    const d = typeof x === 'string' || typeof y === 'string' ? String(x).localeCompare(String(y), 'zh-Hant') : x - y;
    return f.dir * d || b.updated - a.updated;
  };
  const stale = f.state === 'all' || f.state === 'stale' ? m.filter((r) => stateOf(r, cleared) === 'stale').sort(cmp) : [];
  const rest = f.state === 'stale' ? [] : m.filter((r) => { const s = stateOf(r, cleared); return s !== 'stale' && (f.state === 'all' || s === f.state); }).sort(cmp);
  return { stale, rest, matched: m.length };
}
export function countsOf(rows: Row[], cleared: Cleared) {
  const c = { all: rows.length, live: 0, stale: 0, down: 0, regs: new Map<string, { label: string; n: number }>(), stages: new Map<string, number>() };
  for (const r of rows) {
    c[stateOf(r, cleared)]++;
    const g = c.regs.get(r.root) ?? { label: r.reg, n: 0 };
    c.regs.set(r.root, { ...g, n: g.n + 1 });
    if (r.stage) c.stages.set(r.stage, (c.stages.get(r.stage) ?? 0) + 1);
  }
  return c;
}
const sortWord = (f: Filter) => (COLS.find((c) => c[0] === f.sort)?.[1] ?? '') + (f.dir > 0 ? '由小到大' : '由大到小');
export function filterWords(f: Filter, label: (root: string) => string) {
  const w: string[] = [];
  if (f.q) w.push('搜尋「' + f.q + '」');
  if (f.state !== 'all') w.push('狀態「' + STATE_WORD[f.state] + '」');
  if (f.reg) w.push('registry「' + label(f.reg) + '」');
  if (f.stage) w.push('停在「' + f.stage + '」');
  return w.length ? '目前的篩選是' + w.join('、') + '；換個關鍵字，或清掉篩選。' : '';
}
export const tok = (n: number | null) => (n === null ? null : n < 1000 ? String(n) : n < 1e6 ? Math.round(n / 1000) + 'k' : (n / 1e6).toFixed(1) + 'M');
const money = (v: number) => '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pad = (n: number) => String(n).padStart(2, '0');
const dateLabel = (t: number, now: number) => {
  const d = new Date(t), md = pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  return d.getFullYear() === new Date(now).getFullYear() ? md : d.getFullYear() + '-' + md;
};
const fullLabel = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
export function relLabel(t: number, now: number) {
  const s = (now - t) / 1000;
  if (s < 0 || s >= 7 * 86400) return dateLabel(t, now);
  if (s < 60) return '剛剛';
  if (s < 3600) return Math.floor(s / 60) + ' 分前';
  return s < 86400 ? Math.floor(s / 3600) + ' 小時前' : Math.floor(s / 86400) + ' 天前';
}

/** station 拒絕的原因（scripts/station.js:1249,1253、lib/clear.js 的 reason）→ 畫在那一列下面的話。 */
export function whyWord(reason: string) {
  if (/running|live/.test(reason)) return '沒清掉：它又在跑了。你按下之後，這個 session 的 Claude Code 又回報了一次，station 不清在跑的 session。打開它看看是誰接手。';
  if (/fresh/.test(reason)) return '沒清掉：它 12 小時內還有動作，station 不清。確定那個 Claude Code 已經關了，再按「仍然清掉」。';
  return '沒清掉：' + reason;
}
const json = (t: string): { why?: unknown; refused?: unknown } | null => {
  try { const v = JSON.parse(t); return v && typeof v === 'object' ? v : null; } catch { return null; }
};
type Outcome = { ok: true } | { ok: false; lost: boolean; why: string };
/** POST /clear：200 {"ok":true}；409 {"ok":false,"why":…}；status 0 是沒送到。 */
export function rowOutcome(got: Got<string>): Outcome {
  if (got.ok) return { ok: true };
  if (got.status === 0) return { ok: false, lost: true, why: '' };
  const v = json(got.why);
  return { ok: false, lost: false, why: whyWord(typeof v?.why === 'string' ? v.why : got.why) };
}
/** POST /clear-stale：被拒的 "<id>: <reason>" → id → reason；讀不懂時 '*' 代表這個 registry 全部；沒送到是 null。 */
export function staleOutcome(got: Got<string>): Map<string, string> | null {
  if (!got.ok && got.status === 0) return null;
  const v = json(got.ok ? got.data : got.why), out = new Map<string, string>();
  if (!v || !Array.isArray(v.refused)) return got.ok ? out : out.set('*', 'station 回了 ' + got.status);
  for (const line of v.refused) {
    const s = String(line), at = s.indexOf(': ');
    if (at > 0) out.set(s.slice(0, at), s.slice(at + 2));
  }
  return out;
}

type Project = { root: string; gone?: boolean; unreadable?: number; mapAt?: string | number | null; build?: { name: string; files: number }[] };
type View = ReturnType<typeof viewOf>;
type Act = { cleared: Cleared; errors: ReadonlyMap<string, string>; offline: boolean; clear(keys: string[], force: boolean, bulk: boolean): void; toast: ReactNode };
type LineProps = { now: number; act: Act; picked: string[]; onPick(key: string, on: boolean): void };
const LINK = 'text-primary underline underline-offset-4';
const CODE = 'font-mono text-xs [overflow-wrap:anywhere]';
const nameOf = (r: Row) => (r.task ? '「' + (Array.from(r.task).length > 24 ? Array.from(r.task).slice(0, 24).join('') + '…' : r.task) + '」' : '未命名 session ' + r.id.slice(0, 8));

/** 中間截斷：頭讓位，尾巴 6 個字留著，路徑只差在結尾也分得出來。 */
function Mid({ text }: { text: string }) {
  const seg = Array.from(text), at = seg.length > 14 ? seg.length - 6 : seg.length;
  return <span className="ls-mid" dir="auto" title={text}><span className="ls-mid-h">{seg.slice(0, at).join('')}</span>{at < seg.length && <span className="ls-mid-t">{seg.slice(at).join('')}</span>}</span>;
}
function Cmd({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  const copy = () => void navigator.clipboard?.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 2000); });
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md bg-muted px-4 py-2 text-[var(--sd-muted-ink)]">
      <code className={'min-w-0 flex-[1_1_20rem] ' + CODE}>{text}</code>
      <Button variant="outline" size="sm" data-action="copy-cmd" onClick={copy}>{done ? '已複製' : '複製指令'}</Button>
    </div>
  );
}
function Pick({ id, label, value, opts, onPick }: { id: string; label: string; value: string; opts: { v: string; main: string; sub?: string; n: number }[]; onPick(v: string): void }) {
  const [open, setOpen] = useState(false);
  const cur = opts.find((o) => o.v === value) ?? { v: value, main: value, n: 0 };
  return (
    <div className="relative flex min-w-0 flex-col gap-1" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <span className="text-xs text-muted-foreground" id={id + '-l'}>{label}</span>
      <Button variant="outline" className="min-w-32 max-w-64 justify-between" aria-haspopup="listbox" aria-expanded={open} aria-labelledby={`${id}-l ${id}-v`} onClick={() => setOpen(!open)}>
        <span id={id + '-v'} className="truncate">{cur.main}</span><ChevronDown aria-hidden="true" />
      </Button>
      {open && (
        <div role="listbox" aria-label={label} className="ls-pop">
          {opts.map((o) => (
            <button key={o.v} type="button" role="option" aria-selected={o.v === value} className="ls-opt" title={o.sub} onClick={() => { onPick(o.v); setOpen(false); }}>
              <span className="flex min-w-0 flex-1 flex-col gap-1"><Mid text={o.main} />{o.sub && <code className="font-mono text-xs text-muted-foreground">{o.sub}</code>}</span>
              <span className="tabular-nums text-muted-foreground">{o.n}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
function Head({ f, onSort }: { f: Filter; onSort(k: SortKey): void }) {
  return (
    <thead><tr>
      <th scope="col"><span className="sr-only">選來比較</span></th>
      {COLS.map(([k, word, isNum]) => {
        const on = f.sort === k, Ico = on ? (f.dir > 0 ? ArrowUp : ArrowDown) : ArrowUpDown;
        return (
          <th key={k} scope="col" aria-sort={on ? (f.dir > 0 ? 'ascending' : 'descending') : 'none'} className={(isNum ? 'ls-num ' : '') + 'ls-c-' + k}>
            <button type="button" className="ls-sort" data-on={on ? '' : undefined} onClick={() => onSort(k)}>{word}<Ico className="size-4" aria-hidden="true" /></button>
          </th>
        );
      })}
      <th scope="col"><span className="sr-only">動作</span></th>
    </tr></thead>
  );
}
function Line({ r, now, act, picked, onPick }: LineProps & { r: Row }) {
  const st = stateOf(r, act.cleared), fresh = st === 'stale' && isFresh(r, now), err = act.errors.get(r.key);
  const on = picked.includes(r.key), fr = 'fr-' + r.id, open = hrefOf('session', r.id);
  return (
    <>
      <tr data-key={r.key} data-st={st} aria-selected={on || undefined}>
        <td className="text-center">
          <input type="checkbox" className="mt-1 size-4 accent-primary disabled:opacity-40" checked={on} disabled={!r.hasDetail} onChange={(e) => onPick(r.key, e.target.checked)}
            aria-label={`選「${r.task || '未命名 ' + r.id.slice(0, 8)}」來比較`} aria-describedby={r.hasDetail ? undefined : 'no-transcript'} title={r.hasDetail ? undefined : '沒有對話紀錄，沒有細節可比'} />
        </td>
        <td className="min-w-0">
          <a className={'ls-task' + (r.task ? '' : ' font-normal text-muted-foreground')} href={open} dir="auto">{r.task || '未命名 session'}</a>
          <div className="flex min-w-0 items-baseline gap-1 text-xs text-muted-foreground"><Mid text={r.reg} /><span aria-hidden="true">·</span><code className="shrink-0 font-mono">{r.id.slice(0, 8)}</code></div>
          {fresh && <p className="ls-fresh" id={fr}>{relLabel(r.updated, now)}還有動作。station 只清 12 小時沒動的；確定那個 Claude Code 已經關了，再按「仍然清掉」。</p>}
          {r.ask && <div className="mt-1 flex min-w-0 gap-2 text-xs text-muted-foreground" title={r.ask}><span className="shrink-0 text-foreground">要求</span><span className="truncate" dir="auto">{r.ask}</span></div>}
        </td>
        <td className="ls-c-stage">
          <span className="block font-mono text-xs">{r.stage ?? <Missing />}</span>
          {r.steps
            ? <span className="flex items-center gap-2 text-xs"><span className="ls-prog" aria-hidden="true"><span style={{ inlineSize: Math.round((r.step / r.steps) * 100) + '%' }} /></span><span className="tabular-nums text-muted-foreground">{r.step}/{r.steps}</span></span>
            : <span className="text-xs text-muted-foreground">還沒排路線</span>}
        </td>
        <td className="ls-num ls-c-burn tabular-nums">{tok(r.burn) ?? <Missing />}</td>
        <td className="ls-num tabular-nums">{money(r.usd)}</td>
        <td><span className="ls-pill" data-st={st}>{STATE_WORD[st]}</span>{st === 'live' && r.running !== null && <span className="block text-xs tabular-nums text-muted-foreground">{r.running} 個 agent</span>}</td>
        <td className="ls-c-started text-xs tabular-nums text-muted-foreground" title={r.started ? fullLabel(r.started) : undefined}>{r.started ? dateLabel(r.started, now) : <Missing />}</td>
        <td className="text-xs tabular-nums text-muted-foreground" title={fullLabel(r.updated)}>{relLabel(r.updated, now)}</td>
        <td className="text-end">
          {st === 'stale' ? (
            <Button variant="outline" size="sm" data-action="clear-row" data-force={fresh ? '1' : undefined} aria-describedby={fresh ? fr : act.offline ? 'ro-why' : undefined}
              aria-invalid={err ? true : undefined} disabled={act.offline} onClick={() => act.clear([r.key], fresh, false)}>
              {fresh ? '仍然清掉' : '清掉'}<span className="sr-only">{nameOf(r)}</span>
            </Button>
          ) : st === 'live' ? <a className={LINK} href={open}>打開</a> : null}
        </td>
      </tr>
      {err && (
        <tr className="ls-err"><td /><td colSpan={8}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2"><p className="m-0 max-w-[65ch]">{err}</p><a className={LINK} href={open}>打開這個 session</a></div>
        </td></tr>
      )}
    </>
  );
}
function StaleBody({ v, f, line, plugin }: { v: View; f: Filter; line: LineProps; plugin: string }) {
  const n = v.stale.length;
  if (!n && f.state !== 'stale') return null;
  const { act, now } = line;
  const regs = new Set(v.stale.map((r) => r.root)).size, old = v.stale.filter((r) => !isFresh(r, now)), nf = n - old.length;
  const say = n
    ? `登記還開著，卻找不到在跑的 Claude Code，所以一直掛在首頁上${regs > 1 ? `；分在 ${regs} 個 registry` : ''}。清掉後移到「已結束」，紀錄都留著。${nf ? `其中 ${nf} 個 12 小時內還有動作，要一個一個確認。` : ''}`
    : '沒有要清的。首頁上只剩在跑和等你的 session。';
  return (
    <tbody data-block="list-stale" aria-labelledby="stale-h">
      <tr className="ls-grp"><th colSpan={9} scope="colgroup">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <div className="flex min-w-0 flex-[1_1_24rem] flex-col gap-1">
            <span className="text-sm font-semibold" id="stale-h">停了沒收 <span className="tabular-nums">{n}</span></span>
            <span className="text-muted-foreground">{say}</span>
          </div>
          {old.length > 0 && (
            <Button data-action="clear" disabled={act.offline} aria-describedby={act.offline ? 'ro-why' : undefined}
              onClick={() => act.clear(old.map((r) => r.key), false, true)}>{(nf ? '清掉其中 ' : '清掉這 ') + old.length + ' 個'}</Button>
          )}
        </div>
        {act.offline && n > 0 && (
          <div className="mt-4 flex flex-col gap-2">
            <p className="m-0" id="ro-why">這一頁是存成檔案的副本，送不出清除。到終端機一個一個清：</p>
            <Cmd text={`node ${plugin}/scripts/task.js clear <id> --root "<registry>"`} />
          </div>
        )}
      </th></tr>
      {v.stale.slice(0, PER).map((r) => <Line key={r.key} r={r} {...line} />)}
      {n > PER && <tr><td colSpan={9} className="text-[13px] text-muted-foreground">先列出前 {PER} 個；清掉後其餘 {n - PER} 個會補上來。</td></tr>}
    </tbody>
  );
}
function RestBody({ v, f, line, label, onReset }: { v: View; f: Filter; line: LineProps; label(root: string): string; onReset(): void }) {
  if (f.state === 'stale') return null;
  const n = v.rest.length;
  if (!n && !v.stale.length) {
    return (
      <tbody data-block="list-rows"><tr><td colSpan={9}>
        <p className="m-0 max-w-[65ch]"><b>沒有符合的 session。</b>{filterWords(f, label)}</p>
        <Button variant="outline" className="mt-2" data-action="reset-filters" onClick={onReset}>清掉篩選，看全部</Button>
      </td></tr></tbody>
    );
  }
  const p = Math.min(Math.max(1, f.page), Math.max(1, Math.ceil(n / PER)));
  const live = v.rest.filter((r) => stateOf(r, line.act.cleared) === 'live').length;
  return (
    <tbody data-block="list-rows" aria-labelledby={v.stale.length && n ? 'rest-h' : undefined}>
      {v.stale.length > 0 && n > 0 && (
        <tr className="ls-grp ls-grp-rest"><th colSpan={9} scope="colgroup">
          <span className="flex flex-col gap-1">
            <span className="text-sm font-semibold" id="rest-h">其餘 <span className="tabular-nums">{n}</span></span>
            <span className="text-muted-foreground">在跑 {live}、已結束 {n - live}，依{sortWord(f)}排</span>
          </span>
        </th></tr>
      )}
      {v.rest.slice((p - 1) * PER, p * PER).map((r) => <Line key={r.key} r={r} {...line} />)}
    </tbody>
  );
}
function Pager({ n, f, stale, onPage }: { n: number; f: Filter; stale: boolean; onPage(p: number): void }) {
  const pages = Math.ceil(n / PER);
  if (f.state === 'stale' || pages <= 1) return null;
  const p = Math.min(Math.max(1, f.page), pages), from = (p - 1) * PER;
  return (
    <nav aria-label="清單的分頁" className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
      <span className="text-muted-foreground">{stale ? '其餘的' : ''}第 <span className="tabular-nums">{from + 1}–{Math.min(n, from + PER)}</span> 個，共 <span className="tabular-nums">{n}</span> 個</span>
      <div className="flex flex-wrap gap-1">
        <Button variant="outline" size="sm" disabled={p === 1} onClick={() => onPage(p - 1)}>上一頁</Button>
        {Array.from({ length: pages }, (_, i) => (
          <Button key={i} variant={i + 1 === p ? 'secondary' : 'outline'} size="sm" aria-current={i + 1 === p ? 'page' : undefined} aria-label={`第 ${i + 1} 頁`} onClick={() => onPage(i + 1)}>{i + 1}</Button>
        ))}
        <Button variant="outline" size="sm" disabled={p === pages} onClick={() => onPage(p + 1)}>下一頁</Button>
      </div>
    </nav>
  );
}
function RegNote({ root, p, n, label, now, plugin }: { root: string; p: Project | undefined; n: number; label: string; now: number; plugin: string }) {
  if (!p) return null;
  const head = (t: string) => <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1"><h2 className="text-base font-semibold">{t}</h2><code className={CODE + ' text-muted-foreground'}>{root}</code></div>;
  const box = 'flex flex-col gap-4 rounded-[10px] border p-4';
  if (p.gone) {
    return (
      <section data-block="list-registry" data-state="gone" aria-label="選中的 registry" className={box}>
        {head('這個 registry 不在了')}
        <p className="m-0 max-w-[65ch]">這裡已經沒有 <code className={CODE}>.fankeel/sessions/</code>，所以清單是空的。它會一直留在 registry 選單裡，直到用名字忘掉它：</p>
        <Cmd text={`node ${plugin}/scripts/station.js --forget "${root}"`} />
      </section>
    );
  }
  const build = p.build ?? [], bad = p.unreadable ?? 0, map = toMs(p.mapAt);
  const facts: [string, string | null][] = [['session', n + ' 個'], ['解析不了的 session 檔', bad + ' 個'],
    ['map.md', Number.isFinite(map) ? '更新於 ' + dateLabel(map, now) : null], ['build 資料夾', build.length ? build.length + ' 個' : null]];
  return (
    <section data-block="list-registry" data-state="selected" aria-label="選中的 registry" className={box}>
      {head(label)}
      <dl className="m-0 flex flex-wrap gap-x-8 gap-y-2">
        {facts.map(([k, val]) => <div key={k} className="flex flex-col gap-1"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="m-0 tabular-nums">{val ?? <Missing />}</dd></div>)}
      </dl>
      {build.length > 0 && <p className="m-0 text-xs text-muted-foreground">最新的：{build.slice(0, 3).map((b) => `${b.name}（${b.files} 個檔）`).join('、')}</p>}
      {bad > 0 && <p className="m-0 max-w-[65ch] text-xs">有 session 檔解析不了：等那個 session 寫完再看一次；一直都在就是檔案壞了，到 <code className={CODE}>.fankeel/sessions/</code> 刪掉壞掉的 .json。</p>}
    </section>
  );
}

/** 這一版只在本地把列標成清掉；Task 2 換成 8 秒復原加 POST。 */
function useClear(_rows: Row[], p: PageProps): Act {
  const [cleared, setCleared] = useState<Set<string>>(() => new Set());
  return { cleared, errors: new Map(), offline: p.data?.serve !== true, toast: null, clear: (keys) => setCleared((c) => new Set([...c, ...keys])) };
}

export function List(props: PageProps) {
  const { data, load, now, route, reload } = props;
  const rows = useMemo(() => rowsOf(data?.sessions ?? []), [data]);
  const [f, setF] = useState<Filter>(() => ({ ...START, reg: route.query.get('reg') ?? '' }));
  const [picked, setPicked] = useState<string[]>([]);
  const act = useClear(rows, props);
  const rawProjects = data?.projects, rawPlugin = data?.plugin;
  const projects: Project[] = Array.isArray(rawProjects) ? rawProjects : [];
  const plugin = typeof rawPlugin === 'string' ? rawPlugin : '<plugin>';
  const c = countsOf(rows, act.cleared), v = viewOf(rows, f, act.cleared);
  v.stale.sort((a, b) => Number(act.errors.has(b.key)) - Number(act.errors.has(a.key)));
  const label = (root: string) => c.regs.get(root)?.label ?? root;
  const set = (x: Partial<Filter>) => setF((o) => ({ ...o, ...x, page: 1 }));
  const reset = () => setF((o) => ({ ...START, sort: o.sort, dir: o.dir }));
  const sortBy = (k: SortKey) => setF((o) => ({ ...o, sort: k, page: 1, dir: o.sort === k ? (o.dir === 1 ? -1 : 1) : k === 'task' || k === 'stage' || k === 'state' ? 1 : -1 }));
  const onPick = (key: string, on: boolean) => setPicked((p) => [...p.filter((k) => k !== key), ...(on ? [key] : [])].slice(-2));
  const line: LineProps = { now, act, picked, onPick };
  const stages = [...c.stages.keys()].sort((a, b) => (ROUTE.indexOf(a) + 1 || 99) - (ROUTE.indexOf(b) + 1 || 99));
  const state = !data ? (load.loading ? 'loading' : 'error') : rows.length ? 'ok' : 'empty';
  const cmp = hrefOf('sessions') + '?cmp=' + encodeURIComponent(picked.map((k) => k.split('|')[0]).join(','));
  return (
    <div data-block="list-screen" className="flex max-w-[88rem] flex-col gap-6">
      <header data-block="list-head" className="flex flex-col gap-2">
        <nav aria-label="位置" className="flex items-center gap-1 text-xs text-muted-foreground">
          <a className="inline-flex min-h-6 items-center hover:text-foreground hover:underline" href={hrefOf('sessions')}>Sessions</a>
          <ChevronRight className="size-3" aria-hidden="true" /><span aria-current="page">全部清單</span>
        </nav>
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h1 className="text-xl font-semibold">全部清單</h1>
          <p className="m-0 text-[13px] text-muted-foreground">{data ? <><span className="tabular-nums">{c.all}</span> 個 session · <span className="tabular-nums">{c.regs.size}</span> 個 registry</> : <Missing />}</p>
          <a className={'ms-auto inline-flex min-h-6 items-center text-[13px] ' + LINK} href={hrefOf('live')}>只看進行中的</a>
        </div>
      </header>
      <form data-block="list-filters" className="flex flex-wrap items-end gap-x-6 gap-y-4" role="search" aria-label="篩選清單" onSubmit={(e) => e.preventDefault()}>
        <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-1 sm:max-w-96">
          <label htmlFor="list-q" className="text-xs text-muted-foreground">找 session</label>
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute start-2 size-4 text-muted-foreground" aria-hidden="true" />
            <input id="list-q" type="search" autoComplete="off" aria-describedby="list-q-help" placeholder="任務、id、registry 或要求" value={f.q} onChange={(e) => set({ q: e.target.value })}
              className="h-9 w-full min-w-0 rounded-md border border-input bg-background ps-8 pe-2 text-sm transition-colors duration-150 hover:border-ring" />
          </div>
          <span id="list-q-help" className="sr-only">比對任務名稱、session id、registry 與要求</span>
        </div>
        <fieldset className="m-0 flex min-w-0 flex-col gap-1 border-0 p-0">
          <legend className="text-xs text-muted-foreground">狀態</legend>
          <div className="flex flex-wrap gap-1">
            {(['all', 'live', 'stale', 'down'] as const).map((k) => (
              <label key={k} className="ls-chip">
                <input type="radio" name="list-st" value={k} checked={f.state === k} onChange={() => set({ state: k })} />
                <span>{k === 'all' ? '全部' : STATE_WORD[k]}</span><span className="text-xs tabular-nums opacity-80">{c[k]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <Pick id="list-reg" label="Registry" value={f.reg} onPick={(reg) => set({ reg })}
          opts={[{ v: '', main: '全部', n: c.all }, ...[...c.regs].sort((a, b) => b[1].n - a[1].n).map(([root, g]) => ({ v: root, main: g.label, sub: root, n: g.n }))]} />
        <Pick id="list-stg" label="停在哪一站" value={f.stage} onPick={(stage) => set({ stage })} opts={[{ v: '', main: '全部', n: c.all }, ...stages.map((s) => ({ v: s, main: s, n: c.stages.get(s) ?? 0 }))]} />
        <p className="m-0 ms-auto flex min-h-9 items-center gap-2 text-[13px] text-muted-foreground" role="status">
          <span>符合 <span className="tabular-nums">{v.stale.length + v.rest.length}</span> 個</span>
          {(f.q || f.state !== 'all' || f.reg || f.stage) && <Button variant="ghost" size="sm" data-action="reset-filters" onClick={reset}>清掉篩選</Button>}
        </p>
      </form>
      {f.reg && <RegNote root={f.reg} p={projects.find((x) => x.root === f.reg)} n={c.regs.get(f.reg)?.n ?? 0} label={label(f.reg)} now={now} plugin={plugin} />}
      <div data-block="list-table" data-state={state} className="min-w-0" aria-busy={state === 'loading' || undefined}>
        <span id="no-transcript" className="sr-only">沒有對話紀錄的 session 沒有細節可比，不能勾。</span>
        {data && load.error && <p data-state="stale" className="mb-2 text-xs text-muted-foreground">{load.error.why} · 最後讀到 {readAtLabel(load.readAt)}，下面是那時的資料</p>}
        {state === 'error' ? (
          <div role="alert" className="flex flex-wrap items-center gap-4 rounded-lg border border-destructive/40 p-4 text-sm">
            <p className="m-0 flex-1"><b>讀不到清單。</b>{load.error?.why ?? '還沒讀到 station-data.js'}；{load.error?.next ?? '確認 station 還開著，再讀一次。'}</p>
            <Button variant="outline" onClick={reload}>重新讀取清單</Button>
          </div>
        ) : state === 'empty' ? (
          <p className="m-0 max-w-[65ch] text-sm"><b>還沒有 session。</b>在任何專案的 Claude Code 裡打 <code className="font-mono text-xs">/fankeel</code> 開一個任務，它就會出現在這裡，每 3 秒更新一次。</p>
        ) : (
          <>
            <div className="sd-scroll">
              <table className="ls-table">
                <caption className="sr-only">全部 session：停了沒收的排在最上面，其餘依{sortWord(f)}排</caption>
                <colgroup><col className="ls-w-pick" /><col /><col className="ls-w-stg" /><col className="ls-w-n" /><col className="ls-w-usd" /><col className="ls-w-st" /><col className="ls-w-d" /><col className="ls-w-d2" /><col className="ls-w-act" /></colgroup>
                <Head f={f} onSort={sortBy} />
                {state === 'loading'
                  ? <tbody>{Array.from({ length: 6 }, (_, i) => <tr key={i}><td colSpan={9}><span className="block h-4 w-3/5 bg-muted motion-safe:animate-pulse [animation-iteration-count:3]" /></td></tr>)}</tbody>
                  : <><StaleBody v={v} f={f} line={line} plugin={plugin} /><RestBody v={v} f={f} line={line} label={label} onReset={reset} /></>}
              </table>
            </div>
            <Pager n={v.rest.length} f={f} stale={v.stale.length > 0} onPage={(page) => setF((o) => ({ ...o, page }))} />
          </>
        )}
      </div>
      {picked.length > 0 && (
        <div data-block="list-selbar" className="ls-selbar" role="region" aria-label="勾來比較的 session">
          <span>已勾 <b className="tabular-nums">{picked.length}</b> 個</span>
          <span className="text-xs text-muted-foreground">最多兩個；再勾會換掉最早勾的</span>
          {picked.length < 2
            ? <Button variant="outline" size="sm" disabled data-action="compare">再勾一個才能比較</Button>
            : <Button size="sm" asChild data-action="compare"><a href={cmp}>比較這兩個</a></Button>}
          <Button variant="ghost" size="sm" data-action="unpick" onClick={() => setPicked([])}>取消勾選</Button>
        </div>
      )}
      {act.toast}
    </div>
  );
}
```

再寫樣式：

In `station-ui/src/components/List.css`, write:

```css
/* station-ui/src/components/List.css — F4 全部清單（mockup-F4.html:323-487）。類名一律 ls-：各頁 CSS 打成同一支 app.css，不跟別頁撞。 */
.ls-table { inline-size: 100%; min-inline-size: 60rem; table-layout: fixed; border-collapse: collapse; font-size: 14px; line-height: 1.7; }
.ls-table th, .ls-table td { padding: 8px; text-align: start; vertical-align: top; border-block-end: 1px solid var(--border); }
.ls-table thead th { padding-block: 4px; font-size: 12px; font-weight: 500; color: var(--muted-foreground); white-space: nowrap; }
.ls-table .ls-num { text-align: end; white-space: nowrap; }
.ls-w-pick { inline-size: 40px; } .ls-w-stg { inline-size: 120px; } .ls-w-n { inline-size: 80px; } .ls-w-usd { inline-size: 88px; } .ls-w-st { inline-size: 112px; } .ls-w-d { inline-size: 64px; } .ls-w-d2 { inline-size: 88px; } .ls-w-act { inline-size: 112px; }
.ls-sort { display: inline-flex; align-items: center; gap: 4px; min-block-size: 32px; padding-inline: 4px; margin-inline: -4px; border: 0; border-radius: 4px; background: transparent; color: inherit; font: inherit; cursor: pointer; transition: color 150ms ease-out, background-color 150ms ease-out; }
.ls-sort:hover, .ls-chip:hover, .ls-opt:hover { color: var(--foreground); background: color-mix(in oklch, var(--muted) 70%, transparent); }
.ls-sort:active { background: var(--muted); } .ls-sort[data-on] { color: var(--foreground); font-weight: 600; }
.ls-num .ls-sort { flex-direction: row-reverse; }
.ls-grp th { padding: 16px 8px 8px; font-size: 13px; font-weight: 400; color: var(--foreground); white-space: normal; }
.ls-grp-rest th { padding-block-start: 32px; }
tbody[data-block="list-stale"] .ls-grp th { padding-block: 16px; background: color-mix(in oklch, var(--muted) 70%, transparent); }
tbody[data-block="list-stale"] tr:not(.ls-grp) td { background: color-mix(in oklch, var(--muted) 30%, transparent); }
tbody[data-block="list-stale"] .text-muted-foreground, .ls-table tbody tr:hover .text-muted-foreground { color: var(--sd-muted-ink); }
.ls-table tbody tr:not(.ls-grp):hover td { background: color-mix(in oklch, var(--muted) 50%, transparent); }
.ls-table tr[aria-selected="true"] td { background: color-mix(in oklch, var(--primary) 6%, transparent); }
.ls-table tr.ls-err td { background: color-mix(in oklch, var(--destructive) 6%, transparent); }
.ls-task { display: block; min-block-size: 24px; font-weight: 500; overflow-wrap: anywhere; }
.ls-task:hover { text-decoration: underline; text-underline-offset: 4px; }
.ls-fresh { margin: 4px 0 0; max-inline-size: 60ch; font-size: 12px; line-height: 1.5; color: var(--sd-warn); }
.ls-pill { display: inline-flex; padding-inline: 8px; border-radius: 4px; font-size: 12px; line-height: 22px; white-space: nowrap; }
.ls-pill[data-st="live"] { color: var(--sd-ok); box-shadow: inset 0 0 0 1px currentColor; }
.ls-pill[data-st="stale"] { color: var(--sd-warn); box-shadow: inset 0 0 0 1px currentColor; font-weight: 500; }
.ls-pill[data-st="down"] { color: var(--muted-foreground); padding-inline: 0; }
.ls-prog { display: block; flex: 1; block-size: 4px; border-radius: 2px; background: var(--muted); overflow: hidden; }
.ls-prog > span { display: block; block-size: 100%; background: var(--muted-foreground); }
.ls-mid { display: inline-flex; min-inline-size: 0; max-inline-size: 100%; } .ls-mid-t { flex-shrink: 0; white-space: nowrap; }
.ls-mid-h { min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ls-chip { position: relative; display: inline-flex; align-items: center; gap: 8px; min-block-size: 36px; padding-inline: 8px; border: 1px solid var(--border); border-radius: 6px; font-size: 13px; cursor: pointer; transition: background-color 150ms ease-out; }
.ls-chip input { position: absolute; inset: 0; margin: 0; opacity: 0; cursor: pointer; }
.ls-chip:has(input:checked) { background: var(--primary); color: var(--primary-foreground); border-color: var(--primary); font-weight: 500; }
.ls-chip:has(input:focus-visible) { outline: 2px solid var(--ring); outline-offset: 2px; }
.ls-pop, .ls-selbar, .ls-toast { border: 1px solid var(--border); border-radius: 10px; background: var(--popover); color: var(--popover-foreground); box-shadow: 0 4px 12px color-mix(in oklch, var(--foreground) 12%, transparent); }
.ls-pop { position: absolute; inset-block-start: 100%; inset-inline-start: 0; z-index: 30; display: flex; flex-direction: column; inline-size: min(28rem, 90vw); max-block-size: 60vh; overflow: auto; margin-block-start: 4px; padding: 8px; }
.ls-opt { display: flex; align-items: center; gap: 16px; min-block-size: 36px; padding: 4px 8px; border: 0; border-radius: 6px; background: transparent; color: inherit; font: inherit; font-size: 13px; text-align: start; cursor: pointer; }
.ls-opt[aria-selected="true"] { background: var(--muted); font-weight: 600; }
.ls-selbar { position: sticky; inset-block-end: 16px; z-index: 20; align-self: center; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; padding: 8px 16px; font-size: 13px; }
.ls-toast { position: fixed; inset-block-end: 24px; inset-inline-end: 24px; z-index: 40; display: flex; align-items: center; gap: 8px 16px; max-inline-size: min(36rem, calc(100vw - 32px)); padding-block: 8px; padding-inline: 16px 8px; animation: ls-in 180ms ease-out; }
.ls-toast[data-state="error"] { border-color: color-mix(in oklch, var(--destructive) 50%, var(--border)); }
@keyframes ls-in { from { opacity: 0; translate: 0 8px; } }
@media (max-width: 1099px) { .ls-w-d { inline-size: 0; } .ls-table .ls-c-started { display: none; } }
@media (max-width: 639px) { .ls-table { table-layout: auto; } .ls-table colgroup, .ls-table .ls-c-stage, .ls-table .ls-c-burn { display: none; } .ls-toast { inset-block-end: 16px; } }
@media (prefers-reduced-motion: reduce) { .ls-toast { animation: none; } }
```

4. Run it and watch it pass — `cd station-ui && npx vitest run src/components/List.test.tsx`，12 個 it 全過；`cd station-ui && npm run check`，0 錯（`ArrowUpDown` 不在時照 Risks 換名）。

5. Commit — `git add station-ui/src/components/List.tsx station-ui/src/components/List.css station-ui/src/components/List.test.tsx`，訊息 `feat(station-ui): F4 list screen`。

## Task 2: 清掉：8 秒復原、POST 與被拒的列

**Files:**
- Modify: `station-ui/src/components/List.tsx` — 換掉開頭的 react 與 lucide 兩行 import、加上 `postForm`；把 Task 1 的 `useClear` 整個換成倒數、送出、復原與 toast
- Read: `station-ui/src/lib/fetch.ts` — `postForm(url, fields, fetchImpl?)` 的回傳：2xx `{ ok: true, data: 回應文字 }`、非 2xx `{ ok: false, status, why: 第一行 }`、網路錯 `{ ok: false, status: 0, why: 'network' }`（A 組）
- Read: `station-ui/src/lib/route.ts` — `PageProps.reload`、`data.nonce`
- Read: `scripts/station.js:1237-1279` — `/clear` 只清一列、拒絕在跑的列；`/clear-stale` 清整個 registry 的 stale
- Read: `.fankeel/build/2026-11-17-station-v2/mockup-F4.html` — list-undo 的四種狀態與字（:603-608、:651-661），倒數與停住（:1038-1104）
- Test: `station-ui/src/components/List.test.tsx`

**Flows:** F4

**Interfaces:**
- Consumes: `postForm(url: string, fields: Record<string, string>, fetchImpl?: typeof fetch): Promise<Got<string>>`（`@/lib/fetch`，A 組）；共用介面「JSON 端點」：`/clear` 200 `{"ok":true}`／409 `{"ok":false,"why":"<reason>"}`，`/clear-stale` 200 `{"cleared":<n>,"refused":[]}`／409 `{"cleared":<n>,"refused":["<id>: <reason>"]}`（X 組產出；這組的測試 stub `fetch`）；Task 1 的 `rowOutcome`、`staleOutcome`、`whyWord`、`isFresh`、`UNDO_S`、`type Act`、`nameOf`
- Produces: 仍是 `export function List(props: PageProps): JSX.Element`；`useClear(rows: Row[], p: PageProps): Act` 換成真的版本；畫面多 `[data-block="list-undo"][data-state="sent"|"done"|"error"]` 與 `button[data-action="undo"|"retry"|"show-refused"|"dismiss"]`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. 先讀 `station-ui/src/lib/fetch.ts` 的 `postForm`，確認上面 Read 那一行寫的三種回傳（Risks 第三條）。再寫失敗的測試：把測試檔第一、二行換成

In `station-ui/src/components/List.test.tsx`, replace the first two lines with:

```tsx
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
```

在 import 之後、`const NOW` 之前插入：

In `station-ui/src/components/List.test.tsx`, insert below the import lines:

```tsx
let calls: { url: string; form: URLSearchParams }[] = [];
let reply: (url: string, form: URLSearchParams) => { status: number; body: string };
beforeEach(() => {
  calls = [];
  reply = (url) => ({ status: 200, body: url === '/clear' ? '{"ok":true}' : '{"cleared":1,"refused":[]}' });
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    const form = new URLSearchParams(String(init?.body ?? ''));
    calls.push({ url, form });
    const { status, body } = reply(url, form);
    if (status === 0) throw new TypeError('Failed to fetch');
    return { ok: status >= 200 && status < 300, status, text: async () => body, json: async () => JSON.parse(body) } as unknown as Response;
  }));
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
async function tick(n: number) {
  for (let i = 0; i < n; i++) await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
  await act(async () => { await vi.advanceTimersByTimeAsync(0); });
}
```

再把這段接在檔尾：

In `station-ui/src/components/List.test.tsx`, append at the end:

```tsx
describe('List clear', () => {
  const toast = (c: HTMLElement) => c.querySelector('[data-block="list-undo"]');
  it('the bulk clear waits 8 s, posts once per registry with the nonce, ignores the fresh row it did not ask for, and reloads', async () => {
    vi.useFakeTimers();
    reply = (_url, form) => (form.get('root') === 'F:\\r1' ? { status: 409, body: '{"cleared":1,"refused":["s-new: fresh"]}' } : { status: 200, body: '{"cleared":1,"refused":[]}' });
    const { container, props } = draw();
    fireEvent.click(container.querySelector('[data-action="clear"]')!);
    expect(toast(container)!.textContent).toContain('已清掉 2 個停了沒收的 session，移到「已結束」8 秒內可以復原');
    await tick(7);
    expect(calls).toEqual([]);
    await tick(1);
    expect(calls.map((c) => [c.url, c.form.get('root'), c.form.get('nonce')])).toEqual([['/clear-stale', 'F:\\r1', 'n1'], ['/clear-stale', 'F:\\r2', 'n1']]);
    expect([toast(container)!.getAttribute('data-state'), container.querySelector('.ls-err')]).toEqual(['done', null]);
    expect(props.reload).toHaveBeenCalledTimes(1);
  });
  it('復原清除 inside the 8 s puts the rows back and posts nothing', async () => {
    vi.useFakeTimers();
    const { container } = draw();
    fireEvent.click(container.querySelector('[data-action="clear"]')!);
    await tick(3);
    fireEvent.click(screen.getByRole('button', { name: '復原清除' }));
    expect(ids(container, 'list-stale')).toEqual(['s-new', 's-old2', 's-old1']);
    await tick(10);
    expect([calls, toast(container)]).toEqual([[], null]);
  });
  it('仍然清掉 posts that one row with force=1; a row that went live comes back on top with the reason', async () => {
    vi.useFakeTimers();
    reply = () => ({ status: 409, body: '{"ok":false,"why":"that session is running; nothing to clear"}' });
    const { container } = draw();
    fireEvent.click(container.querySelector('tr[data-key^="s-new"] [data-action="clear-row"]')!);
    expect(ids(container, 'list-stale')).toEqual(['s-old2', 's-old1']);
    await tick(8);
    expect(calls.map((c) => [c.url, c.form.get('id'), c.form.get('force')])).toEqual([['/clear', 's-new', '1']]);
    expect(ids(container, 'list-stale')[0]).toBe('s-new');
    expect(container.querySelector('.ls-err')!.textContent).toContain('沒清掉：它又在跑了。');
    expect(toast(container)!.textContent).toContain('清掉 0 個，1 個沒清。');
  });
  it('a filtered bulk clear posts each row, since /clear-stale would also clear the rows the filter hides', async () => {
    vi.useFakeTimers();
    const { container } = draw({ data: DATA([...STALE, ses('s-old3', { state: 'stale', updated: NOW - 40 * H })]) });
    fireEvent.change(screen.getByLabelText('找 session'), { target: { value: 'old1' } });
    fireEvent.click(container.querySelector('[data-action="clear"]')!);
    await tick(8);
    expect(calls.map((c) => [c.url, c.form.get('id'), c.form.get('force')])).toEqual([['/clear', 's-old1', null]]);
  });
  it('a station that does not answer puts every row back and offers 再送一次', async () => {
    vi.useFakeTimers();
    reply = () => ({ status: 0, body: '' });
    const { container } = draw();
    fireEvent.click(container.querySelector('[data-action="clear"]')!);
    await tick(8);
    expect([toast(container)!.getAttribute('data-state'), ids(container, 'list-stale')]).toEqual(['error', ['s-new', 's-old2', 's-old1']]);
    expect(toast(container)!.textContent).toContain('沒送到 station');
    reply = () => ({ status: 200, body: '{"cleared":1,"refused":[]}' });
    fireEvent.click(screen.getByRole('button', { name: '再送一次' }));
    await tick(8);
    expect(toast(container)!.getAttribute('data-state')).toBe('done');
  });
});
```

2. Run it and watch it fail.

```
cd station-ui && npx vitest run src/components/List.test.tsx
```

Expected: 前 12 個過，`List clear` 的 5 個失敗（找不到 `[data-block="list-undo"]`、`calls` 一直是空的）。

3. Write the minimal implementation. 把 `List.tsx` 開頭 react 與 lucide-react 那兩行 import 換成下面三行：

In `station-ui/src/components/List.tsx`, replace the `react` and `lucide-react` import lines with:

```tsx
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, ChevronRight, CircleCheck, Search, X } from 'lucide-react';
import { postForm } from '@/lib/fetch';
```

再把 Task 1 的 `useClear`（從它上面那行 `/** 這一版只在本地把列標成清掉…` 註解到函式結尾的 `}`）整段換成：

In `station-ui/src/components/List.tsx`, replace the whole `useClear` function and its comment with:

```tsx
type Job = { keys: string[]; force: boolean; bulk: boolean };
type Note = { kind: 'sent' | 'done' | 'error'; what: string; when: string; retry?: Job; show?: boolean };

/** 清掉：列先標成清掉（移出停了沒收），倒數 UNDO_S 秒才送；滑鼠或焦點在 toast 上時倒數停住；倒數中離開這頁就立刻送。 */
function useClear(rows: Row[], p: PageProps): Act {
  const [cleared, setCleared] = useState<Set<string>>(() => new Set());
  const [errors, setErrors] = useState<Map<string, string>>(() => new Map());
  const [note, setNote] = useState<Note | null>(null);
  const [left, setLeft] = useState(0);
  const [held, setHeld] = useState(false);
  const job = useRef<Job | null>(null);
  const live = useRef({ rows, p });
  live.current = { rows, p };
  const offline = p.data?.serve !== true;
  const mark = (keys: string[], on: boolean) => setCleared((c) => { const n = new Set(c); for (const k of keys) { if (on) n.add(k); else n.delete(k); } return n; });

  const send = async (j: Job) => {
    const { rows: all, p: q } = live.current;
    const rawNonce = q.data?.nonce, nonce = typeof rawNonce === 'string' ? rawNonce : '';
    const byRoot = new Map<string, Row[]>();
    for (const r of all) if (j.keys.includes(r.key)) byRoot.set(r.root, [...(byRoot.get(r.root) ?? []), r]);
    const back = new Map<string, string>();
    let lost = false, posts = 0;
    for (const [root, rs] of byRoot) {
      // /clear-stale 清掉這個 registry 每一個 stale，篩選藏起來的也算：只有它的舊列全在這批裡才用它。
      const old = all.filter((r) => r.root === root && r.state === 'stale' && !isFresh(r, q.now));
      if (j.bulk && old.every((r) => j.keys.includes(r.key))) {
        posts++;
        const out = staleOutcome(await postForm('/clear-stale', { root, nonce }));
        if (!out) { lost = true; rs.forEach((r) => back.set(r.key, '')); continue; }
        for (const r of rs) { const why = out.get(r.id) ?? out.get('*'); if (why !== undefined) back.set(r.key, whyWord(why)); }
        continue;
      }
      for (const r of rs) {
        posts++;
        const out = rowOutcome(await postForm('/clear', { root, id: r.id, nonce, ...(j.force ? { force: '1' } : {}) }));
        if (!out.ok) { back.set(r.key, out.why); lost ||= out.lost; }
      }
    }
    const failed = [...back.keys()];
    mark(failed, false);
    setErrors((e) => { const n = new Map(e); back.forEach((w, k) => { if (w) n.set(k, w); }); return n; });
    if (lost) setNote({ kind: 'error', what: `沒送到 station：${location.host} 沒回應。`, when: `這 ${failed.length} 個都還沒清，已放回「停了沒收」。`, retry: { ...j, keys: failed } });
    else if (failed.length) setNote({ kind: 'error', what: `清掉 ${j.keys.length - failed.length} 個，${failed.length} 個沒清。`, when: '沒清的放回「停了沒收」最上面，寫著原因。', show: true });
    else setNote((n) => n && { ...n, kind: 'done', when: `已送給 station（${posts > 1 ? posts + ' 次' : '一次'}），不能再復原。` });
    q.reload();
  };
  const commit = () => {
    const j = job.current;
    job.current = null; setLeft(0);
    if (j) { setNote((n) => n && { ...n, kind: 'done', when: '送給 station 中…' }); void send(j); }
  };
  const clear = (keys: string[], force: boolean, bulk: boolean) => {
    if (!keys.length || offline) return;
    if (job.current) commit();
    job.current = { keys, force, bulk };
    mark(keys, true);
    setErrors((e) => { const n = new Map(e); keys.forEach((k) => n.delete(k)); return n; });
    const one = !bulk && keys.length === 1 ? rows.find((r) => r.key === keys[0]) : undefined;
    setNote({ kind: 'sent', what: one ? `已清掉${nameOf(one)}，移到「已結束」` : `已清掉 ${keys.length} 個停了沒收的 session，移到「已結束」`, when: '' });
    setLeft(UNDO_S);
  };
  const undo = () => { const j = job.current; job.current = null; setLeft(0); setNote(null); if (j) mark(j.keys, false); };
  useEffect(() => {
    if (left <= 0 || held) return;
    const t = setTimeout(() => (left === 1 ? commit() : setLeft(left - 1)), 1000);
    return () => clearTimeout(t);
  }, [left, held]);
  useEffect(() => () => { const j = job.current; job.current = null; if (j) void send(j); }, []);

  const toast = note && (
    <div data-block="list-undo" data-state={note.kind} className="ls-toast" role={note.kind === 'error' ? 'alert' : 'status'}
      onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      {note.kind !== 'error' && <CircleCheck className="size-4 shrink-0 text-[var(--sd-ok)]" aria-hidden="true" />}
      <div className="min-w-0 flex-1">
        <p className="m-0 [overflow-wrap:anywhere]">{note.kind === 'error' ? <><b>{note.what}</b>{note.when}</> : note.what}</p>
        {note.kind !== 'error' && <p className="m-0 text-xs text-muted-foreground">{note.kind === 'sent' ? `${left} 秒內可以復原；之後才真的送給 station。` : note.when}</p>}
      </div>
      {note.kind === 'sent' && <Button variant="outline" size="sm" data-action="undo" onClick={undo}>復原清除</Button>}
      {note.retry && <Button variant="outline" size="sm" data-action="retry" onClick={() => note.retry && clear(note.retry.keys, note.retry.force, note.retry.bulk)}>再送一次</Button>}
      {note.show && <Button variant="outline" size="sm" data-action="show-refused" onClick={() => document.querySelector('.ls-err')?.scrollIntoView?.({ block: 'center' })}>看沒清掉的</Button>}
      <Button variant="ghost" size="icon" data-action="dismiss" aria-label="關閉通知" onClick={() => { if (job.current) commit(); setNote(null); }}><X aria-hidden="true" /></Button>
    </div>
  );
  return { cleared, errors, offline, clear, toast };
}
```

4. Run it and watch it pass — `cd station-ui && npx vitest run src/components/List.test.tsx`，17 個 it 全過；`cd station-ui && npm run check`，0 錯。「再送一次」會重新起 8 秒倒數，所以最後一個測試要再 `tick(8)`。

5. Commit — `git add station-ui/src/components/List.tsx station-ui/src/components/List.test.tsx`，訊息 `feat(station-ui): F4 clear with 8 s undo`。

## Coverage

| promise | task |
|---|---|
| F4 \| guest \| 清掉舊 session \| 2 \| nav → list \| list (new) \| 全清單 \| 被清的列消失，`data-action="clear"` | Task 1（`data-action="clear"` 按下後列移出 list-stale）、Task 2（送出、復原、被拒） |
| When 清單太長，guest wants to 清掉已停的舊 session，so that 首頁只剩有用的。（list） | Task 1、Task 2 |
| 每頁 vitest 斷言 flow 表的 `data-action`（answer、compare、clear、open-todo、open-doc、reply、pair、open-gate）存在且按下後狀態變成 done when 那一格。 | Task 1（clear 那一格：「clear takes the old stale rows out of 停了沒收 at once…」） |
| mockups.md F4：不跳確認框，改成 8 秒內可復原 | Task 2 |
| mockups.md F4：整批清除是每個 registry 一次 /clear-stale，React 需要 JSON 回應 | Task 2（JSON 由 X 組產出，這組 stub `fetch`） |
| mockups.md F4：12 小時內的要按「仍然清掉」（force） | Task 1（按鈕與 `data-force`）、Task 2（`force=1`） |
| mockups.md F4：舊的詳情側欄拿掉 | Task 1（只有表格與 registry 卡，沒有 `#det`） |
| mockup-review.md 共通：F4 的 sr-only 放在沒有 position 的捲動框裡 | Task 1（表格包在 A 組的 `.sd-scroll`） |
| mockup-review.md a11y 6：F4 `a.sd-task` 點擊區 < 24px | Task 1（`.ls-task { min-block-size: 24px }`） |
