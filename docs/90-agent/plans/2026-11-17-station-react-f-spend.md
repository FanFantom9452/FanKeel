---
status: design-intent
last_verified: 2026-11-17
---

# Station React — F spend Implementation Plan

**Goal:** 把舊的花費頁（`assets/station/days-page.js` 與 `spend-*.js`、`quota-share.js`）照 `mockup-F5.html` 重寫成 React 的 `Spend` 頁，KPI、圖例、數字表與下方三張表的合計是同一個數。
**Architecture:** `station-ui/src/lib/spend.ts` 是純函式：把 `STATION.sessions[].days`、`.spans` 攤成一份 facts，區間、分段、KPI、成分、最貴的、agent 類型與額度摘要全從這一份算，所以合計天生一致。`Spend.tsx` 只畫：頭（區間、帳號）、KPI、30 天堆疊圖（SVG，方向鍵逐日）、圖例（帳號可改名，寫機器 profile 的 `station.accounts`）、數字表，再加錢花在哪四區。舊頁 7d／5h 額度分頁改成摘要，連到 `#/spend/quota7`、`#/spend/quota5h`（mockups.md 記下的偏離）。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2（`tsc --noEmit`）、vitest 5.1.0 + jsdom 31.0.0 + @testing-library/react 16.3.3、tailwindcss 4.3.5、lucide-react 1.72.0、shadcn `Button`（`station-ui/src/components/ui/button.tsx`，size `sm` 是 `h-8 px-2 pointer-coarse:h-11`）。
**Spec:** [2026-11-17-station-react-design.md](2026-11-17-station-react-design.md)
**Planned at:** e9a7cd3e7

## Global Constraints

- 依賴版本照 `station-ui/package.json` 原樣（`react` 19.3.1、`typescript` 7.0.2、`vitest` 5.1.0、`lucide-react` 1.72.0、`@testing-library/react` 16.3.3）；不加任何依賴——CONTRIBUTING.md「Maintenance — nothing is added that has to be kept working afterward: no new dependency」。圖用手寫 SVG，不引圖表庫。
- `station-ui/tsconfig.json`：`strict: true`、`allowJs: true`、`checkJs: false`、`paths: { "@/*": ["./src/*"] }`；`npm run check` 是 `tsc --noEmit`，`npm test` 是 `vitest run`，這組做完兩個都要在 `station-ui/` 綠。
- vitest 設定在 `station-ui/vite.config.ts`：`environment: 'jsdom'`、`setupFiles: ['./src/vitest-setup.ts']`、`include: ['src/**/*.test.tsx']`（見 Risks 第一條）；`vitest-setup.ts` 已補 `ResizeObserver`、`scrollIntoView`。
- 每個 task 只跑自己的測試：`cd station-ui && npx vitest run <file>`；整套由 parent 跑。
- 只改這組 owns 的五個檔：`station-ui/src/components/Spend.tsx`、`Spend.test.tsx`、`Spend.css`、`station-ui/src/lib/spend.ts`、`spend.test.ts`。`route.ts`、`fetch.ts`、`index.css`、`BlockState.tsx`、`model.js` 都是 Read；舊頁 `assets/station/*`、`lib/*.js`、`scripts/station.js` 只讀來對照（index 共用介面「舊頁原始碼」列）。
- 不重建 `assets/station-v2/`（只有 W 組重建）；不改 `App.tsx`（W 組把 `Spend` 接上 `#/spend`）。
- 頁面樣式放 `Spend.css`，由 `Spend.tsx` `import`，不改 `index.css`（index 共用介面 `index.css` 列）；捲動框用 A 的 `.sd-scroll`，色用 A 定義的 `--sd-ok`、`--sd-muted-ink`。
- 介面文字寫繁體中文，照 mockup-F5 的字；使用者的文字（帳號名、task、類型）加 `dir="auto"`；只用邏輯屬性（`inset-inline-start`、`margin-inline-start`、`text-align: start`）。
- 色板是 mockup-F5 的 dataviz 六色 `--sp-1`…`--sp-6`，`--sp-0` 灰色給「其他」「未知帳號」「沒有分成分」；漲是紅色（`--destructive`）「多花」加上升圖示，跌是綠色（`--sd-ok`）「少花」加下降圖示，沒變是灰色「一樣」（mockup-review.md 處置 F5）。
- 金額 `$1,234.56`（en-US、兩位小數，負數 `−$`）；拆成幾份的金額用 `cents()` 讓各份加起來等於四捨五入後的合計（mockup 的 `cents`）。
- 缺值畫 `Missing`（`station-ui/src/components/BlockState.tsx:8`），不寫 0；資料區塊包在 `BlockState`，載入、錯誤、有舊資料又讀不到三種狀態照它。
- 升版、TODO 關閉在 land 做，不在這組；commit 只帶這組的檔。

## Risks

- `station-ui/vite.config.ts:66` 的 `include` 只收 `src/**/*.test.tsx`，`spend.test.ts` 不會被 `vitest run` 收進來，而 `vite.config.ts` 不在任何一組的 owns（A 組 plan 的 Risks 第一條也遇到同一件）— Task 1 — 第一步先跑 `npx vitest run src/lib/spend.test.ts`；印出 `No test files found` 時停下回報，要 index 把 include 改成 `['src/**/*.test.{ts,tsx}']`，不要把測試改名成 `.tsx`。
- `route.ts`、`fetch.ts` 是 A 組的產出；A 沒落地時 import 會失敗 — Task 1、Task 2 — 先確認兩個檔存在且匯出 index 共用介面寫的 `StationData`、`PageProps`、`hrefOf`、`getJson`、`postForm`；不在就停下回報，不自己寫替代品。
- `StationData` 只把 `sessions` 與 `nonce` 定了型別，`quota`、`profiles`、`prices`、`pricesVerified` 是 `unknown` — Task 1、Task 3 — 在 `spend.ts` 裡以本檔的 `QAcc`、`DayRow`、`Sess` 型別 `as` 轉，形狀照 `lib/station.js:1189,1236-1248`、`lib/quota.js:272`、`lib/detail.js:666-687,718-741`。
- 沒有 detail 的 session，`days` 是 `keptDays`（`lib/station.js:988-995`）：`cost` 與 `tokens` 是 null、只有 `usd` — Task 1 — 這種列的錢記成「沒有分成分」，依成分分段時自成一段，成分表多一列，所以合計仍一致；`spend.test.ts` 有一條專測它。
- `getJson` 的實作（A 組）可能讀 `r.text()` 再 `JSON.parse`，也可能讀 `r.json()` — Task 2 — 測試的 fetch mock 兩個都給；`postForm` 的 body 是 `URLSearchParams`，測試用 `new URLSearchParams(String(init.body))` 讀回。
- 7d／5h 的逐步額度圖這組不畫（mockups.md：「舊 7d/5h 額度分頁改成摘要連到 #/spend/quota7、quota5h（那兩張圖沒畫）」）— Task 3 — 兩個路由仍畫 `Spend`，額度區塊帶 `data-focus` 並捲到眼前，上面一行說逐步圖沒有搬到新版；這是功能少了一塊，回報裡寫明，由 parent 決定要不要另開 TODO。
- 最貴 task 的連結是 #/list?task=<名>；E 組的 `List` 不一定讀 `task` 這個 query — Task 3 — 連結照 mockup 寫，`List` 不讀時只是打開全清單，不算這組的錯。
- 圖的 SVG 用固定 `viewBox` 960×296，寬度跟著容器縮放，不量 `clientWidth`（jsdom 量不到）— Task 2 — 窄螢幕字會一起縮；320px 下是否可讀要等 W 重建後在瀏覽器看，這組的測試看不到。
- lucide-react 的 `TrendingUp`、`TrendingDown`、`Pencil`、`Ban`、`TriangleAlert` 寫 plan 時沒能在 `node_modules` 核對（這個 checkout 沒裝）— Task 2、Task 3 — `npm run check` 會抓到名字錯；錯了就換成同一套的現名。
- 為了壓在 `LINE_CAP` 800 行內，fence 裡的程式寫得比較密（一行多個宣告）— 全部 task — 照抄即可；實作者可以拆行，但不改名字與行為。

## Task 1: spend.ts — 一份 facts 算出每個數

**Files:**
- Modify: `station-ui/src/lib/spend.ts` — 新檔：facts、區間、分段堆疊、KPI、成分、類型、最貴的、帳號名、額度摘要、格式化
- Read: `station-ui/src/lib/model.js` — `dayOf(ms)`（`:127`）
- Read: `station-ui/src/lib/route.ts` — `StationData` 型別（A 組）
- Read: `lib/detail.js` — `daysOf`（`:666-687`）與 `spansOf`（`:718-741`）的列形狀
- Read: `lib/station.js` — `serialize` 給 `days`、`spans`、`account`、`quota`、`prices`（`:1150-1250`）與 `keptDays`（`:988-995`）
- Read: `lib/quota.js` — `quotaOf` 每個帳號的 `key, wd, hm, uuids, windows, forecast`（`:265-276`）
- Read: `assets/station/days-page.js` — 帳號名的讀寫（`:231-273`、`:709-740`）
- Read: `.fankeel/build/task-20261116T163417/scratch/f5-lib.js` — mockup 的同一套算法
- Test: `station-ui/src/lib/spend.test.ts`

**Flows:** none

**Interfaces:**
- Consumes: `dayOf(ms: number): string`（`station-ui/src/lib/model.js:127`）；`StationData`（`station-ui/src/lib/route.ts`，A 組）
- Produces: 型別 `Kind`、`Five`、`Fact`、`Span`、`RangeKind = 'week' | 'lastweek' | '30' | 'custom'`、`Range = { kind; days: string[]; prev: string[] }`、`Metric = 'usd' | 'tok' | 'time'`、`Dim = 'acc' | 'model' | 'who' | 'kind' | 'stage' | 'type'`、`Series = { key; name; slot }`、`Bar = { day; parts: Record<string, number>; total }`、`Stacks = { dim; series; bars; sums; total }`、`View = { days; acc; metric; dim }`、`Account = { key; name; fallback; reset; uuids; unknown }`、`Kpi`、`QuotaRow`、`Top`；常數 `KINDS`、`KIND_LABEL`、`UNKNOWN = 'unknown'`、`OTHER = 'other'`、`UNSPLIT = 'unsplit'`、`TIME_DIMS`；函式 `usd(x): string`、`tokShort(x): string`、`pct(x): string`、`val(m: Metric, x): string`、`dayAt(day: string, k: number): string`、`weekday(day): string`、`when(ms): string`、`rangeOf(kind: RangeKind, now: number, from?: string, to?: string): Range`、`parseNames(value: unknown): Record<string, string>`、`namesOf(data): Record<string, string>`、`namesValue(names, keys: string[], raw: string): string`、`accountsOf(data, names?): Account[]`、`factsOf(data): { facts: Fact[]; spans: Span[] }`、`pick(rows, days, acc)`、`total(facts): number`、`seriesOf(facts, spans, metric, dim, accounts): Series[]`、`stacksOf(v: View, facts, spans, accounts): Stacks`、`cents(parts: number[], total: number, into?: number): number[]`、`kpiOf(facts, r: Range, acc: string): Kpi`、`kindsOf(rows)`、`typesOf(rows)`、`topOf(rows, by: 'task' | 'session'): Top[]`、`opusRate(prices: unknown): Five | null`、`quotaRows(data, accounts): QuotaRow[]`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. 先確認 vitest 收得到 `.ts` 測試：

```
cd station-ui && npx vitest run src/lib/spend.test.ts
```

   印出 `No test files found` 就停下回報（Risks 第一條）。

2. Write the failing test. In `station-ui/src/lib/spend.test.ts`, write:

```ts
// station-ui/src/lib/spend.test.ts — 花費頁的純函式：區間、facts、每一種分段都加回同一個合計。
import { describe, expect, it } from 'vitest';
import { accountsOf, cents, factsOf, kpiOf, namesValue, parseNames, pick, quotaRows, rangeOf, seriesOf, stacksOf, total } from './spend';
import type { StationData } from './route';

const NOW = new Date(2026, 10, 17, 9).getTime();
const five = (cr: number, out: number) => ({ cacheRead: cr, cacheWrite1h: 0, cacheWrite5m: 0, output: out, input: 0 });
const row = (day: string, who: string, cost: ReturnType<typeof five> | null) =>
  ({ day, stage: 'build', model: 'claude-opus-5-5', who, type: who === 'main' ? null : 'planner', tokens: cost ? five(1e6, 1e4) : null, cost, usd: cost ? null : 0.4 });
const DATA = {
  sessions: [
    { id: 'a', task: '甲', project: 'p', account: '4 12:00', days: [row('2026-11-17', 'main', five(1.25, 2.5)), row('2026-11-16', 'agent', five(0.5, 0.75)), row('2026-09-01', 'main', five(3, 0))],
      spans: [{ day: '2026-11-17', stage: 'build', who: 'main', ms: 72e5 }] },
    { id: 'b', task: null, project: 'q', account: null, days: [row('2026-11-15', 'main', null), row('2026-10-01', 'main', five(10, 0))] },
  ],
  quota: { accounts: [{ key: '4 12:00', wd: 4, hm: '12:00', uuids: ['1e4feb89ffff'], forecast: { pct: 100, resets: NOW + 864e5, out: null }, windows: [{ end: NOW - 36e5 }], pp7: 12 },
    { key: '5 03:00', wd: 5, hm: '03:00', forecast: null }] },
  profiles: { machine: { values: { 'station.accounts': '4 12:00=實驗室' } } },
} as unknown as StationData;
const { facts, spans } = factsOf(DATA);
const R30 = rangeOf('30', NOW);

describe('spend', () => {
  it('rangeOf: 本週 and its prev, a backwards 自訂 is 近 30 天, a forward one its own days', () => {
    const w = rangeOf('week', NOW);
    expect([w.days[0], w.days[6], w.prev[0], w.prev[6]]).toEqual(['2026-11-11', '2026-11-17', '2026-11-04', '2026-11-10']);
    expect([rangeOf('custom', NOW, '2026-11-10', '2026-11-01').kind, R30.days.length, R30.days[0]]).toEqual(['30', 30, '2026-10-19']);
    expect(rangeOf('custom', NOW, '2026-11-01', '2026-11-03').days).toEqual(['2026-11-01', '2026-11-02', '2026-11-03']);
  });
  it('a row with no cost keeps its usd unsplit, and a session with no account is the unknown one', () => {
    const kept = facts.find((f) => f.id === 'b' && f.day === '2026-11-15')!;
    expect([kept.usd, kept.usdBy, kept.acc, kept.task]).toEqual([0.4, null, 'unknown', '未命名的任務']);
    expect(spans).toEqual([{ day: '2026-11-17', acc: '4 12:00', stage: 'build', who: 'main', ms: 72e5 }]);
  });
  it('every split adds back to the range total, the unsplit dollars a series of their own under 依成分', () => {
    const acc = accountsOf(DATA), want = total(pick(facts, R30.days, 'all')).toFixed(9);
    for (const dim of ['acc', 'model', 'who', 'kind', 'stage', 'type'] as const) {
      const st = stacksOf({ days: R30.days, acc: 'all', metric: 'usd', dim }, facts, spans, acc);
      expect([st.total, Object.values(st.sums).reduce((a, b) => a + b, 0)].map((x) => x.toFixed(9))).toEqual([want, want]);
    }
    expect(stacksOf({ days: R30.days, acc: 'all', metric: 'usd', dim: 'kind' }, facts, spans, acc).series.map((s) => s.key)).toContain('unsplit');
    expect(stacksOf({ days: R30.days, acc: 'all', metric: 'time', dim: 'model' }, facts, spans, acc)).toMatchObject({ dim: 'stage', total: 2 });
  });
  it('more than six keys draw five and 其他; cents gives the leftover cent to the largest part or the one named', () => {
    const many = facts.flatMap((f, i) => Array.from({ length: 8 }, (_, j) => ({ ...f, model: 'm' + (i * 8 + j) })));
    const keys = seriesOf(many, [], 'usd', 'model', []).map((s) => s.key);
    expect([keys.length, keys[5]]).toEqual([6, 'other']);
    expect([cents([0.333, 0.333, 0.334], 1), cents([0.333, 0.333, 0.334], 1, 0)]).toEqual([[0.33, 0.33, 0.34], [0.34, 0.33, 0.33]]);
  });
  it('kpi compares with the range before when the data reaches it, and says it cannot otherwise', () => {
    const k = kpiOf(facts, R30, 'all');
    expect([k.total, k.prev, k.dir, Math.round(k.delta * 100) / 100, k.pct, k.maxDay?.day]).toEqual([5.4, 10, 'down', -4.6, 46, '2026-11-17']);
    expect(kpiOf(facts.filter((f) => f.day > '2026-10-18'), R30, 'all')).toMatchObject({ prev: null, dir: null, since: '2026-11-15' });
  });
  it('a rename writes the reset key and every uuid, an empty name clears them, and quota rows say out or none', () => {
    const base = parseNames('4 12:00=實驗室;x=y');
    expect(namesValue(base, ['4 12:00', '1e4feb89'], ' Lab;1 ')).toBe('4 12:00=Lab 1;x=y;1e4feb89=Lab 1');
    expect(namesValue(base, ['4 12:00'], '')).toBe('x=y');
    expect(accountsOf(DATA).map((a) => [a.key, a.name, a.reset])).toEqual([['4 12:00', '實驗室', '週四 12:00 重置'], ['5 03:00', '03:00 帳號', '週五 03:00 重置'], ['unknown', '未知帳號', '']]);
    expect(quotaRows(DATA, accountsOf(DATA)).map((x) => [x.name, x.state, x.pct7, x.last5])).toEqual([['實驗室', 'out', 100, NOW - 36e5], ['03:00 帳號', 'none', null, null]]);
  });
});
```

3. Run it and watch it fail:

```
cd station-ui && npx vitest run src/lib/spend.test.ts
```

   預期：`Failed to resolve import "./spend"`。

4. Write the minimal implementation. In `station-ui/src/lib/spend.ts`, write:

```ts
// station-ui/src/lib/spend.ts — 花費頁（mockup-F5.html，Flows F5）的純函式。每個數字都從同一份 facts 算：每個 session 的
// `days` 列（lib/detail.js daysOf；沒有 detail 的是 lib/station.js keptDays，cost 為 null）與 `spans` 列，加上 STATION.quota.accounts。
import { dayOf } from '@/lib/model.js';
import type { StationData } from '@/lib/route';

export type Kind = 'cacheRead' | 'cacheWrite1h' | 'cacheWrite5m' | 'output' | 'input';
export type Five = Record<Kind, number>;
export type Fact = { day: string; acc: string; model: string; who: string; stage: string; type: string; task: string; project: string; id: string; usd: number; usdBy: Five | null; tok: Five | null };
export type Span = { day: string; acc: string; stage: string; who: string; ms: number };
export type RangeKind = 'week' | 'lastweek' | '30' | 'custom';
export type Range = { kind: RangeKind; days: string[]; prev: string[] };
export type Metric = 'usd' | 'tok' | 'time';
export type Dim = 'acc' | 'model' | 'who' | 'kind' | 'stage' | 'type';
export type Series = { key: string; name: string; slot: number };
export type Bar = { day: string; parts: Record<string, number>; total: number };
export type Stacks = { dim: Dim; series: Series[]; bars: Bar[]; sums: Record<string, number>; total: number };
export type View = { days: string[]; acc: string; metric: Metric; dim: Dim };
export type Account = { key: string; name: string; fallback: string; reset: string; uuids: string[]; unknown: boolean };
export type Kpi = { total: number; prev: number | null; since: string | null; dir: 'up' | 'down' | 'flat' | null; delta: number; pct: number | null; avg: number; maxDay: { day: string; usd: number } | null };
export type QuotaRow = { key: string; name: string; uuids: string[]; pct7: number | null; resets: number | null; out: number | null; pp7: number | null; last5: number | null; state: 'none' | 'out' | 'warn' | 'ok' };
export type Top = { key: string; name: string; project: string; id: string; usd: number; n: number; accs: string[] };
type DayRow = { day: string | null; stage: string | null; model: string | null; who: string; type: string | null; task?: string; tokens: Five | null; cost: Five | null; usd: number | null };
type Sess = { id: string; task?: string | null; project?: string; account?: string | null; days?: DayRow[] | null; spans?: { day: string; stage: string | null; who: string; ms: number }[] | null };
type QAcc = { key: string; wd: number; hm: string; uuids?: string[]; pp7?: number | null; windows?: { end: number }[]; forecast?: { pct: number | null; resets: number | null; out: number | null } | null };

export const KINDS: Kind[] = ['cacheRead', 'cacheWrite1h', 'cacheWrite5m', 'output', 'input'];
export const KIND_LABEL: Record<Kind, string> = { cacheRead: 'cache read', cacheWrite1h: 'cache write 1h', cacheWrite5m: 'cache write 5m', output: 'output', input: 'input' };
export const UNKNOWN = 'unknown', OTHER = 'other', UNSPLIT = 'unsplit';
export const TIME_DIMS: Dim[] = ['acc', 'stage', 'who'];
const WD = '日一二三四五六', WHO: Record<string, string> = { main: '主 session', agent: 'agent', workflow: 'workflow', wait: '等 gate' };
const zero = (): Five => ({ cacheRead: 0, cacheWrite1h: 0, cacheWrite5m: 0, output: 0, input: 0 });
const add5 = (into: Five, x: Five | null) => { if (x) for (const k of KINDS) into[k] += x[k] || 0; };
const sum5 = (x: Five | null) => (x ? KINDS.reduce((n, k) => n + (x[k] || 0), 0) : 0);
const nf2 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), nf0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
export function usd(x: number): string { return (x < 0 ? '−$' : '$') + nf2.format(Math.abs(Math.round(x * 100) / 100)); }
export function tokShort(x: number): string { const c = (v: number, u: string) => v.toFixed(1).replace(/\.0$/, '') + u; return x >= 1e9 ? c(x / 1e9, 'B') : x >= 1e6 ? c(x / 1e6, 'M') : x >= 1e3 ? Math.round(x / 1e3) + 'K' : String(Math.round(x)); }
export function pct(x: number): string { return !(x > 0) ? '0%' : x < 0.0001 ? '<0.01%' : (x * 100).toFixed(x < 0.01 ? 2 : 1) + '%'; }
export function val(m: Metric, x: number): string { return m === 'tok' ? nf0.format(Math.round(x)) : m === 'time' ? x.toFixed(1) + ' 時' : usd(x); }
/** 本地日 `day` 往後 k 天；取中午，夏令時間那天不重複也不掉。 */
export function dayAt(day: string, k: number): string { return dayOf(new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10) + k, 12).getTime()); }
export const weekday = (day: string) => WD[new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)).getDay()];
export function when(ms: number): string { const d = new Date(ms), p = (n: number) => String(n).padStart(2, '0'); return `週${WD[d.getDay()]} ${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`; }

/** 區間與前一段同樣天數（assets/station/spend-range.js rangeOf）；自訂缺一端或倒過來就是近 30 天。 */
export function rangeOf(kind: RangeKind, now: number, from = '', to = ''): Range {
  const today = dayOf(now), run = (first: string, n: number) => Array.from({ length: n }, (_, i) => dayAt(first, i)), ok = /^\d{4}-\d{2}-\d{2}$/;
  let days: string[] = [];
  if (kind === 'week') days = run(dayAt(today, -6), 7);
  else if (kind === 'lastweek') days = run(dayAt(today, -13), 7);
  else if (kind === 'custom' && ok.test(from) && ok.test(to) && from <= to) for (let d = from; d <= to && days.length < 400; d = dayAt(d, 1)) days.push(d);
  else { kind = '30'; days = run(dayAt(today, -29), 30); }
  return { kind, days, prev: run(dayAt(days[0], -days.length), days.length) };
}

/** 機器 profile 的 `station.accounts`：`key=名字;key=名字`（days-page.js accNames、saveName）。 */
export function parseNames(value: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of String(value ?? '').split(';')) { const i = p.indexOf('='); if (i > 0) out[p.slice(0, i).trim()] = p.slice(i + 1).trim(); }
  return out;
}
export const namesOf = (data: StationData | null) => parseNames((data?.profiles as { machine?: { values?: Record<string, unknown> } } | undefined)?.machine?.values?.['station.accounts']);
/** 一個名字寫進每個 key（reset key 與各 uuid 前 8 碼）；空名字清掉那些 key。 */
export function namesValue(names: Record<string, string>, keys: string[], raw: string): string {
  const m = { ...names }, name = raw.replace(/[=;\r\n]/g, ' ').trim().slice(0, 24);
  for (const k of keys) { if (name) m[k] = name; else delete m[k]; }
  return Object.entries(m).map(([k, v]) => k + '=' + v).join(';');
}
const qAccounts = (data: StationData | null): QAcc[] => (data?.quota as { accounts?: QAcc[] } | undefined)?.accounts ?? [];
export function accountsOf(data: StationData | null, names = namesOf(data)): Account[] {
  return [...qAccounts(data).map((a) => ({ key: a.key, name: names[a.key] || a.hm + ' 帳號', fallback: a.hm + ' 帳號', reset: `週${WD[a.wd] ?? a.wd} ${a.hm} 重置`, uuids: (a.uuids ?? []).map((u) => u.slice(0, 8)), unknown: false })),
    { key: UNKNOWN, name: '未知帳號', fallback: '未知帳號', reset: '', uuids: [], unknown: true }];
}

export function factsOf(data: StationData | null): { facts: Fact[]; spans: Span[] } {
  const facts: Fact[] = [], spans: Span[] = [];
  for (const s of (data?.sessions ?? []) as unknown as Sess[]) {
    const acc = s.account || UNKNOWN;
    for (const d of s.days ?? []) {
      const amount = d && d.cost ? sum5(d.cost) : d && typeof d.usd === 'number' ? d.usd : 0;
      if (!d || !d.day || (!(amount > 0) && !d.tokens)) continue;
      facts.push({ day: d.day, acc, model: d.model || '不明 model', who: d.who, stage: d.stage || '沒有 stage', type: d.who === 'main' ? '主 session' : d.type || '沒有類型',
        task: d.task || s.task || '未命名的任務', project: s.project || '', id: s.id, usd: amount, usdBy: d.cost ?? null, tok: d.tokens ?? null });
    }
    for (const p of s.spans ?? []) if (p && p.day && p.ms > 0) spans.push({ day: p.day, acc, stage: p.stage || '沒有 stage', who: p.who, ms: p.ms });
  }
  return { facts, spans };
}
export function pick<T extends { day: string; acc: string }>(rows: T[], days: string[], acc: string): T[] { const on = new Set(days); return rows.filter((r) => on.has(r.day) && (acc === 'all' || r.acc === acc)); }
export const total = (facts: Fact[]) => facts.reduce((n, f) => n + f.usd, 0);
const keyOf = (dim: Dim, r: { acc: string; who: string; stage: string; model?: string; type?: string }): string =>
  dim === 'acc' ? r.acc : dim === 'who' ? r.who : dim === 'stage' ? r.stage : dim === 'model' ? r.model ?? '' : r.type ?? '';

/** 分段順序在整份資料上排一次，換區間或帳號時留下的段不換色；超過六段就前五段加「其他」。 */
export function seriesOf(facts: Fact[], spans: Span[], metric: Metric, dim: Dim, accounts: Account[]): Series[] {
  if (dim === 'kind') {
    const s: Series[] = KINDS.map((k, i) => ({ key: k, name: KIND_LABEL[k], slot: i + 1 }));
    return metric === 'usd' && facts.some((f) => !f.usdBy && f.usd > 0) ? [...s, { key: UNSPLIT, name: '沒有分成分', slot: 0 }] : s;
  }
  if (dim === 'acc') return accounts.map((a, i) => ({ key: a.key, name: a.name, slot: a.unknown ? 0 : (i % 6) + 1 }));
  const w = new Map<string, number>(), add = (k: string, x: number) => w.set(k, (w.get(k) ?? 0) + x);
  if (metric === 'time') for (const p of spans) add(keyOf(dim, p), p.ms);
  else for (const f of facts) add(keyOf(dim, f), metric === 'tok' ? sum5(f.tok) : f.usd);
  const keys = [...w.keys()].filter((k) => w.get(k)! > 0).sort((a, b) => w.get(b)! - w.get(a)! || (a < b ? -1 : 1));
  const shown = keys.slice(0, keys.length > 6 ? 5 : 6).map((k, i) => ({ key: k, name: dim === 'who' ? WHO[k] ?? k : k, slot: i + 1 }));
  return keys.length > 6 ? [...shown, { key: OTHER, name: '其他', slot: 0 }] : shown;
}
/** 每天一根堆疊長條。時間只能依帳號、stage、主 session 對 agent 分，其餘改依 stage。 */
export function stacksOf(v: View, facts: Fact[], spans: Span[], accounts: Account[]): Stacks {
  const dim: Dim = v.metric === 'time' && !TIME_DIMS.includes(v.dim) ? 'stage' : v.dim;
  const series = seriesOf(facts, spans, v.metric, dim, accounts), known = new Set(series.map((s) => s.key));
  const at = new Map<string, Record<string, number>>(v.days.map((d) => [d, {}]));
  const put = (day: string, key: string, x: number) => { const p = at.get(day), k = known.has(key) ? key : OTHER; if (p && x) p[k] = (p[k] ?? 0) + x; };
  if (v.metric === 'time') for (const p of pick(spans, v.days, v.acc)) put(p.day, keyOf(dim, p), p.ms / 36e5);
  else for (const f of pick(facts, v.days, v.acc)) {
    const src = v.metric === 'tok' ? f.tok : f.usdBy;
    if (dim !== 'kind') put(f.day, keyOf(dim, f), v.metric === 'tok' ? sum5(f.tok) : f.usd);
    else if (src) for (const k of KINDS) put(f.day, k, src[k] || 0);
    else if (v.metric === 'usd') put(f.day, UNSPLIT, f.usd);
  }
  const sums: Record<string, number> = {};
  const bars = v.days.map((day) => { const parts = at.get(day)!; let t = 0; for (const [k, x] of Object.entries(parts)) { t += x; sums[k] = (sums[k] ?? 0) + x; } return { day, parts, total: t }; });
  if (sums[OTHER] && !known.has(OTHER)) series.push({ key: OTHER, name: '其他', slot: 0 });
  return { dim, series: series.filter((s) => (sums[s.key] ?? 0) > 0 || (dim === 'acc' && s.key !== UNKNOWN)), bars, sums, total: bars.reduce((n, b) => n + b.total, 0) };
}
/** 各份四捨五入到分，剩下的分給 `into`（「其餘」那列）或最大的一份，加起來就是合計的四捨五入。 */
export function cents(parts: number[], whole: number, into?: number): number[] {
  if (!parts.length) return [];
  const r = parts.map((p) => Math.round(p * 100));
  let i = into ?? parts.reduce((b, p, j) => (p > parts[b] ? j : b), 0);
  if (i < 0 || i >= r.length) i = 0;
  r[i] += Math.round(whole * 100) - r.reduce((a, b) => a + b, 0);
  return r.map((c) => c / 100);
}
/** 合計、比前一段（資料要早到前一段的第一天才比）、每天平均、最貴的一天。 */
export function kpiOf(facts: Fact[], r: Range, acc: string): Kpi {
  const mine = pick(facts, r.days, acc), t = total(mine), per = new Map<string, number>();
  const since = facts.reduce<string | null>((m, f) => (m === null || f.day < m ? f.day : m), null);
  const prev = since !== null && since <= r.prev[0] ? total(pick(facts, r.prev, acc)) : null;
  for (const f of mine) per.set(f.day, (per.get(f.day) ?? 0) + f.usd);
  let maxDay: Kpi['maxDay'] = null;
  for (const [day, x] of per) if (x > 0.005 && (!maxDay || x > maxDay.usd)) maxDay = { day, usd: x };
  const delta = prev === null ? 0 : Math.round(t * 100) / 100 - Math.round(prev * 100) / 100;
  return { total: t, prev, since, delta, dir: prev === null ? null : Math.abs(delta) < 0.005 ? 'flat' : delta > 0 ? 'up' : 'down',
    pct: prev ? Math.round((Math.abs(delta) / prev) * 100) : null, avg: r.days.length ? t / r.days.length : 0, maxDay };
}
export function kindsOf(rows: Fact[]) {
  const by = zero(), tok = zero();
  let unsplit = 0, main = 0, agent = 0;
  for (const f of rows) { if (f.usdBy) add5(by, f.usdBy); else unsplit += f.usd; add5(tok, f.tok); if (f.who === 'main') main += f.usd; else agent += f.usd; }
  return { usd: by, tok, unsplit, main, agent, U: sum5(by) + unsplit, T: sum5(tok) };
}
export function typesOf(rows: Fact[]) {
  const by = new Map<string, { type: string; usd: number; kinds: Five }>();
  for (const f of rows) { const e = by.get(f.type) ?? { type: f.type, usd: 0, kinds: zero() }; e.usd += f.usd; add5(e.kinds, f.usdBy); by.set(f.type, e); }
  return [...by.values()].filter((e) => e.usd > 0.005).sort((a, b) => b.usd - a.usd).map((e) => ({ ...e, big: KINDS.reduce((b, k) => (e.kinds[k] > e.kinds[b] ? k : b), KINDS[0]) }));
}
export function topOf(rows: Fact[], by: 'task' | 'session'): Top[] {
  const m = new Map<string, Top & { ids: Set<string> }>();
  for (const f of rows) {
    const key = by === 'task' ? f.task + '\u0000' + f.project : f.id;
    const e: Top & { ids: Set<string> } = m.get(key) ?? { key, name: f.task, project: f.project, id: f.id, usd: 0, n: 0, accs: [], ids: new Set() };
    e.usd += f.usd; e.ids.add(f.id); if (!e.accs.includes(f.acc)) e.accs.push(f.acc); m.set(key, e);
  }
  return [...m.values()].map(({ ids, ...e }) => ({ ...e, n: ids.size })).filter((e) => e.usd > 0.005).sort((a, b) => b.usd - a.usd || (a.key < b.key ? -1 : 1));
}
/** STATION.prices（lib/prices.js 的表，新的排前面）裡最新的 Opus（spend-kinds.js rates）。 */
export function opusRate(prices: unknown): Five | null { const p = (prices ?? {}) as Record<string, Five>, id = Object.keys(p).find((k) => k.startsWith('claude-opus-')); return id ? p[id] : null; }
/** 每個帳號 7d 的最新讀數與照 24 小時速度的用完時間（lib/quota.js forecast），加最近一個 5h 窗口的結束。 */
export function quotaRows(data: StationData | null, accounts: Account[]): QuotaRow[] {
  return qAccounts(data).map((a) => {
    const f = a.forecast ?? null, pct7 = f && typeof f.pct === 'number' ? f.pct : null, w = a.windows ?? [];
    return { key: a.key, name: accounts.find((x) => x.key === a.key)?.name ?? a.key, uuids: (a.uuids ?? []).map((u) => u.slice(0, 8)), pct7, resets: f?.resets ?? null, out: f?.out ?? null,
      pp7: typeof a.pp7 === 'number' ? a.pp7 : null, last5: w.length ? w[w.length - 1].end : null, state: pct7 === null ? 'none' : pct7 >= 100 ? 'out' : f?.out ? 'warn' : 'ok' };
  });
}
```

5. Run it and watch it pass:

```
cd station-ui && npx vitest run src/lib/spend.test.ts && npm run check
```

6. Commit:

```
git add station-ui/src/lib/spend.ts station-ui/src/lib/spend.test.ts
git commit -m "feat: station v2 spend model (F5)"
```

## Task 2: Spend 頁 — 頭、KPI、30 天圖、圖例改名、數字表

**Files:**
- Modify: `station-ui/src/components/Spend.tsx` — 新檔：`Spend(props: PageProps)`，頭、KPI、圖、圖例、數字表
- Modify: `station-ui/src/components/Spend.css` — 新檔：色板與 `.sp-*` 樣式
- Read: `station-ui/src/lib/spend.ts` — Task 1 的匯出（見 Interfaces）
- Read: `station-ui/src/lib/route.ts` — `PageProps`、`StationData`（A 組）
- Read: `station-ui/src/lib/fetch.ts` — `getJson`、`postForm`（A 組）
- Read: `station-ui/src/lib/poll.js` — `readAtLabel`（`:46`）
- Read: `station-ui/src/lib/model.js` — `dayOf`（`:127`）
- Read: `station-ui/src/components/BlockState.tsx` — `BlockState`、`Missing`
- Read: `station-ui/src/components/ui/button.tsx` — `Button`
- Read: `.fankeel/build/2026-11-17-station-v2/mockup-F5.html` — 版面、字、`.sp-*` CSS（`:324-470`）與互動（`:1090-1420`）
- Read: `scripts/station.js` — `GET /station/spend`（`:695-716`）與 `POST /profile`（`:1348-1377`）
- Test: `station-ui/src/components/Spend.test.tsx`

**Flows:** F5

**Interfaces:**
- Consumes: Task 1 的 `accountsOf`、`cents`、`factsOf`、`kpiOf`、`namesOf`、`namesValue`、`parseNames`、`rangeOf`、`stacksOf`、`TIME_DIMS`、`usd`、`val`、`weekday`、`dayAt` 與型別 `Account`、`Bar`、`Dim`、`Kpi`、`Metric`、`RangeKind`、`Stacks`；A 組的 `PageProps`、`getJson<T>(url): Promise<Got<T>>`、`postForm(url, fields): Promise<Got<string>>`；`readAtLabel(ms)`（`poll.js:46`）；`dayOf(ms)`（`model.js:127`）
- Produces: `export function Spend(props: PageProps): JSX.Element`（`station-ui/src/components/Spend.tsx`，index 共用介面「頁元件」列）；DOM：`data-block="spend"`、`spend-head`、`spend-kpi`、`spend-chart`；`data-action="set-range"`（4 顆，`data-range` 為 `week|lastweek|30|custom`）、`set-account`、`rename`、`rename-undo`；合計元素帶 `data-sum="<total.toFixed(2)>"`（KPI、圖例合計、數字表合計）；圖例 `<li data-key>`；JSX 裡留一行 `{/* spend-where */}` 給 Task 3 換掉；測試檔裡的 `DATA`、`draw`、`sums` 給 Task 3 的測試用

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test. In `station-ui/src/components/Spend.test.tsx`, write:

```tsx
// station-ui/src/components/Spend.test.tsx — 花費頁（Flows F5，done when：圖與 KPI 合計一致）。
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Spend } from './Spend';
import { dayAt } from '@/lib/spend';
import type { PageProps, StationData } from '@/lib/route';

const NOW = new Date(2026, 10, 17, 9).getTime();
const d = (k: number) => dayAt('2026-11-17', k);
const five = (cr: number, out: number) => ({ cacheRead: cr, cacheWrite1h: 0, cacheWrite5m: 0, output: out, input: 0 });
const row = (k: number, who: string, type: string | null, cost: ReturnType<typeof five>) => ({ day: d(k), stage: 'build', model: 'claude-opus-5-5', who, type, tokens: five(1e6, 1e4), cost, usd: null });
const DATA = {
  nonce: 'n1', pricesVerified: '2026-11-04', prices: { 'claude-opus-5-5': { input: 5, output: 25, cacheRead: 0.5, cacheWrite5m: 6.25, cacheWrite1h: 10 } },
  profiles: { machine: { values: { 'station.accounts': '4 12:00=實驗室' } } },
  quota: { accounts: [{ key: '4 12:00', wd: 4, hm: '12:00', uuids: ['1e4feb89aaaa'], forecast: { pct: 100, resets: NOW + 2 * 864e5, out: null }, windows: [], pp7: 112.4 },
    { key: '5 03:00', wd: 5, hm: '03:00', uuids: [], forecast: { pct: 40, resets: NOW + 3 * 864e5, out: null }, windows: [], pp7: null }] },
  sessions: [
    { id: 'aaaaaaaa-1', task: '甲任務', project: 'fankeel', account: '4 12:00', days: [row(0, 'main', null, five(1.25, 2.5)), row(-1, 'agent', 'planner', five(0.5, 0.75)), row(-60, 'main', null, five(3, 0))],
      spans: [{ day: d(0), stage: 'build', who: 'main', ms: 36e5 }] },
    { id: 'bbbbbbbb-2', task: '乙任務', project: 'ils', account: '5 03:00', days: [row(-3, 'main', null, five(0.333, 0.334)), row(-35, 'main', null, five(10, 0))] },
    { id: 'cccccccc-3', task: null, project: '', account: null, days: [{ day: d(-2), stage: null, model: 'x', who: 'main', type: null, tokens: null, cost: null, usd: 0.4 }] },
  ],
} as unknown as StationData;
const OK = { loading: false, hasData: true, error: null, readAt: NOW };
const reply = (url: string) => (url.startsWith('/station/spend') ? JSON.stringify({ usd: 9.5, sessions: 4 }) : 'ok');
const fetchMock = vi.fn(async (url: string, _init?: RequestInit) => ({ ok: true, status: 200, text: async () => reply(url), json: async () => JSON.parse(reply(url)) }));
beforeEach(() => { fetchMock.mockClear(); vi.stubGlobal('fetch', fetchMock); });
afterEach(() => vi.unstubAllGlobals());
function draw(over: Partial<PageProps> = {}) {
  const props: PageProps = { data: DATA, load: OK, now: NOW, route: { page: 'spend', parts: [], query: new URLSearchParams() }, go: vi.fn(), reload: vi.fn(), openGate: vi.fn(), ...over };
  return { ...render(<Spend {...props} />), props };
}
const sums = (c: HTMLElement) => [...c.querySelectorAll('[data-sum]')].map((e) => e.getAttribute('data-sum'));

describe('Spend', () => {
  it('the KPI, the legend and the day table add up to one total', () => {
    const { container } = draw();
    expect(sums(container).slice(0, 3)).toEqual(['6.07', '6.07', '6.07']);
    const parts = [...container.querySelectorAll('.sp-legend .sp-key-val')].map((e) => Number(e.textContent!.replace(/[$,]/g, '')));
    expect(parts.reduce((a, b) => a + b, 0)).toBeCloseTo(6.07, 2);
  });
  it('a fall against the range before is 少花 with its icon, and the machine-wide total is a note beside it', async () => {
    const { container } = draw();
    const delta = container.querySelector('.sp-delta')!;
    expect([delta.getAttribute('data-dir'), delta.textContent, Boolean(delta.querySelector('svg'))]).toEqual(['down', '少花 $3.93', true]);
    expect(await screen.findByText('$9.50')).toBeTruthy();
  });
  it('上週 with nothing spent draws the empty plot, and the range buttons carry set-range', () => {
    const { container } = draw();
    const btns = container.querySelectorAll('[data-action="set-range"]');
    expect(btns).toHaveLength(4);
    fireEvent.click(btns[1]);
    expect([btns[1].getAttribute('aria-pressed'), sums(container)[0]]).toEqual(['true', '0.00']);
    expect(container.querySelector('.sp-empty-plot')?.textContent).toContain('沒有花費');
  });
  it('time as bar height disables the splits time has none of and retitles the chart', () => {
    const { container } = draw();
    fireEvent.click(screen.getByText('時間', { selector: 'button' }));
    const sel = container.querySelector('#sp-dim') as HTMLSelectElement;
    expect([...sel.options].filter((o) => o.disabled).map((o) => o.value)).toEqual(['model', 'kind', 'type']);
    expect(screen.getByRole('heading', { name: '每天跑多久' })).toBeTruthy();
  });
  it('thirty day columns, the last one in the tab order, each with a tooltip of its parts', () => {
    const { container } = draw();
    const hits = container.querySelectorAll('.sp-hit');
    expect([hits.length, hits[29].getAttribute('tabindex')]).toEqual([30, '0']);
    fireEvent.mouseEnter(hits[28]);
    expect(container.querySelector('.sp-tip')?.textContent).toMatch(/11-16.*實驗室\$1\.25.*合計\$1\.25/);
  });
  it('renaming an account posts the machine profile with both its keys and says what it remembered', async () => {
    const { container, props } = draw();
    fireEvent.click(container.querySelector('[data-action="rename"]')!);
    const input = container.querySelector('#sp-ren') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Lab' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    await waitFor(() => expect(props.reload).toHaveBeenCalled());
    const body = new URLSearchParams(String(fetchMock.mock.calls.find(([u]) => u === '/profile')![1]!.body));
    expect([body.get('nonce'), body.get('scope'), body.get('key'), body.get('value')]).toEqual(['n1', 'machine', 'station.accounts', '4 12:00=Lab;1e4feb89=Lab']);
    expect(screen.getByRole('status').textContent).toContain('已記住：Lab');
    expect(container.querySelector('.sp-legend')?.textContent).toContain('Lab');
  });
});
```

2. Run it and watch it fail:

```
cd station-ui && npx vitest run src/components/Spend.test.tsx
```

   預期：`Failed to resolve import "./Spend"`。

3. Write the minimal implementation. In `station-ui/src/components/Spend.tsx`, write:

```tsx
// station-ui/src/components/Spend.tsx — 花費頁（mockup-F5.html，Flows F5）。數字全從 lib/spend.ts 的同一份 facts 算，
// 所以 KPI、圖例、數字表與下方各表的 data-sum 是同一個數（done when：圖與 KPI 合計一致）。
import { Fragment, useEffect, useMemo, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { Pencil, TrendingDown, TrendingUp } from 'lucide-react';
import { BlockState, Missing } from '@/components/BlockState';
import { Button } from '@/components/ui/button';
import { getJson, postForm } from '@/lib/fetch';
import { dayOf } from '@/lib/model.js';
import { readAtLabel } from '@/lib/poll.js';
import type { PageProps } from '@/lib/route';
import { accountsOf, cents, factsOf, kpiOf, namesOf, namesValue, parseNames, rangeOf, stacksOf, TIME_DIMS, usd, val, weekday } from '@/lib/spend';
import type { Account, Bar, Dim, Kpi, Metric, RangeKind, Stacks } from '@/lib/spend';
import './Spend.css';

type Machine = { usd: number; sessions: number };
const RANGES: [RangeKind, string][] = [['week', '本週'], ['lastweek', '上週'], ['30', '近 30 天'], ['custom', '自訂']];
const METRICS: [Metric, string][] = [['usd', '花費'], ['tok', 'token'], ['time', '時間']];
const DIMS: [Dim, string][] = [['acc', '依帳號'], ['model', '依 model'], ['who', '主 session 對 agent'], ['kind', '依成分'], ['stage', '依 stage'], ['type', '依 agent 類型']];
const TITLE: Record<Metric, string> = { usd: '每天花多少', tok: '每天用多少 token', time: '每天跑多久' };
const PREV: Record<RangeKind, string> = { week: '上週', lastweek: '上上週', '30': '前 30 天', custom: '前一段同樣天數' };
const md = (day: string) => day.slice(5);
const sw = (slot: number) => ({ background: `var(--sp-${slot})` });
const shownOf = (st: Stacks, metric: Metric) => { const raw = st.series.map((s) => st.sums[s.key] ?? 0); return metric === 'usd' ? cents(raw, st.total) : raw; };

function Seg<T extends string>({ label, attr, action, items, value, onPick }: { label: string; attr: string; action?: string; items: [T, string][]; value: T; onPick(v: T): void }) {
  return (
    <div className="sp-ctl">
      <span className="sp-ctl-label" id={'sp-' + attr + '-l'}>{label}</span>
      <div className="sp-seg" role="group" aria-labelledby={'sp-' + attr + '-l'}>
        {items.map(([k, text]) => <button key={k} type="button" data-action={action} {...{ ['data-' + attr]: k }} aria-pressed={k === value} dir="auto" onClick={() => onPick(k)}>{text}</button>)}
      </div>
    </div>
  );
}

function Kpis({ kpi, range, days, note }: { kpi: Kpi; range: RangeKind; days: number; note?: Machine | string }) {
  const icon = kpi.dir === 'up' ? <TrendingUp aria-hidden="true" /> : kpi.dir === 'down' ? <TrendingDown aria-hidden="true" /> : null;
  const sub = kpi.prev === null ? `資料只到 ${kpi.since ? md(kpi.since) : '—'}，往前比不了` : kpi.prev > 0 ? `（${kpi.delta >= 0 ? '+' : '−'}${kpi.pct}%，前一段 ${usd(kpi.prev)}）` : '（前一段 $0.00）';
  const head = '全機 transcript 另算（usage-compare 規則）：';
  return (
    <section data-block="spend-kpi" className="sp-kpi" aria-label="合計">
      <dl className="sp-figs">
        <div className="sp-fig-main"><dt>這段期間花了</dt><dd className="tabular-nums" data-sum={kpi.total.toFixed(2)}>{usd(kpi.total)}</dd></div>
        <div><dt>比{PREV[range]}</dt>
          <dd className="tabular-nums">{kpi.dir ? <span className="sp-delta" data-dir={kpi.dir}>{icon}{kpi.dir === 'up' ? '多花' : kpi.dir === 'down' ? '少花' : '一樣'} {usd(Math.abs(kpi.delta))}</span> : <Missing />}</dd>
          <span className="sp-fig-sub tabular-nums">{sub}</span></div>
        <div><dt>每天平均</dt><dd className="tabular-nums">{usd(kpi.avg)}</dd><span className="sp-fig-sub">{days} 天，沒花錢的日子也算</span></div>
        <div><dt>最貴的一天</dt><dd className="tabular-nums">{kpi.maxDay ? usd(kpi.maxDay.usd) : <Missing />}</dd>
          <span className="sp-fig-sub tabular-nums">{kpi.maxDay ? `${md(kpi.maxDay.day)}（週${weekday(kpi.maxDay.day)}）` : '這段期間沒有花費'}</span></div>
      </dl>
      {note !== undefined && <p className="sp-note">{typeof note === 'string' ? `${head}${note}。上面的合計不受影響。` : <>{head}同一段 <span className="tabular-nums">{usd(note.usd)}</span>、<span className="tabular-nums">{note.sessions}</span> 個 session。它不分帳號、不認 registry，算法和上面不同，所以不併進合計。</>}</p>}
    </section>
  );
}

function Legend({ st, metric, accounts, canRename, onRename }: { st: Stacks; metric: Metric; accounts: Account[]; canRename: boolean; onRename(a: Account, name: string): void }) {
  const [editing, setEditing] = useState<string | null>(null);
  const shown = shownOf(st, metric);
  return (
    <ul className="sp-legend" aria-label="分段與各段合計">
      {st.series.map((s, i) => {
        const a = st.dim === 'acc' ? accounts.find((x) => x.key === s.key && !x.unknown) : undefined;
        return (
          <Fragment key={s.key}>
            {i > 0 && <li className="sp-op" aria-hidden="true">＋</li>}
            <li data-key={s.key}>
              <i className="sp-sw" style={sw(s.slot)} aria-hidden="true" />
              {a && editing === s.key ? (
                <span className="sp-rename">
                  <label className="sr-only" htmlFor="sp-ren">帳號名稱（{a.reset}）</label>
                  <input id="sp-ren" className="sp-input" defaultValue={s.name} maxLength={24} autoFocus aria-describedby="sp-ren-k" onKeyDown={(e) => {
                    if (e.key === 'Escape') { e.preventDefault(); setEditing(null); }
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); setEditing(null); onRename(a, e.currentTarget.value); }
                  }} />
                  <small id="sp-ren-k" className="sp-meta">Enter 存 · Esc 取消 · 清空改回 {a.fallback}</small>
                </span>
              ) : <span className="sp-key-name" dir="auto">{s.name}</span>}
              <span className="sp-key-val tabular-nums">{val(metric, shown[i])}</span>
              {a && canRename && editing !== s.key && <button type="button" className="sp-icon-btn" data-action="rename" aria-label={`重新命名 ${s.name}`} title={`重新命名 ${s.name}`} onClick={() => setEditing(s.key)}><Pencil aria-hidden="true" /></button>}
            </li>
          </Fragment>
        );
      })}
      <li className="sp-op" aria-hidden="true">＝</li>
      <li className="sp-sum tabular-nums" data-sum={metric === 'usd' ? st.total.toFixed(2) : undefined}><span className="sr-only">合計 </span>{val(metric, st.total)}</li>
    </ul>
  );
}

// 每天一根堆疊長條；最後一天先進 tab 順序，方向鍵、Home、End 逐日走，Esc 收起提示（mockup-F5 drawPlot）。
function Plot({ st, metric, today }: { st: Stacks; metric: Metric; today: string }) {
  const [at, setAt] = useState<number | null>(null);
  const W = 960, H = 296, L = 56, R = 8, T = 24, ih = H - T - 40, n = st.bars.length, band = (W - L - R) / Math.max(n, 1), bw = Math.min(32, band * 0.64), every = Math.ceil(n / 12);
  const max = Math.max(0, ...st.bars.map((b) => b.total)), p = max > 0 ? Math.pow(10, Math.floor(Math.log10(max / 4))) : 1, x = max / 4 / p;
  const top = (max > 0 ? (x <= 1 ? 1 : x <= 2 ? 2 : x <= 2.5 ? 2.5 : x <= 5 ? 5 : 10) * p : 1) * 4;
  const peak = st.bars.reduce<Bar | null>((m, b) => (b.total > 0 && (!m || b.total > m.total) ? b : m), null);
  const axis = (v: number) => (metric === 'usd' ? '$' + Math.round(v).toLocaleString('en-US') : metric === 'time' ? Math.round(v) + ' 時' : val('tok', v));
  const step = (e: KeyboardEvent<SVGRectElement>, i: number) => {
    if (e.key === 'Escape') return setAt(null);
    const j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    if (j < 0 || j >= n) return;
    e.preventDefault();
    (e.currentTarget.ownerSVGElement?.querySelector(`[data-i="${j}"]`) as SVGRectElement | null)?.focus();
  };
  const b = at === null ? null : st.bars[at];
  return (
    <div className="sp-plot" onMouseLeave={() => setAt(null)}>
      <svg role="group" viewBox={`0 0 ${W} ${H}`} aria-label={`${TITLE[metric]}，${n ? md(st.bars[0].day) + ' 到 ' + md(st.bars[n - 1].day) : ''}；方向鍵逐日看`}>
        {[0, 1, 2, 3, 4].map((g) => { const y = T + ih - (g / 4) * ih; return <g key={g}><line className="sp-grid" x1={L} x2={W - R} y1={y} y2={y} /><text className="sp-axis tabular-nums" x={L - 8} y={y + 4} textAnchor="end">{axis((g * top) / 4)}</text></g>; })}
        {st.bars.map((bar, i) => {
          const cx = L + band * i + band / 2;
          let y0 = T + ih;
          return (
            <g key={bar.day}>
              {st.series.filter((s) => (bar.parts[s.key] ?? 0) > 0).map((s) => { const h = (bar.parts[s.key] / top) * ih; y0 -= h; return <rect key={s.key} fill={`var(--sp-${s.slot})`} x={cx - bw / 2} y={y0} width={bw} height={Math.max(h - 1, 0.5)} />; })}
              {peak === bar && <text className="sp-direct tabular-nums" x={cx} y={T + ih - (bar.total / top) * ih - 8} textAnchor={i > n - 3 ? 'end' : i < 2 ? 'start' : 'middle'}>{val(metric, bar.total)}</text>}
              {(i % every === 0 || bar.day === today) && <text className={'sp-axis tabular-nums' + (bar.day === today ? ' sp-axis-today' : '')} x={cx} y={T + ih + 20} textAnchor="middle">{bar.day === today ? '今天' : md(bar.day)}</text>}
              <rect className={'sp-hit' + (at === i ? ' on' : '')} data-i={i} x={L + band * i} y={T} width={band} height={ih} tabIndex={i === n - 1 ? 0 : -1} role="img"
                aria-label={`${md(bar.day)}（週${weekday(bar.day)}）` + (bar.total > 0 ? val(metric, bar.total) : metric === 'time' ? '沒有紀錄' : '沒有花費')}
                onMouseEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)} onKeyDown={(e) => step(e, i)} />
            </g>
          );
        })}
      </svg>
      {b && at !== null && (
        <div className="sp-tip" role="tooltip" style={at > n / 2 ? { insetInlineEnd: ((W - L - band * at + 8) / W) * 100 + '%' } : { insetInlineStart: ((L + band * (at + 1) + 8) / W) * 100 + '%' }}>
          <b>{md(b.day)}（週{weekday(b.day)}）</b>
          {b.total > 0 ? <>
            {st.series.filter((s) => (b.parts[s.key] ?? 0) > 0).reverse().map((s) => <div key={s.key} className="sp-tip-row"><i className="sp-sw" style={sw(s.slot)} /><span dir="auto">{s.name}</span><span className="tabular-nums">{val(metric, b.parts[s.key])}</span></div>)}
            <div className="sp-tip-row sp-tip-tot"><i /><span>合計</span><span className="tabular-nums">{val(metric, b.total)}</span></div>
          </> : <div className="sp-meta">這天沒有{metric === 'time' ? '紀錄' : '花費'}</div>}
        </div>
      )}
      {!(st.total > 0) && <div className="sp-empty-plot"><p>這段期間{metric === 'time' ? '沒有跑過的紀錄' : '沒有花費'}。換一段有 session 跑過的區間，上面的「區間」可以選；或把帳號切回「全部帳號」。</p></div>}
    </div>
  );
}

function DayTable({ st, metric }: { st: Stacks; metric: Metric }) {
  const shown = shownOf(st, metric);
  return (
    <details className="sp-more">
      <summary>數字表 <span className="sp-sub">每天每一段的值，最後一列是合計</span></summary>
      <div className="sd-scroll"><table className="sp-t">
        <caption className="sr-only">{TITLE[metric]}：每天每一段</caption>
        <thead><tr><th scope="col">日期</th>{st.series.map((s) => <th key={s.key} scope="col" className="sp-num" dir="auto">{s.name}</th>)}<th scope="col" className="sp-num">合計</th></tr></thead>
        <tbody>{st.bars.map((b) => <tr key={b.day}><th scope="row" className="tabular-nums">{md(b.day)}（週{weekday(b.day)}）</th>
          {st.series.map((s) => <td key={s.key} className="sp-num">{b.parts[s.key] ? val(metric, b.parts[s.key]) : <span className="text-muted-foreground">0</span>}</td>)}<td className="sp-num">{val(metric, b.total)}</td></tr>)}</tbody>
        <tfoot><tr><th scope="row">合計</th>{shown.map((x, i) => <td key={st.series[i].key} className="sp-num">{val(metric, x)}</td>)}<td className="sp-num" data-sum={metric === 'usd' ? st.total.toFixed(2) : undefined}>{val(metric, st.total)}</td></tr></tfoot>
      </table></div>
    </details>
  );
}

export function Spend({ data, load, now, route, reload }: PageProps) {
  const [range, setRange] = useState<RangeKind>('30');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [acc, setAcc] = useState('all');
  const [metric, setMetric] = useState<Metric>('usd');
  const [dim, setDim] = useState<Dim>('acc');
  const [names, setNames] = useState<Record<string, string> | null>(null);
  const [said, setSaid] = useState<{ text: string; undo?: [string, string] } | null>(null);
  const [machine, setMachine] = useState<Record<string, Machine | string>>({});
  const r = rangeOf(range, now, from, to), span = r.days[0] + '..' + r.days[r.days.length - 1];
  const { facts, spans } = useMemo(() => factsOf(data), [data]);
  const accounts = useMemo(() => accountsOf(data, names ?? namesOf(data)), [data, names]);
  const st = stacksOf({ days: r.days, acc, metric, dim }, facts, spans, accounts), kpi = kpiOf(facts, r, acc);
  const bad = range === 'custom' && from !== '' && to !== '' && from > to;
  // 全機 transcript 的同一段（GET /station/spend，lib/spendrange.js）：每段只問一次，只當註記，不併進合計。
  useEffect(() => {
    if (machine[span] !== undefined) return;
    setMachine((m) => ({ ...m, [span]: '計算中…' }));
    const [a, b] = span.split('..');
    void getJson<Machine>(`/station/spend?from=${a}&to=${b}&top=10`).then((got) => setMachine((m) => ({ ...m, [span]: got.ok ? got.data : `這次讀不到（${got.status ? 'serve 回了 ' + got.status : '連不上 serve'}）` })));
  }, [span]);
  // 改名寫機器 profile 的 station.accounts（reset key 與 uuid 前 8 碼）；頁面先換，寫不進去就換回來。
  async function rename(a: Account, raw: string, undo = false) {
    const base = names ?? namesOf(data), clean = raw.trim() === a.fallback ? '' : raw, value = namesValue(base, [a.key, ...a.uuids], clean);
    setNames(parseNames(value));
    const got = await postForm('/profile', { nonce: String(data?.nonce ?? ''), scope: 'machine', key: 'station.accounts', value });
    if (!got.ok) { setNames(base); setSaid({ text: '名稱沒有存成功，頁面仍是舊的名字。' }); return; }
    const shown = clean.replace(/[=;\r\n]/g, ' ').trim() || a.fallback;
    setSaid(undo ? { text: `已改回 ${shown}。` } : { text: `已記住：${shown} 是${a.reset.replace(' 重置', '')}重置的帳號，之後都用這個名字。`, undo: [a.key, a.name] });
    reload();
  }
  const pickRange = (k: RangeKind) => { if (k === 'custom' && !from) { setFrom(r.days[0]); setTo(r.days[r.days.length - 1]); } setRange(k); };
  const undoName = () => { const a = said?.undo && accounts.find((x) => x.key === said.undo![0]); if (a && said?.undo) void rename(a, said.undo[1], true); };
  return (
    <div data-block="spend" className="sp">
      <section data-block="spend-head" className="sp-head" aria-labelledby="sp-title">
        <div className="sp-title">
          <h1 id="sp-title" className="text-2xl font-semibold">花費</h1>
          <span className="sp-sub tabular-nums">{md(r.days[0])} — {md(r.days[r.days.length - 1])} · {r.days.length} 天</span>
          <span className="sp-read">資料讀於 <span className="tabular-nums">{readAtLabel(load.readAt)}</span> · 每 3 秒重讀</span>
        </div>
        <div className="sp-ctls">
          <Seg label="區間" attr="range" action="set-range" items={RANGES} value={range} onPick={pickRange} />
          {range === 'custom' && <div className="sp-dates">
            <div className="sp-field"><label className="sp-ctl-label" htmlFor="sp-from">從</label><input id="sp-from" className="sp-input tabular-nums" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
            <div className="sp-field"><label className="sp-ctl-label" htmlFor="sp-to">到</label><input id="sp-to" className="sp-input tabular-nums" type="date" value={to} aria-invalid={bad || undefined} aria-describedby="sp-date-err" onChange={(e) => setTo(e.target.value)} /></div>
            {bad && <p id="sp-date-err" className="sp-field-err" role="alert">「到」早於「從」：把「到」改成 {md(from)} 或之後。</p>}
          </div>}
          <Seg label="帳號" attr="acc" action="set-account" items={[['all', '全部帳號'], ...accounts.map((a): [string, string] => [a.key, a.name])]} value={acc} onPick={setAcc} />
        </div>
      </section>
      <BlockState load={load} empty={false} emptyText="" rows={2}>
        <Kpis kpi={kpi} range={r.kind} days={r.days.length} note={acc === 'all' ? machine[span] : undefined} />
        <section data-block="spend-chart" className="sp-sec" aria-labelledby="sp-chart-h">
          <div className="sp-sec-head">
            <h2 id="sp-chart-h" className="text-base font-semibold">{TITLE[metric]}</h2>
            <div className="sp-ctls">
              <Seg label="長條高度" attr="metric" items={METRICS} value={metric} onPick={setMetric} />
              <div className="sp-ctl"><label className="sp-ctl-label" htmlFor="sp-dim">分段</label>
                <select id="sp-dim" className="sp-input" value={st.dim} onChange={(e) => setDim(e.target.value as Dim)}>
                  {DIMS.map(([k, t]) => { const no = metric === 'time' && !TIME_DIMS.includes(k); return <option key={k} value={k} disabled={no}>{t}{no ? '（時間沒有可分的）' : ''}</option>; })}
                </select></div>
            </div>
          </div>
          <Legend st={st} metric={metric} accounts={accounts} canRename={Boolean(data?.nonce)} onRename={(a, n) => void rename(a, n)} />
          {said && <p className="sp-said" role="status"><span>{said.text}</span>{said.undo && <Button variant="outline" size="sm" data-action="rename-undo" onClick={undoName}>復原</Button>}</p>}
          <Plot st={st} metric={metric} today={dayOf(now)} />
          <DayTable st={st} metric={metric} />
        </section>
        {/* spend-where */}
      </BlockState>
    </div>
  );
}
```

   `route` 在這個 task 還沒用到（Task 3 讀 `route.parts`）；`tsconfig.json` 沒開 `noUnusedParameters`，`npm run check` 不會為它報錯。

4. In `station-ui/src/components/Spend.css`, write:

```css
/* station-ui/src/components/Spend.css — 花費頁（mockup-F5.html）。dataviz 六色 --sp-1…6，--sp-0 灰給其他、未知帳號與沒有分成分。 */
:root { --sp-1: #2a78d6; --sp-2: #eb6834; --sp-3: #1baf7a; --sp-4: #eda100; --sp-5: #e87ba4; --sp-6: #008300; --sp-0: oklch(0.72 0 0); --sp-warn: oklch(0.5 0.12 70); --sp-warn-mark: oklch(0.72 0.15 75); }
.dark { --sp-1: #3987e5; --sp-2: #d95926; --sp-3: #199e70; --sp-4: #c98500; --sp-5: #d55181; --sp-6: #0ca30c; --sp-0: oklch(0.5 0 0); --sp-warn: oklch(0.82 0.13 80); --sp-warn-mark: oklch(0.78 0.14 75); }
.sp { display: flex; flex-direction: column; gap: 48px; max-inline-size: 88rem; }
.sp-sec, .sp-head, .sp-kpi { display: flex; flex-direction: column; gap: 16px; min-inline-size: 0; }
.sp-sec-head, .sp-title, .sp-ctls, .sp-dates { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 8px 24px; }
.sp-title { align-items: baseline; justify-content: flex-start; }
.sp-sub, .sp-meta, .sp-fig-sub, .sp-note, .sp-ctl-label, .sp-read { font-size: 12px; font-weight: 400; color: var(--muted-foreground); overflow-wrap: anywhere; }
.sp-note { margin: 0; max-inline-size: 75ch; line-height: 1.7; }
.sp-read { margin-inline-start: auto; }
.sp-ctl, .sp-field { display: flex; flex-direction: column; gap: 4px; min-inline-size: 0; }
.sp-seg { display: inline-flex; flex-wrap: wrap; border: 1px solid var(--border); border-radius: 6px; overflow: hidden; max-inline-size: 100%; }
.sp-seg button { min-block-size: 32px; padding: 4px 16px; border: 0; background: transparent; color: var(--muted-foreground); font-size: 13px; cursor: pointer; text-align: start; max-inline-size: 18rem; overflow-wrap: anywhere; transition: background-color 150ms ease-out; }
.sp-seg button + button { border-inline-start: 1px solid var(--border); }
.sp-seg button:hover { background: color-mix(in oklch, var(--muted) 70%, transparent); color: var(--foreground); }
.sp-seg button:active { background: var(--muted); color: var(--sd-muted-ink); }
.sp-seg button[aria-pressed="true"] { background: var(--muted); color: var(--foreground); font-weight: 600; }
.sp-seg button:focus-visible { outline: 2px solid var(--ring); outline-offset: -2px; }
.sp-input { min-block-size: 32px; padding: 4px 8px; border: 1px solid var(--border); border-radius: 6px; background: var(--background); color: var(--foreground); font-size: 13px; }
.sp-input[aria-invalid="true"] { border-color: var(--destructive); }
.sp-field-err { margin: 0; font-size: 12px; color: var(--destructive); }
.sp-figs { margin: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 24px 32px; align-items: end; }
.sp-figs div { display: flex; flex-direction: column; gap: 4px; min-inline-size: 0; }
.sp-figs dt { font-size: 13px; color: var(--muted-foreground); }
.sp-figs dd { margin: 0; font-size: 20px; font-weight: 600; }
.sp-figs .sp-fig-main dd { font-size: 32px; }
.sp-delta { display: inline-flex; align-items: center; gap: 4px; }
.sp-delta svg { inline-size: 18px; block-size: 18px; flex-shrink: 0; }
.sp-delta[data-dir="up"] { color: var(--destructive); }
.sp-delta[data-dir="down"] { color: var(--sd-ok); }
.sp-delta[data-dir="flat"] { color: var(--muted-foreground); }
.sp-legend { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0; padding: 0; list-style: none; font-size: 13px; }
.sp-legend li, .sp-rename, .sp-said { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 8px; min-inline-size: 0; margin: 0; font-size: 13px; }
.sp-op { color: var(--muted-foreground); }
.sp-sw { display: inline-block; inline-size: 10px; block-size: 10px; border-radius: 2px; flex-shrink: 0; }
.sp-key-val, .sp-sum { font-weight: 600; white-space: nowrap; }
.sp-icon-btn { position: relative; display: inline-flex; align-items: center; justify-content: center; inline-size: 24px; block-size: 24px; border-radius: 4px; color: var(--muted-foreground); }
.sp-icon-btn::after { content: ""; position: absolute; inset: -4px 0; }
.sp-icon-btn:hover { background: var(--muted); color: var(--foreground); }
.sp-icon-btn:active { background: var(--accent); }
.sp-icon-btn svg { inline-size: 14px; block-size: 14px; }
.sp-plot { position: relative; block-size: 296px; min-inline-size: 0; }
.sp-plot svg { display: block; inline-size: 100%; block-size: 100%; overflow: visible; }
.sp-grid { stroke: var(--border); }
.sp-axis, .sp-axis-today, .sp-direct { fill: var(--muted-foreground); font-size: 12px; }
.sp-axis-today, .sp-direct { fill: var(--foreground); font-weight: 600; }
.sp-hit { fill: transparent; outline: none; }
.sp-hit.on { fill: color-mix(in oklch, var(--foreground) 5%, transparent); }
.sp-hit:focus-visible { stroke: var(--ring); stroke-width: 2; }
.sp-empty-plot { position: absolute; inset: 0 0 40px 56px; display: flex; align-items: center; justify-content: center; padding: 16px; text-align: center; color: var(--muted-foreground); }
.sp-tip { position: absolute; z-index: 10; inset-block-start: 8px; min-inline-size: 13rem; max-inline-size: 20rem; padding: 8px; border: 1px solid var(--border); border-radius: 6px; background: var(--popover); color: var(--popover-foreground); font-size: 13px; }
.sp-tip-row { display: grid; grid-template-columns: 10px minmax(0, 1fr) auto; align-items: center; gap: 8px; }
.sp-tip-tot { margin-block-start: 4px; padding-block-start: 4px; border-block-start: 1px solid var(--border); font-weight: 600; }
.sp-more { min-inline-size: 0; font-size: 13px; }
.sp-more summary { display: inline-flex; align-items: center; gap: 8px; min-block-size: 32px; cursor: pointer; color: var(--muted-foreground); }
.sp-t { inline-size: 100%; border-collapse: collapse; font-size: 13px; }
.sp-t th, .sp-t td { padding: 8px; border-block-end: 1px solid var(--border); text-align: start; vertical-align: top; font-weight: 400; }
.sp-t thead th { color: var(--muted-foreground); }
.sp-t tfoot th, .sp-t tfoot td { font-weight: 600; }
.sp-num { text-align: end !important; font-variant-numeric: tabular-nums; white-space: nowrap; }
```

5. Run it and watch it pass:

```
cd station-ui && npx vitest run src/components/Spend.test.tsx && npm run check
```

6. Commit:

```
git add station-ui/src/components/Spend.tsx station-ui/src/components/Spend.css station-ui/src/components/Spend.test.tsx
git commit -m "feat: station v2 spend page head, KPI and daily chart (F5)"
```

## Task 3: 錢花在哪 — 成分、最貴的、agent 類型、額度摘要

**Files:**
- Modify: `station-ui/src/components/Spend.tsx` — 加 `Where`、`Kinds`、`TopList`、`Types`、`Quota`，換掉 `{/* spend-where */}`
- Modify: `station-ui/src/components/Spend.css` — 加 `.sp-where`、成分條、名單、額度的樣式
- Read: `station-ui/src/lib/spend.ts` — Task 1 的匯出（見 Interfaces）
- Read: `station-ui/src/lib/route.ts` — `hrefOf`、`StationData`（A 組）
- Read: `assets/station/spend-kinds.js` — 成分說明的原文（`:40-45`）
- Read: `assets/station/spend-panel.js` — 舊的三張表（`:39-76`）
- Read: `assets/station/quota-share.js` — 每 1% 額度的算法（`:68-73`）
- Read: `.fankeel/build/2026-11-17-station-v2/mockup-F5.html` — `spend-where` 四區（`:582-630`）與 `kinds()`、`top()`、`types()`、`quota()`（`:1291-1373`）
- Test: `station-ui/src/components/Spend.test.tsx`

**Flows:** F5

**Interfaces:**
- Consumes: Task 1 的 `KINDS`、`KIND_LABEL`、`UNKNOWN`、`UNSPLIT`、`cents`、`kindsOf`、`opusRate`、`pct`、`pick`、`quotaRows`、`tokShort`、`topOf`、`typesOf`、`usd`、`when` 與型別 `Account`、`Fact`、`Five`、`Kind`、`QuotaRow`；Task 2 的 `Spend` 與測試檔裡的 `DATA`、`draw`、`sums`；A 組的 `hrefOf(page: PageKey, ...parts: string[]): string`、`StationData`
- Produces: DOM：`data-block="spend-where"`、`spend-kinds`、`spend-top`、`spend-types`、`spend-quota`；成分列 `tr[data-kind]`（含 `unsplit`）；最貴的 `data-topby="task|session"`、連結 `data-action="open-task"`（`hrefOf('list') + '?task=' + 名`）與 `open-talk`（`hrefOf('session', id, 'talk')`）；額度列 `li[data-q="none|out|warn|ok"]`，區塊在 `route.parts[0]` 是 `quota7`／`quota5h` 時帶 `data-focus`；三張表的合計格各帶 `data-sum`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test. In `station-ui/src/components/Spend.test.tsx`, append:

```tsx
describe('Spend — where the money went', () => {
  it('every table under the chart closes on the KPI total (圖與 KPI 合計一致)', () => {
    const { container } = draw();
    expect([sums(container).length, [...new Set(sums(container))]]).toEqual([6, ['6.07']]);
    expect(container.querySelector('[data-block="spend-kinds"] [data-kind="unsplit"]')?.textContent).toContain('$0.40');
  });
  it('the top list goes by task or by session, a session opening its conversation', () => {
    const { container } = draw();
    expect(container.querySelector('[data-action="open-task"]')?.getAttribute('href')).toBe('#/list?task=' + encodeURIComponent('甲任務'));
    fireEvent.click(container.querySelector('[data-topby="session"]')!);
    expect(container.querySelector('[data-action="open-talk"]')?.getAttribute('href')).toBe('#/s/aaaaaaaa-1/talk');
  });
  it('quota is a summary per account, a spent one flagged, linking the 7d and 5h routes', () => {
    const q = draw({ route: { page: 'spend', parts: ['quota7'], query: new URLSearchParams() } }).container.querySelector('[data-block="spend-quota"]')!;
    expect([q.getAttribute('data-focus'), q.querySelector('[data-q="out"] .sp-flag')?.textContent]).toEqual(['quota7', '已用完']);
    expect([...q.querySelectorAll('.sp-links a')].map((a) => a.getAttribute('href'))).toEqual(['#/spend/quota7', '#/spend/quota5h']);
  });
});
```

2. Run it and watch it fail:

```
cd station-ui && npx vitest run src/components/Spend.test.tsx
```

   預期：新的三條失敗（找不到 `spend-kinds`、`open-task`、`spend-quota`），Task 2 的六條仍過。

3. Write the minimal implementation. In `station-ui/src/components/Spend.tsx`, replace the `lucide-react` import line and the two import lines from the spend module with:

```tsx
import { Ban, Pencil, TrendingDown, TrendingUp, TriangleAlert } from 'lucide-react';
import { hrefOf } from '@/lib/route';
import type { StationData } from '@/lib/route';
import { accountsOf, cents, factsOf, KIND_LABEL, KINDS, kindsOf, kpiOf, namesOf, namesValue, opusRate, parseNames, pct, pick, quotaRows, rangeOf, stacksOf, TIME_DIMS, tokShort, topOf, typesOf, UNKNOWN, UNSPLIT, usd, val, weekday, when } from '@/lib/spend';
import type { Account, Bar, Dim, Fact, Five, Kind, Kpi, Metric, QuotaRow, RangeKind, Stacks } from '@/lib/spend';
```

4. In `station-ui/src/components/Spend.tsx`, above `export function Spend`, add:

```tsx
const NOTES: [string, string][] = [
  ['cache read', '每回合從頭重讀到目前為止的整段對話：系統提示、工具定義、CLAUDE.md、hook 每回合注入的規則、之前所有訊息與工具結果。單價最低，但等於 context 大小乘回合數，所以常是最大項。'],
  ['cache write 1h', '主對話每回合新增的那段寫進 1 小時快取。離開超過 1 小時、壓縮後換新前綴，整段要重寫。'],
  ['cache write 5m', 'subagent 用 5 分鐘快取；每個 agent 從零開始，系統提示、工具定義、技能與 brief 要整段寫一次。派越多 agent 越高。'],
  ['output', '模型產出：回覆、思考、工具呼叫參數，Write／Edit 的整段檔案內容也算。單價最高，量少。'],
  ['input', '最後一小段沒落在快取的輸入，通常接近 0。'],
];
// 「其餘」與「合計」兩列：各份用 cents() 拆，剩下的分落在「其餘」（有的話），合計格帶 data-sum。
function Foot({ rest, restUsd, total, label, span, at }: { rest: number; restUsd: number; total: number; label: string; span: number; at: number }) {
  return (
    <tfoot>
      {rest > 0 && <tr className="sp-rest"><th scope="row" colSpan={span}>{label}</th><td className="sp-num">{usd(at)}</td><td className="sp-num">{pct(restUsd / total)}</td></tr>}
      <tr><th scope="row" colSpan={span}>合計</th><td className="sp-num" data-sum={total.toFixed(2)}>{usd(total)}</td><td className="sp-num">100%</td></tr>
    </tfoot>
  );
}

function Kinds({ rows, rate, verified }: { rows: Fact[]; rate: Five | null; verified: string }) {
  const k = kindsOf(rows), u = cents([...KINDS.map((x) => k.usd[x]), k.unsplit], k.U), ma = cents([k.main, k.agent], k.U, 1);
  const big = KINDS.reduce((b, x) => (k.usd[x] > k.usd[b] ? x : b), KINDS[0]), keys: string[] = k.unsplit > 0 ? [...KINDS, UNSPLIT] : [...KINDS];
  return (
    <section data-block="spend-kinds" className="sp-sec" aria-labelledby="sp-kinds-h">
      <h2 id="sp-kinds-h" className="text-base font-semibold">錢花在哪種用量 <span className="sp-sub">同一份用量，按 token 數與按錢算</span></h2>
      {k.U > 0 ? <>
        <p className="sp-lead"><b>按錢算，最大的一塊是 {KIND_LABEL[big]}：{pct(k.usd[big] / k.U)}（{usd(k.usd[big])}）。</b>cache read 佔 token 的 {pct(k.T ? k.tok.cacheRead / k.T : 0)}，只佔錢的 {pct(k.usd.cacheRead / k.U)}。</p>
        <dl className="sp-split"><div><dt>主 session</dt><dd className="tabular-nums">{usd(ma[0])}</dd></div><div><dt>agent 與 workflow</dt><dd className="tabular-nums">{usd(ma[1])}</dd></div></dl>
        <div className="sd-scroll"><table className="sp-t">
          <caption className="sr-only">五種用量的單價、token 與花費</caption>
          <thead><tr><th scope="col">成分</th><th scope="col" className="sp-num">Opus 單價</th><th scope="col" className="sp-num">token</th><th scope="col">佔花費</th><th scope="col" className="sp-num">花費</th></tr></thead>
          <tbody>{keys.map((x, i) => {
            const kind = x as Kind, cut = x === UNSPLIT, part = cut ? k.unsplit : k.usd[kind], bg = `var(--sp-${cut ? 0 : i + 1})`;
            return (
              <tr key={x} data-kind={x}>
                <th scope="row"><span className="sp-kind"><i className="sp-sw" style={{ background: bg }} aria-hidden="true" />{cut ? '沒有分成分' : KIND_LABEL[kind]}</span></th>
                <td className="sp-num">{cut || !rate ? <Missing /> : <>${rate[kind].toFixed(2)}<span className="sp-meta">／M · {rate.cacheRead ? Math.round(rate[kind] / rate.cacheRead) : '—'}×</span></>}</td>
                <td className="sp-num">{cut ? <Missing /> : <>{tokShort(k.tok[kind])}<span className="sp-meta"> · {pct(k.T ? k.tok[kind] / k.T : 0)}</span></>}</td>
                <td><span className="sp-bar"><span className="sp-bar-track"><span className="sp-bar-fill" style={{ inlineSize: (part / k.U) * 100 + '%', background: bg }} /></span><span className="sp-num">{pct(part / k.U)}</span></span></td>
                <td className="sp-num">{usd(u[cut ? KINDS.length : i])}</td>
              </tr>
            );
          })}</tbody>
          <tfoot><tr><th scope="row">合計</th><td /><td className="sp-num">{tokShort(k.T)}</td><td className="sp-num">100%</td><td className="sp-num" data-sum={k.U.toFixed(2)}>{usd(k.U)}</td></tr></tfoot>
        </table></div>
      </> : <p className="sp-note">這段期間沒有用量，五種成分都是 0。換一段有 session 跑過的區間。</p>}
      <details className="sp-more"><summary>這五種用量各是什麼</summary>
        <dl className="sp-notes">{NOTES.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
        <p className="sp-note">單價取 lib/prices.js 裡最新的 Opus，價目表 <span className="tabular-nums">{verified}</span>；倍數以 cache read 為 1×。</p>
      </details>
    </section>
  );
}

function TopList({ rows, total, accounts }: { rows: Fact[]; total: number; accounts: Account[] }) {
  const [by, setBy] = useState<'task' | 'session'>('task');
  const list = topOf(rows, by), five = list.slice(0, 5), rest = list.slice(5), restUsd = rest.reduce((n, x) => n + x.usd, 0);
  const u = cents([...five.map((x) => x.usd), restUsd], total, rest.length ? 5 : undefined), nameOf = (key: string) => accounts.find((a) => a.key === key)?.name ?? key;
  return (
    <section data-block="spend-top" className="sp-sec" aria-labelledby="sp-top-h">
      <div className="sp-sec-head"><h2 id="sp-top-h" className="text-base font-semibold">最貴的 5 個</h2>
        <div className="sp-seg" role="group" aria-label="依 task 或依 session 排">{(['task', 'session'] as const).map((k) => <button key={k} type="button" data-topby={k} aria-pressed={by === k} onClick={() => setBy(k)}>{k}</button>)}</div></div>
      <div className="sd-scroll"><table className="sp-t">
        <caption className="sr-only">最貴的 5 個 {by}</caption>
        <thead><tr><th scope="col">{by}</th><th scope="col" className="sp-num">花費</th><th scope="col" className="sp-num">佔比</th></tr></thead>
        <tbody>{five.length ? five.map((x, i) => (
          <tr key={x.key}><td><span className="sp-name">
            <a href={by === 'task' ? hrefOf('list') + '?task=' + encodeURIComponent(x.name) : hrefOf('session', x.id, 'talk')} data-action={by === 'task' ? 'open-task' : 'open-talk'} dir="auto">{x.name}</a>
            <span className="sp-meta">{by === 'task' ? `${x.project || '—'} · ${x.n} 個 session${x.accs.length === 1 ? ' · ' + nameOf(x.accs[0]) : ''}` : `${x.id.slice(0, 8)} · ${x.project || '—'} · ${nameOf(x.accs[0])} · 打開看對話`}</span>
          </span></td><td className="sp-num">{usd(u[i])}</td><td className="sp-num">{pct(total ? x.usd / total : 0)}</td></tr>
        )) : <tr><td colSpan={3}>這段期間沒有花到錢的 {by}。換一段區間，或把帳號切回「全部帳號」。</td></tr>}</tbody>
        <Foot rest={rest.length} restUsd={restUsd} total={total} label={`其餘 ${rest.length} 個 ${by}`} span={1} at={u[5]} />
      </table></div>
    </section>
  );
}

function Types({ rows, total }: { rows: Fact[]; total: number }) {
  const list = typesOf(rows), six = list.slice(0, 6), rest = list.slice(6), restUsd = rest.reduce((n, x) => n + x.usd, 0);
  const u = cents([...six.map((x) => x.usd), restUsd], total, rest.length ? 6 : undefined);
  return (
    <section data-block="spend-types" className="sp-sec" aria-labelledby="sp-types-h">
      <h2 id="sp-types-h" className="text-base font-semibold">依 agent 類型 <span className="sp-sub">主 session 與各類 agent，大的在前</span></h2>
      <div className="sd-scroll"><table className="sp-t">
        <caption className="sr-only">依 agent 類型的花費</caption>
        <thead><tr><th scope="col">類型</th><th scope="col">最大的成分</th><th scope="col" className="sp-num">花費</th><th scope="col" className="sp-num">佔比</th></tr></thead>
        <tbody>{six.length ? six.map((x, i) => <tr key={x.type}><th scope="row"><code dir="auto">{x.type}</code></th><td className="sp-meta">{x.kinds[x.big] > 0 ? KIND_LABEL[x.big] + ' ' + pct(x.kinds[x.big] / x.usd) : <Missing />}</td>
          <td className="sp-num">{usd(u[i])}</td><td className="sp-num">{pct(total ? x.usd / total : 0)}</td></tr>) : <tr><td colSpan={4}>這段期間主 session 與 agent 都沒有花費。</td></tr>}</tbody>
        <Foot rest={rest.length} restUsd={restUsd} total={total} label={`其餘 ${rest.length} 種：${rest.map((x) => x.type).join('、')}`} span={2} at={u[6]} />
      </table></div>
    </section>
  );
}

function line7(q: QuotaRow): string {
  const reset = q.resets ? when(q.resets) + ' 重置' : '重置時間不明';
  if (q.state === 'none') return '還沒有 7d 讀數：這個帳號的 session 跑起來，pane 才會寫。';
  if (q.state === 'out') return `已經用完，${reset}。`;
  return q.state === 'warn' ? `照近 24 小時的速度，${when(q.out!)} 用完，比${reset}早。` : `照近 24 小時的速度，${reset}前用不完。`;
}
// 舊頁的 7d／5h 額度分頁改成這份摘要（mockups.md）；#/spend/quota7、#/spend/quota5h 捲到這裡。
function Quota({ rows, unknown, focus }: { rows: QuotaRow[]; unknown: number; focus: string | null }) {
  useEffect(() => { if (focus) document.getElementById('sp-quota-h')?.scrollIntoView({ block: 'start' }); }, [focus]);
  return (
    <section data-block="spend-quota" className="sp-sec" aria-labelledby="sp-quota-h" data-focus={focus ?? undefined}>
      <h2 id="sp-quota-h" className="text-base font-semibold">額度 <span className="sp-sub">每個帳號 7d 與 5h 的最新讀數</span></h2>
      {focus && <p className="sp-note">{focus === 'quota7' ? '7d' : '5h'} 額度的逐步圖沒有搬到新版；這裡是每個帳號的最新讀數。</p>}
      <ul className="sp-q">
        {rows.map((q) => <li key={q.key} className="sp-q-acc" data-q={q.state}>
          <div className="sp-q-top"><span className="sp-q-name"><span dir="auto">{q.name}</span>
            {q.state === 'out' && <span className="sp-flag sp-flag-out"><Ban aria-hidden="true" />已用完</span>}
            {q.state === 'warn' && <span className="sp-flag sp-flag-warn"><TriangleAlert aria-hidden="true" />會在重置前用完</span>}</span>
            <span className="sp-q-pct tabular-nums">{q.pct7 === null ? <Missing /> : q.pct7 + '%'}<span className="sp-fig-sub"> 7d</span></span></div>
          <div className="sp-meter" role="meter" aria-label={`${q.name} 7d 用量`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={q.pct7 ?? 0}><i style={{ inlineSize: Math.min(100, q.pct7 ?? 0) + '%' }} /></div>
          <p className="sp-q-line">{line7(q)}</p>
          <p className="sp-q-line">{q.last5 ? `5h：最近一個有讀數的窗口在 ${when(q.last5)} 結束` : '5h：還沒有讀數'} · 每 1% 7d 額度約 {q.pp7 === null ? <Missing /> : <span className="tabular-nums">{usd(q.pp7)}</span>} · <code>{q.uuids.join(' / ') || '—'}</code></p>
        </li>)}
        {unknown > 0.005 && <li className="sp-q-acc"><p className="sp-q-line">這段期間 <span className="tabular-nums">{usd(unknown)}</span> 花在沒記到帳號的 session，不在任何一個帳號的額度裡。</p></li>}
        {!rows.length && !(unknown > 0.005) && <li className="sp-q-line">這個帳號沒有額度讀數。</li>}
      </ul>
      <div className="sp-links"><a href={hrefOf('spend', 'quota7')}>看 7d 額度圖</a><a href={hrefOf('spend', 'quota5h')}>看 5h 額度圖</a></div>
    </section>
  );
}

function Where({ rows, total, data, accounts, acc, focus }: { rows: Fact[]; total: number; data: StationData | null; accounts: Account[]; acc: string; focus: string | null }) {
  const unknown = acc === 'all' || acc === UNKNOWN ? rows.filter((f) => f.acc === UNKNOWN).reduce((n, f) => n + f.usd, 0) : 0;
  return (
    <div data-block="spend-where" className="sp-where">
      <Kinds rows={rows} rate={opusRate(data?.prices)} verified={String(data?.pricesVerified ?? '—')} />
      <TopList rows={rows} total={total} accounts={accounts} />
      <Types rows={rows} total={total} />
      <Quota rows={quotaRows(data, accounts).filter((q) => acc === 'all' || q.key === acc)} unknown={unknown} focus={focus} />
    </div>
  );
}
```

5. In `station-ui/src/components/Spend.tsx`, inside `Spend`, replace `{/* spend-where */}` with:

```tsx
        <Where rows={pick(facts, r.days, acc)} total={kpi.total} data={data} accounts={accounts} acc={acc} focus={route.parts[0] === 'quota7' || route.parts[0] === 'quota5h' ? route.parts[0] : null} />
```

6. In `station-ui/src/components/Spend.css`, append:

```css
.sp-where { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: 48px; align-items: start; }
@media (max-width: 1100px) { .sp-where { grid-template-columns: minmax(0, 1fr); } }
.sp-lead { margin: 0; max-inline-size: 65ch; line-height: 1.7; }
.sp-split { margin: 0; display: flex; flex-wrap: wrap; gap: 8px 32px; font-size: 13px; }
.sp-split div, .sp-kind { display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; }
.sp-split dd { margin: 0; font-weight: 600; }
.sp-bar { display: grid; grid-template-columns: minmax(48px, 1fr) 4.5rem; align-items: center; gap: 8px; min-inline-size: 8rem; }
.sp-bar-track, .sp-meter { block-size: 8px; border-radius: 2px; background: var(--muted); overflow: hidden; }
.sp-bar-fill, .sp-meter i { display: block; block-size: 100%; border-radius: 2px; background: var(--foreground); }
.sp-q-acc[data-q="warn"] .sp-meter i { background: var(--sp-warn-mark); }
.sp-q-acc[data-q="out"] .sp-meter i, .sp-flag-out { color: var(--destructive); background: var(--destructive); }
.sp-flag-out { background: none; }
.sp-flag-warn { color: var(--sp-warn); }
.sp-notes { margin: 0; display: grid; grid-template-columns: 9rem minmax(0, 1fr); gap: 8px 16px; }
.sp-notes div { display: contents; }
.sp-notes dd { margin: 0; max-inline-size: 65ch; line-height: 1.7; color: var(--muted-foreground); }
.sp-name { display: flex; flex-direction: column; min-inline-size: 0; }
.sp-name a, .sp-links a { display: inline-flex; align-items: center; min-block-size: 24px; overflow-wrap: anywhere; text-decoration: underline; text-underline-offset: 4px; }
.sp-name a:active, .sp-links a:active { color: var(--sd-muted-ink); }
.sp-rest th, .sp-rest td { color: var(--muted-foreground); }
.sp-q, .sp-q-acc { display: flex; flex-direction: column; gap: 8px; margin: 0; padding: 0; list-style: none; }
.sp-q { gap: 24px; }
.sp-q-top, .sp-links { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 16px; }
.sp-q-name, .sp-flag { display: inline-flex; align-items: center; gap: 8px; font-weight: 600; overflow-wrap: anywhere; }
.sp-q-pct { font-size: 20px; font-weight: 600; white-space: nowrap; }
.sp-q-line { margin: 0; font-size: 13px; line-height: 1.6; color: var(--muted-foreground); }
.sp-flag { font-size: 12px; font-weight: 500; white-space: nowrap; }
.sp-flag svg { inline-size: 14px; block-size: 14px; }
```

7. Run it and watch it pass:

```
cd station-ui && npx vitest run src/components/Spend.test.tsx && npm run check && npm test
```

8. Commit:

```
git add station-ui/src/components/Spend.tsx station-ui/src/components/Spend.css station-ui/src/components/Spend.test.tsx
git commit -m "feat: station v2 spend kinds, top, types and quota summary (F5)"
```

## Coverage

| promise | task |
|---|---|
| F5 \| guest \| 看花費 \| 1 \| nav → spend \| spend (new) \| 30 天圖 \| 圖與 KPI 合計一致 | Task 2（KPI、圖例、數字表的 `data-sum` 相等）、Task 3（成分、最貴的、類型三張表的 `data-sum` 也相等）；facts 與合計的算法在 Task 1 |
| When 月底或額度緊，guest wants to 看 30 天花費與各類別，so that 知道錢花在哪。（spend） | Task 2（30 天圖、依成分／model／類型分段）、Task 3（錢花在哪四區、額度摘要） |
| 每頁 vitest 斷言 flow 表的 `data-action`（answer、compare、clear、open-todo、open-doc、reply、pair、open-gate）存在且按下後狀態變成 done when 那一格。 | Task 2（`set-range` 按下後 KPI 合計跟著變）、Task 3（「圖與 KPI 合計一致」一條斷言六個 `data-sum` 相等）；F5 這一格的 done when 沒有 `data-action`，是合計一致 |
| `station-ui/src/components/<Page>.tsx` ×11（…Spend…）照各自 mockup 新寫一頁，各帶 vitest | Task 2、Task 3（`Spend.tsx`、`Spend.test.tsx`、`Spend.css`） |
