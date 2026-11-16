---
status: design-intent
last_verified: 2026-11-17
---

# Station React — D sessions（F3 最近與比較托盤）Implementation Plan

**Goal:** 在 station-ui 寫出 `Sessions` 頁（`#/sessions`）：現在列、四格期間、篩選加十筆一頁的清單，右邊是最多 3 個的比較托盤，`data-action="compare"` 按下後托盤並排兩欄。
**Architecture:** 純函式放 `station-ui/src/lib/sessions.ts`（期間、篩選、排序、分頁、比較表的列，從 `assets/station/sessions-page.js` 搬來，並修掉它 `tokensOf` 把物件當數字加的 bug）；`Sessions.tsx` 只吃 `PageProps`，勾選與比較的狀態留在元件裡，3 秒一次的輪詢換 `data` 時不會丟。版面用 Tailwind utility，mockup `.ssv-*` 裡 Tailwind 寫不短的部分（期間格、表格、勾選框、托盤、比較表）放在 `Sessions.css`，由元件 import。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2（strict）、vitest 5.1.0 + jsdom 31.0.0、@testing-library/react 16.3.3、lucide-react 1.72.0、Tailwind 4.3.5（全部是 `station-ui/package.json` 的精確版本）。
**Spec:** [2026-11-17-station-react-design.md](2026-11-17-station-react-design.md)
**Planned at:** e9a7cd3e7

Index: [2026-11-17-station-react-index.md](2026-11-17-station-react-index.md)，row `D sessions`。Mockup: `.fankeel/build/2026-11-17-station-v2/mockup-F3.html`（產生它的原始碼在 `.fankeel/build/task-20261116T163417/scratch/f3/f3-r.js`、`f3-client.js`、`f3.css`）。

## Global Constraints

- 只能改這組 row 的 owns：`station-ui/src/components/Sessions.tsx`、`Sessions.test.tsx`、`Sessions.css`、`station-ui/src/lib/sessions.ts`、`sessions.test.ts`。其他一律只讀；`route.ts`、`index.css` 是 A 組的，只透過 index 的 `## 共用介面` 用它們的名字。
- 舊頁原始碼（`assets/station/`、`lib/station.js`）只 `Read:` 來對照，不改（共用介面「舊頁原始碼」）。
- 測試指令：`cd station-ui && npx vitest run <file>`。每個 task 結束時 station-ui 的 `npm run check`（`tsc --noEmit`）與 `npm test`（`vitest run`）都要綠。
- 只有 W 組重建 `assets/station-v2/`：這組不跑 `npm run build`，也不 commit `assets/station-v2/*`。
- vitest 只收 `src/**/*.test.tsx`（`station-ui/vite.config.ts:64`），環境 jsdom，每個測試後由 `src/vitest-setup.ts` 清掉 render。
- `@/` 指 `station-ui/src`（`vite.config.ts` 的 `resolve.alias`，`tsconfig.json` 的 `paths`）；`tsconfig.json` 是 `strict: true`、`allowJs: true`、`checkJs: false`，所以 `@/lib/model.js` 的 JSDoc 型別可以 `import type`。
- 不加相依套件：`station-ui/package.json` 的 devDependencies 都是釘死的版本，CONTRIBUTING.md 的 Maintenance 條件寫「no new dependency」。
- 根目錄 `package.json`：`engines.node >=22.13`；`npm test` 是 `node --test`，其中 `tests/station-v2-ui.test.js:13` 在 `@slow` 下跑整個 station-ui vitest，所以 vitest 壞了根目錄也會壞。
- 畫面文字寫繁體中文，照 mockup 原字。間距只用 4/8/16/24/32；顏色只用 token（`--border`、`--muted`、`--muted-foreground`、`--foreground`、`--ring`、`--primary`、`--card`，以及 A 在 `index.css` 定義的 `--sd-muted-ink`、`--sd-ok`）。design 的 widths：這頁是 desktop，不畫手機寬。
- 按鈕用 `@/components/ui/button` 的 `Button`（150ms 按壓回應、coarse pointer 44px、`disabled` 的原因寫在文字或 `aria-describedby`）；區塊的載入、錯誤、空狀態用 `@/components/BlockState` 的 `BlockState`；缺值用 `Missing`（灰色破折號，`aria-label="沒有資料"`），不寫 0 或「還沒有」。
- 有 sr-only 文字的捲動框一律用 A 的 `.sd-scroll`（`position: relative; min-inline-size: 0; overflow-x: auto`），不自己寫 `overflow-x`（mockup-review.md「共通」那條）。
- 版本號不在這組動：升版在 land 時用 `scripts/version.js` 做（index 第 19 行）。
- Dispatch：任務類別 architectural，`dispatchFor`（`lib/profile.js:498`）把底線抬到 opus、effort high。

## Risks

- `station-ui/vite.config.ts:64` 的 `include` 只有 `src/**/*.test.tsx`，`src/lib/sessions.test.ts` 不會被收進去，`npx vitest run src/lib/sessions.test.ts` 會回「No test files found」 — Task 1 — 先看 `vite.config.ts` 的 `test.include`；還是只有 `*.test.tsx` 就停下回報（這個檔不在任何一組的 owns，這組不能改），不要把測試改名或搬進別的檔。
- A 組的 `route.ts`（`hrefOf`、`PageProps`）與 `index.css`（`.sd-scroll`、`--sd-muted-ink`、`--sd-ok`）還沒落地 — Task 2、Task 3 — 先確認 `station-ui/src/lib/route.ts` 匯出 `hrefOf`、`PageProps`，`station-ui/src/index.css` 有 `.sd-scroll`；沒有就等 A，不自己補。
- `station-ui/node_modules` 在 plan 時沒有安裝（`ls` 查過），`lucide-react` 1.72.0 有沒有 `Columns2` 這個名字沒驗 — Task 3 — 先 `cd station-ui && npm ci`，再在 `station-ui/node_modules/lucide-react/dist/lucide-react.d.ts` 找 `Columns2`；找不到就用同一檔裡兩欄圖示的那個名字，並在回報裡說明。
- `days[].tokens` 是各種 token 的計數物件（`lib/detail.js:245`、`:616` 用 `tokens[k]`），不是數字；舊頁 `sessions-page.js:321-325` 把它當數字加，所以 token 永遠是「—」 — Task 1 — `tokensOf` 的測試同時餵物件與數字。
- 期間格的花費照舊頁 `spendIn` 的算法（`sessions-page.js:136-139`），mockups.md 記了「近 7 天自算 $2,243 對不上」 — Task 1 — 照搬，不另算；這是資料的事，不是這組的修正範圍。
- `StationData.sessions` 的型別是 `@/lib/model.js` 的 `Session`，沒有 `usd`、`agentUsd`、`route`、`stages` 等欄位 — Task 2 — 在元件裡用 `as unknown as Sess[]` 轉成 `sessions.ts` 的 `Sess`，不改 `model.js`（A 的檔）。

## Task 1: sessions.ts — 期間、篩選、排序、分頁與比較表的純函式

**Files:**
- Modify: `station-ui/src/lib/sessions.ts` — 新檔：`Sess` 等型別，`view`、`itemsOf`、`pageOf`、`pagesShown`、`tokensOf`、`quotaParts`、`compareOf` 與格式函式
- Test: `station-ui/src/lib/sessions.test.ts`
- Read: `station-ui/src/lib/model.js` — 用它的 `dayOf`（本地 YYYY-MM-DD）
- Read: `assets/station/sessions-page.js` — 對照 `view`（:155）、`itemsOf`（:201）、`pagerHtml`（:292）、`line`（:314）、`tokensOf`（:321，舊 bug）
- Read: `.fankeel/build/task-20261116T163417/scratch/f3/f3-r.js` — mockup 的比較列（`F.line`、`F.cmpTable`）與格式（`F.money`、`F.tok`、`F.dur`、`F.mid`）
- Read: `station-ui/vite.config.ts` — `test.include`（:64），見 Risks 第一條

**Interfaces:**
- Consumes: `dayOf(ms: number): string`（`@/lib/model.js`，現有）
- Produces: `station-ui/src/lib/sessions.ts` 匯出
  - 型別 `Day`、`Sess`、`Account = { key: string; pp7?: number | null; pp5?: number | null }`、`Period = '1' | '7' | '30' | ''`、`SortKey = 'last' | 'usd' | 'ck'`、`Query = { d: Period; p: string; g: string; c: string; sort: SortKey; dir: 1 | -1; pg: number }`、`PeriodSum`、`Item = { v: string; label: string; n: number }`、`Cell`、`Line`、`StageRow`
  - 常數 `PER = 10`、`PERIODS`、`PLABEL: Record<Period, string>`、`ROUTE`、`SORTS: Record<SortKey, [string, string, string]>`、`FRESH: Query`、`QUOTA_TITLE`
  - `lastOf(s: Sess): number`、`startOf(s: Sess): number`、`costOf(s: Sess): number`、`placeOf(s: Sess): { stage: string; at: number; of: number } | null`
  - `view(all: Sess[], q: Query, now: number): { list: Sess[]; periods: PeriodSum[] }`
  - `itemsOf(key: 'p' | 'g' | 'c', all: Sess[], q: Query, now: number): Item[]`
  - `pageOf<T>(list: T[], pg: number): { rows: T[]; pg: number; pages: number; from: number; to: number }`、`pagesShown(pages: number, pg: number): (number | 'gap')[]`
  - `nowCounts(all: Sess[]): { run: number; gate: number; stale: number }`
  - `tokensOf(s: Sess): number | null`、`quotaParts(usd: number, account: string | null | undefined, accounts: Account[]): string[]`
  - `compareOf(list: Sess[]): { lines: Line[]; stages: StageRow[] }`
  - 格式 `money`、`int`、`tok`、`dur`、`times`（`(v: number) => string | null`）、`when(t: number): string | null`、`midSplit(text: string): [string, string]`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. 先看 `station-ui/vite.config.ts:64`。`include` 若還是只有 src/**/*.test.tsx 一條，停下回報（Risks 第一條），不往下做。

