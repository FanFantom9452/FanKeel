---
status: design-intent
last_verified: 2026-11-18
---

# 手機 /m 的「現在」首屏與分頁（T mobile）Implementation Plan

**Goal:** 手機打開 /m，第一屏就是 mockup.html 的 `screen-phone`：四塊 KPI 磚、最逾時的一個任務（含 ⚠），下面用「卡你｜額度｜進度」分頁一次看一張卡，不再把等你、總覽、輸入框、清單疊成一長條；開著的 session 可以從手機停掉。
**Architecture:** 全在 `station-ui/src/components/Mobile.tsx` 一檔。Task 1 加讀 station-data 的純函式（各帳號剩多少、各站中位、進度列、KPI、撞檔）與 `POST /station/stop` 的停止區塊；Task 2 把 /m 的「首頁」改成「現在」：`now-kpi` 用 K 組的 `KpiTile`，`now-tabs` 是 `role="tablist"`，分頁記在 hash（`#/`、`#/quota`、`#/progress`），原本的總覽、輸入框、開著的 session 清單收進「進度」分頁。底部四格（現在・等你・遠端・完成）與 sheet 回答流程不動。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2（`target` ES2022）、lucide-react 1.72.0（`TriangleAlert`、`CircleStop` 已確認匯出）、vitest 5.1.0 + @testing-library/react 16.3.3 + jsdom 31.0.0（`station-ui/package.json`）。
**Spec:** [../../../.fankeel/build/task-20261118T051205/design.md](../../../.fankeel/build/task-20261118T051205/design.md)
**Planned at:** d33c7abd4

索引：[2026-11-18-station-rework-index.md](2026-11-18-station-rework-index.md)，本組是 `T mobile`，等 K（`Dash.tsx` 的 `KpiTile`）、H2（`series`、`quota.accounts[].out5`、`sessions[].account`）與 N（`POST /station/stop`）落地再動（build order）。

## Global Constraints

- 本 repo 沒有 `CLAUDE.md`；`CONTRIBUTING.md` 代替它（map.md:89），規則另取自 `.fankeel/map.md`（HEAD d33c7abd4 生成）與 `station-ui/` 本身。
- `station-ui/` 是 station v2 的 React + Vite 原始碼，建置產物 commit 在 `assets/station-v2/`，release clone 不帶這個目錄（map.md:88）；本組不跑 `npm run build`，產物是 V 組的事。
- 不加依賴：`station-ui/package.json` 的 dependencies 是全部；icon 只用 lucide-react 已有的。
- 測試：`cd station-ui && npx vitest run src/components/Mobile.test.tsx`，只跑自己的測試檔；型別 `cd station-ui && npm run check`（`tsc --noEmit`，`checkJs: false`，`lib/model.js` 的 JSDoc 不被檢查）。
- `/m` 的版面規則由 `Mobile.test.tsx` 的 `Mobile — 412px frame, 44px targets, focus rings` 釘住，必須維持綠：`.m-phone`、`.m-sheet` 最寬 412px；底部分頁 `.m-tabs` 是 `repeat(4,`；每個可點的東西帶 `m-btn`、`m-icon-btn`、`m-send`、`m-row`、`m-tab`、`sd-link`、`sd-opt`、`m-own`、`m-fold-h` 之一（本組加 `m-seg-tab`）且至少 44px（`.m-tab`、`.m-row` 56px）；`.m-row` 本身不帶 `cursor`、沒有 `.m-row:hover`／`.m-row:active`；`Mobile.css` 沒有任何以 `.sd-` 開頭的選擇器（`Mobile.test.tsx:588-592`）。
- 只用邏輯屬性（`inline-size`、`margin-inline-start`、`inset-block-start`）；使用者文字 `dir="auto"`；被截斷的名字帶 `title`。
- 檔頭註解照既有風格寫繁體中文一到三行；commit 訊息英文、`feat:`／`fix:` 前綴，結尾 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`（git log）。
- 介面名照索引 `## 共用介面` 一字不改：`KpiTile(p: { label: string; value: string; sub?: string; tone?: 'ok' | 'warn' | 'bad'; emphasis?: boolean; spark?: number[] })`；`series: { days, landed, usd, sessions }`；`out5: number | null` 落在 `STATION.quota.accounts[].out5`（H2 notes）；`sessions[].account`；`POST /station/stop` body `{ session, nonce }` → `200 { ok: true }`／`409 { ok: false, reason }`／`403`。
- 每個匯出名都要有 importer（`CONTRIBUTING.md:24`）：本組新匯出的名字都由 `Mobile.test.tsx` import。

## Risks

- `POST /station/stop` 的 body 編碼索引沒寫（form 還是 JSON）— Task 1 — 開工先讀 `scripts/station.js` 裡 N 加的 `/station/stop` 處理：它用 `formOf()`（與其他 station POST 同法）就照本計畫用 `postForm`；它讀 JSON 就把 `stopSession` 的 `postForm(...)` 換成 `fetch('/station/stop', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ session: id, nonce: nonce ?? '' }) })` 並照樣分 200／403／409（見 notes）。
- `Mobile.tsx:3` 的檔頭說「手機上不讀 station-data.js」，但 `App.tsx:53-60` 在 /m 也每 3 秒讀它，而 `lib/remote.js:58-62` 對配對過的手機回 `device`（不在 `LOCAL`）— Task 2 — 本計畫照「配對過的手機有 `data`、沒配對時 `data` 是 null」寫，KPI 在 null 時畫「—」與「電腦連上後才有」；Task 2 順手改正檔頭那句。
- `KpiTile` 的根元素與 class 由 K 決定，本組看不到 — Task 2 — 開工先讀 `station-ui/src/components/Dash.tsx` 的 `KpiTile`：若它的根是 `<li>`，把 `NowHead` 的外框 `<div className="m-kpis">` 改成 `<ul className="m-kpis">`；KpiTile 若畫出 `<a>` 或 `<button>`，把那個 class 加進 `every control drawn` 測試的 `tap` 清單。
- 現有 `Mobile.test.tsx` 有約 20 條測試在預設 hash 下找總覽、輸入框或開著的 session 清單，它們在 Task 2 後搬到 `#/progress` — Task 2 — 第 1 步逐條照本計畫改（兩個 describe 加 `beforeEach` 設 `#/progress`、七條測試改寫），改完全檔先跑一次再寫新測試。
- H2 的 `series` 或 `out5` 還沒在 `station-data.js` 裡 — Task 1 — 測試用自己的 `STN` 夾具，不依賴真資料；畫面在欄位缺時畫「—」，不丟例外。

## Task 1: 讀 station-data 的現在頁資料與停止這個 session

**Files:**
- Modify: `station-ui/src/components/Mobile.tsx` — 新增 `stageMedians`、`progressOf`、`quotaLeft`、`kpisOf`、`clashesOf`、`outWords`、`stopSession` 與 `Stop` 區塊；首頁在輸入框下方放 `Stop`
- Test: `station-ui/src/components/Mobile.test.tsx`
- Read: `station-ui/src/lib/model.js` — `isWaiting`（:52）、`stoppedOf`（:154-158）、`usd`（:203）
- Read: `station-ui/src/lib/fetch.ts` — `postForm`（:54-65），非 2xx 的 `why` 是回應第一行
- Read: `station-ui/src/lib/live.ts` — `clock`（:39）
- Read: `station-ui/src/lib/route.ts` — `StationData`（:8）
- Read: `lib/station.js` — `serialize()` 的 `quota: { accounts }`（:1188）與每個 session 的 `stages[{ stage, from, to }]`、`claims`、`usd`、`agentUsd`（:1190-1220）
- Read: `lib/quota.js` — `quotaOf` 每個帳號 `{ key, windows[{ end, steps[{ v }] }], forecast{ at, pct, out } }`（:248-276）
- Read: `scripts/station.js` — N 加的 `/station/stop` 處理怎麼讀 body（見 Risks）

