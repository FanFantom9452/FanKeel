---
status: design-intent
task: task-20261127T225042
last_verified: 2026-11-28
---

# PM station — group E1 shell Implementation Plan

**Goal:** Build the left-tab PM shell in `station-ui/src/v3/pm/` and the routes that open it — `#/`, `#/pm/<tab>`, `#/task/<id>`, `#/gate/<id>`, `#/review/spend` — with every route shape typed once in `pm/api.ts`.
**Architecture:** `route.ts` gains a `pm` slot on the parsed route and `pmOf()` deciding when the PM shell draws; `main.tsx` draws `<PmShell>` around the page registered as `pm-<tab>` and falls back to the old `<Shell>` when none is. `pm/api.ts` holds the three route shapes from the index's 共用介面 (group D builds the routes; every test here runs against fixtures). Group E2 draws the 任務 tab and its detail panel on top (`pm/Tasks.tsx` registers `pm-tasks`, which `main.tsx` eager-globs), group F the other tabs; CSS media queries at 640 px turn the left tabs into a bottom bar.
**Tech Stack:** React 19.3.1, TypeScript 7.0.2, Vite 8.3.8 (one IIFE per bundle), Vitest 5.1.0 with jsdom 31.0.0 and @testing-library/react 16.3.3, Tailwind 4.3.5 (`sr-only`, `truncate`), versions pinned in `station-ui/package.json`.
**Spec:** [2026-11-28-pm-station-design.md](2026-11-28-pm-station-design.md)
**Planned at:** 631993576

## Global Constraints

- Dependencies are pinned exact in `station-ui/package.json` devDependencies; add none.
- Every source file opens with a `// station-ui/src/v3/<path> — <purpose in Traditional Chinese>` comment, as every file under `station-ui/src/v3/` does (`station-ui/src/v3/api.ts:1`).
- Only `station-ui/src/v3/api.ts` calls `fetch` or posts a form (`station-ui/src/v3/api.ts:1`): `pm/api.ts` goes through its `getJson`, polling goes through its `usePoll(path, ms)`.
- The v3 bundle is one IIFE with no dynamic import: `shell.test.tsx:404` asserts `app.js` does not contain `import(`. No `React.lazy`, no `import()`.
- `parseV3` keeps every mapping `station-ui/src/v3/api.test.ts:161-175` asserts (`#/` home, `#/task/abc` task, `#/gate/abc` gate, `#/nope` home) and `hrefV3('home')` stays `#/` (`api.test.ts:183`).
- `station-ui/src/v3/shell.test.tsx:224-369` clears every page and then expects the old `<Shell>` on `#/`, `#/list` and `#/gate/<id>` (`「關卡」還沒做好。`, `nav-tasks` current). The PM shell draws only when its `pm-<tab>` page is registered or the hash is `#/pm/…`.
- `station-ui/src/v3/Shell.tsx:24` types `SHELL` as `Record<V3Page, ShellPage>`, so `V3Page` gets no new member; the PM route rides on an optional `pm` field.
- Touch targets are at least 44 px (`min-h-11`, `shell.test.tsx:99`); a `.truncate` span carries its full text as `title` (`shell.test.tsx:100`, `:326`).
- Tokens are shown in K units (`980K`, `12,400K`; `0` stays `0`), as the 0.266.1 design direction does.
- `data-block` names this group draws are the mockup's literals: `shell-nav`, `shell-top`, `phone-shell` (the rest of the list in the index's 共用介面 is group E2's and F's).
- UI strings are Traditional Chinese as `.fankeel/build/2026-11-28-pm-station/mockup.html` writes them.
- `assets/station-v3/` is group G's: do not run `npm run build`. Each task runs only its own test file plus `npx tsc --noEmit`.

## Risks

- `.fankeel/render.json:68`, `:70` and `:76` wait for `home-rail`, `task-page` and `gate-page` on `#/`, `#/task/<id>` and `#/gate/<id>`; after Task 1 those hashes draw the PM shell, so a render of those pages times out — Task 2 — Task 2 changes nothing in render.json (group G owns it) and the notes file hands the three selectors to G.
- The routes group D builds may not match 共用介面 to the letter — Tasks 1–2 — every shape is typed once in `pm/api.ts` from the index's table, so a mismatch is one file to change; the tests only use fixtures.
- The old `<Shell>` tests must keep passing with `pm/Tasks.tsx` globbed in — Task 2 — Task 2's last step runs `src/v3/shell.test.tsx` and `src/v3/api.test.ts` unchanged; until E2 lands the glob finds no file and loads nothing.
- The thread payload's `spend` (共用介面, `GET /station/v3/s/<id>/thread`) is typed here but drawn by E2 — Task 1 — `threadOf` in the fixtures carries a `spend` with a median and E2's tests also build one with `median: null`.


## Task 1: PM route and the route shapes

**Covers:** R18
**Components:** none

