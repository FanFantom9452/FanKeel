---
status: current
task: task-20261119T031644
---

# station 回顧頁 Implementation Plan — H review

**Goal:** 做出回顧頁 `Review.tsx`：子分頁 總覽／儀表板／探索／花費共用一條期間與版本段篩選，週報與文件健康也掛在這頁。總覽和儀表板照核准的 mockup 畫。
**Architecture:** `Review(p: PageProps)` 自己經 I 的 `fetchReview()` 讀 `GET /station/review.json`，不進 3 秒輪詢。期間與版本段放在 hash 的 query（`p`、`from`、`to`、`v`），所以換子分頁時篩選會跟著走。這組只做共用篩選、總覽和儀表板：探索和花費掛 I 組的 `Explore`、`SpendTab`，週報掛 `Weekly.tsx` 的 `useWeekly` 與 `WeeklyPane`，文件健康則用 `Docs` 頁配上 `health=1`。這幾個檔都不改。型別 `ReviewData`、`ReviewTask`、`Range` 與 `inRange` 從 I 的 `station-ui/src/lib/review.ts` import，不在這裡重定義。`Review` 只經 `station-ui/src/lazy/review.tsx` 進到延後載入的 `review.js`，不進 `app.js`（spec §8 第一點）。圖是手寫 SVG，不加圖表套件。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2、Vite 8.3.8、vitest 5.1.0、@testing-library/react 16.3.3、lucide-react 1.72.0（`station-ui/package.json`）；不加依賴。
**Spec:** [2026-11-19-station-redesign-design.md](2026-11-19-station-redesign-design.md)
**Planned at:** cd81a774d

核准的 mockup：`.fankeel/build/2026-11-19-station-concepts/review-final.html`（合成稿：子分頁列、共用篩選、從重點跳到證據的落點），以及它取材的 `review-R3.html`（總覽：指標一排、大圖、重點）和 `review-R1.html`（儀表板：統計磚、面板格、共用準星、發版標記、單一面板依版本拆）。稿的產生腳本在 `.fankeel/build/task-20261119T031644/scratch/review-final/build.js`、`scratch/r3/build.js`、`scratch/review-r1/build.js`，版面與文案以它們為準。

## Global Constraints

- 這份 plan 只改 `station-ui/src/components/Review.tsx`、`Review.css`、`Review.test.tsx`、`station-ui/src/lazy/review.tsx`（index 的 H 列）。其他檔一律只讀，`App.tsx`、`route.ts`、`pages.ts`、`lazy.ts`、`Weekly.tsx`、`Docs.tsx`、`Explore.tsx`、`Spend.tsx`、`lib/review.ts` 都不動。
- 頁面登記：H 不呼叫 `registerPage`。D 自己把 `review` 頁註冊成一個外殼，等 `loadLazy('review')` 載完再畫（index 共用介面 `pages.ts`、`loadLazy`、`延後載入的 bundle` 三列）。H 的 `station-ui/src/lazy/review.tsx` 是 `review.js` 的入口，最後一行是 `(window.__fkLazy ??= {}).review = { Review }`。除了這個入口和 `Review.test.tsx`，沒有任何檔 import `Review.tsx`，所以它和 I 的 `Explore`、`SpendTab` 都留在 `app.js` 外面。
- 路由用 D 的 `hrefOf(page, id?, tab?)` 與 `PageProps.route = { page, id?, tab?, query }`（index `PageKey / parseRoute` 列），子分頁鍵放 `route.tab`。
- 子分頁的 props 照 index「回顧子分頁 `Explore`、`SpendTab`」列：`Explore(p: { data: ReviewData, range })`、`SpendTab(p: { data: ReviewData, range, page: PageProps })`，H 傳 `page={p}`；`range = { from: number, to: number, versions?: [string, string] }`。
- review.json 的型別、讀取與期間篩選照 index 的 `station-ui/src/lib/review.ts` 列：`ReviewData`、`ReviewTask`、`Range`、`fetchReview()`、`inRange(tasks, range)` 全從 `@/lib/review` import，`Review.tsx` 不重定義。I 的 `inRange` 依 `started` 落在期間內來篩，所以 H 再濾掉 `ended == null`（`landed()`），只畫落地的任務。
- 畫面就緒標記（index 跨組約定）：根節點 `data-block="review"`；六個子分頁各有一個就緒 block：`rv-overview`、`rv-dashboard`、`rv-explore`、`rv-spend`、`rv-weekly`、`rv-health`，L 的 render.json 用它們。
- 不加 npm 依賴（`station-ui/package.json` 全是 devDependencies 而且釘死版本）；圖用 SVG，icon 用 lucide-react（spec 原話：「盡可能減少顯示文字 盡可能使用 SVG」）。
- CSS 只用 `src/index.css` 的 token：`--background`、`--foreground`、`--muted`、`--border`、`--sd-muted-ink`、`--chart-1`…；間距用 4/8/12/16/24，圓角 10 或 6（`scratch/review-final/rf.css:1`）。
- 每個 class 都要有地方用到：`scripts/css-dead.js` 的 `scan()` 會掃 `station-ui/src`（`station-ui/src/components/ui/css-dead.test.ts:9`），`Review.test.tsx` 自己斷言 `Review.css` 沒有死 class。
- vitest 會把 `.css` import 變空，所以測試從磁碟讀樣式表（`Weekly.test.tsx:10-11` 的寫法）。
- 同一個指標全頁只用一種算法（spec §5 第二點）：照 `data.metrics` 裡同名鍵的 `agg` 算（index：`metrics[].key` 一律是 `ReviewTask` 上同名的數字欄位），沒列到的用中位數，算法寫在指標的 title 上。`priced: false` 的任務不進 $/任務；`gateWaitMs: null` 的任務不進 gate 等你（index `ReviewTask` 列）。`missing` 是畫面直接顯示的中文標籤。
- 總覽的每一句重點都帶 n（`n=` 開頭的數字），也都連到一個證據分頁（spec §5「每句附 n、連到證據」）。
- 中文介面文字；註解第一行寫檔案路徑與用途（同 `Weekly.tsx:1-3`）。
- 實作者只跑自己的 `npx vitest run src/components/Review.test.tsx`（在 `station-ui/` 下）與 `npx tsc --noEmit`，不跑全套。
- 發版規則：commit 由 build 的父 session 收。

## Risks

- I 的 `inRange` 看 `started`：一個在期間內開始、期間後才落地的任務會被算進本期，它在圖上的 x 也會超出期間。這會影響 Task 1 的 `Hero` 與 Task 2 的 `daysOf`、`Drill`，所以 `Hero`、`Drill` 的 x 夾在期間內，`daysOf` 把超出的任務放進最後一天。I 的 `lib/review.ts` 若還沒照 index 改名成 `Range`，Task 1 第一步的 `npx tsc --noEmit` 會先紅；那要 I 處理，H 不自己補型別。
- D 的新 `Route` 若拿掉 `parts`，舊 `Docs.tsx` 讀 `route.parts[0]` 時會拿到 undefined。這會卡在 Task 1 的文件健康分頁，所以 Task 1 傳進 Docs 的 route 自己補 `parts: []`。
- `Weekly.tsx` 裡的連結指向 `#/docs?tab=weekly&until=…`，要靠 D 的 `parseRoute` 把它轉到回顧的週報分頁。這會卡在 Task 1，Task 1 的測試只驗週報分頁有掛上 `WeeklyPane`，不驗它內部的連結。
- `priced: false` 的任務 `usd` 是 0，一旦混進中位數，$/任務會被拉低。這會影響 Task 1 的 `stat`、`Hero`、`insights`，以及 Task 2 的 `Drill`，所以它們一律經 `valueOf` 取值、跳過 null。Task 1 的測試放一筆 `priced: false`，驗中位數和點數都沒變。
- `Review.tsx` 只要被 `app.js` 那邊任何一個檔靜態 import，就會把回顧圖表拉進 `app.js`，壓過 spec §8 的預算（L 組量）。這會影響 Task 1，Task 1 的入口檔是唯一的 import 點，不在別處 import `Review`。
- ReviewTask 沒有模型拆分，畫不出 mockup 的「花費 · 依模型」面板。這會影響 Task 2，Task 2 把它畫成標「未收集」的空格，寫明缺什麼。

## Task 1: 回顧外框、共用篩選、總覽

**Files:**
- Modify: `station-ui/src/components/Review.tsx` — 新檔：篩選與指標的純函式、經 `fetchReview` 讀 review.json、子分頁列（共用版本段與期間）、讀取／錯誤／空狀態、總覽（指標一排、大圖、重點）、掛探索／花費／週報／文件健康、六個子分頁的就緒 block
- Modify: `station-ui/src/lazy/review.tsx` — 新檔：`review.js` 延後 bundle 的入口，掛到 `window.__fkLazy.review`
- Modify: `station-ui/src/components/Review.css` — 新檔：子分頁列、浮層、狀態、總覽
- Read: `station-ui/src/lib/review.ts` — `ReviewData`、`ReviewTask`、`Range`、`fetchReview`、`inRange(tasks, range)`（I）
- Read: `station-ui/src/components/Explore.tsx` — `Explore(p: { data, range })`（I）
- Read: `station-ui/src/components/Spend.tsx` — `SpendTab(p: { data, range, page })`（I）
- Read: `station-ui/src/lib/lazy.ts` — `loadLazy` 讀 `window.__fkLazy[name]` 的形狀
- Read: `station-ui/src/lib/route.ts` — `hrefOf`、`PageProps`
- Read: `station-ui/src/lib/format.ts` — `median`
- Read: `station-ui/src/components/Weekly.tsx` — `useWeekly`、`WeeklyPane`
- Read: `station-ui/src/components/Docs.tsx` — `Docs`（`health=1` 時是文件健康的寬卡，`Docs.tsx:192`、`:497`）
- Read: `.fankeel/build/2026-11-19-station-concepts/review-final.html` — 子分頁列與總覽的版面
- Read: `.fankeel/build/task-20261119T031644/scratch/review-final/rf.css` — 子分頁列、浮層、落點的樣式
- Read: `.fankeel/build/task-20261119T031644/scratch/r3/r3.css` — 總覽指標與大圖的樣式
- Test: `station-ui/src/components/Review.test.tsx`