2. Write the failing test. 在 `station-ui/src/lib/sessions.test.ts` 寫：

```ts
import { describe, expect, it } from 'vitest';
import { FRESH, compareOf, itemsOf, pageOf, pagesShown, quotaParts, tokensOf, view } from './sessions';
import type { Sess } from './sessions';

const NOW = new Date(2026, 10, 17, 12, 0, 0).getTime();
const DAY = 864e5;
const mk = (i: number, over: Partial<Sess> = {}): Sess => ({
  id: 'id' + i, task: '任務 ' + i, project: i % 2 ? 'Trovara' : 'fankeel', pkey: i % 2 ? 'r/Trovara' : 'r/fankeel',
  state: 'down', stage: 'land', route: ['survey', 'plan', 'land'], updated: NOW - i * DAY, usd: i, agentUsd: 0, hasDetail: true, ...over,
});

describe('sessions lib', () => {
  it('tokensOf adds every count of an object-shaped day (the old page added the object as a number)', () => {
    const days = [{ day: '2026-11-17', usd: 1, tokens: { input: 10, output: 5, cacheRead: 100 } }, { day: '2026-11-16', usd: 1, tokens: 7 }];
    expect(tokensOf(mk(1, { days }))).toBe(122);
    expect(tokensOf(mk(1, { days: [{ day: '2026-11-17', usd: 1 }] }))).toBeNull();
    expect(tokensOf(mk(1, { days: null }))).toBeNull();
  });
  it('periods count by last move; the list keeps the 30 days, sorts and filters', () => {
    const all = [mk(0), mk(3), mk(10), mk(40, { stage: 'plan' })];
    const v = view(all, FRESH, NOW);
    expect(v.periods.map((p) => [p.d, p.n, p.landed, p.mid])).toEqual([['1', 1, 1, 0], ['7', 2, 2, 0], ['30', 3, 3, 0], ['', 4, 3, 1]]);
    expect(v.periods[3].usd).toBeNull();
    expect(v.list.map((s) => s.id)).toEqual(['id0', 'id3', 'id10']);
    expect(view(all, { ...FRESH, sort: 'usd' }, NOW).list.map((s) => s.id)).toEqual(['id10', 'id3', 'id0']);
    expect(view(all, { ...FRESH, p: 'r/Trovara' }, NOW).list.map((s) => s.id)).toEqual(['id3']);
  });
  it('filter items count what the other filters leave, the busiest project first', () => {
    const all = [mk(0), mk(1), mk(2, { stage: 'plan' })];
    expect(itemsOf('p', all, FRESH, NOW)).toEqual([
      { v: '', label: '全部專案', n: 3 }, { v: 'r/fankeel', label: 'fankeel', n: 2 }, { v: 'r/Trovara', label: 'Trovara', n: 1 },
    ]);
    expect(itemsOf('g', all, FRESH, NOW).map((it) => it.v + ':' + it.n)).toEqual([':3', 'land:2', 'mid:1', 'plan:1']);
  });
  it('pages hold ten rows, clamp past the end and elide the far pages', () => {
    const list = Array.from({ length: 23 }, (_, i) => i);
    expect(pageOf(list, 9)).toMatchObject({ pg: 2, pages: 3, from: 21, to: 23 });
    expect(pageOf([], 0)).toMatchObject({ pg: 0, pages: 1, from: 0, to: 0 });
    expect(pagesShown(20, 10)).toEqual([0, 'gap', 9, 10, 11, 'gap', 19]);
  });
  it('quota parts come from the session account dollars per point, and nothing without one', () => {
    const acc = [{ key: 'a', pp7: 20, pp5: 2 }];
    expect(quotaParts(10, 'a', acc)).toEqual(['週 0.5%', '5H 5%']);
    expect(quotaParts(10, 'b', acc)).toEqual([]);
    expect(quotaParts(10, null, acc)).toEqual([]);
  });
  it('compare marks the larger figure, counts equal ones once, and dashes what none has', () => {
    const a = mk(1, { usd: 4, agentUsd: 1, agents: 3, stages: [{ stage: 'plan', usd: 2 }] });
    const b = mk(2, { usd: 1, agentUsd: 1, agents: 3, stages: [{ stage: 'plan', usd: 1 }] });
    const { lines, stages } = compareOf([a, b]);
    const by = Object.fromEntries(lines.map((l) => [l.label, l]));
    expect(by['花費']).toMatchObject({ kind: 'each', key: true, cells: [{ text: '$5.00', top: true, more: '多 $3.00' }, { text: '$2.00', top: false, more: null }] });
    expect(by['派工']).toMatchObject({ kind: 'same', text: '$1.00', n: 2 });
    expect(by['用時'].kind).toBe('none');
    expect(stages).toEqual([{ stage: 'plan', cells: [{ usd: '$2.00', pct: 100, top: true }, { usd: '$1.00', pct: 50, top: false }] }]);
  });
});
```

3. Run it and watch it fail:

```sh
cd station-ui && npx vitest run src/lib/sessions.test.ts
```

失敗原因應是 ./sessions 這個模組找不到。

4. Write the minimal implementation. 在 `station-ui/src/lib/sessions.ts` 寫：

