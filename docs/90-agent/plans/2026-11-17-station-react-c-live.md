---
status: design-intent
last_verified: 2026-11-17
---

# 進行中頁（F2）搬到 React — Implementation Plan

**Goal:** 在 `station-ui` 畫出 F2 進行中頁 `Live`：等你回答、正在跑、可能停了、未登記四區，每列顯示 stage 與經過時間，取代舊 `assets/station/live-page.js`。
**Architecture:** 純函式放 `station-ui/src/lib/live.ts`（分組、時間字、route 站點、未命名折疊、帳號、子 agent 摘要、清除被拒的原因），元件 `Live.tsx` 只讀 `PageProps.data` 算好的形狀；清除走 A 組的 `postForm('/clear', …)`，用 X 組的 JSON 回應決定「已清除」或「強制清除」。頁面樣式在 `Live.css`，由 `Live.tsx` import。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2（`strict`）、vitest 5.1.0 + jsdom 31.0.0 + @testing-library/react 16.3.3、Tailwind 4.3.5、lucide-react 1.72.0（`station-ui/package.json`）。
**Spec:** [2026-11-17-station-react-design.md](2026-11-17-station-react-design.md)
**Planned at:** e9a7cd3e7

## Global Constraints

- 不加任何 dependency：`station-ui/package.json` 的 devDependencies 照現在；CONTRIBUTING.md「Maintenance — no new dependency」。圖示只用已裝的 `lucide-react`。
- 測試：`cd station-ui && npx vitest run <file>`，只跑自己的檔；組完成時 `cd station-ui && npm run check`（`tsc --noEmit`）與 `npm test`（`vitest run`）都要綠。
- vitest 的 `include` 是 `['src/**/*.test.tsx']`（`station-ui/vite.config.ts:62`），環境 `jsdom`，setup `./src/vitest-setup.ts`（已補 `scrollIntoView`、`matchMedia`、`ResizeObserver`）。
- import 一律走 `@/` 別名（`tsconfig.json` 的 `paths`、`vite.config.ts` 的 `resolve.alias`）；`tsconfig` 是 `strict: true`、`allowJs: true`、`checkJs: false`，所以 `@/lib/model.js` 的 JSDoc typedef（`Session`）可以 `import type`。
- 不重建 `assets/station-v2/`（只有 W 組 build）；不改 `assets/station/`、`lib/station.js`、`scripts/station.js`（X 組在 W 之後才動，見索引「舊頁原始碼」列）。
- 介面只用索引 `## 共用介面` 的形狀：`PageProps`、`hrefOf`（`station-ui/src/lib/route.ts`，A）；`postForm(url, fields, fetchImpl?) → Promise<Got<string>>`（`station-ui/src/lib/fetch.ts`，A）；`.sd-scroll` 與 token `--sd-ok`、`--sd-muted-ink`（`station-ui/src/index.css`，A）；`POST /clear` 帶 `Accept: application/json` 時成功 `200 {"ok":true}`、被拒 `409 {"ok":false,"why":"<reason>"}`（X）。
- `/clear` 的表單欄位照舊頁 `assets/station/list-page.js:254-258`：`root`、`id`、`nonce`，強制時加 `force=1`（`scripts/station.js:1251` 讀 `form.get('force') === '1'`）。
- 畫面文字寫繁體中文，照 `mockup-F2.html` 的字；間距只用 4/8/16/24/32/48（mockup-review.md operate 各條）；缺值用 `BlockState.tsx` 的 `Missing`（灰色短線，念「沒有資料」），不寫 0。
- 頁元件是具名匯出 `Live`，props 是 `PageProps`，不包 Shell（索引「頁元件」列）。

## Risks

- `vite.config.ts:62` 的 `include` 只收 `*.test.tsx`，`src/lib/live.test.ts` 不會被 vitest 收進來，`npx vitest run src/lib/live.test.ts` 會回「No test files found」。這會卡 Task 1。Task 1 先跑一次那條命令：A 組（或任何一組）已把 include 改成也收 `*.test.ts`，就照常做；還是收不到的話，停下來回報。`vite.config.ts` 不在本組 owns 裡，不要改它，也不要把測試搬進別的檔名。
- lucide-react 1.72.0 的圖示名稱這裡沒辦法確認，因為這個 checkout 沒裝 `node_modules`。會卡 Task 2。Task 2 先跑 `npm run check`：`CircleAlert`、`ChevronRight`、`ArrowRight`、`Hourglass`、`Smartphone`、`User` 裡有哪個不存在，就換成 `node_modules/lucide-react` 裡同一個圖的現名。
- A 組的 `route.ts` 與 `fetch.ts` 還沒寫，Task 2、3 只能照索引的形狀寫。Task 2 先讀 `station-ui/src/lib/route.ts`，確認 `hrefOf('gate', id) === '#/s/<id>/gate'`、`hrefOf('session', id) === '#/s/<id>'`；Task 3 先讀 `fetch.ts`，確認 `postForm` 被拒時回 `{ ok: false, status, why: 回應文字第一行 }`。
- 「等」記號的 `#row-…` 連結不是路由。要是讓瀏覽器真的換 hash，W 的路由會把它當成 home。這會打到 Task 2。所以 `jump` 一定先 `preventDefault()`，測試也斷言 `location.hash` 沒變。

## Task 1: live.ts — 分組、時間字、route、折疊、帳號、子 agent

**Files:**
- Modify: `station-ui/src/lib/live.ts` — 新檔，F2 的純函式與型別
- Read: `station-ui/src/lib/model.js` — `Session` typedef、`isWaiting`
- Read: `assets/station/live-page.js` — 舊頁的 `groups`、`idOf`、`accounts`、`acctNames`、`subs`、`unreg` 對照
- Read: `.fankeel/build/task-20261116T163417/scratch/f2-render.js` — mockup 的 `dur`、`ago`、`stamp`、`entries`、`under` 對照
- Read: `lib/station.js` — `serialize` 的 session 欄位（`:1191-1246`）、`unregisteredOf`（`:945`）、`inflightOf`（`:373`）
- Read: `lib/usage.js` — `runningAgents` 回的子 agent 形狀（`:310-319`）
- Test: `station-ui/src/lib/live.test.ts`