**Interfaces:**
- Consumes: `loadLazy('review')` 讀的 `window.__fkLazy.review = { Review }`（D，入口檔最後一行由這裡寫）；`hrefOf(page, id?, tab?) → string`（D）；`Explore(p: { data: ReviewData, range })`、`SpendTab(p: { data: ReviewData, range, page: PageProps })`（I）；`fetchReview(): Promise<Got<ReviewData>>`、`inRange(tasks: ReviewTask[], range: Range): ReviewTask[]`、型別 `ReviewData`、`ReviewTask`、`Range`（I，`station-ui/src/lib/review.ts`）
- Produces: `export function Review(p: PageProps)`；`export type TabKey`、`Metric`、`Agg`、`Insight`；`valueOf(m: Metric, t: ReviewTask): number | null`；`export const TABS`、`PERIODS`、`METRICS`、`PANEL_OF`、`AGG_WORD`；`bandOf(v: string): string`、`cmpVer(a, b): number`、`rangeOf(q: URLSearchParams, versions, now: number): Range`、`landed(ts: ReviewTask[], r: Range): ReviewTask[]`、`before(r: Range): Range`、`aggOf(data: ReviewData, key: string): Agg`、`agg(a: Agg, xs: number[]): number | null`、`stat(m: Metric, ts: ReviewTask[], a: Agg): { v: number | null; n: number }`、`fmt(m: Metric, v: number | null): string`、`delta(m, cur, prev): number | null`、`deltaText(m, d): string`、`toneOfDelta(d): 'good' | 'bad' | 'flat'`、`bandsOf(versions, r: Range): Array<{ band: string; start: number; end: number }>`、`insights(m: Metric, data: ReviewData, r: Range): Insight[]`、`reviewHref(tab: TabKey, q: URLSearchParams, extra?: Record<string, string>): string`；DOM 的 `data-block="review"` 與 `rv-overview`、`rv-explore`、`rv-spend`、`rv-weekly`、`rv-health`（`rv-dashboard` 在 Task 2）；Task 2 在 `TABS` 插入 `dashboard`，並在 `pane()` 加一個分支

**Flows:** none — design.md 的流程表 F1–F9 沒有回顧的列；這一頁的走法（重點 → 證據、期間跟著走）由 Task 1 與 Task 2 的測試驗。

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. 先寫會紅的測試。在 `station-ui/src/components/Review.test.tsx` 寫：

```tsx
// station-ui/src/components/Review.test.tsx — 回顧頁（spec §5）：共用期間／版本段、總覽的指標與重點、子分頁掛載。
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReviewData, ReviewTask } from '@/lib/review';
import type { PageProps } from '@/lib/route';

vi.mock('@/components/Explore', () => ({ Explore: (p: { range: { from: number; versions?: string[] } }) => <div data-testid="explore">{p.range.from + '|' + (p.range.versions ?? []).join('..')}</div> }));
vi.mock('@/components/Spend', () => ({ SpendTab: (p: { page?: PageProps }) => <div data-testid="spend">{p.page?.now ? 'page' : ''}</div> }));
vi.mock('@/components/Weekly', () => ({ useWeekly: (u: string | null) => ({ until: u }), WeeklyPane: (p: { w: { until: string | null } }) => <div data-testid="weekly">{String(p.w.until)}</div> }));
vi.mock('@/components/Docs', () => ({ Docs: (p: PageProps) => <div data-testid="docs">{p.route.query.get('health')}</div> }));

import { Review, bandOf, cmpVer, landed, rangeOf, aggOf, stat, METRICS, insights, reviewHref } from './Review';

const css = readFileSync(resolve(__dirname, 'Review.css'), 'utf8');
const NOW = new Date(2026, 10, 19, 12).getTime();
const DAY = 864e5;
const T = (k: number, usd: number, version: string, extra: Partial<ReviewTask> = {}): ReviewTask => ({
  task: '任務' + k, project: 'fankeel', tier: null, route: ['build'], version, started: NOW - k * DAY - 36e5, ended: NOW - k * DAY,
  usd, priced: true, ms: 36e5 * (k + 1), gateWaitMs: 6e5, backs: k % 3 === 0 ? 1 : 0, sessions: ['s' + k],
  stages: [{ stage: 'build', ms: 36e5, usd, mainUsd: usd / 2, agentUsd: usd / 2, types: { implementer: usd / 2 } }], ...extra,
});
const DATA: ReviewData = {
  tasks: [T(1, 10, '0.246.0'), T(2, 20, '0.241.0'), T(3, 30, '0.235.0'), T(4, 40, '0.231.0'), T(40, 99, '0.200.0'), { ...T(5, 5, '0.246.0'), ended: null }, T(6, 0, '0.246.0', { priced: false })],
  versions: [{ version: '0.231.0', date: NOW - 10 * DAY }, { version: '0.241.0', date: NOW - 3 * DAY }, { version: '0.246.0', date: NOW - 1.5 * DAY }],
  metrics: [], missing: ['verify 失敗'],
};
const route = (tab: string, q = '') => ({ page: 'review', tab, query: new URLSearchParams(q) }) as unknown as PageProps['route'];
const props = (tab: string, q = ''): PageProps => ({ data: { sessions: [], nonce: 'n1' }, load: {} as PageProps['load'], now: NOW, route: route(tab, q), go: vi.fn(), reload: vi.fn(), openGate: vi.fn() });
const stub = (body: () => Response) => { const f = vi.fn(async () => body()); vi.stubGlobal('fetch', f); return f; };
const ok = (j: unknown) => ({ ok: true, status: 200, text: async () => JSON.stringify(j) }) as unknown as Response;

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('篩選與指標', () => {
  it('the lazy entry hangs Review on window.__fkLazy', async () => {
    await import('../lazy/review');
    expect((window as unknown as { __fkLazy: { review: { Review: unknown } } }).__fkLazy.review.Review).toBe(Review);
  });
  it('keeps unpriced tasks and missing gate waits out of the medians', () => {
    const ts = [T(1, 10, '0.24'), T(2, 30, '0.24'), T(3, 0, '0.24', { priced: false, gateWaitMs: null })];
    expect(stat(METRICS[0], ts, 'median')).toEqual({ v: 20, n: 2 });
    expect(stat(METRICS[2], ts, 'median').n).toBe(2);
  });
  it('bands ten minors into one line and compares versions numerically', () => {
    expect(bandOf('0.246.0')).toBe('0.24x');
    expect(bandOf('0.30.1')).toBe('0.3x');
    expect(cmpVer('0.24', '0.3')).toBeGreaterThan(0);
  });
  it('turns p, from/to and v into one range', () => {
    const r7 = rangeOf(new URLSearchParams('p=7d'), DATA.versions, NOW);
    expect(r7.to - r7.from + 1).toBe(7 * DAY);
    const c = rangeOf(new URLSearchParams('p=custom&from=2026-11-01&to=2026-11-02'), DATA.versions, NOW);
    expect(c.from).toBe(new Date(2026, 10, 1).getTime());
    expect(rangeOf(new URLSearchParams('v=0.24x,0.23x'), DATA.versions, NOW).versions).toEqual(['0.231.0', '0.246.0']);
  });
  it('keeps landed tasks inside the window and the version span', () => {
    const r = rangeOf(new URLSearchParams('v=0.24x'), DATA.versions, NOW);
    expect(landed(DATA.tasks, r).map((t) => t.task)).toEqual(['任務1', '任務2', '任務6']);
  });
  it('uses the metric list\'s algorithm, median when it is not listed', () => {
    const ts = DATA.tasks.slice(0, 3);
    expect(stat(METRICS[0], ts, aggOf(DATA, 'usd')).v).toBe(20);
    const mean = { ...DATA, metrics: [{ key: 'usd', label: '$/任務', agg: 'mean' as const, unit: 'usd' as const }] };
    expect(stat(METRICS[0], [T(1, 10, '0.24'), T(2, 20, '0.24'), T(3, 60, '0.24')], aggOf(mean, 'usd')).v).toBe(30);
  });
  it('every insight carries a count and an evidence link that keeps the period', () => {
    const r = rangeOf(new URLSearchParams('p=30d'), DATA.versions, NOW);
    const xs = insights(METRICS[0], DATA, r);
    expect(xs.length).toBeGreaterThan(2);
    for (const x of xs) { expect(x.n).toMatch(/^n=\d/); expect(x.to).toBeTruthy(); }
    expect(reviewHref('dashboard', new URLSearchParams('p=7d&junk=1'), { focus: 'pn-cost-task' })).toMatch(/p=7d&focus=pn-cost-task$/);
  });
});

describe('Review', () => {
  it('shows the metric row with the median and the not-collected tile', async () => {
    stub(() => ok(DATA));
    render(<Review {...props('overview')} />);
    expect(await screen.findByRole('button', { name: /\$\/任務/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /\$\/任務/ }).textContent).toContain('$25.00');
    expect(screen.getByText('未收集')).toBeTruthy();
    expect(document.querySelectorAll('[data-block="rv-chart"] circle.rv-dot').length).toBe(4);
  });
  it('sub-tab links carry the shared period and versions, and Explore gets the same range', async () => {
    stub(() => ok(DATA));
    render(<Review {...props('overview', 'p=7d&v=0.24x')} />);
    const link = await screen.findByRole('link', { name: '探索' });
    expect(link.getAttribute('href')).toContain('p=7d&v=0.24x');
    cleanup();
    render(<Review {...props('explore', 'v=0.24x')} />);
    expect((await screen.findByTestId('explore')).textContent).toMatch(/\|0\.241\.0\.\.0\.246\.0$/);
  });
  it('marks every sub-tab ready under the review root and hands SpendTab the page', async () => {
    stub(() => ok(DATA));
    render(<Review {...props('spend')} />);
    expect((await screen.findByTestId('spend')).textContent).toBe('page');
    expect(document.querySelector('[data-block="review"] [data-block="rv-spend"]')).toBeTruthy();
    for (const tab of ['overview', 'explore', 'weekly', 'health']) {
      cleanup();
      render(<Review {...props(tab)} />);
      await waitFor(() => expect(document.querySelector('[data-block="review"] [data-block="rv-' + tab + '"]')).toBeTruthy());
    }
  });
  it('mounts weekly and docs health without the shared filter', () => {
    stub(() => ok(DATA));
    render(<Review {...props('weekly', 'until=2026-10-30')} />);
    expect(screen.getByTestId('weekly').textContent).toBe('2026-10-30');
    expect(screen.queryByRole('group', { name: /期間/ })).toBeNull();
    cleanup();
    render(<Review {...props('health')} />);
    expect(screen.getByTestId('docs').textContent).toBe('1');
  });
  it('says why when review.json fails, and reads again', async () => {
    const f = stub(() => ({ ok: false, status: 500, text: async () => 'boom' }) as unknown as Response);
    render(<Review {...props('overview')} />);
    fireEvent.click(await screen.findByRole('button', { name: /重新讀取紀錄/ }));
    await waitFor(() => expect(f).toHaveBeenCalledTimes(2));
    expect(screen.getByRole('alert').textContent).toContain('500');
  });
  it('first use points to the work page', async () => {
    stub(() => ok({ ...DATA, tasks: [] }));
    render(<Review {...props('overview')} />);
    expect((await screen.findByRole('link', { name: /去工作頁/ })).getAttribute('href')).toBeTruthy();
  });
  it('Review.css has no class nothing names', () => {
    const { scan } = createRequire(import.meta.url)('../../../scripts/css-dead.js') as { scan: (d: string[]) => { dead: Array<{ file: string; name: string }> } };
    expect(css.length).toBeGreaterThan(0);
    expect(scan([resolve(__dirname, '..')]).dead.filter((d) => d.file.replace(/\\/g, '/').endsWith('/Review.css')).map((d) => d.name)).toEqual([]);
  });
});
```

2. 跑一次，確認是紅的（`./Review` 還不存在）：

```
cd station-ui && npx vitest run src/components/Review.test.tsx
```

3. 在 `station-ui/src/components/Review.tsx` 寫最小實作：

