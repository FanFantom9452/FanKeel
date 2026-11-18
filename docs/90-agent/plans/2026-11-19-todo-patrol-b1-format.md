---
status: design-intent
---

# TODO 全表盤點 B1 共用 helper Implementation Plan

**Goal:** 新增 `station-ui/src/lib/format.ts`（`dur`、`median`、`toneOf`），`live.ts` 與 `sessions.ts` 改從它 import，並刪掉 `live.ts` 重做後沒人用的匯出。
**Architecture:** `format.ts` 是純函式檔，三個名字照 index `## 共用介面` 的精確形狀；`live.ts` 與 `sessions.ts` 對還沒切換的 Now.tsx 保留 re-export（`dur`、`median`），B2、E 切換呼叫點後即可拿掉。`sessions.ts` 自己那份 `dur`（四捨五入、省略 0 分）改成包一層 `format.ts` 的 `dur`，顯示格式統一成 live.ts 的寫法。
**Tech Stack:** TypeScript 7.0.2（strict、isolatedModules、`@/*` → `./src/*`）、vitest 5.1.0，皆見 `station-ui/package.json`、`station-ui/tsconfig.json`。
**Spec:** [../records/task-20261118T155556/design.md](../records/task-20261118T155556/design.md) — 本組只做 TODO `docs/90-agent/todo/station-107.md`（lib 那半）與 `docs/90-agent/todo/station-108.md`（`live.ts` 那半）。
**Planned at:** 13ff4537a

## Global Constraints

- 不加任何依賴：`station-ui/package.json` 只有 devDependencies，版本釘死（vitest `5.1.0`、typescript `7.0.2`）。
- TypeScript strict（`station-ui/tsconfig.json` `"strict": true`、`"isolatedModules": true`）；`npm run check`（`tsc --noEmit`）必須過。re-export 值用 `export { x }` 寫法，不要 `export type` 包值。
- 寫法跟既有 lib 檔：兩格縮排、單引號、分號、檔頭第一行 `// station-ui/src/lib/<檔名>.ts — <一句中文說明>`，註解用繁體中文。
- import 用 `@/lib/...` 別名（`live.ts:3`、`sessions.ts:4` 的寫法）；同目錄測試檔用 `./<name>`（`live.test.ts:4`）。
- `station-ui/` 的 build 產物 committed 在 `assets/station-v2/`（`.fankeel/map.md:88`）；本組不跑 `npm run build`、不動 `assets/`，那不在 owns 裡。
- 實作者只跑自己那個測試檔：`cd F:/ymlab/fankeel/station-ui && npx vitest run src/lib/<file>.test.ts`，外加 `npx tsc --noEmit`；全套由主控在收組時跑。
- 只動 owns：`station-ui/src/lib/format.ts`、`format.test.ts`、`live.ts`、`live.test.ts`、`sessions.ts`、`sessions.test.ts`。`Now.tsx`、`Mobile.tsx`、`Session.tsx`（B2）與 `Projects.tsx`（E）不碰。

## Risks

- `Now.tsx:11` 從 `@/lib/live` import `dur`、`Now.tsx:14` 從 `@/lib/sessions` import `median`，B2 要等 B1 落地才切換 — Task 2、Task 3 — 兩處各留一行 re-export（`live.ts` 的 `export { dur } from '@/lib/format'`、`sessions.ts` 的 `export { median }`），改完先跑 `npx tsc --noEmit` 確認 Now.tsx 仍能編譯；B2、E 切完後 re-export 可刪（不在本組）。
- `sessions.ts` 的 `dur` 改用 live.ts 的格式後，比較表「用時」差值從 `多 1 時` 變 `多 1 時 0 分`（`sessions.test.ts:62`）；捨去取代四捨五入，29.6 分會顯示 29 分 — Task 3 — 這是 TODO 要的「顯示格式統一」，測試期望一併改；先 grep `@/lib/sessions` 確認沒有別的檔 import `sessions.ts` 的 `dur`（13ff4537a 時沒有：`Sessions.tsx:12`、`List.tsx:9`、`SessionTabs.tsx:7`、`Now.tsx:14` 都沒拿它）。
- 刪 `live.ts` 死匯出時誤刪仍有人用的名字 — Task 2 — 先 grep `station-ui/src` 確認 `groupsOf|ago|byLast|byGate|acctNames|agentsOf|unregOf|interceptsOf|Unreg|Agents|Kind` 在 `live.ts`、`live.test.ts` 以外只剩 `Now.test.tsx:27` 一處字串（task 名「把 groupsOf 拆三組」，不是引用）與 `spend.ts` 自己的 `Kind`；未追蹤的 `render-main.tsx` 屬 C 組，不 import 這些名字。
- `format.ts` 的 `dur` 對 `NaN` 回 `'NaN 天 NaN 時'`，這是 live.ts 現有行為，照搬不改 — Task 1 — 會傳非有限值的呼叫端（`sessions.ts` 比較表）由 Task 3 自己的包裝先擋掉。

