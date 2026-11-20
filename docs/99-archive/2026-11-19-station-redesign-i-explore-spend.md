---
status: current
task: task-20261119T031644
---

# station 回顧 › 探索與花費 Implementation Plan

**Goal:** 回顧頁的兩個子分頁：探索（指標×拆開看×篩選×比較、存成報表、逐站並排）與花費（舊花費頁全部圖＋組成往下點 全部›任務›站›agent），資料來自 `GET /station/review.json`。
**Architecture:** `station-ui/src/lib/review.ts` 放 `ReviewData` 型別、取資料與純函式（期間／版本段篩選、指標×拆分彙總、逐站並排、路線花費、組成各層），H 組的總覽與儀表板也從這裡算。`Explore.tsx` 與改寫後的 `Spend.tsx`（匯出 `SpendTab`，不再匯出 `Spend` 頁）都由 H 的 `station-ui/src/lazy/review.tsx` 引入，進延後載入的 `review.js`，`app.js` 不靜態 import 它們。圖全是手寫 SVG，不加套件。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2、vitest 5.1.0 + @testing-library/react 16.3.3（jsdom 31）、Tailwind 4.3.5、lucide-react 1.72.0（`station-ui/package.json`）。
**Spec:** [2026-11-19-station-redesign-design.md](2026-11-19-station-redesign-design.md)
**Planned at:** cd81a774d

核准的畫面：`.fankeel/build/2026-11-19-station-concepts/review-final.html` 的 f3（探索）與 f4（花費）、`spend.html`（舊花費頁全部圖＋組成）。保留三項舊功能（`.fankeel/build/task-20261119T031644/missing-features.md` 第 8、9、16 列）：session 比較（`Sessions.tsx:176`）→ 探索的逐站並排；哪種做法比較貴（`Sessions.tsx:252`）→ 花費 › 組成 的路線卡；帳號改名（`Spend.tsx:82`）→ 花費 › 每天 的圖例。

## Global Constraints

- 繁體中文的畫面文字；程式碼、識別字、commit 照舊英文。commit 格式符合 profile `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`（`.fankeel/profile.json`）。
- 不加相依套件；`station-ui/package.json` 屬 G 組，這組不改。圖用手寫 SVG（spec §8「回顧圖表各自動態 import」由 H 的延後 bundle 完成）。
- `@` 是 `station-ui/src` 的別名（`station-ui/vite.config.ts` 的 `resolve.alias`）。
- 延後載入：`Explore.tsx`、`Spend.tsx`、`review.ts` 只能被 `station-ui/src/lazy/review.tsx`（H）及它們彼此 import；`app.js` 裡不得出現對它們的靜態 import（index `## 共用介面` 的「延後載入的 bundle」列）。
- 只跑自己的測試：`cd station-ui && npx vitest run src/lib/review.test.ts`（或該 task 的測試檔）與 `npx tsc --noEmit`；全套由 parent 跑 `node scripts/suite.js --fast`。
- 所有 POST 帶 `nonce`（`station-ui/src/lib/fetch.ts:1-2`，`postForm` 的 fields）。帳號改名照舊寫機器 profile 的 `station.accounts`（`Spend.tsx:425-434`）。
- `Spend.test.tsx` 的樣式測試要求：粗指標下手做的控制項 ≥ 44px 且整個 `@media (pointer: coarse)` 寫在同一行（`Spend.test.tsx:347-353`）；`Spend.css` 只用邏輯屬性，不得出現 `top:`、`left:`、`right:`、`bottom:`、`inset:`（`Spend.test.tsx:354-357`）。
- 死 class：build 收尾跑 `node scripts/css-dead.js station-ui/src`，全部 0 dead（`station-ui/src/components/ui/css-dead.test.ts:3`）；`Spend.css` 刪掉的元件，其 class 一起刪。
- 金額一律用 `lib/spend.ts` 的 `usd()`、`pct()`；合計與各份用 `cents()` 收到分（`station-ui/src/lib/spend.ts:37-39,140`）。
- `ReviewTask.priced === false` 的任務 `usd` 為 0，不進任何花費的中位數或平均；`gateWaitMs` 可為 `null`；`metrics[].key` 一律是 `ReviewTask` 上同名的數字欄位；件數是 `tasks.length`；`missing` 是直接顯示的中文標籤（index `ReviewTask` 列）。

## Risks

- `SpendTab` 需要 station-data（帳號、每天 facts、額度、nonce）才能畫舊花費頁的圖與改名 — Task 3 — index「回顧子分頁」列已定成 `SpendTab(p: { data: ReviewData, range, page: PageProps })`，H 傳 `page={p}`；這份計畫照它寫。
- `lib/spend.ts:11` 也匯出一個 `Range`（`{ kind, days, prev }`，舊花費頁的期間）— Task 3 — 改寫後的 `Spend.tsx` 只從 `@/lib/review` import `Range`，從 `@/lib/spend` 的 import 不含 `Range`（唯一用到它的 `Overview` 一起刪掉，`Spend.tsx:15,361`）；別把兩個 import 合到同一個名字。
- `route.ts` 由 D 組改成 `hrefOf(page, id?, tab?)`、`Route = { page: PageKey; id?; tab?; query; legacy: LegacyKey; parts: string[] }`（`legacy`、`parts` 必填，D 計畫 `2026-11-19-station-redesign-d-shell.md:214`）— Task 2、Task 3 — 實作前先開 `station-ui/src/lib/route.ts` 確認 `hrefOf('work', id, 'chat')`、`legacy: LegacyKey | null` 與 `PageKey` 含 `'work'`、`'review'`；D 還沒落地時 tsc 會在 `hrefOf` 報錯，等 D。
- 今天的 `App.tsx:18,35` 靜態 import `Spend` — Task 3 — 刪掉 `Spend` 匯出後，D 的新 `App.tsx` 必須已經不引用它（舊 `#/spend` 由 D 的舊 hash 對照轉到 回顧 › 花費）；Task 3 開工先 grep `from '@/components/Spend'`，除了 H 的 `lazy/review.tsx` 與本組檔以外還有引用就停下回報。
- `Spend.css` 被延後 bundle 引入時，vite lib 模式可能把它輸出成第六個檔（`review.css`）而不進 `app.css` — Task 3 — 寫進 notes 由 D／H 決定把 `Spend.css` 併進 `app.css` 的方式；本組不改 `vite.config.ts`。`Explore.tsx` 只用 Tailwind utility class，不依賴任何 css 檔。
- `ReviewTask` 沒有 model 與每次派工 — Task 2、Task 3 — 探索的「模型」拆分標「未收集」；花費組成第三層只列主 session 與各 agent 類型，每次派工連到 工作 › 派工 分頁，不自己畫。
- `review-final.html` 版本線與期間的共用篩選列屬 H — Task 2、Task 3 — 這組只收 `range` prop，不畫篩選列。

## Task 1: review.ts — 型別、取資料與彙總純函式

**Files:**
- Modify: `station-ui/src/lib/review.ts` — 新檔：`ReviewData` 等型別、`fetchReview`、`cmpVersion`、`inRange`、`prevRange`、`valueOf`、`splittable`、`aggregate`、`groupBy`、`compareTasks`、`routeCost`、`partsOf`、`taskKey`
- Read: `station-ui/src/lib/fetch.ts` — `getJson`、`Got`
- Read: `station-ui/src/lib/sessions.ts` — `ROUTE`（七站順序，`:35`）
- Test: `station-ui/src/lib/review.test.ts`

**Interfaces:**
- Consumes: `getJson<T>(url: string, fetchImpl?: typeof fetch): Promise<Got<T>>`（`lib/fetch.ts`）；`ROUTE: string[]`（`lib/sessions.ts`）
- Produces: `type ReviewStage`、`type ReviewTask`、`type ReviewMetric = { key: string; label: string; agg: 'median' | 'mean' | 'sum'; unit: 'usd' | 'ms' | 'n' }`、`type ReviewData = { tasks: ReviewTask[]; versions: Array<{ version: string; date: number }>; metrics: ReviewMetric[]; missing: string[] }`、`type Range = { from: number; to: number; versions?: [string, string] }`（index 的 `Range`）、`type Split = 'version' | 'tier' | 'route' | 'project' | 'stage' | 'type'`、`type Group = { key: string; value: number | null; n: number; tasks: ReviewTask[] }`、`type RouteCost = { stops: boolean[]; each: number; n: number; pct: number }`、`type CmpRow = { stage: string; usd: Array<number | null>; ms: Array<number | null> }`、`type Part = { key: string; label: string; usd: number; main: number; agent: number }`、`SPLITS: [Split, string][]`、`NONE: string`、`fetchReview(fetchImpl?: typeof fetch): Promise<Got<ReviewData>>`（不帶參數即 index 的 `fetchReview()`）、`cmpVersion(a: string | null, b: string | null): number`、`inRange(tasks: ReviewTask[], range: Range): ReviewTask[]`、`prevRange(r: Range): Range`、`valueOf(t: ReviewTask, key: string): number | null`、`splittable(key: string, split: Split | null): boolean`、`aggregate(values: number[], agg: ReviewMetric['agg']): number | null`、`groupBy(tasks: ReviewTask[], metric: ReviewMetric, split: Split | null): Group[]`、`compareTasks(list: ReviewTask[]): CmpRow[]`、`routeCost(tasks: ReviewTask[]): RouteCost[]`、`partsOf(tasks: ReviewTask[], task?: ReviewTask, stage?: string): Part[]`、`taskKey(t: ReviewTask): string`

**Flows:** none

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. Write the failing test. In `station-ui/src/lib/review.test.ts`, write:

```ts
// station-ui/src/lib/review.test.ts — 回顧資料的純函式：期間與版本段、指標×拆分以任務為單位、逐站並排、路線花費、組成各層。
import { describe, expect, it, vi } from 'vitest';
import { aggregate, cmpVersion, compareTasks, fetchReview, groupBy, inRange, partsOf, prevRange, routeCost, splittable, valueOf } from './review';
import type { ReviewMetric, ReviewTask } from './review';

const H = 36e5, DAY = 864e5, D0 = new Date(2026, 10, 1).getTime();
const st = (stage: string, usd: number, types: Record<string, number> = {}) => {
  const agent = Object.values(types).reduce((a, b) => a + b, 0);
  return { stage, ms: H, usd, mainUsd: usd - agent, agentUsd: agent, types };
};
const task = (name: string, version: string | null, usd: number, day: number, over: Partial<ReviewTask> = {}): ReviewTask => ({
  task: name, project: 'fankeel', tier: 'bounded', route: ['plan', 'build', 'land'], version, started: D0 + day * DAY, ended: D0 + day * DAY + H,
  usd, priced: true, ms: 2 * H, gateWaitMs: null, backs: 0, sessions: ['s-' + name], stages: [st('build', usd / 2, { implementer: usd / 4 }), st('plan', usd / 2)], ...over,
});
const USD: ReviewMetric = { key: 'usd', label: '$/任務', agg: 'median', unit: 'usd' };
const TASKS = [task('甲', '0.245.0', 10, 1), task('乙', '0.245.0', 30, 2), task('丙', '0.246.0', 8, 3), task('丁', null, 0, 4, { priced: false })];
const R = { from: D0, to: D0 + 30 * DAY };

describe('review', () => {
  it('cmpVersion compares part by part and puts null last; inRange keeps the version band inclusive', () => {
    expect([cmpVersion('0.246.0', '0.25.1') > 0, cmpVersion(null, '0.1.0'), cmpVersion('1.0', '1.0.0')]).toEqual([true, 1, 0]);
    expect(inRange(TASKS, { ...R, versions: ['0.246.0', '0.245.0'] }).map((t) => t.task)).toEqual(['甲', '乙', '丙']);
    expect(inRange(TASKS, { from: D0 + 2 * DAY, to: D0 + 3 * DAY }).map((t) => t.task)).toEqual(['乙', '丙']);
    expect(prevRange(R)).toEqual({ from: D0 - 30 * DAY - 1, to: D0 - 1 });
  });
  it('an unpriced task or a null gate wait has no value, so it stays out of the median', () => {
    expect([valueOf(TASKS[3], 'usd'), valueOf(TASKS[0], 'gateWaitMs'), valueOf(TASKS[0], 'backs')]).toEqual([null, null, 0]);
    expect(groupBy(TASKS, USD, null)).toMatchObject([{ key: '全部', value: 10, n: 3 }]);
    expect([aggregate([], 'median'), aggregate([1, 2, 3, 4], 'median'), aggregate([1, 2], 'mean'), aggregate([1, 2], 'sum')]).toEqual([null, 2.5, 1.5, 3]);
  });
  it('by version the newest comes first and an unversioned group goes last', () => {
    const v = groupBy([...TASKS.slice(0, 3), task('戊', null, 5, 5)], USD, 'version');
    expect(v.map((g) => [g.key, g.value, g.n])).toEqual([['0.246.0', 8, 1], ['0.245.0', 20, 2], ['（沒有）', 5, 1]]);
  });
  it('by 站 the stages follow the route; by agent 類型 a task counts once', () => {
    expect(groupBy(TASKS, USD, 'stage').map((g) => [g.key, g.value])).toEqual([['plan', 5], ['build', 5]]);
    expect(groupBy(TASKS, USD, 'type').map((g) => [g.key, g.value, g.n])).toEqual([['implementer', 2.5, 3]]);
    expect([splittable('gateWaitMs', 'stage'), splittable('ms', 'stage'), splittable('ms', 'type'), splittable('backs', 'version')]).toEqual([false, true, false, true]);
  });
  it('compareTasks lays two tasks side by side by stage, a stage one did not run is null', () => {
    const b = task('乙', '0.245.0', 30, 2, { stages: [st('build', 30)] });
    expect(compareTasks([TASKS[0], b])).toEqual([{ stage: 'plan', usd: [5, null], ms: [H, null] }, { stage: 'build', usd: [5, 30], ms: [H, H] }]);
  });
  it('routeCost groups landed tasks by the stops they went through, the median per task', () => {
    expect(routeCost([...TASKS, task('己', '0.246.0', 99, 6, { ended: null })])).toEqual([{ stops: [false, false, true, true, false, false, true], each: 10, n: 3, pct: 100 }]);
  });
  it('partsOf drills 全部 › 任務 › 站 › agent', () => {
    expect(partsOf(TASKS).map((p) => [p.label, p.usd, p.agent])).toEqual([['乙', 30, 7.5], ['甲', 10, 2.5], ['丙', 8, 2]]);
    expect(partsOf(TASKS, TASKS[0]).map((p) => p.label)).toEqual(['plan', 'build']);
    expect(partsOf(TASKS, TASKS[0], 'build').map((p) => [p.label, p.usd])).toEqual([['主 session', 2.5], ['implementer', 2.5]]);
  });
  it('fetchReview reads /station/review.json', async () => {
    const f = vi.fn(async (_url: string) => ({ ok: true, status: 200, text: async () => '{"tasks":[],"versions":[],"metrics":[],"missing":[]}' }) as unknown as Response);
    expect(await fetchReview(f as unknown as typeof fetch)).toEqual({ ok: true, data: { tasks: [], versions: [], metrics: [], missing: [] } });
    expect(f.mock.calls[0][0]).toBe('/station/review.json');
  });
});
```

2. Run it and watch it fail:

```
cd station-ui && npx vitest run src/lib/review.test.ts
```

Expected: fails, the review module does not exist yet.

3. Write the implementation. In `station-ui/src/lib/review.ts`, write:

```ts
// station-ui/src/lib/review.ts — 回顧頁的資料：GET /station/review.json（lib/review.js reviewData）的型別、期間與版本段篩選、指標×拆分彙總。
// 探索、花費（I 組）與總覽、儀表板（H 組）都從這裡算：同一指標全頁一種算法（metrics[].agg），以任務為單位（同任務多個 session 已在 lib/review.js 合成一筆）。
import { getJson } from '@/lib/fetch';
import type { Got } from '@/lib/fetch';
import { ROUTE } from '@/lib/sessions';

export type ReviewStage = { stage: string; ms: number; usd: number; mainUsd: number; agentUsd: number; types: Record<string, number> };
export type ReviewTask = { task: string; project: string; tier: string | null; route: string[]; version: string | null; started: number; ended: number | null;
  usd: number; priced: boolean; ms: number; gateWaitMs: number | null; backs: number; sessions: string[]; stages: ReviewStage[] };
export type ReviewMetric = { key: string; label: string; agg: 'median' | 'mean' | 'sum'; unit: 'usd' | 'ms' | 'n' };
export type ReviewData = { tasks: ReviewTask[]; versions: Array<{ version: string; date: number }>; metrics: ReviewMetric[]; missing: string[] };
export type Range = { from: number; to: number; versions?: [string, string] };
export type Split = 'version' | 'tier' | 'route' | 'project' | 'stage' | 'type';
export type Group = { key: string; value: number | null; n: number; tasks: ReviewTask[] };
export type RouteCost = { stops: boolean[]; each: number; n: number; pct: number };
export type CmpRow = { stage: string; usd: Array<number | null>; ms: Array<number | null> };
export type Part = { key: string; label: string; usd: number; main: number; agent: number };

export const SPLITS: [Split, string][] = [['version', '版本'], ['tier', '類別'], ['route', '路線'], ['project', '專案'], ['stage', '站'], ['type', 'agent 類型']];
export const NONE = '（沒有）';
const MONEY = new Set(['usd', 'mainUsd', 'agentUsd']);
const STAGE_KEY: Record<string, 'usd' | 'ms' | 'mainUsd' | 'agentUsd'> = { usd: 'usd', ms: 'ms', mainUsd: 'mainUsd', agentUsd: 'agentUsd' };
const rank = (s: string) => { const i = ROUTE.indexOf(s); return i < 0 ? ROUTE.length : i; };
const byRoute = (a: string, b: string) => rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0);
const sumOf = (t: ReviewTask, f: 'mainUsd' | 'agentUsd') => t.stages.reduce((n, s) => n + s[f], 0);
export const taskKey = (t: ReviewTask) => t.project + '\u0000' + t.task + '\u0000' + t.started;

export function fetchReview(fetchImpl?: typeof fetch): Promise<Got<ReviewData>> { return getJson<ReviewData>('/station/review.json', fetchImpl); }

/** 0.246.0 對 0.25.1：逐段比數字；null（沒有版本）排最後。 */
export function cmpVersion(a: string | null, b: string | null): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; }
  return 0;
}
/** 期間看 started（兩端都含）；有版本段時只留版本在兩端之間（含）的，順序不拘。 */
export function inRange(tasks: ReviewTask[], range: Range): ReviewTask[] {
  const [lo, hi] = range.versions ? [...range.versions].sort(cmpVersion) : [null, null];
  return tasks.filter((t) => t.started >= range.from && t.started <= range.to && (lo === null || (t.version !== null && cmpVersion(t.version, lo) >= 0 && cmpVersion(t.version, hi) <= 0)));
}
/** 前一段同樣長度，緊接在 from 之前；版本段不帶過去。 */
export function prevRange(r: Range): Range { const span = r.to - r.from; return { from: r.from - span - 1, to: r.from - 1 }; }
/** 一筆任務的指標值：同名數字欄位；mainUsd／agentUsd 由各站加總；沒量到花費（priced false）的花費類指標與 null 都回 null。 */
export function valueOf(t: ReviewTask, key: string): number | null {
  if (MONEY.has(key) && !t.priced) return null;
  if (key === 'mainUsd' || key === 'agentUsd') return sumOf(t, key);
  const v = (t as unknown as Record<string, unknown>)[key];
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}
/** 站只拆得開花費與耗時；agent 類型只拆得開花費。 */
export function splittable(key: string, split: Split | null): boolean {
  if (split === 'stage') return key in STAGE_KEY;
  if (split === 'type') return key === 'usd' || key === 'agentUsd';
  return true;
}
export function aggregate(values: number[], agg: ReviewMetric['agg']): number | null {
  if (!values.length) return null;
  const sum = values.reduce((a, b) => a + b, 0);
  if (agg === 'sum') return sum;
  if (agg === 'mean') return sum / values.length;
  const s = [...values].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
const keyOf = (t: ReviewTask, split: Split): string =>
  split === 'version' ? t.version ?? NONE : split === 'tier' ? t.tier ?? NONE : split === 'project' ? t.project || NONE : t.route.join('→') || NONE;
/** 指標×拆分：每組一個值（metric.agg，以任務為單位：同任務在一組裡先加總）、件數與背後的任務。split 為 null 是一組「全部」。
 *  版本新到舊、沒有版本的最後；站照路線順序；其餘值大的在前。 */
export function groupBy(tasks: ReviewTask[], metric: ReviewMetric, split: Split | null): Group[] {
  const by = new Map<string, Map<ReviewTask, number>>();
  const put = (k: string, t: ReviewTask, v: number | null) => { if (v === null) return; const m = by.get(k) ?? new Map<ReviewTask, number>(); m.set(t, (m.get(t) ?? 0) + v); by.set(k, m); };
  for (const t of tasks) {
    if (split === 'stage') { const f = STAGE_KEY[metric.key]; if (f && (t.priced || !MONEY.has(f))) for (const s of t.stages) put(s.stage, t, s[f]); }
    else if (split === 'type') { if (splittable(metric.key, 'type') && t.priced) for (const s of t.stages) for (const [ty, v] of Object.entries(s.types)) put(ty, t, v); }
    else put(split ? keyOf(t, split) : '全部', t, valueOf(t, metric.key));
  }
  const out: Group[] = [...by].map(([key, m]) => ({ key, value: aggregate([...m.values()], metric.agg), n: m.size, tasks: [...m.keys()] }));
  if (split === 'version') return out.sort((a, b) => (a.key === NONE ? 1 : b.key === NONE ? -1 : cmpVersion(b.key, a.key)));
  if (split === 'stage') return out.sort((a, b) => byRoute(a.key, b.key));
  return out.sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
}
/** 2–3 件任務逐站並排（舊 Sessions 比較，Sessions.tsx:176）：站照路線順序，沒走的站是 null。 */
export function compareTasks(list: ReviewTask[]): CmpRow[] {
  const names = [...new Set(list.flatMap((t) => t.stages.map((s) => s.stage)))].sort(byRoute);
  const at = (t: ReviewTask, stage: string) => t.stages.find((s) => s.stage === stage);
  return names.map((stage) => ({ stage, usd: list.map((t) => at(t, stage)?.usd ?? null), ms: list.map((t) => at(t, stage)?.ms ?? null) }));
}
/** 哪種做法比較貴（Sessions.tsx:252 搬來）：走到 land 而且量到花費的任務，按走過哪幾站分組，每件花費取中位，貴的在前。 */
export function routeCost(tasks: ReviewTask[]): RouteCost[] {
  const by = new Map<string, number[]>();
  for (const t of tasks) {
    if (t.ended === null || !t.priced || !t.route.includes('land')) continue;
    const k = ROUTE.map((g) => (t.route.includes(g) ? '1' : '0')).join('');
    by.set(k, [...(by.get(k) ?? []), t.usd]);
  }
  const rows = [...by].map(([k, v]) => ({ stops: [...k].map((c) => c === '1'), each: aggregate(v, 'median') ?? 0, n: v.length, pct: 0 }));
  const top = Math.max(0, ...rows.map((r) => r.each));
  return rows.map((r) => ({ ...r, pct: top > 0 ? Math.max(1, Math.round((r.each / top) * 100)) : 0 })).sort((a, b) => b.each - a.each || b.n - a.n);
}
/** 組成往下點：沒給 task 是每件任務（大的在前）；給 task 是它的各站（路線順序）；再給 stage 是主 session 與各 agent 類型。 */
export function partsOf(tasks: ReviewTask[], task?: ReviewTask, stage?: string): Part[] {
  if (!task) return tasks.filter((t) => t.priced && t.usd > 0.005).map((t) => ({ key: taskKey(t), label: t.task, usd: t.usd, main: sumOf(t, 'mainUsd'), agent: sumOf(t, 'agentUsd') })).sort((a, b) => b.usd - a.usd);
  if (stage === undefined) return task.stages.map((s) => ({ key: s.stage, label: s.stage, usd: s.usd, main: s.mainUsd, agent: s.agentUsd })).sort((a, b) => byRoute(a.key, b.key));
  const s = task.stages.find((x) => x.stage === stage);
  if (!s) return [];
  return [{ key: '\u0000main', label: '主 session', usd: s.mainUsd, main: s.mainUsd, agent: 0 },
    ...Object.entries(s.types).map(([k, v]) => ({ key: k, label: k, usd: v, main: 0, agent: v })).sort((a, b) => b.usd - a.usd)];
}
```

4. Run it and watch it pass:

```
cd station-ui && npx vitest run src/lib/review.test.ts && npx tsc --noEmit
```

Expected: 8 passed; tsc prints nothing for `src/lib/review.ts`.

5. Commit: `git add station-ui/src/lib/review.ts station-ui/src/lib/review.test.ts && git commit -m "feat(station): review data helpers for 回顧"`.

## Task 2: Explore.tsx — 回顧 › 探索

**Files:**
- Modify: `station-ui/src/components/Explore.tsx` — 新檔：`Explore`、`fmt`、`PRESETS`、`STORE`、`Query`
- Read: `station-ui/src/lib/route.ts` — `hrefOf(page, id?, tab?)`（D 組的形狀）
- Read: `station-ui/src/lib/spend.ts` — `usd`
- Read: `station-ui/src/components/ui/button.tsx` — `Button` 的 `variant`、`size`
- Test: `station-ui/src/components/Explore.test.tsx`

**Interfaces:**
- Consumes: `NONE`、`SPLITS`、`compareTasks`、`groupBy`、`inRange`、`prevRange`、`splittable`、`valueOf` 與型別 `Group`、`Range`、`ReviewData`、`ReviewMetric`、`ReviewTask`、`Split`（Task 1 `station-ui/src/lib/review.ts`）；`hrefOf('work', id: string): string`（D）；`usd(x: number): string`（`lib/spend.ts`）
- Produces: `export function Explore(p: { data: ReviewData; range: Range }): JSX.Element`；`export const STORE = 'fk.review.reports'`；`export type Query`；`export const PRESETS: Query[]`；`export function fmt(m: ReviewMetric, v: number | null): string`

**Flows:** none

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. Write the failing test. In `station-ui/src/components/Explore.test.tsx`, write:

```tsx
// station-ui/src/components/Explore.test.tsx — 回顧 › 探索（review-final.html f3）：指標×拆開看、未收集、前一期、抽屜與逐站並排、存成報表。
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Explore, STORE } from './Explore';
import type { ReviewData, ReviewTask } from '@/lib/review';

const H = 36e5, DAY = 864e5, D0 = new Date(2026, 10, 1).getTime();
const st = (stage: string, usd: number, impl = 0) => ({ stage, ms: H, usd, mainUsd: usd - impl, agentUsd: impl, types: impl ? { implementer: impl } : {} });
const task = (name: string, version: string, usd: number, day: number): ReviewTask => ({ task: name, project: 'fankeel', tier: 'bounded', route: ['plan', 'build', 'land'], version,
  started: D0 + day * DAY, ended: D0 + day * DAY + H, usd, priced: true, ms: 2 * H, gateWaitMs: H, backs: 0, sessions: ['s-' + name], stages: [st('plan', usd / 2), st('build', usd / 2, usd / 4)] });
const DATA: ReviewData = {
  tasks: [task('甲', '0.245.0', 10, 1), task('乙', '0.245.0', 30, 2), task('丙', '0.246.0', 8, 3), task('戊', '0.245.0', 4, -5)],
  versions: [{ version: '0.245.0', date: D0 }, { version: '0.246.0', date: D0 + 3 * DAY }],
  metrics: [{ key: 'usd', label: '$/任務', agg: 'median', unit: 'usd' }, { key: 'gateWaitMs', label: 'gate 等待', agg: 'median', unit: 'ms' }],
  missing: ['改檔數'],
};
const RANGE = { from: D0, to: D0 + 30 * DAY };
const rows = (c: HTMLElement) => [...c.querySelectorAll('[data-block="q-table"] tbody tr')].map((tr) => [...tr.children].map((td) => td.textContent));
beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('Explore', () => {
  it('opens on the first metric by version: one row per version, its median and n, newest first; 未收集 cannot be picked', () => {
    const { container } = render(<Explore data={DATA} range={RANGE} />);
    expect(rows(container)).toEqual([['0.246.0', '$8.00', '1'], ['0.245.0', '$20.00', '2']]);
    const off = container.querySelector('button[disabled][title^="session 紀錄"]');
    expect(off?.textContent).toContain('改檔數');
  });
  it('gate 等待 cannot be split by 站 or agent 類型', () => {
    const { container } = render(<Explore data={DATA} range={RANGE} />);
    fireEvent.click(container.querySelector('[data-action="set-metric"][data-v="gateWaitMs"]')!);
    const chip = (v: string) => (container.querySelector(`[aria-label="拆開看"] [data-v="${v}"]`) as HTMLButtonElement).disabled;
    expect([chip('stage'), chip('type'), chip('tier')]).toEqual([true, true, false]);
    expect(rows(container)[0]).toEqual(['0.246.0', '1.0 時', '1']);
  });
  it('前一期 adds the range before as a column', () => {
    const { container } = render(<Explore data={DATA} range={RANGE} />);
    fireEvent.click(container.querySelector('[aria-label="比較"] [data-v="prev"]')!);
    expect(rows(container)).toEqual([['0.246.0', '$8.00', '—', '1'], ['0.245.0', '$20.00', '$4.00', '2']]);
  });
  it('a bar opens the tasks behind it, dearest first; ticking two lays them side by side by stage', () => {
    const { container } = render(<Explore data={DATA} range={RANGE} />);
    fireEvent.click(container.querySelector('rect[data-g="0.245.0"]')!);
    const drill = container.querySelector('[data-block="q-drill"]')!;
    expect([...drill.querySelectorAll('li a')].map((a) => a.textContent)).toEqual(['乙', '甲']);
    for (const box of drill.querySelectorAll('input[type="checkbox"]')) fireEvent.click(box);
    const cmp = container.querySelector('[data-block="q-compare"] tbody')!;
    expect([...cmp.querySelectorAll('th')].map((th) => th.textContent)).toEqual(['plan', 'build', '合計']);
  });
  it('存成報表 keeps the query in localStorage, and a preset switches the split', () => {
    const { container } = render(<Explore data={DATA} range={RANGE} />);
    fireEvent.change(container.querySelector('#q-name')!, { target: { value: '我的' } });
    fireEvent.click(container.querySelector('[data-action="save-report"]')!);
    expect(JSON.parse(localStorage.getItem(STORE)!)[0]).toMatchObject({ name: '我的', metric: 'usd', split: 'version' });
    fireEvent.click(screen.getByRole('button', { name: '哪種 agent 最貴' }));
    expect(rows(container)).toEqual([['implementer', '$2.50', '3']]);
  });
});
```