```ts
// station-ui/src/lib/sessions.ts — F3 Sessions 頁（mockup-F3.html）的純函式：期間格、篩選、排序、分頁與比較表。
// 從 assets/station/sessions-page.js 的 view／itemsOf／compareHtml 搬來；tokensOf 改成把 days[].tokens 的計數物件
// 逐欄加總：舊頁把物件當數字加，token 一直是「—」（.fankeel/build/task-20261116T163417/mockups.md）。
import { dayOf } from '@/lib/model.js';

export type Day = { day: string | null; usd: number | null; tokens?: number | Record<string, number | null> | null };
export type Sess = {
  id: string; task?: string | null; project?: string; pkey?: string; state?: string; stage?: string | null;
  route?: string[] | null; started?: string | number | null; updated?: string | number | null; gateAt?: number | null;
  usd?: number; agentUsd?: number; agents?: number; requests?: number; clock?: number | null; waited?: number | null;
  backtracks?: number | null; hasDetail?: boolean; account?: string | null;
  stages?: { stage: string; usd: number | null }[]; days?: Day[] | null;
};
export type Account = { key: string; pp7?: number | null; pp5?: number | null };
export type Period = '1' | '7' | '30' | '';
export type SortKey = 'last' | 'usd' | 'ck';
export type Query = { d: Period; p: string; g: string; c: string; sort: SortKey; dir: 1 | -1; pg: number };
export type PeriodSum = { d: Period; n: number; landed: number; mid: number; usd: number | null };
export type Item = { v: string; label: string; n: number };
export type Cell = { text: string | null; top: boolean; more: string | null };
export type Line =
  | { label: string; key: boolean; kind: 'none' }
  | { label: string; key: boolean; kind: 'same'; text: string | null; n: number }
  | { label: string; key: boolean; kind: 'each'; cells: Cell[] };
export type StageRow = { stage: string; cells: ({ usd: string; pct: number; top: boolean } | null)[] };

export const PER = 10;
export const PERIODS: Period[] = ['1', '7', '30', ''];
export const PLABEL: Record<Period, string> = { '1': '今天', '7': '近 7 天', '30': '近 30 天', '': '全部時間' };
export const ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
export const SORTS: Record<SortKey, [string, string, string]> = {
  usd: ['依花費排', '高的在前', '低的在前'], last: ['依最後動靜排', '新的在前', '舊的在前'], ck: ['依用時排', '長的在前', '短的在前'],
};
export const FRESH: Query = { d: '30', p: '', g: '', c: '', sort: 'last', dir: -1, pg: 0 };
export const QUOTA_TITLE = '估算：API 價格 ÷ 這個帳號每 1% 額度的美元';

const toMs = (t: unknown) => (typeof t === 'number' ? t : typeof t === 'string' ? Date.parse(t) : NaN);
const fin = (n: number) => (Number.isFinite(n) ? n : 0);
export const lastOf = (s: Sess) => Math.max(fin(toMs(s.updated)), fin(toMs(s.started)));
export const startOf = (s: Sess) => fin(toMs(s.started));
export const costOf = (s: Sess) => (s.usd || 0) + (s.agentUsd || 0);
const stageOf = (s: Sess) => (!(s.route || []).length ? 'init' : s.stage || 'init');
const landed = (s: Sess) => (s.route || []).length > 0 && s.stage === 'land';
const midway = (s: Sess) => (s.route || []).length > 0 && !landed(s);

export function placeOf(s: Sess): { stage: string; at: number; of: number } | null {
  const r = s.route || [];
  const i = s.stage ? r.indexOf(s.stage) : -1;
  return i < 0 || !s.stage ? null : { stage: s.stage, at: i + 1, of: r.length };
}

function dayStart(now: number) { const d = new Date(now); d.setHours(0, 0, 0, 0); return d.getTime(); }
const inPeriod = (s: Sess, d: Period, now: number) => !d || lastOf(s) >= dayStart(now) - (Number(d) - 1) * 864e5;
function firstDay(now: number, n: number) {
  const d = new Date(now);
  return dayOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() - (n - 1), 12).getTime());
}
function spendIn(s: Sess, d: Period, now: number): number {
  const from = firstDay(now, Number(d));
  return (s.days || []).reduce((n, x) => n + (x && x.day && x.day >= from && typeof x.usd === 'number' ? x.usd : 0), 0);
}

function match(s: Sess, q: Query, skip: '' | 'p' | 'g' | 'c' | 'd', now: number): boolean {
  if (skip !== 'p' && q.p && s.pkey !== q.p) return false;
  if (skip !== 'g' && q.g) {
    const g = stageOf(s);
    if (q.g === 'mid' ? g === 'land' || g === 'init' : g !== q.g) return false;
  }
  if (skip !== 'd' && !inPeriod(s, q.d, now)) return false;
  if (skip !== 'c' && q.c && costOf(s) < Number(q.c)) return false;
  return true;
}
const KEY: Record<SortKey, (s: Sess) => number> = { last: lastOf, usd: costOf, ck: (s) => s.clock || 0 };

export function view(all: Sess[], q: Query, now: number): { list: Sess[]; periods: PeriodSum[] } {
  const key = KEY[q.sort];
  const list = all.filter((s) => match(s, q, '', now)).sort((a, b) => q.dir * (key(a) - key(b)) || lastOf(b) - lastOf(a));
  const base = all.filter((s) => match(s, q, 'd', now));
  const periods = PERIODS.map((d) => {
    const L = base.filter((s) => inPeriod(s, d, now));
    const usd = d ? Math.round(L.reduce((n, s) => n + spendIn(s, d, now), 0) * 100) / 100 : null;
    return { d, n: L.length, landed: L.filter(landed).length, mid: L.filter(midway).length, usd };
  });
  return { list, periods };
}

export function itemsOf(key: 'p' | 'g' | 'c', all: Sess[], q: Query, now: number): Item[] {
  const base = all.filter((s) => match(s, q, key, now));
  if (key === 'p') {
    const by = new Map<string, Item>();
    for (const s of base) {
      const v = s.pkey || '';
      const it = by.get(v) || { v, label: s.project || v, n: 0 };
      it.n++;
      by.set(v, it);
    }
    if (q.p && !by.has(q.p)) by.set(q.p, { v: q.p, label: q.p, n: 0 });
    return [{ v: '', label: '全部專案', n: base.length }, ...[...by.values()].sort((a, b) => b.n - a.n)];
  }
  if (key === 'c') {
    return [{ v: '', label: '不限花費', n: base.length },
      ...[10, 50, 100].map((v) => ({ v: String(v), label: '≥ $' + v, n: base.filter((s) => costOf(s) >= v).length }))];
  }
  const c: Record<string, number> = {};
  for (const s of base) {
    const g = stageOf(s);
    c[g] = (c[g] || 0) + 1;
    if (g !== 'land' && g !== 'init') c.mid = (c.mid || 0) + 1;
  }
  return [{ v: '', label: '任何一站', n: base.length }, { v: 'land', label: '走到 land', n: c.land || 0 },
    { v: 'mid', label: '還沒走完（任何一站）', n: c.mid || 0 },
    ...ROUTE.slice(0, 6).map((g) => ({ v: g, label: g, n: c[g] || 0 })), { v: 'init', label: '初始化中', n: c.init || 0 }]
    .filter((it) => it.n || !it.v || it.v === q.g);
}

export function pageOf<T>(list: T[], pg: number) {
  const pages = Math.max(1, Math.ceil(list.length / PER));
  const at = Math.min(Math.max(0, pg), pages - 1);
  return { rows: list.slice(at * PER, at * PER + PER), pg: at, pages, from: list.length ? at * PER + 1 : 0, to: Math.min(list.length, at * PER + PER) };
}
export function pagesShown(pages: number, pg: number): (number | 'gap')[] {
  const show: number[] = [], out: (number | 'gap')[] = [];
  for (let i = 0; i < pages; i++) if (i === 0 || i === pages - 1 || Math.abs(i - pg) <= 1 || (pg < 3 && i < 4) || (pg > pages - 4 && i > pages - 5)) show.push(i);
  show.forEach((i, j) => { if (j && i - show[j - 1] > 1) out.push('gap'); out.push(i); });
  return out;
}

export function nowCounts(all: Sess[]) {
  return {
    run: all.filter((s) => s.state === 'live' && !s.gateAt).length,
    gate: all.filter((s) => s.gateAt && s.state !== 'down').length,
    stale: all.filter((s) => s.state === 'stale' && !s.gateAt).length,
  };
}

export function tokensOf(s: Sess): number | null {
  let t: number | null = null;
  for (const x of s.days || []) {
    const k = x && x.tokens;
    if (typeof k === 'number') t = (t || 0) + k;
    else if (k && typeof k === 'object') t = (t || 0) + Object.values(k).reduce<number>((a, b) => a + (typeof b === 'number' ? b : 0), 0);
  }
  return t;
}

function pctOf(usd: number, pp: number | null | undefined): number | null {
  if (!(usd > 0) || !(typeof pp === 'number' && pp > 0)) return null;
  const p = usd / pp;
  return p >= 1 ? Math.round(p) : Math.round(p * 10) / 10;
}
export function quotaParts(usd: number, account: string | null | undefined, accounts: Account[]): string[] {
  const a = account ? accounts.find((x) => x.key === account) : undefined;
  if (!a) return [];
  const week = pctOf(usd, a.pp7), five = pctOf(usd, a.pp5);
  return [...(week === null ? [] : ['週 ' + week + '%']), ...(five === null ? [] : ['5H ' + five + '%'])];
}

type Fmt = (v: number) => string | null;
export const money: Fmt = (v) => (!(v > 0) ? null : v >= 1000 ? '$' + Math.round(v).toLocaleString('en-US')
  : '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
export const int: Fmt = (v) => (Number.isFinite(v) ? v.toLocaleString('en-US') : null);
export const tok: Fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(n));
export const times: Fmt = (n) => n + ' 次';
export const dur: Fmt = (ms) => {
  if (!Number.isFinite(ms)) return null;
  const m = Math.round(ms / 60000);
  if (m < 1) return '不到 1 分';
  if (m < 60) return m + ' 分';
  const h = Math.floor(m / 60);
  if (h < 24) return h + ' 時' + (m % 60 ? ' ' + (m % 60) + ' 分' : '');
  return Math.floor(h / 24) + ' 天' + (h % 24 ? ' ' + (h % 24) + ' 時' : '');
};
export function when(t: number): string | null {
  if (!t) return null;
  const d = new Date(t), p = (n: number) => String(n).padStart(2, '0');
  return p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}
export function midSplit(text: string): [string, string] {
  const seg = Array.from(new Intl.Segmenter('zh-Hant', { granularity: 'grapheme' }).segment(text), (x) => x.segment);
  return seg.length <= 14 ? [text, ''] : [seg.slice(0, -8).join(''), seg.slice(-8).join('')];
}

function line(label: string, vals: (number | null | undefined)[], fmt: Fmt, key = false): Line {
  if (vals.every((v) => v == null || (v === 0 && fmt(0) === null))) return { label, key, kind: 'none' };
  if (vals.every((v) => v === vals[0])) return { label, key, kind: 'same', text: fmt(vals[0] as number), n: vals.length };
  const nums = vals.map((v) => v || 0), max = Math.max(...nums), at = nums.indexOf(max);
  const second = Math.max(...nums.filter((_, i) => i !== at));
  return { label, key, kind: 'each', cells: vals.map((v) => {
    const top = max > 0 && v === max;
    return { text: v == null ? null : fmt(v), top, more: top ? (vals.length === 2 ? '多 ' + (fmt(max - second) ?? '0') : '最多') : null };
  }) };
}
const stageUsd = (s: Sess, g: string) => (s.stages || []).reduce((n, x) => n + (x && x.stage === g && typeof x.usd === 'number' ? x.usd : 0), 0);

export function compareOf(list: Sess[]): { lines: Line[]; stages: StageRow[] } {
  const lines = [
    line('花費', list.map(costOf), money, true),
    line('主 session', list.map((s) => s.usd || 0), money),
    line('派工', list.map((s) => s.agentUsd || 0), money),
    line('派出 agent', list.map((s) => s.agents ?? null), int),
    line('派工 API 請求', list.map((s) => s.requests ?? null), int),
    line('token', list.map(tokensOf), tok),
    line('用時', list.map((s) => s.clock ?? null), dur),
    line('等你回答', list.map((s) => s.waited ?? null), dur),
    line('退回上一站', list.map((s) => s.backtracks ?? null), times),
  ];
  const gs = ROUTE.filter((g) => list.some((s) => stageUsd(s, g) > 0));
  const max = Math.max(0, ...list.flatMap((s) => gs.map((g) => stageUsd(s, g))));
  const stages = gs.map((g) => {
    const vs = list.map((s) => stageUsd(s, g)), top = Math.max(...vs);
    return { stage: g, cells: vs.map((v) => (v > 0 ? { usd: money(v) as string, pct: Math.max(1, Math.round((v / max) * 100)), top: list.length > 1 && v === top } : null)) };
  });
  return { lines, stages };
}
```

5. Run it and watch it pass, then the type check:

```sh
cd station-ui && npx vitest run src/lib/sessions.test.ts && npm run check
```

6. Commit: `git add station-ui/src/lib/sessions.ts station-ui/src/lib/sessions.test.ts`，訊息 `feat(station-ui): sessions.ts — F3 期間、篩選、比較表的純函式`。