**Interfaces:**
- Consumes: `series: { days: string[], landed: number[], usd: number[], sessions: number[] }`（H2）；`STATION.quota.accounts[].out5: number | null`（H2）；`sessions[].account`（H2）；`POST /station/stop` body `{ session: string, nonce: string }` → `200 { ok: true }`，`409 { ok: false, reason: string }`，`403`（N）
- Produces: `stageMedians(lives: Live[]): Record<string, number>`；`progressOf(data: StationData | null, now: number): Progress[]`（`Progress = { id, task, project, stage, route: string[], spent: number | null, median: number | null, over: boolean, usd: number, wait: boolean }`，逾時的在前）；`quotaLeft(data: StationData | null, now: number): Left[]`（`Left = { key, name, inUse, left5, left7, out5, out7 }`，使用中的在前）；`kpisOf(data: StationData | null, gates: MGate[], now: number): Kpis`（`Kpis = { gates, oldest, stopped, quota: Left | null, landed, each, spark }`）；`clashesOf(data: StationData | null): { file: string; tasks: string[] }[]`；`outWords(at: number | null, now: number): string`；`stopSession(id: string, nonce: string | undefined): Promise<{ ok: true } | { ok: false; why: string }>`；首頁 `data-block="m-stop"`（`data-action="stop-ask"`、`"stop"`、`"stop-cancel"`）

**Flows:** F2

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. Write the failing test. 在 `station-ui/src/components/Mobile.test.tsx` 第 9 行的 import 換成：

```tsx
import { FIELDS, Mobile, answersOf, clashOf, clashesOf, codeIn, deviceName, durOf, kilo, kpisOf, leftOf, leftWords, outWords, paceOf, progressOf, quotaLeft, sayRefusal, stageMedians, stopSession, tabOf } from './Mobile';
```

   再把這段接在 `station-ui/src/components/Mobile.test.tsx` 檔尾：

```tsx
// 現在頁（mockup.html screen-phone）讀的 station-data：兩個在跑的任務都在 design，舊的那個走完 design 用了 8 分，
// 所以 design 的中位是 8 分；發版在本站 14 分（逾時），設計 3 分。帳號 1 是使用中的，帳號 2 的 5h 窗已重設。
const H = 3600e3;
const M = 60e3;
const STN = {
  nonce: 'n0',
  series: { days: ['2026-11-17', '2026-11-18'], landed: [5, 3], usd: [40, 28.2], sessions: [9, 7] },
  quota: { accounts: [
    { key: '4 12:00', windows: [{ end: T0 + 2 * H, steps: [{ v: 20 }, { v: 38 }] }], forecast: { at: T0, pct: 65, out: T0 + 30 * H }, out5: T0 + 3 * H },
    { key: '5 03:00', windows: [{ end: T0 - H, steps: [{ v: 90 }] }], forecast: { at: T0 - H, pct: 29, out: null }, out5: null },
  ] },
  sessions: [
    { id: GATE.id, state: 'live', task: '設計', project: 'fankeel', stage: 'design', route: ['survey', 'design', 'plan'], usd: 3, agentUsd: 0.42, account: '4 12:00', updated: T0, claims: ['lib/station.js'],
      stages: [{ stage: 'survey', from: T0 - 50 * M, to: T0 - 40 * M }, { stage: 'design', from: T0 - 3 * M, to: T0 }] },
    { id: '529b3329', state: 'live', task: '發版', project: 'fankeel-dist', stage: 'design', route: ['design', 'build'], usd: 1, agentUsd: 0, account: '5 03:00', updated: T0 - H, claims: ['lib/station.js'],
      stages: [{ stage: 'design', from: T0 - 14 * M, to: T0 }] },
    { id: 'c0', state: 'ended', task: '舊的', stage: 'land', route: ['design', 'land'], stages: [{ stage: 'design', from: T0 - 10 * H, to: T0 - 10 * H + 8 * M }] },
    { id: 'd0', state: 'stale', task: '停了', stage: 'build', route: ['build'], updated: T0 - 3 * H, stages: [] },
  ],
} as unknown as StationData;

describe('Mobile 現在 — data from station-data', () => {
  it('stage medians count finished stages only; progress puts the overdue task first', () => {
    expect(stageMedians(STN.sessions as never)).toEqual({ survey: 10 * M, design: 8 * M });
    const rows = progressOf(STN, T0);
    expect(rows.map((r) => [r.task, r.stage, r.spent, r.median, r.over])).toEqual([['發版', 'design', 14 * M, 8 * M, true], ['設計', 'design', 3 * M, 8 * M, false]]);
    expect(rows[1].usd).toBeCloseTo(3.42);
    expect(progressOf(null, T0)).toEqual([]);
  });
  it('quota left: the account in use first, a 5h window past its end reads full, 7d from the forecast', () => {
    expect(quotaLeft(STN, T0).map((a) => [a.name, a.inUse, a.left5, a.left7, a.out5, a.out7])).toEqual([
      ['帳號 1', true, 62, 35, T0 + 3 * H, T0 + 30 * H],
      ['帳號 2', false, 100, 71, null, null],
    ]);
    expect(quotaLeft(null, T0)).toEqual([]);
  });
  it('kpis: gates and the oldest wait, stopped sessions, the account in use, today landed and per landing', () => {
    const k = kpisOf(STN, [GATE], T0);
    expect([k.gates, k.oldest, k.stopped, k.quota?.left5, k.landed, k.spark]).toEqual([1, 4 * M, 1, 62, 3, [5, 3]]);
    expect(k.each).toBeCloseTo(9.4);
    expect(kpisOf(null, [], T0)).toEqual({ gates: 0, oldest: null, stopped: 0, quota: null, landed: null, each: null, spark: [] });
  });
  it('clashes are files two live sessions claim; out words say the time, the weekday when not today, or that it lasts', () => {
    expect(clashesOf(STN)).toEqual([{ file: 'lib/station.js', tasks: ['設計', '發版'] }]);
    const noon = new Date(2026, 10, 18, 12, 0).getTime();
    expect([outWords(noon + 3 * H, noon), outWords(new Date(2026, 10, 19, 22, 0).getTime(), noon), outWords(null, noon)]).toEqual(['約 15:00 用完', '約 週四 22:00 用完', '重設前用不完']);
  });
  it('stopSession posts session and nonce; a 409 says why, a 403 says to reload', async () => {
    const hits = stub({ '/station/stop': text(JSON.stringify({ ok: false, reason: 'session already stopped' }), 409) });
    expect(await stopSession('s1', 'n0')).toEqual({ ok: false, why: '停不了：session already stopped' });
    const body = new URLSearchParams(hits[0].init!.body as string);
    expect([body.get('session'), body.get('nonce')]).toEqual(['s1', 'n0']);
    stub({ '/station/stop': text('bad nonce', 403) });
    expect(await stopSession('s1', undefined)).toEqual({ ok: false, why: '測站不收這一頁的要求（403）：重新整理再按一次。' });
    stub({ '/station/stop': json({ ok: true }) });
    expect(await stopSession('s1', 'n0')).toEqual({ ok: true });
  });
  it('停止 asks once more, posts /station/stop for the picked session with the page nonce, and tells a refusal', async () => {
    let code = 409;
    const hits = stub({
      '/station/mobile.json': json(model()), '/station/phone.json': json(PHONE),
      '/station/stop': () => (code === 200 ? json({ ok: true })() : text(JSON.stringify({ ok: false, reason: 'session already stopped' }), code)()),
    });
    window.location.hash = '#/progress';
    mount(() => {}, { sessions: [], nonce: 'n0nce' });
    const stop = () => document.querySelector('[data-block="m-stop"]') as HTMLElement;
    fireEvent.click(await screen.findByRole('button', { name: '停止這個 session' }));
    expect(hits.some((h) => h.url === '/station/stop')).toBe(false);
    fireEvent.click(within(stop()).getByRole('button', { name: '確定停止' }));
    expect((await within(stop()).findByRole('alert')).textContent).toBe('停不了：session already stopped');
    const body = new URLSearchParams(hits.find((h) => h.url === '/station/stop')!.init!.body as string);
    expect([body.get('session'), body.get('nonce')]).toEqual([GATE.id, 'n0nce']);
    code = 200;
    fireEvent.click(within(stop()).getByRole('button', { name: '停止這個 session' }));
    fireEvent.click(within(stop()).getByRole('button', { name: '確定停止' }));
    await act(async () => {});
    expect(within(stop()).queryByRole('alert')).toBeNull();
    expect(within(stop()).getByRole('button', { name: '停止這個 session' })).toBeTruthy();
  });
});
```