2. Run it and watch it fail:

```
cd station-ui && npx vitest run src/components/Explore.test.tsx
```

Expected: fails, the Explore module does not exist yet.

3. Write the implementation. In `station-ui/src/components/Explore.tsx`, write:

```tsx
// station-ui/src/components/Explore.tsx — 回顧 › 探索（review-final.html f3）：左邊組查詢（指標、拆開看、篩選、比較），右邊手寫 SVG 圖與結果表；
// 點一組開抽屜看背後的任務，勾 2–3 件逐站並排（舊 Sessions 比較，Sessions.tsx:176）；查詢存成報表（localStorage fk.review.reports）。
// 只由 H 的 lazy/review.tsx 引入，進延後載入的 review.js。
import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import { ChartColumn, ChartLine, Save, Table2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { hrefOf } from '@/lib/route';
import { usd } from '@/lib/spend';
import { NONE, SPLITS, compareTasks, groupBy, inRange, prevRange, splittable, valueOf } from '@/lib/review';
import type { Group, Range, ReviewData, ReviewMetric, ReviewTask, Split } from '@/lib/review';

type Cmp = 'none' | 'prev' | 'ab';
type Chart = 'bar' | 'line' | 'table';
export type Query = { name: string; metric: string; split: Split | null; project: string; tier: string; done: boolean; cmp: Cmp; a: string; b: string; chart: Chart };
export const STORE = 'fk.review.reports';
const BASE = { project: '', tier: '', done: true, cmp: 'none' as Cmp, a: '', b: '', chart: 'bar' as Chart };
export const PRESETS: Query[] = [{ ...BASE, name: '版本對花費', metric: 'usd', split: 'version' }, { ...BASE, name: '哪種 agent 最貴', metric: 'usd', split: 'type' }, { ...BASE, name: '各類別耗時', metric: 'ms', split: 'tier' }];
const AGG = { median: '每件中位數', mean: '每件平均', sum: '合計' } as const;
const CHARTS: [Chart, string, typeof ChartColumn][] = [['bar', '長條', ChartColumn], ['line', '折線', ChartLine], ['table', '只看表', Table2]];
const CMPS: [Cmp, string][] = [['none', '不比'], ['prev', '前一期'], ['ab', 'A 對 B']];
const SEL = 'rounded-md border bg-background px-2 py-1 text-[13px]';
const OPT = 'min-h-9 px-3 text-[13px] aria-pressed:bg-muted aria-pressed:font-semibold disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-foreground';
const C1 = 'var(--sp-1, #2a78d6)', C0 = 'var(--sp-0, #999)';

export function fmt(m: ReviewMetric, v: number | null): string {
  if (v === null) return '—';
  if (m.unit === 'usd') return usd(v);
  if (m.unit === 'ms') return v >= 36e5 ? (v / 36e5).toFixed(1) + ' 時' : Math.round(v / 6e4) + ' 分';
  return String(Math.round(v * 10) / 10);
}
function saved(): Query[] { try { const v: unknown = JSON.parse(localStorage.getItem(STORE) ?? '[]'); return Array.isArray(v) ? (v as Query[]) : []; } catch { return []; } }

function Pill<T extends string>({ label, items, value, onPick, off }: { label: string; items: [T, string][]; value: T; onPick(v: T): void; off?(v: T): boolean }) {
  return <div role="group" aria-label={label} className="inline-flex flex-wrap rounded-md border">{items.map(([k, t]) => <button key={k} type="button" data-v={k} aria-pressed={k === value} disabled={off?.(k)} className={OPT} onClick={() => onPick(k)}>{t}</button>)}</div>;
}

function Plot({ rows, prev, m, chart, onPick }: { rows: Group[]; prev: Map<string, number | null> | null; m: ReviewMetric; chart: Chart; onPick(k: string): void }) {
  const W = 720, H = 240, L = 64, T = 16, B = 40, ih = H - T - B, band = (W - L) / Math.max(rows.length, 1);
  const max = Math.max(0, ...rows.map((g) => g.value ?? 0), ...[...(prev?.values() ?? [])].map((v) => v ?? 0)) || 1;
  const y = (v: number) => T + ih - (v / max) * ih, cx = (i: number) => L + band * i + band / 2;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="group" aria-label={`${m.label}，${AGG[m.agg]}，一組一個；Enter 開背後的任務`}>
      {[0, 0.5, 1].map((f) => <g key={f}><line x1={L} x2={W} y1={y(max * f)} y2={y(max * f)} stroke="var(--border)" /><text x={L - 8} y={y(max * f) + 4} textAnchor="end" fontSize={12} fill="var(--muted-foreground)">{fmt(m, max * f)}</text></g>)}
      {chart === 'line' && <polyline fill="none" stroke={C1} strokeWidth={2} points={rows.map((g, i) => `${cx(i)},${y(g.value ?? 0)}`).join(' ')} />}
      {rows.map((g, i) => {
        const v = g.value ?? 0, was = prev?.get(g.key) ?? null, w = band * (was !== null ? 0.3 : 0.5);
        const hit = { 'data-g': g.key, tabIndex: 0, role: 'button', 'aria-label': `${g.key}：${fmt(m, g.value)}，${g.n} 件`, className: 'cursor-pointer focus-visible:outline-2 focus-visible:outline-foreground',
          onClick: () => onPick(g.key), onKeyDown: (e: KeyboardEvent<SVGElement>) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(g.key); } } };
        return (
          <g key={g.key}>
            {chart === 'bar' && was !== null && <rect x={cx(i) - w} y={y(was)} width={w - 2} height={T + ih - y(was)} fill={C0}><title>前一期 {fmt(m, was)}</title></rect>}
            {chart === 'bar' ? <rect {...hit} x={was !== null ? cx(i) : cx(i) - w / 2} y={y(v)} width={w} height={T + ih - y(v)} fill={C1} /> : <circle {...hit} cx={cx(i)} cy={y(v)} r={6} fill={C1} />}
            <text x={cx(i)} y={H - 16} textAnchor="middle" fontSize={12} fill="var(--muted-foreground)">{g.key}</text>
          </g>
        );
      })}
    </svg>
  );
}

function Results({ rows, prev, m, onPick }: { rows: Group[]; prev: Map<string, number | null> | null; m: ReviewMetric; onPick(k: string): void }) {
  const td = 'p-2 text-end tabular-nums';
  return (
    <table data-block="q-table" className="w-full text-[13px]"><caption className="sr-only">結果表：每組的值、前一期與件數</caption>
      <thead><tr className="text-muted-foreground"><th scope="col" className="p-2 text-start">組</th><th scope="col" className="p-2 text-end">{m.label}（{AGG[m.agg]}）</th>{prev && <th scope="col" className="p-2 text-end">前一期</th>}<th scope="col" className="p-2 text-end">件</th></tr></thead>
      <tbody>{rows.map((g) => <tr key={g.key} data-g={g.key} className="border-b">
        <th scope="row" className="p-2 text-start font-normal"><button type="button" data-action="open-drill" className="underline underline-offset-4" dir="auto" onClick={() => onPick(g.key)}>{g.key}</button></th>
        <td className={td}>{fmt(m, g.value)}</td>{prev && <td className={td}>{fmt(m, prev.get(g.key) ?? null)}</td>}<td className={td}>{g.n}</td></tr>)}</tbody>
    </table>
  );
}

function Drawer({ g, m, picked, onTick, onClose }: { g: Group; m: ReviewMetric; picked: ReviewTask[]; onTick(t: ReviewTask): void; onClose(): void }) {
  const list = [...g.tasks].sort((a, b) => (valueOf(b, m.key) ?? 0) - (valueOf(a, m.key) ?? 0));
  return (
    <aside data-block="q-drill" aria-label="背後的任務" className="flex flex-col gap-2 border-s ps-4">
      <div className="flex items-center gap-2"><h3 className="flex-1 text-sm font-semibold" dir="auto">{g.key} · {g.n} 件</h3><Button variant="ghost" size="icon" aria-label="關掉" data-action="close-drill" onClick={onClose}><X aria-hidden="true" /></Button></div>
      <p className="text-xs text-muted-foreground">勾 2–3 件逐站並排</p>
      <ol className="flex flex-col">{list.map((t) => { const on = picked.includes(t); return (
        <li key={t.task + t.started} className="flex min-h-9 items-center gap-2 border-b text-[13px]">
          <input type="checkbox" aria-label={`比較「${t.task}」`} checked={on} disabled={!on && picked.length >= 3} onChange={() => onTick(t)} />
          {t.sessions[0] ? <a href={hrefOf('work', t.sessions[0])} dir="auto" title={t.task} className="min-w-0 flex-1 truncate underline underline-offset-4">{t.task}</a> : <span dir="auto" className="min-w-0 flex-1 truncate">{t.task}</span>}
          <span className="tabular-nums">{fmt(m, valueOf(t, m.key))}</span></li>); })}</ol>
    </aside>
  );
}

function Compare({ list, onClear }: { list: ReviewTask[]; onClear(): void }) {
  const mins = (v: number | null) => (v === null ? '—' : Math.round(v / 6e4) + ' 分'), td = 'p-2 text-end tabular-nums';
  return (
    <section data-block="q-compare" aria-label="逐站並排" className="flex flex-col gap-2">
      <div className="flex items-center gap-2"><h3 className="text-sm font-semibold">逐站並排 {list.length} 件</h3><Button variant="outline" size="sm" data-action="compare-clear" onClick={onClear}>清掉</Button></div>
      <div className="overflow-x-auto"><table className="w-full text-[13px]"><caption className="sr-only">每一站的花費與耗時，每件一欄</caption>
        <thead><tr><th scope="col" className="p-2 text-start">站</th>{list.map((t) => <th key={t.task + t.started} scope="col" className="p-2 text-end" dir="auto">{t.task}</th>)}</tr></thead>
        <tbody>{compareTasks(list).map((r) => <tr key={r.stage} className="border-b"><th scope="row" className="p-2 text-start font-normal">{r.stage}</th>{r.usd.map((u, i) => <td key={i} className={td}>{u === null ? '—' : `${usd(u)} · ${mins(r.ms[i])}`}</td>)}</tr>)}
          <tr><th scope="row" className="p-2 text-start">合計</th>{list.map((t) => <td key={t.task + t.started} className={td + ' font-semibold'}>{t.priced ? usd(t.usd) : '—'} · {mins(t.ms)}</td>)}</tr></tbody></table></div>
    </section>
  );
}

export function Explore({ data, range }: { data: ReviewData; range: Range }) {
  const [q, setQ] = useState<Query>({ ...BASE, name: '未命名查詢', metric: data.metrics[0]?.key ?? 'usd', split: 'version' });
  const [reports, setReports] = useState<Query[]>(() => [...PRESETS, ...saved()]);
  const [open, setOpen] = useState<string | null>(null);
  const [picked, setPicked] = useState<ReviewTask[]>([]);
  const m = data.metrics.find((x) => x.key === q.metric) ?? data.metrics[0];
  if (!m) return <p className="text-sm text-muted-foreground">review.json 沒有任何指標。</p>;
  const set = (over: Partial<Query>) => { setQ((p) => ({ ...p, ...over })); setOpen(null); };
  const keep = (ts: ReviewTask[]) => ts.filter((t) => (!q.project || t.project === q.project) && (!q.tier || (t.tier ?? NONE) === q.tier) && (!q.done || t.ended !== null));
  const all = groupBy(keep(inRange(data.tasks, range)), m, q.split);
  const rows = q.cmp === 'ab' && q.split ? all.filter((g) => g.key === q.a || g.key === q.b) : all;
  const prev = q.cmp === 'prev' ? new Map(groupBy(keep(inRange(data.tasks, prevRange(range))), m, q.split).map((g) => [g.key, g.value])) : null;
  const g = open === null ? null : rows.find((x) => x.key === open) ?? null;
  const projects = [...new Set(data.tasks.map((t) => t.project).filter(Boolean))].sort(), tiers = [...new Set(data.tasks.map((t) => t.tier ?? NONE))].sort();
  const save = () => { const mine = [...saved().filter((r) => r.name !== q.name), q]; localStorage.setItem(STORE, JSON.stringify(mine)); setReports([...PRESETS, ...mine]); };
  const tick = (t: ReviewTask) => setPicked((p) => (p.includes(t) ? p.filter((x) => x !== t) : p.length < 3 ? [...p, t] : p));
  const load = (r: Query) => { setQ(data.metrics.some((x) => x.key === r.metric) ? r : { ...r, metric: m.key }); setOpen(null); setPicked([]); };
  return (
    <div data-block="explore" className="grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside data-block="q-builder" aria-label="查詢" className="flex flex-col gap-4 text-[13px]">
        <section><h3 className="mb-2 font-semibold">指標</h3><div className="flex flex-col">
          {data.metrics.map((x) => <button key={x.key} type="button" data-action="set-metric" data-v={x.key} aria-pressed={x.key === m.key} title={`${x.label}：${AGG[x.agg]}`} className={OPT + ' rounded-md text-start'}
            onClick={() => set({ metric: x.key, split: splittable(x.key, q.split) ? q.split : null })}>{x.label}</button>)}
          {data.missing.map((x) => <button key={x} type="button" disabled title="session 紀錄沒有這個欄位，等量測補上才能選" className={OPT + ' text-start'}>{x} <em className="text-xs not-italic">未收集</em></button>)}
        </div></section>
        <section className="flex flex-col gap-2"><h3 className="font-semibold">拆開看</h3>
          <Pill<Split | 'all'> label="拆開看" items={[['all', '不拆'], ...SPLITS]} value={q.split ?? 'all'} off={(k) => k !== 'all' && !splittable(m.key, k)} onPick={(k) => set({ split: k === 'all' ? null : k, cmp: 'none', a: '', b: '' })} />
          <p className="text-xs text-muted-foreground">模型 <em className="not-italic">未收集</em></p></section>
        <section className="flex flex-col gap-2"><h3 className="font-semibold">篩選</h3>
          <label className="flex items-center gap-2">專案<select className={SEL} data-action="set-project" value={q.project} onChange={(e) => set({ project: e.target.value })}><option value="">全部</option>{projects.map((p) => <option key={p}>{p}</option>)}</select></label>
          <label className="flex items-center gap-2">類別<select className={SEL} data-action="set-tier" value={q.tier} onChange={(e) => set({ tier: e.target.value })}><option value="">全部</option>{tiers.map((t) => <option key={t}>{t}</option>)}</select></label>
          <Pill<'done' | 'all'> label="任務" items={[['done', '走完的'], ['all', '全部']]} value={q.done ? 'done' : 'all'} onPick={(k) => set({ done: k === 'done' })} /></section>
        <section className="flex flex-col gap-2"><h3 className="font-semibold">比較</h3>
          <Pill<Cmp> label="比較" items={CMPS} value={q.cmp} off={(k) => k === 'ab' && (!q.split || all.length < 2)} onPick={(k) => set({ cmp: k, a: all[1]?.key ?? '', b: all[0]?.key ?? '' })} />
          {q.cmp === 'ab' && (['a', 'b'] as const).map((s) => <label key={s} className="flex items-center gap-2">{s.toUpperCase()}<select className={SEL} data-action={'set-' + s} value={q[s]}
            onChange={(e) => set(s === 'a' ? { a: e.target.value } : { b: e.target.value })}>{all.map((x) => <option key={x.key}>{x.key}</option>)}</select></label>)}</section>
      </aside>
      <div className="flex min-w-0 flex-col gap-4">
        <div data-block="q-head" className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="q-name">報表名稱</label>
          <input id="q-name" className={SEL} value={q.name} maxLength={40} onChange={(e) => setQ({ ...q, name: e.target.value })} />
          <Button variant="outline" size="sm" data-action="save-report" disabled={!q.name.trim()} onClick={save}><Save aria-hidden="true" />存成報表</Button>
          <nav aria-label="存好的報表" className="flex flex-wrap gap-1">{reports.map((r) => <button key={r.name} type="button" data-action="load-report" className={OPT + ' rounded-md border'} onClick={() => load(r)}>{r.name}</button>)}</nav>
        </div>
        <div className={g ? 'grid gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]' : ''}>
          <section data-block="q-chart" aria-label="圖" className="flex min-w-0 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="flex-1 text-base font-semibold">{m.label} · {AGG[m.agg]}{q.split ? ' · 依' + (SPLITS.find(([k]) => k === q.split)?.[1] ?? '') : ''}</h2>
              <div role="group" aria-label="圖的種類" className="inline-flex rounded-md border">{CHARTS.map(([k, t, Icon]) => <button key={k} type="button" data-action="set-chart" data-v={k} aria-pressed={q.chart === k} aria-label={t} title={t}
                className="grid size-9 place-items-center aria-pressed:bg-muted focus-visible:outline-2 focus-visible:outline-foreground" onClick={() => setQ({ ...q, chart: k })}><Icon aria-hidden="true" className="size-4" /></button>)}</div>
            </div>
            {rows.length ? <>{q.chart !== 'table' && <Plot rows={rows} prev={prev} m={m} chart={q.chart} onPick={setOpen} />}<Results rows={rows} prev={prev} m={m} onPick={setOpen} /></>
              : <p className="text-sm text-muted-foreground">這段期間沒有符合的任務。放寬篩選，或換一段期間。</p>}
          </section>
          {g && <Drawer g={g} m={m} picked={picked} onTick={tick} onClose={() => setOpen(null)} />}
        </div>
        {picked.length >= 2 && <Compare list={picked} onClear={() => setPicked([])} />}
      </div>
    </div>
  );
}
```

