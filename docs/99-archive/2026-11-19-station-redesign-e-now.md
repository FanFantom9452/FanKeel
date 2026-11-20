---
status: current
task: task-20261119T031644
---

# station 現在頁 Implementation Plan（group E）

**Goal:** 把桌面「現在」頁照核准的 synthesis.html（現在＋ frame）重做：gate 卡直接送、撞檔、停了沒收（可復原）、在跑一行一個附今日花費占比條、各帳號 5h／7d 額度環（點開看預估線）、今日落地，每個數字都是連結。
**Architecture:** 純函式（`gatesOf`、`clashesOf`、`staleOf`、`runsOf`、`shareOf`、`quotaOf`、`ringsOf`、`tallyOf`）先寫進 `Now.tsx` 並單獨測；畫面元件接在同一檔下半，樣式在新的 `Now.css`（class 一律 `now-` 前綴，照 mockup 的 `s-` 規則改名）。頁經 D 的 `registerPage('now', …)` 在模組頂層註冊，`App.tsx` 不碰。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2、vitest 5.1.0 + @testing-library/react 16.3.3（jsdom 31）、lucide-react 1.72.0、sonner 2.0.8、Tailwind 4.3.5（`station-ui/package.json`）。
**Spec:** [2026-11-19-station-redesign-design.md](2026-11-19-station-redesign-design.md)
**Planned at:** cd81a774d

## Global Constraints

- 只動本組三個檔：`station-ui/src/components/Now.tsx`、`station-ui/src/components/Now.test.tsx`、`station-ui/src/components/Now.css`（index 的 E 列）。`App.tsx`、`route.ts`、`pages.ts` 屬 D，只讀。
- 頁註冊照 index `## 共用介面` 的 `station-ui/src/lib/pages.ts` 列：`registerPage(key: PageKey, render: (p: PageProps) => ReactNode): void`，在 `Now.tsx` 模組頂層呼叫；D 的 `App.tsx` 用 `import.meta.glob` 載入 `./components/Now.tsx`。
- 連結只用 D 的 `hrefOf(page, id?, tab?)`（`PageKey = 'now' | 'work' | 'files' | 'review' | 'prefs'`）：gate 展開 `hrefOf('work', id, 'gate')`、session `hrefOf('work', id)`、改的檔 `hrefOf('work', id, 'diff')`、花費 `hrefOf('review', undefined, 'spend')`、落地 `hrefOf('review')`。舊鍵 `'gate'`、`'session'`、`'sessions'`、`'spend'` 不再存在。
- `PageProps` 形狀不變（`data`、`load`、`now`、`route`、`go`、`reload`、`openGate`，`station-ui/src/lib/route.ts:9`）。
- 不加相依套件（`station-ui/package.json` 屬 G）；圖示只用 lucide-react 1.72.0 已有的。
- 送出答案照 `station-ui/src/lib/answer.js`：`HOLD_MS = 5000`，先扣住、時間到才 `POST /answer`（欄位 nonce、root、id、answers JSON）；`201` 才算送到。扣住的關卡記在 `GateDrawer.tsx` 的 `holdGate`／`releaseGate`／`useHeld`，key 是 `heldKey(s) = s.id + '@' + s.gateAt`。
- `/clear` 一次清一個（`scripts/station.js:1330`），在跑的 session 回 409；清掉無法收回，所以「可復原」＝送出前扣 `HOLD_MS`，toast 上按「復原」就不送。
- 新 CSS 不能有沒人用的 class：`scripts/css-dead.js` 的 `scan()` 全部 0 dead 是整組完成條件（`station-ui/src/components/ui/css-dead.test.ts:3`）。`Now.css` 的每個 class 都要在 `Now.tsx` 字面出現。
- 色彩只用 `index.css` 既有 token：`--sd-ok`、`--sd-warn`、`--sd-muted-ink`、`--border`、`--card`、`--muted`、`--primary`、`--popover`（`station-ui/src/index.css:86-88`）；間距 4/8/12/16/24/32、圓角 10/6（synthesis.html 註解）。
- 測試只跑自己的檔：`cd station-ui && npx vitest run src/components/Now.test.tsx`；型別 `cd station-ui && npx tsc --noEmit`。整套由上層 session 在收組時跑。
- 畫面文字繁體中文；程式、commit 訊息照舊。

## Risks

- D 的 `hrefOf` 第三個參數對 `review` 是否就是子分頁（`#/review/spend`）未在共用介面寫明 — Task 2 — 先讀 `station-ui/src/lib/route.ts` 的 `hrefOf`，若 review 子分頁另有寫法，只改 `SPEND` 一個常數（已記在 notes）。
- `sessions[].days[].day` 與「今天」的日界：`lib/detail.js:666` 的 `daysOf` 用 `:524` 的 `dayOf`（`getFullYear`／`getMonth`／`getDate`）把每個 request 記到本機日，用 UTC 日（`toISOString`）會在台灣早上 8 點前把今天的花費算成昨天 — Task 1 — `dayOf(now)` 照 `lib/detail.js:524` 同形狀取本機日，測試用本機日期的頭尾兩刻（00:30、23:30）都得到同一天，不依賴執行機器的時區。
- 在跑列的「改的檔數」只有 `claims`（宣告的檔）可用，station-data 沒有每 session 的 +/− — Task 1 — `files` 取 `new Set(claims).size`，+/− 數字不畫；要 +/− 得走 C 的 `/station/files/tree`，不在本組。
- `sonner` 被 mock 時 `@/components/ui/sonner` 仍要拿到 `Toaster` — Task 2 — mock 用 `importOriginal` 展開原模組只換 `toast`。

## Task 1: 現在頁的資料函式

**Files:**
- Modify: `station-ui/src/components/Now.tsx` — 整檔換成本頁的 import 區（含 Task 2 畫面要用的）、純函式與型別（舊的 KPI／卡片元件與 `blockedOf`、`progressOf`、`inUseOf`、`mediansOf` 移除）
- Test: `station-ui/src/components/Now.test.tsx`
- Read: `station-ui/src/lib/answer.js` — `optionsOf`（建議選項排第一、`short` 去掉 (Recommended)）
- Read: `station-ui/src/lib/model.js` — `gateOf`、`isWaiting`、`Gate`、Session 的 `pending`、`days`
- Read: `station-ui/src/lib/live.ts` — `lastOf`、`ms`、`LiveSession`
- Read: `station-ui/src/components/GateDrawer.tsx` — `heldKey`
- Read: `station-ui/src/lib/route.ts` — `PageProps`
- Read: `station-ui/src/lib/pages.ts` — `registerPage`（D；Task 1 先 import）
- Read: `lib/detail.js` — `:524` `dayOf`（本機日 `YYYY-MM-DD`），`:666` `daysOf`（session 每日花費以本機日記）
- Read: `lib/station.js` — `:1187` `seriesOf`

**Interfaces:**
- Consumes: `optionsOf(question) → { n, label, short, description, recommended }[]`；`gateOf(sessions, id, now) → Gate | null`；`heldKey(s: { id, gateAt? }) → string`
- Produces: `gatesOf(sessions: NowSession[], now: number, held: ReadonlySet<string>) → GateCard[]`；`clashesOf(sessions) → Clash[]`；`staleOf(sessions, now) → Stop | null`；`runsOf(sessions, now) → Run[]`；`shareOf(runs) → { total: number, segs: Seg[] }`；`pctLabel(p: number) → string`；`quotaOf(data, now) → Quota[]`；`ringsOf(q: Quota) → Ring[]`；`tallyOf(series: Series | null) → Tally`；`mid(s: string, n: number) → string`；`nameOf(s) → string`；`dayOf(now) → string`；型別 `NowSession`、`Series`、`Quota`、`GateCard`、`Clash`、`Stop`、`Run`、`Seg`、`Ring`、`Tally`、`Option`

**Flows:** none

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. Write the failing test. 把 `station-ui/src/components/Now.test.tsx` 整檔換成：

In `station-ui/src/components/Now.test.tsx`:

```tsx
// station-ui/src/components/Now.test.tsx — 「現在」（spec §2；synthesis.html 的 now-*）：資料函式。
import { describe, expect, it } from 'vitest';
import { clashesOf, dayOf, gatesOf, mid, pctLabel, quotaOf, ringsOf, runsOf, shareOf, staleOf, tallyOf } from './Now';
import type { NowSession } from './Now';
const MIN = 60e3;
const NOW = new Date(2026, 10, 18, 14, 2).getTime();
const DAY = dayOf(NOW);
const at = (d: number, h: number, m = 0) => new Date(2026, 10, d, h, m).getTime();
const ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'land'];
const S = (o: Partial<NowSession>): NowSession => ({
  id: 'aaaaaaaa-0001', root: 'F:/r', project: 'fankeel', task: '任務', state: 'live', stage: 'build', route: ROUTE,
  started: NOW - 90 * MIN, updated: NOW - MIN, usd: 1.5, agentUsd: 0.5, ...o,
});
const ASK = (question: string, labels: string[], multiSelect = false) => ({ questions: [{ question, multiSelect, options: labels.map((label) => ({ label })) }] });
const QUOTA = { accounts: [
  { key: 'k1', windows: [{ end: at(18, 18), steps: [{ from: at(18, 13), to: at(18, 14), v: 20 }, { from: at(18, 14), to: NOW, v: 38 }] }],
    forecast: { pct: 65, resets: at(21, 9), out: at(19, 22) }, out5: at(18, 17, 40) },
  { key: 'k2', windows: [{ end: at(18, 18), steps: [{ from: at(18, 13), to: NOW, v: 8 }] }], forecast: { pct: 29, resets: at(21, 9), out: null }, out5: null },
] };
describe('Now — gate 卡', () => {
  it('gatesOf: longest wait first; one single-choice question goes straight from the card, anything else expands', () => {
    const ss = [
      S({ id: 'g1', task: '短', gateAt: NOW - 5 * MIN, pending: ASK('要不要進 build？', ['先改', '進 build (Recommended)']) }),
      S({ id: 'g2', task: '長', gateAt: NOW - 40 * MIN, pending: { questions: [...ASK('a', ['x']).questions, ...ASK('b', ['y']).questions] } }),
      S({ id: 'g3', task: '多選', gateAt: NOW - 20 * MIN, pending: ASK('哪些？', ['p', 'q'], true) }),
      S({ id: 'r1' }),
    ];
    const g = gatesOf(ss, NOW, new Set());
    expect(g.map((x) => [x.id, x.direct])).toEqual([['g2', false], ['g3', false], ['g1', true]]);
    expect(g[2].options.map((o) => [o.short, o.recommended])).toEqual([['進 build', true], ['先改', false]]);
    expect(g[2]).toMatchObject({ question: '要不要進 build？', waitedMs: 5 * MIN, key: 'g1@' + (NOW - 5 * MIN), stage: 'build' });
  });
  it('a gate the user just sent (held) leaves the list', () => {
    const ss = [S({ id: 'g1', gateAt: NOW - MIN, pending: ASK('q', ['a']) }), S({ id: 'g2', gateAt: NOW - 2 * MIN, pending: ASK('q', ['a']) })];
    expect(gatesOf(ss, NOW, new Set(['g2@' + (NOW - 2 * MIN)])).map((x) => x.id)).toEqual(['g1']);
  });
});
describe('Now — 撞檔與停了沒收', () => {
  it('clashesOf: a file two running sessions claim, each holder once', () => {
    const c = clashesOf([S({ id: 'c1', task: 'A', claims: ['lib/station.js', 'lib/station.js'] }), S({ id: 'c2', task: 'B', claims: ['lib/station.js', 'x.js'] }),
      S({ id: 's1', state: 'stale', claims: ['x.js'] })]);
    expect(c).toEqual([{ file: 'lib/station.js', holders: [{ id: 'c1', task: 'A' }, { id: 'c2', task: 'B' }] }]);
  });
  it('staleOf: every stopped session in one row, the longest idle named; a waiting one is not stopped', () => {
    const st = staleOf([S({ id: 's1', state: 'stale', task: '舊', updated: NOW - 180 * MIN, started: NOW - 200 * MIN }),
      S({ id: 's2', state: 'stale', task: '新', updated: NOW - 20 * MIN }), S({ id: 's3', state: 'stale', gateAt: NOW - MIN })], NOW)!;
    expect(st.list.map((s) => s.id)).toEqual(['s1', 's2']);
    expect(st).toMatchObject({ oldest: '舊', idleMs: 180 * MIN });
    expect(staleOf([S({})], NOW)).toBeNull();
  });
});
describe('Now — 在跑與今日花費占比', () => {
  const rows = runsOf([
    S({ id: 'r1', days: [{ day: DAY, usd: 2 }] }),
    S({ id: 'r2', days: [{ day: '2026-11-10', usd: 50 }, { day: DAY, usd: 7.5 }], claims: ['a.js', 'b.js', 'a.js'] }),
    S({ id: 'q1', updated: NOW - 30 * MIN, started: NOW - 40 * MIN }),
    S({ id: 'w1', gateAt: NOW - MIN }),
    S({ id: 'd1', state: 'down' }),
  ], NOW);
  it("runsOf: gates first, then by today's spend; files are the distinct claims; a down session is not running", () => {
    expect(rows.map((r) => [r.s.id, r.need, r.today, r.files])).toEqual([['w1', 'gate', 0, 0], ['r2', 'run', 7.5, 2], ['r1', 'run', 2, 0], ['q1', 'quiet', 0, 0]]);
  });
  it("shareOf: only today's spenders, biggest first, each with its percent", () => {
    const { total, segs } = shareOf(rows);
    expect(total).toBe(9.5);
    expect(segs.map((g) => [g.id, pctLabel(g.pct)])).toEqual([['r2', '79%'], ['r1', '21%']]);
    expect([pctLabel(0.5), pctLabel(0.05)]).toEqual(['0.5%', '<0.1%']);
  });
});
describe('Now — 額度環與今日落地', () => {
  it('quotaOf: a closed 5h window is no reading; an unnamed account is 帳號 N', () => {
    const qs = quotaOf({ sessions: [], quota: { accounts: [{ key: 'old', windows: [{ end: NOW - MIN, steps: [{ from: 0, to: 1, v: 50 }] }] }, ...QUOTA.accounts] } }, NOW);
    expect(qs.map((q) => q.left5)).toEqual([null, 62, 92]);
    expect(qs.map((q) => q.name)).toEqual(['帳號 1', '帳號 2', '帳號 3']);
  });
  it('ringsOf: a ring takes colour only when it runs out before it resets, or is already out', () => {
    const qs = quotaOf({ sessions: [], quota: QUOTA, profiles: { machine: { values: { 'station.accounts': 'k1=主帳號' } } } }, NOW);
    expect(qs[0].name).toBe('主帳號');
    expect(qs.map((q) => ringsOf(q).map((r) => [r.win, r.left, r.warn]))).toEqual([[['5h', 62, true], ['7d', 35, true]], [['5h', 92, false], ['7d', 71, false]]]);
    expect(ringsOf({ ...qs[1], left5: 0 })[0].warn).toBe(true);
    expect(ringsOf({ ...qs[1], left5: null })[0]).toMatchObject({ left: null, warn: false });
  });
  it("tallyOf: today's landings, cost per landing, today's and this week's spend; no series is all null", () => {
    const series = { days: ['1', '2', '3', '4', '5', '6', '7', '8'], landed: [9, 0, 0, 0, 0, 0, 5, 3], usd: [100, 1, 1, 1, 1, 1, 40, 28.2], sessions: [1, 1, 1, 1, 1, 1, 1, 1] };
    expect(tallyOf(series)).toEqual({ landed: 3, per: 9.4, today: 28.2, week: 73.2 });
    expect(tallyOf({ ...series, landed: [0, 0, 0, 0, 0, 0, 0, 0] }).per).toBeNull();
    expect(tallyOf(null)).toEqual({ landed: null, per: null, today: null, week: null });
  });
  it('mid shortens a long path in the middle and leaves a short one alone', () => {
    expect([mid('abcdefghij', 6), mid('abc', 6)]).toEqual(['ab…hij', 'abc']);
  });
  it('dayOf is the local day (lib/detail.js:524): 00:30 and 23:30 local are the same day whatever the time zone', () => {
    expect([dayOf(new Date(2026, 10, 18, 0, 30).getTime()), dayOf(new Date(2026, 10, 18, 23, 30).getTime())]).toEqual(['2026-11-18', '2026-11-18']); });
});
```

2. Run it and watch it fail.

```sh
cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/Now.test.tsx
```

Expected: fails — `gatesOf`、`clashesOf`、`runsOf`… are not exported from Now.tsx yet.

3. Write the minimal implementation. 把 `station-ui/src/components/Now.tsx` 整檔換成：

In `station-ui/src/components/Now.tsx`:

```tsx
// station-ui/src/components/Now.tsx — 「現在」（spec §2；synthesis.html 的 now-* 區塊）。
// 由上到下：gate 卡（選項直接送、展開進工作 › Gate）、撞檔、停了沒收、在跑（今日花費占比條）、各帳號 5h／7d 額度環、今日落地。
// 上半是純函式（Now.test.tsx 直接測），下半是畫面；頁由模組頂層 registerPage('now', …) 掛上，App.tsx 不動。
import { useState } from 'react';
import { toast } from 'sonner';
import { Activity, ChevronRight, CircleAlert, Coins, Eye, FileDiff, Hand, Hourglass, LoaderCircle, Maximize2, PackageCheck, RotateCcw, Send, Star, Trash2, TriangleAlert, Users } from 'lucide-react';
import { HeldToast, heldKey, holdGate, releaseGate, useHeld } from '@/components/GateDrawer';
import { HOLD_MS, hold, optionsOf, sendHeld } from '@/lib/answer.js';
import { postForm } from '@/lib/fetch';
import { dur } from '@/lib/format';
import { clock, lastOf, ms, places, usdText } from '@/lib/live';
import type { LiveSession } from '@/lib/live';
import { gateOf, isWaiting } from '@/lib/model.js';
import type { Gate } from '@/lib/model.js';
import { registerPage } from '@/lib/pages';
import { hrefOf } from '@/lib/route';
import type { PageProps } from '@/lib/route';
type Stage = { stage: string; from: number; to?: number | null; waited?: number | null };
export type NowSession = LiveSession & { claims?: string[]; stages?: Stage[] | null; account?: string | null };
export type Series = { days: string[]; landed: number[]; usd: number[]; sessions: number[] };
type Step = { from: number; to: number; v: number };
type QAcc = { key: string; windows?: { end: number; steps: Step[] }[]; forecast?: { pct: number | null; resets: number | null; out: number | null } | null; out5?: number | null };
export type Quota = {
  key: string; name: string; left5: number | null; out5: number | null; reset5: number | null; steps5: Step[];
  left7: number | null; out7: number | null; reset7: number | null;
};
export type Option = ReturnType<typeof optionsOf>[number];
export type GateCard = {
  id: string; key: string; task: string; stage: string | null; route: string[]; waitedMs: number;
  gate: Gate | null; question: string | null; options: Option[]; direct: boolean;
};
export type Clash = { file: string; holders: { id: string; task: string }[] };
export type Stop = { list: NowSession[]; oldest: string; idleMs: number };
export type Run = { s: NowSession; need: 'gate' | 'run' | 'quiet'; today: number; files: number };
export type Seg = { id: string; task: string; usd: number; pct: number };
export type Ring = { win: '5h' | '7d'; left: number | null; reset: number | null; out: number | null; warn: boolean };
export type Tally = { landed: number | null; per: number | null; today: number | null; week: number | null };
const QUIET = 10 * 60e3;
const RANK = { gate: 0, run: 1, quiet: 2 } as const;
export const nameOf = (s: NowSession) => s.task || s.id.slice(0, 8);
/** 今天的本機日，與 lib/detail.js:524 dayOf 同形狀（:666 daysOf 以它記 session 每日花費）；不用 toISOString 的 UTC 日。 */
export const dayOf = (now: number) => { const d = new Date(now); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
/** 結尾才不同的長路徑從中間截；全文留在 title。 */
export function mid(s: string, n: number): string {
  const a = Array.from(s);
  return a.length <= n ? s : a.slice(0, Math.ceil(n / 2) - 1).join('') + '…' + a.slice(a.length - Math.floor(n / 2)).join('');
}
export const pctLabel = (p: number) => (p >= 1 ? Math.round(p) + '%' : p < 0.1 ? '<0.1%' : Math.round(p * 10) / 10 + '%');
/** gate 卡：等最久的在前；只有一題單選、有選項時卡上直接送，其他一律「展開」到工作 › Gate。held 裡的剛送出，先不列。 */
export function gatesOf(sessions: NowSession[], now: number, held: ReadonlySet<string>): GateCard[] {
  return sessions.filter((s) => isWaiting(s) && !held.has(heldKey(s))).map((s): GateCard => {
    const gate = gateOf(sessions, s.id, now) as Gate | null;
    const qs = gate ? gate.questions : [];
    const q = qs[0] ?? null;
    const options = q ? optionsOf(q) : [];
    return {
      id: s.id, key: heldKey(s), task: nameOf(s), stage: s.stage ?? null, route: s.route ?? [],
      waitedMs: Math.max(0, now - (ms(s.gateAt) || now)), gate, question: q ? q.question : null, options,
      direct: qs.length === 1 && !q?.multiSelect && options.length > 0,
    };
  }).sort((a, b) => b.waitedMs - a.waitedMs);
}
/** 撞檔：兩個以上在跑的 session 宣告同一個檔。 */
export function clashesOf(sessions: NowSession[]): Clash[] {
  const by = new Map<string, NowSession[]>();
  for (const s of sessions) if (s.state === 'live') for (const f of new Set(s.claims ?? [])) by.set(f, [...(by.get(f) ?? []), s]);
  return [...by].filter(([, h]) => h.length > 1).map(([file, h]) => ({ file, holders: h.map((x) => ({ id: x.id, task: nameOf(x) })) }));
}
/** 停了沒收：併成一列，停最久的在前。 */
export function staleOf(sessions: NowSession[], now: number): Stop | null {
  const list = sessions.filter((s) => s.state === 'stale' && !isWaiting(s)).sort((a, b) => lastOf(a) - lastOf(b));
  return list.length ? { list, oldest: nameOf(list[0]), idleMs: Math.max(0, now - lastOf(list[0])) } : null;
}
const todayUsd = (s: NowSession, day: string) => (s.days ?? []).reduce((a, d) => a + (d && d.day === day && typeof d.usd === 'number' ? d.usd : 0), 0);
/** 在跑：沒結束的 session 一行一個；等你的在前，其餘照今天的花費。改的檔數是宣告的檔（去重）。 */
export function runsOf(sessions: NowSession[], now: number): Run[] {
  const day = dayOf(now);
  return sessions.filter((s) => s.state === 'live' || s.state === 'stale' || isWaiting(s)).map((s): Run => ({
    s,
    need: isWaiting(s) ? 'gate' : s.state === 'stale' || now - lastOf(s) > QUIET ? 'quiet' : 'run',
    today: todayUsd(s, day),
    files: new Set(s.claims ?? []).size,
  })).sort((a, b) => RANK[a.need] - RANK[b.need] || b.today - a.today);
}
/** 今日花費占比條：今天有花錢的 session，大的在前。 */
export function shareOf(runs: Run[]): { total: number; segs: Seg[] } {
  const xs = runs.filter((r) => r.today > 0);
  const total = Math.round(xs.reduce((a, r) => a + r.today, 0) * 100) / 100;
  const segs = xs.map((r) => ({ id: r.s.id, task: nameOf(r.s), usd: r.today, pct: total ? (r.today / total) * 100 : 0 })).sort((a, b) => b.usd - a.usd);
  return { total, segs };
}
/** 機器 profile 的 station.accounts（`key=名字;…`）；沒取名的帳號叫「帳號 N」。 */
function namesOf(data: PageProps['data']): Record<string, string> {
  const raw = (data?.profiles as { machine?: { values?: Record<string, unknown> } } | undefined)?.machine?.values?.['station.accounts'];
  return Object.fromEntries(String(raw ?? '').split(';').map((p) => p.split('=')).filter((p) => p.length === 2 && p[0].trim()).map(([k, v]) => [k.trim(), v.trim()]));
}
/** 每個帳號：5h 只看還開著的窗（最後一步的已用 %），7d 讀 lib/quota.js forecast，5h 用完時刻是 out5。 */
export function quotaOf(data: PageProps['data'], now: number): Quota[] {
  const names = namesOf(data);
  const list = (data?.quota as { accounts?: QAcc[] } | undefined)?.accounts ?? [];
  return list.map((a, i) => {
    const w = a.windows?.at(-1);
    const open = w && w.end > now ? w : undefined;
    const last = open?.steps?.at(-1);
    const f = a.forecast ?? null;
    return {
      key: a.key, name: names[a.key] || '帳號 ' + (i + 1),
      left5: last ? Math.max(0, 100 - last.v) : null, out5: typeof a.out5 === 'number' ? a.out5 : null, reset5: open ? open.end : null, steps5: open?.steps ?? [],
      left7: f && typeof f.pct === 'number' ? Math.max(0, 100 - f.pct) : null, out7: f?.out ?? null, reset7: f?.resets ?? null,
    };
  });
}
const warnOf = (left: number | null, out: number | null, reset: number | null) =>
  left !== null && (left <= 0 || (out !== null && (reset === null || out < reset)));
/** 一個帳號兩個環；只有照現在速度會在重置前用完（或已用完）的才上色。 */
export const ringsOf = (q: Quota): Ring[] => [
  { win: '5h', left: q.left5, reset: q.reset5, out: q.out5, warn: warnOf(q.left5, q.out5, q.reset5) },
  { win: '7d', left: q.left7, reset: q.reset7, out: q.out7, warn: warnOf(q.left7, q.out7, q.reset7) },
];
/** 今日落地件數、每件 $、今天與近 7 天的花費（lib/station.js seriesOf 的最後一天是今天）。 */
export function tallyOf(series: Series | null): Tally {
  const n = series ? series.days.length : 0;
  if (!series || !n) return { landed: null, per: null, today: null, week: null };
  const landed = series.landed[n - 1] ?? 0;
  const today = series.usd[n - 1] ?? 0;
  const week = Math.round(series.usd.slice(-7).reduce((a, v) => a + (v || 0), 0) * 100) / 100;
  return { landed, per: landed > 0 ? Math.round((today / landed) * 100) / 100 : null, today, week };
}
```

4. Run it and watch it pass.

```sh
cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/Now.test.tsx
```

Expected: 11 passed.

5. Commit.

```sh
git add station-ui/src/components/Now.tsx station-ui/src/components/Now.test.tsx
git commit -m "feat(station-ui): now page data functions for the redesigned 現在"
```

## Task 2: 現在頁的畫面、送出與復原