## Task 1: format.ts 共用 helper

**Files:**
- Modify: `station-ui/src/lib/format.ts` — 新檔：`dur`、`median`、`toneOf`
- Read: `station-ui/src/lib/live.ts` — `dur` 的原寫法（第 32–38 行），照搬
- Read: `station-ui/src/lib/sessions.ts` — `median` 的原寫法（第 149–153 行），照搬
- Read: `station-ui/src/components/Now.tsx` — `toneOf` 的原寫法（第 41 行），照搬
- Test: `station-ui/src/lib/format.test.ts`

**Interfaces:**
- Consumes: none
- Produces: `export function dur(t: number): string`、`export function median(xs: number[]): number | null`、`export function toneOf(left: number | null): 'ok' | 'warn' | 'bad' | undefined`

**Dispatch:** implementer, sonnet — 計畫帶全部程式碼，照抄加測試。

1. Write the failing test. In `station-ui/src/lib/format.test.ts`, write:

```ts
import { describe, expect, it } from 'vitest';
import { dur, median, toneOf } from './format';
describe('format', () => {
  it('dur reads elapsed time in minutes, hours and days, rounding down', () => {
    expect([dur(30e3), dur(42 * 60e3), dur(60 * 60e3), dur(90 * 60e3), dur(26 * 3600e3), dur(-5e3)])
      .toEqual(['不到 1 分', '42 分', '1 時 0 分', '1 時 30 分', '1 天 2 時', '不到 1 分']);
    expect(dur(59.9 * 60e3)).toBe('59 分');
  });
  it('median of an empty list is null; odd takes the middle, even the mean of the two', () => {
    expect([median([]), median([3, 1, 2]), median([4, 1]), median([5])]).toEqual([null, 2, 2.5, 5]);
    const xs = [3, 1, 2];
    median(xs);
    expect(xs).toEqual([3, 1, 2]);
  });
  it('toneOf uses the desktop thresholds: under 20 bad, under 50 warn, unknown has no tone', () => {
    expect([toneOf(null), toneOf(0), toneOf(19.9), toneOf(20), toneOf(49), toneOf(50), toneOf(100)])
      .toEqual([undefined, 'bad', 'bad', 'warn', 'warn', 'ok', 'ok']);
  });
});
```

2. Run it and watch it fail (no `./format` module):

```sh
cd F:/ymlab/fankeel/station-ui && npx vitest run src/lib/format.test.ts
```

3. Write the implementation. In `station-ui/src/lib/format.ts`, write:

```ts
// station-ui/src/lib/format.ts — 各頁共用的時長、中位數與額度色調：dur 從 live.ts、median 從 sessions.ts、toneOf 從 Now.tsx 搬來。
const MIN = 60e3;
/** 經過多久：不到 1 分、N 分、N 時 M 分、N 天 M 時；分鐘無條件捨去，負數當 0。 */
export function dur(t: number): string {
  const m = Math.max(0, Math.floor(t / MIN));
  if (m < 1) return '不到 1 分';
  if (m < 60) return m + ' 分';
  if (m < 1440) return Math.floor(m / 60) + ' 時 ' + (m % 60) + ' 分';
  return Math.floor(m / 1440) + ' 天 ' + Math.floor((m % 1440) / 60) + ' 時';
}
/** 中位數；空陣列是 null，不改動傳進來的陣列。 */
export function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const v = [...xs].sort((a, b) => a - b), m = v.length >> 1;
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}
/** 額度剩多少 % 的色調（桌面門檻，使用者選的）：讀不到沒有色調，不到 20 bad，不到 50 warn，其餘 ok。 */
export function toneOf(left: number | null): 'ok' | 'warn' | 'bad' | undefined {
  if (left === null) return undefined;
  return left < 20 ? 'bad' : left < 50 ? 'warn' : 'ok';
}
```