**Interfaces:**
- Consumes: `isWaiting(s)` 與 `type Session`（`@/lib/model.js`，現有）
- Produces: `type Sub`、`type Inflight`、`type WaitFor`、`type LiveSession`、`type Unreg`、`type Kind = 'wait' | 'run' | 'stop'`、`type Place = 'done' | 'cur' | 'gate' | 'todo'`、`type Entry<T> = { row: T } | { fold: T[] }`、`type Agents`；`ms(v: unknown): number`、`lastOf(s): number`、`groupsOf(sessions: LiveSession[]): Record<Kind, LiveSession[]>`、`dur(ms: number): string`、`clock(t: number): string`、`stamp(t: number, now: number): string`、`ago(t: number, now: number): string`、`usdText(n: number): string`、`places(route, stage, gate: boolean): Place[] | null`、`costOf(s): { all: number; main: number; agents: number } | null`、`entries<T>(list: T[], by): Entry<T>[]`、`byLast`、`byGate`、`idOf(x): string`、`acctNames(data): Record<string, string>`、`accounts(rows): { id: string; n: number }[]`、`agentsOf(s): Agents | null`、`PER = 100`、`pageOf(total: number, page: number): { p: number; pages: number; from: number; to: number }`、`unregOf(data): Unreg[]`、`interceptsOf(data): { n: number | null; error: string | null }`、`whyOf(text: string): string`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test.

   In `station-ui/src/lib/live.test.ts`, write:

   ```ts
   import { describe, expect, it } from 'vitest';
   import {
     accounts, acctNames, agentsOf, ago, byLast, costOf, dur, entries, groupsOf, idOf, interceptsOf, pageOf, places, unregOf, whyOf,
   } from './live';
   import type { LiveSession } from './live';
   const NOW = new Date(2026, 10, 17, 10, 0).getTime();
   const S = (o: Partial<LiveSession>): LiveSession => ({ id: 'aaaaaaaa-1', root: 'r', state: 'live', task: 't', updated: NOW, ...o });
   describe('live', () => {
     it('a session sits in one group: an open gate first, then live, then stale; down and ended rows are left out', () => {
       const g = groupsOf([S({ id: 'w', gateAt: NOW, state: 'stale' }), S({ id: 'r' }), S({ id: 's', state: 'stale' }), S({ id: 'd', gateAt: NOW, state: 'down' })]);
       expect([g.wait, g.run, g.stop].map((l) => l.map((s) => s.id))).toEqual([['w'], ['r'], ['s']]);
     });
     it('elapsed time reads in minutes, hours and days, and last move reads as an age', () => {
       expect([dur(30e3), dur(42 * 60e3), dur(90 * 60e3), dur(26 * 3600e3)]).toEqual(['不到 1 分', '42 分', '1 時 30 分', '1 天 2 時']);
       expect([ago(NOW - 60e3, NOW), ago(NOW - 5 * 60e3, NOW), ago(NOW - 3 * 3600e3, NOW), ago(NOW - 2 * 864e5, NOW)]).toEqual(['剛剛', '5 分前', '3 時前', '2 天前']);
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
     it('named rows by last move; one unnamed stays a row, two or more fold into one', () => {
       const a = S({ id: 'a', updated: NOW - 2 }), b = S({ id: 'b', updated: NOW - 1 }), u1 = S({ id: 'u1', task: null }), u2 = S({ id: 'u2', task: null });
       expect(entries([a, b, u1], byLast).map((e) => ('row' in e ? e.row.id : 'fold'))).toEqual(['b', 'a', 'u1']);
       const folded = entries([a, u1, u2], byLast);
       expect(folded).toHaveLength(2);
       expect('fold' in folded[1] && folded[1].fold.map((s) => s.id)).toEqual(['u1', 'u2']);
     });
     it('accounts: the first eight of the uuid, most rows first, unknown last; names come from station.accounts', () => {
       expect([idOf({}), idOf({ accountId: null }), idOf({ accountId: 'ABCDEF12-9' })]).toEqual(['none', 'unknown', 'abcdef12']);
       expect(accounts([{ accountId: null }, { accountId: 'bbbbbbbb-1' }, { accountId: 'aaaaaaaa-1' }, { accountId: 'aaaaaaaa-2' }])).toEqual([
         { id: 'aaaaaaaa', n: 2 }, { id: 'bbbbbbbb', n: 1 }, { id: 'unknown', n: 1 },
       ]);
       expect(acctNames({ profiles: { machine: { values: { 'station.accounts': 'aaaaaaaa=工作;nothex=x' } } } })).toEqual({ aaaaaaaa: '工作' });
     });
     it('what runs under a live row: the stage agent in flight and every other subagent, counted by type', () => {
       const sub = (id: string, agentType: string, startedAt: number) => ({ id, agentType, description: 'd', model: null, ranModel: null, effort: null, startedAt });
       const s = S({ stage: 'build', inflight: { stage: 'build', at: NOW - 600e3, agentId: 'x' },
         subagents: [sub('x', 'fankeel:fankeel-implementer', NOW - 600e3), sub('y', 'fankeel:fankeel-reviewer', NOW - 60e3), sub('z', 'fankeel:fankeel-reviewer', NOW - 30e3)] });
       const a = agentsOf(s)!;
       expect(a.subs.map((x) => x.id)).toEqual(['y', 'z']);
       expect(a.summary).toBe('stage agent 1 個 · subagent 2 個：fankeel-reviewer 2');
       expect(a.oldest).toBe(NOW - 600e3);
       expect(agentsOf(S({ state: 'stale', subagents: s.subagents }))).toBeNull();
       expect(agentsOf(S({}))).toBeNull();
     });
     it('pages hold 100 entries and a page past the end is the last one', () => {
       expect(pageOf(250, 9)).toEqual({ p: 3, pages: 3, from: 200, to: 250 });
       expect(pageOf(0, 1)).toEqual({ p: 1, pages: 1, from: 0, to: 0 });
     });
     it('unregistered rows: newest first, named by their own name or the last folder of the cwd', () => {
       const u = unregOf({ unregistered: [{ id: 'u1', cwd: 'F:\\ymlab\\x', entrypoint: 'cli', status: 'busy', started: 1 }, { id: 'u2', name: '我的', cwd: '/a', entrypoint: 'claude-desktop', started: 2 }] });
       expect(u.map((x) => [x.label, x.via, x.busy])).toEqual([['我的', 'Desktop', false], ['x', 'CLI', true]]);
     });
     it("today's intercepts: a count, still reading, or the log's error", () => {
       expect(interceptsOf({ gates: { todayIntercepts: 3 } })).toEqual({ n: 3, error: null });
       expect(interceptsOf({})).toEqual({ n: null, error: null });
       expect(interceptsOf({ gates: { todayIntercepts: 0, interceptsError: 'EACCES' } })).toEqual({ n: null, error: 'EACCES' });
     });
     it("a refusal's reason comes out of the JSON body, or is the text itself", () => {
       expect(whyOf('{"ok":false,"why":"not cleared: recent"}')).toBe('not cleared: recent');
       expect(whyOf('network')).toBe('network');
     });
   });
   ```

2. Run it and watch it fail.

   ```sh
   cd station-ui && npx vitest run src/lib/live.test.ts
   ```

   Expected: fails because `station-ui/src/lib/live.ts` does not exist yet. If vitest says `No test files found` instead, see Risks (vite.config.ts include) and stop.