**Files:**
- Modify: `station-ui/src/components/Now.tsx` — 加一行 `./Now.css` 的 import，檔尾接上畫面元件、`Now` 頁與 `registerPage('now', …)`
- Modify: `station-ui/src/components/Now.css` — 新檔：synthesis.html 現在＋ frame 的版面（`now-` 前綴）
- Test: `station-ui/src/components/Now.test.tsx` — 換掉開頭 import 區，檔尾接上畫面測試
- Read: `station-ui/src/lib/pages.ts` — `registerPage`（D）
- Read: `station-ui/src/lib/route.ts` — `hrefOf(page, id?, tab?)`、`parseRoute`、`PageProps`（D）
- Read: `station-ui/src/components/GateDrawer.tsx` — `HeldToast`、`holdGate`、`releaseGate`、`useHeld`
- Read: `station-ui/src/lib/answer.js` — `HOLD_MS`、`hold`、`sendHeld`
- Read: `station-ui/src/lib/fetch.ts` — `postForm(url, fields) → Got<string>`
- Read: `station-ui/src/lib/format.ts` — `dur`
- Read: `station-ui/src/lib/live.ts` — `clock`、`places`、`usdText`
- Read: `.fankeel/build/2026-11-19-station-concepts/synthesis.html` — `.s-now`…`.s-landed` 規則（:75-164、:386-416）與 `now-*` 繪製（:699-720、:846-898）

**Interfaces:**
- Consumes: Task 1 的 `gatesOf`、`clashesOf`、`staleOf`、`runsOf`、`shareOf`、`pctLabel`、`quotaOf`、`ringsOf`、`tallyOf`、`mid`、`nameOf` 與型別；D 的 `registerPage(key: PageKey, render: (p: PageProps) => ReactNode): void`、`hrefOf(page: PageKey, id?: string, tab?: string): string`、`parseRoute(hash)`
- Produces: `export function Now(p: PageProps)`（也是 default export）；`registerPage('now', …)` 的副作用

**Flows:** F6

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. Write the failing test. 把 `station-ui/src/components/Now.test.tsx` 開頭的 import 區（到 `import type { NowSession } from './Now';` 為止）換成下面這段：

In `station-ui/src/components/Now.test.tsx`, replace the import block with:

```tsx
// station-ui/src/components/Now.test.tsx — 「現在」（spec §2；synthesis.html 的 now-*）：資料函式與畫面。
import { act, fireEvent, render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import { HOLD_MS } from '@/lib/answer.js';
import { postForm } from '@/lib/fetch';
import { registerPage } from '@/lib/pages';
import { hrefOf, parseRoute } from '@/lib/route';
import Now, { clashesOf, dayOf, gatesOf, mid, pctLabel, quotaOf, ringsOf, runsOf, shareOf, staleOf, tallyOf } from './Now';
import type { NowSession } from './Now';
vi.mock('@/lib/fetch', () => ({ postForm: vi.fn() }));
vi.mock('@/lib/pages', () => ({ registerPage: vi.fn() }));
vi.mock('sonner', async (importOriginal) => {
  const real = await importOriginal<typeof import('sonner')>();
  return { ...real, toast: Object.assign(vi.fn(), { custom: vi.fn(), success: vi.fn(), error: vi.fn(), dismiss: vi.fn() }) };
});
const post = vi.mocked(postForm);
const T = vi.mocked(toast);
```

然後在檔尾接上：

In `station-ui/src/components/Now.test.tsx`, append:

```tsx
type L = { loading: boolean; hasData: boolean; error: null; readAt: number | null };
const LOAD: L = { loading: false, hasData: true, error: null, readAt: NOW };
function draw(sessions: NowSession[], extra: Record<string, unknown> = {}, load: L = LOAD) {
  const props = { data: { sessions, nonce: 'n1', ...extra }, load, now: NOW, route: parseRoute('#/'), go: vi.fn(), reload: vi.fn(), openGate: vi.fn() };
  return { ...render(<Now {...props} />), props };
}
const block = (c: HTMLElement, b: string) => c.querySelector(`[data-block="${b}"]`) as HTMLElement;
const SERIES = { days: ['2026-11-17', '2026-11-18'], landed: [5, 3], usd: [40, 28.2], sessions: [9, 6] };
const fetchMock = vi.fn();
describe('Now — 畫面', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    post.mockReset();
    for (const f of [T, T.custom, T.success, T.error, T.dismiss]) f.mockReset();
    fetchMock.mockReset().mockResolvedValue({ status: 201, text: async () => '' });
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  it('registers itself as the now page', () => {
    expect(vi.mocked(registerPage).mock.calls.some(([k]) => k === 'now')).toBe(true);
  });
  it('top to bottom: gates, clash, stopped, running, quota rings, landed today', () => {
    const { container } = draw([
      S({ id: 'g1', gateAt: NOW - MIN, pending: ASK('q', ['a']) }),
      S({ id: 'c1', claims: ['x.js'] }), S({ id: 'c2', claims: ['x.js'] }),
      S({ id: 's1', state: 'stale' }),
    ], { quota: QUOTA, series: SERIES });
    const want = ['now-gates', 'now-clash', 'now-stale', 'now-runs', 'now-quota', 'now-landed'];
    const order = [...container.querySelectorAll('[data-block]')].map((e) => e.getAttribute('data-block')!).filter((b) => want.includes(b));
    expect(order).toEqual(want);
  });
  it('a gate option goes straight from the card: held five seconds with 復原, then POST /answer', async () => {
    const { container } = draw([S({ id: 'gs1', task: '送出測試', gateAt: NOW - MIN, pending: ASK('要不要進 build？', ['先改', '進 build (Recommended)']) })]);
    const card = block(container, 'now-gates');
    const chips = card.querySelectorAll('input[data-action="pick"]');
    expect([...chips].map((c) => c.parentElement!.textContent)).toEqual(['進 build', '先改']);
    fireEvent.click(chips[1]);
    fireEvent.click(card.querySelector('[data-action="send"]')!);
    expect(T.custom).toHaveBeenCalledTimes(1);
    expect(block(container, 'now-gates')).toBeNull();
    await act(async () => { await vi.advanceTimersByTimeAsync(HOLD_MS); });
    await vi.waitFor(() => expect(T.success).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, opts] = fetchMock.mock.calls[0];
    expect(url).toBe('/answer');
    expect((opts.body as URLSearchParams).get('answers')).toBe(JSON.stringify({ '要不要進 build？': '先改' }));
    expect(T.success).toHaveBeenCalledWith('「先改」送到了', { description: '送出測試 會接著做' });
  });
  it('復原 on the held toast cancels the send and brings the card back', async () => {
    const { container } = draw([S({ id: 'gu1', gateAt: NOW - MIN, pending: ASK('q', ['a', 'b']) })]);
    fireEvent.click(block(container, 'now-gates').querySelector('[data-action="send"]')!);
    const toastEl = render(T.custom.mock.calls[0][0]('t1') as ReactElement);
    fireEvent.click(toastEl.container.querySelector('[data-action="undo"]')!);
    await act(async () => { await vi.advanceTimersByTimeAsync(HOLD_MS); });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(block(container, 'now-gates')).not.toBeNull();
  });
  it('a gate with more than one question, or multi-select, only expands into 工作 › Gate', () => {
    const { container } = draw([S({ id: 'gm1', gateAt: NOW - MIN, pending: { questions: [...ASK('a', ['x']).questions, ...ASK('b', ['y']).questions] } })]);
    const card = block(container, 'now-gates');
    expect(card.querySelector('[data-action="send"]')).toBeNull();
    expect([...card.querySelectorAll('[data-action="expand-gate"]')].map((a) => a.getAttribute('href'))).toEqual([hrefOf('work', 'gm1', 'gate'), hrefOf('work', 'gm1', 'gate')]);
  });
  it('撞檔 names the file and its holders and links to the first holder in 工作', () => {
    const { container } = draw([S({ id: 'c1', task: 'A', claims: ['lib/station.js'] }), S({ id: 'c2', task: 'B', claims: ['lib/station.js'] })]);
    const row = block(container, 'now-clash').querySelector('li')!;
    expect(row.querySelector('code')!.getAttribute('title')).toBe('lib/station.js');
    expect(row.textContent).toContain('A、B');
    expect(row.querySelector('[data-action="open-clash"]')!.getAttribute('href')).toBe(hrefOf('work', 'c1'));
  });
  it('清掉 N 個 waits five seconds with 復原, then posts /clear for each and reloads', async () => {
    post.mockResolvedValue({ ok: true, data: '{"ok":true}' });
    const { container, props } = draw([S({ id: 's1', state: 'stale' }), S({ id: 's2', state: 'stale', root: 'F:/q' })]);
    const btn = block(container, 'now-stale').querySelector('[data-action="clear-stale"]')!;
    expect(btn.textContent).toBe('清掉 2 個');
    fireEvent.click(btn);
    expect(T).toHaveBeenCalledWith('要清掉 2 個停了的 session', expect.objectContaining({ duration: HOLD_MS, action: expect.objectContaining({ label: '復原' }) }));
    expect(post).not.toHaveBeenCalled();
    await act(async () => { await vi.advanceTimersByTimeAsync(HOLD_MS); });
    await vi.waitFor(() => expect(props.reload).toHaveBeenCalled());
    expect(post.mock.calls).toEqual([['/clear', { root: 'F:/r', id: 's1', nonce: 'n1' }], ['/clear', { root: 'F:/q', id: 's2', nonce: 'n1' }]]);
    expect(T.success).toHaveBeenCalledWith('清掉 2 個停了的 session', { description: '全部清單裡仍查得到。' });
    expect(props.reload).toHaveBeenCalled();
  });
  it('復原 on the clear toast sends nothing; a refused clear says why', async () => {
    const a = draw([S({ id: 's1', state: 'stale' })]);
    fireEvent.click(block(a.container, 'now-stale').querySelector('[data-action="clear-stale"]')!);
    act(() => { (T.mock.calls[0][1] as { action: { onClick(): void } }).action.onClick(); });
    await act(async () => { await vi.advanceTimersByTimeAsync(HOLD_MS); });
    expect(post).not.toHaveBeenCalled();
    a.unmount();
    post.mockResolvedValueOnce({ ok: false, status: 409, why: 'session 還在跑' });
    const b = draw([S({ id: 's2', state: 'stale' })]);
    fireEvent.click(block(b.container, 'now-stale').querySelector('[data-action="clear-stale"]')!);
    await act(async () => { await vi.advanceTimersByTimeAsync(HOLD_MS); });
    await vi.waitFor(() => expect(T.error).toHaveBeenCalled());
    expect(T.error).toHaveBeenCalledWith('清掉 0 個，1 個沒清掉', { description: 'session 還在跑' });
  });
  it("running rows: one per session, today's share bar, every number a link", () => {
    const { container } = draw([
      S({ id: 'r1', task: '甲', days: [{ day: DAY, usd: 2 }] }),
      S({ id: 'r2', task: '乙', days: [{ day: DAY, usd: 6 }], claims: ['a.js', 'b.js'] }),
    ]);
    const bar = block(container, 'now-spend');
    expect([...bar.querySelectorAll('[role="listitem"]')].map((s) => s.getAttribute('aria-label'))).toEqual(['乙：$6.00，75%', '甲：$2.00，25%']);
    expect(bar.querySelector('[data-action="open-spend"]:not([role])')!.textContent).toBe('$8.00');
    const rows = block(container, 'now-runs').querySelectorAll('li');
    expect(rows).toHaveLength(2);
    expect(rows[0].querySelector('[data-action="open-session"]')!.getAttribute('href')).toBe(hrefOf('work', 'r2'));
    expect(rows[0].querySelector('[data-action="open-files"]')!.getAttribute('href')).toBe(hrefOf('work', 'r2', 'diff'));
    expect(rows[0].querySelector('[data-action="open-spend"]')!.getAttribute('href')).toBe(hrefOf('review', undefined, 'spend'));
  });
  it('a ring that runs out before reset is coloured; clicking the 5h ring opens its projection line', () => {
    const { container } = draw([], { quota: QUOTA });
    const side = block(container, 'now-quota');
    const rings = side.querySelectorAll('[data-action="open-quota"]');
    expect([...rings].map((r) => r.hasAttribute('data-warn'))).toEqual([true, true, false, false]);
    fireEvent.click(rings[0]);
    const detail = block(container, 'now-quota-detail');
    expect(detail.querySelector('svg[role="img"]')!.getAttribute('aria-label')).toBe('帳號 1 這個 5 小時窗已用 38%，照最近 1 小時的速度約 17:40 用到 100%，18:00 重設');
    expect(detail.querySelector('[data-proj]')).not.toBeNull();
    fireEvent.click(rings[0]);
    expect(block(container, 'now-quota-detail')).toBeNull();
  });
  it("今日落地 shows today's count and cost each, and opens 回顧", () => {
    const landed = block(draw([], { series: SERIES }).container, 'now-landed');
    expect(landed.getAttribute('href')).toBe(hrefOf('review'));
    expect(landed.textContent).toMatch(/3\s*件.*\$9\.40 \/ 件/);
  });
  it('before the first read the counts are dashes, never 0', () => {
    const c = draw([], {}, { loading: true, hasData: false, error: null, readAt: null }).container;
    expect([...c.querySelectorAll('[data-count]')].map((e) => e.textContent)).toEqual(['—', '—']);
    expect(block(c, 'now-landed').textContent).toContain('—');
  });
});
```

