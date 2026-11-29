---
status: design-intent
task: task-20261127T011637
---

# Station v3 回顧 Implementation Plan (group H)

**Goal:** Build the two v3 回顧 pages, 回顧總覽 (`#/review`) and 回顧・花費 (`#/review/spend`), from mockup-F5.html and mockup-F4.html, reading only small endpoints.
**Architecture:** Task 1 is a pure model (`model.ts`) that turns `/station/review.json`, `/station/docs-health` and NowPayload's `quota` into the overview's four figures, small tiles, 重點 sentences and weekly bars. Task 2 draws 回顧總覽 and the shared sub-tab row from it. Task 3 draws 回顧・花費 straight from `SpendPayload` (`GET /station/v3/spend`) and registers both pages with E's `registerPage`. Every selection lives in the hash query, so a reload or a render.json url lands on the same view.
**Tech Stack:** React 19.3.1, TypeScript 7.0.2 (strict), vitest 5.1.0 + jsdom 31.0.0 + @testing-library/react 16.3.3, lucide-react 1.72.0, Vite 8.3.8; E's `station-ui/src/v3/api.ts`, `route.ts`, `types.ts`, `pages.ts`.
**Spec:** [2026-11-27-station-v3-design.md](2026-11-27-station-v3-design.md)
**Planned at:** cb1e47a67

## Global Constraints

- From `station-ui/package.json`: every devDependency is pinned to an exact version, and nothing new is added. The scripts are `"test": "vitest run"` and `"check": "tsc --noEmit"`.
- From `station-ui/vite.config.ts`: tests run with `environment: 'jsdom'`, `setupFiles: ['./src/vitest-setup.ts']` and `include: ['src/**/*.test.{ts,tsx}']`. The alias `@` maps to `station-ui/src`. `vitest-setup.ts` stubs `ResizeObserver` and `scrollIntoView`, and it runs `cleanup()` after each test.
- From `station-ui/tsconfig.json`: `"strict": true`, `"jsx": "react-jsx"`, `"isolatedModules": true`. Type-only imports from `@/lib/review` use `import type`, so no v2 code enters the v3 bundle.
- From `tests/station-v2-ui.test.js`: the repo suite runs every `station-ui/src/**/*.test.tsx` under vitest, with `timeout: 240000`. A failing review test fails `npm test`.
- From the house style in every `station-ui/src` file: the first line is a comment, `// station-ui/src/<path> — <what it is>`, written in Traditional Chinese. CSS files open with the same header in `/* */`.
- From design §3: v3 code imports neither `lib/poll.js` nor `lib/spend.ts`. From the brief: v3 never fetches `/station/station-data.js`. This group's only requests are `/station/review.json`, `/station/docs-health`, `/station/v3/now.json` and `/station/v3/spend?…`.
- From the user (design-2.md 「我不希望 主畫面需要上下SCROLL」): at 1440×900 the page does not scroll. Panels scroll inside their own box (`.ro-ins ul`, `.f4-box`, `.f4-detail`).
- From the brief: keep today's tokens. That means `--sd-warn` (gold, for 注意 and the current week), `--sd-ok`, `--sd-muted-ink` and `--chart-2` from `station-ui/src/index.css`, the `rv-*` classes from `station-ui/src/components/Review.css`, and `--sp-0…6`, `.sp-seg` and `.sp-two*` from `station-ui/src/components/Spend.css`. `--destructive` is for errors only (mockup-review-F5.md fix 47).
- From design-2.md ## 圖表規則: charts are flat 2D, show top-N plus 其他, and use at most 5 colours.
- From mockup-review-F5.md and mockup-review-F4.md: every control is at least 44px tall. Task names clamp to 2 lines, with the full name in `title`. Heat-grid labels are cut by grapheme (`Intl.Segmenter`).
- An implementer runs only its own test file, with `cd station-ui && npx vitest run <file>`. The parent runs the suite.

## Risks

- `getJson` rejects with E's `ApiError` (an `Error`), whose `message` is the server's `error` line. That is plan E's `api.ts`, lines 296–335. This hits Task 2's `useOnce`. Task 2 first reads `station-ui/src/v3/api.ts` to confirm that `getJson` throws rather than returning a result object.
- `SpendPayload.rows` holds only the top 8 plus `other`, so the mockup's "看全部 N 個" and its 200-row pages cannot be drawn. This hits Task 3. Task 3 draws the 其他 row with no 看全部 button, and the gap is in the notes file.
- A `by=task` row key is a task key, not a session id. This hits Task 3. 開這個任務的任務頁 is shown only under `by=session`, where the key is the session id that `#/task/<id>` takes.
- The `/station/docs-health` sweep takes seconds on a cold cache (scripts/docs-health.js TTL 600000). This hits Task 2. The 文件健康 figure reads `—` / 檢查中 while the sweep is pending, and the other three figures are not held back.

## Task 1: 回顧總覽 model

**Files:**
- Modify: `station-ui/src/v3/review/model.ts` — the period, the four figures, the small tiles, the 重點 sentences, the weekly bars and the release marker
- Modify: `station-ui/src/v3/review/fixtures.ts` — the shared review.json, docs-health and quota fixtures, at real lengths
- Read: `station-ui/src/lib/review.ts` — `ReviewData`, `ReviewTask` (type-only)
- Read: `station-ui/src/v3/types.ts` — `NowPayload['quota']`
- Read: `lib/review.js` — what `ended`, `priced`, `gateWaitMs` and `versions` mean
- Read: `scripts/docs-health.js` — `{ at, projects: [{ pkey, name, files, cells: { drift, landed, index, diagram, flows, broken, unfiled } }] }`, each cell `{ n, items } | null`
- Read: `.fankeel/build/2026-11-27-station-redesign/mockup-F5.html` — sentence wording (lines 562–599)
- Test: `station-ui/src/v3/review/model.test.ts`

**Interfaces:**
- Consumes: `NowPayload` from `station-ui/src/v3/types.ts`; `ReviewData`, `ReviewTask` from `station-ui/src/lib/review.ts`
- Produces: in `station-ui/src/v3/review/model.ts`:
  - types `Tone`, `Days` (`7 | 30 | 90`), `Health`, `Quota`, `MetricKey`, `TaskPick`, `Pick`, `Big`, `Small`, `Insight`, `Week`
  - consts `DAY`, `V2` (`'/#/review/'`), `KIND_LABEL`
  - `daysOf(q: URLSearchParams): Days` and `pickOf(q: URLSearchParams): Pick`
  - `windowOf(days: number, now: number): { from, to, prevFrom, prevTo }`
  - `landedIn(ts, from, to): ReviewTask[]`
  - `valueOf(k: TaskPick, ts): { v: number | null, n: number }`
  - `fmt(k: Pick, v: number | null): string`, `num(v): string`, `money(v): string`, `when(t): string`
  - `quotaOf(q: Quota[] | null)` and `healthOf(h: Health)`
  - `bigOf(cur, prev, days, h, q): Big[]`, `smallOf(cur, prev): Small[]`, `insightsOf(data, h, q, days, now): Insight[]`
  - `weeksOf(ts, k: TaskPick, from, now): Week[]` and `markerOf(versions, weeks)`

  In `station-ui/src/v3/review/fixtures.ts`: `NOW`, `LONG`, `task()`, `REVIEW`, `HEALTH`, `QUOTA`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the fixtures. In `station-ui/src/v3/review/fixtures.ts`:

```ts
// station-ui/src/v3/review/fixtures.ts — 回顧測試共用的資料：形狀照 lib/review.js、scripts/docs-health.js 與 NowPayload.quota，長度照真資料。
import type { ReviewData, ReviewTask } from '@/lib/review';
import type { Health, Quota } from './model';

export const NOW = new Date(2026, 10, 27, 12, 0).getTime(); // 週五
const H = 36e5, DAY = 864e5;
export const LONG = "Fix the in-session clause: the Agent tool is the default dispatch path and is not gated; only the Workflow tool needs ultracode; a user's per-session no-dispatch instruction is honoured as that session's, not the host's — four skill/doc pages and tests/skills.test.js";
export function task(name: string, daysAgo: number, usd: number, over: Partial<ReviewTask> = {}): ReviewTask {
  const ended = NOW - daysAgo * DAY;
  return { task: name, project: 'fankeel', tier: 'bounded', route: ['plan', 'build', 'land'], version: '0.262.0', started: ended - 2 * H, ended, usd, priced: true, ms: 2 * H, gateWaitMs: 20 * 6e4, backs: 0, sessions: ['s-' + name],
    stages: [{ stage: 'build', ms: H, usd: usd * 0.6, mainUsd: usd * 0.3, agentUsd: usd * 0.3, types: { implementer: usd * 0.3 } }, { stage: 'plan', ms: H, usd: usd * 0.4, mainUsd: usd * 0.4, agentUsd: 0, types: {} }], ...over };
}
export const REVIEW: ReviewData = {
  tasks: [task('甲', 1, 10), task('乙', 2, 20), task('丙', 3, 30), task('丁', 4, 40), task('戊', 5, 50), task('己', 6, 0, { priced: false }), task(LONG, 8, 400),
    task('庚', 31, 10), task('辛', 32, 10), task('壬', 33, 10), task('在跑', 0, 5, { ended: null })],
  versions: [{ version: '0.262.0', date: NOW - 10 * DAY }], metrics: [], missing: ['verify 失敗', '審查退回重做', '改了幾行'],
};
const cells = (c: Record<string, number>) => Object.fromEntries(['drift', 'landed', 'index', 'diagram', 'flows', 'broken', 'unfiled'].map((k) => [k, c[k] ? { n: c[k] } : null]));
export const HEALTH: Health = { at: new Date(NOW - 3 * H).toISOString(), projects: [
  { pkey: 'p1', name: 'Telung', files: 7868, cells: cells({ drift: 34, broken: 55170 }) },
  { pkey: 'p2', name: 'fankeel', files: 3763, cells: cells({ drift: 44, landed: 18, index: 1135, broken: 181 }) },
  { pkey: 'p3', name: 'claude-kit', files: 10, cells: cells({}) }] };
export const QUOTA: Quota[] = [
  { key: 'a1', name: '帳號 1', w5: { pct: null, resetAt: null, lastReadAt: NOW - 26 * DAY }, w7: { pct: 0, resetAt: NOW + 6 * DAY, runOutAt: null } },
  { key: 'a2', name: '帳號 2', w5: { pct: null, resetAt: null, lastReadAt: NOW - 27 * DAY }, w7: { pct: 9, resetAt: NOW + 5 * DAY, runOutAt: NOW + 2 * DAY } },
];
```

2. Write the failing test. In `station-ui/src/v3/review/model.test.ts`:

```ts
// covers: v3-review#rv-big
// covers: v3-review#rv-metrics
// covers: v3-review#rv-insights
// covers: v3-review#rv-chart
// station-ui/src/v3/review/model.test.ts — 回顧總覽的純函式：期間、四個大數字、其他指標、重點（注意在前）、每週長條與發版線。
import { describe, expect, it } from 'vitest';
import { HEALTH, LONG, NOW, QUOTA, REVIEW } from './fixtures';
import { bigOf, daysOf, insightsOf, landedIn, markerOf, pickOf, smallOf, weeksOf, windowOf } from './model';
const q = (s: string) => new URLSearchParams(s);
const w = windowOf(30, NOW), cur = landedIn(REVIEW.tasks, w.from, w.to), prev = landedIn(REVIEW.tasks, w.prevFrom, w.prevTo);
describe('review model', () => {
  it('periods fall back to 30d, the window counts by landing day, and small tiles compare with the period before', () => {
    expect([daysOf(q('p=7d')), daysOf(q('p=1y')), pickOf(q('pick=health')), pickOf(q('pick=x'))]).toEqual([7, 30, 'health', 'usd']);
    expect([cur.length, prev.length]).toEqual([7, 3]);
    expect(smallOf(cur, prev)[0]).toMatchObject({ k: 'usd', v: '$35.00', d: '+250%', tone: 'bad', up: true });
    expect(smallOf(cur, prev)[1]).toMatchObject({ k: 'ms', v: '2.0 時', tone: 'flat' });
    const none = smallOf(cur, [])[0];
    expect([none.d, none.tone, none.title.includes('前期沒有紀錄')]).toEqual([null, 'flat', true]);
  });
  it('the four figures answer Q7 in sentences', () => {
    const b = bigOf(cur, prev, 30, HEALTH, QUOTA);
    expect(b.map((x) => [x.k, x.v, x.unit, x.tone])).toEqual([['landed', '7', '個任務', 'flat'], ['quota', '91', '% 剩下', 'bad'], ['health', '2', '/3 個專案要處理', 'bad'], ['total', '$550', '', 'bad']]);
    expect(b.map((x) => x.s)).toEqual(['近 30 天落地 7 個，比前 30 天多 4 個', '帳號 2 已用 9%，約週日 12:00 用完', '最嚴重是 Telung：55,170 條壞連結', '近 30 天落地的任務花了 $550，比前 30 天多 $520']);
    expect(bigOf(cur, prev, 30, null, null).map((x) => x.v)).toEqual(['7', '—', '—', '$550']);
  });
  it('重點 puts 注意 first, and each one links to the page that proves it', () => {
    const ins = insightsOf(REVIEW, HEALTH, QUOTA, 30, NOW);
    expect(ins.map((x) => x.text)).toEqual([
      '帳號 2 的 7d 額度已用 9%，照這速度約週日 12:00 用完', '2 個專案的文件要處理，Telung 最多：55,170 條壞連結', '每個任務花 $35.00，比前 30 天多 250%',
      '近 7 天落地 6 個：fankeel 6', '要重讀的文件 78 頁：fankeel 44、Telung 34', 'build 站花得最多，占 60%', '最貴的一個任務 $400：' + LONG, '1 個任務沒有花費明細，不算進上面的花費']);
    expect(ins[0]).toMatchObject({ n: '帳號 1 已用 0%，週四 12:00 重設', href: '/#/review/spend?view=use', tab: '用量與額度' });
    expect([ins[1].href, ins[5].href]).toEqual(['/#/review/health', '#/review/spend?days=30&by=stage']);
  });
  it('weekly bars run from the first week of the period to this one, four at least, with the release line', () => {
    const w30 = weeksOf(REVIEW.tasks, 'landed', w.from, NOW);
    expect(w30.map((x) => x.n)).toEqual([3, 0, 0, 2, 5]);
    expect(w30.map((x) => x.now)).toEqual([false, false, false, false, true]);
    expect(weeksOf(REVIEW.tasks, 'landed', windowOf(7, NOW).from, NOW)).toHaveLength(4);
    expect(markerOf(REVIEW.versions, w30)?.ver).toBe('0.262.0');
  });
});
```