## Task 2: Sessions 頁 — 現在列、期間格、篩選、清單與分頁

**Flows:** F3

**Files:**
- Modify: `station-ui/src/components/Sessions.tsx` — 新檔：`Sessions(props: PageProps)`，畫 `sessions-page`、`sessions-head`、`sessions-now`、`sessions-periods`、`sessions-work` 裡的 `sessions-list`
- Modify: `station-ui/src/components/Sessions.css` — 新檔：清單這半的 `.ssv-*` 樣式
- Test: `station-ui/src/components/Sessions.test.tsx`
- Read: `station-ui/src/lib/route.ts` — A 的 `hrefOf`、`PageProps`
- Read: `station-ui/src/index.css` — A 的 `.sd-scroll`、`--sd-muted-ink`、`--sd-ok`
- Read: `station-ui/src/components/BlockState.tsx` — `BlockState`、`Missing`
- Read: `station-ui/src/components/ui/button.tsx` — `Button` 的 `variant`、`size`
- Read: `.fankeel/build/2026-11-17-station-v2/mockup-F3.html` — 版面與文字（:541-560 是 head 與現在列）
- Read: `.fankeel/build/task-20261116T163417/scratch/f3/f3.css` — `.ssv-*` 原樣式

**Interfaces:**
- Consumes: Task 1 的 `FRESH, PER, PLABEL, QUOTA_TITLE, SORTS, costOf, dur, itemsOf, lastOf, midSplit, money, nowCounts, pageOf, pagesShown, placeOf, quotaParts, view, when` 與型別 `Account, Item, PeriodSum, Query, Sess, SortKey`（`station-ui/src/lib/sessions.ts`）；A 的 `hrefOf(page: PageKey, ...parts: string[]): string`、`PageProps`（共用介面 `station-ui/src/lib/route.ts`）；A 的 `.sd-scroll`（共用介面 `station-ui/src/index.css`）
- Produces: `export function Sessions(props: PageProps): JSX.Element`（`station-ui/src/components/Sessions.tsx`，共用介面「頁元件」給 W）；同檔內的 `Result`、`Sub`、`Quota`、`titleOf`、`SetQ`，Task 3 會用

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. 先確認 `station-ui/src/lib/route.ts` 匯出 `hrefOf` 與 `PageProps`、`station-ui/src/index.css` 有 `.sd-scroll`（Risks 第二條）。

2. Write the failing test. 在 `station-ui/src/components/Sessions.test.tsx` 寫：

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Sessions } from './Sessions';
import type { PageProps } from '@/lib/route';

const NOW = new Date(2026, 10, 17, 12, 0, 0).getTime();
const OK = { loading: false, hasData: true, error: null, readAt: NOW };
const mk = (i: number, over: Record<string, unknown> = {}) => ({
  id: 'sess' + String(i).padStart(4, '0') + '-x', root: 'r', task: '任務 ' + i,
  project: i % 2 ? 'Trovara' : 'fankeel', pkey: i % 2 ? 'r/Trovara' : 'r/fankeel', state: 'down', stage: 'land',
  route: ['survey', 'plan', 'land'], updated: NOW - i * 36e5, started: NOW - i * 36e5 - 6e5,
  usd: i + 1, agentUsd: 0, agents: 2, requests: 5, clock: 6e5, hasDetail: true, ...over,
});
function draw(sessions: unknown[] = Array.from({ length: 12 }, (_, i) => mk(i)), over: Record<string, unknown> = {}) {
  const props = {
    data: { sessions }, load: OK, now: NOW, route: { page: 'sessions', parts: [], query: new URLSearchParams() },
    go: vi.fn(), reload: vi.fn(), openGate: vi.fn(), ...over,
  } as unknown as PageProps;
  return render(<Sessions {...props} />);
}
const rows = (c: HTMLElement) => [...c.querySelectorAll('[data-block="sessions-list"] tbody tr')].map((r) => r.getAttribute('data-row'));

describe('Sessions', () => {
  it('draws the head, four periods with 近 30 天 pressed and ten rows a page', () => {
    const { container } = draw();
    expect(screen.getByRole('heading', { level: 1, name: '最近' })).toBeTruthy();
    const pts = container.querySelectorAll('[data-block="sessions-periods"] [data-period]');
    expect([...pts].map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'true', 'false']);
    expect(rows(container)).toHaveLength(10);
    expect(container.querySelector('[data-block="sessions-list"] nav')?.textContent).toContain('第 1–10 筆，共 12 筆');
    fireEvent.click(screen.getByRole('button', { name: '第 2 頁' }));
    expect(rows(container)).toEqual(['sess0010-x', 'sess0011-x']);
  });
  it('sorts by cost when its header is pressed, and a second press flips the order', () => {
    const { container } = draw();
    fireEvent.click(screen.getByRole('button', { name: '花費' }));
    expect(rows(container)[0]).toBe('sess0011-x');
    expect(container.querySelector('th[aria-sort]')?.getAttribute('aria-sort')).toBe('descending');
    fireEvent.click(screen.getByRole('button', { name: '花費' }));
    expect(rows(container)[0]).toBe('sess0000-x');
  });
  it('the project filter counts each project and keeps only its rows; 重設篩選 brings them back', () => {
    const { container } = draw();
    const sel = screen.getByLabelText('專案') as HTMLSelectElement;
    expect([...sel.options].map((o) => o.textContent)).toEqual(['全部專案（12）', 'fankeel（6）', 'Trovara（6）']);
    fireEvent.change(sel, { target: { value: 'r/Trovara' } });
    expect(rows(container)).toHaveLength(6);
    fireEvent.click(screen.getByRole('button', { name: '重設篩選' }));
    expect(rows(container)).toHaveLength(10);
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
  it('filters that leave nothing say so under the kept heading', () => {
    const { container } = draw([mk(0, { updated: NOW - 40 * 864e5, started: NOW - 40 * 864e5 })]);
    expect(container.querySelector('[data-block="sessions-list"] [data-state="empty"]')?.textContent).toContain('沒有符合這些篩選的 session');
    expect(container.querySelector('#ss-cap')).not.toBeNull();
  });
  it('before the first read the periods and the list draw loading, and the counts are dashes', () => {
    const { container } = draw([], { data: null, load: { loading: true, hasData: false, error: null, readAt: null } });
    expect(container.querySelectorAll('[data-state="loading"]')).toHaveLength(2);
    expect(container.querySelector('[data-block="sessions-now"] [aria-label="沒有資料"]')).not.toBeNull();
  });
});
```

3. Run it and watch it fail:

```sh
cd station-ui && npx vitest run src/components/Sessions.test.tsx
```

4. Write the minimal implementation. 在 `station-ui/src/components/Sessions.tsx` 寫：

```tsx
// station-ui/src/components/Sessions.tsx — F3 Sessions「最近」（mockup-F3.html）：現在列、四格期間（摘要也是日期篩選）、
// 篩選加十筆一頁的清單；右邊的比較托盤最多 3 個（data-action="compare"）。篩選、勾選與比較的狀態留在元件裡，
// 3 秒一次的輪詢換 data 時不會丟；不在資料裡的 id 會被濾掉。
import { useMemo, useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BlockState, Missing } from '@/components/BlockState';
import { hrefOf } from '@/lib/route';
import type { PageProps } from '@/lib/route';
import { FRESH, PER, PLABEL, QUOTA_TITLE, SORTS, costOf, dur, itemsOf, lastOf, midSplit, money, nowCounts, pageOf, pagesShown, placeOf, quotaParts, view, when } from '@/lib/sessions';
import type { Account, Item, PeriodSum, Query, Sess, SortKey } from '@/lib/sessions';
import './Sessions.css';

const titleOf = (s: Sess) => s.task || '（未命名）';

function Mid({ text }: { text: string }) {
  const [h, t] = midSplit(text);
  return <span className="ssv-mid" dir="auto" title={text}><span className="overflow-hidden text-ellipsis">{h}</span>{t && <span className="shrink-0">{t}</span>}</span>;
}

function Result({ s }: { s: Sess }) {
  const p = placeOf(s);
  return (
    <span className="ssv-res inline-flex flex-wrap items-center gap-x-2 gap-y-1">
      {p ? <><span className="font-medium">{p.stage}</span><span className="tabular-nums text-foreground">{p.at}/{p.of}</span></> : <span>初始化中，沒有路線</span>}
      {p && s.state === 'down' && p.stage !== 'land' && <span className="ssv-tag">沒走完</span>}
      {s.state === 'live' && <span className="ssv-tag ssv-tag-run"><span className="size-2 rounded-full bg-current" aria-hidden="true" />在跑</span>}
      {s.state === 'stale' && <span className="ssv-tag">可能已停</span>}
    </span>
  );
}

function Sub({ s, place = true }: { s: Sess; place?: boolean }) {
  return <span className="ssv-sub"><Mid text={s.project || s.pkey || ''} /><code className="font-mono">{s.id.slice(0, 8)}</code>{place && <Result s={s} />}</span>;
}

function Quota({ s, accounts }: { s: Sess; accounts: Account[] }) {
  const c = costOf(s), parts = c > 0 ? quotaParts(c, s.account, accounts) : [];
  return parts.length ? <span className="ssv-q block text-xs text-muted-foreground" title={QUOTA_TITLE}>≈ {parts.join(' · ')}</span> : null;
}

function NowStrip({ all, hasData }: { all: Sess[]; hasData: boolean }) {
  const c = nowCounts(all);
  const n = (v: number) => (hasData ? <b className="tabular-nums">{v}</b> : <Missing />);
  return (
    <a data-block="sessions-now" className="ssv-now" href={hrefOf('live')}>
      <span className="ssv-now-i">{c.run || !hasData ? <>{n(c.run)} 個在跑</> : '沒有 session 在跑'}</span>
      <span className="ssv-now-i">{c.gate || !hasData ? <>{n(c.gate)} 個 gate 等你回答</> : '沒有 gate 等你回答'}</span>
      {c.stale > 0 && <span className="ssv-now-i">{n(c.stale)} 個可能已停</span>}
      <span className="ssv-now-go">到「進行中」看<ArrowRight className="size-4" aria-hidden="true" /></span>
    </a>
  );
}

function Periods({ periods, cur, onPick }: { periods: PeriodSum[]; cur: string; onPick(d: Query['d']): void }) {
  return (
    <div data-block="sessions-periods" className="ssv-pts" role="group" aria-label="期間：以最後動靜算">
      {periods.map((p) => (
        <button key={p.d} type="button" className="ssv-pt" data-period={p.d} aria-pressed={p.d === cur} onClick={() => onPick(p.d)}>
          <span className="ssv-pt-l">{PLABEL[p.d]}</span>
          <span className="ssv-pt-usd tabular-nums">{p.usd === null ? '花費只記 30 天' : '花費 ' + (money(p.usd) ?? '$0')}</span>
          <span className="ssv-pt-n"><b className="tabular-nums">{p.n}</b> 個 session</span>
          <span className="ssv-pt-f">走到 land <b className="tabular-nums">{p.landed}</b> · 還沒走完 <b className="tabular-nums">{p.mid}</b></span>
        </button>
      ))}
    </div>
  );
}

type SetQ = (over: Partial<Query>) => void;

function Pick({ id, label, k, q, set, items }: { id: string; label: string; k: 'p' | 'g' | 'c'; q: Query; set: SetQ; items: Item[] }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="text-xs text-muted-foreground">{label}</label>
      <span className="ssv-sel relative flex min-w-0">
        <select id={id} data-filter={k} value={q[k]} onChange={(e) => set(k === 'p' ? { p: e.target.value } : k === 'g' ? { g: e.target.value } : { c: e.target.value })}>
          {items.map((it) => <option key={it.v} value={it.v}>{`${it.label}（${it.n}）`}</option>)}
        </select>
        <ChevronDown className="ssv-sel-ic" aria-hidden="true" />
      </span>
    </div>
  );
}