```tsx
// station-ui/src/components/Review.tsx — 回顧頁（spec §5，review-final.html）：子分頁 總覽／儀表板／探索／花費共用期間與版本段，
// 週報、文件健康也在這頁。篩選放在 hash 的 query（p、from、to、v），換子分頁時跟著走；資料經 fetchReview 讀 GET /station/review.json，不進 3 秒輪詢。
import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { ArrowUpRight, Calendar, Check, ChevronDown, CircleDashed, Coins, Database, HeartPulse, Hourglass, Inbox, LayoutDashboard, Minus, Newspaper, RefreshCw, SquareTerminal, Tag, Telescope, Timer, TrendingDown, TrendingUp, TriangleAlert, Undo2 } from 'lucide-react';
import { Docs } from '@/components/Docs';
import { Explore } from '@/components/Explore';
import { SpendTab } from '@/components/Spend';
import { WeeklyPane, useWeekly } from '@/components/Weekly';
import { median } from '@/lib/format';
import { fetchReview, inRange } from '@/lib/review';
import type { Range, ReviewData, ReviewTask } from '@/lib/review';
import { hrefOf } from '@/lib/route';
import type { PageProps } from '@/lib/route';
import './Review.css';

export type TabKey = 'overview' | 'dashboard' | 'explore' | 'spend' | 'weekly' | 'health';
type Tab = { key: TabKey; label: string; icon: typeof Coins; shared: boolean };

const DAY = 864e5;
export const PERIODS: Record<string, number> = { '7d': 7, '30d': 30, '90d': 90 };
const SHARED = ['p', 'from', 'to', 'v'];
// shared：用共用的期間與版本段。週報、文件健康不吃篩選，列在最後。
export const TABS: Tab[] = [
  { key: 'overview', label: '總覽', icon: LayoutDashboard, shared: true },
  { key: 'explore', label: '探索', icon: Telescope, shared: true },
  { key: 'spend', label: '花費', icon: Coins, shared: true },
  { key: 'weekly', label: '週報', icon: Newspaper, shared: false },
  { key: 'health', label: '文件健康', icon: HeartPulse, shared: false },
];

/** '0.246.0' → '0.24x'：十個小版本是一條版本線。 */
export function bandOf(v: string): string {
  const m = /^(\d+)\.(\d+)/.exec(v);
  return m ? m[1] + '.' + Math.floor(+m[2] / 10) + 'x' : v;
}
export function cmpVer(a: string, b: string): number {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
  return 0;
}
const bandCmp = (a: string, b: string) => cmpVer(a.slice(0, -1), b.slice(0, -1));
const dayStart = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const parseDay = (s: string | null) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s ?? ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : NaN; };

/** query 的 p（7d／30d／90d，或 custom 配 from、to）與 v（版本線，逗號分隔）→ 子分頁共用的 range；挑了幾條版本線就取它們頭尾的版本。 */
export function rangeOf(q: URLSearchParams, versions: ReviewData['versions'], now: number): Range {
  const p = q.get('p') ?? '30d';
  let to = dayStart(now) + DAY - 1, from = dayStart(now) - ((PERIODS[p] ?? 30) - 1) * DAY;
  if (p === 'custom') { const f = parseDay(q.get('from')), t = parseDay(q.get('to')); if (f <= t) { from = f; to = t + DAY - 1; } }
  const picked = (q.get('v') ?? '').split(',').filter(Boolean);
  const vs = versions.map((x) => x.version).filter((v) => picked.includes(bandOf(v))).sort(cmpVer);
  return vs.length ? { from, to, versions: [vs[0], vs[vs.length - 1]] } : { from, to };
}
/** I 的 inRange（期間看 started、含版本段）再去掉還沒落地（ended 是 null）的任務。 */
export const landed = (ts: ReviewTask[], r: Range): ReviewTask[] => inRange(ts, r).filter((t) => t.ended != null);
/** 往前推一段等長的期間：「前期」。 */
export const before = (r: Range): Range => ({ ...r, from: r.from - (r.to - r.from + 1), to: r.from - 1 });

export type Agg = 'median' | 'mean' | 'sum';
export const AGG_WORD: Record<Agg, string> = { median: '中位數', mean: '平均', sum: '合計' };
/** 同一指標全頁一種算法：照 review.json 的 metrics，沒列到的用中位數。 */
export const aggOf = (data: ReviewData, key: string): Agg => data.metrics.find((m) => m.key === key)?.agg ?? 'median';
export function agg(a: Agg, xs: number[]): number | null {
  if (!xs.length) return null;
  if (a === 'median') return median(xs);
  const s = xs.reduce((x, y) => x + y, 0);
  return a === 'sum' ? s : s / xs.length;
}
export type Metric = { key: 'usd' | 'ms' | 'gateWaitMs' | 'backs'; label: string; icon: typeof Coins; rate?: boolean; hint: string };
export const METRICS: Metric[] = [
  { key: 'usd', label: '$/任務', icon: Coins, hint: '主 session 加全部 subagent' },
  { key: 'ms', label: '時長', icon: Timer, hint: '開始到 land，含等你的時間' },
  { key: 'gateWaitMs', label: 'gate 等你', icon: Hourglass, hint: 'gate 停著等你回答的時間' },
  { key: 'backs', label: '退回率', icon: Undo2, rate: true, hint: '有退回上一站的任務比例' },
];
export const PANEL_OF: Record<Metric['key'], string> = { usd: 'pn-cost-task', ms: 'pn-duration', gateWaitMs: 'pn-gate-wait', backs: 'pn-back-rate' };
/** 一個任務在這個指標的值：沒量到花費（priced: false）或沒有 gate 等待（null）是 null，不進任何算法。 */
export function valueOf(m: Metric, t: ReviewTask): number | null {
  if (m.key === 'usd') return t.priced ? t.usd : null;
  return t[m.key];
}
export function stat(m: Metric, ts: ReviewTask[], a: Agg): { v: number | null; n: number } {
  if (m.rate) return { v: ts.length ? ts.filter((t) => t.backs > 0).length / ts.length : null, n: ts.length };
  const xs = ts.map((t) => valueOf(m, t)).filter((v): v is number => v != null);
  return { v: agg(a, xs), n: xs.length };
}
export function fmt(m: Metric, v: number | null): string {
  if (v == null) return '—';
  if (m.rate) return Math.round(v * 100) + '%';
  if (m.key === 'usd') return '$' + (v >= 100 ? Math.round(v).toLocaleString('en-US') : v.toFixed(2));
  return v < 36e5 ? Math.round(v / 6e4) + ' 分' : (v / 36e5).toFixed(1) + ' 時';
}
/** 四個指標都是越低越好：比率是差幾點，其餘是幾 %。 */
export function delta(m: Metric, cur: number | null, prev: number | null): number | null {
  if (cur == null || prev == null) return null;
  return m.rate ? cur - prev : prev ? cur / prev - 1 : null;
}
export const deltaText = (m: Metric, d: number) => (d >= 0 ? '+' : '−') + Math.abs(Math.round(d * 100)) + (m.rate ? ' 點' : '%');
export const toneOfDelta = (d: number | null): 'good' | 'bad' | 'flat' => (d == null || Math.abs(d) < 0.05 ? 'flat' : d < 0 ? 'good' : 'bad');

/** 每條版本線從它第一個版本的 commit 日起，到下一條開始為止，裁在 range 裡。 */
export function bandsOf(versions: ReviewData['versions'], r: Range): Array<{ band: string; start: number; end: number }> {
  const first = new Map<string, number>();
  for (const v of versions) { const b = bandOf(v.version); if (!first.has(b) || v.date < first.get(b)!) first.set(b, v.date); }
  const xs = [...first].sort((p, q) => p[1] - q[1]);
  return xs.map(([band, s], i) => ({ band, start: Math.max(s, r.from), end: Math.min(i + 1 < xs.length ? xs[i + 1][1] : r.to, r.to) })).filter((b) => b.end > b.start);
}

export type Insight = { key: string; tone: 'good' | 'bad' | 'flat'; text: string; n: string; to: { tab: TabKey; focus?: string; drill?: string } };
/** 總覽的重點：每句都從同一份任務算，帶 n（任務數），箭頭連到證明它的那張圖。 */
export function insights(m: Metric, data: ReviewData, r: Range): Insight[] {
  const a = aggOf(data, m.key);
  const cur = landed(data.tasks, r), prev = landed(data.tasks, before(r));
  const out: Insight[] = [];
  const add = (tone: Insight['tone'], text: string, n: string, to: Insight['to']) => out.push({ key: m.key + '-' + out.length, tone, text, n, to });
  const panel = PANEL_OF[m.key];
  const bands = [...new Set(cur.map((t) => (t.version ? bandOf(t.version) : '')).filter(Boolean))].sort(bandCmp).reverse();
  for (const b of bands) {
    const after = cur.filter((t) => t.version && bandCmp(bandOf(t.version), b) >= 0), bef = cur.filter((t) => !after.includes(t));
    const x = stat(m, after, a), y = stat(m, bef, a), d = delta(m, x.v, y.v);
    if (x.n >= 5 && bef.length && d != null) { add(toneOfDelta(d), b + ' 之後 ' + m.label + ' ' + deltaText(m, d), 'n=' + x.n + ' 對 ' + y.n, m.rate ? { tab: 'dashboard', focus: panel } : { tab: 'dashboard', drill: m.key }); break; }
  }
  const x = stat(m, cur, a), y = stat(m, prev, a), d = delta(m, x.v, y.v);
  if (d != null) add(toneOfDelta(d), '本期 ' + m.label + ' ' + fmt(m, x.v) + '，前期 ' + fmt(m, y.v), 'n=' + x.n + ' 對 ' + y.n, { tab: 'dashboard', focus: panel });
  if (m.key === 'usd') {
    const unpriced = cur.filter((t) => !t.priced).length;
    // 證據：探索分頁把任務逐筆列出，沒量到花費的那幾筆值是空的（I 的 valueOf 回 null）。
    if (unpriced) add('flat', unpriced + ' 個任務沒有花費明細，不計入', 'n=' + unpriced + ' / ' + cur.length, { tab: 'explore' });
    const priced = cur.filter((t) => t.priced), total = priced.reduce((s, t) => s + t.usd, 0);
    if (total > 0) {
      const by = new Map<string, number>(), st = new Map<string, number>();
      let main = 0;
      for (const t of priced) for (const s of t.stages) {
        main += s.mainUsd;
        st.set(s.stage, (st.get(s.stage) ?? 0) + s.usd);
        for (const [k, u] of Object.entries(s.types)) by.set(k, (by.get(k) ?? 0) + u);
      }
      const pc = (u: number) => Math.round((100 * u) / total) + '%';
      const n = 'n=' + priced.length + ' 任務 · $' + Math.round(total).toLocaleString('en-US');
      const top = [...by].sort((p, q) => q[1] - p[1])[0], stg = [...st].sort((p, q) => q[1] - p[1])[0];
      if (top) add('flat', '最貴的 subagent 是 ' + top[0] + '，佔 ' + pc(top[1]), n, { tab: 'explore' });
      add('flat', '主 session 自己佔 ' + pc(main), n, { tab: 'explore' });
      if (stg) add('flat', stg[0] + ' 站佔 ' + pc(stg[1]), n, { tab: 'spend' });
    }
  }
  if (m.rate) add('flat', '退回兩次以上的任務 ' + cur.filter((t) => t.backs >= 2).length + ' 個', 'n=' + cur.length, { tab: 'explore' });
  else {
    const vs = cur.filter((t) => valueOf(m, t) != null);
    if (vs.length) { const t = vs.reduce((p, q) => (valueOf(m, q)! > valueOf(m, p)! ? q : p)); add('flat', '最高一筆 ' + fmt(m, valueOf(m, t)) + '：' + t.task + '（' + (t.version ?? '沒有版本') + '）', 'n=' + vs.length, { tab: 'spend' }); }
  }
  return out;
}

/** 子分頁的網址：只帶共用的篩選鍵，加上這次要的（focus、drill、from、ins）。 */
export function reviewHref(tab: TabKey, q: URLSearchParams, extra: Record<string, string> = {}): string {
  const out = new URLSearchParams();
  for (const k of SHARED) { const v = q.get(k); if (v) out.set(k, v); }
  for (const [k, v] of Object.entries(extra)) out.set(k, v);
  const s = out.toString();
  return hrefOf('review', undefined, tab) + (s ? '?' + s : '');
}

type Load = { st: 'loading' } | { st: 'error'; why: string; at: number | null } | { st: 'ok'; data: ReviewData; at: number };
function useReview() {
  const [s, setS] = useState<Load>({ st: 'loading' });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    void fetchReview().then((g) => {
      if (!live) return;
      setS((prev) => {
        if (g.ok && Array.isArray(g.data?.tasks)) return { st: 'ok', data: g.data, at: Date.now() };
        const why = g.ok ? '回應裡沒有 tasks' : g.status ? 'station 回了 ' + g.status + '（' + g.why + '）' : '連不上 station serve';
        return { st: 'error', why, at: prev.st === 'loading' ? null : prev.at };
      });
    });
    return () => { live = false; };
  }, [tick]);
  return [s, () => setTick((n) => n + 1)] as const;
}

const stamp = (t: number) => { const d = new Date(t), z = (n: number) => String(n).padStart(2, '0'); return z(d.getMonth() + 1) + '-' + z(d.getDate()) + ' ' + z(d.getHours()) + ':' + z(d.getMinutes()); };
const COV = '依 agent 類型的花費只在 transcript 還在時拆得出來；其餘任務只剩每站的合計。';

function SubNav({ tab, q, data, go }: { tab: TabKey; q: URLSearchParams; data: ReviewData | null; go(h: string): void }) {
  const [open, setOpen] = useState<'ver' | 'cal' | null>(null);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(null); document.getElementById('rv-' + open + '-btn')?.focus(); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);
  const p = q.get('p') ?? '30d';
  const picked = (q.get('v') ?? '').split(',').filter(Boolean);
  const bands = data ? [...new Set(data.versions.map((x) => bandOf(x.version)))].sort(bandCmp).reverse() : [];
  const set = (kv: Record<string, string | null>) => {
    const n = new URLSearchParams(q);
    for (const [k, v] of Object.entries(kv)) if (v == null) n.delete(k); else n.set(k, v);
    go(reviewHref(tab, n));
  };
  const label = !picked.length ? '全部版本' : picked.length === 1 ? picked[0] : [...picked].sort(bandCmp).reverse()[0] + ' 等 ' + picked.length + ' 條';
  const done = data ? data.tasks.filter((t) => t.ended != null) : [];
  const covered = done.filter((t) => t.stages.every((s) => s.agentUsd === 0 || Object.keys(s.types).length > 0)).length;
  const shared = TABS.find((t) => t.key === tab)?.shared;
  return (
    <div className="rv-sub" data-block="rv-subnav">
      <nav className="rv-tabs" aria-label="回顧的子分頁">
        {TABS.map((t) => <a key={t.key} className="rv-tab" data-action="sub-tab" href={reviewHref(t.key, q)} aria-current={t.key === tab ? 'page' : undefined}><t.icon aria-hidden="true" /><span>{t.label}</span></a>)}
      </nav>
      <span className="rv-sp" />
      {shared && (
        <>
          <div className="rv-pop-at">
            <button id="rv-ver-btn" type="button" className="rv-chip" data-action="version-filter" aria-haspopup="listbox" aria-expanded={open === 'ver'} aria-controls="rv-ver" title="版本線，子分頁共用" onClick={() => setOpen(open === 'ver' ? null : 'ver')}><Tag aria-hidden="true" /><span>{label}</span><ChevronDown aria-hidden="true" /></button>
            {open === 'ver' && (
              <div className="rv-pop" id="rv-ver" role="listbox" aria-label="版本線" aria-multiselectable="true">
                <button type="button" role="option" className="rv-opt" aria-selected={!picked.length} data-action="version-all" onClick={() => set({ v: null })}><Check aria-hidden="true" className="rv-ck" />全部版本</button>
                {bands.map((b) => <button key={b} type="button" role="option" className="rv-opt" aria-selected={picked.includes(b)} data-action="version-pick" onClick={() => set({ v: (picked.includes(b) ? picked.filter((x) => x !== b) : [...picked, b]).join(',') || null })}><Check aria-hidden="true" className="rv-ck" /><span className="tabular-nums">{b}</span></button>)}
              </div>
            )}
          </div>
          <div className="rv-pop-at">
            <div className="rv-seg" role="group" aria-label="期間，子分頁共用">
              {Object.keys(PERIODS).map((k) => <button key={k} type="button" data-action="set-period" aria-pressed={p === k} onClick={() => set({ p: k, from: null, to: null })}>{k}</button>)}
              <button id="rv-cal-btn" type="button" data-action="set-period" aria-pressed={p === 'custom'} aria-expanded={open === 'cal'} aria-label="自訂期間" title="自訂期間" onClick={() => setOpen(open === 'cal' ? null : 'cal')}><Calendar aria-hidden="true" /></button>
            </div>
            {open === 'cal' && (
              <form className="rv-pop rv-cal" aria-label="自訂期間" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); set({ p: 'custom', from: String(f.get('from')), to: String(f.get('to')) }); setOpen(null); }}>
                <label>從 <input type="date" name="from" required defaultValue={q.get('from') ?? ''} /></label>
                <label>到 <input type="date" name="to" required defaultValue={q.get('to') ?? ''} /></label>
                <button type="submit" className="rv-chip" data-action="apply-period">套用</button>
              </form>
            )}
          </div>
          {data && <span className="rv-cov" title={COV}><Database aria-hidden="true" /><span>明細涵蓋 <b className="tabular-nums">{covered}/{done.length}</b> 任務</span><span className="sr-only">{COV}</span></span>}
        </>
      )}
    </div>
  );
}

function Status({ s, retry }: { s: Exclude<Load, { st: 'ok' }>; retry(): void }) {
  if (s.st === 'loading') return <div className="rv-state" data-state="loading" aria-busy="true"><span className="rv-skel" /><span className="sr-only">讀取回顧紀錄</span></div>;
  return (
    <div className="rv-state" data-state="error" role="alert"><TriangleAlert aria-hidden="true" /><span>讀不到回顧紀錄：{s.why}。{s.at ? '圖停在 ' + stamp(s.at) + '；' : ''}確認 station serve 在跑，再讀一次。</span><button type="button" className="rv-chip" data-action="retry" onClick={retry}><RefreshCw aria-hidden="true" />重新讀取紀錄</button></div>
  );
}

const W = 960, H = 300, L = 56, R = 12, TP = 30, B = 28;
function Hero({ m, a, tasks, versions, range }: { m: Metric; a: Agg; tasks: ReviewTask[]; versions: ReviewData['versions']; range: Range }) {
  const span = range.to - range.from || 1;
  const x = (t: number) => L + ((W - L - R) * (Math.min(Math.max(t, range.from), range.to) - range.from)) / span;
  const pts = tasks.filter((t) => valueOf(m, t) != null), val = (t: ReviewTask) => valueOf(m, t)!;
  const vals = pts.map(val).sort((p, q) => p - q);
  const top = m.rate ? 1 : Math.max((vals[Math.floor(vals.length * 0.95)] ?? 1) * 1.1, 1e-9);
  const y = (v: number) => H - B - ((H - B - TP) * Math.min(v, top)) / top;
  const bands = bandsOf(versions, range);
  return (
    <svg className="rv-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={m.label + '，每個點一個落地任務，橫線是每條版本線的' + AGG_WORD[a] + '，豎線是發版'}>
      {bands.map((b, i) => <rect key={'b' + b.band} className="rv-band" data-alt={i % 2 ? '' : undefined} x={x(b.start)} y={TP} width={x(b.end) - x(b.start)} height={H - B - TP} />)}
      {[0, 1, 2, 3, 4].map((i) => { const v = (top * i) / 4; return <g key={'g' + i}><line className="rv-grid" x1={L} x2={W - R} y1={y(v)} y2={y(v)} /><text className="rv-ax" x={L - 8} y={y(v) + 4} textAnchor="end">{fmt(m, v)}</text></g>; })}
      {bands.map((b) => <g key={'r' + b.band}><line className="rv-rel" x1={x(b.start)} x2={x(b.start)} y1={TP - 6} y2={H - B} />{x(b.end) - x(b.start) >= 40 && <text className="rv-ax" x={x(b.start) + 4} y={TP - 10}>{b.band}</text>}</g>)}
      {!m.rate && pts.map((t, i) => <circle key={'d' + i} className="rv-dot" cx={x(t.ended!)} cy={y(val(t))} r={4}><title>{t.task + ' · ' + (t.version ?? '沒有版本') + ' · ' + fmt(m, val(t))}</title></circle>)}
      {bands.map((b) => {
        const st = stat(m, tasks.filter((t) => t.version && bandOf(t.version) === b.band), a);
        return st.v == null || !st.n ? null : <line key={'m' + b.band} className="rv-med" x1={x(b.start) + 2} x2={x(b.end) - 2} y1={y(st.v)} y2={y(st.v)}><title>{b.band + ' · ' + AGG_WORD[a] + ' ' + fmt(m, st.v) + ' · n=' + st.n}</title></line>;
      })}
    </svg>
  );
}

function Overview({ data, range, q }: { data: ReviewData; range: Range; q: URLSearchParams }) {
  const hot = q.get('ins');
  const [mk, setMk] = useState<Metric['key']>(() => METRICS.find((m) => hot?.startsWith(m.key + '-'))?.key ?? 'usd');
  const m = METRICS.find((x) => x.key === mk)!;
  const cur = landed(data.tasks, range), prev = landed(data.tasks, before(range));
  const list = insights(m, data, range);
  useEffect(() => { if (hot) document.querySelector('[data-ins="' + hot + '"]')?.scrollIntoView?.({ block: 'center' }); }, [hot]);
  return (
    <div className="rv-ov" data-block="rv-overview">
      <div className="rv-metrics" role="group" aria-label="指標，按一個換成大圖" data-block="rv-metrics">
        {METRICS.map((x) => {
          const a = aggOf(data, x.key), c = stat(x, cur, a), b = stat(x, prev, a), d = delta(x, c.v, b.v);
          const D = d == null ? Minus : d < 0 ? TrendingDown : TrendingUp;
          return (
            <button key={x.key} type="button" className="rv-m" data-action="pick-metric" aria-pressed={x.key === mk} title={AGG_WORD[a] + '，' + x.hint} onClick={() => setMk(x.key)}>
              <span className="rv-m-l"><x.icon aria-hidden="true" />{x.label}</span>
              <span className="rv-m-v tabular-nums">{fmt(x, c.v)}</span>
              <span className="rv-m-d">{d != null && <span className="rv-delta" data-tone={toneOfDelta(d)}><D aria-hidden="true" />{deltaText(x, d)}</span>}<span className="tabular-nums">n={c.n}/{b.n}</span></span>
            </button>
          );
        })}
        {data.missing.map((k) => (
          <div key={k} className="rv-m" aria-disabled="true" title={k + ' 還沒有記錄，收集後才能畫'}><span className="rv-m-l"><CircleDashed aria-hidden="true" />{k}</span><span className="rv-m-v">—</span><span className="rv-tag">未收集</span></div>
        ))}
      </div>
      {cur.length ? (
        <section className="rv-hero" aria-label="大圖與重點">
          <div className="rv-chart" data-block="rv-chart"><Hero m={m} a={aggOf(data, m.key)} tasks={cur} versions={data.versions} range={range} /></div>
          <div className="rv-ins" data-block="rv-insights">
            <h2 className="rv-h2">重點</h2>
            <ul>
              {list.map((x) => (
                <li key={x.key} data-ins={x.key} data-tone={x.tone} data-hot={x.key === hot ? '' : undefined}>
                  <span className="rv-in-t">{x.text}<span className="rv-in-n tabular-nums">{x.n}</span></span>
                  <a className="rv-ev" data-action="open-insight" title="看依據" aria-label={'看依據：' + x.text} href={reviewHref(x.to.tab, q, { ...(x.to.focus ? { focus: x.to.focus } : {}), ...(x.to.drill ? { drill: x.to.drill } : {}), from: x.key })}><ArrowUpRight aria-hidden="true" /></a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : <p className="rv-state" data-state="empty"><Inbox aria-hidden="true" />這段期間沒有落地的任務。把期間拉長，或把版本切回全部。</p>}
    </div>
  );
}

function WeeklyTab({ p }: { p: PageProps }) {
  const w = useWeekly(p.route.query.get('until'));
  return <WeeklyPane w={w} nonce={typeof p.data?.nonce === 'string' ? p.data.nonce : ''} />;
}

// 每個子分頁畫好時各有一個就緒 block（rv-<tab>），L 的 render.json 等它出現。
function pane(tab: TabKey, s: Load, retry: () => void, range: Range, p: PageProps): ReactNode {
  if (tab === 'weekly') return <div data-block="rv-weekly"><WeeklyTab p={p} /></div>;
  // 舊 Docs 讀 route.parts 與 query.health；health=1 是文件健康的寬卡。
  if (tab === 'health') return <div data-block="rv-health"><Docs {...p} route={{ ...p.route, parts: [], query: new URLSearchParams('health=1') } as unknown as PageProps['route']} /></div>;
  if (s.st !== 'ok') return <Status s={s} retry={retry} />;
  if (tab === 'explore') return <div data-block="rv-explore"><Explore data={s.data} range={range} /></div>;
  if (tab === 'spend') return <div data-block="rv-spend"><SpendTab data={s.data} range={range} page={p} /></div>;
  if (!s.data.tasks.some((t) => t.ended != null)) {
    return <div className="rv-state" data-state="empty" data-block={'rv-' + tab}><CircleDashed aria-hidden="true" /><span>還沒有任務走到 land。完成第一個任務後，這裡會畫出它。</span><a className="rv-chip" href={hrefOf('work')} data-action="open-work"><SquareTerminal aria-hidden="true" />去工作頁開一個任務</a></div>;
  }
  return <Overview data={s.data} range={range} q={p.route.query} />;
}

export function Review(p: PageProps) {
  const tab: TabKey = TABS.find((t) => t.key === p.route.tab)?.key ?? 'overview';
  const [s, retry] = useReview();
  const data = s.st === 'ok' ? s.data : null;
  const qs = p.route.query.toString(), today = dayStart(p.now);
  const range = useMemo(() => rangeOf(new URLSearchParams(qs), data?.versions ?? [], today), [qs, data, today]);
  return (
    <div className="rv-page" data-block="review">
      <SubNav tab={tab} q={p.route.query} data={data} go={p.go} />
      <div className="rv-body">{pane(tab, s, retry, range, p)}</div>
    </div>
  );
}

```