3. Run it and watch it fail on the missing `./model`.

```bash
cd station-ui && npx vitest run src/v3/review/model.test.ts
```

4. Write the model. In `station-ui/src/v3/review/model.ts`:

```ts
// station-ui/src/v3/review/model.ts — 回顧總覽（spec §6、mockup-F5.html）的純函式：期間、四個大數字、其他指標、重點、每週長條。
// 資料只有 /station/review.json、/station/docs-health 與 /station/v3/now.json 的 quota；不讀 station-data.js。
import type { ReviewData, ReviewTask } from '@/lib/review';
import type { NowPayload } from '../types';

export const DAY = 864e5;
export type Tone = 'good' | 'bad' | 'flat';
export type Days = 7 | 30 | 90;
export type Health = { at: string; projects: { pkey: string; name: string; files: number; cells: Record<string, { n: number } | null> }[] };
export type Quota = NowPayload['quota'][number];
export type MetricKey = 'usd' | 'ms' | 'gateWaitMs' | 'backs';
export type TaskPick = MetricKey | 'landed' | 'total';
export type Pick = TaskPick | 'quota' | 'health';
export type Big = { k: 'landed' | 'quota' | 'health' | 'total'; label: string; v: string; unit: string; tone: Tone; s: string; go: string; goL: string };
export type Small = { k: MetricKey; label: string; v: string; d: string | null; tone: Tone; up: boolean; title: string };
export type Insight = { tone: Tone; text: string; n: string; href: string; tab: string };
export type Week = { s: number; now: boolean; v: number | null; n: number };
const PICKS: Pick[] = ['landed', 'quota', 'health', 'total', 'usd', 'ms', 'gateWaitMs', 'backs'];
export const KIND_LABEL: Record<string, string> = { drift: '要重讀', landed: '可歸檔', index: '索引要改', diagram: '圖缺檔', flows: '舊流程圖', broken: '壞連結' };
/** 週報、文件健康、探索與用量與額度還是今天的頁（spec §6 最後一點）。 */
export const V2 = '/#/review/';
const WD = '日一二三四五六';

export const daysOf = (q: URLSearchParams): Days => ({ '7d': 7, '90d': 90 } as Record<string, Days>)[q.get('p') ?? ''] ?? 30;
export const pickOf = (q: URLSearchParams): Pick => PICKS.find((k) => k === q.get('pick')) ?? 'usd';
export function windowOf(days: number, now: number) {
  const d = new Date(now); d.setHours(0, 0, 0, 0); const from = d.getTime() - (days - 1) * DAY;
  return { from, to: d.getTime() + DAY - 1, prevFrom: from - days * DAY, prevTo: from - 1 };
}
/** 落地那天在期間裡的任務；還在跑（ended 是 null）的不算。 */
export const landedIn = (ts: ReviewTask[], from: number, to: number) => ts.filter((t) => t.ended != null && t.ended >= from && t.ended <= to);
const median = (xs: number[]): number | null => { if (!xs.length) return null; const v = [...xs].sort((a, b) => a - b), m = v.length >> 1; return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };
export const num = (v: number) => Math.round(v).toLocaleString('en-US');
export const money = (v: number) => '$' + (v >= 100 ? num(v) : v.toFixed(2));
export const when = (t: number) => { const d = new Date(t), p = (x: number) => String(x).padStart(2, '0'); return '週' + WD[d.getDay()] + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); };
const priced = (ts: ReviewTask[]) => ts.filter((t) => t.priced);
const sumUsd = (ts: ReviewTask[]) => priced(ts).reduce((s, t) => s + t.usd, 0);
const toneOf = (d: number | null): Tone => (d == null || Math.abs(d) < 0.05 ? 'flat' : d < 0 ? 'good' : 'bad');
const pctText = (d: number) => Math.abs(Math.round(d * 100)) + '%';

/** 一群任務在一個指標的值：沒量到花費（priced: false）、沒量到等待（null）的不算；退回率是有退回的比例。 */
export function valueOf(k: TaskPick, ts: ReviewTask[]): { v: number | null; n: number } {
  if (k === 'landed') return { v: ts.length, n: ts.length };
  if (k === 'total') { const p = priced(ts); return { v: p.length ? sumUsd(p) : null, n: p.length }; }
  if (k === 'backs') return { v: ts.length ? ts.filter((t) => t.backs > 0).length / ts.length : null, n: ts.length };
  const xs = ts.flatMap((t) => (k === 'usd' ? (t.priced ? [t.usd] : []) : k === 'ms' ? [t.ms] : t.gateWaitMs == null ? [] : [t.gateWaitMs]));
  return { v: median(xs), n: xs.length };
}
export const fmt = (k: Pick, v: number | null): string => (v == null ? '—' : k === 'usd' || k === 'total' ? money(v) : k === 'backs' ? Math.round(v * 100) + '%'
  : k === 'ms' || k === 'gateWaitMs' ? (v < 36e5 ? Math.round(v / 6e4) + ' 分' : (v / 36e5).toFixed(1) + ' 時') : String(v));

const SMALL: [MetricKey, string, string][] = [
  ['usd', '$/任務', '每個落地任務的花費中位數，主 session 加全部 subagent'], ['ms', '時長', '每個落地任務從開始到 land 的中位數，含等你的時間'],
  ['gateWaitMs', 'gate 等你', '每個落地任務停在關卡等你回答的中位數'], ['backs', '退回率', '有退回上一站的任務比例']];
export function smallOf(cur: ReviewTask[], prev: ReviewTask[]): Small[] {
  return SMALL.map(([k, label, hint]) => {
    const c = valueOf(k, cur), p = valueOf(k, prev);
    const d = c.v == null || p.v == null || !p.n ? null : k === 'backs' ? c.v - p.v : p.v ? c.v / p.v - 1 : null;
    const text = d == null ? null : (d >= 0 ? '+' : '−') + Math.abs(Math.round(d * 100)) + (k === 'backs' ? ' 點' : '%');
    return { k, label, v: fmt(k, c.v), d: text, tone: toneOf(d), up: (d ?? 0) > 0, title: hint + (d == null ? '；前期沒有紀錄' : '') + '；n=' + c.n + (p.n ? '，前期 n=' + p.n : '') };
  });
}

/** 7d 用得最多的帳號；照速度會在重設前用完就是 out。 */
export function quotaOf(q: Quota[] | null) {
  const read = (q ?? []).filter((a) => a.w7.pct != null).sort((a, b) => b.w7.pct! - a.w7.pct!);
  const tail = (a: Quota) => { const w = a.w7, out = w.runOutAt != null && (w.resetAt == null || w.runOutAt < w.resetAt); return { out, tail: out ? '約' + when(w.runOutAt!) + ' 用完' : w.resetAt != null ? when(w.resetAt) + ' 重設' : '重設時間不明' }; };
  if (!read.length) return null;
  return { top: read[0], pct: read[0].w7.pct!, ...tail(read[0]), rest: read.slice(1).map((a) => a.name + ' 已用 ' + a.w7.pct + '%，' + tail(a).tail) };
}
/** 每個專案六種要處理的條數加總，最多的那種是 worst；多的在前。 */
export function healthOf(h: Health) {
  const all = h.projects.map((p) => {
    const cells = Object.fromEntries(Object.keys(KIND_LABEL).map((k) => [k, p.cells[k]?.n ?? 0]));
    return { name: p.name, cells, sum: Object.values(cells).reduce((a, b) => a + b, 0), worst: Object.keys(cells).reduce((a, b) => (cells[b] > cells[a] ? b : a)) };
  }).sort((a, b) => b.sum - a.sum);
  return { n: all.length, sick: all.filter((p) => p.sum > 0), at: Date.parse(h.at) };
}

export function bigOf(cur: ReviewTask[], prev: ReviewTask[], days: Days, h: Health | null, q: Quota[] | null): Big[] {
  const a = cur.length, b = prev.length, qa = quotaOf(q), hs = h && healthOf(h), top = hs?.sick[0], c = sumUsd(cur), p = sumUsd(prev);
  return [
    { k: 'landed', label: '落地', v: String(a), unit: '個任務', tone: 'flat', s: `近 ${days} 天落地 ${a} 個，` + (a === b ? `和前 ${days} 天一樣` : `比前 ${days} 天${a > b ? '多' : '少'} ${Math.abs(a - b)} 個`), go: V2 + 'weekly', goL: '到週報看做了什麼' },
    { k: 'quota', label: '額度 7d', v: qa ? String(100 - qa.pct) : '—', unit: qa ? '% 剩下' : '', tone: qa?.out ? 'bad' : 'flat', s: qa ? qa.top.name + ' 已用 ' + qa.pct + '%，' + qa.tail : '還沒有 7d 讀數：帳號的 session 跑起來，pane 才會寫', go: V2 + 'spend?view=use', goL: '到花費看用量與額度' },
    { k: 'health', label: '文件健康', v: hs ? String(hs.sick.length) : '—', unit: hs ? '/' + hs.n + ' 個專案要處理' : '', tone: !hs ? 'flat' : top ? 'bad' : 'good', s: !hs ? '檢查中：每個專案要幾秒' : top ? `最嚴重是 ${top.name}：${num(top.cells[top.worst])} 條${KIND_LABEL[top.worst]}` : '每個專案的文件都沒有問題', go: V2 + 'health', goL: '到文件健康逐條修' },
    { k: 'total', label: '花費', v: '$' + num(c), unit: '', tone: toneOf(p ? c / p - 1 : null), s: `近 ${days} 天落地的任務花了 $${num(c)}，` + (p ? `比前 ${days} 天${c >= p ? '多' : '少'} $${num(Math.abs(c - p))}` : `前 ${days} 天沒有紀錄`), go: '#/review/spend?days=' + days, goL: '到花費拆開看' },
  ];
}

function topText(m: Map<string, number>, n: number) {
  const xs = [...m].sort((a, b) => b[1] - a[1]), rest = xs.slice(n);
  return xs.slice(0, n).map(([k, v]) => k + ' ' + num(v)).join('、') + (rest.length ? `、其他 ${rest.length} 個專案 ${num(rest.reduce((s, x) => s + x[1], 0))}` : '');
}
/** 重點：每句帶 n 與證明它的那頁，注意（bad）的排在前面。 */
export function insightsOf(data: ReviewData, h: Health | null, q: Quota[] | null, days: Days, now: number): Insight[] {
  const out: Insight[] = [], add = (tone: Tone, text: string, n: string, href: string, tab: string) => out.push({ tone, text, n, href, tab });
  const w = windowOf(days, now), cur = landedIn(data.tasks, w.from, w.to), prev = landedIn(data.tasks, w.prevFrom, w.prevTo), spend = '#/review/spend?days=' + days;
  const qa = quotaOf(q), hs = h && healthOf(h);
  if (qa) add(qa.out ? 'bad' : 'flat', qa.top.name + ' 的 7d 額度已用 ' + qa.pct + '%，' + (qa.out ? '照這速度' : '') + qa.tail, qa.rest.join('；') || '只有這個帳號有讀數', V2 + 'spend?view=use', '用量與額度');
  if (hs?.sick.length) { const t = hs.sick[0]; add('bad', `${hs.sick.length} 個專案的文件要處理，${t.name} 最多：${num(t.cells[t.worst])} 條${KIND_LABEL[t.worst]}`, `${hs.sick.length}/${hs.n} 個專案 · ${when(hs.at).slice(3)} 檢查`, V2 + 'health', '文件健康'); }
  const rel = [...data.versions].reverse().find((v) => v.date >= w.from && v.date <= w.to);
  if (rel) {
    const af = valueOf('usd', cur.filter((t) => t.ended! >= rel.date)), bf = valueOf('usd', cur.filter((t) => t.ended! < rel.date));
    if (af.n >= 5 && bf.n >= 5 && af.v != null && bf.v) { const d = af.v / bf.v - 1; add(toneOf(d), `${rel.version} 發版後，每個任務的花費${d >= 0 ? '多' : '少'}了 ${pctText(d)}`, `中位數 ${money(bf.v)} → ${money(af.v)} · n=${bf.n} 對 ${af.n}`, spend, '花費'); }
  }
  const cu = valueOf('usd', cur), pu = valueOf('usd', prev);
  if (cu.v != null) { const d = pu.v ? cu.v / pu.v - 1 : null; add(toneOf(d), `每個任務花 ${money(cu.v)}，` + (d == null ? `前 ${days} 天沒有紀錄` : Math.abs(d) < 0.05 ? `和前 ${days} 天差不多` : `比前 ${days} 天${d > 0 ? '多' : '少'} ${pctText(d)}`), `中位數 · 前 ${days} 天 ${fmt('usd', pu.v)} · n=${cu.n} 對 ${pu.n}`, spend, '花費'); }
  const wk = landedIn(data.tasks, now - 7 * DAY, now), by = new Map<string, number>();
  for (const t of wk) by.set(t.project, (by.get(t.project) ?? 0) + 1);
  if (wk.length) add('flat', `近 7 天落地 ${wk.length} 個：` + topText(by, 2), '依落地那天', V2 + 'weekly', '週報');
  const drift = new Map((hs?.sick ?? []).filter((p) => p.cells.drift > 0).map((p) => [p.name, p.cells.drift] as [string, number]));
  const dn = [...drift.values()].reduce((a, b) => a + b, 0);
  if (dn) add('flat', `要重讀的文件 ${num(dn)} 頁：` + topText(drift, 2), '頁面確認後程式又改了', V2 + 'health', '文件健康');
  const pc = priced(cur), total = sumUsd(cur), st = new Map<string, number>();
  for (const t of pc) for (const s of t.stages) st.set(s.stage, (st.get(s.stage) ?? 0) + s.usd);
  const ts = [...st].sort((a, b) => b[1] - a[1])[0];
  if (ts && total > 0) add('flat', `${ts[0]} 站花得最多，占 ${Math.round((100 * ts[1]) / total)}%`, `${money(ts[1])} / ${money(total)}`, spend + '&by=stage', '花費');
  const big = pc.reduce<ReviewTask | null>((m, t) => (!m || t.usd > m.usd ? t : m), null);
  if (big) add('flat', `最貴的一個任務 ${money(big.usd)}：${big.task}`, big.version ?? '沒有版本', spend + '&by=task', '花費');
  if (cur.length > pc.length) add('flat', `${cur.length - pc.length} 個任務沒有花費明細，不算進上面的花費`, `n=${cur.length - pc.length} / ${cur.length}`, V2 + 'explore', '探索');
  return [...out.filter((x) => x.tone === 'bad'), ...out.filter((x) => x.tone !== 'bad')];
}

const sunday = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - d.getDay()); return d.getTime(); };
/** 每週一根（週日起），從期間第一天那週到本週，至少 4 週；值照那週落地的任務算。 */
export function weeksOf(ts: ReviewTask[], k: TaskPick, from: number, now: number): Week[] {
  const last = sunday(now), out: Week[] = [];
  for (let s = Math.min(sunday(from), sunday(last - 21 * DAY)); s <= last; s = sunday(s + 8 * DAY)) {
    const r = valueOf(k, landedIn(ts, s, sunday(s + 8 * DAY) - 1));
    out.push({ s, now: s === last, v: r.v, n: r.n });
  }
  return out;
}
/** 圖上那條虛線：這幾週裡最近一次發版，x 是它在橫軸上的百分比。 */
export function markerOf(versions: ReviewData['versions'], weeks: Week[]) {
  if (!weeks.length) return null;
  const a = weeks[0].s, b = sunday(weeks[weeks.length - 1].s + 8 * DAY), v = [...versions].reverse().find((x) => x.date >= a && x.date < b);
  return v ? { t: v.date, ver: v.version, x: (100 * (v.date - a)) / (b - a) } : null;
}
```