function Th({ k, label, q, onSort, cls }: { k: SortKey; label: string; q: Query; onSort(k: SortKey): void; cls: string }) {
  const on = q.sort === k, Icon = on && q.dir > 0 ? ChevronUp : ChevronDown;
  return (
    <th scope="col" className={cls} aria-sort={on ? (q.dir < 0 ? 'descending' : 'ascending') : undefined}>
      <button type="button" className="ssv-sort" data-sort={k} onClick={() => onSort(k)}>
        {label}<Icon className={'size-3' + (on ? '' : ' opacity-50')} aria-hidden="true" />
      </button>
    </th>
  );
}

function Row({ s, picked, onTick, accounts }: { s: Sess; picked: string[]; onTick(id: string): void; accounts: Account[] }) {
  const on = picked.includes(s.id), full = picked.length >= 3 && !on;
  const why = !s.hasDetail ? '沒有 transcript，沒有可比的' : full ? '最多比 3 個，先取消一個' : '';
  const c = money(costOf(s)), ck = dur(s.clock ?? NaN);
  return (
    <tr data-row={s.id} className={on ? 'is-on' : undefined}>
      <td className="ssv-c-ck">
        <label className="ssv-ck" title={why || undefined}>
          <input type="checkbox" data-tick={s.id} checked={on} disabled={Boolean(why)} onChange={() => onTick(s.id)}
            aria-label={'勾選「' + (s.task || '未命名 ' + s.id.slice(0, 8)) + '」來比較' + (why ? '：' + why : '')} />
        </label>
      </td>
      <td>
        <a className={'ssv-task' + (s.task ? '' : ' ssv-un')} href={hrefOf('session', s.id)} dir="auto">{titleOf(s)}</a>
        <Sub s={s} />
        {!s.hasDetail && <span className="mt-1 block text-xs text-muted-foreground">沒有 transcript，不能比較</span>}
      </td>
      <td className="ssv-num">{c ? <span className="block font-medium tabular-nums">{c}</span> : <Missing />}<Quota s={s} accounts={accounts} /></td>
      <td className="ssv-c-at tabular-nums">{when(lastOf(s)) ?? <Missing />}</td>
      <td className="ssv-num tabular-nums">{ck ?? <Missing />}</td>
    </tr>
  );
}

function Pager({ total, pg, pages, from, to, onPage }: { total: number; pg: number; pages: number; from: number; to: number; onPage(pg: number): void }) {
  if (!total) return null;
  return (
    <nav className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2" aria-label="清單的分頁">
      <span className="text-sm text-muted-foreground">第 <span className="tabular-nums">{from}–{to}</span> 筆，共 <span className="tabular-nums">{total.toLocaleString('en-US')}</span> 筆</span>
      <div className="flex flex-wrap items-center gap-1">
        <Button variant="outline" size="sm" disabled={pg === 0} onClick={() => onPage(pg - 1)}>上一頁</Button>
        {pagesShown(pages, pg).map((i, j) => (i === 'gap' ? <span key={'g' + j} className="px-1 text-muted-foreground" aria-hidden="true">…</span> : (
          <Button key={i} variant="outline" size="sm" className="ssv-page min-w-8" aria-current={i === pg ? 'page' : undefined} aria-label={'第 ' + (i + 1) + ' 頁'} onClick={() => onPage(i)}>{i + 1}</Button>
        )))}
        <Button variant="outline" size="sm" disabled={pg >= pages - 1} onClick={() => onPage(pg + 1)}>下一頁</Button>
      </div>
    </nav>
  );
}

type ListProps = { all: Sess[]; list: Sess[]; q: Query; set: SetQ; picked: string[]; onTick(id: string): void; accounts: Account[]; load: PageProps['load']; now: number };

function SessionList({ all, list, q, set, picked, onTick, accounts, load, now }: ListProps) {
  const page = pageOf(list, q.pg);
  const [how, hi, lo] = SORTS[q.sort];
  const onSort = (k: SortKey) => set(k === q.sort ? { dir: q.dir < 0 ? 1 : -1 } : { sort: k, dir: -1 });
  return (
    <section data-block="sessions-list" className="flex min-w-0 flex-col gap-2" aria-labelledby="ss-cap">
      <header className="flex flex-col gap-4">
        <h2 id="ss-cap" className="text-base font-semibold">{how} <span className="ms-2 text-xs font-normal text-muted-foreground">{q.dir < 0 ? hi : lo}，一頁 {PER} 筆，{PLABEL[q.d]}</span></h2>
        <div className="ssv-filters" role="group" aria-label="篩選 session">
          <Pick id="f-proj" label="專案" k="p" q={q} set={set} items={itemsOf('p', all, q, now)} />
          <Pick id="f-stage" label="停在哪一站" k="g" q={q} set={set} items={itemsOf('g', all, q, now)} />
          <Pick id="f-cost" label="花費" k="c" q={q} set={set} items={itemsOf('c', all, q, now)} />
          {(q.p || q.g || q.c) && <Button variant="outline" size="sm" data-reset onClick={() => set({ p: '', g: '', c: '' })}><RotateCcw aria-hidden="true" />重設篩選</Button>}
        </div>
      </header>
      <BlockState load={load} empty={list.length === 0} emptyText="沒有符合這些篩選的 session。換一個期間，或按「重設篩選」。">
        <div className="sd-scroll">
          <table className="ssv-list">
            <caption className="sr-only">最近的 session，勾兩到三個來比較</caption>
            <colgroup><col className="ssv-col-ck" /><col /><col className="ssv-col-usd" /><col className="ssv-col-at" /><col className="ssv-col-at" /></colgroup>
            <thead>
              <tr>
                <th scope="col" className="ssv-c-ck"><span className="sr-only">勾選來比較</span></th>
                <th scope="col">任務 · 專案 · 停在哪</th>
                <Th k="usd" label="花費" q={q} onSort={onSort} cls="ssv-num" />
                <Th k="last" label="最後動靜" q={q} onSort={onSort} cls="ssv-c-at" />
                <Th k="ck" label="用時" q={q} onSort={onSort} cls="ssv-num" />
              </tr>
            </thead>
            <tbody>{page.rows.map((s) => <Row key={s.id} s={s} picked={picked} onTick={onTick} accounts={accounts} />)}</tbody>
          </table>
        </div>
        <Pager total={list.length} pg={page.pg} pages={page.pages} from={page.from} to={page.to} onPage={(pg) => set({ pg })} />
      </BlockState>
    </section>
  );
}