4. Run it and watch it pass:

```sh
cd F:/ymlab/fankeel/station-ui && npx vitest run src/lib/format.test.ts && npx tsc --noEmit
```

5. Commit:

```sh
cd F:/ymlab/fankeel && git add station-ui/src/lib/format.ts station-ui/src/lib/format.test.ts && git commit -m "station-ui: lib/format.ts with shared dur, median and toneOf"
```

## Task 2: live.ts 改用 format.ts、刪死匯出

**Files:**
- Modify: `station-ui/src/lib/live.ts` — `dur` 改成從 `@/lib/format` re-export；刪 `groupsOf`、`ago`、`byLast`、`byGate`、`acctNames`、`agentsOf`、`unregOf`、`interceptsOf`、型別 `Unreg`、`Kind`、`Agents`、內部的 `Data`、`VIA`、`MIN` 與只給 `groupsOf` 用的 `isWaiting` import
- Read: `station-ui/src/lib/format.ts` — Task 1 產出的 `dur`
- Read: `station-ui/src/components/Now.tsx` — 第 11–12 行 import 的名字（`clock, costOf, dur, lastOf, ms, places, usdText`、`LiveSession`）必須都還在
- Read: `station-ui/src/components/Mobile.tsx` — 第 16 行 import `clock`，必須還在
- Test: `station-ui/src/lib/live.test.ts`

**Interfaces:**
- Consumes: `dur(t: number): string` from Task 1
- Produces: `live.ts` 留下的匯出：`Sub`、`Inflight`、`WaitFor`、`LiveSession`、`Place`、`Entry`、`ms`、`lastOf`、`dur`（re-export）、`clock`、`stamp`、`usdText`、`places`、`costOf`、`entries`、`idOf`、`accounts`、`PER`、`pageOf`、`whyOf`

**Dispatch:** implementer, sonnet — 計畫帶整份新檔，刪除清單已用 grep 核過。

1. Write the failing test. Replace the whole of `station-ui/src/lib/live.test.ts` with the tests for what stays; the entries test sorts with an inline comparator instead of `byLast`, and the dur check now asserts the re-export is the shared one:

```ts
import { describe, expect, it } from 'vitest';
import { accounts, clock, costOf, dur, entries, idOf, lastOf, pageOf, places, stamp, usdText, whyOf } from './live';
import * as live from './live';
import { dur as sharedDur } from './format';
import type { LiveSession } from './live';
const NOW = new Date(2026, 10, 17, 10, 0).getTime();
const S = (o: Partial<LiveSession>): LiveSession => ({ id: 'aaaaaaaa-1', root: 'r', state: 'live', task: 't', updated: NOW, ...o });
describe('live', () => {
  it('dur is the shared one from format.ts, kept here until every page imports it from there', () => {
    expect(dur).toBe(sharedDur);
  });
  it('the dead exports left over from the rework are gone', () => {
    for (const name of ['groupsOf', 'ago', 'byLast', 'byGate', 'acctNames', 'agentsOf', 'unregOf', 'interceptsOf']) expect(live).not.toHaveProperty(name);
  });
  it('the route marks walked, current or gate, and ahead; a stage off the route is no route', () => {
    expect(places(['plan', 'build', 'verify'], 'build', false)).toEqual(['done', 'cur', 'todo']);
    expect(places(['plan', 'build', 'verify'], 'build', true)).toEqual(['done', 'gate', 'todo']);
    expect(places([], 'build', false)).toBeNull();
    expect(places(['plan'], 'init', false)).toBeNull();
  });
  it('cost adds main and agents; a row with no usd is missing, not zero', () => {
    expect(costOf(S({ usd: 1.5, agentUsd: 0.5 }))).toEqual({ all: 2, main: 1.5, agents: 0.5 });
    expect(costOf(S({}))).toBeNull();
  });
  it('clock, stamp and dollars read as the old page did', () => {
    expect(clock(new Date(2026, 0, 2, 7, 5).getTime())).toBe('07:05');
    expect([stamp(NOW - 3600e3, NOW), stamp(NOW - 2 * 864e5, NOW)]).toEqual(['09:00', '11-15 10:00']);
    expect([usdText(1234.5), usdText(0)]).toEqual(['$1,234.50', '$0.00']);
  });
  it('named rows by last move; one unnamed stays a row, two or more fold into one', () => {
    const byLast = (a: LiveSession, b: LiveSession) => lastOf(b) - lastOf(a);
    const a = S({ id: 'a', updated: NOW - 2 }), b = S({ id: 'b', updated: NOW - 1 }), u1 = S({ id: 'u1', task: null }), u2 = S({ id: 'u2', task: null });
    expect(entries([a, b, u1], byLast).map((e) => ('row' in e ? e.row.id : 'fold'))).toEqual(['b', 'a', 'u1']);
    const folded = entries([a, u1, u2], byLast);
    expect(folded).toHaveLength(2);
    expect('fold' in folded[1] && folded[1].fold.map((s) => s.id)).toEqual(['u1', 'u2']);
  });
  it('accounts: the first eight of the uuid, most rows first, unknown last', () => {
    expect([idOf({}), idOf({ accountId: null }), idOf({ accountId: 'ABCDEF12-9' })]).toEqual(['none', 'unknown', 'abcdef12']);
    expect(accounts([{ accountId: null }, { accountId: null }, { accountId: null }, { accountId: 'bbbbbbbb-1' }, { accountId: 'aaaaaaaa-1' }, { accountId: 'aaaaaaaa-2' }])).toEqual([
      { id: 'aaaaaaaa', n: 2 }, { id: 'bbbbbbbb', n: 1 }, { id: 'unknown', n: 3 },
    ]);
  });
  it('pages hold 100 entries and a page past the end is the last one', () => {
    expect(pageOf(250, 9)).toEqual({ p: 3, pages: 3, from: 200, to: 250 });
    expect(pageOf(0, 1)).toEqual({ p: 1, pages: 1, from: 0, to: 0 });
  });
  it("a refusal's reason comes out of the JSON body, or is the text itself", () => {
    expect(whyOf('{"ok":false,"why":"not cleared: recent"}')).toBe('not cleared: recent');
    expect(whyOf('network')).toBe('network');
  });
});
```