4. 在 `station-ui/src/components/Review.css` 寫樣式（版面照 `.fankeel/build/task-20261119T031644/scratch/review-final/rf.css` 與 `.fankeel/build/task-20261119T031644/scratch/r3/r3.css`）：

```css
/* station-ui/src/components/Review.css — 回顧頁：子分頁列、共用篩選浮層、狀態、總覽。token 全來自 index.css；間距 4/8/12/16/24，圓角 10/6。 */
.rv-page { display: flex; flex-direction: column; min-block-size: 0; }
.rv-sub { position: sticky; inset-block-start: 0; z-index: 20; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-block-size: 52px; padding: 8px 24px; border-block-end: 1px solid var(--border); background: var(--background); }
.rv-tabs { display: flex; gap: 4px; }
.rv-tab { display: inline-flex; align-items: center; gap: 8px; min-block-size: 36px; padding: 0 12px; border-radius: 6px; color: var(--sd-muted-ink); font-size: 14px; transition: background-color 150ms ease-out, color 150ms ease-out; }
.rv-tab svg, .rv-chip svg, .rv-cov svg, .rv-seg svg, .rv-state svg, .rv-m-l svg, .rv-delta svg, .rv-ev svg { inline-size: 16px; block-size: 16px; flex: none; }
.rv-tab:hover { background: var(--muted); color: var(--foreground); }
.rv-tab[aria-current="page"] { background: var(--muted); color: var(--foreground); font-weight: 600; }
.rv-sp { flex: 1; }
.rv-pop-at { position: relative; }
.rv-chip, .rv-cov { display: inline-flex; align-items: center; gap: 8px; min-block-size: 36px; padding: 0 12px; border: 1px solid var(--border); border-radius: 6px; background: var(--background); white-space: nowrap; }
.rv-chip:hover, .rv-opt:hover, .rv-ev:hover { background: var(--muted); }
.rv-cov { border-style: dashed; color: var(--sd-muted-ink); }
.rv-cov b { color: var(--foreground); }
.rv-pop { position: absolute; inset-block-start: calc(100% + 4px); inset-inline-end: 0; z-index: 40; display: grid; gap: 4px; min-inline-size: 168px; max-block-size: 320px; overflow: auto; padding: 4px; border: 1px solid var(--border); border-radius: 10px; background: var(--background); box-shadow: 0 8px 24px color-mix(in oklch, var(--foreground) 14%, transparent); }
.rv-cal { padding: 12px; gap: 8px; }
.rv-opt { display: flex; align-items: center; gap: 8px; min-block-size: 32px; padding: 0 8px; border-radius: 6px; text-align: start; }
.rv-ck { visibility: hidden; inline-size: 14px; block-size: 14px; }
.rv-opt[aria-selected="true"] .rv-ck { visibility: visible; }
.rv-seg { display: inline-flex; padding: 2px; border-radius: 6px; background: var(--muted); }
.rv-seg button { display: inline-grid; place-items: center; min-block-size: 32px; min-inline-size: 40px; padding: 0 8px; border-radius: 4px; color: var(--sd-muted-ink); }
.rv-seg button[aria-pressed="true"] { background: var(--background); color: var(--foreground); font-weight: 600; box-shadow: inset 0 0 0 1px var(--border); }
.rv-tab:focus-visible, .rv-chip:focus-visible, .rv-opt:focus-visible, .rv-seg button:focus-visible, .rv-m:focus-visible, .rv-ev:focus-visible { outline: 2px solid var(--foreground); outline-offset: 2px; }
.rv-body { padding: 24px; }
.rv-state { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-block-size: 120px; padding: 16px; border: 1px solid var(--border); border-radius: 10px; color: var(--sd-muted-ink); }
.rv-skel { flex: 1; block-size: 80px; border-radius: 6px; background: var(--muted); }
.rv-tag { display: inline-flex; align-items: center; padding: 0 8px; border-radius: 6px; background: var(--muted); color: var(--sd-muted-ink); font-size: 12px; }

.rv-ov { display: grid; gap: 16px; }
.rv-metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(168px, 1fr)); gap: 12px; }
.rv-m { display: grid; gap: 4px; padding: 12px 16px; border: 1px solid var(--border); border-radius: 10px; text-align: start; background: var(--background); }
.rv-m[aria-pressed="true"] { border-color: var(--foreground); box-shadow: inset 0 0 0 1px var(--foreground); }
.rv-m[aria-disabled="true"] { border-style: dashed; color: var(--sd-muted-ink); }
.rv-m-l { display: flex; align-items: center; gap: 8px; color: var(--sd-muted-ink); font-size: 13px; }
.rv-m-v { font-size: 24px; font-weight: 600; line-height: 1.2; }
.rv-m-d { display: flex; align-items: center; gap: 8px; color: var(--sd-muted-ink); font-size: 12px; }
.rv-delta { display: inline-flex; align-items: center; gap: 4px; }
.rv-delta[data-tone="good"] { color: var(--chart-2); }
.rv-delta[data-tone="bad"] { color: var(--destructive); }
.rv-hero { display: grid; grid-template-columns: minmax(0, 2fr) minmax(280px, 1fr); gap: 16px; }
.rv-chart, .rv-ins { padding: 16px; border: 1px solid var(--border); border-radius: 10px; }
.rv-svg { display: block; inline-size: 100%; block-size: auto; }
.rv-band { fill: var(--muted); opacity: .5; }
.rv-band[data-alt] { opacity: .2; }
.rv-grid { stroke: var(--border); }
.rv-ax { fill: var(--sd-muted-ink); font-size: 11px; }
.rv-rel { stroke: var(--sd-muted-ink); stroke-dasharray: 3 3; }
.rv-dot { fill: var(--chart-1); stroke: var(--background); }
.rv-med { stroke: var(--foreground); stroke-width: 2; }
.rv-h2 { margin: 0 0 8px; font-size: 14px; font-weight: 600; }
.rv-ins ul { display: grid; gap: 4px; margin: 0; padding: 0; list-style: none; }
.rv-ins li { position: relative; display: flex; align-items: center; gap: 8px; padding: 8px; border-radius: 6px; }
.rv-ins li[data-hot] { background: var(--muted); }
.rv-ins li[data-hot]::before { content: ""; position: absolute; inset-block: 8px; inset-inline-start: -8px; inline-size: 4px; border-radius: 2px; background: var(--foreground); }
.rv-in-t { flex: 1; min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; }
.rv-in-n { margin-inline-start: 8px; color: var(--sd-muted-ink); font-size: 12px; }
.rv-ev { display: inline-grid; place-items: center; inline-size: 32px; block-size: 32px; border-radius: 6px; }
@media (max-width: 1100px) { .rv-hero { grid-template-columns: minmax(0, 1fr); } }
@media (prefers-reduced-motion: reduce) { .rv-tab { transition: none; } }
```