export function Sessions({ data, load, now }: PageProps) {
  const all = useMemo(() => (data?.sessions ?? []) as unknown as Sess[], [data]);
  const accounts = (data?.quota as { accounts?: Account[] } | undefined)?.accounts ?? [];
  const [q, setQ] = useState<Query>(FRESH);
  const [ticked, setTicked] = useState<string[]>([]);
  const byId = useMemo(() => new Map(all.map((s) => [s.id, s])), [all]);
  const picked = ticked.filter((id) => byId.has(id));
  const v = useMemo(() => view(all, q, now), [all, q, now]);
  const set: SetQ = (over) => setQ((p) => ({ ...p, pg: 0, ...over }));
  const onTick = (id: string) => setTicked(picked.includes(id) ? picked.filter((x) => x !== id) : picked.length < 3 ? [...picked, id] : picked);
  return (
    <div data-block="sessions-page" className="flex max-w-[100rem] flex-col gap-6">
      <section data-block="sessions-head" className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4" aria-labelledby="ss-title">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 id="ss-title" className="text-xl font-semibold">最近</h1>
          <p className="m-0 max-w-[65ch] text-[13px] leading-[1.7] text-muted-foreground">依最後動靜排。勾兩到三個 session，右邊並排比較花費、用時與卡在哪一站。</p>
        </div>
        <NowStrip all={all} hasData={load.hasData} />
      </section>
      <BlockState load={load} empty={false} emptyText="" rows={1}>
        <Periods periods={v.periods} cur={q.d} onPick={(d) => set({ d })} />
      </BlockState>
      <div data-block="sessions-work" className="ssv-work">
        <SessionList all={all} list={v.list} q={q} set={set} picked={picked} onTick={onTick} accounts={accounts} load={load} now={now} />
      </div>
    </div>
  );
}
```

5. 在 `station-ui/src/components/Sessions.css` 寫（清單這半；托盤的樣式由 Task 3 接在後面）：

```css
/* station-ui/src/components/Sessions.css — F3 裡 Tailwind 寫不短的 .ssv-*（mockup-F3.html）；顏色只用 index.css 的 token，間距 4/8/16/24/32。 */
:is(.ssv-now, .ssv-pt, .ssv-sel select, .ssv-task, .ssv-sort):focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
.ssv-now { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 4px 16px; min-block-size: 32px; padding-inline: 16px 8px; border: 1px solid var(--border); border-radius: 6px; font-size: 13px; color: var(--muted-foreground); transition: background-color 150ms ease-out; }
.ssv-now:hover, .ssv-now:active { background: var(--muted); color: var(--sd-muted-ink); }
.ssv-now-i, .ssv-now-go { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
.ssv-now b, .ssv-now-go, .ssv-pt-f b { color: var(--foreground); font-weight: 600; }
.ssv-pts { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
.ssv-pt { position: relative; overflow: hidden; display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "l u" "n n" "f f"; align-items: baseline; gap: 4px 8px; min-inline-size: 0; padding: 8px 16px; border: 0; border-radius: 6px; background: color-mix(in oklch, var(--muted) 55%, transparent); color: var(--muted-foreground); font-size: 12px; line-height: 1.5; text-align: start; cursor: pointer; transition: background-color 150ms ease-out; }
.ssv-pt:hover, .ssv-pt:active, .ssv-pt[aria-pressed="true"] { background: var(--muted); color: var(--sd-muted-ink); }
.ssv-pt[aria-pressed="true"]::after { content: ""; position: absolute; inset-inline: 0; inset-block-end: 0; block-size: 2px; background: var(--foreground); }
.ssv-pt-l { grid-area: l; font-size: 13px; font-weight: 500; color: var(--foreground); }
.ssv-pt[aria-pressed="true"] .ssv-pt-l { font-weight: 600; }
.ssv-pt-usd { grid-area: u; white-space: nowrap; }
.ssv-pt-n { grid-area: n; display: flex; align-items: baseline; gap: 4px; white-space: nowrap; }
.ssv-pt-n b { font-size: 20px; font-weight: 600; line-height: 1.3; color: var(--foreground); }
.ssv-pt-f { grid-area: f; }
.ssv-work { display: grid; grid-template-columns: minmax(0, 1fr) minmax(36rem, 1.2fr); gap: 32px; align-items: start; }
.ssv-filters { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)) auto; align-items: end; gap: 8px; }
.ssv-sel select { appearance: none; block-size: 32px; inline-size: 100%; min-inline-size: 0; padding-inline: 8px 32px; border: 1px solid var(--border); border-radius: 6px; background: var(--background); color: var(--foreground); font-size: 13px; text-overflow: ellipsis; cursor: pointer; transition: background-color 150ms ease-out; }
.ssv-sel select:hover { background: var(--muted); }
.ssv-sel-ic { position: absolute; inset-inline-end: 8px; inset-block-start: 8px; inline-size: 16px; block-size: 16px; pointer-events: none; color: var(--muted-foreground); }
.ssv-list { inline-size: 100%; border-collapse: collapse; table-layout: fixed; font-size: 13px; line-height: 1.5; }
.ssv-list th, .ssv-list td { padding: 8px; border-block-end: 1px solid var(--border); text-align: start; vertical-align: top; }
.ssv-list thead th { font-size: 12px; font-weight: 400; color: var(--muted-foreground); }
.ssv-list .ssv-num { text-align: end; }
.ssv-col-ck { inline-size: 48px; }
.ssv-col-usd { inline-size: 120px; }
.ssv-col-at { inline-size: 96px; }
.ssv-list .ssv-c-ck { padding-inline: 4px; }
.ssv-ck { display: inline-flex; align-items: center; justify-content: center; inline-size: 32px; block-size: 32px; margin-block: -4px; border-radius: 6px; cursor: pointer; transition: background-color 150ms ease-out; }
.ssv-ck:hover { background: var(--muted); }
.ssv-ck:has(input:focus-visible) { outline: 2px solid var(--ring); }
.ssv-ck:has(input:disabled) { cursor: not-allowed; background: transparent; }
.ssv-ck input { inline-size: 16px; block-size: 16px; margin: 0; accent-color: var(--primary); cursor: inherit; outline: 0; }
.ssv-ck input:disabled { opacity: 0.5; }
.ssv-list tr.is-on td { background: color-mix(in oklch, var(--muted) 70%, transparent); }
.ssv-list tr.is-on :is(.ssv-sub, .ssv-c-at, .ssv-q, .ssv-tag) { color: var(--sd-muted-ink); }
.ssv-task { display: block; min-block-size: 24px; padding-block: 2px; color: var(--foreground); font-weight: 500; overflow-wrap: anywhere; text-underline-offset: 4px; }
.ssv-task:hover { text-decoration: underline; }
.ssv-un { color: var(--muted-foreground); font-weight: 400; }
.ssv-sub { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; margin-block-start: 4px; min-inline-size: 0; font-size: 12px; color: var(--muted-foreground); }
.ssv-mid { display: inline-flex; min-inline-size: 0; max-inline-size: 12rem; white-space: nowrap; }
.ssv-tag { display: inline-flex; align-items: center; gap: 4px; padding-inline: 4px; border-radius: 4px; box-shadow: inset 0 0 0 1px var(--border); font-size: 12px; line-height: 20px; white-space: nowrap; }
.ssv-tag-run { color: var(--sd-ok); box-shadow: inset 0 0 0 1px currentColor; }
.ssv-c-at { color: var(--muted-foreground); white-space: nowrap; }
.ssv-sort { display: inline-flex; align-items: center; gap: 4px; min-block-size: 24px; margin-inline: -4px; padding-inline: 4px; border: 0; border-radius: 4px; background: transparent; color: inherit; cursor: pointer; transition: background-color 150ms ease-out; }
.ssv-sort:hover, .ssv-sort:active { background: var(--muted); color: var(--foreground); }
th[aria-sort] .ssv-sort { color: var(--foreground); font-weight: 600; }
.ssv-page[aria-current="page"] { background: var(--foreground); color: var(--background); }
@media (max-width: 1359px) { .ssv-work { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 1099px) { .ssv-pts { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
```

6. Run it and watch it pass, then the whole station-ui suite and the type check:

```sh
cd station-ui && npx vitest run src/components/Sessions.test.tsx && npm run check && npm test
```

7. Commit: `git add station-ui/src/components/Sessions.tsx station-ui/src/components/Sessions.css station-ui/src/components/Sessions.test.tsx`，訊息 `feat(station-ui): Sessions 頁 — 期間、篩選、清單與分頁（F3）`。

## Task 3: 比較托盤 — 最多 3 個，`data-action="compare"` 並排

**Flows:** F3

**Files:**
- Modify: `station-ui/src/components/Sessions.tsx` — 加 `CompareTray`、`CmpTable`、`Cells`、`Head`、`Picks`；改 import 四行、`Sessions` 裡的勾選狀態，並把托盤放進 `sessions-work`
- Modify: `station-ui/src/components/Sessions.css` — 在檔尾接托盤與比較表的樣式
- Test: `station-ui/src/components/Sessions.test.tsx` — 在檔尾加 `describe('Sessions compare tray')`
- Read: `.fankeel/build/task-20261116T163417/scratch/f3/f3-r.js` — `F.tray`（:188）的四種狀態與文字、`F.cmpTable`（:139）、`F.heads`（:177）
- Read: `.fankeel/build/task-20261116T163417/scratch/f3/f3-client.js` — 按下比較、拿掉、取消勾選後焦點移到 `#cmp-h`（:89-113）
- Read: `.fankeel/build/task-20261116T163417/mockup-review.md` — F3 polish：拿掉改成文字加 ×、比較鈕兩種樣子（:154）
- Read: `station-ui/node_modules/lucide-react/dist/lucide-react.d.ts` — 確認 `Columns2`、`Check`、`X` 的匯出名

**Interfaces:**
- Consumes: Task 1 的 `compareOf(list: Sess[]): { lines: Line[]; stages: StageRow[] }`、`startOf(s: Sess): number`、型別 `Line`（`station-ui/src/lib/sessions.ts`）；Task 2 同檔的 `Result`、`Sub`、`Quota`、`titleOf`、`SessionList`、`SetQ`
- Produces: 仍是 `export function Sessions(props: PageProps): JSX.Element`；托盤 `section[data-block="sessions-compare"]` 裡有 `button[data-action="compare"]`，按下後 `table.ssv-cmp` 的 `thead th[scope="col"]` 數等於勾選數

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. 先 `cd station-ui && npm ci`（若 node_modules 還沒裝），在 `station-ui/node_modules/lucide-react/dist/lucide-react.d.ts` 確認 `Columns2` 存在（Risks 第三條）。

2. Write the failing test. 在 `station-ui/src/components/Sessions.test.tsx` 檔尾加：

```tsx
describe('Sessions compare tray', () => {
  const tick = (c: HTMLElement, i: number) => fireEvent.click(c.querySelector(`[data-tick="sess000${i}-x"]`)!);
  const cmp = (c: HTMLElement) => c.querySelector('[data-block="sessions-compare"] [data-action="compare"]') as HTMLButtonElement;
  it('two ticks enable compare; pressing it lays the two side by side and the button says so', () => {
    const tokens = { input: 1000, output: 500, cacheRead: 1500000 };
    const { container } = draw([mk(0, { days: [{ day: '2026-11-17', usd: 1, tokens }] }), mk(1), mk(2)]);
    expect(cmp(container).disabled).toBe(true);
    tick(container, 0);
    tick(container, 1);
    expect(cmp(container).disabled).toBe(false);
    expect(cmp(container).textContent).toBe('比較 2 個 session');
    fireEvent.click(cmp(container));
    const table = container.querySelector('[data-block="sessions-compare"] table')!;
    expect(table.querySelectorAll('thead th[scope="col"]')).toHaveLength(2);
    expect(cmp(container).textContent).toBe('已並排這 2 個');
    expect(cmp(container).disabled).toBe(true);
    const row = (label: string) => [...table.querySelectorAll('tbody tr')].find((r) => r.querySelector('th')?.textContent === label)!;
    expect(row('花費').querySelector('.ssv-top')?.textContent).toContain('多 $1.00');
    expect(row('token').textContent).toContain('1.5M');
    expect(document.activeElement?.id).toBe('cmp-h');
  });
  it('a third tick after comparing leaves the old table marked stale; 拿掉 down to one closes it', () => {
    const { container } = draw([mk(0), mk(1), mk(2)]);
    tick(container, 0);
    tick(container, 1);
    fireEvent.click(cmp(container));
    tick(container, 2);
    expect(container.querySelector('.ssv-stale table')).not.toBeNull();
    expect(screen.getByRole('status').textContent).toContain('表上還是之前的 2 個');
    fireEvent.click(screen.getByRole('button', { name: '拿掉「任務 0」' }));
    expect(container.querySelector('[data-block="sessions-compare"] table')).toBeNull();
    expect(container.querySelectorAll('.ssv-pick')).toHaveLength(2);
    expect(cmp(container).disabled).toBe(false);
  });
  it('取消勾選 empties the tray and the list ticks', () => {
    const { container } = draw([mk(0), mk(1)]);
    tick(container, 0);
    tick(container, 1);
    fireEvent.click(screen.getByRole('button', { name: '取消勾選' }));
    expect(container.querySelectorAll('[data-tick]:checked')).toHaveLength(0);
    expect(container.querySelector('.ssv-tray-empty')).not.toBeNull();
  });
});
```

3. Run it and watch it fail（還沒有 `sessions-compare`）:

```sh
cd station-ui && npx vitest run src/components/Sessions.test.tsx
```

4. Write the implementation. 在 `station-ui/src/components/Sessions.tsx`，把開頭 react 與 lucide-react 的兩行 import，以及從 @/lib/sessions 來的兩行 import，換成：

```tsx
import { useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronDown, ChevronUp, Columns2, RotateCcw, X } from 'lucide-react';
import { FRESH, PER, PLABEL, QUOTA_TITLE, SORTS, compareOf, costOf, dur, itemsOf, lastOf, midSplit, money, nowCounts, pageOf, pagesShown, placeOf, quotaParts, startOf, view, when } from '@/lib/sessions';
import type { Account, Item, Line, PeriodSum, Query, Sess, SortKey } from '@/lib/sessions';
```

（`Button`、`BlockState`、`hrefOf`、`PageProps` 與 css 那幾行不動，留在原位。）

5. 同檔 `station-ui/src/components/Sessions.tsx`，在 `export function Sessions` 之前加托盤的元件：

```tsx
function Cells({ l, list, accounts }: { l: Line; list: Sess[]; accounts: Account[] }) {
  if (l.kind === 'none') return <td colSpan={list.length}><Missing /></td>;
  if (l.kind === 'same') return <td colSpan={list.length}><span className="ssv-v tabular-nums">{l.text ?? <Missing />}</span><span className="ssv-eq">{l.n} 個一樣</span></td>;
  return (
    <>
      {l.cells.map((c, i) => (
        <td key={list[i].id} className={c.top ? 'ssv-top' : undefined}>
          <span className="ssv-v tabular-nums">{c.text ?? <Missing />}</span>
          {c.more && <span className="block text-xs text-[var(--sd-muted-ink)]">{c.more}</span>}
          {l.key && <Quota s={list[i]} accounts={accounts} />}
        </td>
      ))}
    </>
  );
}

function Head({ s, onUntick }: { s: Sess; onUntick(id: string): void }) {
  return (
    <div className="ssv-cmp-h flex items-start gap-2">
      <a className="ssv-task" href={hrefOf('session', s.id)} dir="auto">{titleOf(s)}</a>
      <Button variant="outline" size="sm" className="-my-1" aria-label={'拿掉「' + titleOf(s) + '」'} onClick={() => onUntick(s.id)}><X aria-hidden="true" />拿掉</Button>
    </div>
  );
}

function CmpTable({ list, accounts, onUntick }: { list: Sess[]; accounts: Account[]; onUntick(id: string): void }) {
  const { lines, stages } = compareOf(list);
  const n = list.length;
  return (
    <>
      <div className="sd-scroll">
        <table className="ssv-cmp" data-n={n}>
          <caption className="sr-only">並排比較 {n} 個 session，每一列較大的值標「多」</caption>
          <colgroup><col className="ssv-cmp-kcol" />{list.map((s) => <col key={s.id} />)}</colgroup>
          <thead>
            <tr><td />{list.map((s) => <th key={s.id} scope="col"><Head s={s} onUntick={onUntick} /><Sub s={s} place={false} /></th>)}</tr>
          </thead>
          <tbody>
            <tr><th scope="row">停在</th>{list.map((s) => <td key={s.id}><Result s={s} /></td>)}</tr>
            {lines.map((l) => <tr key={l.label} className={l.key ? 'ssv-key' : undefined}><th scope="row">{l.label}</th><Cells l={l} list={list} accounts={accounts} /></tr>)}
            <tr><th scope="row">開始</th>{list.map((s) => <td key={s.id}><span className="ssv-v tabular-nums">{when(startOf(s)) ?? <Missing />}</span></td>)}</tr>
          </tbody>
          {stages.length > 0 && (
            <tbody>
              <tr><th scope="colgroup" colSpan={n + 1} className="ssv-sec">各站花費</th></tr>
              {stages.map((r) => (
                <tr key={r.stage}>
                  <th scope="row">{r.stage}</th>
                  {r.cells.map((c, i) => (
                    <td key={list[i].id} className={c?.top ? 'ssv-top' : undefined}>
                      {c ? <span className="flex min-w-0 items-center gap-2"><span className="ssv-bar" aria-hidden="true"><i style={{ inlineSize: c.pct + '%' }} /></span><span className="ssv-v ssv-bar-v tabular-nums">{c.usd}</span></span> : <Missing />}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          )}
        </table>
      </div>
      <p className="mt-4 mb-0 max-w-[65ch] text-xs leading-[1.7] text-muted-foreground">token 含快取讀寫。花費下的「≈ 週、5H」是估算：API 價格 ÷ 這個帳號每 1% 額度的美元；沒有帳號紀錄的 session 不算。</p>
    </>
  );
}

function Picks({ list, onUntick }: { list: Sess[]; onUntick(id: string): void }) {
  return (
    <div className="ssv-picks" data-n={Math.max(2, list.length)}>
      {list.map((s) => (
        <div key={s.id} className="ssv-pick">
          <Head s={s} onUntick={onUntick} />
          <Sub s={s} place={false} />
          <span className="ssv-pick-fig"><span className="tabular-nums">{money(costOf(s)) ?? <Missing />}</span><Result s={s} /></span>
        </div>
      ))}
      {list.length === 1 && <div className="ssv-pick ssv-pick-slot"><span className="font-medium">再勾一個</span><span className="text-muted-foreground">在左邊清單勾第二個 session，這一欄就會放它。</span></div>}
    </div>
  );
}

type TrayProps = { picked: Sess[]; compared: Sess[] | null; accounts: Account[]; onCompare(): void; onUntick(id: string): void; onClear(): void };

// 比較過的永遠是勾選的子集（拿掉時兩邊一起拿），所以有表時勾選至少 2 個：同一組是「已並排」，不同是舊表加虛線。
function CompareTray({ picked, compared, accounts, onCompare, onUntick, onClear }: TrayProps) {
  const head = useRef<HTMLHeadingElement>(null);
  const then = (f: () => void) => { f(); head.current?.focus(); };
  const n = picked.length;
  const cur = compared !== null && compared.length === n && compared.every((s, i) => s.id === picked[i].id);
  const sub = compared ? (cur ? '表上就是勾選的這 ' + n + ' 個。每一列較大的值標「多」，點標題開那個 session。'
    : '勾選改了：表上還是之前的 ' + compared.length + ' 個，按「比較 ' + n + ' 個 session」換成新的。')
    : !n ? '勾兩到三列來比較，翻頁也記得。' : n < 2 ? '已勾 ' + n + ' 個，再勾一個才能比較。' : '已勾 ' + n + ' 個，按「比較 ' + n + ' 個 session」並排。';
  const untick = (id: string) => then(() => onUntick(id));
  return (
    <section data-block="sessions-compare" className="ssv-tray" aria-labelledby="cmp-h">
      <header className="ssv-tray-head">
        <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-1">
          <h2 id="cmp-h" ref={head} tabIndex={-1} className="text-base font-semibold">比較</h2>
          <p id="cmp-why" className="m-0 max-w-[60ch] text-[13px] leading-[1.7] text-muted-foreground" role="status">{sub}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {cur ? (
            <Button variant="outline" className="ssv-cmp-done" data-action="compare" disabled aria-describedby="cmp-why"><Check aria-hidden="true" />已並排這 {n} 個</Button>
          ) : (
            <Button data-action="compare" disabled={n < 2} aria-describedby={n < 2 ? 'cmp-why' : undefined} onClick={() => then(onCompare)}><Columns2 aria-hidden="true" />比較 {Math.max(2, n)} 個 session</Button>
          )}
          <Button variant="outline" disabled={!n} onClick={() => then(onClear)}>取消勾選</Button>
        </div>
      </header>
      <div className="min-w-0 px-6 pt-2 pb-6">
        {compared ? (
          <div className={cur ? undefined : 'ssv-stale border-t-2 border-dashed pt-2'}><CmpTable list={compared} accounts={accounts} onUntick={untick} /></div>
        ) : n ? <Picks list={picked} onUntick={untick} /> : (
          <div className="ssv-tray-empty flex flex-col items-start gap-2 py-6 text-[13px] leading-[1.7] text-muted-foreground"><Columns2 className="size-6" aria-hidden="true" /><p>還沒有勾選。在左邊清單勾兩到三個 session，這裡會把它們並排：花費、用時、派工、等你回答的時間與各站花費，較大的值標「多」。</p></div>
        )}
      </div>
    </section>
  );
}
```

6. 同檔 `station-ui/src/components/Sessions.tsx`，在 `export function Sessions` 裡，把 `const onTick = …` 那一行換成下面這段（比較過的 id 存在 `cmpIds`；拿掉時勾選與比較表兩邊一起拿，所以 `CompareTray` 註解裡的「子集」成立）：

```tsx
  const [cmpIds, setCmpIds] = useState<string[] | null>(null);
  const kept = (cmpIds || []).filter((id) => byId.has(id));
  const compared = kept.length >= 2 ? kept.map((id) => byId.get(id) as Sess) : null;
  const untick = (id: string) => {
    setTicked(picked.filter((x) => x !== id));
    setCmpIds((c) => { const left = (c || []).filter((x) => x !== id); return left.length >= 2 ? left : null; });
  };
  const onTick = (id: string) => (picked.includes(id) ? untick(id) : setTicked(picked.length < 3 ? [...picked, id] : picked));
```

7. 同檔 `station-ui/src/components/Sessions.tsx`，在 `sessions-work` 裡 `<SessionList … />` 那一行的下一行加：

```tsx
        <CompareTray picked={picked.map((id) => byId.get(id) as Sess)} compared={compared} accounts={accounts}
          onCompare={() => setCmpIds(picked)} onUntick={untick} onClear={() => { setTicked([]); setCmpIds(null); }} />
```

8. 在 `station-ui/src/components/Sessions.css` 檔尾接（托盤是整頁唯一有框的面：10px 圓角、24px 內距，所以裡面的東西是直角）：

```css
.ssv-tray { display: flex; flex-direction: column; min-inline-size: 0; border: 1px solid var(--border); border-radius: 10px; background: var(--card); color: var(--card-foreground); }
.ssv-tray-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 8px 16px; padding: 16px 24px; border-block-end: 1px solid var(--border); }
.ssv-tray h2:focus-visible { outline: 2px solid var(--ring); outline-offset: 4px; }
.ssv-cmp-done:disabled { opacity: 1; color: var(--muted-foreground); background: transparent; }
.ssv-cmp { inline-size: 100%; border-collapse: collapse; table-layout: fixed; font-size: 13px; line-height: 1.5; }
.ssv-cmp-kcol { inline-size: 7rem; }
.ssv-cmp th, .ssv-cmp td { padding: 8px; border-block-end: 1px solid var(--border); text-align: start; vertical-align: top; }
.ssv-cmp :is(td, th) + :is(td, th) { border-inline-start: 1px solid var(--border); }
.ssv-cmp thead th { padding-block: 16px 8px; font-weight: 400; }
.ssv-cmp tbody th[scope="row"] { font-size: 12px; font-weight: 400; color: var(--muted-foreground); white-space: nowrap; }
.ssv-cmp-h .ssv-task { flex: 1; min-inline-size: 0; font-size: 14px; font-weight: 600; }
.ssv-top { background: color-mix(in oklch, var(--muted) 60%, transparent); }
.ssv-top .ssv-v { color: var(--foreground); font-weight: 600; }
.ssv-top .ssv-q { color: var(--sd-muted-ink); }
.ssv-key td .ssv-v { display: block; font-size: 20px; font-weight: 600; line-height: 1.3; }
.ssv-key td .ssv-q { margin-block-start: 4px; }
.ssv-eq { margin-inline-start: 8px; padding-inline: 4px; box-shadow: inset 0 0 0 1px var(--border); font-size: 12px; color: var(--muted-foreground); }
.ssv-cmp .ssv-sec { padding-block: 24px 8px; font-size: 13px; font-weight: 600; color: var(--foreground); }
.ssv-bar { flex: 1 1 auto; min-inline-size: 24px; block-size: 8px; background: var(--muted); }
.ssv-bar i { display: block; block-size: 100%; background: color-mix(in oklch, var(--foreground) 55%, transparent); }
.ssv-bar-v { flex-shrink: 0; min-inline-size: 5em; text-align: end; }
.ssv-picks { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; padding-block: 16px; }
.ssv-picks[data-n="3"] { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.ssv-pick { display: flex; flex-direction: column; gap: 4px; min-inline-size: 0; padding: 16px; background: var(--muted); }
.ssv-pick :is(.ssv-sub, .ssv-tag) { color: var(--sd-muted-ink); }
.ssv-pick-fig { display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px; margin-block-start: 8px; font-size: 16px; font-weight: 600; }
.ssv-pick-fig .ssv-res { font-size: 12px; font-weight: 400; }
.ssv-pick-slot { justify-content: center; background: transparent; box-shadow: inset 0 0 0 1px var(--border); font-size: 13px; line-height: 1.7; }
.ssv-tray :is(.ssv-tag, .ssv-eq) { border-radius: 0; }
```

9. Run it and watch it pass, then the whole station-ui suite and the type check:

```sh
cd station-ui && npx vitest run src/components/Sessions.test.tsx && npm run check && npm test
```

10. Commit: `git add station-ui/src/components/Sessions.tsx station-ui/src/components/Sessions.css station-ui/src/components/Sessions.test.tsx`，訊息 `feat(station-ui): Sessions 比較托盤 — 最多 3 個並排（F3）`。

## Coverage

| promise | task |
|---|---|
| F3 guest 比較兩個 session，3 步，nav → sessions，sessions + 比較托盤 (new)，最大區塊比較表 | Task 2（清單、勾選）、Task 3（托盤、比較表） |
| F3 done when：托盤並排兩欄，`data-action="compare"` | Task 3（測試斷言 `thead th[scope="col"]` 為 2、按鈕變「已並排這 2 個」） |
| proves it done：每頁 vitest 斷言 flow 表的 `data-action`（…compare…）存在且按下後狀態變成 done when 那一格 | Task 3 |
| Files 表：`station-ui/src/components/<Page>.tsx` ×11 裡的 Sessions，照 mockup 新寫一頁，各帶 vitest | Task 2、Task 3；其餘 10 頁是別組 |
| mockups.md F3：比較從彈出視窗改成右側托盤（最多 3） | Task 2（第 4 個勾選被拒）、Task 3 |
| mockups.md F3：比較表多 4 列（用時、等你回答、退回上一站、派出 agent 分開） | Task 1（`compareOf`）、Task 3 |
| mockups.md F3：舊頁 `tokensOf` 把物件當數字加，token 一直顯示「—」 | Task 1（`tokensOf` 測試）、Task 3（畫面上 token 列顯示 1.5M） |
| mockups.md F3：期間花費是抄舊頁的，沒自己重算 | Task 1（照搬 `spendIn`，見 Risks） |
| mockup-review.md 共通：sr-only 放在沒有 position 的捲動框會把頁面撐寬 | Task 2、Task 3（兩張表都包在 A 的 `.sd-scroll`） |
| mockup-review.md F3：ssv-task 至少 24px 高；拿掉改成文字加 ×；比較鈕勾選不同時實心「比較 N 個 session」、相同時外框「已並排這 N 個」 | Task 2（`.ssv-task`）、Task 3 |
| mockup-review.md universal 8：F3「拿掉」圖示只有圖示 | Task 3（文字「拿掉」，aria-label 帶標題） |
| design 的其他 Flows（F1、F2、F4–F12）與 Files 表其他列 | 別組（index 的 groups 表） |