5. Run it and watch it pass.

```bash
cd station-ui && npx vitest run src/v3/review/model.test.ts
```

6. Commit.

```bash
git add station-ui/src/v3/review/model.ts station-ui/src/v3/review/fixtures.ts station-ui/src/v3/review/model.test.ts
git commit -m "feat: station v3 回顧總覽 model — four figures, tiles, 重點, weekly bars"
```

## Task 2: 回顧總覽 page and the sub-tab row

**Files:**
- Modify: `station-ui/src/v3/review/Overview.tsx` — `ReviewOverview`: subnav with period, `rv-big`, `rv-metrics`, `rv-insights`, `rv-chart`
- Modify: `station-ui/src/v3/review/SubNav.tsx` — `SubNav`: 總覽｜花費 in v3, 週報｜文件健康｜探索 linking to today's pages
- Modify: `station-ui/src/v3/review/review.css` — the F5 layout, ported from mockup-F5.html lines 394–476
- Read: `station-ui/src/v3/review/model.ts` — every function Task 1 produces
- Read: `station-ui/src/v3/review/fixtures.ts` — `NOW`, `REVIEW`, `HEALTH`, `QUOTA`
- Read: `station-ui/src/v3/api.ts` — `getJson<T>(path)` throws `ApiError` on a non-2xx
- Read: `station-ui/src/v3/route.ts` — `goV3(page, id?, query?)`
- Read: `station-ui/src/v3/types.ts` — `NowPayload`
- Read: `station-ui/src/lib/review.ts` — `ReviewData` (type-only)
- Read: `station-ui/src/components/Review.css` — `.rv-sub`, `.rv-tabs`, `.rv-tab`, `.rv-sp`, `.rv-m`, `.rv-m-l`, `.rv-delta`
- Read: `station-ui/src/components/Spend.css` — `.sp-seg`
- Read: `.fankeel/build/2026-11-27-station-redesign/mockup-F5.html` — the brief: markup at lines 487–500, script at 561–671
- Read: `.fankeel/build/task-20261127T011637/mockup-review-F5.md` — the fixes to keep: 44px ›, gold 注意, `前期 —`, `verify 失敗等 3 項`
- Test: `station-ui/src/v3/review/Overview.test.tsx`

**Interfaces:**
- Consumes: from Task 1 `daysOf`, `pickOf`, `windowOf`, `landedIn`, `bigOf`, `smallOf`, `insightsOf`, `weeksOf`, `markerOf`, `healthOf`, `quotaOf`, `fmt`, `num`, `KIND_LABEL`, `V2`, types `Health`, `Pick`, `Quota`, `TaskPick`, `Tone`; from E `getJson<T>(path: string): Promise<T>` in `station-ui/src/v3/api.ts` and `goV3(page, id?, query?)` in `station-ui/src/v3/route.ts`; `NowPayload` from `station-ui/src/v3/types.ts`
- Produces: `ReviewOverview(props: { id: string | null, query: URLSearchParams }): JSX.Element` in `station-ui/src/v3/review/Overview.tsx`, root `data-block="review-overview"`. `SubNav(props: { at: 'overview' | 'spend', children?: ReactNode }): JSX.Element` in `station-ui/src/v3/review/SubNav.tsx`, `data-block="rv-subnav"`.

**Flows:** F5

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `station-ui/src/v3/review/Overview.test.tsx`:

```tsx
// covers: v3-review#review-overview
// covers: v3-review#rv-subnav
// covers: v3-review#rv-big
// covers: v3-review#rv-metrics
// covers: v3-review#rv-insights
// covers: v3-review#rv-chart
// station-ui/src/v3/review/Overview.test.tsx — 回顧總覽：四個大數字、重點注意在前、按一格換圖、期間與子分頁連結；只讀三個小端點。
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { getJson } from '../api';
import { goV3 } from '../route';
import { HEALTH, NOW, QUOTA, REVIEW } from './fixtures';
import { ReviewOverview } from './Overview';
vi.mock('../api', () => ({ getJson: vi.fn() }));
vi.mock('../route', () => ({ goV3: vi.fn() }));
const BODY: Record<string, unknown> = { '/station/review.json': REVIEW, '/station/docs-health': HEALTH, '/station/v3/now.json': { quota: QUOTA } };
const page = (q = '') => render(<ReviewOverview id={null} query={new URLSearchParams(q)} />);

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: NOW }); vi.mocked(getJson).mockImplementation(((p: string) => Promise.resolve(BODY[p])) as never); });
afterEach(() => { vi.useRealTimers(); vi.clearAllMocks(); });
describe('ReviewOverview', () => {
  it('draws the four figures from review.json, docs-health and now.json only, and puts 注意 first in 重點', async () => {
    const { container } = page();
    expect(await screen.findByText('最嚴重是 Telung：55,170 條壞連結')).toBeTruthy();
    expect(screen.getByText('近 30 天落地 7 個，比前 30 天多 4 個')).toBeTruthy();
    expect(screen.getByText('帳號 2 已用 9%，約週日 12:00 用完')).toBeTruthy();
    expect(vi.mocked(getJson).mock.calls.map((c) => c[0]).sort()).toEqual(['/station/docs-health', '/station/review.json', '/station/v3/now.json']);
    expect(container.querySelectorAll('[data-block="review-overview"] [data-block="rv-big"] .ro-go')).toHaveLength(4);
    expect(screen.getByText('verify 失敗 等 3 項')).toBeTruthy();
    const tones = [...container.querySelectorAll('[data-block="rv-insights"] li')].map((li) => li.getAttribute('data-tone'));
    expect(tones.slice(0, 4)).toEqual(['bad', 'bad', 'bad', 'flat']);
    expect(screen.getByRole('link', { name: /^看文件健康：「2 個專案/ }).getAttribute('href')).toBe('/#/review/health');
  });
  it('a tile press swaps the chart through the hash, and the period buttons set p', async () => {
    const { container } = page('pick=landed');
    expect(await screen.findByRole('heading', { name: /每週落地幾個任務/ })).toBeTruthy();
    expect(container.querySelectorAll('.ro-col')).toHaveLength(5);
    expect(container.querySelector('.ro-ver')?.textContent).toBe('0.262.0 發版 11/17');
    fireEvent.click(screen.getByRole('button', { name: /^時長/ }));
    expect(String(vi.mocked(goV3).mock.calls[0][2])).toBe('pick=ms');
    fireEvent.click(screen.getByRole('button', { name: '7d' }));
    expect(String(vi.mocked(goV3).mock.calls[1][2])).toBe('pick=landed&p=7d');
  });
  it("links 週報, 文件健康 and 探索 to today's pages, and shows a read error with a retry", async () => {
    vi.mocked(getJson).mockImplementation(((p: string) => (p === '/station/review.json' ? Promise.reject(new Error('serve 回了 500')) : Promise.resolve(BODY[p]))) as never);
    page();
    expect((await screen.findByRole('alert')).textContent).toContain('serve 回了 500');
    expect(screen.getByRole('link', { name: '週報' }).getAttribute('href')).toBe('/#/review/weekly');
    expect(screen.getByRole('link', { name: '總覽' }).getAttribute('aria-current')).toBe('page');
    fireEvent.click(screen.getByRole('button', { name: /重新讀取/ }));
    expect(vi.mocked(getJson).mock.calls.filter((c) => c[0] === '/station/review.json')).toHaveLength(2);
  });
});
```

2. Run it and watch it fail on the missing `./Overview`.

```bash
cd station-ui && npx vitest run src/v3/review/Overview.test.tsx
```

3. Write the sub-tab row. In `station-ui/src/v3/review/SubNav.tsx`:

```tsx
// station-ui/src/v3/review/SubNav.tsx — 回顧的子分頁列（mockup-F5、F4 的 rv-subnav）：總覽、花費在 v3；週報、文件健康、探索連到今天的頁（spec §6）。
import type { ReactNode } from 'react';
import '@/components/Review.css';

const TABS: [string, string, string][] = [['overview', '總覽', '#/review'], ['spend', '花費', '#/review/spend'], ['weekly', '週報', '/#/review/weekly'], ['health', '文件健康', '/#/review/health'], ['explore', '探索', '/#/review/explore']];

export function SubNav({ at, children }: { at: 'overview' | 'spend'; children?: ReactNode }) {
  return (
    <div className="rv-sub" data-block="rv-subnav">
      <nav className="rv-tabs" aria-label="回顧的子分頁">
        {TABS.map(([k, label, href]) => <a key={k} className="rv-tab" data-action="sub-tab" href={href} aria-current={k === at ? 'page' : undefined}><span>{label}</span></a>)}
      </nav>
      <span className="rv-sp" />
      {children}
    </div>
  );
}
```

4. Write the page. In `station-ui/src/v3/review/Overview.tsx`:

```tsx
// station-ui/src/v3/review/Overview.tsx — 回顧總覽（spec §6、mockup-F5.html）：四個大數字答 Q7，其他指標一小列，重點是主體，右邊是每週長條。
// /station/review.json、/station/docs-health 與 /station/v3/now.json（額度）各讀一次，不進 3 秒輪詢；期間 p 與選中的那格 pick 在 hash query。
import { useEffect, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { ChevronRight, CircleAlert, CircleCheck, CircleDashed, Coins, Gauge, HeartPulse, Hourglass, Inbox, Minus, PackageCheck, RefreshCw, Timer, TrendingDown, TrendingUp, Undo2, Wallet } from 'lucide-react';
import '@/components/Spend.css';
import type { ReviewData } from '@/lib/review';
import { getJson } from '../api';
import { goV3 } from '../route';
import type { NowPayload } from '../types';
import { SubNav } from './SubNav';
import { bigOf, daysOf, fmt, healthOf, insightsOf, KIND_LABEL, landedIn, markerOf, num, pickOf, quotaOf, smallOf, V2, weeksOf, windowOf } from './model';
import type { Health, Pick, Quota, TaskPick, Tone } from './model';
import './review.css';
type Got<T> = { st: 'loading' } | { st: 'error'; why: string } | { st: 'ok'; data: T };
function useOnce<T>(path: string, tick: number): Got<T> {
  const [s, setS] = useState<Got<T>>({ st: 'loading' });
  useEffect(() => {
    let live = true; setS({ st: 'loading' });
    getJson<T>(path).then((data) => { if (live) setS({ st: 'ok', data }); }, (e: unknown) => { if (live) setS({ st: 'error', why: e instanceof Error ? e.message : String(e) }); });
    return () => { live = false; };
  }, [path, tick]);
  return s;
}

const STAT: Record<Tone, [typeof Minus, string]> = { bad: [CircleAlert, '注意'], good: [CircleCheck, '變好'], flat: [Minus, '一般'] };
const St = ({ tone }: { tone: Tone }) => { const [I, t] = STAT[tone]; return <span className="ro-st" data-tone={tone}><I aria-hidden="true" />{t}</span>; };
const BIG_ICON = { landed: PackageCheck, quota: Gauge, health: HeartPulse, total: Wallet };
const SMALL_ICON = { usd: Coins, ms: Timer, gateWaitMs: Hourglass, backs: Undo2 };
const TITLE: Record<Pick, [string, string]> = { usd: ['每週：每個任務花多少', '中位數'], ms: ['每週：每個任務做多久', '中位數，開始到 land'], gateWaitMs: ['每週：每個任務等你多久', '中位數，停在關卡的時間'], backs: ['每週：有退回的任務占幾成', '退回上一站的比例'],
  landed: ['每週落地幾個任務', '依落地那天'], total: ['每週落地的任務花了多少', '沒有花費明細的不計'], quota: ['額度：每個帳號的 7d', '讀數來自 Claude Code 狀態列'], health: ['哪些專案的文件要處理', '依要處理的條數排，前 5 名'] };
const GO: Record<Pick, [string, string]> = { usd: ['#/review/spend', '到花費拆開看'], total: ['#/review/spend', '到花費拆開看'], ms: [V2 + 'explore', '到探索逐筆看'], gateWaitMs: [V2 + 'explore', '到探索逐筆看'], backs: [V2 + 'explore', '到探索逐筆看'],
  landed: [V2 + 'weekly', '到週報看做了什麼'], quota: [V2 + 'spend?view=use', '到花費看用量與額度'], health: [V2 + 'health', '到文件健康逐條修'] };
const md = (t: number) => { const d = new Date(t); return d.getMonth() + 1 + '/' + d.getDate(); };

function State({ s, what, retry }: { s: Got<unknown>; what: string; retry(): void }) {
  if (s.st === 'loading') return <div data-state="loading" aria-busy="true"><span className="ro-sk" /><span className="sr-only">讀取{what}</span></div>;
  if (s.st === 'error') return <p className="ro-state" role="alert"><CircleAlert aria-hidden="true" />讀不到{what}：{s.why}。確認 station serve 在跑，再讀一次。<button type="button" className="ro-link" data-action="retry" onClick={retry}><RefreshCw aria-hidden="true" />重新讀取</button></p>;
  return null;
}

function Bars({ k, data, from, now }: { k: TaskPick; data: ReviewData; from: number; now: number }) {
  const ws = weeksOf(data.tasks, k, from, now), mk = markerOf(data.versions, ws), peak = Math.max(k === 'backs' ? 0.01 : 1e-9, ...ws.map((w) => w.v ?? 0));
  const label = TITLE[k].join('，') + '，' + ws.length + ' 週' + (mk ? '；' + mk.ver + ' 在 ' + md(mk.t) + ' 發版' : '');
  return (
    <div className="ro-plot">
      <div className="ro-bars" role="img" aria-label={label} style={{ '--n': ws.length } as CSSProperties}>
        <div className="ro-cols">
          {ws.map((w) => <div key={w.s} className="ro-col" data-now={w.now ? '' : undefined} title={md(w.s) + ' 那週 · ' + fmt(k, w.v) + ' · n=' + w.n}>{w.v != null && w.n ? <><span className="ro-v">{fmt(k, w.v)}</span><i style={{ blockSize: `calc((100% - 24px) * ${(w.v / peak).toFixed(4)})` }} /></> : <span className="ro-v">—</span>}</div>)}
          {mk && <span className="ro-ver" style={{ insetInlineStart: mk.x.toFixed(2) + '%' }} data-end={mk.x > 60 ? '' : undefined}><b>{mk.ver} 發版 {md(mk.t)}</b></span>}
        </div>
        <div className="ro-xl" aria-hidden="true">{ws.map((w) => <span key={w.s} data-now={w.now ? '' : undefined}>{w.now ? '本週' : md(w.s)}<small>n={w.n}</small></span>)}</div>
      </div>
    </div>
  );
}
function HealthBars({ h }: { h: Health }) {
  const hs = healthOf(h), top = hs.sick.slice(0, 5), rest = hs.sick.slice(5), peak = top[0]?.sum || 1;
  const row = (name: string, v: number, sub: string) => <li key={name}><span className="nm" dir="auto">{name}</span><span className="tr" aria-hidden="true"><i style={{ inlineSize: Math.max(0.5, (100 * v) / peak).toFixed(1) + '%' }} /></span><span className="vl">{num(v)} 條<small title={sub}>{sub}</small></span></li>;
  return <><ul className="ro-hb">{top.map((p) => row(p.name, p.sum, '多半是' + KIND_LABEL[p.worst]))}{rest.length > 0 && row('其他 ' + rest.length + ' 個專案', rest.reduce((a, p) => a + p.sum, 0), rest.map((p) => p.name).join('、'))}</ul><p className="ro-foot">{hs.n - hs.sick.length} 個專案沒有問題；沒人查的檔不算缺陷，不列。</p></>;
}
function QuotaBars({ q }: { q: Quota[] }) {
  const qa = quotaOf(q);
  return <><ul className="ro-hb">{q.map((a) => <li key={a.key}><span className="nm" dir="auto">{a.name}</span><span className="tr" aria-hidden="true"><i style={{ inlineSize: (a.w7.pct ?? 0) + '%' }} data-warn={qa?.out && a.key === qa.top.key ? '' : undefined} /></span><span className="vl">{a.w7.pct == null ? '—' : a.w7.pct + '%'}<small>{a.w7.pct == null ? '沒有 7d 讀數' : '剩 ' + (100 - a.w7.pct) + '%'}</small></span></li>)}</ul>
    {qa && <p className="ro-foot">{qa.top.name + ' 的 7d 已用 ' + qa.pct + '%，' + (qa.out ? '照這週的速度' : '') + qa.tail + (qa.rest.length ? '；' + qa.rest.join('；') : '') + '。'}</p>}</>;
}
function Chart({ pick, data, health, quota, from, now, retry }: { pick: Pick; data: ReviewData; health: Got<Health>; quota: Got<NowPayload>; from: number; now: number; retry(): void }) {
  const [t, sub] = TITLE[pick], [href, goL] = GO[pick];
  let body: ReactNode;
  if (pick === 'health') body = health.st === 'ok' ? <HealthBars h={health.data} /> : <State s={health} what="文件健康" retry={retry} />;
  else if (pick === 'quota') body = quota.st === 'ok' ? <QuotaBars q={quota.data.quota} /> : <State s={quota} what="額度" retry={retry} />;
  else body = <Bars k={pick} data={data} from={from} now={now} />;
  return <section className="ro-chart" data-block="rv-chart" aria-labelledby="h-chart"><div className="ro-chart-h"><h2 className="ro-h2" id="h-chart">{t}<span>{sub}</span></h2><a className="ro-link" href={href} data-action="open-detail">{goL}<ChevronRight aria-hidden="true" /></a></div>{body}</section>;
}

export function ReviewOverview({ query }: { id: string | null; query: URLSearchParams }) {
  const [tick, setTick] = useState(0), retry = () => setTick((n) => n + 1);
  const rv = useOnce<ReviewData>('/station/review.json', tick), hl = useOnce<Health>('/station/docs-health', tick), nw = useOnce<NowPayload>('/station/v3/now.json', tick);
  const days = daysOf(query), pick = pickOf(query), now = Date.now(), w = windowOf(days, now);
  const set = (k: 'p' | 'pick', v: string) => { const n = new URLSearchParams(query); n.set(k, v); goV3('review', undefined, n); };
  const health = hl.st === 'ok' ? hl.data : null, quota = nw.st === 'ok' ? nw.data.quota : null;
  const seg = <div className="sp-seg" role="group" aria-label="期間">{(['7d', '30d', '90d'] as const).map((p) => <button key={p} type="button" data-action="set-period" aria-pressed={days === parseInt(p, 10)} onClick={() => set('p', p)}>{p}</button>)}</div>;
  let body: ReactNode;
  if (rv.st !== 'ok') body = <State s={rv} what="回顧紀錄" retry={retry} />;
  else {
    const cur = landedIn(rv.data.tasks, w.from, w.to), prev = landedIn(rv.data.tasks, w.prevFrom, w.prevTo), ins = insightsOf(rv.data, health, quota, days, now), miss = rv.data.missing;
    body = <>
      <div className="ro-kpi" data-block="rv-kpi">
        <section className="ro-big" data-block="rv-big" aria-label="這段期間：落地、額度、文件健康、花費。按一格，右下的圖換成它；右上角 › 點進細節頁">
          {bigOf(cur, prev, days, health, quota).map((b) => { const I = BIG_ICON[b.k]; return (
            <div key={b.k} className="ro-t">
              <button type="button" className="rv-m ro-bm" data-action="pick-metric" aria-pressed={pick === b.k} onClick={() => set('pick', b.k)}>
                <span className="ro-bm-l"><St tone={b.tone} /><span aria-hidden="true">·</span><I aria-hidden="true" />{b.label}</span>
                <span className="ro-bm-v">{b.v}{b.unit && <small>{b.unit}</small>}</span>
                <span className="ro-bm-s" dir="auto" title={b.s}>{b.s}</span>
              </button>
              <a className="ro-go" href={b.go} data-action="open-detail" aria-label={b.label + '：' + b.goL} title={b.goL}><ChevronRight aria-hidden="true" /></a>
            </div>); })}
        </section>
        <div className="ro-small" data-block="rv-metrics" role="group" aria-label="其他指標，按一格，右下的圖換成它的每週長條">
          {smallOf(cur, prev).map((m) => { const I = SMALL_ICON[m.k], D = m.tone === 'flat' ? Minus : m.up ? TrendingUp : TrendingDown; return (
            <button key={m.k} type="button" className="rv-m ro-sm" data-action="pick-metric" aria-pressed={pick === m.k} title={m.title} onClick={() => set('pick', m.k)}>
              <span className="rv-m-l"><I aria-hidden="true" />{m.label}</span><span className="ro-sm-v">{m.v}</span>
              <span className="ro-sm-d">{m.d ? <span className="rv-delta" data-tone={m.tone}><D aria-hidden="true" />{m.d}</span> : <span>前期 —</span>}</span>
            </button>); })}
          {miss.length > 0 && <div className="rv-m ro-sm" aria-disabled="true" title={miss.join('、') + '：這幾項還沒寫進 session 紀錄，收集後各自變成一格'}><span className="rv-m-l"><CircleDashed aria-hidden="true" />還沒收集</span><span className="ro-gap">{miss[0] + ' 等 ' + miss.length + ' 項'}</span></div>}
        </div>
      </div>
      <div className="ro-main" data-block="rv-main">
        <section className="ro-ins" data-block="rv-insights" aria-labelledby="h-ins">
          <h2 className="ro-h2" id="h-ins">重點<span>近 {days} 天 · 注意 {ins.filter((x) => x.tone === 'bad').length} 句排在前面 · 右邊點進證明它的那頁</span></h2>
          {ins.length ? <ul tabIndex={0} aria-label="重點，注意的排在前面">{ins.map((x, i) => (
            <li key={i} data-tone={x.tone} data-split={x.tone === 'bad' && ins[i + 1]?.tone !== 'bad' ? '' : undefined}>
              <St tone={x.tone} /><span className="ro-in-t" dir="auto" title={x.text}>{x.text}</span><span className="ro-in-n" title={x.n}>{x.n}</span>
              <a className="ro-link" data-action="open-insight" href={x.href} aria-label={'看' + x.tab + '：「' + x.text.slice(0, 40) + '」的依據'}>看{x.tab}<ChevronRight aria-hidden="true" /></a>
            </li>))}</ul> : <p className="ro-state" data-state="empty"><Inbox aria-hidden="true" />這段期間沒有落地的任務。把期間拉長到 90d 看看。</p>}
        </section>
        <Chart pick={pick} data={rv.data} health={hl} quota={nw} from={w.from} now={now} retry={retry} />
      </div>
    </>;
  }
  return <div className="ro" data-block="review-overview"><SubNav at="overview">{seg}</SubNav><div className="ro-body">{body}</div></div>;
}
```