5. 寫 `review.js` 的入口。在 `station-ui/src/lazy/review.tsx` 寫（D 的 `vite.config.ts` 看到這個檔才打包 `review.js`，`loadLazy('review')` 載完讀 `window.__fkLazy.review`）：

```tsx
// station-ui/src/lazy/review.tsx — review.js 延後 bundle 的入口（index 共用介面「延後載入的 bundle」「loadLazy」兩列）。
// 只有這裡 import Review，連帶 Explore、SpendTab 與回顧的圖都只進 review.js，不進 app.js。
import { Review } from '@/components/Review';

((window as unknown as { __fkLazy?: Record<string, unknown> }).__fkLazy ??= {}).review = { Review };
```

6. 跑測試和型別檢查，確認都綠：

```
cd station-ui && npx vitest run src/components/Review.test.tsx && npx tsc --noEmit
```

7. Commit：`feat(station-ui): 回顧頁外框、共用期間與版本段、總覽`。

## Task 2: 儀表板

**Files:**
- Modify: `station-ui/src/components/Review.tsx` — `TABS` 插入 `dashboard`；`pane()` 加 dashboard 分支；新增 `daysOf`、`byType`、`DayChart`、`Dashboard`、`Drill`
- Modify: `station-ui/src/components/Review.css` — 統計磚、面板格、準星、單一面板、落點標記
- Read: `station-ui/src/lib/review.ts` — 型別 `ReviewData`、`ReviewTask`、`Range`（I）
- Read: `station-ui/src/lib/format.ts` — `median`
- Read: `.fankeel/build/2026-11-19-station-concepts/review-R1.html` — 面板格與單一面板的版面
- Read: `.fankeel/build/task-20261119T031644/scratch/review-r1/build.js` — 面板清單、軸、準星的幾何（`:36-87`、`:106-158`）
- Test: `station-ui/src/components/Review.test.tsx`