2. Run it and watch it fail.

```sh
cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/Now.test.tsx
```

Expected: the `Now — 畫面` tests fail — `Now` has no default export and `registerPage` was never called.

3. Write the minimal implementation. Task 1 已寫好整個 import 區（tsconfig 沒開 noUnusedLocals，畫面用到的先 import 著）；在 `station-ui/src/components/Now.tsx` 的 `import type { PageProps } from '@/lib/route';` 下一行加 `import './Now.css';`，然後在檔尾接上：

In `station-ui/src/components/Now.tsx`, append:

```tsx
const FIVE_H = 5 * 3600e3;
const WD = '日一二三四五六';
// 回顧 › 花費（D 的 hrefOf 第三個參數是子分頁）。
const SPEND = hrefOf('review', undefined, 'spend');
/** 今天的寫「17:40」，其他天寫「週四 22:00」。 */
const when = (t: number, now: number) =>
  (new Date(t).toDateString() === new Date(now).toDateString() ? '' : '週' + WD[new Date(t).getDay()] + ' ') + clock(t);
const timers = {
  setTimeout: (f: () => void, t: number) => window.setTimeout(f, t),
  clearTimeout: (t: number) => window.clearTimeout(t),
};
/** 站別點：完成實心、目前大一圈、還沒到空心。 */
function Dots({ route, stage, gate }: { route: string[]; stage: string | null; gate: boolean }) {
  const p = places(route, stage, gate);
  if (!p) return <span className="now-stage">初始化中</span>;
  const at = p.findIndex((x) => x === 'cur' || x === 'gate');
  return (
    <span className="now-route" role="img" aria-label={`第 ${at + 1} 站，共 ${p.length} 站：${stage}`}>
      <span className="now-dots">{p.map((x, i) => <span key={i} className="now-dot" data-at={x === 'done' ? 'done' : i === at ? 'now' : 'todo'} />)}</span>
      <span className="now-stage">{stage}</span>
    </span>
  );
}
function GateView({ g, nonce, reload }: { g: GateCard; nonce: string; reload(): void }) {
  const [pick, setPick] = useState(0);
  const expand = hrefOf('work', g.id, 'gate');
  // 送出照 GateDrawer 那條：扣住 HOLD_MS、toast 上有復原，時間到才 POST /answer。
  const send = () => {
    const o = g.options[pick];
    if (!g.gate || !o || g.question === null) return;
    holdGate(g.key);
    sendHeld({ gate: g.gate, answers: { [g.question]: o.label }, short: o.short, nonce }, {
      fetchImpl: (url: string, opts: RequestInit) => fetch(url, opts),
      ...timers,
      notify(kind: string, p: { cancel?: () => boolean; why?: string; next?: string }) {
        if (kind === 'held') {
          toast.custom((t) => (
            <HeldToast short={o.short} task={g.task} seconds={HOLD_MS / 1000}
              onUndo={() => { if (p.cancel?.()) releaseGate(g.key); toast.dismiss(t); }}
              onDismiss={() => toast.dismiss(t)} />
          ), { duration: HOLD_MS });
        } else if (kind === 'sent') {
          toast.success('「' + o.short + '」送到了', { description: g.task + ' 會接著做' });
          reload();
        } else {
          releaseGate(g.key);
          toast.error(p.why ?? '沒有送出', { description: p.next });
        }
      },
    });
  };
  return (
    <article className="now-gate" data-gate={g.id}>
      <header className="now-gate-h">
        <Hand className="now-hand" aria-label="等你決定" />
        <a className="now-gate-t" dir="auto" href={hrefOf('work', g.id)} data-action="open-session" title={g.task}>{g.task}</a>
        <Dots route={g.route} stage={g.stage} gate />
        <span className="now-wait"><span className="sr-only">等了 </span>{dur(g.waitedMs)}</span>
        <a className="now-ib" href={expand} data-action="expand-gate" aria-label={'展開關卡：' + g.task} title="展開成 Gate 分頁"><Maximize2 aria-hidden="true" /></a>
      </header>
      <p className="now-q" dir="auto">{g.question ?? '這個關卡沒有問題可答'}</p>
      {g.direct ? (
        <div className="now-gate-f">
          <fieldset className="now-chips">
            <legend className="sr-only">{g.question}</legend>
            {g.options.map((o, i) => (
              <label key={o.label} className="now-chip">
                <input type="radio" name={'gate-' + g.id} checked={pick === i} onChange={() => setPick(i)} data-action="pick" />
                <span dir="auto">{o.short}</span>
                {o.recommended && <Star className="now-rec" aria-label="建議" />}
              </label>
            ))}
          </fieldset>
          <button type="button" className="now-send" data-action="send" onClick={send}><Send aria-hidden="true" /><span>送出回答</span></button>
        </div>
      ) : (
        <a className="now-send" href={expand} data-action="expand-gate">展開回答</a>
      )}
    </article>
  );
}
function Also({ clashes, stop, nonce, reload }: { clashes: Clash[]; stop: Stop | null; nonce: string; reload(): void }) {
  const [busy, setBusy] = useState(false);
  // 清掉收不回來，所以先扣 HOLD_MS；toast 的「復原」在時間到前取消。一個一個清，被拒的第一個原因寫在 toast。
  const clear = (list: NowSession[]) => {
    setBusy(true);
    const h = hold(async () => {
      let done = 0;
      let why = '';
      for (const s of list) {
        const r = await postForm('/clear', { root: s.root, id: s.id, nonce });
        if (r.ok) done += 1;
        else why ||= r.status === 0 ? '連不上 station serve；確認它還在跑再試一次' : r.why;
      }
      setBusy(false);
      if (done === list.length) toast.success('清掉 ' + done + ' 個停了的 session', { description: '全部清單裡仍查得到。' });
      else toast.error('清掉 ' + done + ' 個，' + (list.length - done) + ' 個沒清掉', { description: why });
      reload();
    }, HOLD_MS, timers);
    toast('要清掉 ' + list.length + ' 個停了的 session', {
      description: HOLD_MS / 1000 + ' 秒內可以復原', duration: HOLD_MS,
      action: { label: '復原', onClick: () => { if (h.cancel()) setBusy(false); } },
    });
  };
  if (clashes.length === 0 && !stop) return null;
  return (
    <div className="now-also" aria-label="其他卡在你身上的事">
      {clashes.length > 0 && (
        <ul className="now-also-l" data-block="now-clash" aria-label="撞檔：不只一個 session 在改同一個檔">
          {clashes.map((c) => {
            const who = c.holders.map((x) => x.task).join('、');
            return (
              <li key={c.file} className="now-also-r">
                <CircleAlert className="now-warn" aria-label="撞檔" />
                <span className="now-also-m">
                  <code className="now-also-p" dir="ltr" title={c.file}>{mid(c.file, 52)}</code>
                  <span className="now-also-s" dir="auto" title={who}><Users aria-hidden="true" /><span className="tabular-nums">{c.holders.length}</span><span className="now-also-st">{who}</span></span>
                </span>
                <a className="now-also-b" href={hrefOf('work', c.holders[0].id)} data-action="open-clash"><Eye aria-hidden="true" /><span>看是誰在改</span></a>
              </li>
            );
          })}
        </ul>
      )}
      {stop && (
        <div className="now-also-r" data-block="now-stale">
          <Hourglass className="now-warn" aria-label="停了沒收" />
          <span className="now-also-m">
            <a href={hrefOf('work')} data-action="list-stale"><b className="tabular-nums">{stop.list.length}</b> 個停了沒收</a>
            <span className="now-also-s" dir="auto" title={stop.oldest}><span className="now-also-st">最久 {stop.oldest}</span><span className="tabular-nums">{dur(stop.idleMs)}</span></span>
          </span>
          <button type="button" className="now-also-b" data-action="clear-stale" disabled={busy} aria-busy={busy || undefined} onClick={() => clear(stop.list)}>
            <Trash2 aria-hidden="true" /><span>{busy ? '清除中…' : '清掉 ' + stop.list.length + ' 個'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
const ST = {
  gate: { Icon: Hand, word: '等你回答', cls: 'now-st now-st-gate' },
  run: { Icon: LoaderCircle, word: '在跑', cls: 'now-st now-st-run' },
  quiet: { Icon: Hourglass, word: '10 分以上沒動靜', cls: 'now-st now-st-quiet' },
} as const;
function Runs({ runs, has }: { runs: Run[]; has: boolean }) {
  const [hot, setHot] = useState<string | null>(null);
  const { total, segs } = shareOf(runs);
  return (
    <section className="now-sec" aria-labelledby="now-h-runs">
      <div className="now-runs-h">
        <h2 id="now-h-runs" className="now-h">
          <Activity aria-hidden="true" /><span>在跑</span>
          <a className="now-count" href={hrefOf('work')} data-action="list-sessions" data-count>{has ? runs.length : '—'}</a>
        </h2>
        {segs.length > 0 && (
          <div className="now-share" data-block="now-spend">
            <span className="now-share-bar" role="list" aria-label="今天每個任務占的花費">
              {segs.map((g, i) => (
                <a key={g.id} role="listitem" className="now-seg" data-tone={i % 4} data-hot={hot === g.id ? '' : undefined} style={{ flexGrow: g.usd }}
                  href={SPEND} data-action="open-spend" aria-label={`${g.task}：${usdText(g.usd)}，${pctLabel(g.pct)}`} title={`${g.task} · ${usdText(g.usd)} · ${pctLabel(g.pct)}`}
                  onMouseEnter={() => setHot(g.id)} onMouseLeave={() => setHot(null)} onFocus={() => setHot(g.id)} onBlur={() => setHot(null)} />
              ))}
            </span>
            <a className="now-share-t" href={SPEND} data-action="open-spend" title="今天花了多少">{usdText(total)}</a>
          </div>
        )}
      </div>
      {runs.length === 0 ? (
        <p className="now-empty">{has ? '沒有任務在跑。在任何專案打 /fankeel 開一個任務，3 秒內就會出現在這裡。' : '讀取中…'}</p>
      ) : (
        <ul className="now-rows" data-block="now-runs">
          {runs.map((r) => {
            const st = ST[r.need];
            return (
              <li key={r.s.id} className="now-row" data-need={r.need} data-hot={hot === r.s.id ? '' : undefined}>
                <st.Icon className={st.cls} aria-label={st.word} />
                <a className="now-row-t" dir="auto" href={hrefOf('work', r.s.id)} data-action="open-session" title={nameOf(r.s)}>{nameOf(r.s)}</a>
                <Dots route={r.s.route ?? []} stage={r.s.stage ?? null} gate={r.need === 'gate'} />
                {r.files > 0
                  ? <a className="now-files" href={hrefOf('work', r.s.id, 'diff')} data-action="open-files" title={'宣告了 ' + r.files + ' 個檔'}><FileDiff aria-hidden="true" /><span className="tabular-nums">{r.files}</span></a>
                  : <span className="now-files" />}
                <a className="now-cost" href={SPEND} data-action="open-spend" title="這個 session 今天的花費">{usdText(r.today)}</a>
                <ChevronRight className="now-go" aria-hidden="true" />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
/** 使用中帳號這個 5h 窗：已用的階梯線，加照最近 1 小時速度推到 100% 的虛線（out5）。 */
function QuotaPlot({ q, now }: { q: Quota; now: number }) {
  const lastStep = q.steps5[q.steps5.length - 1];
  if (q.reset5 === null || q.left5 === null || !lastStep) return null;
  const end = q.reset5, t0 = end - FIVE_H;
  const x = (t: number) => ((Math.min(Math.max(t, t0), end) - t0) / FIVE_H) * 300;
  const y = (v: number) => 100 - Math.min(100, Math.max(0, v));
  const pts = [...q.steps5.flatMap((p) => [[x(p.from), y(p.v)], [x(p.to), y(p.v)]]), [x(now), y(lastStep.v)]];
  const used = 100 - q.left5;
  const label = `${q.name} 這個 5 小時窗已用 ${Math.round(used)}%` + (q.out5 !== null ? `，照最近 1 小時的速度約 ${clock(q.out5)} 用到 100%` : '') + `，${clock(end)} 重設`;
  return (
    <figure className="now-plot">
      <svg viewBox="0 0 300 100" preserveAspectRatio="none" role="img" aria-label={label} className="now-plot-svg">
        <line x1="0" y1="0" x2="300" y2="0" stroke="currentColor" strokeOpacity="0.2" vectorEffect="non-scaling-stroke" />
        <polyline data-used points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        {q.out5 !== null && <line data-proj x1={x(now)} y1={y(used)} x2={x(q.out5)} y2="0" stroke="currentColor" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />}
      </svg>
      <figcaption className="now-plot-c"><span>{clock(t0)}</span><span>{clock(end)} 重設</span></figcaption>
    </figure>
  );
}
function RingView({ r, now, open, onToggle }: { r: Ring; now: number; open: boolean; onToggle(): void }) {
  const C = 2 * Math.PI * 26;
  const out = r.left !== null && r.left <= 0 ? '已用完' : r.out !== null ? '約 ' + when(r.out, now) + ' 用完' : '';
  const label = (r.left === null ? r.win + ' 沒有讀數' : `${r.win} 剩 ${Math.round(r.left)}%`) + (r.reset !== null ? `，${when(r.reset, now)} 重置` : '') + (r.warn && out ? '，' + out : '');
  return (
    <button type="button" className="now-ring" data-warn={r.warn ? '' : undefined} aria-expanded={open} aria-label={label} title={label} data-action="open-quota" onClick={onToggle}>
      <svg className="now-ring-svg" viewBox="0 0 64 64" aria-hidden="true">
        <circle className="now-ring-bg" cx="32" cy="32" r="26" />
        {r.left !== null && <circle className="now-ring-fg" cx="32" cy="32" r="26" strokeDasharray={`${((C * Math.min(100, Math.max(0, r.left))) / 100).toFixed(2)} ${C.toFixed(2)}`} transform="rotate(-90 32 32)" />}
      </svg>
      <span className="now-ring-n">{r.left === null ? '—' : Math.round(r.left)}{r.left !== null && <small>%</small>}</span>
      <span className="now-ring-w">{r.win}</span>
      <span className="now-ring-r">
        {r.warn ? <><TriangleAlert aria-hidden="true" />{r.left !== null && r.left <= 0 ? '已用完' : r.out !== null ? when(r.out, now) : ''}</>
          : r.reset !== null ? <><RotateCcw aria-hidden="true" />{when(r.reset, now)}</> : null}
      </span>
    </button>
  );
}
function Side({ qs, tally, has, now }: { qs: Quota[]; tally: Tally; has: boolean; now: number }) {
  const [open, setOpen] = useState<string | null>(null);
  const money = (v: number | null) => (v === null ? '—' : usdText(v));
  return (
    <aside className="now-side" data-block="now-quota" aria-labelledby="now-h-quota">
      <h2 id="now-h-quota" className="now-h">額度</h2>
      {qs.length === 0 && <p className="now-empty">{has ? '讀不到額度：還沒有 session 回報 5h 或 7d 的用量。' : '讀取中…'}</p>}
      {qs.map((q) => {
        const rings = ringsOf(q);
        const shown = rings.find((r) => open === q.key + ':' + r.win);
        return (
          <div key={q.key} className="now-acct">
            <span className="now-acct-n" dir="auto" title={q.name}>{q.name}</span>
            <div className="now-rings">
              {rings.map((r) => {
                const id = q.key + ':' + r.win;
                return <RingView key={r.win} r={r} now={now} open={open === id} onToggle={() => setOpen((o) => (o === id ? null : id))} />;
              })}
            </div>
            {shown && (
              <div className="now-qd" data-block="now-quota-detail">
                {shown.win === '5h' && <QuotaPlot q={q} now={now} />}
                <p className="now-qd-t">
                  {shown.out !== null ? '照現在速度約 ' + when(shown.out, now) + ' 用完' : '重設前用不完'}
                  {shown.reset !== null && ' · ' + when(shown.reset, now) + ' 重設'}
                </p>
              </div>
            )}
          </div>
        );
      })}
      <div className="now-spend">
        <Coins aria-label="花費" />
        <a className="now-spend-i" href={SPEND} data-action="open-spend" title="今天花了多少"><span className="now-spend-l">今天</span><span className="now-big">{money(tally.today)}</span></a>
        <a className="now-spend-i" href={SPEND} data-action="open-spend" title="這週花了多少"><span className="now-spend-l">本週</span><span className="now-big">{money(tally.week)}</span></a>
      </div>
      <a className="now-landed" href={hrefOf('review')} data-block="now-landed" data-action="open-review" title="今天落地幾件、每件花多少；點進回顧">
        <PackageCheck aria-hidden="true" />
        <span className="now-spend-l">今日落地</span>
        <span className="now-landed-v"><span className="now-big">{tally.landed === null ? '—' : tally.landed}</span><span className="now-landed-u">件</span></span>
        <span className="now-landed-p">{money(tally.per)} / 件</span>
        <ChevronRight className="now-go" aria-hidden="true" />
      </a>
    </aside>
  );
}
export function Now({ data, load, now, reload }: PageProps) {
  const held = useHeld();
  const sessions = (data?.sessions ?? []) as NowSession[];
  const gates = gatesOf(sessions, now, held);
  const nonce = typeof data?.nonce === 'string' ? data.nonce : '';
  const has = load.hasData;
  return (
    <div data-block="now-page" className="now">
      <h1 className="sr-only">現在</h1>
      <div className="now-l">
        <section className="now-sec" aria-labelledby="now-h-gates">
          <h2 id="now-h-gates" className="now-h">
            <Hand aria-hidden="true" /><span>等你決定</span>
            <a className="now-count" href={hrefOf('work')} data-action="list-gates" data-count>{has ? gates.length : '—'}</a>
          </h2>
          {gates.length > 0
            ? <div className="now-gates" data-block="now-gates">{gates.map((g) => <GateView key={g.key} g={g} nonce={nonce} reload={reload} />)}</div>
            : <p className="now-empty">{has ? '沒有在等你的關卡。' : '讀取中…'}</p>}
          <Also clashes={clashesOf(sessions)} stop={staleOf(sessions, now)} nonce={nonce} reload={reload} />
        </section>
        <Runs runs={runsOf(sessions, now)} has={has} />
      </div>
      <Side qs={quotaOf(data, now)} tally={tallyOf((data?.series as Series | undefined) ?? null)} has={has} now={now} />
    </div>
  );
}
export default Now;
registerPage('now', (p) => <Now {...p} />);
```