2. Run it and watch it fail (the dead-exports test and `dur` identity test fail):

```sh
cd F:/ymlab/fankeel/station-ui && npx vitest run src/lib/live.test.ts
```

3. Write the implementation. Before editing, confirm nothing outside `live.ts`/`live.test.ts` uses a deleted name:

```sh
cd F:/ymlab/fankeel/station-ui && grep -rnwE "groupsOf|ago|byLast|byGate|acctNames|agentsOf|unregOf|interceptsOf|Unreg|Agents" src --include=*.ts --include=*.tsx | grep -v "src/lib/live"
```

Expected output: only Now.test.tsx line 27 (a task-name string, not a reference). Anything else: stop and report it. Then replace the whole of `station-ui/src/lib/live.ts` with:

```ts
// station-ui/src/lib/live.ts — 進行中頁（F2，mockup-F2.html）的純函式：時間字、route 站點、
// 未命名折疊、帳號篩選、清除被拒的原因。舊頁 assets/station/live-page.js 的同一套規則；時長字在 format.ts。
import type { Session } from '@/lib/model.js';
export type Sub = { id: string; agentType: string | null; description: string; model: string | null; ranModel: string | null; effort: string | null; startedAt: number };
export type Inflight = { stage: string; at: number | null; agentId: string | null };
export type WaitFor = { session: string; task: string; why: string; since: string | number };
export type LiveSession = Session & {
  route?: string[]; started?: string | number | null; model?: string | null; effort?: string | null;
  usd?: number; agentUsd?: number; accountId?: string | null; bridge?: boolean; unknown?: boolean;
  inflight?: Inflight | null; subagents?: Sub[]; waitFor?: WaitFor | null; waitedBy?: number;
};
export type Place = 'done' | 'cur' | 'gate' | 'todo';
export type Entry<T> = { row: T } | { fold: T[] };
// 還在用 live.ts 的 dur 的頁面（Now.tsx）切到 '@/lib/format' 之前，這行讓它照常編譯。
export { dur } from '@/lib/format';
const two = (n: number) => String(n).padStart(2, '0');
export const ms = (v: unknown): number => (typeof v === 'number' ? v : typeof v === 'string' ? Date.parse(v) : NaN);
export const lastOf = (s: LiveSession): number => Math.max(...[ms(s.updated), ms(s.started)].map((t) => (Number.isFinite(t) ? t : 0)));
export const clock = (t: number) => { const d = new Date(t); return two(d.getHours()) + ':' + two(d.getMinutes()); };
const day = (t: number) => { const d = new Date(t); return two(d.getMonth() + 1) + '-' + two(d.getDate()); };
export const stamp = (t: number, now: number) => (now - t < 864e5 ? clock(t) : day(t) + ' ' + clock(t));
export const usdText = (n: number) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** 每一站走完、目前（或停在關卡）、還沒到；stage 不在 route 上就 null（畫「初始化中」）。 */
export function places(route: string[] | undefined, stage: string | null | undefined, gate: boolean): Place[] | null {
  const r = route || [];
  const at = stage ? r.indexOf(stage) : -1;
  if (!r.length || at < 0) return null;
  return r.map((_, i) => (i < at ? 'done' : i > at ? 'todo' : gate ? 'gate' : 'cur'));
}
export function costOf(s: LiveSession): { all: number; main: number; agents: number } | null {
  if (typeof s.usd !== 'number') return null;
  const agents = typeof s.agentUsd === 'number' ? s.agentUsd : 0;
  return { all: s.usd + agents, main: s.usd, agents };
}
/** 有名字的照 by 排；沒名字的只有一個就是一列，兩個以上收成一列。 */
export function entries<T extends { task?: string | null }>(list: T[], by: (a: T, b: T) => number): Entry<T>[] {
  const out: Entry<T>[] = list.filter((r) => r.task).sort(by).map((row) => ({ row }));
  const un = list.filter((r) => !r.task).sort(by);
  if (un.length === 1) out.push({ row: un[0] });
  if (un.length > 1) out.push({ fold: un });
  return out;
}
export const idOf = (x: { accountId?: string | null }) =>
  x.accountId === undefined ? 'none' : x.accountId ? String(x.accountId).slice(0, 8).toLowerCase() : 'unknown';
export function accounts(rows: { accountId?: string | null }[]): { id: string; n: number }[] {
  const n = new Map<string, number>();
  for (const r of rows) {
    const id = idOf(r);
    if (id !== 'none') n.set(id, (n.get(id) || 0) + 1);
  }
  return [...n].map(([id, k]) => ({ id, n: k }))
    .sort((a, b) => Number(a.id === 'unknown') - Number(b.id === 'unknown') || b.n - a.n || (a.id < b.id ? -1 : 1));
}
export const PER = 100;
export function pageOf(total: number, page: number) {
  const pages = Math.max(1, Math.ceil(total / PER));
  const p = Math.min(Math.max(1, page), pages);
  return { p, pages, from: (p - 1) * PER, to: Math.min(total, p * PER) };
}
/** postForm 被拒時的 why 是回應第一行；/clear 回 JSON 時取它的 why。 */
export function whyOf(text: string): string {
  try {
    const v = JSON.parse(text);
    if (v && typeof v.why === 'string') return v.why;
  } catch {
    /* plain text */
  }
  return text;
}
```