**Interfaces:**
- Consumes: Task 1 的 `valueOf`、`TABS`、`Metric`、`METRICS`、`PANEL_OF`、`AGG_WORD`、`landed`、`before`、`aggOf`、`agg`、`stat`、`fmt`、`delta`、`deltaText`、`toneOfDelta`、`bandOf`、`cmpVer`、`reviewHref`、`pane()`；型別 `ReviewData`、`ReviewTask`、`Range`（I，`station-ui/src/lib/review.ts`，Task 1 已 import）
- Produces: `export function daysOf(tasks: ReviewTask[], r: Range): Array<{ t: number; ts: ReviewTask[] }>`；`export function byType(ts: ReviewTask[]): Array<{ type: string; n: number; tot: number; p50: number; p90: number; max: { usd: number; task: string } }>`；`function Dashboard(p: { data: ReviewData; range: Range; q: URLSearchParams })`；DOM 的就緒 block `rv-dashboard`（面板格與單一面板都是）

**Flows:** none — 同 Task 1。

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. 先寫會紅的測試。在 `station-ui/src/components/Review.test.tsx` 的 import 那一行，`reviewHref` 後面加上 `daysOf, byType`，然後在檔尾補：

```tsx
describe('儀表板', () => {
  it('buckets landed tasks by day', () => {
    const r = { from: NOW - 3 * DAY, to: NOW };
    const d = daysOf(DATA.tasks.filter((t) => t.ended != null && t.ended >= r.from), r);
    expect(d.length).toBe(4);
    expect(d.reduce((s, x) => s + x.ts.length, 0)).toBe(3);
  });
  it('splits spend into the main session and each agent type', () => {
    const rows = byType(DATA.tasks.slice(0, 2));
    expect(rows.map((r) => r.type).sort()).toEqual(['implementer', '主 session']);
    expect(rows.find((r) => r.type === 'implementer')!.tot).toBe(15);
  });
  it('draws the tiles, the panels and the not-collected gaps', async () => {
    stub(() => ok(DATA));
    render(<Review {...props('dashboard')} />);
    await screen.findByRole('heading', { name: '每個落地任務的花費' });
    expect(document.querySelector('[data-block="review"] [data-block="rv-dashboard"]')).toBeTruthy();
    expect(document.querySelectorAll('[data-block="rv-stats"] a').length).toBe(6);
    for (const id of ['pn-cost-task', 'pn-duration', 'pn-agent-cost', 'pn-gate-wait', 'pn-back-rate', 'pn-landed', 'pn-dispatch', 'pn-model-cost']) expect(document.getElementById(id)).toBeTruthy();
    expect(screen.getAllByText('未收集').length).toBeGreaterThanOrEqual(2);
  });
  it('moves one crosshair across every panel with the arrow keys', async () => {
    stub(() => ok(DATA));
    render(<Review {...props('dashboard', 'p=7d')} />);
    const svg = (await screen.findByRole('img', { name: /每天落地任務的花費/ }));
    const before = document.querySelector('#pn-duration .rv-tip')!.textContent;
    fireEvent.keyDown(svg, { key: 'ArrowLeft' });
    expect(document.querySelector('#pn-duration .rv-tip')!.textContent).not.toBe(before);
  });
  it('lands an insight on its panel with a way back to the sentence', async () => {
    stub(() => ok(DATA));
    render(<Review {...props('dashboard', 'p=30d&focus=pn-cost-task&from=usd-1')} />);
    await screen.findByRole('heading', { name: '每個落地任務的花費' });
    expect(document.getElementById('pn-cost-task')!.hasAttribute('data-target')).toBe(true);
    expect(screen.getByRole('link', { name: /回到總覽/ }).getAttribute('href')).toMatch(/p=30d&ins=usd-1$/);
  });
  it('opens one panel full width, split by version line', async () => {
    stub(() => ok(DATA));
    render(<Review {...props('dashboard', 'drill=usd')} />);
    const rows = await screen.findAllByRole('row');
    expect(rows.map((r) => r.querySelector('th')?.textContent)).toEqual(expect.arrayContaining(['0.24x', '0.23x']));
    expect(screen.getByRole('link', { name: '回到儀表板' })).toBeTruthy();
  });
});
```

2. 跑一次，確認是紅的（`daysOf`、`byType` 不存在；dashboard 會落到總覽）：

```
cd station-ui && npx vitest run src/components/Review.test.tsx
```

3. 在 `station-ui/src/components/Review.tsx` 頂部的 lucide import 補上 `ArrowLeft, Bot, Cpu, CornerDownLeft, LayoutGrid, Maximize2, PackageCheck`；在 `TABS` 裡把 overview 那一行換成下面兩行：

```tsx
  { key: 'overview', label: '總覽', icon: LayoutDashboard, shared: true },
  { key: 'dashboard', label: '儀表板', icon: LayoutGrid, shared: true },
```

4. 在 `station-ui/src/components/Review.tsx` 的 `pane()` 裡，在最後的 `return <Overview … />;` 前面加一行：

```tsx
  if (tab === 'dashboard') return <Dashboard data={s.data} range={range} q={p.route.query} />;
```

5. 在 `station-ui/src/components/Review.tsx` 的 `function WeeklyTab` 前面加上儀表板：