3. Write the implementation.

   In `station-ui/src/lib/live.ts`, write:

   ```ts
   // station-ui/src/lib/live.ts — 進行中頁（F2，mockup-F2.html）的純函式：分組、時間字、route 站點、
   // 未命名折疊、帳號篩選、子 agent 摘要、清除被拒的原因。舊頁 assets/station/live-page.js 的同一套規則。
   import { isWaiting } from '@/lib/model.js';
   import type { Session } from '@/lib/model.js';
   export type Sub = { id: string; agentType: string | null; description: string; model: string | null; ranModel: string | null; effort: string | null; startedAt: number };
   export type Inflight = { stage: string; at: number | null; agentId: string | null };
   export type WaitFor = { session: string; task: string; why: string; since: string | number };
   export type LiveSession = Session & {
     route?: string[]; started?: string | number | null; model?: string | null; effort?: string | null;
     usd?: number; agentUsd?: number; accountId?: string | null; bridge?: boolean; unknown?: boolean;
     inflight?: Inflight | null; subagents?: Sub[]; waitFor?: WaitFor | null; waitedBy?: number;
   };
   export type Unreg = { id: string; name: string; label: string; via: string; cwd: string; busy: boolean; bridge: boolean; started: number | null; accountId: string | null };
   export type Kind = 'wait' | 'run' | 'stop';
   export type Place = 'done' | 'cur' | 'gate' | 'todo';
   export type Entry<T> = { row: T } | { fold: T[] };
   export type Agents = { inflight: Inflight | null; subs: Sub[]; summary: string; oldest: number };
   type Data = Record<string, unknown> | null;
   const MIN = 60e3;
   const two = (n: number) => String(n).padStart(2, '0');
   export const ms = (v: unknown): number => (typeof v === 'number' ? v : typeof v === 'string' ? Date.parse(v) : NaN);
   export const lastOf = (s: LiveSession): number => Math.max(...[ms(s.updated), ms(s.started)].map((t) => (Number.isFinite(t) ? t : 0)));
   export function groupsOf(sessions: LiveSession[]): Record<Kind, LiveSession[]> {
     const g: Record<Kind, LiveSession[]> = { wait: [], run: [], stop: [] };
     for (const s of sessions) {
       if (isWaiting(s)) g.wait.push(s);
       else if (s.state === 'live') g.run.push(s);
       else if (s.state === 'stale') g.stop.push(s);
     }
     return g;
   }
   export function dur(t: number): string {
     const m = Math.max(0, Math.floor(t / MIN));
     if (m < 1) return '不到 1 分';
     if (m < 60) return m + ' 分';
     if (m < 1440) return Math.floor(m / 60) + ' 時 ' + (m % 60) + ' 分';
     return Math.floor(m / 1440) + ' 天 ' + Math.floor((m % 1440) / 60) + ' 時';
   }
   export const clock = (t: number) => { const d = new Date(t); return two(d.getHours()) + ':' + two(d.getMinutes()); };
   const day = (t: number) => { const d = new Date(t); return two(d.getMonth() + 1) + '-' + two(d.getDate()); };
   export const stamp = (t: number, now: number) => (now - t < 864e5 ? clock(t) : day(t) + ' ' + clock(t));
   export function ago(t: number, now: number): string {
     const m = Math.max(0, Math.floor((now - t) / MIN));
     if (m < 2) return '剛剛';
     if (m < 60) return m + ' 分前';
     if (m < 1440) return Math.floor(m / 60) + ' 時前';
     if (m < 10080) return Math.floor(m / 1440) + ' 天前';
     return day(t);
   }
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
   export const byLast = (a: LiveSession, b: LiveSession) => lastOf(b) - lastOf(a);
   export const byGate = (a: LiveSession, b: LiveSession) => ms(a.gateAt) - ms(b.gateAt);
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
   export function acctNames(data: Data): Record<string, string> {
     const p = data?.profiles as { machine?: { values?: Record<string, unknown> } } | undefined;
     const out: Record<string, string> = {};
     for (const pair of String(p?.machine?.values?.['station.accounts'] || '').split(';')) {
       const i = pair.indexOf('=');
       const k = i > 0 ? pair.slice(0, i).trim().toLowerCase() : '';
       if (/^[0-9a-f]{8}$/.test(k)) out[k] = pair.slice(i + 1).trim();
     }
     return out;
   }
   export function accounts(rows: { accountId?: string | null }[]): { id: string; n: number }[] {
     const n = new Map<string, number>();
     for (const r of rows) {
       const id = idOf(r);
       if (id !== 'none') n.set(id, (n.get(id) || 0) + 1);
     }
     return [...n].map(([id, k]) => ({ id, n: k }))
       .sort((a, b) => Number(a.id === 'unknown') - Number(b.id === 'unknown') || b.n - a.n || (a.id < b.id ? -1 : 1));
   }
   /** 在跑的列底下：還沒交回的 stage agent，加上其餘在跑的 subagent；什麼都沒有就 null。 */
   export function agentsOf(s: LiveSession): Agents | null {
     if (s.state !== 'live' || s.unknown) return null;
     const inflight = s.inflight && s.inflight.stage === s.stage ? s.inflight : null;
     const subs = (s.subagents || []).filter((a) => !inflight || a.id !== inflight.agentId);
     if (!inflight && !subs.length) return null;
     const by = new Map<string, number>();
     for (const a of subs) {
       const k = (a.agentType || 'agent').replace(/^[^:]*:/, '');
       by.set(k, (by.get(k) || 0) + 1);
     }
     const top = [...by].sort((a, b) => b[1] - a[1]);
     const parts: string[] = [];
     if (inflight) parts.push('stage agent 1 個');
     if (subs.length) parts.push('subagent ' + subs.length + ' 個：' + top.slice(0, 3).map(([k, n]) => k + ' ' + n).join('、') + (top.length > 3 ? '…' : ''));
     const starts = subs.map((a) => a.startedAt).concat(inflight && inflight.at !== null ? [inflight.at] : []).filter(Number.isFinite);
     return { inflight, subs, summary: parts.join(' · '), oldest: starts.length ? Math.min(...starts) : NaN };
   }
   export const PER = 100;
   export function pageOf(total: number, page: number) {
     const pages = Math.max(1, Math.ceil(total / PER));
     const p = Math.min(Math.max(1, page), pages);
     return { p, pages, from: (p - 1) * PER, to: Math.min(total, p * PER) };
   }
   const VIA: Record<string, string> = { 'claude-desktop': 'Desktop', cli: 'CLI' };
   export function unregOf(data: Data): Unreg[] {
     const list = data && Array.isArray(data.unregistered) ? (data.unregistered as Record<string, unknown>[]) : [];
     return list.map((u) => {
       const cwd = typeof u.cwd === 'string' ? u.cwd : '';
       const name = typeof u.name === 'string' ? u.name : '';
       const ep = typeof u.entrypoint === 'string' ? u.entrypoint : '';
       return {
         id: String(u.id), name, label: name || cwd.split(/[\\/]/).filter(Boolean).pop() || String(u.id), via: VIA[ep] || ep, cwd,
         busy: u.status === 'busy', bridge: Boolean(u.bridge), started: typeof u.started === 'number' ? u.started : null,
         accountId: typeof u.accountId === 'string' ? u.accountId : null,
       };
     }).sort((a, b) => (b.started ?? 0) - (a.started ?? 0));
   }
   export function interceptsOf(data: Data): { n: number | null; error: string | null } {
     const g = (data && typeof data.gates === 'object' && data.gates ? data.gates : {}) as { todayIntercepts?: unknown; interceptsError?: unknown };
     if (typeof g.interceptsError === 'string' && g.interceptsError) return { n: null, error: g.interceptsError };
     return { n: typeof g.todayIntercepts === 'number' && Number.isFinite(g.todayIntercepts) ? g.todayIntercepts : null, error: null };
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

4. Run it and watch it pass.

   ```sh
   cd station-ui && npx vitest run src/lib/live.test.ts
   ```

5. Commit: `git add station-ui/src/lib/live.ts station-ui/src/lib/live.test.ts` then `git commit -m "feat(station-ui): live.ts pure functions for the F2 page"`.

## Task 2: Live.tsx — 四區表格、route、子 agent、折疊、帳號篩選、分頁

**Flows:** F2

**Files:**
- Modify: `station-ui/src/components/Live.tsx` — 新檔，頁元件 `Live`
- Modify: `station-ui/src/components/Live.css` — 新檔，`lv-*` 樣式（從 mockup 的 f2-css.css 取，只留頁面自己的）
- Read: `station-ui/src/lib/live.ts` — Task 1 的函式
- Read: `station-ui/src/lib/route.ts` — A 的 `PageProps`、`hrefOf`
- Read: `station-ui/src/components/BlockState.tsx` — `BlockState`、`Missing`
- Read: `station-ui/src/components/ui/button.tsx` — `Button`、`buttonVariants`
- Read: `station-ui/src/index.css` — A 的 `.sd-scroll` 與 `--sd-ok`、`--sd-muted-ink`
- Read: `.fankeel/build/2026-11-17-station-v2/mockup-F2.html` — 版面與字（檔很大，用 Grep 找 `data-block="live-`）
- Read: `.fankeel/build/task-20261116T163417/scratch/f2-css.css` — mockup 的樣式來源
- Test: `station-ui/src/components/Live.test.tsx`

**Interfaces:**
- Consumes: Task 1 的 `accounts`、`acctNames`、`agentsOf`、`ago`、`byGate`、`byLast`、`clock`、`costOf`、`dur`、`entries`、`groupsOf`、`idOf`、`interceptsOf`、`lastOf`、`ms`、`pageOf`、`places`、`stamp`、`unregOf`、`usdText` 與型別；A 的 `type PageProps`、`hrefOf(page: PageKey, ...parts: string[]): string`
- Produces: `export function Live(props: PageProps): JSX.Element`（索引「頁元件」列）；檔內 `type Ctx = { now; names; badges; pick; setPick; all; act(s, kind, first): ReactNode; after(s, kind): ReactNode }`，Task 3 換掉 `act` 與 `after` 兩個欄位

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test.

   In `station-ui/src/components/Live.test.tsx`, write:

   ```tsx
   import { fireEvent, render } from '@testing-library/react';
   import { describe, expect, it, vi } from 'vitest';
   import { Live } from './Live';
   import type { LiveSession } from '@/lib/live';
   const NOW = new Date(2026, 10, 17, 10, 0).getTime();
   const ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'land'];
   const S = (o: Partial<LiveSession>): LiveSession => ({
     id: 'aaaaaaaa-0001', root: 'F:/r', project: 'fankeel', task: '任務', state: 'live', stage: 'build', route: ROUTE,
     started: NOW - 90 * 60e3, updated: NOW - 5 * 60e3, usd: 1.5, agentUsd: 0.5, ...o,
   });
   const LOAD = { loading: false, hasData: true, error: null, readAt: NOW };
   function draw(sessions: LiveSession[], extra: Record<string, unknown> = {}, load = LOAD) {
     const props = {
       data: { sessions, nonce: 'n1', ...extra }, load, now: NOW, route: { page: 'live' as const, parts: [], query: new URLSearchParams() },
       go: vi.fn(), reload: vi.fn(), openGate: vi.fn(),
     };
     return { ...render(<Live {...props} />), props };
   }
   const rows = (c: HTMLElement, block: string) => [...c.querySelectorAll(`[data-block="${block}"] tr.lv-row`)];
   describe('Live (F2)', () => {
     it('done when: every waiting and running row shows its stage and how long it has been', () => {
       const { container } = draw([S({ id: 'wwwwwwww-1', gateAt: NOW - 14 * 60e3 }), S({ id: 'rrrrrrrr-1' }), S({ id: 'rrrrrrrr-2', task: '第二' })]);
       for (const r of [...rows(container, 'live-wait'), ...rows(container, 'live-run')]) {
         expect(r.querySelector('[data-cell="stage"] [aria-current="step"]')?.textContent).toContain('build');
         expect(r.querySelector('[data-cell="since"]')?.textContent).toMatch(/\d+ (分|時)/);
       }
       expect(rows(container, 'live-run')).toHaveLength(2);
       expect(rows(container, 'live-wait')[0].querySelector('[data-cell="since"]')?.textContent).toContain('14 分');
       expect(container.querySelector('[data-block="live-wait"] [data-at="gate"]')).not.toBeNull();
     });
     it('the waiting row answers on the gate page, the first button solid; there is no 進行中｜全部 switch, only a link to every session', () => {
       const { container } = draw([S({ id: 'wwwwwwww-1', gateAt: NOW - 60e3 }), S({ id: 'wwwwwwww-2', task: 'b', gateAt: NOW - 120e3 })]);
       const open = container.querySelectorAll('[data-action="open-gate"]');
       expect(open[0].getAttribute('href')).toBe('#/s/wwwwwwww-2/gate');
       expect(open[0].className).toContain('bg-primary');
       expect(open[1].className).not.toContain('bg-primary');
       expect(container.querySelector('.subtabs')).toBeNull();
       const all = [...container.querySelectorAll('a')].find((a) => a.textContent?.startsWith('看全部'))!;
       expect(all.getAttribute('href')).toBe('#/sessions');
       expect(all.textContent).toContain('2 個 session');
     });
     it('subagents fold under their row, closed until opened', () => {
       const sub = { id: 'y', agentType: 'fankeel:fankeel-reviewer', description: '審 Task 2', model: 'sonnet', ranModel: null, effort: null, startedAt: NOW - 60e3 };
       const { container } = draw([S({ subagents: [sub] })]);
       const box = container.querySelector('[data-block="live-run"] details.lv-agents') as HTMLDetailsElement;
       expect(box.open).toBe(false);
       expect(box.querySelector('summary')?.textContent).toContain('subagent 1 個：fankeel-reviewer 1');
     });
     it('two unnamed rows fold into one, opened by its button', () => {
       const { container } = draw([S({ id: 'u1', task: null }), S({ id: 'u2', task: null })]);
       const btn = container.querySelector('.lv-fold-btn')!;
       expect(btn.textContent).toContain('2 個未命名');
       expect(container.querySelector('.lv-fold-rows')!.hasAttribute('hidden')).toBe(true);
       fireEvent.click(btn);
       expect(btn.getAttribute('aria-expanded')).toBe('true');
       expect(container.querySelector('.lv-fold-rows')!.hasAttribute('hidden')).toBe(false);
     });
     it('with two accounts open the filter shows, and a pick keeps only that account', () => {
       const { container } = draw([S({ id: 'a1', task: 'A', accountId: 'aaaaaaaa-x' }), S({ id: 'b1', task: 'B', accountId: 'bbbbbbbb-y' })]);
       fireEvent.click(container.querySelector('[data-acct-pick="bbbbbbbb"]')!);
       expect(rows(container, 'live-run').map((r) => r.querySelector('.lv-task-t')?.textContent)).toEqual(['B']);
       expect(container.querySelector('[data-acct-pick="bbbbbbbb"]')!.getAttribute('aria-pressed')).toBe('true');
     });
     it('a wait mark jumps to the row it waits on without touching the hash', () => {
       const spy = vi.spyOn(Element.prototype, 'scrollIntoView');
       const { container } = draw([
         S({ id: 'aaaaaaaa-1', task: 'A', waitFor: { session: 'bbbbbbbb-1', task: 'B', why: '等 plan', since: NOW - 60e3 } }),
         S({ id: 'bbbbbbbb-1', task: 'B', waitedBy: 1 }),
       ]);
       fireEvent.click(container.querySelector('[data-action="jump-waited"]')!);
       expect(spy).toHaveBeenCalled();
       expect(document.activeElement?.textContent).toBe('B');
       expect(location.hash).toBe('');
     });
     it('before the first read the sections draw their loading state', () => {
       const { container } = draw([], {}, { loading: true, hasData: false, error: null, readAt: null as unknown as number });
       expect(container.querySelectorAll('[data-state="loading"]').length).toBeGreaterThanOrEqual(3);
     });
   });
   ```