**Files:**
- Modify: `station-ui/src/v3/route.ts` — `PmTab`, `PM_TABS`, `PmRoute`, the optional `pm` field on `V3Route`, `pmOf` (also mapping `#/review/spend` to the 花費 tab), `hrefPm`, `goPm`
- Modify: `station-ui/src/v3/pm/api.ts` — the 共用介面 types (with the thread's `Spend`), the three paths, `fetchTasks`, `fetchThread(sessionId)`, `fetchThreads`, the report path and `fetchReport`, `tokText`
- Read: `station-ui/src/v3/api.ts` — `getJson`, `resetApi`
- Read: `station-ui/src/v3/api.test.ts` — `parseV3` assertions that must keep passing
- Read: `station-ui/src/lib/files.ts` — the `/station/files/read` query and its `FileText` answer, copied as `ReportText`
- Test: `station-ui/src/v3/pm/fixtures.ts` — `rowOf`, `threadOf`, `serve` for every pm test file
- Test: `station-ui/src/v3/pm/api.test.ts`

**Interfaces:**
- Consumes: `getJson<T>(path: string): Promise<T>` from `station-ui/src/v3/api.ts`.
- Produces: in `station-ui/src/v3/route.ts`: `PmTab = 'projects' | 'tasks' | 'reqs' | 'commits' | 'evidence' | 'spend'`, `PmRoute = { tab: PmTab; id: string | null }`, `pmOf(r: V3Route): PmRoute | null`, `hrefPm(tab: PmTab, id?: string | null, query?: URLSearchParams | Record<string, string> | null): string`, `goPm(tab, id?, query?): void`. In `station-ui/src/v3/pm/api.ts`: `TaskRow`, `TasksPage = { rows: TaskRow[]; next: string | null }`, `Plain`, `ThreadReq`, `Spend = { stages: { stage: string; tokens: number }[]; median: Record<string, number> | null }`, `ThreadPayload` (its `stages` are `{ stage, path: string | null, plain }`, its `spend` a `Spend`), `ThreadKind`, `ThreadsRow`, `ThreadsPage = { rows: ThreadsRow[]; next: string | null }`, `ReportText`, `tasksPath(cursor?)`, `threadPath(sessionId)`, `threadsPath(kind, cursor?, project?)`, `reportPath(project, path)`, `fetchTasks(cursor?): Promise<TasksPage>`, `fetchThread(sessionId): Promise<ThreadPayload>`, `fetchThreads(kind, cursor?, project?): Promise<ThreadsPage>`, `fetchReport(project, path): Promise<ReportText>`, `tokText(n): string`. In `station-ui/src/v3/pm/fixtures.ts`: `rowOf(stamp, over?)`, `threadOf(over?)`, `serve(route)`.

**Dispatch:** implementer, opus — the task is architectural, so opus is the floor; the code is in the plan.

1. Write the fixtures. In `station-ui/src/v3/pm/fixtures.ts`:

```ts
// station-ui/src/v3/pm/fixtures.ts — PM 外框測試的假資料：任務列與需求線照 plan index 共用介面的形狀；D 組的 route 還沒做，測試只對這些。
import { vi } from 'vitest';
import type { TaskRow, ThreadPayload } from './api';

export const rowOf = (stamp: string, over: Partial<TaskRow> = {}): TaskRow => ({
  stamp, title: '手機推播失敗時重試三次再放棄', project: 'fankeel', root: 'F:/ws/fankeel', stage: 'verify',
  route: ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'], state: 'gate',
  planDone: 6, planTotal: 6, gaps: 1, tokens: 980_000, sessions: ['s-' + stamp], ...over,
});

export const threadOf = (over: Partial<ThreadPayload> = {}): ThreadPayload => ({
  stamp: '20261126T090000', state: 'ok',
  reqs: [
    { id: 'R1', text: '失敗後自動重試', components: ['lib/'], tasks: [{ n: 1, name: '排程重試', why: '推播服務偶爾回 503' }],
      commits: [{ sha: '3f9a21c0', subject: 'send() 失敗時排程重試，間隔 2、4、8 秒', why: '推播服務偶爾回 503，馬上重送多半成功', files: ['lib/webpush.js:142'] }],
      evidence: [{ claim: '重試三次', proof: 'tests/webpush.test.js:40' }], gaps: [], more: { commits: 0, evidence: 0 } },
    { id: 'R3', text: '三次都失敗時在手機上留一則說明', components: [], tasks: [],
      commits: [{ sha: '9c42d17b', subject: '收件匣說明加上「再試一次」按鈕', why: '', files: ['station-ui/src/components/MobileInbox.tsx:91'] }],
      evidence: [], gaps: ['task', 'evidence'], more: { commits: 7, evidence: 0 } },
  ],
  stages: [
    { stage: 'survey', path: '.fankeel/build/task-20261126T090000/survey.md', plain: { done: '讀了推播', result: '推播走 lib/webpush.js，失敗時直接丟掉', decide: '無', risk: '無' } },
    { stage: 'verify', path: null, plain: null },
  ],
  gate: { question: 'Verify -> Audit | fankeel : 帶著 R3 的缺口進 audit 嗎？', options: ['Go to Audit (Recommended)', '退回 build 補 R3'] },
  spend: { stages: [{ stage: 'survey', tokens: 120_000 }, { stage: 'build', tokens: 640_000 }], median: { survey: 90_000, build: 700_000 } },
  ...over,
});

// 依網址回覆的假 fetch：回 Response 就照送，其他轉成 JSON。
export function serve(route: (url: string, init?: RequestInit) => unknown) {
  const f = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const b = route(String(input), init);
    return b instanceof Response ? b : new Response(JSON.stringify(b));
  });
  vi.stubGlobal('fetch', f);
  return f;
}
```

2. Write the failing test. In `station-ui/src/v3/pm/api.test.ts`:

```ts
// station-ui/src/v3/pm/api.test.ts — PM 的路由與各條路的網址（design §3 R18、§4 R22）：#/、#/task、#/gate、#/review/spend 開哪一 tab，path 與 token 的 K。
import { describe, expect, it } from 'vitest';
import { hrefPm, parseV3, pmOf } from '../route';
import { reportPath, tasksPath, threadPath, threadsPath, tokText } from './api';

describe('PM routes', () => {
  it.each([
    ['#/', 'tasks', null],
    ['#/pm/reqs', 'reqs', null],
    ['#/pm/tasks/20261126T090000', 'tasks', '20261126T090000'],
    ['#/pm/nope', 'tasks', null],
    ['#/task/s1', 'tasks', 's1'],
    ['#/gate/s1', 'tasks', 's1'],
    ['#/review/spend?days=30', 'spend', null],
  ])('%s opens the %s tab on %s', (hash, tab, id) => {
    expect(pmOf(parseV3(hash))).toEqual({ tab, id });
  });
  it('the old task page keeps #/task/<id>?tab=, and review and list stay outside', () => {
    expect(pmOf(parseV3('#/task/s1?tab=files'))).toBeNull();
    expect(pmOf(parseV3('#/review'))).toBeNull();
    expect(pmOf(parseV3('#/list'))).toBeNull();
  });
  it('hrefPm writes what parseV3 reads', () => {
    expect(hrefPm('tasks', 'a b', { seg: 'wait' })).toBe('#/pm/tasks/a%20b?seg=wait');
    expect(hrefPm('commits', 'ignored')).toBe('#/pm/commits');
    expect(pmOf(parseV3(hrefPm('tasks', 'a b')))).toEqual({ tab: 'tasks', id: 'a b' });
  });
});

describe('pm/api.ts', () => {
  it('builds the paths of 共用介面 and the report read', () => {
    expect(tasksPath()).toBe('/station/v3/tasks?limit=100');
    expect(tasksPath('c2')).toBe('/station/v3/tasks?cursor=c2&limit=100');
    expect(threadPath('a/b')).toBe('/station/v3/s/a%2Fb/thread');
    expect(threadsPath('evidence', 'c3', 'F:/ws')).toBe('/station/v3/threads?kind=evidence&cursor=c3&limit=100&project=F%3A%2Fws');
    expect(threadsPath('req')).toBe('/station/v3/threads?kind=req&limit=100');
    expect(reportPath('F:/ws', 'a/b.md')).toBe('/station/files/read?project=F%3A%2Fws&path=a%2Fb.md');
  });
  it('writes tokens in K', () => {
    expect([tokText(0), tokText(980_000), tokText(12_400_000), tokText(400)]).toEqual(['0', '980K', '12,400K', '1K']);
  });
});
```

3. Run it and watch it fail (`./api`, `pmOf` and `hrefPm` do not exist):

```
cd station-ui && npx vitest run src/v3/pm/api.test.ts
```

4. Write the api module. In `station-ui/src/v3/pm/api.ts`:

```ts
// station-ui/src/v3/pm/api.ts — PM 外框打的三條路（plan index 的共用介面；route 由 D 組做）：任務列、一個任務的需求線（s/<session id>/thread）、跨任務的需求／commit／證據列；加一站報告的全文。
// 只透過 ../api.ts 的 getJson（ETag 與 304 共用那一份）；形狀照共用介面，一個欄位都不改。
import { getJson } from '../api';

export type TaskRow = {
  stamp: string; title: string; project: string; root: string; stage: string | null; route: string[];
  state: 'running' | 'gate' | 'stopped' | 'done'; planDone: number; planTotal: number; gaps: number; tokens: number; sessions: string[];
};
export type TasksPage = { rows: TaskRow[]; next: string | null };
export type ThreadReq = {
  id: string; text: string; components: string[]; tasks: { n: number; name: string; why: string }[];
  commits: { sha: string; subject: string; why: string; files: string[] }[]; evidence: { claim: string; proof: string }[];
  gaps: ('task' | 'commit' | 'evidence')[]; more: { commits: number; evidence: number };
};
export type Plain = { done: string; result: string; decide: string; risk: string };
// 花費（R13）：這個任務各站的 token（lib/spend.js），與同專案已落地任務各站的中位數；還沒有落地的任務時 median 是 null。
export type Spend = { stages: { stage: string; tokens: number }[]; median: Record<string, number> | null };
export type ThreadPayload = {
  stamp: string; state: 'ok' | 'before-design' | 'no-ids' | 'legacy'; reqs: ThreadReq[];
  stages: { stage: string; path: string | null; plain: Plain | null }[]; gate: { question: string; options: string[] } | null; spend: Spend;
};
export type ThreadKind = 'req' | 'commit' | 'evidence';
// /threads 的一列：任務的 stamp、專案與標題，加上那一個 R、commit 或證據項目本身的欄位（kind 決定是哪一種）。
export type ThreadsRow = { stamp: string; project: string; title: string } & Record<string, unknown>;
export type ThreadsPage = { rows: ThreadsRow[]; next: string | null };
// 一站的報告全文（R22）：走既有的 /station/files/read（scripts/station.js:868），共用渲染器落地前當純文字顯示。
export type ReportText = { path: string; size: number; binary: boolean; tooBig: boolean; text: string | null; claimedBy: string | null };

const opt = (k: string, v: string | null | undefined): Record<string, string> => (v ? { [k]: v } : {});
export const tasksPath = (cursor?: string | null) => '/station/v3/tasks?' + new URLSearchParams({ ...opt('cursor', cursor), limit: '100' });
// <id> 是 session id，不是 stamp（D 組，與每條 v3 s/<id>/ 路一樣）：呼叫方傳任務列的 sessions[0]，D 把握著開著的 gate 的那個 session 排第一。
export const threadPath = (sessionId: string) => '/station/v3/s/' + encodeURIComponent(sessionId) + '/thread';
export const threadsPath = (kind: ThreadKind, cursor?: string | null, project?: string | null) =>
  '/station/v3/threads?' + new URLSearchParams({ kind, ...opt('cursor', cursor), limit: '100', ...opt('project', project) });

export const reportPath = (project: string, path: string) => '/station/files/read?' + new URLSearchParams({ project, path });

export const fetchTasks = (cursor?: string | null) => getJson<TasksPage>(tasksPath(cursor));
export const fetchThread = (sessionId: string) => getJson<ThreadPayload>(threadPath(sessionId));
export const fetchThreads = (kind: ThreadKind, cursor?: string | null, project?: string | null) => getJson<ThreadsPage>(threadsPath(kind, cursor, project));
export const fetchReport = (project: string, path: string) => getJson<ReportText>(reportPath(project, path));

/** token 以 K 為單位：0 是「0」，其餘四捨五入到 K（至少 1K）、加千分位。 */
export const tokText = (n: number | null | undefined): string =>
  !n || !Number.isFinite(n) ? '0' : Math.max(1, Math.round(n / 1000)).toLocaleString('en') + 'K';
```

5. Add the PM route. In `station-ui/src/v3/route.ts`, change the `V3Route` type line to:

```ts
export type PmTab = 'projects' | 'tasks' | 'reqs' | 'commits' | 'evidence' | 'spend';
export const PM_TABS: PmTab[] = ['projects', 'tasks', 'reqs', 'commits', 'evidence', 'spend'];
export type PmRoute = { tab: PmTab; id: string | null };
// pm：#/pm/<tab> 與 #/pm/tasks/<stamp>（design §3）；page 照舊回 home，V3Page 不加成員（Shell.tsx 的 SHELL 是 Record<V3Page, …>）。
export type V3Route = { page: V3Page; id: string | null; query: URLSearchParams; pm?: PmRoute };
```

In `station-ui/src/v3/route.ts`, in `parseV3`, replace the destructuring line and add the `pm` branch above the `task`/`gate` one:

```ts
  const [head, a, b] = (q < 0 ? raw : raw.slice(0, q)).split('/').filter(Boolean).map(decode);
  if (head === 'pm') {
    const tab = PM_TABS.includes(a as PmTab) ? (a as PmTab) : 'tasks';
    return { page: 'home', id: null, query, pm: { tab, id: tab === 'tasks' && b ? b : null } };
  }
```

In `station-ui/src/v3/route.ts`, append after `goV3`:

```ts
/** PM 外框畫哪一 tab、哪個任務（design §3 R11、R18）：#/pm/…；#/、#/gate/<id> 與不帶 ?tab= 的 #/task/<id> 開任務 tab。
 *  #/review/spend 開花費 tab；#/task/<id>?tab=… 是原本的 v3 任務頁，留給檔案、diff、對話、派工；#/list、#/review 照舊。 */
export function pmOf(r: V3Route): PmRoute | null {
  if (r.pm) return r.pm;
  if (r.page === 'home') return { tab: 'tasks', id: null };
  // 花費 tab 包著 ReviewSpend，它的控制項寫 #/review/spend?…（review/Spend.tsx:163），所以這個網址也留在外框裡。
  if (r.page === 'spend') return { tab: 'spend', id: null };
  if (r.page === 'gate' || (r.page === 'task' && !r.query.has('tab'))) return { tab: 'tasks', id: r.id };
  return null;
}

export function hrefPm(tab: PmTab, id?: string | null, query?: Query): string {
  const s = query ? new URLSearchParams(query).toString() : '';
  return '#/pm/' + tab + (tab === 'tasks' && id ? '/' + encodeURIComponent(id) : '') + (s ? '?' + s : '');
}

export function goPm(tab: PmTab, id?: string | null, query?: Query): void {
  const h = hrefPm(tab, id, query);
  if (location.hash !== h) location.hash = h;
}
```

6. Run it and watch it pass, then the route suite `parseV3` is held to, then the types:

```
cd station-ui && npx vitest run src/v3/pm/api.test.ts src/v3/api.test.ts
cd station-ui && npx tsc --noEmit
```

7. Commit.

## Task 2: The left-tab shell

**Covers:** R11, R17, R18
**Flows:** F1
**Components:** tab-bar, text-field, button

**Files:**
- Modify: `station-ui/src/v3/pm/Shell.tsx` — `PmShell`, `PM_NAME`, `TASKS_MS`
- Modify: `station-ui/src/v3/pm/shell.css` — shell layout, the 640 px bottom bar, `.sk`
- Modify: `station-ui/src/v3/main.tsx` — draw `<PmShell>` around the page registered as `pm-<tab>`; glob `./pm/Tasks.tsx` and `./pm-tabs/index.ts`
- Read: `station-ui/src/v3/api.ts` — `usePoll`, `resetApi`
- Read: `station-ui/src/v3/pages.ts` — `registerPage`, `pageOf`, `clearPages`, `PageView`
- Read: `station-ui/src/v3/route.ts` — `pmOf`, `hrefPm`, `goPm`, `useV3Route`
- Read: `station-ui/src/v3/pm/api.ts` — `tasksPath`, `TasksPage`
- Read: `station-ui/src/v3/pm/fixtures.ts` — `rowOf`, `serve`
- Read: `station-ui/src/v3/Shell.tsx` — the old shell `main.tsx` falls back to
- Read: `station-ui/src/v3/shell.test.tsx` — assertions that must keep passing
- Test: `station-ui/src/v3/pm/shell.test.tsx`

**Interfaces:**
- Consumes: `pmOf`, `hrefPm`, `goPm`, `PmTab` from Task 1's `station-ui/src/v3/route.ts`; `tasksPath`, `TasksPage` from Task 1's `station-ui/src/v3/pm/api.ts`; `rowOf`, `serve` from Task 1's `station-ui/src/v3/pm/fixtures.ts`; `usePoll<T>(path: string | null, ms?: number)` from `station-ui/src/v3/api.ts`; `pageOf(page: string): PageView | null` from `station-ui/src/v3/pages.ts`.
- Produces: `<PmShell tab={PmTab}>`, `PM_NAME: Record<PmTab, string>`, `TASKS_MS = 15000` in `station-ui/src/v3/pm/Shell.tsx`; `main.tsx` draws `pageOf('pm-' + tab)` with `{ id, query }` inside `<PmShell>` for every tab — group F registers pm-projects, pm-reqs, pm-commits, pm-evidence and pm-spend from its pm-tabs index — and the #/review/spend hash, with its query, draws the 花費 tab inside the shell.

**Dispatch:** implementer, opus — the task is architectural, so opus is the floor; the code is in the plan.

1. Write the failing test. In `station-ui/src/v3/pm/shell.test.tsx`:

```tsx
// station-ui/src/v3/pm/shell.test.tsx — PM 外框（design §3 R11、R17、R18）：左側 tab、頂列、#/gate 與舊任務頁、沒做好的 tab、花費留在外框、讀不到。
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetApi } from '../api';
import { V3App } from '../main';
import { clearPages, registerPage } from '../pages';
import { rowOf, serve } from './fixtures';

beforeEach(() => { resetApi(); clearPages(); });
afterEach(() => { vi.unstubAllGlobals(); location.hash = ''; });

describe('PmShell', () => {
  const page = { rows: [rowOf('T1'), rowOf('T2', { state: 'running', stage: 'build' })], next: 'c2' };
  const probe = () => registerPage('pm-tasks', ({ id }) => <p>任務表 {id ?? '沒選'}</p>);

  it('draws the top bar and the left tabs with 任務 selected, counts from the tasks page', async () => {
    serve(() => page);
    probe();
    location.hash = '#/';
    render(<V3App />);
    expect(document.querySelector('[data-block="shell-top"] input[type="search"]')).not.toBeNull();
    expect(document.querySelector('[data-block="shell-nav"] [data-action="pm-tasks"]')?.getAttribute('aria-current')).toBe('page');
    expect(screen.getByText('任務表 沒選')).toBeTruthy();
    await waitFor(() => expect(document.querySelector('[data-count="waiting"]')?.textContent).toBe('1'));
    const labels = [...document.querySelectorAll('.pm-nav > .pm-tab, .pm-end > .pm-tab')].map((a) => a.textContent);
    expect(labels).toEqual(['專案', '任務2+', '需求', 'Commit', '證據', '花費', '設定', '收合側欄']);
  });

  it('opens #/gate/<id> on that task, and #/task/<id>?tab= on the old task page', () => {
    serve(() => page);
    probe();
    registerPage('task', () => <p>舊任務頁</p>);
    location.hash = '#/gate/s-T1';
    const { unmount } = render(<V3App />);
    expect(screen.getByText('任務表 s-T1')).toBeTruthy();
    unmount();
    location.hash = '#/task/s-T1?tab=files';
    render(<V3App />);
    expect(screen.getByText('舊任務頁')).toBeTruthy();
    expect(document.querySelector('[data-block="shell-nav"]')).toBeNull();
  });

  it('a tab nobody registered says so inside the shell', () => {
    serve(() => page);
    location.hash = '#/pm/reqs';
    render(<V3App />);
    expect(screen.getByText('「需求」還沒做好。')).toBeTruthy();
    expect(document.querySelector('[data-action="pm-reqs"]')?.getAttribute('aria-current')).toBe('page');
  });

  it('/ focuses the search box and typing writes ?q=', () => {
    serve(() => page);
    probe();
    location.hash = '#/pm/tasks';
    render(<V3App />);
    const box = document.querySelector('#pm-q') as HTMLInputElement;
    fireEvent.keyDown(window, { key: '/' });
    expect(document.activeElement).toBe(box);
    fireEvent.change(box, { target: { value: '推播' } });
    expect(location.hash).toBe('#/pm/tasks?q=%E6%8E%A8%E6%92%AD');
  });

  it('a failed tasks read lights 連線中斷', async () => {
    serve(() => new Response(JSON.stringify({ error: 'builder threw' }), { status: 500 }));
    probe();
    location.hash = '#/pm/tasks';
    render(<V3App />);
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('連線中斷'));
    expect(screen.getByRole('alert').textContent).toContain('builder threw');
  });
  it('#/review/spend draws the 花費 tab inside the shell with its query', () => {
    serve(() => page);
    registerPage('pm-spend', ({ query }) => <p>花費 {query.get('days')}</p>);
    location.hash = '#/review/spend?days=30';
    render(<V3App />);
    expect(screen.getByText('花費 30')).toBeTruthy();
    expect(document.querySelector('[data-action="pm-spend"]')?.getAttribute('aria-current')).toBe('page');
  });
});
```

2. Run it and watch it fail (`./Shell` does not exist and `main.tsx` draws no PM shell):

```
cd station-ui && npx vitest run src/v3/pm/shell.test.tsx
```

3. Write the shell. In `station-ui/src/v3/pm/Shell.tsx`:

```tsx
// station-ui/src/v3/pm/Shell.tsx — PM 外框（design §3 R11、R17；mockup.html 的 shell-top、shell-nav、phone-shell）：左側固定 tab
// 專案、任務、需求、Commit、證據、花費，設定在底部；頂列搜尋框與「N 個 gate 在等你」。640 寬以下 tab 移到底部，Commit、證據、設定收進「更多」。
// 外框自己輪詢任務第一頁（與任務 tab 同一條 usePoll 路徑，只打一次），燈與數字從它來。
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { usePoll } from '../api';
import { goPm, hrefPm, useV3Route } from '../route';
import type { PmTab } from '../route';
import { tasksPath } from './api';
import type { TasksPage } from './api';
import './shell.css';

export const TASKS_MS = 15000;
const TABS: { tab: PmTab; label: string; group: string; more?: true }[] = [
  { tab: 'projects', label: '專案', group: '工作' },
  { tab: 'tasks', label: '任務', group: '工作' },
  { tab: 'reqs', label: '需求', group: '工作' },
  { tab: 'commits', label: 'Commit', group: '產出', more: true },
  { tab: 'evidence', label: '證據', group: '產出', more: true },
  { tab: 'spend', label: '花費', group: '產出' },
];
export const PM_NAME = Object.fromEntries(TABS.map((t) => [t.tab, t.label])) as Record<PmTab, string>;

export function PmShell({ tab, children }: { tab: PmTab; children: ReactNode }) {
  const route = useV3Route();
  const { data, error } = usePoll<TasksPage>(tasksPath(), TASKS_MS);
  const [folded, setFolded] = useState(false);
  const box = useRef<HTMLInputElement>(null);
  const rows = data?.rows ?? [];
  const waiting = rows.filter((r) => r.state === 'gate').length;
  const project = route.query.get('project');
  const keep = project ? { project } : null;
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key !== '/' || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName)) return;
      e.preventDefault();
      box.current?.focus();
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);
  const search = (v: string) => {
    const n = new URLSearchParams(route.query);
    if (v) n.set('q', v);
    else n.delete('q');
    goPm('tasks', null, n);
  };
  const link = (t: (typeof TABS)[number]) => (
    <a key={t.tab} href={hrefPm(t.tab, null, keep)} data-action={'pm-' + t.tab} data-more={t.more} aria-current={t.tab === tab ? 'page' : undefined} className="pm-tab">
      <span className="truncate" title={t.label}>{t.label}</span>
      {t.tab === 'tasks' && data && <em data-count="tasks">{rows.length}{data.next ? '+' : ''}</em>}
    </a>
  );
  const group = (g: string) => TABS.filter((t) => t.group === g).map(link);
  return (
    <div data-v3-ready="1" data-block="phone-shell" className="pm" data-folded={folded || undefined}>
      <header data-block="shell-top" className="pm-top">
        <b className="pm-brand">fankeel station</b>
        <div className="pm-search" role="search">
          <label className="sr-only" htmlFor="pm-q">搜尋任務、需求、commit、證據</label>
          <input id="pm-q" ref={box} type="search" defaultValue={route.query.get('q') ?? ''} placeholder="搜尋任務、需求、commit、證據，或貼上任務編號" enterKeyHint="search" onChange={(e) => search(e.target.value.trim())} />
          <kbd aria-hidden="true">/</kbd>
        </div>
        <a className="pm-pill" data-warn={waiting > 0 || undefined} href={hrefPm('tasks', null, { seg: 'wait' })} data-action="pm-waiting"><b data-count="waiting">{waiting}</b> 個 gate 在等你</a>
        <span role="status" className="pm-live" data-off={error ? '' : undefined} title={error ?? '每 15 秒讀一次任務表'}>{error ? '連線中斷' : '即時'}</span>
      </header>
      {error && <div role="alert" className="pm-alert">讀不到任務表：{error}。15 秒後會自己再讀。</div>}
      <div className="pm-body">
        <nav data-block="shell-nav" aria-label="主導覽" className="pm-nav">
          <h2>工作</h2>{group('工作')}
          <h2>產出</h2>{group('產出')}
          <details className="pm-more"><summary className="pm-tab">更多</summary>
            <div className="pm-menu">{TABS.filter((t) => t.more).map(link)}<a className="pm-tab" href="/#/prefs">設定</a></div>
          </details>
          <div className="pm-end">
            <a className="pm-tab" href="/#/prefs" data-action="pm-prefs">設定</a>
            <button type="button" className="pm-tab" aria-expanded={!folded} data-action="pm-fold" onClick={() => setFolded((f) => !f)}>{folded ? '展開側欄' : '收合側欄'}</button>
          </div>
        </nav>
        <main data-block="screen" data-page={'pm-' + tab} className="pm-main">{children}</main>
      </div>
    </div>
  );
}
```

4. Write the shell styles. In `station-ui/src/v3/pm/shell.css`:

```css
/* station-ui/src/v3/pm/shell.css — PM 外框（mockup.html 的 .ke-top、.ke-side、.ph-tabs）：寬時左側 tab，640 以下（305 手機頁）tab 移到底部。 */
.pm { display: flex; flex-direction: column; height: 100dvh; overflow: hidden; background: var(--background); color: var(--foreground); }
.pm-top { display: flex; align-items: center; gap: 12px; min-height: 56px; padding: 0 16px; border-bottom: 1px solid var(--border); }
.pm-brand { font-size: 14px; white-space: nowrap; }
.pm-search { position: relative; flex: 1; max-width: 560px; }
.pm-search input { width: 100%; min-height: 44px; padding: 0 32px 0 12px; border: 1px solid var(--border); border-radius: 8px; background: transparent; }
.pm-search kbd { position: absolute; inset-inline-end: 10px; top: 12px; font-size: 12px; color: var(--muted-foreground); }
.pm-pill { display: inline-flex; align-items: center; gap: 4px; min-height: 44px; padding: 0 12px; border: 1px solid var(--border); border-radius: 999px; font-size: 13px; white-space: nowrap; }
.pm-pill[data-warn] { border-color: var(--sd-warn); color: var(--sd-warn); }
.pm-live { font-size: 12px; color: var(--sd-ok); white-space: nowrap; }
.pm-live[data-off] { color: var(--destructive); }
.pm-alert { padding: 8px 16px; font-size: 13px; background: color-mix(in oklch, var(--destructive) 10%, transparent); }
.pm-body { display: flex; flex: 1; min-height: 0; }
.pm-nav { display: flex; flex-direction: column; gap: 2px; width: 184px; padding: 12px 8px; border-inline-end: 1px solid var(--border); overflow-y: auto; }
.pm[data-folded] .pm-nav { width: 72px; }
.pm-nav h2 { margin: 12px 8px 4px; font-size: 11px; color: var(--muted-foreground); }
.pm-tab { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 44px; padding: 0 12px; border: 0; border-radius: 6px; background: none; font-size: 14px; color: var(--muted-foreground); text-align: start; cursor: pointer; }
.pm-tab:hover, .pm-tab[aria-current='page'] { background: var(--accent); color: var(--foreground); }
.pm-tab[aria-current='page'] { font-weight: 600; }
.pm-tab em { font-style: normal; font-size: 12px; font-variant-numeric: tabular-nums; }
.pm-more { display: none; }
.pm-end { display: flex; flex-direction: column; gap: 2px; margin-top: auto; }
.pm-main { display: flex; flex: 1; min-width: 0; min-height: 0; overflow: hidden; }
.sk { display: block; height: 14px; margin: 10px 0; border-radius: 4px; background: var(--muted); }
@media (max-width: 640px) {
  .pm-top { flex-wrap: wrap; padding: 8px 12px; }
  .pm-brand, .pm-search kbd, .pm-nav h2, .pm-end, .pm-nav > .pm-tab[data-more] { display: none; }
  .pm-body { flex-direction: column-reverse; }
  .pm-nav { flex-direction: row; width: auto; padding: 0 4px env(safe-area-inset-bottom); border-inline-end: 0; border-top: 1px solid var(--border); overflow: visible; }
  .pm-nav > .pm-tab { flex: 1; justify-content: center; padding: 0 4px; }
  .pm-nav > [data-action='pm-projects'] { order: 4; }
  .pm-more { display: block; position: relative; flex: 1; order: 5; }
  .pm-menu { position: absolute; bottom: 48px; inset-inline-end: 0; display: flex; flex-direction: column; min-width: 140px; border: 1px solid var(--border); border-radius: 8px; background: var(--popover); }
}
```

5. Wire the entry. In `station-ui/src/v3/main.tsx`, replace everything from the `import { pageOf }` line through the end of `V3App` with:

```tsx
import { pageOf } from './pages';
import { pmOf, useV3Route } from './route';
import type { V3Page } from './route';
import { Shell } from './Shell';
import { PM_NAME, PmShell } from './pm/Shell';

// pm/Tasks.tsx 自己登記任務 tab（pm-tasks）；pm-tabs/index.ts 是 F 組的其他 tab（pm-projects、pm-reqs、pm-commits、pm-evidence、pm-spend），還不在就不載。
import.meta.glob(['./home/index.ts', './task/index.ts', './review/index.ts', './pm/Tasks.tsx', './pm-tabs/index.ts'], { eager: true });

const NAME: Record<V3Page, string> = { home: '首頁', task: '任務', list: '任務清單', gate: '關卡', review: '回顧', spend: '回顧・花費' };

const Pending = ({ name }: { name: string }) => (
  <p data-block="page-pending" className="m-4 rounded-md border border-dashed px-4 py-2 text-sm text-muted-foreground">「{name}」還沒做好。</p>
);

// design §3 R11、R18：#/、#/task/<id>、#/gate/<id> 開 PM 外框，前提是那個 tab 有人登記（pm-<tab>）；#/pm/… 一律開外框，沒登記的 tab 說還沒做好。
// 沒登記時其他網址照舊畫舊外框（shell.test.tsx 清掉所有頁之後還對 #/、#/gate/<id> 斷言）。
export function V3App() {
  const route = useV3Route();
  const pm = pmOf(route);
  const Tab = pm ? pageOf('pm-' + pm.tab) : null;
  if (pm && (Tab || route.pm)) {
    return <PmShell tab={pm.tab}>{Tab ? <Tab id={pm.id} query={route.query} /> : <Pending name={PM_NAME[pm.tab]} />}</PmShell>;
  }
  const Page = pageOf(route.page);
  return <Shell>{Page ? <Page id={route.id} query={route.query} /> : <Pending name={NAME[route.page]} />}</Shell>;
}
```

Update the file's header comment in `station-ui/src/v3/main.tsx` (lines 1–2) to:

```tsx
// station-ui/src/v3/main.tsx — v3 的入口（design §3）：<V3App /> 掛到 /v3 的 #root。路由選頁，頁由各頁組在自己的 index.ts 註冊（pages.ts）；
// PM 外框的 tab 註冊成 pm-<tab>，包在 <PmShell> 裡，其他頁包在舊的 <Shell> 裡。eager glob 在 build 時變成靜態 import，檔案還不在就不載。
```

6. Run it and watch it pass, then the two suites the old shell is held to, then the types:

```
cd station-ui && npx vitest run src/v3/pm/shell.test.tsx src/v3/shell.test.tsx src/v3/api.test.ts
cd station-ui && npx tsc --noEmit
```

7. Commit.

## Coverage

| R | promise | task |
|---|---|---|
| R11 | The station opens on a fixed left tab bar — 專案、任務、需求、Commit、證據、花費, 設定 at the bottom — with the 任務 tab selected and a search box in the top bar. | Task 2 |
| R17 | At 305 wide — the narrowest phone page `.fankeel/render.json` declares — the tabs move to a bottom bar, the table becomes cards, and the panel opens as a full page; render.json gains `pm-tasks` and `pm-tasks-305`. | Task 2 |
| R18 | `/v3#/task/<id>` and `/v3#/gate/<id>` open the new shell on that task; v2 stays at `/v2`. docs/01-guide/station.md describes the shell. | Task 1 |

R17's bottom tab bar is Task 2; its cards and full-page panel are group E2's, its render.json pages group G's. R18's routes are Task 1 and the shell drawing them Task 2; its docs page is group G's.