2. Run it and watch it fail:

```
cd station-ui && npx vitest run src/components/Mobile.test.tsx
```

   預期：import 的 `clashesOf`、`kpisOf`、`outWords`、`progressOf`、`quotaLeft`、`stageMedians`、`stopSession` 不存在，新 describe 全紅；舊測試照舊綠。

3. Write the minimal implementation. `station-ui/src/components/Mobile.tsx`：

   (a) 第 7 行 lucide import 的 `CircleCheck, ` 後加 `CircleStop, `；第 16 行 `import { usd } from '@/lib/model.js';` 換成：

   File: `station-ui/src/components/Mobile.tsx`

```tsx
import { isWaiting, stoppedOf, usd } from '@/lib/model.js';
```

   (b) 在 `sayRefusal`（第 306-310 行）之後、`function Meter` 之前加：

   File: `station-ui/src/components/Mobile.tsx`

```tsx
/** 現在頁（mockup.html screen-phone）讀 station-data 的部分：各站中位、進度列、各帳號剩多少、KPI 磚、撞檔。手機沒配對時 data 是 null。 */
type Stage = { stage: string; from: number; to: number };
type Live = {
  id: string; task?: string | null; project?: string | null; stage?: string | null; route?: string[] | null; state?: string; updated?: string | number | null;
  usd?: number; agentUsd?: number; account?: string | null; claims?: string[]; stages?: Stage[] | null; gateAt?: number | null;
};
type QAcc = { key: string; windows?: { end: number; steps?: { v: number }[] }[]; forecast?: { at?: number; pct: number | null; out: number | null } | null; out5?: number | null };
type Series = { days: string[]; landed: number[]; usd: number[]; sessions: number[] };
export type Progress = { id: string; task: string; project: string; stage: string; route: string[]; spent: number | null; median: number | null; over: boolean; usd: number; wait: boolean };
export type Left = { key: string; name: string; inUse: boolean; left5: number | null; left7: number | null; out5: number | null; out7: number | null };
export type Kpis = { gates: number; oldest: number | null; stopped: number; quota: Left | null; landed: number | null; each: number | null; spark: number[] };
const livesOf = (data: StationData | null) => (data?.sessions ?? []) as unknown as Live[];
const msAt = (t: unknown) => (typeof t === 'number' ? t : typeof t === 'string' ? Date.parse(t) : NaN);
const mid = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
const remain = (used: number | null | undefined) => (typeof used === 'number' ? Math.max(0, Math.round(100 - used)) : null);
/** 各站中位（ms）：每個 session 走完的站；在跑的 session 最後一筆、正是它目前那一站的不算。 */
export function stageMedians(lives: Live[]): Record<string, number> {
  const by: Record<string, number[]> = {};
  for (const s of lives) {
    const list = Array.isArray(s.stages) ? s.stages : [];
    list.forEach((w, i) => {
      const open = s.state === 'live' && i === list.length - 1 && w.stage === s.stage;
      if (open || !Number.isFinite(w.from) || !Number.isFinite(w.to) || w.to < w.from) return;
      (by[w.stage] ??= []).push(w.to - w.from);
    });
  }
  return Object.fromEntries(Object.entries(by).map(([k, xs]) => [k, mid(xs)]));
}
/** 進度卡：在跑或等你的任務一列；本站耗時超過該站中位的是 over，排最上面（超出越多越上面），其餘照本站耗時長到短。 */
export function progressOf(data: StationData | null, now: number): Progress[] {
  const lives = livesOf(data);
  const med = stageMedians(lives);
  const rows = lives.filter((s) => (s.state === 'live' || isWaiting(s)) && Array.isArray(s.route) && s.route.length > 0).map((s): Progress => {
    const stage = s.stage || '';
    const cur = [...(s.stages ?? [])].reverse().find((w) => w.stage === stage);
    const spent = cur && Number.isFinite(cur.from) ? Math.max(0, now - cur.from) : null;
    const median = med[stage] ?? null;
    return { id: s.id, task: s.task || '', project: s.project || '', stage, route: s.route as string[], spent, median,
      over: spent !== null && median !== null && spent > median, usd: (s.usd ?? 0) + (s.agentUsd ?? 0), wait: isWaiting(s) };
  });
  const ratio = (r: Progress) => (r.over ? r.spent! / r.median! : 0);
  return rows.sort((a, b) => Number(b.over) - Number(a.over) || ratio(b) - ratio(a) || (b.spent ?? -1) - (a.spent ?? -1));
}
/** 各帳號 5h／7d 剩多少與照現在速度的用完時刻；使用中的是最近有動靜、在跑的 session 用的那個（sessions[].account），排第一。 */
export function quotaLeft(data: StationData | null, now: number): Left[] {
  const accs = (data?.quota as { accounts?: QAcc[] } | undefined)?.accounts ?? [];
  const live = livesOf(data).filter((s) => s.state === 'live' && s.account).sort((a, b) => (msAt(b.updated) || 0) - (msAt(a.updated) || 0))[0];
  return accs.map((a, i): Left => {
    const w = (a.windows ?? []).at(-1);
    const used5 = !w ? null : w.end <= now ? 0 : ((w.steps ?? []).at(-1)?.v ?? null);
    return { key: a.key, name: '帳號 ' + (i + 1), inUse: a.key === live?.account, left5: remain(used5), left7: remain(a.forecast?.pct), out5: a.out5 ?? null, out7: a.forecast?.out ?? null };
  }).sort((x, y) => Number(y.inUse) - Number(x.inUse));
}
/** 首屏四塊磚：等你（最久等多久、另有幾個停了）、使用中帳號的 5h／7d、今日落地與每件花費（series 的最後一天）。 */
export function kpisOf(data: StationData | null, gates: MGate[], now: number): Kpis {
  const series = data?.series as Series | undefined;
  const n = series && series.days.length ? series.days.length - 1 : -1;
  const landed = n >= 0 ? series!.landed[n] : null;
  const spent = n >= 0 ? series!.usd[n] : null;
  return {
    gates: gates.length,
    oldest: gates.length ? now - Math.min(...gates.map((g) => g.since)) : null,
    stopped: data ? stoppedOf(data.sessions, now).count : 0,
    quota: quotaLeft(data, now)[0] ?? null,
    landed, each: landed && spent !== null ? spent / landed : null,
    spark: series ? series.landed : [],
  };
}
/** 撞檔：兩個以上在跑的 session 認領的檔，跟著是誰在改。 */
export function clashesOf(data: StationData | null): { file: string; tasks: string[] }[] {
  const by = new Map<string, string[]>();
  for (const s of livesOf(data)) if (s.state === 'live') for (const f of s.claims ?? []) by.set(f, [...(by.get(f) ?? []), s.task || s.id.slice(0, 8)]);
  return [...by].filter(([, t]) => t.length > 1).map(([file, tasks]) => ({ file, tasks }));
}
const WEEK = '日一二三四五六';
/** 用完時刻：今天寫 HH:MM，不是今天加週幾；null 是照現在速度重設前用不完。 */
export const outWords = (at: number | null, now: number) =>
  at === null ? '重設前用不完' : '約 ' + (new Date(at).toDateString() === new Date(now).toDateString() ? '' : '週' + WEEK[new Date(at).getDay()] + ' ') + clock(at) + ' 用完';
/** POST /station/stop（N 組）：200 是停了；409 帶 reason 說為什麼停不了；403 是這一頁的 nonce 不對。 */
export async function stopSession(id: string, nonce: string | undefined): Promise<{ ok: true } | { ok: false; why: string }> {
  const r = await postForm('/station/stop', { session: id, nonce: nonce ?? '' });
  if (r.ok) return { ok: true };
  if (r.status === 403) return { ok: false, why: '測站不收這一頁的要求（403）：重新整理再按一次。' };
  let reason = r.why;
  try { reason = (JSON.parse(r.why) as { reason?: string }).reason ?? r.why; } catch { /* 純文字的回應照原樣 */ }
  return { ok: false, why: r.status === 409 ? '停不了：' + reason : sayRefusal(r.status, r.why) };
}

/** 停止這個 session：按一次問「確定停止」，第二次才送；停不了的原因寫在下面。 */
function Stop({ row, nonce, onStopped }: { row: MRow; nonce?: string; onStopped(): void }) {
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [why, setWhy] = useState<string | null>(null);
  useEffect(() => { setAsk(false); setWhy(null); }, [row.id]);
  const go = async () => {
    setBusy(true);
    const r = await stopSession(row.id, nonce);
    setBusy(false);
    setAsk(false);
    if (r.ok) { setWhy(null); onStopped(); } else setWhy(r.why);
  };
  return (
    <section data-block="m-stop" className="m-sec" aria-label="停止 session">
      {ask
        ? <div className="m-sheet-acts"><span className="m-hold" dir="auto">停掉「{row.task || row.id.slice(0, 8)}」？</span>
            <Button variant="outline" className="m-btn" data-action="stop-cancel" onClick={() => setAsk(false)}>取消</Button>
            <Button variant="destructive" className="m-btn" data-action="stop" disabled={busy} onClick={() => void go()}>確定停止</Button></div>
        : <Button variant="outline" className="m-btn" data-action="stop-ask" onClick={() => setAsk(true)}><CircleStop aria-hidden="true" />停止這個 session</Button>}
      {why && <p className="m-field-err" role="alert">{why}</p>}
    </section>
  );
}
```

   (c) 在 `Mobile` 的回傳裡，`{tab === 'home' && <Sessions poll={list} …` 那行（第 563 行）前加一行：

   File: `station-ui/src/components/Mobile.tsx`