4. Run it and watch it pass, and check Now.tsx and Mobile.tsx still compile against the slimmer module:

```sh
cd F:/ymlab/fankeel/station-ui && npx vitest run src/lib/live.test.ts && npx tsc --noEmit
```

5. Commit:

```sh
cd F:/ymlab/fankeel && git add station-ui/src/lib/live.ts station-ui/src/lib/live.test.ts && git commit -m "station-ui: live.ts takes dur from format.ts and drops eight dead exports"
```

## Task 3: sessions.ts 改用 format.ts

**Files:**
- Modify: `station-ui/src/lib/sessions.ts` — `median` 改從 `@/lib/format` import 並 re-export；自己那份 `dur`（第 212–220 行）改成包 `format.ts` 的 `dur`、不再匯出
- Read: `station-ui/src/lib/format.ts` — Task 1 產出的 `dur`、`median`
- Read: `station-ui/src/components/Now.tsx` — 第 14 行從 `@/lib/sessions` import `median`，必須還在
- Test: `station-ui/src/lib/sessions.test.ts`

**Interfaces:**
- Consumes: `dur(t: number): string`、`median(xs: number[]): number | null` from Task 1
- Produces: `sessions.ts` 的 `median`（re-export，同一個函式）；`dur` 不再是 `sessions.ts` 的匯出