5. Write the styles. In `station-ui/src/v3/review/review.css`:

```css
/* station-ui/src/v3/review/review.css — 回顧總覽（mockup-F5.html）：KPI 兩列，重點與每週長條並排；1440×900 不捲頁，重點清單在自己的框裡捲。 */
.ro { display: flex; flex-direction: column; block-size: 100%; min-block-size: 0; }
.ro .rv-sub { flex-shrink: 0; }
.ro-body { flex: 1; min-block-size: 0; display: grid; grid-template-rows: auto minmax(0, 1fr); gap: 16px; padding: 16px 24px 24px; }
.ro-kpi { display: grid; gap: 8px; min-inline-size: 0; }
.ro-big { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
.ro-small { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)) minmax(0, 1.3fr); gap: 8px; }
.ro-t { position: relative; display: grid; min-inline-size: 0; }
.ro-bm { min-inline-size: 0; padding: 16px 48px 16px 16px; gap: 4px; align-content: start; }
.ro-bm-l { display: flex; align-items: center; gap: 8px; font-size: 14px; color: var(--sd-muted-ink); }
.ro-bm-l > svg, .ro-st svg, .ro-go svg, .ro-link svg { inline-size: 16px; block-size: 16px; flex-shrink: 0; }
.ro-bm-v { display: flex; align-items: baseline; gap: 8px; font-size: 32px; font-weight: 600; line-height: 1.2; font-variant-numeric: tabular-nums; white-space: nowrap; }
.ro-bm-v small { font-size: 14px; font-weight: 500; color: var(--sd-muted-ink); }
.ro-bm-s { min-block-size: calc(2 * 1.7em); font-size: 14px; line-height: 1.7; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
.ro-sm { min-inline-size: 0; display: flex; align-items: center; gap: 8px 16px; min-block-size: 56px; padding: 8px 16px; }
.ro-sm .rv-m-l { flex-shrink: 0; white-space: nowrap; }
.ro-sm-v { font-size: 18px; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
.ro-sm-d, .ro-gap { display: flex; align-items: center; gap: 8px; min-inline-size: 0; font-size: 12px; color: var(--sd-muted-ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ro-sm .rv-delta[data-tone=bad], .ro-st[data-tone=bad] { color: var(--sd-warn); }
.ro-st[data-tone=good] { color: var(--sd-ok); }
.ro-go { position: absolute; inset-block-start: 4px; inset-inline-end: 4px; display: grid; place-items: center; inline-size: 44px; block-size: 44px; border-radius: 6px; color: var(--sd-muted-ink); }
.ro-go:hover, .ro-link:hover { background: var(--muted); color: var(--foreground); }
.ro-st { display: inline-flex; align-items: center; gap: 4px; flex-shrink: 0; font-size: 13px; font-weight: 600; color: var(--sd-muted-ink); white-space: nowrap; }
.ro-main { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: 16px; min-block-size: 0; }
.ro-ins, .ro-chart { display: flex; flex-direction: column; gap: 8px; min-block-size: 0; min-inline-size: 0; }
.ro-h2 { display: flex; flex: 1; flex-wrap: wrap; align-items: baseline; gap: 4px 16px; margin: 0; font-size: 16px; font-weight: 600; }
.ro-h2 span { font-size: 13px; font-weight: 400; color: var(--sd-muted-ink); }
.ro-ins ul { flex: 1; min-block-size: 0; overflow: auto; overscroll-behavior: contain; margin: 0; padding: 0; list-style: none; }
.ro-ins li { display: grid; grid-template-columns: 64px minmax(0, 1fr) minmax(0, max-content) auto; align-items: center; gap: 16px; min-block-size: 44px; padding-inline-start: 8px; border-block-end: 1px solid var(--border); }
.ro-ins li[data-split] { border-block-end-color: color-mix(in oklch, var(--foreground) 24%, transparent); }
.ro-in-t { min-inline-size: 0; font-size: 15px; line-height: 1.7; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ro-in-n { max-inline-size: 240px; font-size: 12px; color: var(--sd-muted-ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-variant-numeric: tabular-nums; }
.ro-link { display: inline-flex; align-items: center; gap: 4px; min-block-size: 44px; padding-inline: 8px; border: 0; border-radius: 6px; background: none; color: var(--foreground); font-size: 13px; white-space: nowrap; cursor: pointer; }
.ro-chart-h { display: flex; align-items: center; gap: 8px; min-block-size: 44px; }
.ro-plot { position: relative; flex: 1; min-block-size: 0; }
.ro-bars { position: absolute; inset: 0; display: grid; grid-template-rows: minmax(0, 1fr) auto; padding-block-start: 32px; }
.ro-cols, .ro-xl { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); }
.ro-cols { position: relative; min-block-size: 0; border-block-end: 1px solid var(--border); }
.ro-col { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; min-inline-size: 0; block-size: 100%; }
.ro-col i, .ro-hb .tr i { display: block; min-block-size: 1px; border-radius: 2px; background: var(--chart-2); }
.ro-col i { inline-size: min(56px, 62%); }
.ro-col[data-now] i, .ro-hb .tr i[data-warn] { background: var(--sd-warn); }
.ro-v { margin-block-end: 4px; font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
.ro-xl { padding-block-start: 8px; }
.ro-xl span { display: grid; justify-items: center; font-size: 12px; color: var(--sd-muted-ink); white-space: nowrap; }
.ro-xl span[data-now] { color: var(--sd-warn); font-weight: 600; }
.ro-ver { position: absolute; inset-block: -28px 0; inline-size: 2px; background: repeating-linear-gradient(to bottom, var(--foreground) 0 4px, transparent 4px 8px); pointer-events: none; }
.ro-ver b { position: absolute; inset-block-start: 0; inset-inline-start: 8px; font-size: 12px; white-space: nowrap; }
.ro-ver[data-end] b { inset-inline-start: auto; inset-inline-end: 8px; }
.ro-hb { display: grid; gap: 8px; align-content: start; margin: 0; padding: 0; list-style: none; }
.ro-hb li { display: grid; grid-template-columns: minmax(0, 132px) minmax(0, 1fr) minmax(0, max-content); align-items: center; gap: 8px 16px; font-size: 13px; line-height: 1.7; }
.ro-hb .nm { font-weight: 600; overflow-wrap: anywhere; }
.ro-hb .tr { display: block; block-size: 16px; border-radius: 2px; background: var(--muted); }
.ro-hb .tr i { block-size: 100%; min-inline-size: 2px; }
.ro-hb .vl { font-variant-numeric: tabular-nums; text-align: end; white-space: nowrap; }
.ro-hb .vl small { display: block; max-inline-size: 16rem; font-size: 12px; color: var(--sd-muted-ink); overflow: hidden; text-overflow: ellipsis; }
.ro-foot { margin: 0; font-size: 13px; line-height: 1.7; color: var(--sd-muted-ink); }
.ro-sk { display: block; inline-size: 60%; block-size: 24px; border-radius: 6px; background: var(--muted); }
.ro-state { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; margin: 0; font-size: 14px; line-height: 1.7; }
.ro-state svg { inline-size: 18px; block-size: 18px; flex-shrink: 0; }
.ro-state[role=alert] svg { color: var(--destructive); }
.ro-go:focus-visible, .ro-link:focus-visible, .ro-ins ul:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
```

6. Run it and watch it pass.

```bash
cd station-ui && npx vitest run src/v3/review/Overview.test.tsx
```

7. Commit.

```bash
git add station-ui/src/v3/review/Overview.tsx station-ui/src/v3/review/SubNav.tsx station-ui/src/v3/review/review.css station-ui/src/v3/review/Overview.test.tsx
git commit -m "feat: station v3 回顧總覽 page — four figures, 重點, weekly bars, sub-tabs"
```

## Task 3: 回顧・花費 page and the review registration

**Files:**
- Modify: `station-ui/src/v3/review/Spend.tsx` — `ReviewSpend`: the control row, the table with sparklines and the 單價 cell, the detail panel
- Modify: `station-ui/src/v3/review/spend.css` — the F4 layout, ported from mockup-F4.html lines 28–136
- Modify: `station-ui/src/v3/review/index.ts` — `registerPage('review', ReviewOverview)` and `registerPage('spend', ReviewSpend)`
- Read: `station-ui/src/v3/review/SubNav.tsx` — `SubNav`
- Read: `station-ui/src/v3/review/Overview.tsx` — `ReviewOverview`, for the registration
- Read: `station-ui/src/v3/review/fixtures.ts` — `LONG`
- Read: `station-ui/src/v3/api.ts` — `usePoll<T>(path, ms?)`, `getJson<T>(path)`
- Read: `station-ui/src/v3/route.ts` — `goV3(page, id?, query?)`
- Read: `station-ui/src/v3/pages.ts` — `registerPage(page, component)`
- Read: `station-ui/src/v3/types.ts` — `SpendPayload`, `By`, `Kind`, `NowPayload`
- Read: `station-ui/src/components/Spend.css` — `--sp-0…5`, `.sp-seg`, `.sp-two`, `.sp-two-m`, `.sp-two-a`
- Read: `.fankeel/build/2026-11-27-station-redesign/mockup-F4.html` — the brief: markup at lines 160–190, script at 219–458
- Read: `.fankeel/build/task-20261127T011637/mockup-review-F4.md` — the fixes to keep: 72px daily chart, 13px heat rows, 2-line clamp, `.f4-price` 44px
- Test: `station-ui/src/v3/review/Spend.test.tsx`

**Interfaces:**
- Consumes: `SubNav(props: { at: 'overview' | 'spend', children?: ReactNode })` from Task 2; `ReviewOverview` from Task 2; `LONG` from Task 1's `fixtures.ts`; from E1: `usePoll` and `getJson<T>(path: string): Promise<T>` in `station-ui/src/v3/api.ts`, `goV3(page, id?, query?)` in `station-ui/src/v3/route.ts`, `registerPage(page: string, component)` in `station-ui/src/v3/pages.ts`, and `SpendPayload`, `By`, `Kind`, `NowPayload` in `station-ui/src/v3/types.ts`. `SpendPayload.rows[].pct` is a fraction and goes unused here, since the share is computed from `usd / total`. Under `by=stage`, `detail.heat.stages` holds agent types (plan B, Task 2).
- Produces: in `station-ui/src/v3/review/Spend.tsx`: `ReviewSpend(props: { id: string | null, query: URLSearchParams }): JSX.Element`, with root `data-block="review-spend"`. Also `specOf(q: URLSearchParams): { days: 7 | 30 | 90, by: By, account: string | null, row: string | null }`, `pathOf(spec): string`, `pairOf(by: By): [Part, Part]`, `topOf(rec: Record<string, number>, n: number): { key: string, usd: number }[]`, `levelOf(v: number, max: number): number` and `sparkPoints(v: number[]): string | null`. `station-ui/src/v3/review/index.ts` registers `'review'` and `'spend'`, and E's `main.tsx` glob imports it.