Hooks all sit above the `if (!m)` return, so the hook order never changes.

4. Run it and watch it pass:

```
cd station-ui && npx vitest run src/components/Explore.test.tsx && npx tsc --noEmit
```

Expected: 5 passed. `gate 等待` at 1.0 時 is the median of one task's `gateWaitMs` (`H`, one hour).

5. Commit: `git add station-ui/src/components/Explore.tsx station-ui/src/components/Explore.test.tsx && git commit -m "feat(station): 回顧 › 探索"`.

## Task 3: Spend.tsx → SpendTab — 回顧 › 花費

**Files:**
- Modify: `station-ui/src/components/Spend.tsx` — 換掉頭註與 import；刪 `RANGES`、`Foot`、`TopList`、`Types`、`Where`、總覽（`TONE_TEXT` 到 `Overview`）與 `Spend`；改 `Quota`；新增 `TwoBar`、`byFact`、`Drill`、`RoutesCard`、`SpendTab`
- Modify: `station-ui/src/components/Spend.css` — 刪總覽、自訂日期、最貴 5 個與連結列的死 class；新增檢視、額度 chip、組成、兩色長條、路線點的樣式；粗指標那行換新
- Read: `station-ui/src/lib/route.ts` — `hrefOf`、`PageProps`（D 組的形狀）
- Read: `station-ui/src/lib/spend.ts` — 花費純函式（不改）
- Read: `station-ui/src/lib/sessions.ts` — `ROUTE`
- Read: `station-ui/src/components/Dash.tsx` — `ToolCard`
- Test: `station-ui/src/components/Spend.test.tsx`