```tsx
          {tab === 'home' && sel && <Stop row={sel} nonce={data?.nonce} onStopped={() => { list.retry(); reload(); }} />}
```

4. Run it and watch it pass, then the types:

```
cd station-ui && npx vitest run src/components/Mobile.test.tsx
cd station-ui && npm run check
```

   `npm run check` 只容許其他組檔案裡的錯；`Mobile.tsx` 自己零錯。

5. Commit: `git add station-ui/src/components/Mobile.tsx station-ui/src/components/Mobile.test.tsx && git commit -m "feat: /m reads quota, stage medians and progress from station-data, and can stop a session"`（結尾加 Co-Authored-By 一行）。

## Task 2: /m 的「現在」首屏：KPI 磚、最逾時一列、卡你｜額度｜進度分頁

**Files:**
- Modify: `station-ui/src/components/Mobile.tsx` — 首頁改名「現在」；`NowHead`（`now-kpi`、`now-overdue`）、`NowTabs`（`now-tabs`）、`Blocked`（`now-card-blocked`）、`QuotaCard`（`now-card-quota`）、`ProgressCard`（`now-card-progress`）；`panelOf`；總覽、輸入框、停止與開著的 session 收進「進度」分頁；檔頭改正 station-data 那句
- Modify: `station-ui/src/components/Mobile.css` — `.m-kpis` 兩欄、`.m-over`、`.m-seg`／`.m-seg-tab` 分頁列、`.m-panel`
- Test: `station-ui/src/components/Mobile.test.tsx`
- Read: `station-ui/src/components/Dash.tsx` — K 組的 `KpiTile`（根元素、會不會畫可點的東西，見 Risks）
- Read: `.fankeel/build/2026-11-18-station-rework/mockup.html` — `screen-phone`（:788-958）：`now-kpi` 兩欄兩列、`now-overdue`、`now-tabs`（卡你 N｜額度｜進度 N）、三張卡

**Interfaces:**
- Consumes: Task 1 的 `progressOf`、`quotaLeft`、`kpisOf`、`clashesOf`、`outWords`、`Stop`、`Progress`、`Left`、`Kpis`；K 的 `KpiTile(p: { label: string; value: string; sub?: string; tone?: 'ok' | 'warn' | 'bad'; emphasis?: boolean; spark?: number[] }): JSX.Element`；`stoppedOf`（`@/lib/model.js`）
- Produces: `export type Panel = 'blocked' | 'quota' | 'progress'`；`panelOf(hash: string): Panel`（`#/quota` → `quota`、`#/progress` → `progress`、其他 → `blocked`）；/m 首頁的 `data-block`：`now-kpi`、`now-overdue`、`now-tabs`、`now-card-blocked`、`now-card-quota`、`now-card-progress`；分頁鈕 `role="tab"` `id="m-tab-<panel>"`，分頁 `role="tabpanel"` `id="m-panel-<panel>"`

**Flows:** F1, F2

**Dispatch:** implementer, opus, high — class architectural floor; 現有約 20 條 /m 測試的掛載假設跟著首頁分頁搬家，每條要判斷它該在哪個分頁跑，不是照抄。

1. 先改現有測試，讓它們在新的分頁下找得到東西。`station-ui/src/components/Mobile.test.tsx`：

   (a) `describe('Mobile 總覽 — lib/overview-fields.json', () => {` 與 `describe('Mobile — Composer and pairing', () => {` 兩行下面各加一行 `beforeEach(() => { window.location.hash = '#/progress'; });`。

   (b) `it('lists open sessions, picks one for the overview, and folds past eight', …)`（第 396-410 行）整條換成：

   File: `station-ui/src/components/Mobile.test.tsx`