**Flows:** F4

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `station-ui/src/v3/review/Spend.test.tsx`:

```tsx
// covers: v3-spend#review-spend
// covers: v3-spend#spend-controls
// covers: v3-spend#spend-table
// covers: v3-spend#spend-detail
// station-ui/src/v3/review/Spend.test.tsx — 回顧・花費：hash query 組成唯一一條 /station/v3/spend、表格加其他、model 的單價收一格、選中一列的細節、Esc 回到全部、兩頁登記。
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { usePoll } from '../api';
import { registerPage } from '../pages';
import { goV3 } from '../route';
import type { SpendPayload } from '../types';
import { LONG } from './fixtures';
import { levelOf, pairOf, pathOf, ReviewSpend, specOf, topOf } from './Spend';

vi.mock('../api', () => ({ usePoll: vi.fn(), getJson: vi.fn(() => Promise.resolve({ quota: [{ key: 'a2', name: '帳號 2' }] })) }));
vi.mock('../route', () => ({ goV3: vi.fn() }));
vi.mock('../pages', () => ({ registerPage: vi.fn() }));
const DAYS = Array.from({ length: 30 }, (_, i) => new Date(2026, 9, 29 + i, 12).toISOString().slice(0, 10));
const SID = '0f3c9a1e-2b4d-4c6e-8f00-123456789abc';
const row = (key: string, label: string, usd: number, prices: SpendPayload['rows'][number]['prices'] = null) => ({ key, label, usd, pct: usd / 9673.29, main: usd * 0.4, agent: usd * 0.6, spark: DAYS.map((_, i) => (i === 20 ? 400 : 50)), prices });
const P: SpendPayload = { days: 30, by: 'task', account: null, total: 9673.29, avgPerDay: 322.44, rows: [row('t1', 'TODO 全表盤點', 3323.45), row('t2', LONG, 458.43)], other: { n: 310, usd: 5891.41 }, selected: null,
  detail: { label: '全部', daily: DAYS.map((day) => ({ day, usd: 300 })), kinds: { cacheRead: 5000, cacheWrite1h: 2500, cacheWrite5m: 1200, output: 900, input: 73.29 }, models: { 'claude-opus-4-5': 9000, 'claude-haiku-4-5': 673.29 },
    agents: { '主 session': 4000, implementer: 3000, reviewer: 1500, Explore: 700, planner: 300, verifier: 173.29 }, heat: { stages: ['build', 'plan', 'design'], days: DAYS, cells: [DAYS.map((_, i) => (i === 3 ? 80 : 10)), DAYS.map(() => 2), DAYS.map(() => 0)] } } };
const poll = (p: SpendPayload | null, error: string | null = null) => vi.mocked(usePoll).mockReturnValue({ data: p, error, loading: false });
const page = (q: string) => render(<ReviewSpend id={null} query={new URLSearchParams(q)} />);
afterEach(() => vi.clearAllMocks());

describe('ReviewSpend', () => {
  it('builds one /station/v3/spend path from the hash query; pairs, top-N plus 其他, five heat levels', () => {
    expect(pathOf(specOf(new URLSearchParams('days=90&by=model&account=a2&row=m1')))).toBe('/station/v3/spend?days=90&by=model&account=a2&row=m1');
    expect(specOf(new URLSearchParams('days=5&by=x'))).toEqual({ days: 30, by: 'task', account: null, row: null });
    expect([pairOf('kind'), pairOf('model'), pairOf('stage')]).toEqual([['models', 'agents'], ['kinds', 'agents'], ['kinds', 'models']]);
    expect(topOf({ a: 5, b: 4, c: 3, d: 2, e: 1, f: 1 }, 4).map((x) => x.key)).toEqual(['a', 'b', 'c', 'd', '其他 2 個']);
    expect([0, 0.4, 1, 2, 5, 10].map((v) => levelOf(v, 10))).toEqual([0, 1, 2, 3, 4, 5]);
  });
  it('lists the rows plus 其他, picks a row through the hash, and offers the accounts', async () => {
    poll(P);
    const { container } = page('by=task');
    expect(vi.mocked(usePoll).mock.calls[0][0]).toBe('/station/v3/spend?days=30&by=task');
    expect(screen.getByText('$9,673.29')).toBeTruthy();
    expect(container.querySelector('[data-block="review-spend"] [data-block="spend-table"] .f4-rest')?.textContent).toMatch(/^其他 310 個/);
    expect(screen.getByText('沒選任何一列，所以是全部')).toBeTruthy();
    expect(screen.getByTitle(LONG).className).toBe('f4-name');
    fireEvent.click(screen.getByTitle('TODO 全表盤點').closest('button')!);
    expect(String(vi.mocked(goV3).mock.calls[0][2])).toBe('by=task&row=t1');
    expect(await screen.findByRole('option', { name: '帳號 2' })).toBeTruthy();
  });
  it('by model folds the five prices into one 單價 cell that opens in place', () => {
    poll({ ...P, by: 'model', rows: [row('claude-opus-4-5', 'claude-opus-4-5', 9000, { input: 5, output: 25, cacheRead: 0.5, cacheWrite5m: 6.25, cacheWrite1h: 10 }), row('kimi-k2', 'kimi-k2', 673.29)] });
    page('by=model');
    const b = screen.getByRole('button', { name: /^單價：input \$5\.00/ });
    expect(b.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(b);
    expect(document.getElementById('f4-p-claude-opus-4-5')?.textContent).toContain('cache write 1h$10.00');
    expect((screen.getByRole('button', { name: '不在價目表' }) as HTMLButtonElement).disabled).toBe(true);
  });
  it('a selected session outside the top 8 heads the detail from detail.label, links its task page, and Escape clears it', () => {
    poll({ ...P, by: 'session', selected: SID, detail: { ...P.detail, label: LONG } });
    page('by=session&row=' + SID);
    expect(screen.getByText('選中的 session · 0f3c9a1e')).toBeTruthy();
    expect(screen.getByRole('heading', { name: LONG })).toBeTruthy();
    expect(screen.getByText('主 session $4,000.00 · agent 與 workflow $5,673.29')).toBeTruthy();
    expect(screen.getByRole('link', { name: /開這個任務的任務頁/ }).getAttribute('href')).toBe('#/task/' + SID);
    expect(screen.getByText(/哪天哪個 stage 花最多/)).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(String(vi.mocked(goV3).mock.calls.at(-1)![2])).toBe('by=session');
  });
  it('says why when the spend endpoint fails, and registers both review pages', async () => {
    poll(null, 'no such session');
    page('');
    expect(screen.getByRole('alert').textContent).toContain('no such session');
    await import('./index');
    expect(vi.mocked(registerPage).mock.calls.map((c) => c[0])).toEqual(['review', 'spend']);
  });
});
```

2. Run it and watch it fail on the missing `./Spend`.

```bash
cd station-ui && npx vitest run src/v3/review/Spend.test.tsx
```

3. Write the page. In `station-ui/src/v3/review/Spend.tsx`:

```tsx
// station-ui/src/v3/review/Spend.tsx — 回顧・花費（spec §6、mockup-F4.html）：一列控制（期間｜依什麼分｜帳號），左表每列帶走勢線、model 那一拆把五個單價收進一格，右邊跟著選中的那一列。
// 只讀 GET /station/v3/spend（SpendPayload）與 /station/v3/now.json 的帳號名；days、by、account、row 都在 hash query。
import { useEffect, useState } from 'react';
import { ArrowUpRight, ChevronDown, CircleAlert, X } from 'lucide-react';
import '@/components/Spend.css';
import { getJson, usePoll } from '../api';
import { goV3 } from '../route';
import type { By, Kind, NowPayload, SpendPayload } from '../types';
import { SubNav } from './SubNav';
import './spend.css';
type Part = 'kinds' | 'models' | 'agents';
type Spec = { days: 7 | 30 | 90; by: By; account: string | null; row: string | null };
const BYS: [By, string][] = [['task', '任務'], ['kind', '成分'], ['model', 'model'], ['session', 'session'], ['stage', 'stage'], ['agent', 'agent 類型']];
const KINDS: Kind[] = ['cacheRead', 'cacheWrite1h', 'cacheWrite5m', 'output', 'input'];
const KL: Record<string, string> = { cacheRead: 'cache read', cacheWrite1h: 'cache write 1h', cacheWrite5m: 'cache write 5m', output: 'output', input: 'input' };
const PART: Record<Part, string> = { kinds: '依成分', models: '依 model', agents: '依 agent 類型' };
const HEAT = [16, 34, 54, 74, 94].map((p) => `color-mix(in oklch, var(--foreground) ${p}%, var(--card))`);
const nf = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const usd = (x: number) => '$' + nf.format(Math.round(x * 100) / 100);
const pct = (x: number) => (!(x > 0) ? '0%' : x < 0.0001 ? '<0.01%' : (x * 100).toFixed(x < 0.00995 ? 2 : 1) + '%');
const pr = (v: number) => '$' + (v < 1 && String(v).length > 4 ? String(v) : v.toFixed(2));
const md = (d: string) => d.slice(5).replace('-', '/');
const de = (s: string) => (/^[a-z]/i.test(s) ? ' ' + s : s);
const SEG = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('zh-Hant', { granularity: 'grapheme' }) : null;
const clip = (s: string, n: number) => { const g = SEG ? [...SEG.segment(s)].map((x) => x.segment) : Array.from(s); return g.length > n ? g.slice(0, n - 1).join('') + '…' : s; };

export function specOf(q: URLSearchParams): Spec {
  const d = Number(q.get('days')), by = BYS.find(([k]) => k === q.get('by'));
  return { days: d === 7 || d === 90 ? d : 30, by: by ? by[0] : 'task', account: q.get('account'), row: q.get('row') };
}
export const pathOf = (s: Spec): string => '/station/v3/spend?' + new URLSearchParams({ days: String(s.days), by: s.by, ...(s.account ? { account: s.account } : {}), ...(s.row ? { row: s.row } : {}) }).toString();
/** 細節的兩個小拆法，不重複左邊選的那一種（mockup-F4 detail 的 pair）。 */
export const pairOf = (by: By): [Part, Part] => (by === 'kind' ? ['models', 'agents'] : by === 'model' ? ['kinds', 'agents'] : ['kinds', 'models']);
/** 前 n 名加「其他」，大的在前；只多一個時不併。 */
export function topOf(rec: Record<string, number>, n: number): { key: string; usd: number }[] {
  const xs = Object.entries(rec).filter(([, v]) => v > 0.005).map(([key, v]) => ({ key, usd: v })).sort((a, b) => b.usd - a.usd);
  return xs.length > n + 1 ? [...xs.slice(0, n), { key: '其他 ' + (xs.length - n) + ' 個', usd: xs.slice(n).reduce((s, x) => s + x.usd, 0) }] : xs;
}
/** 熱度格五級：相對最大那格的 5%、15%、35%、60%。 */
export const levelOf = (v: number, max: number): number => (!(v > 0.005) || !(max > 0) ? 0 : v / max >= 0.6 ? 5 : v / max >= 0.35 ? 4 : v / max >= 0.15 ? 3 : v / max >= 0.05 ? 2 : 1);
export function sparkPoints(v: number[], W = 96, H = 24, P = 3): string | null {
  const mx = Math.max(0, ...v); return mx > 0 ? v.map((x, i) => (P + (i / Math.max(1, v.length - 1)) * (W - 2 * P)).toFixed(1) + ',' + (H - P - (x / mx) * (H - 2 * P)).toFixed(1)).join(' ') : null;
}

function Seg<T extends string>({ label, items, value, action, onPick }: { label: string; items: [T, string][]; value: T; action: string; onPick(v: T): void }) {
  return <div className="f4-grp"><span className="f4-lab">{label}</span><div className="sp-seg" role="group" aria-label={label}>{items.map(([k, t]) => <button key={k} type="button" data-action={action} aria-pressed={k === value} onClick={() => onPick(k)}>{t}</button>)}</div></div>;
}
function Spark({ v, name }: { v: number[]; name: string }) {
  const pts = sparkPoints(v);
  if (!pts) return <span className="f4-spark" aria-hidden="true" />;
  const mx = Math.max(...v), [x, y] = pts.split(' ')[v.indexOf(mx)].split(',');
  return <svg className="f4-spark" viewBox="0 0 96 24" role="img" aria-label={`${name} 每天的花費，最多一天 ${usd(mx)}`}><polyline points={pts} /><circle cx={x} cy={y} r={2.5} /></svg>;
}

function Table({ p, by, label, open, toggle, pick }: { p: SpendPayload; by: By; label: string; open: string | null; toggle(k: string): void; pick(k: string): void }) {
  const model = by === 'model', max = p.rows[0]?.usd ?? 0, d = p.detail.daily, share = (x: number) => pct(p.total > 0 ? x / p.total : 0);
  const w = (x: number) => ({ inlineSize: (max > 0 ? (x / max) * 100 : 0) + '%' });
  return (
    <section className="f4-table" data-block="spend-table" aria-labelledby="f4-total-l">
      <div className="f4-thead">
        <h2 className="f4-fig"><span id="f4-total-l">近 {p.days} 天花了</span><b data-sum={p.total.toFixed(2)}>{usd(p.total)}</b><span>{d.length > 0 && md(d[0].day) + '–' + md(d[d.length - 1].day) + ' · '}每天平均 {usd(p.avgPerDay)}</span></h2>
        {p.rows.length > 0 && <span className="f4-order">依{de(label)}，{p.rows.length + p.other.n} 個，貴的在前。點一列，右邊換成那一列的細節</span>}
      </div>
      <div className="f4-box" data-by={model ? 'model' : 'x'} tabIndex={0} aria-label="選中拆法的每一列，可捲動">
        <div className="f4-cols f4-grid" aria-hidden="true"><span>{label}</span><span className="f4-leg">花費：<i className="sp-two-m" />主 session<i className="sp-two-a" />agent</span><span className="f4-n">$</span><span className="f4-n">佔</span>{model && <span className="f4-n">單價 /M token</span>}<span>近 {p.days} 天</span></div>
        <ol aria-label={'依' + de(label) + '，貴的在前'}>
          {p.rows.map((r) => { const on = p.selected === r.key, o = open === r.key, sp = <Spark v={r.spark} name={r.label} />; return (
            <li key={r.key} className="f4-row f4-grid" data-on={on ? '' : undefined}>
              <button type="button" className="f4-pick" data-action="select" aria-pressed={on} aria-controls="f4-detail" onClick={() => pick(r.key)}>
                <span className="f4-name" dir="auto" title={r.label}>{model ? <span className="f4-mono">{r.label}</span> : r.label}{by === 'session' && <small>{r.key.slice(0, 8)}</small>}</span>
                <span className="sp-two" aria-hidden="true"><i className="sp-two-m" style={w(r.main)} /><i className="sp-two-a" style={w(r.agent)} /></span>
                <span className="f4-n">{usd(r.usd)}</span><span className="f4-n f4-m">{share(r.usd)}</span>{!model && sp}
              </button>
              {model && (r.prices
                ? <button type="button" className="f4-price" data-action="price" aria-expanded={o} aria-controls={'f4-p-' + r.key} aria-label={`單價：input ${pr(r.prices.input)}、output ${pr(r.prices.output)}，點開看五個單價`} onClick={() => toggle(r.key)}>in {pr(r.prices.input)} · out {pr(r.prices.output)}<ChevronDown aria-hidden="true" /></button>
                : <button type="button" className="f4-price" disabled title="這個 model 不在 lib/prices.js 的價目表裡，花費照紀錄的總額">不在價目表</button>)}
              {model && sp}
              {model && o && r.prices && <dl className="f4-prices" id={'f4-p-' + r.key}>{(['input', 'output', 'cacheRead', 'cacheWrite5m', 'cacheWrite1h'] as Kind[]).map((k) => <div key={k}><dt>{KL[k]}</dt><dd>{pr(r.prices![k])}</dd></div>)}<p>每百萬 token 的美元，lib/prices.js</p></dl>}
            </li>); })}
          {p.other.n > 0 && <li className="f4-rest">其他 {p.other.n} 個 · {usd(p.other.usd)}（{share(p.other.usd)}）</li>}
          {!p.rows.length && <li className="f4-rest">這段期間沒有花費：沒有 session 在這幾天跑過。換 30d 或 90d，或把帳號切回「全部帳號」。</li>}
        </ol>
      </div>
      {model && <p className="f4-note">花費逐成分乘單價；單價是每百萬 token 的美元，取自 lib/prices.js。</p>}
    </section>
  );
}

function Days({ daily, name }: { daily: { day: string; usd: number }[]; name: string }) {
  const W = 544, H = 72, T = 18, ih = H - T - 18, n = daily.length, band = W / Math.max(1, n), bw = Math.max(2, Math.min(10, band * 0.66));
  const mx = Math.max(0, ...daily.map((x) => x.usd)), pk = daily.findIndex((x) => x.usd === mx);
  return (
    <section className="f4-sec"><h3>每天花多少：白是最多的一天，金色是今天</h3>
      <svg className="f4-days" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`${name} 近 ${n} 天每天的花費，最多是 ${mx > 0 ? md(daily[pk].day) + ' ' + usd(mx) : '沒有'}`}>
        <line className="g" x1={0} x2={W} y1={T + ih} y2={T + ih} />
        {daily.map((x, i) => { const h = mx > 0 ? (x.usd / mx) * ih : 0; return x.usd > 0 ? <rect key={x.day} className="b" x={band * i + (band - bw) / 2} y={T + ih - h} width={bw} height={Math.max(h, 0.5)} data-peak={i === pk ? '' : undefined} data-today={i === n - 1 ? '' : undefined}><title>{md(x.day) + ' ' + usd(x.usd)}</title></rect> : null; })}
        {mx > 0 ? <text className="pk" x={band * pk + band / 2} y={T - 6} textAnchor={pk > n * 0.8 ? 'end' : pk < n * 0.2 ? 'start' : 'middle'}>{usd(mx) + ' · ' + md(daily[pk].day)}</text> : <text x={W / 2} y={T + ih / 2} textAnchor="middle">這段期間每天都是 $0.00</text>}
        {n > 0 && <><text x={0} y={H - 2}>{md(daily[0].day)}</text><text x={W} y={H - 2} textAnchor="end">今天 {md(daily[n - 1].day)}</text></>}
      </svg>
    </section>
  );
}
function Split({ what, rec, tot }: { what: Part; rec: Record<string, number>; tot: number }) {
  const top = topOf(rec, 4), mx = Math.max(0, ...top.map((g) => g.usd)), name = (k: string) => (what === 'kinds' ? KL[k] ?? k : k);
  const slot = (k: string) => KINDS.indexOf(k as Kind) + 1; // 其他 → 0，--sp-0 灰
  return (
    <section className="f4-sec"><h3>{PART[what]}</h3>
      {!top.length ? <p className="f4-note">這一列這段期間沒有花費。</p> : <>
        {what === 'kinds' && <div className="f4-stack" role="img" aria-label="依成分的比例">{top.map((g) => <i key={g.key} style={{ inlineSize: (tot > 0 ? (g.usd / tot) * 100 : 0) + '%', background: `var(--sp-${slot(g.key)})` }} />)}</div>}
        <ul className="f4-mini">{top.map((g) => <li key={g.key}><span className="k">{what === 'kinds' && <i style={{ background: `var(--sp-${slot(g.key)})` }} />}<span className={what === 'models' && !g.key.startsWith('其他 ') ? 'f4-mono' : undefined} dir="auto" title={name(g.key)}>{name(g.key)}</span></span>
          <span className="f4-n">{usd(g.usd)}</span><span className="f4-n f4-m">{pct(tot > 0 ? g.usd / tot : 0)}</span>{what !== 'kinds' && <span className="bar" aria-hidden="true"><i style={{ inlineSize: (mx > 0 ? (g.usd / mx) * 100 : 0) + '%' }} /></span>}</li>)}</ul></>}
    </section>
  );
}
function Heat({ heat, rows }: { heat: SpendPayload['detail']['heat']; rows: string }) {
  const n = heat.days.length;
  let mx = 0, pj = -1, pi = -1;
  heat.cells.forEach((r, j) => r.forEach((v, i) => { if (v > mx) { mx = v; pj = j; pi = i; } }));
  if (!n || pj < 0) return null;
  const W = 544, L = 84, cw = (W - L) / n, ch = 13, gap = cw > 6 ? 2 : 1, yb = heat.stages.length * (ch + 2) + 16, H = yb + 6;
  const cut = [0.05, 0.15, 0.35, 0.6].map((f) => f * mx), peak = `${md(heat.days[pi])} ${heat.stages[pj]} ${usd(mx)}`;
  return (
    <section className="f4-sec"><h3>哪天哪個 {rows} 花最多（列是 {rows}）：最多是 {peak}（金框）</h3>
      <svg className="f4-heat" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`每天乘每個 ${rows} 的花費熱度格，最多是 ${peak}`} style={{ blockSize: H }}>
        {heat.stages.map((s, j) => <g key={s}><text x={0} y={j * (ch + 2) + 11}>{clip(s, 10)}<title>{s}</title></text>
          {heat.days.map((d, i) => { const v = heat.cells[j]?.[i] ?? 0; return <rect key={d} className="c" x={L + i * cw} y={j * (ch + 2)} width={Math.max(1, cw - gap)} height={ch} rx={2} data-h={levelOf(v, mx)} style={levelOf(v, mx) ? { fill: HEAT[levelOf(v, mx) - 1] } : undefined} data-peak={j === pj && i === pi ? '' : undefined}><title>{`${md(d)} ${s} ${usd(v)}`}</title></rect>; })}</g>)}
        <text x={L} y={yb}>{md(heat.days[0])}</text><text className="today" x={W} y={yb} textAnchor="end">今天 {md(heat.days[n - 1])}</text>
      </svg>
      <ul className="f4-hkey" aria-label="格子深淺">{HEAT.map((c, i) => <li key={c}><i style={{ background: c }} />{i === 0 ? '少於 ' + usd(cut[0]) : i === 4 ? usd(cut[3]) + ' 以上' : usd(cut[i - 1]) + ' 起'}</li>)}</ul>
    </section>
  );
}
/** 選中的那列可能不在前 8 名（SpendPayload.selected），所以標題取 detail.label、數字取 detail.agents 的加總，不在 rows 裡找。 */
function Detail({ p, by, label, clear }: { p: SpendPayload; by: By; label: string; clear(): void }) {
  const sel = p.selected, name = p.detail.label, ag = p.detail.agents, [a, b] = pairOf(by);
  const tot = sel !== null ? Object.values(ag).reduce((t, v) => t + v, 0) : p.total, main = ag['主 session'] ?? 0;
  return (
    <aside className="f4-detail" id="f4-detail" data-block="spend-detail" tabIndex={0} aria-live="polite" aria-label={name + ' 的細節，可捲動'}>
      <div className="f4-dh">
        <div><span className="f4-what">{sel !== null ? '選中的' + de(label) + (by === 'session' ? ' · ' + sel.slice(0, 8) : '') : '沒選任何一列，所以是全部'}</span>
          <h2 dir="auto" className={sel !== null && by === 'model' ? 'f4-mono' : undefined} title={sel !== null ? name : undefined}>{sel !== null ? name : '全部 · 近 ' + p.days + ' 天'}</h2></div>
        {sel !== null && <div className="f4-dact"><button type="button" className="f4-clear" data-action="clear-sel" onClick={clear}><X aria-hidden="true" />回到全部</button>
          {by === 'session' && <a className="f4-link" href={'#/task/' + encodeURIComponent(sel)} data-action="open-task">開這個任務的任務頁<ArrowUpRight aria-hidden="true" /></a>}</div>}
        <div className="f4-dfig">{sel !== null ? <><b>{usd(tot)}</b><span>佔全部 {pct(p.total > 0 ? tot / p.total : 0)}</span><span>主 session {usd(main)} · agent 與 workflow {usd(tot - main)}</span></> : <span>每天平均 {usd(p.avgPerDay)}</span>}</div>
      </div>
      <Days daily={p.detail.daily} name={name} />
      <div className="f4-two"><Split what={a} rec={p.detail[a]} tot={tot} /><Split what={b} rec={p.detail[b]} tot={tot} /></div>
      <Heat heat={p.detail.heat} rows={by === 'stage' ? 'agent 類型' : 'stage'} />
    </aside>
  );
}

export function ReviewSpend({ query }: { id: string | null; query: URLSearchParams }) {
  const s = specOf(query), qs = query.toString(), { data, error } = usePoll<SpendPayload>(pathOf(s));
  const [accounts, setAccounts] = useState<{ key: string; name: string }[]>([]), [open, setOpen] = useState<string | null>(null);
  const set = (kv: Record<string, string | null>) => { const n = new URLSearchParams(qs); for (const [k, v] of Object.entries(kv)) { if (v == null) n.delete(k); else n.set(k, v); } goV3('spend', undefined, n); };
  useEffect(() => { getJson<NowPayload>('/station/v3/now.json').then((n) => setAccounts(n.quota.map((q) => ({ key: q.key, name: q.name }))), () => setAccounts([])); }, []);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && s.row) set({ row: null }); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [qs]);
  const label = BYS.find(([k]) => k === s.by)![1];
  return (
    <div className="f4-page" data-block="review-spend">
      <SubNav at="spend" />
      <div className="f4-ctl" data-block="spend-controls" role="group" aria-label="花費怎麼看">
        <Seg label="期間" action="set-period" items={[['7', '7d'], ['30', '30d'], ['90', '90d']]} value={String(s.days)} onPick={(v) => set({ days: v, row: null })} />
        <span className="f4-div" aria-hidden="true" />
        <Seg label="依什麼分" action="set-by" items={BYS} value={s.by} onPick={(v) => { setOpen(null); set({ by: v, row: null }); }} />
        <span className="f4-div" aria-hidden="true" />
        <div className="f4-grp"><label className="f4-lab" htmlFor="f4-acc">帳號</label>
          <select id="f4-acc" className="f4-sel" data-action="set-account" value={s.account ?? 'all'} onChange={(e) => set({ account: e.target.value === 'all' ? null : e.target.value, row: null })}>
            <option value="all">全部帳號</option>{accounts.map((a) => <option key={a.key} value={a.key}>{a.name}</option>)}</select></div>
      </div>
      <div className="f4-body" data-block="spend-body">
        {data ? <><Table p={data} by={s.by} label={label} open={open} toggle={(k) => setOpen(open === k ? null : k)} pick={(k) => set({ row: data.selected === k ? null : k })} /><Detail p={data} by={s.by} label={label} clear={() => set({ row: null })} /></>
          : error ? <section className="f4-table" data-block="spend-table" data-state="error"><div className="f4-err" role="alert"><CircleAlert aria-hidden="true" /><p>讀不到花費：{error}。station serve 在跑時，3 秒後會自己再讀。</p></div></section>
          : <section className="f4-table" data-block="spend-table" data-state="loading" aria-busy="true"><span className="f4-sk" /><span className="sr-only">讀取花費</span></section>}
      </div>
    </div>
  );
}
```