**Interfaces:**
- Consumes: `inRange`、`partsOf`、`routeCost`、`taskKey`、型別 `Part`、`Range`、`ReviewData`、`ReviewTask`、`RouteCost`（Task 1）；`hrefOf('work', id, 'chat' | 'dispatch')`、`PageProps`（D）；`ROUTE`（`lib/sessions.ts`）；`ToolCard`（`Dash.tsx`）
- Produces: `export function SpendTab(p: { data: ReviewData; range: Range; page: PageProps }): JSX.Element`；`Spend` 不再匯出

**Flows:** none

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. First check: `grep -rn "components/Spend'" station-ui/src` names only this group's files and H's lazy review entry (or nothing). If `App.tsx` still imports `Spend`, stop and report: D must drop it first.

2. Write the failing tests. In `station-ui/src/components/Spend.test.tsx`:

   a. In `station-ui/src/components/Spend.test.tsx`, replace lines 6–8 (the three import lines after the vitest one) with:

```tsx
import { SpendTab } from './Spend';
import { dayAt, when } from '@/lib/spend';
import { hrefOf } from '@/lib/route';
import type { PageProps, StationData } from '@/lib/route';
import type { Range, ReviewData } from '@/lib/review';
```

   b. In `station-ui/src/components/Spend.test.tsx`, replace the `function draw(...)` helper (lines 36–39) with:

```tsx
const local = (day: string) => new Date(day + 'T00:00:00').getTime();
const RANGE: Range = { from: local(d(-29)), to: NOW };
const rt = (task: string, usd: number, k: number) => ({ task, project: 'fankeel', tier: 'bounded', route: ['plan', 'build', 'land'], version: '0.246.0', started: local(d(k)) + 36e6, ended: local(d(k)) + 43e6,
  usd, priced: true, ms: 72e5, gateWaitMs: null, backs: 0, sessions: ['s-' + task.slice(0, 1)],
  stages: [{ stage: 'build', ms: 36e5, usd: usd / 2, mainUsd: usd / 4, agentUsd: usd / 4, types: { implementer: usd / 4 } }, { stage: 'plan', ms: 36e5, usd: usd / 2, mainUsd: usd / 2, agentUsd: 0, types: {} }] });
const REVIEW: ReviewData = { tasks: [rt('甲任務', 10, -1), rt('乙任務', 30, -2)], versions: [], metrics: [], missing: [] };
function draw(over: { view?: string; data?: StationData | null; load?: PageProps['load']; range?: Range } = {}) {
  const props: PageProps = { data: over.data === undefined ? DATA : over.data, load: over.load ?? OK, now: NOW, route: { page: 'review', tab: 'spend', query: new URLSearchParams('view=' + (over.view ?? 'day')), legacy: 'spend', parts: [] },
    go: vi.fn(), reload: vi.fn(), openGate: vi.fn() };
  return { ...render(<SpendTab data={REVIEW} range={over.range ?? RANGE} page={props} />), props };
}
```

   c. Edit these tests in place (find each by its `it('…')` title):
   - `the KPI, the legend and the day table add up to one total`: the first `expect` becomes `expect(sums(container)).toEqual(['6.07', '6.07', '6.07', '6.07']);` (KPI, legend, day table, kinds).
   - `every table under the chart closes on the KPI total (圖與 KPI 合計一致)`: its first `expect` becomes `expect([sums(container).length, [...new Set(sums(container))]]).toEqual([4, ['6.07']]);`.
   - `picking one account narrows every total to it and drops the machine-wide note`: replace the `fireEvent.click(…set-account…)` line with `fireEvent.change(container.querySelector('#sp-acc')!, { target: { value: '4 12:00' } });` and the sums line with `expect(sums(container)).toEqual(['5.00', '5.00', '5.00', '5.00']);`.

   Route objects with the old page names in today's file sit at `Spend.test.tsx:37` (the `draw` helper, replaced in b), `:117` (the quota test, replaced in e) and `:251`, `:291`, `:325`, `:335` (all inside the overview block deleted in d). After this step `grep -n "page: 'spend'" src/components/Spend.test.tsx` prints nothing, and every Route the file builds has `legacy` and `parts`.

   d. Delete these tests whole: `上週 with nothing spent draws the empty plot, and the range buttons carry set-range`, `the top list goes by task or by session, a session opening its conversation`, `every top-list link carries a title naming the whole name and where it goes`, `past five tasks or six types the rest is one 其餘 row, and the amounts still add up to data-sum` (with the `many` and `money` constants above it), `the top list toggle says which is on, and a session row says it opens the conversation`, `a range with nothing spent says so in each table, every 合計 still there at $0.00`, `自訂 starts from the range on screen, and a 到 before 從 is an alert`, the whole `describe('Spend — overview (F6: 頁頂 KPI 與額度表顯示)'…)` block, and in `Spend — styles` the tests `the overview is four tiles across and a two-by-two card grid, one column below 1100px`, `a card row and the back link are 44px under a coarse pointer too`, `a card row link clips with an ellipsis, not a hard cut`.

   e. In `station-ui/src/components/Spend.test.tsx`, replace the test `quota is a summary per account, a spent one flagged, linking the 7d and 5h routes` with:

```tsx
  it('用量與額度 sums up each account, a spent one flagged, with no links to the old quota pages', () => {
    const q = draw({ view: 'use' }).container.querySelector('[data-block="spend-quota"]')!;
    expect([q.querySelector('[data-q="out"] .sp-flag')?.textContent, q.querySelector('a')]).toEqual(['已用完', null]);
  });
  it('a range with nothing spent draws the empty plot, every 合計 at $0.00 and the kinds table says so', () => {
    const { container } = draw({ range: { from: local(d(-13)), to: local(d(-7)) } });
    expect(sums(container)).toEqual(Array(4).fill('0.00'));
    expect(container.querySelector('.sp-empty-plot')?.textContent).toContain('沒有花費');
    expect(container.querySelector('[data-block="spend-kinds"] tbody td')?.textContent).toBe('這段期間沒有用量，五種成分都是 0。換一段有 session 跑過的區間。');
  });
```

   f. In `the quota narrows to the picked account, the unaccounted spend shown only under 全部帳號 or 未知帳號`, change `draw()` to `draw({ view: 'use' })` and replace the two `fireEvent.click(…set-account…)` lines with `fireEvent.change(container.querySelector('#sp-acc')!, { target: { value: '4 12:00' } });` and `fireEvent.change(container.querySelector('#sp-acc')!, { target: { value: 'unknown' } });`.

   g. In `under a coarse pointer every hand-rolled control is at least 44px`, replace the selector list with `['.sp-seg button', '.sp-input', '.sp-more summary', '.sp-drow > button', '.sp-drow > a', '.sp-crumbs button', '.sp-qchip']`.

   h. In `station-ui/src/components/Spend.test.tsx`, append a new block at the end of the file:

```tsx
describe('SpendTab — 組成、檢視與路線', () => {
  const names = (c: HTMLElement) => [...c.querySelectorAll('[data-block="drill-all"] .sp-drow-t')].map((e) => e.textContent);
  it('組成 opens on every task, dearest first; a task opens its stages in route order, a stage its agent types, and 全部 goes back', () => {
    const { container } = draw({ view: 'comp' });
    expect(names(container)).toEqual(['乙任務', '甲任務']);
    fireEvent.click(container.querySelector('[data-action="drill-task"]')!);
    expect(names(container)).toEqual(['plan', 'build']);
    fireEvent.click(container.querySelectorAll('[data-action="drill-stage"]')[1]);
    expect(names(container)).toEqual(['主 session', 'implementer']);
    expect(container.querySelector('[data-action="open-dispatch"]')?.getAttribute('href')).toBe(hrefOf('work', 's-乙', 'dispatch'));
    fireEvent.click(screen.getByRole('button', { name: '全部' }));
    expect(names(container)).toEqual(['乙任務', '甲任務']);
  });
  it('the session view links each row to its conversation in 工作', () => {
    const { container } = draw({ view: 'comp' });
    fireEvent.click(container.querySelector('[data-by="session"]')!);
    expect(container.querySelector('[data-block="drill-all"] [data-action="open-talk"]')?.getAttribute('href')).toBe(hrefOf('work', 'aaaaaaaa-1', 'chat'));
  });
  it('哪種做法比較貴 groups the landed tasks by route, the median per task', () => {
    const row = draw({ view: 'comp' }).container.querySelector('[data-block="spend-routes"] tbody tr')!;
    expect([...row.querySelectorAll('.sp-num')].map((e) => e.textContent)).toEqual(['$20.00', '2']);
  });
  it('the views switch panes, and the 7d chip opens 用量與額度', () => {
    const { container } = draw({ view: 'comp' });
    const shown = () => [...container.querySelectorAll<HTMLElement>('.sp-pane')].filter((p) => !p.hidden).map((p) => p.dataset.pane);
    expect(shown()).toEqual(['comp']);
    fireEvent.click(container.querySelector('[data-view="day"]')!);
    expect(shown()).toEqual(['day']);
    fireEvent.click(container.querySelector('[data-action="open-quota"]')!);
    expect(shown()).toEqual(['use']);
  });
});
```