```tsx
  it('lists open sessions under 進度, picks one for the overview, and folds past eight', async () => {
    const many = Array.from({ length: 9 }, (_, i) => row('s' + i, '第 ' + i + ' 個', i === 0 ? 'idle' : 'running'));
    stub({ '/station/mobile.json': json(model({ gates: [], tasks: many })) });
    window.location.hash = '#/progress';
    mount();
    await inSessions().findByText('第 0 個');
    expect(document.querySelectorAll('[data-action="show-overview"]')).toHaveLength(8);
    expect(document.querySelector('[data-state="idle"]')!.textContent).toBe('停下來');
    fireEvent.click(screen.getByRole('button', { name: /第 3 個/ }));
    expect(screen.getByRole('button', { name: /第 3 個/ }).getAttribute('aria-current')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: '再顯示 1 個' }));
    expect(document.querySelectorAll('[data-action="show-overview"]')).toHaveLength(9);
    expect(screen.getByRole('button', { name: '只看前 8 個' }).getAttribute('aria-expanded')).toBe('true');
    await hash('#/');
    expect(screen.getByText('沒有在等你答的關卡。')).toBeTruthy();
    expect(screen.getByRole('link', { name: '看 9 個開著的 session' }).getAttribute('href')).toBe('#/progress');
  });
```

   (c) `it('the session at the gate is picked first; …')`（第 432 行起）的 `mount();` 前加一行 `window.location.hash = '#/progress';`。

   (d) `it('nothing open: both lists say so …')` 與 `it('while the first read is out: …')`（第 444-462 行）兩條換成：

   File: `station-ui/src/components/Mobile.test.tsx`

```tsx
  it('nothing open: both lists say so and there is no link to zero sessions', async () => {
    stub({ '/station/mobile.json': json(model({ gates: [], tasks: [] })) });
    mount();
    await screen.findByText('沒有在等你答的關卡。');
    expect(screen.queryByRole('link', { name: /個開著的 session/ })).toBeNull();
    expect(screen.getByRole('link', { name: '等你' }).querySelector('.m-tab-n')).toBeNull();
    await hash('#/progress');
    expect(screen.getByText(/^電腦上沒有開著的 session。/)).toBeTruthy();
  });
  it('while the first read is out: busy, and no section claims to be empty', async () => {
    stub({ '/station/mobile.json': () => new Promise<Response>(() => {}) });
    mount();
    const gates = document.querySelector('[data-block="m-gates"]')!;
    expect(gates.getAttribute('aria-busy')).toBe('true');
    expect(gates.textContent).toContain('讀取中…');
    expect(screen.queryByText('沒有在等你答的關卡。')).toBeNull();
    await hash('#/progress');
    const sessions = document.querySelector('[data-block="m-sessions"]')!;
    expect(sessions.getAttribute('aria-busy')).toBe('true');
    expect(sessions.textContent).not.toContain('沒有開著的 session');
  });
```

   (e) `it('a hashchange switches the tab, its title and the sections', …)`：第 541 行的 `name: '首頁'` 改 `name: '現在'`；第 550-552 行換成：

   File: `station-ui/src/components/Mobile.test.tsx`

```tsx
    await hash('#/progress');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('現在');
    expect(document.querySelector('[data-block="m-sessions"]')).not.toBeNull();
```

   (f) `it('every control drawn, card to sheet, …')`：第 622 行 `tap` 陣列加 `'m-seg-tab'`；第 625 行 `toBeGreaterThan(20)` 改 `toBeGreaterThan(15)`（開著的 session 清單搬到「進度」，卡你分頁少了它的九列）。

   (g) `it('once answered, the overview’s gate field reads 已送出 …')`（第 720-728 行）換成：

   File: `station-ui/src/components/Mobile.test.tsx`

```tsx
  it('once answered, the overview’s gate field reads 已送出 instead of the countdown', async () => {
    stub({ '/station/mobile.json': json(model()), '/station/phone.json': json(PHONE), '/answer': text('', 201) });
    mount();
    await screen.findByText('412k/800k');
    expect(field('gate')).toContain('gate 在等');
    await hash('#/');
    await sendGoToPlan();
    await hash('#/progress');
    expect(field('gate')).toMatch(/已送出[\s\S]*等 session 接手/);
    expect(field('gate')).not.toContain('還 98 秒');
  });
```

   (h) `it('opening /m#/pair/<code> on an unpaired phone …')` 的 `toBe('首頁')` 改 `toBe('現在')`；`it('an already-paired phone opening a pairing URL …')` 的 `await screen.findByText('412k/800k');` 改 `await inGates().findByText(Q);`；`it('after a pairing URL paired, leaving 首頁 …')` 的 `await hash('#/');` 改 `await hash('#/progress');`；`it('overview folds and pairing controls …')` 的 `window.location.hash = '';` 改 `window.location.hash = '#/progress';`。

2. Write the failing test. 接在 `station-ui/src/components/Mobile.test.tsx` 檔尾（Task 1 的 describe 之後）；第 9 行 import 加 `panelOf`：

```tsx
describe('Mobile 現在 — first screen and the three tabs', () => {
  const now = () => render(<Mobile data={STN} load={LOAD} now={T0} reload={() => {}} />);
  const tab = (n: RegExp) => screen.getByRole('tab', { name: n });
  it('panelOf reads the hash; tabOf still reads it as 現在', () => {
    expect(['', '#/', '#/quota', '#/progress', '#/ask'].map(panelOf)).toEqual(['blocked', 'blocked', 'quota', 'progress', 'blocked']);
    expect(['#/quota', '#/progress'].map(tabOf)).toEqual(['home', 'home']);
  });
  it('first screen: four KPI tiles, the most overdue task with ⚠, 卡你 open with gates, then clashes, then stopped', async () => {
    stub({ '/station/mobile.json': json(model()) });
    now();
    await inGates().findByText(Q);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('現在');
    const kpi = document.querySelector('[data-block="now-kpi"]')!.textContent!;
    expect(kpi).toMatch(/等你[\s\S]*1 個關卡[\s\S]*最久 4 分 · 另有 1 個停了/);
    expect(kpi).toMatch(/5h 額度[\s\S]*剩 62%[\s\S]*7d 額度[\s\S]*剩 35%/);
    expect(kpi).toMatch(/今日落地[\s\S]*3 件[\s\S]*每件 \$9\.40/);
    const over = document.querySelector('[data-block="now-overdue"]')!;
    expect(over.textContent).toMatch(/最逾時[\s\S]*發版[\s\S]*design 1\/2[\s\S]*本站 14 分 \/ 中位 8 分/);
    expect(over.querySelector('svg')).not.toBeNull();
    expect([tab(/卡你/).getAttribute('aria-selected'), tab(/卡你/).textContent]).toEqual(['true', '卡你3']);
    expect(document.querySelector('[data-block="now-card-blocked"]')!.textContent).toMatch(/lib\/station\.js[\s\S]*設計、發版 都在改[\s\S]*1 個 session 停了沒收/);
    expect(document.querySelector('[data-block="m-overview"]')).toBeNull();
  });
  it('arrow keys, Home and End move between the tabs and focus follows; one card shows at a time', async () => {
    stub({ '/station/mobile.json': json(model()) });
    now();
    await inGates().findByText(Q);
    fireEvent.keyDown(tab(/卡你/), { key: 'ArrowRight' });
    expect([tab(/額度/).getAttribute('aria-selected'), document.activeElement]).toEqual(['true', tab(/額度/)]);
    const quota = document.querySelector('[data-block="now-card-quota"]')!.textContent!;
    expect(quota).toMatch(/帳號 1[\s\S]*使用中[\s\S]*5h 剩 62% · 7d 剩 35%/);
    expect(quota).toMatch(/帳號 2[\s\S]*5h 剩 100% · 7d 剩 71% · 重設前用不完/);
    expect(document.querySelector('[data-block="m-gates"]')).toBeNull();
    fireEvent.keyDown(tab(/額度/), { key: 'End' });
    expect(tab(/進度/).getAttribute('aria-selected')).toBe('true');
    const rows = [...document.querySelectorAll('[data-block="now-card-progress"] [data-action="show-overview"]')];
    expect(rows.map((r) => [r.querySelector('.m-row-name')!.textContent, r.hasAttribute('data-over')])).toEqual([['發版', true], ['設計', false]]);
    expect(document.querySelector('[data-block="m-sessions"]')).toBeNull();
    expect(document.querySelector('[data-block="m-overview"]')).not.toBeNull();
    fireEvent.keyDown(tab(/進度/), { key: 'ArrowRight' });
    expect(tab(/卡你/).getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(tab(/卡你/), { key: 'ArrowLeft' });
    expect(tab(/進度/).getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(tab(/進度/), { key: 'Home' });
    expect([tab(/卡你/).getAttribute('aria-selected'), document.activeElement]).toEqual(['true', tab(/卡你/)]);
    expect(document.querySelectorAll('[role="tabpanel"]:not([hidden])')).toHaveLength(1);
  });
  it('the overdue strip opens 進度 with that task picked; with no station-data the tiles say so and 進度 lists the open sessions', async () => {
    stub({ '/station/mobile.json': json(model()) });
    const { unmount } = now();
    await inGates().findByText(Q);
    fireEvent.click(document.querySelector('[data-block="now-overdue"]')!);
    expect(tab(/進度/).getAttribute('aria-selected')).toBe('true');
    expect(document.querySelector('[data-block="now-card-progress"] [aria-current="true"] .m-row-name')!.textContent).toBe('發版');
    unmount();
    window.location.hash = '#/progress';
    mount();
    await inSessions().findByText('合成聲音資料');
    expect(document.querySelector('[data-block="now-card-progress"]')).toBeNull();
    expect(document.querySelector('[data-block="now-overdue"]')).toBeNull();
    expect(document.querySelector('[data-block="now-kpi"]')!.textContent).toMatch(/5h 額度[\s\S]*—[\s\S]*電腦連上後才有/);
  });
  it('the tiles sit two by two, the tab bar is three 44px tabs, and the overdue strip spans both columns', () => {
    expect(css).toMatch(/\.m-kpis\s*\{[^}]*grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\)/);
    expect(css).toMatch(/\.m-seg\s*\{[^}]*grid-template-columns:\s*repeat\(3, minmax\(0, 1fr\)\)/);
    expect(css).toMatch(/\.m-seg-tab\s*\{[^}]*min-block-size:\s*44px/);
    expect(css).toMatch(/\.m-over\s*\{[^}]*grid-column:\s*1 \/ -1/);
  });
});
```