4. Write `station-ui/src/components/Now.css`（新檔）：

In `station-ui/src/components/Now.css`:

```css
/* station-ui/src/components/Now.css — 「現在」頁（spec §2）：synthesis.html 現在＋ frame 的 .s-* 改 now- 前綴；tokens 來自 index.css。 */
.now { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 32px; padding: 24px; min-block-size: 0; overflow: auto; }
.now-l { display: flex; flex-direction: column; gap: 32px; min-inline-size: 0; }
.now-sec { display: flex; flex-direction: column; gap: 12px; min-inline-size: 0; }
.now-h { display: flex; align-items: center; gap: 8px; margin: 0; font-size: 16px; font-weight: 600; line-height: 1.4; }
.now-h > svg, .now-spend > svg { inline-size: 18px; block-size: 18px; color: var(--sd-muted-ink); }
.now-count { padding: 0 6px; color: var(--sd-muted-ink); font-size: 14px; font-weight: 500; font-variant-numeric: tabular-nums; }
.now-count:hover, .now-gate-t:hover, .now-row-t:hover { text-decoration: underline; text-underline-offset: 4px; }
.now-empty { margin: 0; color: var(--sd-muted-ink); font-size: 14px; }
/* gate 卡 */
.now-gates { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.now-gate { display: flex; flex-direction: column; gap: 12px; padding: 16px; border: 1px solid var(--border); border-radius: 10px; background: var(--card); min-inline-size: 0; }
.now-gate-h { display: flex; align-items: center; gap: 8px; min-inline-size: 0; }
.now-hand { inline-size: 18px; block-size: 18px; flex-shrink: 0; color: var(--sd-warn); }
.now-gate-t { flex: 1; min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 14px; font-weight: 600; line-height: 1.4; }
.now-wait { flex-shrink: 0; color: var(--sd-muted-ink); font-size: 12px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.now-ib { display: inline-grid; place-items: center; flex-shrink: 0; inline-size: 32px; block-size: 32px; border-radius: 6px; color: var(--sd-muted-ink); transition: background-color 150ms ease-out; }
.now-ib:hover { background: var(--muted); color: var(--foreground); }
.now-q { margin: 0; font-size: 16px; font-weight: 500; line-height: 1.4; overflow-wrap: anywhere; }
.now-gate-f { display: flex; align-items: center; gap: 8px; min-inline-size: 0; }
.now-chips { display: flex; flex-wrap: wrap; gap: 8px; flex: 1; min-inline-size: 0; margin: 0; padding: 0; border: 0; }
.now-chip { position: relative; display: inline-flex; align-items: center; gap: 4px; min-block-size: 36px; padding: 0 12px; border: 1px solid var(--border); border-radius: 999px; font-size: 13px; line-height: 1.3; white-space: nowrap; cursor: pointer; transition: background-color 150ms ease-out, border-color 150ms ease-out; }
.now-chip input { position: absolute; inset: 0; margin: 0; opacity: 0; cursor: pointer; }
.now-chip:has(input:checked) { border-color: var(--foreground); background: var(--muted); font-weight: 600; }
.now-chip:has(input:focus-visible) { outline: 2px solid var(--ring); outline-offset: 2px; }
.now-rec { inline-size: 14px; block-size: 14px; color: var(--sd-warn); fill: currentColor; }
.now-send { display: inline-flex; align-items: center; gap: 8px; flex-shrink: 0; min-block-size: 40px; padding: 0 12px; border-radius: 6px; background: var(--primary); color: var(--primary-foreground); font-weight: 600; transition: opacity 150ms ease-out; }
.now-send:hover { opacity: .88; }
.now-ib svg, .now-send svg { inline-size: 16px; block-size: 16px; }
/* 站別點 */
.now-route { display: inline-flex; align-items: center; gap: 8px; flex-shrink: 0; }
.now-dots { display: inline-flex; align-items: center; gap: 4px; }
.now-dot { inline-size: 8px; block-size: 8px; box-sizing: border-box; border: 1px solid var(--muted-foreground); border-radius: 50%; }
.now-dot[data-at="done"] { background: var(--muted-foreground); }
.now-dot[data-at="now"] { border-color: var(--foreground); background: var(--foreground); box-shadow: 0 0 0 2px var(--background), 0 0 0 3px var(--foreground); }
.now-stage { min-inline-size: 48px; color: var(--sd-muted-ink); font-size: 12px; }
/* 撞檔、停了沒收 */
.now-also { display: flex; flex-direction: column; border-block-start: 1px solid var(--border); }
.now-also-l { margin: 0; padding: 0; list-style: none; }
.now-also-r { display: grid; grid-template-columns: 20px minmax(0, 1fr) auto; align-items: center; gap: 16px; min-block-size: 48px; padding: 4px 12px; border-block-end: 1px solid var(--border); }
.now-warn { inline-size: 18px; block-size: 18px; color: var(--sd-warn); }
.now-also-m { display: flex; flex-direction: column; min-inline-size: 0; line-height: 1.4; }
.now-also-p { font-family: var(--font-mono); font-size: 13px; overflow-wrap: anywhere; }
.now-also-s { display: flex; align-items: center; gap: 4px; min-inline-size: 0; color: var(--sd-muted-ink); font-size: 12px; }
.now-also-s svg { inline-size: 12px; block-size: 12px; flex-shrink: 0; }
.now-also-st { min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.now-also-b { display: inline-flex; align-items: center; gap: 4px; flex-shrink: 0; min-block-size: 32px; padding: 0 12px; border: 1px solid color-mix(in oklch, var(--foreground) 35%, var(--background)); border-radius: 6px; font-size: 13px; white-space: nowrap; transition: background-color 150ms ease-out; }
.now-also-b:disabled { opacity: .6; cursor: progress; }
/* 在跑＋今日花費占比條 */
.now-runs-h { display: flex; align-items: center; gap: 16px; }
.now-share { display: flex; align-items: center; gap: 12px; flex: 1; min-inline-size: 0; }
.now-share-bar { display: flex; gap: 2px; flex: 1; block-size: 12px; min-inline-size: 0; border-radius: 6px; overflow: hidden; }
.now-seg { flex-basis: 0; min-inline-size: 4px; block-size: 12px; border-radius: 2px; transition: opacity 150ms ease-out; }
.now-seg[data-tone="0"] { background: color-mix(in oklch, var(--foreground) 88%, var(--background)); }
.now-seg[data-tone="1"] { background: color-mix(in oklch, var(--foreground) 66%, var(--background)); }
.now-seg[data-tone="2"] { background: color-mix(in oklch, var(--foreground) 50%, var(--background)); }
.now-seg[data-tone="3"] { background: color-mix(in oklch, var(--foreground) 38%, var(--background)); }
.now-share-bar:has([data-hot]) .now-seg:not([data-hot]) { opacity: .35; }
.now-share-t { flex-shrink: 0; font-size: 14px; font-weight: 600; font-variant-numeric: tabular-nums; }
.now-rows { margin: 0; padding: 0; list-style: none; }
.now-row { display: grid; grid-template-columns: 20px minmax(0, 1fr) 140px 64px 80px 16px; align-items: center; gap: 16px; min-block-size: 48px; padding: 0 12px; border-block-end: 1px solid var(--border); transition: background-color 150ms ease-out; }
.now-row:hover, .now-row[data-hot] { background: color-mix(in oklch, var(--muted) 70%, transparent); }
.now-row-t { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 14px; line-height: 1.4; }
.now-st { inline-size: 18px; block-size: 18px; }
.now-st-run { color: var(--sd-ok); animation: now-spin 1.6s linear infinite; }
.now-st-gate, .now-st-quiet { color: var(--sd-warn); }
@keyframes now-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .now-st-run { animation: none; } }
.now-files { display: inline-flex; align-items: center; gap: 6px; justify-self: start; padding: 2px 6px; color: var(--sd-muted-ink); font-size: 13px; white-space: nowrap; }
.now-also-b svg, .now-files svg { inline-size: 14px; block-size: 14px; }
.now-cost { justify-self: end; padding: 2px 6px; font-size: 14px; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
.now-go { inline-size: 16px; block-size: 16px; color: var(--sd-muted-ink); }
/* 額度環、花費、今日落地 */
.now-side { display: flex; flex-direction: column; gap: 16px; align-self: start; padding: 16px; border: 1px solid var(--border); border-radius: 10px; }
.now-acct { display: flex; flex-direction: column; gap: 8px; }
.now-acct + .now-acct { padding-block-start: 16px; border-block-start: 1px solid var(--border); }
.now-acct-n { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; font-weight: 600; }
.now-rings { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.now-ring { position: relative; display: grid; justify-items: center; gap: 2px; padding: 8px 4px; border-radius: 10px; transition: background-color 150ms ease-out; }
.now-ring:hover, .now-ring[aria-expanded="true"] { background: var(--muted); }
.now-ring-svg { inline-size: 72px; block-size: 72px; }
.now-ring-bg { fill: none; stroke: var(--muted); stroke-width: 7; }
.now-ring-fg { fill: none; stroke: var(--muted-foreground); stroke-width: 7; stroke-linecap: round; }
.now-ring[data-warn] .now-ring-fg { stroke: var(--sd-warn); }
.now-ring-n { position: absolute; inset-block-start: 8px; display: flex; align-items: center; justify-content: center; inline-size: 72px; block-size: 72px; font-size: 16px; font-weight: 600; font-variant-numeric: tabular-nums; }
.now-ring-n small { color: var(--sd-muted-ink); font-size: 12px; font-weight: 500; }
.now-ring-w { color: var(--sd-muted-ink); font-size: 12px; font-weight: 600; }
.now-ring-r { display: inline-flex; align-items: center; gap: 4px; color: var(--sd-muted-ink); font-size: 12px; white-space: nowrap; }
.now-ring-r svg { inline-size: 12px; block-size: 12px; }
.now-ring[data-warn] .now-ring-r { color: var(--sd-warn); font-weight: 600; }
.now-qd { display: flex; flex-direction: column; gap: 4px; padding: 8px; border-radius: 6px; background: color-mix(in oklch, var(--muted) 50%, transparent); }
.now-plot { display: flex; flex-direction: column; gap: 4px; margin: 0; }
.now-plot-svg { inline-size: 100%; block-size: 96px; color: var(--foreground); }
.now-plot-svg [data-proj] { color: var(--sd-muted-ink); }
.now-plot-c { display: flex; justify-content: space-between; color: var(--sd-muted-ink); font-size: 12px; }
.now-qd-t { margin: 0; font-size: 12px; }
.now-spend { display: flex; align-items: center; gap: 16px; padding-block-start: 16px; border-block-start: 1px solid var(--border); }
.now-spend-i { display: flex; flex-direction: column; padding: 4px 8px; border-radius: 6px; }
.now-chip:hover, .now-also-b:hover, .now-spend-i:hover, .now-landed:hover { background: var(--muted); }
.now-spend-l { color: var(--sd-muted-ink); font-size: 12px; }
.now-big { font-size: 24px; font-weight: 600; line-height: 1.2; font-variant-numeric: tabular-nums; }
.now-landed { display: grid; grid-template-columns: 16px auto 1fr auto 16px; align-items: center; column-gap: 8px; padding: 12px 8px 4px; border-block-start: 1px solid var(--border); }
.now-landed > svg:first-child { inline-size: 16px; block-size: 16px; color: var(--sd-muted-ink); }
.now-landed-v { display: inline-flex; align-items: baseline; gap: 4px; justify-self: end; }
.now-landed-u, .now-landed-p { color: var(--sd-muted-ink); font-size: 13px; white-space: nowrap; }
/* 窄寬：收成一欄，gate 卡一欄，在跑列收掉站別與檔數 */
@media (max-width: 1100px) {
  .now { grid-template-columns: minmax(0, 1fr); }
  .now-gates { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 640px) {
  .now { padding: 16px; gap: 24px; }
  .now-row { grid-template-columns: 20px minmax(0, 1fr) 80px 16px; }
  .now-row .now-route, .now-row .now-files { display: none; }
  .now-gate-f { flex-wrap: wrap; }
}
```