3. Run it and watch it fail:

```
cd station-ui && npx vitest run src/components/Spend.test.tsx
```

Expected: fails, `SpendTab` is not exported yet.

4. Write the implementation in `station-ui/src/components/Spend.tsx`, top to bottom.

   a. In `station-ui/src/components/Spend.tsx`, replace lines 1–16 (comment, imports, the css import) with:

```tsx
// station-ui/src/components/Spend.tsx — 回顧 › 花費（review-final.html f4、spend.html）：三個檢視。組成＝全部 › 任務 › 站 › agent 往下點加「哪種做法比較貴」；
// 每天＝舊花費頁的 KPI、堆疊長條、圖例（帳號改名）與數字表；用量與額度＝五種用量與各帳號額度。期間來自回顧共用的 range；只由 H 的 lazy/review.tsx 引入。
import { Fragment, useEffect, useMemo, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { Ban, ChevronRight, Flame, Gauge, Pencil, TrendingDown, TrendingUp, TriangleAlert } from 'lucide-react';
import { BlockState, Missing } from '@/components/BlockState';
import { ToolCard } from '@/components/Dash';
import { Button } from '@/components/ui/button';
import { getJson, postForm } from '@/lib/fetch';
import { dayOf } from '@/lib/model.js';
import { inRange, partsOf, routeCost, taskKey } from '@/lib/review';
import type { Part, Range, ReviewData, ReviewTask, RouteCost } from '@/lib/review';
import { hrefOf } from '@/lib/route';
import type { PageProps } from '@/lib/route';
import { ROUTE } from '@/lib/sessions';
import { accountsOf, activeOf, cents, factsOf, KIND_LABEL, KINDS, kindsOf, kpiOf, namesOf, namesValue, opusRate, parseNames, pct, pick, quotaRows, rangeOf, stacksOf, TIME_DIMS, tokShort, UNKNOWN, UNSPLIT, usd, val, weekday, when } from '@/lib/spend';
import type { Account, Bar, Dim, Fact, Five, Kind, Kpi, Metric, QuotaRow, RangeKind, Stacks } from '@/lib/spend';
import './Spend.css';
```

   b. Delete line 19 (`const RANGES: …`). Keep `Machine`, `METRICS`, `DIMS`, `TITLE`, `PREV`, `md`, `sw`, `shownOf`, `Seg`, `Kpis`, `Legend`, `Plot`, `DayTable`, `NOTES`, `Kinds`, `line7` unchanged.

   c. Delete `Foot` (with its comment line above, old 165–173), `TopList` (210–232) and `Types` (234–249).

   d. In `Quota`: delete the comment line above it (old 258), the `useEffect` line (260), the focus note line (264) and the `sp-links` line (278); change its first line and its `<section>` line, in `station-ui/src/components/Spend.tsx`, to:

```tsx
function Quota({ rows, unknown }: { rows: QuotaRow[]; unknown: number }) {
    <section data-block="spend-quota" className="sp-sec" aria-labelledby="sp-quota-h">
```

   e. Delete everything from `function Where(` (old 283) to the end of the file, and append in its place, in `station-ui/src/components/Spend.tsx`:

```tsx
type View = 'comp' | 'day' | 'use';
type By = 'task' | 'session' | 'model' | 'type';
type Row = Part & { href?: string };
const VIEWS: [View, string][] = [['comp', '組成'], ['day', '每天'], ['use', '用量與額度']];
const BY: [By, string][] = [['task', '任務'], ['session', 'session'], ['model', 'model'], ['type', 'agent 類型']];

function TwoBar({ p, max }: { p: Part; max: number }) {
  const w = (x: number) => ({ inlineSize: (max > 0 ? (x / max) * 100 : 0) + '%' });
  return <span className="sp-two" aria-hidden="true"><i className="sp-two-m" style={w(p.main)} /><i className="sp-two-a" style={w(p.agent)} /></span>;
}
/** 全部那層依 session、model、agent 類型分：從 station-data 的每天 facts 算（ReviewTask 沒有這三種拆法）。 */
function byFact(rows: Fact[], by: Exclude<By, 'task'>): Row[] {
  const m = new Map<string, Row>();
  for (const f of rows) {
    const key = by === 'session' ? f.id : by === 'model' ? f.model : f.type;
    const p = m.get(key) ?? { key, label: by === 'session' ? `${f.task} · ${f.id.slice(0, 8)}` : key, usd: 0, main: 0, agent: 0, href: by === 'session' ? hrefOf('work', f.id, 'chat') : undefined };
    p.usd += f.usd;
    if (f.who === 'main') p.main += f.usd; else p.agent += f.usd;
    m.set(key, p);
  }
  return [...m.values()].filter((p) => p.usd > 0.005).sort((a, b) => b.usd - a.usd);
}
// 組成往下點（spend.html drill）：一層一個問題，最貴的一列標火焰；藍是主 session、橘是 agent。
function Drill({ tasks, rows }: { tasks: ReviewTask[]; rows: Fact[] }) {
  const [by, setBy] = useState<By>('task');
  const [at, setAt] = useState<{ task: ReviewTask; stage?: string } | null>(null);
  const list: Row[] = at ? partsOf(tasks, at.task, at.stage) : by === 'task' ? partsOf(tasks) : byFact(rows, by);
  const max = Math.max(0, ...list.map((p) => p.usd)), rest = list.slice(10), total = list.reduce((n, p) => n + p.usd, 0);
  const down = (p: Row): (() => void) | null => {
    if (!at) { const t = by === 'task' ? tasks.find((x) => taskKey(x) === p.key) : undefined; return t ? () => setAt({ task: t }) : null; }
    return at.stage === undefined ? () => setAt({ task: at.task, stage: p.key }) : null;
  };
  const crumbs: { label: string; go: (() => void) | null }[] = [{ label: '全部', go: at ? () => setAt(null) : null }];
  if (at) crumbs.push({ label: at.task.task, go: at.stage !== undefined ? () => setAt({ task: at.task }) : null });
  if (at?.stage !== undefined) crumbs.push({ label: at.stage, go: null });
  return (
    <section data-block="drill-all" className="sp-sec" aria-labelledby="sp-drill-h">
      <div className="sp-sec-head">
        <h3 id="sp-drill-h" className="sr-only">組成：最貴的是哪一塊</h3>
        <nav aria-label="組成的位置"><ol className="sp-crumbs">{crumbs.map((c, i) => <li key={i}>{c.go ? <button type="button" data-action="drill-up" onClick={c.go}>{c.label}</button> : <span aria-current="location" dir="auto">{c.label}</span>}</li>)}</ol></nav>
        <span className="sp-key-val tabular-nums" data-total={total.toFixed(2)}>{usd(total)}</span>
        {!at && <Seg<By> label="依什麼分" attr="by" items={BY} value={by} onPick={setBy} />}
      </div>
      <ol className="sp-drows" aria-label="大的在前">
        {list.slice(0, 10).map((p, i) => {
          const go = down(p);
          const body = <><span className="sp-hot">{i === 0 && <Flame aria-hidden="true" />}</span><span className="sp-drow-t" dir="auto" title={p.label}>{p.label}</span><TwoBar p={p} max={max} />
            <span className="sp-num">{usd(p.usd)}</span><span className="sp-num sp-meta" title="agent 佔這列">{p.usd > 0 ? pct(p.agent / p.usd) : '—'}</span><span>{go && <ChevronRight aria-hidden="true" />}</span></>;
          return <li key={p.key} className="sp-drow">{go ? <button type="button" data-action={at ? 'drill-stage' : 'drill-task'} onClick={go}>{body}</button> : p.href ? <a href={p.href} data-action="open-talk">{body}</a> : <div>{body}</div>}</li>;
        })}
        {rest.length > 0 && <li className="sp-drow sp-meta"><div><span /><span>其餘 {rest.length} 個</span><span /><span className="sp-num">{usd(rest.reduce((n, p) => n + p.usd, 0))}</span><span /><span /></div></li>}
        {!list.length && <li className="sp-meta">這段期間沒有花費。換一段期間，或把帳號切回「全部帳號」。</li>}
      </ol>
      {at?.stage !== undefined && at.task.sessions[0] && <a className="sp-meta" href={hrefOf('work', at.task.sessions[0], 'dispatch')} data-action="open-dispatch">每次派工的花費在 工作 › 派工</a>}
    </section>
  );
}
// 哪種做法比較貴（舊 Sessions 卡，Sessions.tsx:252）：這段期間走到 land 的任務按路線分。
function RoutesCard({ rows }: { rows: RouteCost[] }) {
  return (
    <ToolCard title="哪種做法比較貴" count={rows.reduce((n, r) => n + r.n, 0)} block="spend-routes">
      {rows.length ? <table className="sp-t"><caption className="sr-only">這段期間走到 land 的任務按路線分組：每件花費的中位與件數，貴的在上面</caption>
        <thead><tr><th scope="col" colSpan={2}>路線（實心＝走過）</th><th scope="col" className="sp-num">每件中位</th><th scope="col" className="sp-num">件</th></tr></thead>
        <tbody>{rows.slice(0, 5).map((r) => { const went = ROUTE.filter((_, i) => r.stops[i]); return (
          <tr key={r.stops.map(Number).join('')}><th scope="row"><span className="sp-route" role="img" aria-label={`走過 ${went.length} 站：${went.join('、')}`} title={went.join(' → ')}>{r.stops.map((on, i) => <i key={i} data-at={on ? 'done' : 'todo'} />)}</span></th>
            <td><span className="sp-meter" aria-hidden="true"><i style={{ inlineSize: r.pct + '%' }} /></span></td><td className="sp-num">{usd(r.each)}</td><td className="sp-num">{r.n}</td></tr>); })}</tbody></table>
        : <p className="sp-meta">這段期間還沒有任務走到 land。</p>}
    </ToolCard>
  );
}

export function SpendTab({ data: review, range, page }: { data: ReviewData; range: Range; page: PageProps }) {
  const { data, load, now, reload, route } = page;
  const want = route.query.get('view');
  const [view, setView] = useState<View>(VIEWS.some(([k]) => k === want) ? (want as View) : 'comp');
  const [acc, setAcc] = useState('all');
  const [metric, setMetric] = useState<Metric>('usd');
  const [dim, setDim] = useState<Dim>('acc');
  const [names, setNames] = useState<Record<string, string> | null>(null);
  const [said, setSaid] = useState<{ text: string; undo?: [string, string] } | null>(null);
  const [machine, setMachine] = useState<Record<string, Machine | string>>({});
  const r = rangeOf('custom', now, dayOf(range.from), dayOf(range.to)), span = r.days[0] + '..' + r.days[r.days.length - 1];
  const { facts, spans } = useMemo(() => factsOf(data), [data]);
  const accounts = useMemo(() => accountsOf(data, names ?? namesOf(data)), [data, names]);
  const tasks = useMemo(() => inRange(review.tasks, range), [review, range]);
  const st = stacksOf({ days: r.days, acc, metric, dim }, facts, spans, accounts), kpi = kpiOf(facts, r, acc), rows = pick(facts, r.days, acc);
  const qs = quotaRows(data, accounts, now), q = qs.find((x) => x.key === (acc !== 'all' ? acc : activeOf(data))) ?? qs[0];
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
  const undoName = () => { const a = said?.undo && accounts.find((x) => x.key === said.undo![0]); if (a && said?.undo) void rename(a, said.undo[1], true); };
  return (
    <div data-block="spend" className="sp">
      <section data-block="spend-head" className="sp-sec-head" aria-label="花費">
        <h2 className="text-2xl font-semibold">花費</h2>
        <Seg<View> label="檢視" attr="view" action="set-view" items={VIEWS} value={view} onPick={setView} />
        {q && q.pct7 !== null && <button type="button" className="sp-qchip" data-action="open-quota" data-tone={q.tone} aria-label={`${q.name} 7d 額度用了 ${q.pct7}%`} title={`${q.name} 7d 用了 ${q.pct7}%`} onClick={() => setView('use')}>
          {q.tone === 'ok' ? <Gauge aria-hidden="true" /> : <TriangleAlert aria-hidden="true" />}<span className="tabular-nums">{q.pct7}%</span><span className="sp-meta">7d</span></button>}
        <div className="sp-ctl"><label className="sp-ctl-label" htmlFor="sp-acc">帳號</label>
          <select id="sp-acc" className="sp-input" data-action="set-account" value={acc} onChange={(e) => setAcc(e.target.value)}>
            <option value="all">全部帳號</option>{accounts.map((a) => <option key={a.key} value={a.key}>{a.name}</option>)}
          </select></div>
      </section>
      <div className="sp-pane" data-pane="comp" hidden={view !== 'comp'}><Drill tasks={tasks} rows={rows} /><RoutesCard rows={routeCost(tasks)} /></div>
      <div className="sp-pane" data-pane="day" hidden={view !== 'day'}><BlockState load={load} empty={false} emptyText="" rows={2}>
        <Kpis kpi={kpi} range={r.kind} days={r.days.length} note={acc === 'all' ? machine[span] : undefined} />
        <section data-block="spend-chart" className="sp-sec" aria-labelledby="sp-chart-h">
          <div className="sp-sec-head">
            <h2 id="sp-chart-h" className="text-base font-semibold">{TITLE[metric]}</h2>
            <div className="sp-ctls">
              <Seg<Metric> label="長條高度" attr="metric" items={METRICS} value={metric} onPick={setMetric} />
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
      </BlockState></div>
      <div className="sp-pane" data-pane="use" hidden={view !== 'use'}><BlockState load={load} empty={false} emptyText="" rows={2}>
        <div data-block="spend-where" className="sp-where">
          <Kinds rows={rows} rate={opusRate(data?.prices)} verified={String(data?.pricesVerified ?? '—')} />
          <Quota rows={qs.filter((x) => acc === 'all' || x.key === acc)} unknown={rows.filter((f) => f.acc === UNKNOWN).reduce((n, f) => n + f.usd, 0)} />
        </div>
      </BlockState></div>
    </div>
  );
}
```

   The drill's total carries `data-total`, not `data-sum`: its tasks come from `review.json`, the four `data-sum` blocks from station-data, and only those four must agree.