3. Run it and watch it fail:

```
cd station-ui && npx vitest run src/components/Mobile.test.tsx
```

   預期：第 1 步改過的舊測試與 Task 2 的新 describe 紅（還沒有分頁、標題還是「首頁」），其餘綠。

4. Write the minimal implementation. `station-ui/src/components/Mobile.tsx`：

   (a) 檔頭第 1-4 行換成：

   File: `station-ui/src/components/Mobile.tsx`

```tsx
// station-ui/src/components/Mobile.tsx — /m 手機頁（mockup.html screen-phone，412px）：「現在」首屏是 KPI 磚、最逾時一列與
// 卡你｜額度｜進度三個分頁；等你卡片與回答 sheet、總覽、輸入框、停止、配對與底部四個分頁。清單每 5 秒讀 /station/mobile.json，
// 選中的 session 每 2 秒讀 /station/phone.json；props.data 是 App 讀的 station-data.js，配對過的手機也讀得到（lib/remote.js
// policy 'device'），沒配對時是 null，磚上畫「—」。回答走 answer.js 的 sendHeld。
```

   (b) lucide import 加 `TriangleAlert`；元件 import 加 `KpiTile`：

   File: `station-ui/src/components/Mobile.tsx`

```tsx
import { Bot, Check, ChevronRight, CircleAlert, CircleCheck, CircleStop, CirclePause, FileText, Flag, House, Moon, QrCode, Smartphone, SquareTerminal, Sun, TriangleAlert, X } from 'lucide-react';
import { KpiTile } from '@/components/Dash';
```

   (c) `tabOf` 之後加 `Panel` 與 `panelOf`；`TABS` 第一格的 `label: '首頁'` 改 `label: '現在'`：

   File: `station-ui/src/components/Mobile.tsx`

```tsx
export type Panel = 'blocked' | 'quota' | 'progress';
/** 「現在」的分頁記在 hash：#/quota、#/progress；其餘（含 #/）是卡你。tabOf 把這兩個都讀成 home。 */
export const panelOf = (hash: string): Panel => (hash === '#/quota' ? 'quota' : hash === '#/progress' ? 'progress' : 'blocked');
const PANELS: { key: Panel; label: string; href: string }[] = [
  { key: 'blocked', label: '卡你', href: '#/' }, { key: 'quota', label: '額度', href: '#/quota' }, { key: 'progress', label: '進度', href: '#/progress' },
];
```

   (d) `Gates` 裡沒有關卡時的連結（第 213 行）的 href 從 #m-sessions-h 改成 #/progress（開著的 session 清單搬到進度分頁）。

   (e) 在 `function RcList` 之前加五個元件：

   File: `station-ui/src/components/Mobile.tsx`