```tsx
// ---- 儀表板（review-R1.html）：統計磚、面板一格一題、共用準星、豎線是發版；一個面板可放滿寬依版本線拆 ----
export function daysOf(tasks: ReviewTask[], r: Range): Array<{ t: number; ts: ReviewTask[] }> {
  const out: Array<{ t: number; ts: ReviewTask[] }> = [];
  for (let t = r.from; t <= r.to && out.length < 120; t += DAY) out.push({ t, ts: [] });
  // inRange 看 started，期間後才落地的任務放進最後一天。
  for (const k of tasks) { const i = Math.min(out.length - 1, Math.floor((k.ended! - r.from) / DAY)); if (out[i]) out[i].ts.push(k); }
  return out;
}
const q90 = (xs: number[]) => { const v = [...xs].sort((a, b) => a - b); return v.length ? v[Math.min(v.length - 1, Math.floor(v.length * 0.9))] : null; };
const MAIN = '主 session';
/** 每種 agent 類型（含主 session）在這些任務花了多少：次數是用到它的任務數，p50／p90 是每個任務的花費。 */
export function byType(ts: ReviewTask[]) {
  const m = new Map<string, Array<{ usd: number; task: string }>>();
  for (const t of ts) {
    const per = new Map<string, number>();
    for (const s of t.stages) { per.set(MAIN, (per.get(MAIN) ?? 0) + s.mainUsd); for (const [k, u] of Object.entries(s.types)) per.set(k, (per.get(k) ?? 0) + u); }
    for (const [k, u] of per) if (u > 0) { if (!m.has(k)) m.set(k, []); m.get(k)!.push({ usd: u, task: t.task }); }
  }
  return [...m].map(([type, xs]) => ({ type, n: xs.length, tot: xs.reduce((s, x) => s + x.usd, 0), p50: median(xs.map((x) => x.usd))!, p90: q90(xs.map((x) => x.usd))!, max: xs.reduce((a, b) => (b.usd > a.usd ? b : a)) })).sort((a, b) => b.tot - a.tot);
}

type Series = Array<number | null>;
type Layer = { kind: 'line' | 'ghost' | 'bars'; v: Series } | { kind: 'band'; lo: Series; hi: Series } | { kind: 'stack'; layers: number[][] };
const niceMax = (v: number) => { if (v <= 0) return 1; const e = 10 ** Math.floor(Math.log10(v)); for (const k of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (k * e >= v) return k * e; return 10 * e; };
const md = (t: number) => { const d = new Date(t); return d.getMonth() + 1 + '/' + d.getDate(); };
const CL = 44, CR = 10, CT = 18, CB = 26;

function DayChart({ days, layers, fy, pin, setPin, marks, label, w, h }: { days: number[]; layers: Layer[]; fy(v: number): string; pin: number; setPin(i: number): void; marks: Array<{ i: number; label: string | null }>; label: string; w: number; h: number }) {
  const n = days.length, bw = (w - CL - CR) / n, x = (i: number) => CL + (i + 0.5) * bw;
  const vals = layers.flatMap((l) => (l.kind === 'stack' ? days.map((_, i) => l.layers.reduce((s, v) => s + v[i], 0)) : l.kind === 'band' ? l.hi : l.v)).filter((v): v is number => v != null);
  const top = niceMax(Math.max(0, ...vals)), base = h - CB;
  const y = (v: number) => CT + (base - CT) * (1 - Math.min(v, top) / top);
  const path = (v: Series) => v.map((z, i) => (z == null ? '' : (i && v[i - 1] != null ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(z).toFixed(1))).join('');
  const bar = (i: number, a: number, b: number, cls: string, k: string) => <rect key={k} className={cls} x={x(i) - bw * 0.31} y={y(b)} width={Math.max(2, bw * 0.62)} height={Math.max(0.5, y(a) - y(b))} rx={1.5} />;
  return (
    <svg className="rv-svg" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} tabIndex={0}
      onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); if (r.width) setPin(Math.max(0, Math.min(n - 1, Math.floor((((e.clientX - r.left) / r.width) * w - CL) / bw)))); }}
      onKeyDown={(e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); setPin(Math.max(0, Math.min(n - 1, pin + (e.key === 'ArrowLeft' ? -1 : 1)))); } }}>
      {[0, 1, 2, 3, 4].map((k) => <g key={'g' + k}><line className="rv-grid" x1={CL} x2={w - CR} y1={y((top * k) / 4)} y2={y((top * k) / 4)} /><text className="rv-ax" x={CL - 6} y={y((top * k) / 4) + 4} textAnchor="end">{fy((top * k) / 4)}</text></g>)}
      {days.map((t, i) => (i % 7 ? null : <text key={'x' + i} className="rv-ax" x={x(i)} y={h - 6} textAnchor="middle">{md(t)}</text>))}
      {marks.map((m, k) => <g key={'r' + k}><line className={m.label ? 'rv-rel' : 'rv-tick'} x1={x(m.i)} x2={x(m.i)} y1={m.label ? CT - 4 : base - 6} y2={base} />{m.label && <text className="rv-ax" x={x(m.i)} y={CT - 7} textAnchor="middle">{m.label}</text>}</g>)}
      {layers.map((l, k) => {
        if (l.kind === 'ghost') return <path key={k} className="rv-gh" d={path(l.v)} />;
        if (l.kind === 'line') return <g key={k}><path className="rv-ln" d={path(l.v)} />{l.v.map((v, i) => (v == null ? null : <circle key={i} className="rv-pt" cx={x(i)} cy={y(v)} r={2.5} />))}</g>;
        if (l.kind === 'bars') return <g key={k}>{l.v.map((v, i) => (v ? bar(i, 0, v, 'rv-br', 'b' + i) : null))}</g>;
        if (l.kind === 'band') return <g key={k}>{l.lo.map((v, i) => (v == null || l.hi[i] == null ? null : bar(i, v, l.hi[i]!, 'rv-bd', 'd' + i)))}</g>;
        return <g key={k}>{days.map((_, i) => { let s = 0; return l.layers.map((v, j) => { const a = s; s += v[i]; return v[i] > 0 ? bar(i, a, s, 'rv-br rv-s' + ((j % 5) + 1), i + '-' + j) : null; }); })}</g>;
      })}
      <line className="rv-xh" x1={x(pin)} x2={x(pin)} y1={CT} y2={base} />
    </svg>
  );
}

type PanelDef = { id: string; title: string; unit: string; icon: typeof Coins; span: 4 | 6 | 8; layers: Layer[]; fy(v: number): string; tip(i: number): string; legend?: string[]; drill?: Metric['key'] };

function Dashboard({ data, range, q }: { data: ReviewData; range: Range; q: URLSearchParams }) {
  const prevR = before(range);
  const cur = landed(data.tasks, range), prev = landed(data.tasks, prevR);
  const D = daysOf(cur, range), P = daysOf(prev, prevR);
  const [pin, setPin] = useState(D.length - 1);
  const focus = q.get('focus'), from = q.get('from'), drill = METRICS.find((m) => m.key === q.get('drill') && !m.rate);
  useEffect(() => { if (focus) document.getElementById(focus)?.scrollIntoView?.({ block: 'start' }); }, [focus]);
  const back = from ? <a className="rv-from" data-action="back-to-insight" href={reviewHref('overview', q, { ins: from })}><CornerDownLeft aria-hidden="true" />回到總覽這一句</a> : null;
  if (drill) return <Drill data={data} m={drill} tasks={cur} range={range} q={q} back={back} />;

  const M = Object.fromEntries(METRICS.map((m) => [m.key, m])) as Record<Metric['key'], Metric>;
  const of = (days: typeof D, m: Metric) => days.map((d) => (d.ts.length ? stat(m, d.ts, aggOf(data, m.key)).v : null));
  const types = byType(cur), names = types.slice(0, 5).map((t) => t.type);
  const share = (t: ReviewTask, k: string) => t.stages.reduce((s, x) => s + (k === MAIN ? x.mainUsd : x.types[k] ?? 0), 0);
  const stack = [...names.map((k) => D.map((d) => d.ts.reduce((s, t) => s + share(t, k), 0))), D.map((d) => d.ts.reduce((s, t) => s + t.usd - names.reduce((z, k) => z + share(t, k), 0), 0))];
  const marks = data.versions.filter((v) => v.date >= range.from && v.date <= range.to).map((v, i, xs) => ({ i: Math.floor((v.date - range.from) / DAY), label: !i || bandOf(xs[i - 1].version) !== bandOf(v.version) ? bandOf(v.version) : null }));
  const day = (i: number) => md(D[i].t) + ' · ' + D[i].ts.length + ' 個';
  const line = (m: Metric): Layer[] => [{ kind: 'ghost', v: of(P, m) }, { kind: m.rate ? 'bars' : 'line', v: of(D, m) }];
  const word = (m: Metric) => AGG_WORD[aggOf(data, m.key)];
  const panels: PanelDef[] = [
    { id: 'pn-cost-task', title: '每個落地任務的花費', unit: '$ · ' + word(M.usd), icon: Coins, span: 6, layers: line(M.usd), fy: (v) => '$' + Math.round(v), tip: (i) => day(i) + ' · ' + fmt(M.usd, of(D, M.usd)[i]) + ' · 前期 ' + fmt(M.usd, of(P, M.usd)[i]), drill: 'usd' },
    { id: 'pn-duration', title: '每個落地任務的時長', unit: '小時 · ' + word(M.ms), icon: Timer, span: 6, layers: line(M.ms), fy: (v) => Math.round(v / 36e5) + 'h', tip: (i) => day(i) + ' · ' + fmt(M.ms, of(D, M.ms)[i]) + ' · 前期 ' + fmt(M.ms, of(P, M.ms)[i]), drill: 'ms' },
    { id: 'pn-agent-cost', title: '花費 · 依 agent 類型', unit: '$ / 天 · 疊加', icon: Bot, span: 8, layers: [{ kind: 'stack', layers: stack }], fy: (v) => '$' + Math.round(v), legend: [...names, '其他'], tip: (i) => md(D[i].t) + ' · ' + [...names, '其他'].map((k, j) => k + ' $' + stack[j][i].toFixed(2)).join(' · ') },
    { id: 'pn-gate-wait', title: 'gate 等你', unit: '小時 / 任務 · ' + word(M.gateWaitMs) + '–p90', icon: Hourglass, span: 4, layers: [{ kind: 'band', lo: of(D, M.gateWaitMs), hi: D.map((d) => q90(d.ts.flatMap((t) => (t.gateWaitMs == null ? [] : [t.gateWaitMs])))) }, ...line(M.gateWaitMs)], fy: (v) => (v / 36e5).toFixed(1) + 'h', tip: (i) => day(i) + ' · ' + fmt(M.gateWaitMs, of(D, M.gateWaitMs)[i]) + ' · p90 ' + fmt(M.gateWaitMs, q90(D[i].ts.flatMap((t) => (t.gateWaitMs == null ? [] : [t.gateWaitMs])))), drill: 'gateWaitMs' },
    { id: 'pn-back-rate', title: '退回前一站', unit: '% 的任務', icon: Undo2, span: 4, layers: line(M.backs), fy: (v) => Math.round(v * 100) + '%', tip: (i) => day(i) + ' · ' + fmt(M.backs, of(D, M.backs)[i]) },
    { id: 'pn-landed', title: '落地的任務', unit: '個 / 天', icon: PackageCheck, span: 4, layers: [{ kind: 'bars', v: D.map((d) => d.ts.length) }, { kind: 'ghost', v: P.map((d) => d.ts.length) }], fy: (v) => String(Math.round(v)), tip: (i) => day(i) + ' · 前期 ' + P[i]?.ts.length + ' 個' },
  ];
  const usdOf = (ts: ReviewTask[]) => '$' + Math.round(ts.reduce((s, t) => s + t.usd, 0)).toLocaleString('en-US');
  const tiles = [
    { id: 'pn-agent-cost', icon: Coins, label: '總花費', v: usdOf(cur), d: '前期 ' + usdOf(prev), tone: 'flat' },
    { id: 'pn-landed', icon: PackageCheck, label: '落地', v: String(cur.length), d: '前期 ' + prev.length, tone: 'flat' },
    ...METRICS.map((m) => { const a = aggOf(data, m.key), c = stat(m, cur, a).v, b = stat(m, prev, a).v, d = delta(m, c, b); return { id: PANEL_OF[m.key], icon: m.icon, label: m.label, v: fmt(m, c), d: (d == null ? '' : deltaText(m, d) + ' · ') + '前期 ' + fmt(m, b), tone: toneOfDelta(d) }; }),
  ];
  const card = (id: string, span: number, head: ReactNode, body: ReactNode) => (
    <section key={id} id={id} className="rv-pn" data-span={span} data-block={id} data-target={focus === id ? '' : undefined} aria-labelledby={id + '-t'}>
      {focus === id && back}{head}{body}
    </section>
  );
  return (
    <div className="rv-dash" data-block="rv-dashboard">
      <div className="rv-stats" data-block="rv-stats">
        {tiles.map((t) => <a key={t.label} className="rv-st" href={reviewHref('dashboard', q, { focus: t.id })}><span className="rv-m-l"><t.icon aria-hidden="true" />{t.label}</span><span className="rv-m-v tabular-nums">{t.v}</span><span className="rv-delta" data-tone={t.tone}>{t.d}</span></a>)}
      </div>
      <div className="rv-grid" data-block="rv-grid">
        {panels.map((p) => card(p.id, p.span,
          <header className="rv-pn-h"><p.icon aria-hidden="true" /><h3 id={p.id + '-t'}>{p.title}</h3><span className="rv-pn-u">{p.unit}</span><span className="rv-sp" />
            {p.drill && <a className="rv-ev" data-action="view-panel" href={reviewHref('dashboard', q, { drill: p.drill })} aria-label={p.title + '：放滿寬，依版本線拆'} title="放滿寬，依版本線拆"><Maximize2 aria-hidden="true" /></a>}</header>,
          <>
            {p.legend && <p className="rv-lgs">{p.legend.map((k, j) => <span key={k} className="rv-lg"><span className={'rv-sw rv-s' + ((j % 5) + 1)} aria-hidden="true" />{k}</span>)}</p>}
            <DayChart days={D.map((d) => d.t)} layers={p.layers} fy={p.fy} pin={pin} setPin={setPin} marks={marks} label={'每天' + p.title.replace(/^每個/, '')} w={p.span * 90} h={196} />
            <p className="rv-tip" role="status">{p.tip(pin)}</p>
          </>))}
        {card('pn-dispatch', 8, <header className="rv-pn-h"><Bot aria-hidden="true" /><h3 id="pn-dispatch-t">每種 agent 花多少</h3><span className="rv-pn-u">$ · 每個任務的 p50／p90</span></header>,
          <table className="rv-dt"><thead><tr><th scope="col">類型</th><th scope="col">任務數</th><th scope="col">總計</th><th scope="col">p50</th><th scope="col">p90</th><th scope="col">最貴一筆</th></tr></thead>
            <tbody>{types.slice(0, 9).map((r) => <tr key={r.type}><th scope="row">{r.type}</th><td className="tabular-nums">{r.n}</td><td className="tabular-nums">${r.tot.toFixed(2)}</td><td className="tabular-nums">${r.p50.toFixed(2)}</td><td className="tabular-nums">${r.p90.toFixed(2)}</td><td className="rv-dt-max">${r.max.usd.toFixed(2)} {r.max.task}</td></tr>)}</tbody></table>)}
        <div className="rv-gaps" data-span={4}>
          {card('pn-model-cost', 4, <header className="rv-pn-h"><Cpu aria-hidden="true" /><h3 id="pn-model-cost-t">花費 · 依模型</h3><span className="rv-sp" /><span className="rv-tag">未收集</span></header>, <p className="rv-gap-why">回顧資料只有每站主 session 與各 agent 類型的合計，沒有依模型拆。</p>)}
          {data.missing.map((k, i) => card('pn-gap-' + i, 4, <header className="rv-pn-h"><CircleDashed aria-hidden="true" /><h3 id={'pn-gap-' + i + '-t'}>{k}</h3><span className="rv-sp" /><span className="rv-tag">未收集</span></header>, <p className="rv-gap-why">{k} 沒有寫進 session 紀錄，畫不出來。</p>))}
        </div>
      </div>
    </div>
  );
}

function Drill({ data, m, tasks: all, range, q, back }: { data: ReviewData; m: Metric; tasks: ReviewTask[]; range: Range; q: URLSearchParams; back: ReactNode }) {
  const a = aggOf(data, m.key);
  const tasks = all.filter((t) => valueOf(m, t) != null), val = (t: ReviewTask) => valueOf(m, t)!;
  const keyOf = (t: ReviewTask) => (t.version ? bandOf(t.version) : '沒有版本');
  const rows = [...new Set(tasks.map(keyOf))].sort((p, r) => cmpVer(r.slice(0, -1), p.slice(0, -1))).map((b) => {
    const ts = tasks.filter((t) => keyOf(t) === b).sort((p, r) => p.ended! - r.ended!), v = ts.map(val);
    return { b, ts, min: Math.min(...v), mid: agg(a, v), max: Math.max(...v), last: v[v.length - 1] };
  });
  const DW = 1200, DH = 380, span = range.to - range.from || 1;
  const top = niceMax(Math.max(0, ...rows.map((r) => r.max)));
  const x = (t: number) => CL + ((DW - CL - CR) * (Math.min(t, range.to) - range.from)) / span, y = (v: number) => CT + (DH - CT - CB) * (1 - v / top);
  const k = (i: number) => (rows.length > 1 ? 1 - i / (rows.length - 1) : 1);
  return (
    <div className="rv-dash" data-block="rv-dashboard" data-view="drill">
      <div className="rv-pn-h"><a className="rv-ev" href={reviewHref('dashboard', q)} aria-label="回到儀表板" title="回到儀表板"><ArrowLeft aria-hidden="true" /></a><h2 className="rv-h2">{m.label}，依版本線拆</h2><span className="rv-pn-u">{AGG_WORD[a]}</span></div>
      <section className="rv-pn" data-target={back ? '' : undefined} aria-label={m.label + '依版本線拆'}>
        {back}
        <svg className="rv-svg" viewBox={`0 0 ${DW} ${DH}`} role="img" aria-label={'每個落地任務的' + m.label + '，依版本線拆成 ' + rows.length + ' 條'}>
          {[0, 1, 2, 3, 4].map((i) => <g key={'g' + i}><line className="rv-grid" x1={CL} x2={DW - CR} y1={y((top * i) / 4)} y2={y((top * i) / 4)} /><text className="rv-ax" x={CL - 6} y={y((top * i) / 4) + 4} textAnchor="end">{fmt(m, (top * i) / 4)}</text></g>)}
          {rows.map((r, i) => <g key={r.b} className="rv-trg" style={{ '--k': k(i) } as CSSProperties}>
            {r.ts.length > 1 && <path className="rv-tln" d={'M' + r.ts.map((t) => x(t.ended!).toFixed(1) + ' ' + y(val(t)).toFixed(1)).join('L')} />}
            {r.ts.map((t, j) => <circle key={j} className="rv-tdot" cx={x(t.ended!)} cy={y(val(t))} r={3.5}><title>{t.task + ' · ' + (t.version ?? '') + ' · ' + fmt(m, val(t))}</title></circle>)}
          </g>)}
        </svg>
      </section>
      <table className="rv-dt">
        <thead><tr><th scope="col">版本線</th><th scope="col">任務</th><th scope="col">min</th><th scope="col">{AGG_WORD[a]}</th><th scope="col">max</th><th scope="col">最後一個</th></tr></thead>
        <tbody>{rows.map((r, i) => <tr key={r.b}><th scope="row"><span className="rv-sw rv-trg" style={{ '--k': k(i) } as CSSProperties} aria-hidden="true" />{r.b}</th><td className="tabular-nums">{r.ts.length}</td><td className="tabular-nums">{fmt(m, r.min)}</td><td className="tabular-nums">{fmt(m, r.mid)}</td><td className="tabular-nums">{fmt(m, r.max)}</td><td className="tabular-nums">{fmt(m, r.last)}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
```