5. Edit `station-ui/src/components/Spend.css` (match each line by its selector; the line numbers are today's):
   - line 5 `.sp-sec, .sp-head, .sp-kpi {` → `.sp-sec, .sp-kpi {`; line 6 `.sp-sec-head, .sp-title, .sp-ctls, .sp-dates {` → `.sp-sec-head, .sp-ctls {`; line 8 drop `, .sp-read` from the selector list; line 11 `.sp-ctl, .sp-field {` → `.sp-ctl {`; line 85 `.sp-q-top, .sp-links {` → `.sp-q-top {`.
   - delete the rules for `.sp-title` (7), `.sp-read` (10), `.sp-field-err` (21), `.sp-name` / `.sp-name a, .sp-links a` / `.sp-name a:active, .sp-links a:active` / `.sp-rest th` (79–82), and 91–98 and 102–124 (the 總覽 comment, `.sp-dash` … `.sp-back`); keep `.sp-pane`, `.sp-pane > *`, `.sp-pane[hidden]` (99–101) and change 99 to `.sp-pane { display: flex; flex-direction: column; gap: 48px; min-inline-size: 0; }`.
   - replace the `/* buttonVariants … */` comment and the `@media (pointer: coarse)` line at the end of `station-ui/src/components/Spend.css` with:

```css
/* 回顧 › 花費（review-final.html f4）：檢視列旁的 7d chip、組成往下點的麵包屑與列（藍＝主 session、橘＝agent）、路線點。 */
.sp-qchip { display: inline-flex; align-items: center; gap: 4px; min-block-size: 36px; padding: 4px 12px; border: 1px solid var(--border); border-radius: 6px; font-size: 13px; }
.sp-qchip svg, .sp-drow svg { inline-size: 14px; block-size: 14px; flex-shrink: 0; }
.sp-qchip[data-tone="low"] svg { color: var(--sp-warn); }
.sp-qchip[data-tone="out"] svg { color: var(--destructive); }
.sp-crumbs { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; margin: 0; padding: 0; list-style: none; font-size: 13px; }
.sp-crumbs li + li::before { content: "›"; margin-inline-end: 4px; color: var(--muted-foreground); }
.sp-crumbs button { min-block-size: 32px; text-decoration: underline; text-underline-offset: 4px; }
.sp-drows { display: flex; flex-direction: column; margin: 0; padding: 0; list-style: none; }
.sp-drow > * { display: grid; grid-template-columns: 16px minmax(0, 1fr) minmax(64px, 12rem) 5.5rem 4rem 16px; align-items: center; gap: 12px; inline-size: 100%; min-block-size: 40px; padding-block: 4px; border-block-end: 1px solid var(--border); font-size: 13px; text-align: start; }
.sp-drow > button:hover, .sp-drow > a:hover { background: color-mix(in oklch, var(--muted) 70%, transparent); }
.sp-drow > button:focus-visible, .sp-drow > a:focus-visible, .sp-crumbs button:focus-visible, .sp-qchip:focus-visible { outline: 2px solid var(--foreground); outline-offset: -2px; }
.sp-hot { color: var(--sp-2); }
.sp-drow-t { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sp-two { display: flex; block-size: 8px; border-radius: 2px; background: var(--muted); overflow: hidden; }
.sp-two i { display: block; block-size: 100%; }
.sp-two-m { background: var(--sp-1); }
.sp-two-a { background: var(--sp-2); }
.sp-route { display: inline-flex; gap: 4px; }
.sp-route i { inline-size: 8px; block-size: 8px; border-radius: 50%; border: 1px solid var(--foreground); }
.sp-route i[data-at="done"] { background: var(--foreground); }
/* buttonVariants carries its own pointer-coarse:h-11; these hand-rolled controls get their 44px here. */
@media (pointer: coarse) { .sp-seg button, .sp-input, .sp-more summary, .sp-drow > button, .sp-drow > a, .sp-crumbs button, .sp-qchip { min-block-size: 44px; } .sp-icon-btn { inline-size: 44px; block-size: 44px; } }
```

6. Run it and watch it pass:

```
cd station-ui && npx vitest run src/components/Spend.test.tsx && npx tsc --noEmit && node ../scripts/css-dead.js src
```

Expected: every Spend test passes; tsc clean for `Spend.tsx`; `css-dead` lists nothing in `Spend.css`.

7. Commit: `git add station-ui/src/components/Spend.tsx station-ui/src/components/Spend.css station-ui/src/components/Spend.test.tsx && git commit -m "feat(station): 回顧 › 花費 replaces the spend page"`.

## Coverage

| promise | task |
|---|---|
| 一頁四個子分頁，共用期間與版本段篩選：總覽（大數字＋主曲線＋自動結論，每句附 n、連到證據）／儀表板（面板格、發版標記、共用十字線）／探索（指標×拆分×篩選×比較、存成報表，例「哪種 agent 最貴」）／花費（舊花費頁全部圖＋組成往下點 全部›任務›站›agent）。 | Task 2（探索）, Task 3（花費）; `inRange` 的期間與版本段 Task 1；總覽、儀表板與共用篩選列在 H 組 |
| 同一指標全頁一種算法（中位數或平均擇一，寫在指標說明）。 | Task 1（`aggregate` 依 `metric.agg`）, Task 2（指標按鈕 title 與圖標題寫出算法） |
| 以任務為單位彙總（同任務多個 session 合為一筆）；版本日期取 `chore: 0.x.0 -` commit。 | Task 1（`groupBy` 同組同任務先加總、件數＝任務數）；合併 session 與版本日期在 B 組 `lib/review.js` |