```tsx
const toneOf = (left: number | null, out: number | null) => (left === null ? undefined : left <= 10 ? 'bad' : out !== null ? 'warn' : 'ok');
const ROUTE_POS = (r: Progress) => r.stage + ' ' + (r.route.indexOf(r.stage) + 1) + '/' + r.route.length;
const SPENT = (r: Progress) => '本站 ' + (r.spent === null ? '—' : durOf(r.spent)) + ' / 中位 ' + (r.median === null ? '—' : durOf(r.median));
/** 首屏：四塊磚兩欄兩列，加最逾時的一個任務（沒有逾時的就是本站最久的那個，不帶 ⚠）；點它切到進度並選它。 */
function NowHead({ k, top, has, now, onOpen }: { k: Kpis; top: Progress | null; has: boolean; now: number; onOpen(id: string): void }) {
  const q = k.quota;
  const none = '電腦連上後才有';
  return (
    <div data-block="now-kpi" className="m-kpis" aria-label="現在的四個數字：等你、5h 額度、7d 額度、今日落地">
      <KpiTile label="等你" value={k.gates + ' 個關卡'} sub={(k.oldest === null ? '沒有在等的' : '最久 ' + durOf(k.oldest)) + (k.stopped ? ' · 另有 ' + k.stopped + ' 個停了' : '')} tone={k.gates ? 'warn' : 'ok'} emphasis={k.gates > 0} />
      <KpiTile label="5h 額度" value={q?.left5 == null ? '—' : '剩 ' + q.left5 + '%'} sub={has && q ? outWords(q.out5, now) : none} tone={toneOf(q?.left5 ?? null, q?.out5 ?? null)} />
      <KpiTile label="7d 額度" value={q?.left7 == null ? '—' : '剩 ' + q.left7 + '%'} sub={has && q ? outWords(q.out7, now) : none} tone={toneOf(q?.left7 ?? null, q?.out7 ?? null)} />
      <KpiTile label="今日落地" value={k.landed === null ? '—' : k.landed + ' 件'} sub={has ? '每件 ' + (k.each === null ? '—' : usd(k.each)) : none} spark={k.spark} />
      {top && (
        <a data-block="now-overdue" className="m-row m-over" href="#/progress" title={top.task} onClick={(e) => { e.preventDefault(); onOpen(top.id); }}>
          <span className="m-over-l">{top.over && <TriangleAlert aria-hidden="true" />}{top.over ? '最逾時' : '本站最久'}{top.over && <span className="sr-only">：本站比中位久</span>}</span>
          <span className="m-row-name" dir="auto">{top.task || '未命名的任務'}</span>
          <span className="m-row-2 tabular-nums"><span className="sd-stage">{ROUTE_POS(top)}</span> · {SPENT(top)}</span>
        </a>
      )}
    </div>
  );
}
function NowTabs({ panel, counts, onPick }: { panel: Panel; counts: Record<Panel, number>; onPick(p: Panel, focus: boolean): void }) {
  const keys: Record<string, (i: number) => number> = { ArrowRight: (i) => (i + 1) % PANELS.length, ArrowLeft: (i) => (i - 1 + PANELS.length) % PANELS.length, Home: () => 0, End: () => PANELS.length - 1 };
  return (
    <div data-block="now-tabs" className="m-seg" role="tablist" aria-label="現在的三張卡">
      {PANELS.map((p, i) => (
        <button key={p.key} type="button" role="tab" id={'m-tab-' + p.key} className="m-seg-tab" aria-controls={'m-panel-' + p.key} aria-selected={panel === p.key} tabIndex={panel === p.key ? 0 : -1}
          onClick={() => onPick(p.key, false)} onKeyDown={(e) => { const to = keys[e.key]; if (!to) return; e.preventDefault(); onPick(PANELS[to(i)].key, true); }}>
          {p.label}{counts[p.key] > 0 && <span className="m-seg-n tabular-nums">{counts[p.key]}</span>}
        </button>
      ))}
    </div>
  );
}
/** 卡你的後兩類：撞檔，再來停了沒收（清掉在 Sessions 頁，F3）。關卡在它上面的 Gates。 */
function Blocked({ clashes, stale }: { clashes: { file: string; tasks: string[] }[]; stale: { count: number; last: string | null } }) {
  if (!clashes.length && !stale.count) return null;
  return (
    <section data-block="now-card-blocked" className="m-sec" aria-labelledby="m-blocked-h">
      <div className="m-sec-head"><h2 id="m-blocked-h" className="sd-h2">撞檔與停了</h2><span className="text-muted-foreground tabular-nums">{clashes.length + (stale.count ? 1 : 0)} 件</span></div>
      <ul className="m-rows">
        {clashes.map((c) => <li key={c.file} className="m-row" data-kind="clash"><span className="m-row-1"><Flag className="m-bad-ink m-over-i" aria-hidden="true" /><code className="m-row-name sd-code" title={c.file}>{c.file}</code></span><span className="m-row-2" dir="auto">{c.tasks.join('、')} 都在改</span></li>)}
        {stale.count > 0 && <li className="m-row" data-kind="stop"><span className="m-row-1"><span className="m-row-name">{stale.count} 個 session 停了沒收</span></span><span className="m-row-2">最久的 {stale.last ?? '—'} · <a className="sd-link" href="/?full=1#/sessions">到 Sessions 清掉</a></span></li>}
      </ul>
    </section>
  );
}
function QuotaCard({ rows, has, now }: { rows: Left[]; has: boolean; now: number }) {
  return (
    <section data-block="now-card-quota" className="m-sec" aria-labelledby="m-quota-h">
      <div className="m-sec-head"><h2 id="m-quota-h" className="sd-h2">額度</h2><span className="text-muted-foreground tabular-nums">{rows.length} 個帳號</span></div>
      {!rows.length && <p className="sd-p text-muted-foreground">{has ? '還沒有額度讀數：電腦上的 session 跑過一輪就有。' : '手機讀不到額度：配對好這支手機才看得到。'}</p>}
      <ul className="m-rows">{rows.map((r) => (
        <li key={r.key} className="m-row" data-account={r.key}>
          <span className="m-row-1"><span className="m-row-name">{r.name}</span>{r.inUse && <span className="m-state" data-state="run">使用中</span>}</span>
          <span className="m-row-2 tabular-nums">5h 剩 {r.left5 ?? '—'}% · 7d 剩 {r.left7 ?? '—'}% · {outWords(r.out5, now)}</span>
        </li>))}</ul>
      {has && <a className="sd-link" href="/?full=1#/spend">到花費看各帳號</a>}
    </section>
  );
}
function ProgressCard({ rows, selected, onPick }: { rows: Progress[]; selected: string | null; onPick(id: string): void }) {
  return (
    <section data-block="now-card-progress" className="m-sec" aria-labelledby="m-progress-h">
      <div className="m-sec-head"><h2 id="m-progress-h" className="sd-h2">任務進度</h2><span className="text-muted-foreground tabular-nums">{rows.length} 個任務</span></div>
      <ul className="m-rows">{rows.map((r) => (
        <li key={r.id}><button type="button" className="m-row" data-action="show-overview" data-over={r.over ? '' : undefined} aria-current={r.id === selected ? 'true' : undefined} onClick={() => onPick(r.id)}>
          <span className="m-row-1">{r.over && <><TriangleAlert className="m-over-i" aria-hidden="true" /><span className="sr-only">本站比中位久：</span></>}<span className="m-row-name" dir="auto" title={r.task}>{r.task || '未命名的任務'}</span><span className="m-state" data-state={r.wait ? 'gate' : 'run'}>{r.wait ? '等你' : '在跑'}</span></span>
          <span className="m-row-2 tabular-nums"><span className="sd-stage">{ROUTE_POS(r)}</span> · {SPENT(r)} · {usd(r.usd) ?? '—'}</span>
        </button></li>))}</ul>
    </section>
  );
}
```

   (f) 在 `Mobile` 裡，`const [tab, setTab] = …` 與它的 `useEffect`（第 453-454 行）換成：

   File: `station-ui/src/components/Mobile.tsx`

```tsx
  const [tab, setTab] = useState<Tab>(() => tabOf(window.location.hash));
  const [panel, setPanel] = useState<Panel>(() => panelOf(window.location.hash));
  useEffect(() => {
    const on = () => { setTab(tabOf(window.location.hash)); setPanel(panelOf(window.location.hash)); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  // 分頁鈕換分頁不走 hashchange：replaceState 改網址，焦點跟著方向鍵走（mockup.html pickTab）。
  const pickPanel = (p: Panel, focus: boolean) => {
    setPanel(p);
    history.replaceState(null, '', PANELS.find((x) => x.key === p)!.href);
    if (focus) document.getElementById('m-tab-' + p)?.focus();
  };
```

   (g) 在 `const waiting = cards.filter((c) => !c.s).length;`（第 476 行）之後加：

   File: `station-ui/src/components/Mobile.tsx`

```tsx
  const progress = progressOf(data, now);
  const accounts = quotaLeft(data, now);
  const kpis = kpisOf(data, cards.filter((c) => !c.s).map((c) => c.g), now);
  const clashes = clashesOf(data);
  const stale: { count: number; last: string | null } = data ? stoppedOf(data.sessions, now) : { count: 0, last: null };
  const openTask = (id: string) => { setPicked(id); pickPanel('progress', false); };
```

   (h) 從 main 開標籤（className m-main）到它的結束標籤（第 545-566 行，含 Task 1 加的 `Stop` 那行）整段換成：

   File: `station-ui/src/components/Mobile.tsx`