**Dispatch:** implementer, sonnet — 計畫帶每一處替換，改動機械。

1. Write the failing test. In `station-ui/src/lib/sessions.test.ts`, change line 62's expected difference to the shared format:

```ts
    expect(by['用時']).toMatchObject({ kind: 'each', cells: [{ text: '1 時 30 分', top: true, more: '多 1 時 0 分' }, { text: '30 分', top: false, more: null }] });
```

and, in `station-ui/src/lib/sessions.test.ts`, add below line 1 (the vitest import) two imports:

```ts
import * as sessions from './sessions';
import { median as sharedMedian } from './format';
```

and, in `station-ui/src/lib/sessions.test.ts`, inside the `it('staleOf puts the longest stopped first; median and since read plainly', ...)` block (line 105), after line 107's median assertion, add:

```ts
    expect(median).toBe(sharedMedian);
    expect(sessions).not.toHaveProperty('dur');
```

2. Run it and watch it fail (`多 1 時` vs `多 1 時 0 分`, the median identity, and the `dur` export):

```sh
cd F:/ymlab/fankeel/station-ui && npx vitest run src/lib/sessions.test.ts
```

3. Write the implementation. First confirm no other file imports `dur` from sessions:

```sh
cd F:/ymlab/fankeel/station-ui && grep -rn "from '@/lib/sessions'" src | grep -w dur
```

Expected: no output. Then, in `station-ui/src/lib/sessions.ts`, replace line 4 (`import { dayOf } from '@/lib/model.js';`) with:

```ts
import { dayOf } from '@/lib/model.js';
import { dur, median } from '@/lib/format';
// 還在用 sessions.ts 的 median 的頁面（Now.tsx）切到 '@/lib/format' 之前，這行讓它照常編譯。
export { median };
```

In `station-ui/src/lib/sessions.ts`, delete the local `median` (lines 149–153, from `export function median(xs: number[]): number | null {` through its closing `}`); `kpisOf` and `routesOf` keep calling `median(...)`, now the imported one.

In `station-ui/src/lib/sessions.ts`, replace the local `dur` (lines 212–220, `export const dur: Fmt = (ms) => {` through `};`) with:

```ts
// 比較表的「用時」「等你回答」：格式同 format.ts 的 dur；讀不到的值是 null（畫「—」）。
const span: Fmt = (ms) => (Number.isFinite(ms) ? dur(ms) : null);
```

In `station-ui/src/lib/sessions.ts`, in `compareOf`, replace the two lines that pass `dur` (lines 253–254) with:

```ts
    line('用時', list.map((s) => s.clock ?? null), span),
    line('等你回答', list.map((s) => s.waited ?? null), span),
```

4. Run it and watch it pass, and check Now.tsx still compiles:

```sh
cd F:/ymlab/fankeel/station-ui && npx vitest run src/lib/sessions.test.ts && npx tsc --noEmit
```

5. Commit:

```sh
cd F:/ymlab/fankeel && git add station-ui/src/lib/sessions.ts station-ui/src/lib/sessions.test.ts && git commit -m "station-ui: sessions.ts takes dur and median from format.ts"
```

## Coverage

| promise | task |
|---|---|
| station-107 要做成：抽一個共用時長 helper 與一個 median helper（lib 那半：`format.ts` 的 `dur`、`median`） | Task 1 |
| station-107：`live.ts:32` 的 `dur` 改從 `format.ts` 來 | Task 2 |
| station-107：`sessions.ts:149` 的 `median`、`sessions.ts:212` 的 `dur` 改用 `format.ts`，顯示格式統一 | Task 3 |
| station-107：`Mobile.tsx:59`、`Projects.tsx:33`、`Projects.tsx:51` 與 Now/Session 的 median 改用 | struck — B2、E 組的呼叫點，本組不碰；re-export 讓它們切換前照常編譯 |
| station-104 額度色調照桌面 20/50：`toneOf` 搬進 `format.ts` | Task 1（Now.tsx、Mobile.tsx 改用它是 B2） |
| station-108：`live.ts` 的 groupsOf、ago、byLast、byGate、acctNames、agentsOf、unregOf、interceptsOf 與型別沒人用，刪掉連同只測它們的測試 | Task 2 |
| station-108：`model.js` spendToday、`Weekly.tsx`、`route.ts` OldKey、`List.tsx` 多餘匯出 | struck — C 組 |