2. Run it and watch it fail.

   ```sh
   cd station-ui && npx vitest run src/components/Live.test.tsx
   ```

   Expected: fails because `station-ui/src/components/Live.tsx` does not exist yet.

3. Write the stylesheet.

   In `station-ui/src/components/Live.css`, write:

   ```css
   /* station-ui/src/components/Live.css — F2 進行中頁自己的樣式（mockup f2-css.css）；.sd-scroll 與 token 在 index.css。 */
   .lv-page { display: flex; flex-direction: column; gap: 48px; max-inline-size: 88rem; }
   .lv-head-in, .lv-sec { display: flex; flex-direction: column; gap: 16px; min-inline-size: 0; }
   .lv-top { display: flex; align-items: flex-end; gap: 32px; }
   .lv-top-title { display: flex; flex-direction: column; gap: 8px; flex: 1; min-inline-size: 0; }
   .lv-strong { color: var(--foreground); font-weight: 600; }
   .lv-ic { inline-size: 14px; block-size: 14px; flex-shrink: 0; }
   .lv-filter, .lv-sec-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
   .lv-filter-l, .lv-sec-note, .lv-seg-n, .lv-sub, .lv-init, .lv-route-n { font-size: 12px; color: var(--muted-foreground); }
   .lv-seg button { display: inline-flex; align-items: center; gap: 4px; min-block-size: 32px; padding-inline: 8px; font-size: 13px; transition: background-color 150ms ease-out; }
   .lv-seg button + button { border-inline-start: 1px solid var(--border); }
   .lv-seg button:hover { background: color-mix(in oklch, var(--muted) 60%, transparent); }
   .lv-seg button:active, .lv-seg button[aria-pressed="true"] { background: var(--muted); }
   .lv-seg button[aria-pressed="true"] { font-weight: 600; text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 6px; }
   .lv-seg button:focus-visible { outline: 2px solid var(--ring); outline-offset: -2px; }
   .lv-seg button[aria-pressed="true"] .lv-seg-n, .lv-seg button:hover .lv-seg-n { color: var(--sd-muted-ink); }
   .lv-n { font-size: 12px; line-height: 20px; padding-inline: 8px; border-radius: 4px; background: var(--muted); }
   .lv-n-wait { background: var(--primary); color: var(--primary-foreground); font-weight: 500; }
   .lv-ok, .lv-rc, .lv-busy[data-busy="1"] { color: var(--sd-ok); }
   .lv-ok, .lv-acct, .lv-rc { display: inline-flex; align-items: center; gap: 4px; }
   .lv-intercepts { margin-inline-start: auto; display: inline-flex; align-items: baseline; gap: 8px; font-size: 13px; }
   .lv-intercepts b { font-size: 16px; font-weight: 600; }
   .lv-sk-n { display: inline-block; inline-size: 32px; block-size: 16px; }
   .lv-table { table-layout: fixed; }
   .lv-col-stage { width: 26rem; }
   .lv-col-time, .lv-col-act { width: 7rem; }
   .lv-col-cost { width: 8rem; }
   .lv-table th { text-align: start; font-weight: 500; font-size: 12px; color: var(--muted-foreground); padding-block: 8px; }
   .lv-table > tbody > tr > td { vertical-align: top; padding-block: 8px; border-block-start: 1px solid var(--border); }
   .lv-table > tbody > .lv-row > td { padding-block: 16px; }
   .lv-table > tbody > .lv-under > td { border-block-start: 0; padding-block: 0 16px; }
   .lv-task, .lv-under-in { display: flex; flex-direction: column; gap: 4px; min-inline-size: 0; }
   .lv-under-in { gap: 8px; padding-inline-start: 24px; }
   .lv-task-t { display: inline-flex; min-block-size: 24px; font-size: 14px; font-weight: 500; overflow-wrap: anywhere; }
   a.lv-task-t:hover, .lv-fold-btn:hover { text-decoration: underline; text-underline-offset: 4px; }
   .lv-un { color: var(--muted-foreground); font-weight: 400; }
   .lv-meta, .lv-mark { margin: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; font-size: 12px; color: var(--muted-foreground); }
   .lv-mark { font-size: 13px; color: inherit; }
   .lv-sub { display: block; }
   .lv-c-act { text-align: end; }
   .lv-route { display: flex; align-items: baseline; gap: 8px; min-inline-size: 0; }
   .lv-route-n { flex-shrink: 0; }
   .lv-route-n b { color: var(--foreground); font-weight: 600; }
   .lv-st-list { display: flex; flex-wrap: wrap; gap: 0 8px; margin: 0; padding: 0; list-style: none; }
   .lv-st { display: inline-flex; align-items: center; gap: 4px; font-family: var(--font-mono); font-size: 12px; line-height: 24px; color: var(--muted-foreground); }
   .lv-st-mark { inline-size: 8px; block-size: 8px; border-radius: 999px; border: 1.5px solid currentColor; box-sizing: border-box; }
   .lv-st[data-at="done"] .lv-st-mark, .lv-st[data-at="gate"] .lv-st-mark { background: currentColor; }
   .lv-st[data-at="cur"] { color: var(--foreground); font-weight: 600; }
   .lv-st[data-at="cur"] .lv-st-mark { background: var(--foreground); box-shadow: 0 0 0 3px color-mix(in oklch, var(--foreground) 20%, transparent); }
   .lv-st[data-at="gate"] { color: var(--primary-foreground); background: var(--primary); border-radius: 4px; padding-inline: 4px; font-weight: 600; }
   .lv-agents-sum, .lv-fold-btn { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 8px; min-block-size: 32px; font-size: 13px; cursor: pointer; list-style: none; }
   .lv-fold-btn { font-size: 14px; font-weight: 500; }
   .lv-agents-sum::-webkit-details-marker { display: none; }
   .lv-chev { transition: transform 150ms ease-out; }
   .lv-agents[open] .lv-chev, .lv-fold-btn[aria-expanded="true"] .lv-chev { transform: rotate(90deg); }
   .lv-agent-table { table-layout: fixed; font-size: 12px; }
   .lv-c-desc { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
   .lv-fold-rows .lv-c-task { padding-inline-start: 32px; }
   .lv-textbtn { min-block-size: 24px; margin-inline-start: 8px; color: var(--primary); text-decoration: underline; text-underline-offset: 4px; cursor: pointer; }
   @media (max-width: 1279px) { .lv-col-stage { width: 20rem; } .lv-col-time, .lv-col-act { width: 6rem; } }
   @media (max-width: 899px) { .lv-top { flex-direction: column; align-items: flex-start; gap: 8px; } .lv-table { min-inline-size: 48rem; } }
   ```