5. Run it and watch it pass.

```sh
cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/Now.test.tsx && npx tsc --noEmit && node ../scripts/css-dead.js src
```

Expected: 23 passed; tsc clean; css-dead lists nothing under `Now.css`.

6. Commit.

```sh
git add station-ui/src/components/Now.tsx station-ui/src/components/Now.css station-ui/src/components/Now.test.tsx
git commit -m "feat(station-ui): redesigned 現在 page — gate cards, clash, stopped, running share, quota rings, landed"
```

## Coverage

| promise | task |
|---|---|
| 由上到下：gate 卡（選項直接送、展開進工作 › Gate）、撞檔、停了沒收（清掉可復原）、在跑的 session 一行一個（附今日花費占比條）、各帳號 5h／7d 額度環（重置前會用完才上色）、今日落地（件數、每件 $）。 | Task 1（`gatesOf`、`clashesOf`、`staleOf`、`runsOf`、`shareOf`、`ringsOf`、`tallyOf`）、Task 2（畫面順序、直接送與復原、清掉可復原、環上色與預估線） |
| 每個數字都是連結，點進對應的詳細層。 | Task 2（gate／在跑數 → 工作、session 列 → 工作、檔數 → 工作 › diff、花費與占比 → 回顧 › 花費、落地 → 回顧、環 → 頁內額度詳細） |