```tsx
        <main className="m-main">
          {tab === 'home' && <NowHead k={kpis} top={progress[0] ?? null} has={data !== null} now={now} onOpen={openTask} />}
          {tab === 'home' && (unpaired || pairOk) && <Pair auto={pairCode} onSpent={() => setPairCode(null)} onPaired={paired} />}
          {tab === 'home' && <NowTabs panel={panel} counts={{ blocked: waiting + clashes.length + (stale.count ? 1 : 0), quota: 0, progress: progress.length || rows.length }} onPick={pickPanel} />}
          {tab === 'home' && PANELS.map((p) => (
            <div key={p.key} role="tabpanel" id={'m-panel-' + p.key} aria-labelledby={'m-tab-' + p.key} className="m-panel" hidden={p.key !== panel}>
              {p.key === panel && p.key === 'blocked' && <><Gates poll={list} rows={rows.length} now={now} cards={cards} onOpen={openGate} onUndo={undo} /><Blocked clashes={clashes} stale={stale} /></>}
              {p.key === panel && p.key === 'quota' && <QuotaCard rows={accounts} has={data !== null} now={now} />}
              {p.key === panel && p.key === 'progress' && <>
                {progress.length ? <ProgressCard rows={progress} selected={selected} onPick={setPicked} /> : <Sessions poll={list} rows={rows} selected={selected} now={now} onPick={setPicked} />}
                <Overview list={list} row={sel} gate={selGate} phone={phone} extra={extra} all={extras} now={now} sent={selSent} />
                {sel && (
                  <section data-block="m-composer" className="m-sec" aria-label="給 Claude 的下一句">
                    {/* Composer keeps its own draft and photos, so a new session gets a new one. It empties them only once onSend
                        resolves true, so a refused send leaves the words in the box and the reason is shown under it. */}
                    {(sel.state === 'running' || sel.state === 'background') && phone.data && !phone.data.attached && (
                      <div className="m-att">
                        <Button variant="outline" className="m-btn" data-action="attach" onClick={() => void attach(sel)}><Smartphone aria-hidden="true" />接上這個 session</Button>
                        <p className="sd-p text-muted-foreground">{sel.state === 'background' ? '背景跑完、Claude 接著做完那一回合時，改由手機接手。' : '下一回合結束時改由手機接手，電腦會顯示它在手機上。'}</p>
                      </div>
                    )}
                    <Composer key={sel.id} sessionId={sel.id} root={sel.root} nonce={data?.nonce} onSend={(text) => say(sel, text)} />
                    {said?.id === sel.id && <p className="m-field-err m-say-err" role="alert">{said.why}</p>}
                  </section>
                )}
                {sel && <Stop row={sel} nonce={data?.nonce} onStopped={() => { list.retry(); reload(); }} />}
              </>}
            </div>
          ))}
          {tab === 'ask' && <Gates poll={list} rows={rows.length} now={now} cards={cards} onOpen={openGate} onUndo={undo} />}
          {tab === 'rc' && <><RcList poll={list} /><Pair auto={null} onPaired={paired} /></>}
          {tab === 'done' && <DoneList poll={list} />}
        </main>
```

   `phone` 的 `usePoll` 仍是 `tab === 'home' && sel`，換分頁不重讀 phone.json（`phone.json is read only on 首頁` 那條照舊）。

5. Write the styles. 接在 `station-ui/src/components/Mobile.css` 的 `@media (prefers-reduced-motion …)` 那行之前：

```css
/* 現在（mockup.html screen-phone）：KPI 磚兩欄兩列、最逾時一列橫跨兩欄、卡你｜額度｜進度的分頁列；一次只顯示一張卡 */
.m-kpis { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; min-inline-size: 0; }
.m-over { grid-column: 1 / -1; justify-content: center; padding: 8px 16px; border: 1px solid var(--border); border-radius: 10px; color: inherit; text-decoration: none; }
.m-over-l { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 600; color: var(--m-warn); }
.m-over-l svg, .m-over-i { inline-size: 16px; block-size: 16px; flex-shrink: 0; color: var(--m-warn); }
.m-seg { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; padding: 4px; border-radius: 10px; background: var(--muted); }
.m-seg-tab { display: inline-flex; align-items: center; justify-content: center; gap: 4px; min-block-size: 44px; border: 0; border-radius: 6px; background: transparent; color: var(--muted-foreground); font: inherit; font-size: 13px; cursor: pointer; }
.m-seg-tab[aria-selected="true"] { background: var(--background); color: var(--foreground); font-weight: 600; }
.m-seg-n { min-inline-size: 20px; padding-inline: 4px; border-radius: 999px; background: var(--primary); color: var(--primary-foreground); font-size: 12px; line-height: 20px; text-align: center; }
.m-panel { display: flex; flex-direction: column; gap: 32px; min-inline-size: 0; } .m-panel[hidden] { display: none; }
button.m-row[data-over] .m-row-name { font-weight: 600; }
```

6. Run it and watch it pass, then the types:

```
cd station-ui && npx vitest run src/components/Mobile.test.tsx src/components/MobileMedia.test.tsx
cd station-ui && npm run check
```

   `MobileMedia.test.tsx` 不改，跑它是確認 Composer 在搬進「進度」後照舊。`npm run check` 只容許其他組檔案裡的錯；`Mobile.tsx` 自己零錯。

7. Commit: `git add station-ui/src/components/Mobile.tsx station-ui/src/components/Mobile.css station-ui/src/components/Mobile.test.tsx && git commit -m "feat: /m opens on 現在 - KPI tiles, the most overdue task, and 卡你/額度/進度 tabs"`（結尾加 Co-Authored-By 一行）。

## Coverage

| promise | task |
|---|---|
| 有沒有事卡在我身上？哪些關卡等我、等多久；哪些 session 停了或互搶檔案。（不處理，自動化就停） | Task 2（手機：「等你」磚的最久等多久與另有幾個停了；卡你分頁關卡 → 撞檔 → 停了）；桌機是 L |
| 額度今天夠不夠？各帳號 5h／7d 剩多少、照現在速度幾點用完。（用完全部停） | Task 1（`quotaLeft`、`outWords`）、Task 2（5h／7d 磚與額度分頁）；桌機是 L |
| 任務進度怎樣？每個任務走到第幾站、本站耗時比該站中位多還少、今天落地幾件、每件多少錢。 | Task 1（`stageMedians`、`progressOf`、`kpisOf`）、Task 2（進度分頁、今日落地磚）；桌機是 L |
| gate 上定：手機首屏至少露出最逾時的一個任務（含 ⚠）。 | Task 2（`now-overdue` 在 KPI 磚下、分頁列上，帶 `TriangleAlert`） |
| 少捲動（使用者要求）：桌機 1440×900、typical 資料下整頁不捲動（document 高 ≤ 視窗高）；用並排欄位取代上下堆疊，次要區塊摺成一列計數；資料多時只在區塊內部捲，區塊底放「看全部」。手機用分頁切換區塊，不把所有區塊疊成一長條。 | Task 2（/m 的「現在」用 `now-tabs` 一次一張卡；總覽、輸入框、清單收進進度分頁）；其他頁的手機分頁屬各頁組，見 notes |
| 各 mockup 的 `?frame=phone`（mockup.html `screen-phone`） | Task 2（/m 照 `screen-phone` 的 `now-kpi`、`now-overdue`、`now-tabs`、三張卡）；mockup-session／-sessions／-projects／-spend／-docs／-settings 的 `?frame=phone` 是那幾頁在 412px 的樣子，見 notes |
| F2 看一個 session 做到哪、花多少（手機上：要不要停它） | Task 1（`Stop`、`POST /station/stop`）、Task 2（進度列 → 總覽） |