4. Write the component.

   In `station-ui/src/components/Live.tsx`, write:

   ```tsx
   // station-ui/src/components/Live.tsx — 進行中（F2，mockup-F2.html）：等你回答、正在跑、可能停了、未登記四區，欄位相同的表。
   // 從 assets/station/live-page.js 搬來，照 mockups.md 的偏離：拿掉「進行中｜全部」子分頁，改成「看全部 N 個 session」；
   // hover 預覽改成一直顯示在列上；子 agent 收在每列底下可展開；清除被拒時才給「強制清除」（Task 3）。
   import { useState } from 'react';
   import type { MouseEvent, ReactNode } from 'react';
   import { ArrowRight, Check, ChevronRight, CircleAlert, Hourglass, Smartphone, User } from 'lucide-react';
   import { BlockState, Missing } from '@/components/BlockState';
   import { buttonVariants } from '@/components/ui/button';
   import { hrefOf } from '@/lib/route';
   import type { PageProps } from '@/lib/route';
   import { accounts, acctNames, agentsOf, ago, byGate, byLast, clock, costOf, dur, entries, groupsOf, idOf, interceptsOf, lastOf, ms, pageOf, places, stamp, unregOf, usdText } from '@/lib/live';
   import type { Kind, LiveSession, Unreg } from '@/lib/live';
   import './Live.css';
   const TITLE = { wait: '等你回答', run: '正在跑', stop: '可能停了', unreg: '未登記' } as const;
   const EMPTY = { wait: '沒有 gate 在等你。有 session 停在關卡時，它會排在這一區最上面，按「去回答」直接到那一題。',
     run: '沒有 session 在跑。在任何專案打 /fankeel 開一個任務，3 秒內就會出現在這裡。', stop: '沒有看起來停了的 session。', unreg: '沒有未登記的 session。' } as const;
   const WORD = { done: '走完', cur: '目前', gate: '停在關卡', todo: '還沒到' } as const;
   const NOTE = { wait: '等最久的排最上面', run: '依最後動靜排', stop: '還登記著，卻一陣子沒有動靜；確定不再用就清除' } as const;
   type Ctx = {
     now: number; names: Record<string, string>; badges: boolean; pick: string; setPick(id: string): void; all: LiveSession[];
     act(s: LiveSession, kind: Kind, first: boolean): ReactNode; after(s: LiveSession, kind: Kind): ReactNode;
   };
   const id8 = (id: string) => id.slice(0, 8);
   const nameOf = (s: LiveSession) => s.task || id8(s.id);
   // 「等」記號的連結：捲到那一列並把焦點放在它的任務，不碰 location.hash（#row-… 不是路由）。
   function jump(e: MouseEvent<HTMLAnchorElement>) {
     e.preventDefault();
     const base = (e.currentTarget.getAttribute('href') || '').slice(1);
     const row = (['run', 'wait', 'stop'] as const).map((k) => document.getElementById(base + '-' + k)).find(Boolean);
     if (!row) return;
     row.scrollIntoView({ block: 'center' });
     row.querySelector<HTMLElement>('.lv-task-t')?.focus({ preventScroll: true });
   }
   function Route({ s, gate }: { s: LiveSession; gate: boolean }) {
     const p = places(s.route, s.stage, gate);
     if (!p || !s.route) return <span className="lv-init">初始化中，還沒有路線</span>;
     const at = p.findIndex((x) => x === 'cur' || x === 'gate');
     return (
       <div className="lv-route">
         <span className="lv-route-n tabular-nums" aria-hidden="true"><b>{at + 1}</b>/{p.length}</span>
         <ol className="lv-st-list" aria-label={`route 第 ${at + 1} 站，共 ${p.length} 站`}>
           {s.route.map((name, i) => <li key={i} className="lv-st" data-at={p[i]} aria-current={i === at ? 'step' : undefined}><span className="lv-st-mark" aria-hidden="true" />{name}<span className="sr-only">（{WORD[p[i]]}）</span></li>)}
         </ol>
       </div>
     );
   }
   function Acct({ x, names }: { x: { accountId?: string | null }; names: Record<string, string> }) {
     const id = idOf(x);
     if (id === 'none') return null;
     if (id === 'unknown') return <span className="lv-acct" title="讀不到這個 session 的帳號：它的設定目錄沒有 .claude.json，或裡面沒有 oauthAccount"><CircleAlert className="lv-ic" aria-hidden="true" />帳號不明</span>;
     const name = names[id];
     return <span className="lv-acct" title={name ? `帳號：${name}（${id}）` : `帳號 ${id}；可用 profile 的 station.accounts 取名`}><User className="lv-ic" aria-hidden="true" />{name ? <span dir="auto">{name}</span> : <code className="font-mono">{id}</code>}</span>;
   }
   const Rc = ({ on }: { on?: boolean }) =>
     on ? <span className="lv-rc" title="Remote Control 連著"><Smartphone className="lv-ic" aria-hidden="true" />Remote Control</span> : null;
   function Cost({ s }: { s: LiveSession }) {
     const k = costOf(s);
     if (!k) return <span title="還沒算出花費：這個 session 的 transcript 還沒讀到模型"><Missing /></span>;
     return <>{usdText(k.all)}{k.agents > 0 && <span className="lv-sub">主 {usdText(k.main)} · 派工 {usdText(k.agents)}</span>}</>;
   }
   function Row({ s, kind, first, c }: { s: LiveSession; kind: Kind; first: boolean; c: Ctx }) {
     const since = kind === 'wait' ? ms(s.gateAt) : ms(s.started);
     const st = ms(s.started);
     return (
       <>
         <tr className="lv-row" data-row={s.id} id={`row-${id8(s.id)}-${kind}`}>
           <td className="lv-c-task">
             <div className="lv-task">
               <a className="lv-task-t" dir="auto" href={hrefOf('session', s.id)}>{s.task || <span className="lv-un">未命名 · {Number.isFinite(st) ? stamp(st, c.now) : '—'} 開始</span>}</a>
               <p className="lv-meta">{s.project && <span dir="auto" className="rounded-sm bg-muted px-2" title={s.project}>{s.project}</span>}<code className="font-mono">{id8(s.id)}</code>
                 {s.model && <span>{s.model}{s.effort ? ' · ' + s.effort : ''}</span>}{c.badges && <Acct x={s} names={c.names} />}<Rc on={s.bridge} /></p>
             </div>
           </td>
           <td className="lv-c-stage" data-cell="stage"><Route s={s} gate={kind === 'wait'} /></td>
           <td className="text-end tabular-nums" data-cell="since">{Number.isFinite(since) ? <>{dur(c.now - since)}<span className="lv-sub">{stamp(since, c.now)} {kind === 'wait' ? '起' : '開始'}</span></> : <Missing />}</td>
           <td className="text-end tabular-nums">{ago(lastOf(s), c.now)}</td>
           <td className="text-end tabular-nums"><Cost s={s} /></td>
           <td className="lv-c-act">{c.act(s, kind, first)}</td>
         </tr>
         {c.after(s, kind)}
       </>
     );
   }
   function Under({ s, c }: { s: LiveSession; c: Ctx }) {
     const ag = agentsOf(s);
     const w = s.waitFor;
     const waiters = s.waitedBy ? c.all.filter((x) => x.waitFor?.session === s.id) : [];
     if (!ag && !w && !s.waitedBy) return null;
     const at = w ? ms(w.since) : NaN;
     return (
       <tr className="lv-under">
         <td colSpan={6}>
           <div className="lv-under-in">
             {w && (
               <p className="lv-mark"><Hourglass className="lv-ic" aria-hidden="true" /><b>等</b>
                 <a className="text-primary underline-offset-4 hover:underline" href={`#row-${id8(w.session)}`} data-action="jump-waited" onClick={jump}>{w.task || id8(w.session)}</a>
                 <span className="text-muted-foreground">（{[w.why, Number.isFinite(at) ? clock(at) + ' 起' : ''].filter(Boolean).join('，')}）</span>
               </p>
             )}
             {s.waitedBy ? (
               <p className="lv-mark"><User className="lv-ic" aria-hidden="true" /><b>有 {s.waitedBy} 個 session 在等它</b>
                 {waiters.slice(0, 2).map((x) => <a key={x.id} className="text-primary underline-offset-4 hover:underline" href={`#row-${id8(x.id)}`} data-action="jump-waited" onClick={jump}>{nameOf(x)}</a>)}
                 {waiters.length > 2 && <span className="text-muted-foreground">另 {waiters.length - 2} 個</span>}</p>
             ) : null}
             {ag && (
               <details className="lv-agents">
                 <summary className="lv-agents-sum">
                   <ChevronRight className="lv-ic lv-chev" aria-hidden="true" /><b>現在在跑</b><span>{ag.summary}</span>
                   {Number.isFinite(ag.oldest) && <span className="tabular-nums text-muted-foreground">最久 {dur(c.now - ag.oldest)}</span>}
                 </summary>
                 <div className="sd-scroll">
                   <table className="lv-agent-table w-full">
                     <caption className="sr-only">「{nameOf(s)}」裡現在在跑的 agent</caption>
                     <thead><tr><th scope="col">agent</th><th scope="col">模型</th><th scope="col">在做</th><th scope="col" className="text-end">已跑</th></tr></thead>
                     <tbody>
                       {ag.inflight && (
                         <tr><td><code className="font-mono">stage agent</code></td><td>{ag.inflight.stage}</td>
                           <td className="text-muted-foreground">{ag.inflight.at !== null ? clock(ag.inflight.at) + ' 送出，還沒交回' : '還沒交回'}</td>
                           <td className="text-end tabular-nums">{ag.inflight.at !== null ? dur(c.now - ag.inflight.at) : <Missing />}</td></tr>
                       )}
                       {ag.subs.map((a) => (
                         <tr key={a.id}>
                           <td><code className="font-mono" title={a.agentType || 'agent'}>{a.agentType || 'agent'}</code></td>
                           <td className="whitespace-nowrap">{a.ranModel || a.model || <Missing />}{a.effort ? ' · ' + a.effort : ''}</td>
                           <td className="lv-c-desc" dir="auto" title={a.description}>{a.description}</td>
                           <td className="text-end tabular-nums">{dur(c.now - a.startedAt)}</td>
                         </tr>
                       ))}
                     </tbody>
                   </table>
                 </div>
               </details>
             )}
           </div>
         </td>
       </tr>
     );
   }
   function Fold({ un, kind, c }: { un: LiveSession[]; kind: Kind; c: Ctx }) {
     const [open, setOpen] = useState(false);
     const sum = un.reduce((n, s) => n + (costOf(s)?.all ?? 0), 0);
     const projects = new Set(un.map((s) => s.project || ''));
     return (
       <>
         <tbody>
           <tr className="lv-row lv-fold">
             <td className="lv-c-task">
               <button type="button" className="lv-fold-btn" aria-expanded={open} aria-controls={'un-' + kind} onClick={() => setOpen(!open)}>
                 <ChevronRight className="lv-ic lv-chev" aria-hidden="true" /><span><span className="tabular-nums">{un.length}</span> 個未命名</span>
               </button>
               <p className="lv-meta">{projects.size === 1 ? <span dir="auto" className="rounded-sm bg-muted px-2">{un[0].project}</span> : <span>{projects.size} 個專案</span>}<span>沒有任務名的 session，多半是 eval 或沒打 /fankeel 就結束的</span></p>
             </td>
             <td className="lv-c-stage"><span className="lv-init">多半在初始化中</span></td><td />
             <td className="text-end tabular-nums">{ago(lastOf(un[0]), c.now)}</td><td className="text-end tabular-nums">{usdText(sum)}<span className="lv-sub">合計</span></td><td />
           </tr></tbody>
         <tbody id={'un-' + kind} className="lv-fold-rows" hidden={!open}>{un.map((s) => <Row key={s.id} s={s} kind={kind} first={false} c={c} />)}</tbody>
       </>
     );
   }
   function Table({ list, kind, c }: { list: LiveSession[]; kind: Kind; c: Ctx }) {
     const [page, setPage] = useState(1);
     const ents = entries(list, kind === 'wait' ? byGate : byLast);
     const pg = pageOf(ents.length, page);
     const btn = buttonVariants({ variant: 'outline', size: 'sm' });
     return (
       <>
         <div className="sd-scroll">
           <table className="lv-table w-full text-sm">
             <caption className="sr-only">{TITLE[kind]}，依最後動靜排</caption>
             <colgroup><col /><col className="lv-col-stage" /><col className="lv-col-time" /><col className="lv-col-time" /><col className="lv-col-cost" /><col className="lv-col-act" /></colgroup>
             <thead><tr><th scope="col">任務</th><th scope="col">stage</th><th scope="col" className="text-end">{kind === 'wait' ? '已等' : '經過'}</th>
               <th scope="col" className="text-end">最後動靜</th><th scope="col" className="text-end">花費</th><th scope="col"><span className="sr-only">動作</span></th></tr></thead>
             {ents.length === 0 && (
               <tbody><tr><td colSpan={6} className="text-muted-foreground">
                 {c.pick ? <>這個帳號在這一區沒有 session。<button type="button" className="lv-textbtn" onClick={() => c.setPick('')}>看全部帳號</button></> : EMPTY[kind]}
               </td></tr></tbody>
             )}
             {ents.slice(pg.from, pg.to).map((e, i) =>
               'fold' in e ? <Fold key="fold" un={e.fold} kind={kind} c={c} />
                 : <tbody key={e.row.id}><Row s={e.row} kind={kind} first={pg.p === 1 && i === 0} c={c} /></tbody>,
             )}
           </table>
         </div>
         {pg.pages > 1 && (
           <nav className="flex flex-wrap items-center gap-2" aria-label={TITLE[kind] + '的分頁'}>
             <span className="text-sm text-muted-foreground">第 <span className="tabular-nums">{pg.from + 1}–{pg.to}</span> 列，共 <span className="tabular-nums">{ents.length}</span> 列（未命名的算一列）</span>
             <button type="button" className={btn} data-action={kind + '-page'} disabled={pg.p === 1} onClick={() => setPage(pg.p - 1)}>上一頁</button>
             <span className="text-sm tabular-nums">第 {pg.p} / {pg.pages} 頁</span>
             <button type="button" className={btn} data-action={kind + '-page'} disabled={pg.p === pg.pages} onClick={() => setPage(pg.p + 1)}>下一頁</button>
           </nav>
         )}
       </>
     );
   }
   function Head({ kind, n, children }: { kind: Kind | 'unreg'; n: number; children?: ReactNode }) {
     return <div className="lv-sec-head"><h2 className="text-base font-semibold" id={'h-' + kind}>{TITLE[kind]}</h2><span className={'lv-n tabular-nums' + (kind === 'wait' && n ? ' lv-n-wait' : '')}>{n}</span>{children}</div>;
   }
   function Intercepts({ data }: { data: PageProps['data'] }) {
     const ic = interceptsOf(data);
     const at = { className: 'lv-intercepts', 'data-block': 'today-intercepts' };
     if (ic.error) return <span {...at} data-state="error" role="alert">今天的攔截日誌讀不到：{ic.error}；數字先不顯示，下一次讀取會再試。</span>;
     if (ic.n === null) return <span {...at} data-state="loading"><span className="text-muted-foreground">今日攔截讀取中</span><span className="lv-sk-n rounded-sm bg-muted motion-safe:animate-pulse" /></span>;
     return <span {...at} data-state="count"><span className="text-muted-foreground" title="今天 gate 被 profile 預答或擋下的次數">今日攔截</span><b className="tabular-nums">{ic.n.toLocaleString('en-US')}</b></span>;
   }
   function UnregTable({ list, c }: { list: Unreg[]; c: Ctx }) {
     if (!list.length) return <p className="text-sm text-muted-foreground">{c.pick ? '這個帳號沒有未登記的 session。' : EMPTY.unreg}</p>;
     return (
       <div className="sd-scroll">
         <table className="lv-table w-full text-sm">
           <caption className="sr-only">未登記：還開著、fankeel 沒在追的 session</caption>
           <colgroup><col /><col className="lv-col-stage" /><col className="lv-col-time" /><col className="lv-col-time" /><col className="lv-col-cost" /></colgroup>
           <thead><tr><th scope="col">session</th><th scope="col">資料夾</th><th scope="col" className="text-end">經過</th><th scope="col" className="text-end">狀態</th><th scope="col" className="text-end">開在</th></tr></thead>
           <tbody>
             {list.map((u) => (
               <tr key={u.id} className="lv-row">
                 <td className="lv-c-task">
                   <div className="lv-task">
                     <span className={'lv-task-t' + (u.name ? '' : ' lv-un')} dir="auto">{u.label}</span>
                     <p className="lv-meta"><code className="font-mono">{id8(u.id)}</code>{c.badges && <Acct x={u} names={c.names} />}<Rc on={u.bridge} /></p>
                   </div>
                 </td>
                 <td><code className="font-mono break-all" title={u.cwd}>{u.cwd}</code></td>
                 <td className="text-end tabular-nums">{u.started !== null ? <>{dur(c.now - u.started)}<span className="lv-sub">{stamp(u.started, c.now)} 開始</span></> : <Missing />}</td>
                 <td className="text-end"><span className="lv-busy" data-busy={u.busy ? 1 : 0}>{u.busy ? '忙碌' : '閒置'}</span></td>
                 <td className="text-end">{u.via || <Missing />}</td>
               </tr>
             ))}
           </tbody>
         </table>
       </div>
     );
   }
   export function Live({ data, load, now }: PageProps) {
     const [pick, setPick] = useState('');
     const sessions = (data?.sessions ?? []) as LiveSession[];
     const g = groupsOf(sessions);
     const un = unregOf(data);
     const open = [...g.wait, ...g.run, ...g.stop, ...un];
     const badges = open.some((x) => x.accountId);
     const acc = badges ? accounts(open) : [];
     const cur = acc.length >= 2 && acc.some((a) => a.id === pick) ? pick : '';
     const keep = <T extends { accountId?: string | null }>(x: T) => !cur || idOf(x) === cur;
     const [w, r, s, u] = [g.wait.filter(keep), g.run.filter(keep), g.stop.filter(keep), un.filter(keep)];
     const names = acctNames(data);
     const c: Ctx = {
       now, names, badges, pick: cur, setPick, all: sessions,
       act: (x, kind, first) =>
         kind === 'wait' ? (
           <a href={hrefOf('gate', x.id)} data-action="open-gate" className={buttonVariants({ variant: first ? 'default' : 'outline', size: 'sm' })}>
             去回答<span className="sr-only">「{nameOf(x)}」的關卡</span>
           </a>
         ) : null,
       after: (x, kind) => (kind === 'run' ? <Under s={x} c={c} /> : null),
     };
     const total = open.length;
     return (
       <div className="lv-page" data-block="live-page">
         <div className="lv-head-in" data-block="live-head">
           <nav aria-label="位置" className="flex items-center gap-1 text-sm text-muted-foreground">
             <a className="inline-flex min-h-6 items-center hover:underline" href={hrefOf('sessions')}>Sessions</a>
             <ChevronRight className="lv-ic" aria-hidden="true" /><span aria-current="page">進行中</span>
           </nav>
           <div className="lv-top">
             <div className="lv-top-title">
               <h1 className="text-xl font-semibold">進行中</h1>
               <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                 <span><b className="lv-strong tabular-nums">{w.length + r.length + s.length + u.length}</b> 個開著</span>
                 <span>等你 <span className="tabular-nums">{w.length}</span></span>
                 <span>在跑 <span className="tabular-nums">{r.length}</span></span>
                 <span>可能停了 <span className="tabular-nums">{s.length}</span></span>
                 {u.length > 0 && <span>未登記 <span className="tabular-nums">{u.length}</span></span>}
                 <span>資料時間 <span className="tabular-nums">{clock(now)}</span></span>
               </p>
             </div>
             <a className="inline-flex min-h-6 shrink-0 items-center gap-1 text-sm text-primary underline-offset-4 hover:underline" href={hrefOf('sessions')}>
               看全部 <span className="tabular-nums">{sessions.length.toLocaleString('en-US')}</span> 個 session<ArrowRight className="lv-ic" aria-hidden="true" />
             </a>
           </div>
           {acc.length >= 2 && (
             <div className="lv-filter" data-block="live-account-filter">
               <span className="lv-filter-l" id="acct-l">帳號</span>
               <div role="group" aria-labelledby="acct-l" className="lv-seg flex flex-wrap rounded-md border">
                 <button type="button" data-acct-pick="" aria-pressed={!cur} onClick={() => setPick('')}>全部 <span className="lv-seg-n tabular-nums">{total}</span></button>
                 {acc.map((a) => (
                   <button key={a.id} type="button" data-acct-pick={a.id} aria-pressed={cur === a.id} onClick={() => setPick(a.id)}>
                     {a.id === 'unknown' ? <><CircleAlert className="lv-ic" aria-hidden="true" />帳號不明</>
                       : <><User className="lv-ic" aria-hidden="true" />{names[a.id] ? <span dir="auto">{names[a.id]}</span> : <code className="font-mono">{a.id}</code>}</>}
                     <span className="lv-seg-n tabular-nums">{a.n}</span>
                   </button>
                 ))}
               </div>
             </div>
           )}
         </div>
         <section className="lv-sec" data-block="live-wait" aria-labelledby="h-wait">
           <Head kind="wait" n={w.length}>
             {w.length ? <span className="lv-sec-note text-muted-foreground">{NOTE.wait}</span>
               : load.hasData && <span className="lv-ok" role="status"><Check className="lv-ic" aria-hidden="true" />沒有 gate 在等你</span>}
             <Intercepts data={data} />
           </Head>
           <BlockState load={load} empty={false} emptyText={EMPTY.wait}>{w.length > 0 && <Table list={w} kind="wait" c={c} />}</BlockState>
         </section>
         {(['run', 'stop'] as const).map((kind) => (
           <section key={kind} className="lv-sec" data-block={'live-' + kind} aria-labelledby={'h-' + kind}>
             <Head kind={kind} n={(kind === 'run' ? r : s).length}><span className="lv-sec-note text-muted-foreground">{NOTE[kind]}</span></Head>
             <BlockState load={load} empty={false} emptyText={EMPTY[kind]}><Table list={kind === 'run' ? r : s} kind={kind} c={c} /></BlockState>
           </section>
         ))}
         {un.length > 0 && (
           <section className="lv-sec" data-block="live-unreg" aria-labelledby="h-unreg">
             <Head kind="unreg" n={u.length}><span className="lv-sec-note text-muted-foreground">還開著、fankeel 沒在追：沒打過 /fankeel，或 fankeel 已結束但 Remote Control 還連著</span></Head>
             <UnregTable list={u} c={c} />
           </section>
         )}
       </div>
     );
   }
   ```

5. Run it and watch it pass, then the type check.

   ```sh
   cd station-ui && npx vitest run src/components/Live.test.tsx && npm run check
   ```

6. Commit: `git add station-ui/src/components/Live.tsx station-ui/src/components/Live.css station-ui/src/components/Live.test.tsx` then `git commit -m "feat(station-ui): F2 live page in React"`.

## Task 3: 清除與強制清除 — POST /clear 的 JSON 回應

**Flows:** F2

**Files:**
- Modify: `station-ui/src/components/Live.tsx` — `useClear`、`ClearCell`、`Refused`，換掉 `Ctx` 的 `act` 與 `after`，可能停了一區濾掉剛清掉的列，多一行 `role="status"`
- Read: `station-ui/src/lib/fetch.ts` — A 的 `postForm`、`Got<T>`
- Read: `station-ui/src/lib/live.ts` — Task 1 的 `whyOf`
- Read: `assets/station/list-page.js` — 舊 `/clear` 表單欄位（`:251-264`）
- Read: `scripts/station.js` — 舊 `/clear` 的拒絕條件（`:1237-1256`）；JSON 形狀以索引「JSON 端點」列為準
- Test: `station-ui/src/components/Live.test.tsx`

**Interfaces:**
- Consumes: `postForm(url: string, fields: Record<string, string>, fetchImpl?: typeof fetch): Promise<Got<string>>`、`type Got<T> = { ok: true; data: T } | { ok: false; status: number; why: string }`（A，`@/lib/fetch`）；`whyOf(text: string): string`（Task 1）；`PageProps.reload()`、`PageProps.data.nonce`（A）；`POST /clear` 帶 `Accept: application/json`：`200 {"ok":true}`、`409 {"ok":false,"why":"<reason>"}`（X）
- Produces: none（頁內行為；`Live` 的簽名不變）

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test.

   In `station-ui/src/components/Live.test.tsx`, add after the imports:

   ```tsx
   import { act, waitFor } from '@testing-library/react';
   import { postForm } from '@/lib/fetch';
   vi.mock('@/lib/fetch', () => ({ postForm: vi.fn() }));
   const post = vi.mocked(postForm);
   ```

   and at the end of `station-ui/src/components/Live.test.tsx`:

   ```tsx
   describe('Live clear (F2)', () => {
     const STALE = S({ id: 'ssssssss-1', task: '舊任務', state: 'stale', root: 'F:/r' });
     it('clear posts the row, then the row is gone, the status says so and the page reloads', async () => {
       post.mockResolvedValueOnce({ ok: true, data: '{"ok":true}' });
       const { container, props } = draw([STALE]);
       await act(async () => { fireEvent.click(container.querySelector('[data-action="clear"]')!); });
       expect(post).toHaveBeenCalledWith('/clear', { root: 'F:/r', id: 'ssssssss-1', nonce: 'n1' });
       await waitFor(() => expect(rows(container, 'live-stop')).toHaveLength(0));
       expect(container.querySelector('[data-clear-said]')?.textContent).toContain('已清除「舊任務」');
       expect(props.reload).toHaveBeenCalled();
     });
     it('a refusal says why and offers 強制清除, which posts force=1', async () => {
       post.mockResolvedValueOnce({ ok: false, status: 409, why: '{"ok":false,"why":"not cleared: recent (last seen 3m ago; tick force)"}' });
       const { container } = draw([STALE]);
       await act(async () => { fireEvent.click(container.querySelector('[data-action="clear"]')!); });
       const alert = await waitFor(() => container.querySelector('[data-block="live-stop"] [role="alert"]')!);
       expect(alert.textContent).toContain('not cleared: recent');
       expect(rows(container, 'live-stop')).toHaveLength(1);
       post.mockResolvedValueOnce({ ok: true, data: '{"ok":true}' });
       await act(async () => { fireEvent.click(container.querySelector('[data-action="clear-force"]')!); });
       expect(post).toHaveBeenLastCalledWith('/clear', { root: 'F:/r', id: 'ssssssss-1', nonce: 'n1', force: '1' });
       await waitFor(() => expect(rows(container, 'live-stop')).toHaveLength(0));
     });
     it('a lost station says so and offers no force', async () => {
       post.mockResolvedValueOnce({ ok: false, status: 0, why: 'network' });
       const { container } = draw([STALE]);
       await act(async () => { fireEvent.click(container.querySelector('[data-action="clear"]')!); });
       const alert = await waitFor(() => container.querySelector('[data-block="live-stop"] [role="alert"]')!);
       expect(alert.textContent).toContain('連不上 station serve');
       expect(container.querySelector('[data-action="clear-force"]')).toBeNull();
     });
   });
   ```

2. Run it and watch it fail.

   ```sh
   cd station-ui && npx vitest run src/components/Live.test.tsx
   ```

   Expected: the three `Live clear (F2)` tests fail (there is no `[data-action="clear"]`); the Task 2 tests still pass.

3. Write the implementation.

   In `station-ui/src/components/Live.tsx`, add `Trash2` to the `lucide-react` import, change the button import to `import { Button, buttonVariants } from '@/components/ui/button';`, add the line `import { postForm } from '@/lib/fetch';` under it, and add `whyOf` to the names it imports from `station-ui/src/lib/live.ts`. Then, in `station-ui/src/components/Live.tsx`, above `export function Live`, add:

   ```tsx
   type Refusal = { why: string; force: boolean };
   // 清除：按下就 busy；成功就把列拿掉、念一句、叫頁面重讀；409 說原因並給「強制清除」（這只拿掉登記，不會關掉程序）。
   function useClear(nonce: string, reload: () => void) {
     const [busy, setBusy] = useState<Record<string, 'clear' | 'force'>>({});
     const [gone, setGone] = useState<Set<string>>(() => new Set());
     const [refused, setRefused] = useState<Record<string, Refusal>>({});
     const [said, setSaid] = useState('');
     const drop = <T,>(m: Record<string, T>, id: string) => Object.fromEntries(Object.entries(m).filter(([k]) => k !== id));
     async function run(s: LiveSession, force: boolean) {
       setBusy((b) => ({ ...b, [s.id]: force ? 'force' : 'clear' }));
       const fields: Record<string, string> = { root: s.root, id: s.id, nonce };
       if (force) fields.force = '1';
       const got = await postForm('/clear', fields);
       setBusy((b) => drop(b, s.id));
       if (got.ok) {
         setGone((g) => new Set(g).add(s.id));
         setRefused((r) => drop(r, s.id));
         setSaid(`已清除「${nameOf(s)}」。它不會再出現在這裡，全部清單裡仍查得到。`);
         reload();
         return;
       }
       const why = got.status === 0 ? '連不上 station serve；確認它還在跑再試一次' : whyOf(got.why);
       setRefused((r) => ({ ...r, [s.id]: { why, force: got.status === 409 } }));
     }
     return { busy, gone, refused, said, run };
   }
   function ClearCell({ s, k }: { s: LiveSession; k: ReturnType<typeof useClear> }) {
     const busy = k.busy[s.id] === 'clear';
     return (
       <Button variant="outline" size="sm" data-action="clear" disabled={Boolean(k.busy[s.id])} aria-busy={busy || undefined} onClick={() => void k.run(s, false)}>
         {!busy && <Trash2 aria-hidden="true" />}{busy ? '清除中…' : '清除'}<span className="sr-only">「{nameOf(s)}」</span>
       </Button>
     );
   }
   function Refused({ s, k }: { s: LiveSession; k: ReturnType<typeof useClear> }) {
     const r = k.refused[s.id];
     if (!r) return null;
     const busy = k.busy[s.id] === 'force';
     return (
       <tr className="lv-err-row">
         <td colSpan={6}>
           <div role="alert" className="flex flex-wrap items-start gap-2 rounded-lg border border-destructive/40 p-4 text-sm">
             <CircleAlert className="lv-ic mt-1 text-destructive" aria-hidden="true" />
             <div className="flex min-w-0 flex-1 flex-col gap-1">
               <p><b>沒清掉「{nameOf(s)}」：{r.why}</b></p>
               {r.force && <p className="text-muted-foreground">fankeel 看它像還在用，所以沒拿掉。確定那個視窗已經不用了，就強制清除；這只拿掉登記，不會關掉程序。</p>}
             </div>
             {r.force && (
               <Button variant="outline" size="sm" data-action="clear-force" autoFocus disabled={Boolean(k.busy[s.id])} aria-busy={busy || undefined} onClick={() => void k.run(s, true)}>
                 {busy ? '強制清除中…' : '強制清除'}<span className="sr-only">「{nameOf(s)}」</span>
               </Button>
             )}
           </div>
         </td>
       </tr>
     );
   }
   ```

   Then, in `station-ui/src/components/Live.tsx`, inside `Live`, change the signature and the lines named below:

   ```tsx
   export function Live({ data, load, now, reload }: PageProps) {
     const [pick, setPick] = useState('');
     const k = useClear(typeof data?.nonce === 'string' ? data.nonce : '', reload);
     const sessions = (data?.sessions ?? []) as LiveSession[];
     const g = groupsOf(sessions.filter((x) => !k.gone.has(x.id)));
   ```

   and in `station-ui/src/components/Live.tsx` replace the `act` and `after` fields of `c` with:

   ```tsx
       act: (x, kind, first) =>
         kind === 'wait' ? (
           <a href={hrefOf('gate', x.id)} data-action="open-gate" className={buttonVariants({ variant: first ? 'default' : 'outline', size: 'sm' })}>
             去回答<span className="sr-only">「{nameOf(x)}」的關卡</span>
           </a>
         ) : kind === 'stop' ? <ClearCell s={x} k={k} /> : null,
       after: (x, kind) => (kind === 'run' ? <Under s={x} c={c} /> : kind === 'stop' ? <Refused s={x} k={k} /> : null),
   ```

   Finally, in `station-ui/src/components/Live.tsx`, inside the `['run', 'stop']` section map, put the status line right after `<Head …>…</Head>`:

   ```tsx
             {kind === 'stop' && <p role="status" data-clear-said className={k.said ? 'text-sm text-muted-foreground' : 'sr-only'}>{k.said}</p>}
   ```

4. Run it and watch it pass, then the whole station-ui suite and the type check.

   ```sh
   cd station-ui && npx vitest run src/components/Live.test.tsx && npm run check && npm test
   ```

5. Commit: `git add station-ui/src/components/Live.tsx station-ui/src/components/Live.test.tsx` then `git commit -m "feat(station-ui): clear and force-clear on the live page"`.

## Coverage

| promise | task |
|---|---|
| F2 guest 看進行中 — 1 step, nav → live, live (new), largest block session 列表, done when 每列顯示 stage 與經過時間 | Task 2（第一個測試斷言每列的 `data-cell="stage"` 與 `data-cell="since"`） |
| 首頁只放「等你」；「在跑」只在進行中頁（F2）。 | Task 2（`live-run` 這一區只在 `Live`；Home 那一半歸 A 組） |
| mockups.md F2：拿掉「進行中｜全部」子分頁，改成「看全部 900 個 session」連結 | Task 2 |
| mockups.md F2：舊的 hover 預覽改成一直顯示 | Task 2（模型、effort、帳號、RC 與主／派工花費都直接畫在列上） |
| mockups.md F2：子 agent 收在每列底下可展開 | Task 1（`agentsOf`）、Task 2（`details.lv-agents`） |
| mockups.md F2：force 勾選拿掉，被拒時改顯示「強制清除」 | Task 3 |
| mockup-review polish F2：清除、強制清除帶隱藏的「task」名 | Task 3（`sr-only`「<task>」） |
| mockup-review 共通：`.sd-scroll` 的 position | struck — A 組在 `index.css` 修；本組只用 `.sd-scroll` |