測試裡 `findAllByRole('row')` 會拿到含表頭在內的每一列；每列的 `th` 文字是版本線（表頭那列是「版本線」），所以 `arrayContaining` 不受表頭影響。`CSSProperties` 來自 react：把檔頭的 `import type { ReactNode } from 'react';` 改成 `import type { CSSProperties, ReactNode } from 'react';`。

6. 在 `station-ui/src/components/Review.css` 檔尾補上儀表板的樣式：

```css
/* 儀表板（review-R1.html）：統計磚、12 欄面板格、準星、單一面板依版本線拆、從總覽點進來的落點 */
.rv-dash { display: grid; gap: 16px; }
.rv-stats { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 12px; }
.rv-st { display: grid; gap: 4px; padding: 12px 16px; border: 1px solid var(--border); border-radius: 10px; }
.rv-st:hover { background: var(--muted); }
.rv-grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 12px; }
.rv-pn { position: relative; display: grid; gap: 8px; align-content: start; min-inline-size: 0; padding: 12px; border: 1px solid var(--border); border-radius: 10px; scroll-margin-block-start: 72px; }
.rv-pn[data-span="4"], .rv-gaps[data-span="4"] { grid-column: span 4; }
.rv-pn[data-span="6"] { grid-column: span 6; }
.rv-pn[data-span="8"] { grid-column: span 8; }
.rv-gaps { display: grid; gap: 12px; align-content: start; }
.rv-gaps .rv-pn { border-style: dashed; }
.rv-pn-h { display: flex; align-items: center; gap: 8px; }
.rv-pn-h svg { inline-size: 16px; block-size: 16px; color: var(--sd-muted-ink); }
.rv-pn-h h3 { margin: 0; font-size: 14px; font-weight: 600; }
.rv-pn-u { color: var(--sd-muted-ink); font-size: 12px; }
.rv-lgs { display: flex; flex-wrap: wrap; gap: 12px; margin: 0; font-size: 12px; color: var(--sd-muted-ink); }
.rv-lg { display: inline-flex; align-items: center; gap: 4px; }
.rv-sw { display: inline-block; inline-size: 10px; block-size: 10px; border-radius: 2px; margin-inline-end: 4px; }
.rv-tip { margin: 0; min-block-size: 20px; color: var(--sd-muted-ink); font-size: 12px; }
.rv-svg:focus-visible { outline: 2px solid var(--foreground); outline-offset: 2px; }
.rv-gh { fill: none; stroke: var(--sd-muted-ink); stroke-dasharray: 4 3; opacity: .6; }
.rv-ln { fill: none; stroke: var(--chart-1); stroke-width: 2; }
.rv-pt { fill: var(--chart-1); }
.rv-br { fill: var(--chart-1); }
.rv-bd { fill: var(--chart-1); opacity: .25; }
.rv-tick { stroke: var(--sd-muted-ink); }
.rv-xh { stroke: var(--foreground); stroke-width: 1; }
.rv-s1 { fill: var(--chart-1); background: var(--chart-1); }
.rv-s2 { fill: var(--chart-2); background: var(--chart-2); }
.rv-s3 { fill: var(--chart-3); background: var(--chart-3); }
.rv-s4 { fill: var(--chart-4); background: var(--chart-4); }
.rv-s5 { fill: var(--chart-5); background: var(--chart-5); }
.rv-dt { inline-size: 100%; border-collapse: collapse; font-size: 13px; }
.rv-dt th, .rv-dt td { padding: 4px 8px; border-block-end: 1px solid var(--border); text-align: start; }
.rv-dt-max { max-inline-size: 240px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rv-gap-why { margin: 0; color: var(--sd-muted-ink); font-size: 13px; }
.rv-trg { --tc: color-mix(in oklab, var(--chart-1) calc(38% + 62% * var(--k)), var(--background)); }
.rv-sw.rv-trg { background: var(--tc); }
.rv-tln { fill: none; stroke: var(--tc); stroke-width: 1.5; }
.rv-tdot { fill: var(--tc); }
.rv-pn[data-target] { outline: 2px solid var(--foreground); outline-offset: 2px; padding-block-start: 24px; }
.rv-from { position: absolute; inset-block-start: -14px; inset-inline-start: 12px; display: inline-flex; align-items: center; gap: 4px; min-block-size: 24px; padding: 0 8px; border-radius: 6px; background: var(--foreground); color: var(--background); font-size: 12px; white-space: nowrap; }
.rv-from svg { inline-size: 14px; block-size: 14px; }
.rv-from:focus-visible, .rv-st:focus-visible { outline: 2px solid var(--foreground); outline-offset: 2px; }
@media (max-width: 1100px) {
  .rv-stats { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .rv-pn[data-span="4"], .rv-pn[data-span="6"], .rv-pn[data-span="8"], .rv-gaps[data-span="4"] { grid-column: 1 / -1; }
}
```

7. 跑測試和型別檢查，確認都綠：

```
cd station-ui && npx vitest run src/components/Review.test.tsx && npx tsc --noEmit
```

8. Commit：`feat(station-ui): 回顧儀表板（面板格、發版標記、共用準星、依版本拆）`。

## Coverage

| promise | task |
|---|---|
| 一頁四個子分頁，共用期間與版本段篩選：總覽（大數字＋主曲線＋自動結論，每句附 n、連到證據）／儀表板（面板格、發版標記、共用十字線）／探索（…）／花費（…） | Task 1（子分頁列、共用篩選、總覽、每句重點的 n 與證據連結、掛探索與花費、六個子分頁的就緒 block）、Task 2（儀表板）；探索與花費的內容是 I 組的 `Explore`、`SpendTab` |
| 同一指標全頁一種算法（中位數或平均擇一，寫在指標說明） | Task 1（`aggOf`、`stat`，算法寫在指標 title）、Task 2（面板單位寫 `AGG_WORD`） |
| 以任務為單位彙總（同任務多個 session 合為一筆）；版本日期取 `chore: 0.x.0 -` commit | struck — B 組 `lib/review.js` 負責（index B 列「§5 後兩點」）；這一組只讀它的 `tasks` 與 `versions` |
| 未收集的指標（verify 失敗、審查退回重做、改了幾行）先在畫面上標「未收集」；任務類別、gate 退回理由、改檔數由「補派工量測」任務補 | Task 1（總覽指標列的 `missing` 磚）、Task 2（儀表板的未收集面板）；資料面由 A、B 組 |
| 不加 Electron；CodeMirror 6 與回顧圖表各自動態 import，只在用到的分頁載入。 | Task 1（回顧這一半：`station-ui/src/lazy/review.tsx` 是 `review.js` 的唯一入口）；CodeMirror 是 G 組 |