4. Write the registration. In `station-ui/src/v3/review/index.ts`:

```ts
// station-ui/src/v3/review/index.ts — 回顧這組頁的入口：main.tsx 的 import.meta.glob 載入時登記 #/review（總覽）與 #/review/spend（花費）。
import { registerPage } from '../pages';
import { ReviewOverview } from './Overview';
import { ReviewSpend } from './Spend';

registerPage('review', ReviewOverview);
registerPage('spend', ReviewSpend);
```

5. Write the styles. In `station-ui/src/v3/review/spend.css`:

```css
/* station-ui/src/v3/review/spend.css — 回顧・花費（mockup-F4.html）：一列控制、左表右細節；1440×900 不捲頁，表與細節各自在框裡捲。 */
.f4-page { display: flex; flex-direction: column; block-size: 100%; min-block-size: 0; }
.f4-ctl { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; padding: 16px 24px 0; }
.f4-grp { display: inline-flex; align-items: center; gap: 8px; min-inline-size: 0; }
.f4-lab, .f4-order, .f4-m, .f4-note, .f4-what, .f4-sec h3 { font-size: 12px; color: var(--sd-muted-ink); }
.f4-lab { font-size: 13px; white-space: nowrap; }
.f4-div { flex: none; inline-size: 1px; block-size: 24px; background: var(--border); }
.f4-sel { min-block-size: 44px; max-inline-size: 16rem; padding: 4px 8px; border: 1px solid var(--border); border-radius: 6px; background: var(--background); color: var(--foreground); font-size: 13px; }
.f4-body { flex: 1; min-block-size: 0; display: grid; grid-template-columns: minmax(0, 1fr) 576px; grid-template-rows: minmax(0, 1fr); gap: 24px; padding: 16px 24px 24px; }
.f4-table { display: flex; flex-direction: column; gap: 8px; min-block-size: 0; min-inline-size: 0; }
.f4-thead { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 16px; }
.f4-fig { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 8px; margin: 0; font-size: 12px; font-weight: 400; color: var(--sd-muted-ink); }
.f4-fig b { font-size: 24px; font-weight: 600; line-height: 1.3; color: var(--foreground); font-variant-numeric: tabular-nums; }
.f4-note, .f4-err p { margin: 0; line-height: 1.7; }
.f4-box, .f4-detail { min-block-size: 0; overflow: auto; overscroll-behavior: contain; }
.f4-box { flex: 1; }
.f4-box ol { margin: 0; padding: 0; list-style: none; }
.f4-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(96px, 11rem) 6rem 4rem 96px; column-gap: 16px; align-items: center; }
.f4-box[data-by=model] .f4-grid { grid-template-columns: minmax(10rem, 1fr) minmax(96px, 11rem) 6rem 4rem 10rem 96px; }
.f4-cols { position: sticky; inset-block-start: 0; z-index: 1; padding: 0 8px 4px; font-size: 12px; color: var(--sd-muted-ink); background: var(--background); border-block-end: 1px solid var(--border); }
.f4-leg { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
.f4-leg i, .f4-mini .k i { flex: none; inline-size: 8px; block-size: 8px; border-radius: 2px; }
.f4-n { font-variant-numeric: tabular-nums; white-space: nowrap; text-align: end; }
.f4-row { position: relative; padding-inline: 8px; border-block-end: 1px solid var(--border); font-size: 13px; }
.f4-row:hover { background: color-mix(in oklch, var(--muted) 60%, transparent); }
.f4-row[data-on], .f4-row[data-on]::before { content: ""; position: absolute; inset-block: 0; inset-inline-start: 0; inline-size: 2px; background: var(--sd-warn); }
.f4-pick, .f4-price, .f4-clear { border: 0; background: none; color: inherit; font: inherit; cursor: pointer; }
.f4-pick { grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; align-items: center; min-block-size: 44px; padding-block: 8px; text-align: start; }
.f4-box[data-by=model] .f4-pick { grid-column: 1 / 5; }
.f4-name { min-inline-size: 0; overflow-wrap: anywhere; line-height: 1.5; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
.f4-name small { margin-inline-start: 8px; color: var(--sd-muted-ink); }
.f4-mono, .f4-name small { font-family: var(--font-mono, ui-monospace, monospace); font-size: 12px; white-space: nowrap; }
.f4-price { display: inline-flex; align-items: center; justify-content: flex-end; gap: 4px; justify-self: end; min-block-size: 44px; padding-inline: 8px; border-radius: 6px; font-size: 12px; font-variant-numeric: tabular-nums; }
.f4-price:disabled { color: var(--sd-muted-ink); cursor: default; }
.f4-price svg { inline-size: 14px; block-size: 14px; transition: transform .15s ease-out; }
.f4-price[aria-expanded=true] svg { transform: rotate(180deg); }
.f4-prices { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 4px 24px; margin: 0; padding: 0 0 8px; font-size: 12px; color: var(--sd-muted-ink); }
.f4-prices div { display: inline-flex; gap: 8px; white-space: nowrap; }
.f4-prices dd { margin: 0; color: var(--foreground); font-variant-numeric: tabular-nums; }
.f4-prices p { flex-basis: 100%; margin: 0; }
.f4-spark { display: block; inline-size: 96px; block-size: 24px; overflow: visible; }
.f4-spark polyline { fill: none; stroke: var(--sd-muted-ink); stroke-width: 1.5; vector-effect: non-scaling-stroke; }
.f4-spark circle, .f4-mini .bar i { fill: var(--foreground); background: var(--foreground); }
.f4-row[data-on] .f4-spark polyline { stroke: var(--foreground); }
.f4-rest { padding: 8px; font-size: 13px; color: var(--sd-muted-ink); }
.f4-clear { display: inline-flex; align-items: center; gap: 4px; min-block-size: 44px; padding: 0 16px; border: 1px solid var(--border); border-radius: 6px; font-size: 13px; white-space: nowrap; }
.f4-clear:hover { background: var(--muted); }
.f4-clear svg, .f4-link svg, .f4-err svg { flex: none; inline-size: 16px; block-size: 16px; }
.f4-detail { display: flex; flex-direction: column; gap: 16px; padding: 16px; border-radius: 10px; background: var(--card); }
.f4-dh { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; gap: 4px 16px; }
.f4-dh h2 { margin: 0; font-size: 14px; font-weight: 600; line-height: 1.4; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; }
.f4-dfig { grid-column: 1 / -1; display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 16px; font-size: 12px; color: var(--sd-muted-ink); font-variant-numeric: tabular-nums; }
.f4-dfig b { font-size: 18px; font-weight: 600; color: var(--foreground); }
.f4-dact { display: flex; flex-direction: row-reverse; align-items: center; gap: 16px; }
.f4-link { display: inline-flex; align-items: center; gap: 4px; min-block-size: 44px; font-size: 13px; text-decoration: underline; text-underline-offset: 4px; }
.f4-sec h3 { margin: 0 0 8px; font-weight: 400; line-height: 1.4; }
.f4-two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.f4-days, .f4-heat { display: block; inline-size: 100%; overflow: visible; }
.f4-days { block-size: 72px; }
.f4-days .g { stroke: var(--border); }
.f4-days .b { fill: var(--sd-muted-ink); }
.f4-days .b[data-today], .f4-heat text.today { fill: var(--sd-warn); }
.f4-days text, .f4-heat text { fill: var(--sd-muted-ink); font-size: 12px; font-variant-numeric: tabular-nums; }
.f4-days .b[data-peak], .f4-days text.pk { fill: var(--foreground); font-weight: 600; }
.f4-stack { display: flex; block-size: 8px; margin-block-end: 8px; border-radius: 2px; overflow: hidden; background: var(--muted); }
.f4-mini { display: grid; grid-template-columns: minmax(max-content, 1fr) auto auto; align-items: center; gap: 4px 8px; margin: 0; padding: 0; list-style: none; font-size: 12px; }
.f4-mini li { display: contents; }
.f4-mini .k { display: inline-flex; align-items: center; gap: 8px; min-block-size: 20px; }
.f4-mini .bar { grid-column: 1 / -1; block-size: 4px; margin-block-end: 4px; border-radius: 2px; background: var(--muted); overflow: hidden; }
.f4-stack i, .f4-mini .bar i { display: block; block-size: 100%; }
.f4-heat rect.c { fill: color-mix(in oklch, var(--foreground) 5%, transparent); }
.f4-heat rect.c[data-peak] { stroke: var(--sd-warn); stroke-width: 2; }
.f4-hkey { display: flex; flex-wrap: wrap; gap: 4px 8px; margin: 8px 0 0; padding: 0; list-style: none; font-size: 12px; color: var(--sd-muted-ink); }
.f4-hkey li { display: inline-flex; align-items: center; gap: 4px; }
.f4-hkey i { inline-size: 12px; block-size: 12px; border-radius: 2px; }
.f4-err { display: grid; grid-template-columns: 18px minmax(0, 1fr); gap: 8px 16px; font-size: 13px; line-height: 1.7; }
.f4-err svg { color: var(--destructive); }
.f4-sk { display: block; inline-size: 40%; block-size: 24px; border-radius: 6px; background: var(--muted); }
.f4-pick:focus-visible, .f4-price:focus-visible, .f4-clear:focus-visible, .f4-link:focus-visible, .f4-sel:focus-visible, .f4-box:focus-visible, .f4-detail:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
```

6. Run it and watch it pass.

```bash
cd station-ui && npx vitest run src/v3/review/Spend.test.tsx
```

7. Commit.

```bash
git add station-ui/src/v3/review/Spend.tsx station-ui/src/v3/review/spend.css station-ui/src/v3/review/index.ts station-ui/src/v3/review/Spend.test.tsx
git commit -m "feat: station v3 回顧・花費 page — one control row, 單價 cell, detail panel; register review pages"
```

## Coverage

| promise | task |
|---|---|
| 回顧總覽 matches `mockup-F5.html`: four large figures: 落地, 額度, 文件健康, 花費 | Task 1 (`bigOf`), Task 2 (`rv-big`) |
| a smaller row of the other KPIs | Task 1 (`smallOf`), Task 2 (`rv-metrics`) |
| 重點 as the main body | Task 1 (`insightsOf`), Task 2 (`rv-insights`) |
| weekly $/任務 bars | Task 1 (`weeksOf`, `markerOf`), Task 2 (`rv-chart`) |
| It reads the existing `/station/review.json` and `/station/docs-health`. | Task 2 (`useOnce`, asserted in Overview.test.tsx) |
| 回顧・花費 matches `mockup-F4.html`: one control row: range, 依什麼分 and 帳號 | Task 3 (`spend-controls`) |
| a table with sparklines, where the model view folds the five prices into one expandable 單價 cell | Task 3 (`spend-table`, `f4-price`) |
| a detail panel that follows the selected row | Task 3 (`spend-detail`, `row=` in the hash) |
| The sub-tabs 週報, 文件健康 and 探索 link to today's pages. | Task 2 (`SubNav`) |
| Every v3 page at 1440×900 has no page scroll | Task 2 and Task 3 lay out to the viewport (`.ro`, `.f4-page` with inner scroll boxes); the render review itself is group M's and verify's |
