---
status: design-intent
task: task-20261127T225042
last_verified: 2026-11-28
---

# PM station — group E shell Implementation Plan

**Goal:** Build the left-tab PM shell, the 任務 table and the right detail panel in `station-ui/src/v3/pm/`, opened by `#/`, `#/pm/<tab>`, `#/task/<id>` and `#/gate/<id>`.
**Architecture:** `route.ts` gains a `pm` slot on the parsed route and `pmOf()` deciding when the PM shell draws; `main.tsx` draws `<PmShell>` around the page registered as `pm-<tab>` and falls back to the old `<Shell>` when none is. `pm/api.ts` holds the three route shapes from the index's 共用介面 (group D builds the routes; every test here runs against fixtures). The 任務 tab owns filters and the table, and mounts `<Detail>` for the selected row; CSS media queries at 640 px turn the tabs into a bottom bar, the table into cards and the panel into a full page.
**Tech Stack:** React 19.3.1, TypeScript 7.0.2, Vite 8.3.8 (one IIFE per bundle), Vitest 5.1.0 with jsdom 31.0.0 and @testing-library/react 16.3.3, Tailwind 4.3.5 (`sr-only`, `truncate`), versions pinned in `station-ui/package.json`.
**Spec:** [2026-11-28-pm-station-design.md](2026-11-28-pm-station-design.md)
**Planned at:** 631993576

## Global Constraints

- Dependencies are pinned exact in `station-ui/package.json` devDependencies; add none.
- Every source file opens with a `// station-ui/src/v3/<path> — <purpose in Traditional Chinese>` comment, as every file under `station-ui/src/v3/` does (`station-ui/src/v3/api.ts:1`).
- Only `station-ui/src/v3/api.ts` calls `fetch` or posts a form (`station-ui/src/v3/api.ts:1`): `pm/api.ts` goes through its `getJson`, the detail panel posts through its `postForm`, polling goes through its `usePoll(path, ms)`.
- The v3 bundle is one IIFE with no dynamic import: `shell.test.tsx:404` asserts `app.js` does not contain `import(`. No `React.lazy`, no `import()`.
- `parseV3` keeps every mapping `station-ui/src/v3/api.test.ts:161-175` asserts (`#/` home, `#/task/abc` task, `#/gate/abc` gate, `#/nope` home) and `hrefV3('home')` stays `#/` (`api.test.ts:183`).
- `station-ui/src/v3/shell.test.tsx:224-369` clears every page and then expects the old `<Shell>` on `#/`, `#/list` and `#/gate/<id>` (`「關卡」還沒做好。`, `nav-tasks` current). The PM shell draws only when its `pm-<tab>` page is registered or the hash is `#/pm/…`.
- `station-ui/src/v3/Shell.tsx:24` types `SHELL` as `Record<V3Page, ShellPage>`, so `V3Page` gets no new member; the PM route rides on an optional `pm` field.
- Touch targets are at least 44 px (`min-h-11`, `shell.test.tsx:99`); a `.truncate` span carries its full text as `title` (`shell.test.tsx:100`, `:326`).
- Tokens are shown in K units (`980K`, `12,400K`; `0` stays `0`), as the 0.266.1 design direction does.
- `data-block` names are the mockup's literals: `shell-nav`, `shell-top`, `task-filters`, `task-table`, `detail-gate`, `detail-thread`, `detail-code`, `detail-spend`, `phone-shell`, `gate-actions`; the approve control carries `data-action="approve"`.
- UI strings are Traditional Chinese as `.fankeel/build/2026-11-28-pm-station/mockup.html` writes them.
- `assets/station-v3/` is group G's: do not run `npm run build`. Each task runs only its own test file plus `npx tsc --noEmit`.

## Risks

- `.fankeel/render.json:68`, `:70` and `:76` wait for `home-rail`, `task-page` and `gate-page` on `#/`, `#/task/<id>` and `#/gate/<id>`; after Task 1 those hashes draw the PM shell, so a render of those pages times out — Task 1 — Task 1 changes nothing in render.json (group G owns it) and the notes file hands the three selectors to G.
- The routes group D builds may not match 共用介面 to the letter — Tasks 1–3 — every shape is typed once in `pm/api.ts` from the index's table, so a mismatch is one file to change; the tests only use fixtures.
- `/station/v3/s/<id>/thread` takes a session id or a stamp; the index does not say which — Task 2 — the panel passes the row's `sessions[0]`, or the URL's id before the row has loaded; the notes file asks D to accept both.
- The old `<Shell>` tests must keep passing with `pm/index.ts` globbed in — Task 1 — Task 1's last step runs `src/v3/shell.test.tsx` and `src/v3/api.test.ts` unchanged.

## Task 1: PM route, api and the left-tab shell

**Covers:** R11, R17, R18
**Flows:** F1
**Components:** tab-bar, text-field, button

**Files:**
- Modify: `station-ui/src/v3/route.ts` — `PmTab`, `PmRoute`, the optional `pm` field on `V3Route`, `pmOf` (also mapping `#/review/spend` to the 花費 tab), `hrefPm`, `goPm`
- Modify: `station-ui/src/v3/main.tsx` — draw `<PmShell>` around `pm-<tab>`; glob `./pm/index.ts` and `./pm-tabs/index.ts`
- Modify: `station-ui/src/v3/pm/api.ts` — the 共用介面 types, the three paths, `fetchTasks`, `fetchThread`, `fetchThreads`, `tokText`
- Modify: `station-ui/src/v3/pm/Shell.tsx` — `PmShell`, `PM_NAME`, `TASKS_MS`
- Modify: `station-ui/src/v3/pm/shell.css` — shell layout, the 640 px bottom bar, `.sk`
- Modify: `station-ui/src/v3/pm/fixtures.ts` — `rowOf`, `threadOf`, `serve` for the three test files
- Read: `station-ui/src/v3/api.ts` — `getJson`, `usePoll`, `resetApi`
- Read: `station-ui/src/v3/pages.ts` — `registerPage`, `pageOf`, `clearPages`, `PageView`
- Read: `station-ui/src/v3/Shell.tsx` — the old shell `main.tsx` falls back to
- Read: `station-ui/src/v3/shell.test.tsx` — assertions that must keep passing
- Read: `station-ui/src/v3/api.test.ts` — `parseV3` assertions that must keep passing
- Test: `station-ui/src/v3/pm/shell.test.tsx`

**Interfaces:**
- Consumes: `getJson<T>(path: string): Promise<T>`, `usePoll<T>(path: string | null, ms?: number): { data: T | null; error: string | null; loading: boolean }` from `station-ui/src/v3/api.ts`; `registerPage(page: string, component: PageView)`, `pageOf(page: string): PageView | null` from `station-ui/src/v3/pages.ts`.
- Produces: `PmTab = 'projects' | 'tasks' | 'reqs' | 'commits' | 'evidence' | 'spend'`, `PmRoute = { tab: PmTab; id: string | null }`, `pmOf(r: V3Route): PmRoute | null`, `hrefPm(tab: PmTab, id?: string | null, query?: URLSearchParams | Record<string, string> | null): string`, `goPm(tab, id?, query?): void` in `route.ts`; `TaskRow`, `TasksPage = { rows: TaskRow[]; next: string | null }`, `ThreadReq`, `ThreadPayload`, `ThreadKind`, `ThreadsRow`, `ThreadsPage = { rows: ThreadsRow[]; next: string | null }`, `tasksPath(cursor?)`, `threadPath(id)`, `threadsPath(kind, cursor?, project?)`, `fetchTasks(cursor?)`, `fetchThread(id)`, `fetchThreads(kind, cursor?, project?)`, `tokText(n): string` in `pm/api.ts`; `<PmShell tab={PmTab}>`, `PM_NAME: Record<PmTab, string>`, `TASKS_MS = 15000` in `pm/Shell.tsx`; `rowOf(stamp, over?)`, `threadOf(over?)`, `serve(route)` in `pm/fixtures.ts`; every tab view is found as `pageOf('pm-' + tab)` with `{ id, query }` (group F registers `pm-projects`, `pm-reqs`, `pm-commits`, `pm-evidence`, `pm-spend` from `station-ui/src/v3/pm-tabs/index.ts`); `#/review/spend?…` draws `<PmShell tab="spend">` too.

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
  stages: [{ stage: 'survey', plain: { done: '讀了推播', result: '推播走 lib/webpush.js，失敗時直接丟掉', decide: '無', risk: '無' } }, { stage: 'verify', plain: null }],
  gate: { question: 'Verify -> Audit | fankeel : 帶著 R3 的缺口進 audit 嗎？', options: ['Go to Audit (Recommended)', '退回 build 補 R3'] },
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

2. Write the failing test. In `station-ui/src/v3/pm/shell.test.tsx`:

```tsx
// station-ui/src/v3/pm/shell.test.tsx — PM 外框（design §3 R11、R17、R18）：路由、三條路的網址、左側 tab、頂列、沒做好的 tab 與讀不到。
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetApi } from '../api';
import { V3App } from '../main';
import { clearPages, registerPage } from '../pages';
import { hrefPm, parseV3, pmOf } from '../route';
import { tasksPath, threadPath, threadsPath, tokText } from './api';
import { rowOf, serve } from './fixtures';

beforeEach(() => { resetApi(); clearPages(); });
afterEach(() => { vi.unstubAllGlobals(); location.hash = ''; });

describe('PM routes', () => {
  it.each([
    ['#/', 'tasks', null],
    ['#/pm/reqs', 'reqs', null],
    ['#/pm/tasks/20261126T090000', 'tasks', '20261126T090000'],
    ['#/pm/nope', 'tasks', null],
    ['#/task/s1', 'tasks', 's1'],
    ['#/gate/s1', 'tasks', 's1'],
  ])('%s opens the %s tab on %s', (hash, tab, id) => {
    expect(pmOf(parseV3(hash))).toEqual({ tab, id });
  });
  it('#/review/spend opens the 花費 tab; the old task page, review and list stay outside', () => {
    expect(pmOf(parseV3('#/review/spend?days=30'))).toEqual({ tab: 'spend', id: null });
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
  it('builds the three paths of 共用介面', () => {
    expect(tasksPath()).toBe('/station/v3/tasks?limit=100');
    expect(tasksPath('c2')).toBe('/station/v3/tasks?cursor=c2&limit=100');
    expect(threadPath('a/b')).toBe('/station/v3/s/a%2Fb/thread');
    expect(threadsPath('evidence', 'c3', 'F:/ws')).toBe('/station/v3/threads?kind=evidence&cursor=c3&limit=100&project=F%3A%2Fws');
    expect(threadsPath('req')).toBe('/station/v3/threads?kind=req&limit=100');
  });
  it('writes tokens in K', () => {
    expect([tokText(0), tokText(980_000), tokText(12_400_000), tokText(400)]).toEqual(['0', '980K', '12,400K', '1K']);
  });
});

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
});
```

3. Run it and watch it fail (`./api`, `pmOf` and `hrefPm` do not exist):

```
cd station-ui && npx vitest run src/v3/pm/shell.test.tsx
```

4. Write the api module. In `station-ui/src/v3/pm/api.ts`:

```ts
// station-ui/src/v3/pm/api.ts — PM 外框打的三條路（plan index 的共用介面；route 由 D 組做）：任務列、一個任務的需求線、跨任務的需求／commit／證據列。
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
export type ThreadPayload = {
  stamp: string; state: 'ok' | 'before-design' | 'no-ids' | 'legacy'; reqs: ThreadReq[];
  stages: { stage: string; plain: Plain | null }[]; gate: { question: string; options: string[] } | null;
};
export type ThreadKind = 'req' | 'commit' | 'evidence';
// /threads 的一列：任務的 stamp、專案與標題，加上那一個 R、commit 或證據項目本身的欄位（kind 決定是哪一種）。
export type ThreadsRow = { stamp: string; project: string; title: string } & Record<string, unknown>;
export type ThreadsPage = { rows: ThreadsRow[]; next: string | null };

const opt = (k: string, v: string | null | undefined): Record<string, string> => (v ? { [k]: v } : {});
export const tasksPath = (cursor?: string | null) => '/station/v3/tasks?' + new URLSearchParams({ ...opt('cursor', cursor), limit: '100' });
export const threadPath = (id: string) => '/station/v3/s/' + encodeURIComponent(id) + '/thread';
export const threadsPath = (kind: ThreadKind, cursor?: string | null, project?: string | null) =>
  '/station/v3/threads?' + new URLSearchParams({ kind, ...opt('cursor', cursor), limit: '100', ...opt('project', project) });

export const fetchTasks = (cursor?: string | null) => getJson<TasksPage>(tasksPath(cursor));
export const fetchThread = (id: string) => getJson<ThreadPayload>(threadPath(id));
export const fetchThreads = (kind: ThreadKind, cursor?: string | null, project?: string | null) => getJson<ThreadsPage>(threadsPath(kind, cursor, project));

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

6. Write the shell. In `station-ui/src/v3/pm/Shell.tsx`:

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

7. Write the shell styles. In `station-ui/src/v3/pm/shell.css`:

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

8. Wire the entry. In `station-ui/src/v3/main.tsx`, replace everything from the `import { pageOf }` line through the end of `V3App` with:

```tsx
import { pageOf } from './pages';
import { pmOf, useV3Route } from './route';
import type { V3Page } from './route';
import { Shell } from './Shell';
import { PM_NAME, PmShell } from './pm/Shell';

// pm/index.ts 登記任務 tab（pm-tasks）；pm-tabs/index.ts 是 F 組的其他 tab，還不在就不載。
import.meta.glob(['./home/index.ts', './task/index.ts', './review/index.ts', './pm/index.ts', './pm-tabs/index.ts'], { eager: true });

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

9. Run it and watch it pass, then the two suites the old shell is held to, then the types:

```
cd station-ui && npx vitest run src/v3/pm/shell.test.tsx
cd station-ui && npx vitest run src/v3/shell.test.tsx src/v3/api.test.ts
cd station-ui && npx tsc --noEmit
```

10. Commit.

## Task 2: The detail panel

**Covers:** R13, R17
**Flows:** F2, F3, F4, F5
**Components:** button

**Files:**
- Modify: `station-ui/src/v3/pm/Detail.tsx` — `Detail`, `Chain`, `SEVEN`: detail-head, detail-gate with gate-actions, detail-thread, detail-code, detail-spend
- Modify: `station-ui/src/v3/pm/detail.css` — panel layout, the 640 px full page and the pinned approve bar
- Read: `station-ui/src/v3/api.ts` — `postForm`, `usePoll`, `resetApi`
- Read: `station-ui/src/v3/route.ts` — `hrefPm`, `hrefV3`
- Read: `station-ui/src/v3/pm/api.ts` — `threadPath`, `tokText`, `TaskRow`, `ThreadPayload`, `ThreadReq`
- Read: `station-ui/src/v3/pm/fixtures.ts` — `rowOf`, `threadOf`, `serve`
- Test: `station-ui/src/v3/pm/Detail.test.tsx`

**Interfaces:**
- Consumes: `threadPath(id: string): string`, `tokText(n): string`, `TaskRow`, `ThreadPayload`, `ThreadReq` from Task 1's `pm/api.ts`; `hrefPm(tab, id?, query?)` from Task 1's `route.ts`; `postForm(path, fields): Promise<{ ok: boolean; status: number; text: string }>` and `usePoll` from `station-ui/src/v3/api.ts`; `rowOf`, `threadOf`, `serve` from Task 1's `pm/fixtures.ts`.
- Produces: `Detail({ id: string; row: TaskRow | null; onClose(): void })`, `SEVEN: string[]` (the seven stages, in order) in `pm/Detail.tsx`.

**Dispatch:** implementer, opus — the task is architectural, so opus is the floor; the code is in the plan.

1. Write the failing test. In `station-ui/src/v3/pm/Detail.test.tsx`:

```tsx
// station-ui/src/v3/pm/Detail.test.tsx — 任務右側詳情（design §3 R13）：gate 區與去批准、需求線矩陣與「缺」、程式做了什麼、花費、舊任務頁連結。
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetApi } from '../api';
import type { ThreadPayload } from './api';
import { Detail } from './Detail';
import { rowOf, serve, threadOf } from './fixtures';

beforeEach(() => resetApi());
afterEach(() => vi.unstubAllGlobals());

const Q = 'Verify -> Audit | fankeel : 帶著 R3 的缺口進 audit 嗎？';
const posted = (f: ReturnType<typeof serve>) =>
  f.mock.calls.filter((c) => String(c[0]) === '/answer').map((c) => Object.fromEntries(new URLSearchParams(String((c[1] as RequestInit).body))));
function open(thread: ThreadPayload | Response, post: () => Response = () => new Response('ok')) {
  const f = serve((url) => (url === '/answer' ? post() : thread));
  render(<Detail id="T1" row={rowOf('T1')} onClose={() => {}} />);
  return f;
}

describe('Detail', () => {
  it("reads the row's session thread and draws the gate, the matrix, the commits and the spend", async () => {
    const f = open(threadOf());
    await waitFor(() => expect(screen.getByText(Q)).toBeTruthy());
    expect(String(f.mock.calls[0][0])).toBe('/station/v3/s/s-T1/thread');
    expect(document.querySelector('.sd-step[data-at="cur"]')?.textContent).toBe('verify');
    expect(document.querySelector('[data-block="gate-actions"] [data-action="approve"]')?.textContent).toBe('去批准');
    expect(screen.getByText('退回 build 補 R3')).toBeTruthy();
    expect(screen.getByText('推播走 lib/webpush.js，失敗時直接丟掉')).toBeTruthy();
    const r1 = document.querySelector('[data-req="R1"]') as HTMLElement;
    expect(r1.textContent).toContain('lib/');
    expect(r1.textContent).toContain('verify 1 行');
    const r3 = document.querySelector('[data-req="R3"]') as HTMLElement;
    expect([...r3.querySelectorAll('.pm-miss')].map((e) => e.textContent)).toEqual(['缺', '缺']);
    expect(r3.querySelector('td.num')?.textContent).toBe('8');
    expect(screen.getByText('為什麼：推播服務偶爾回 503，馬上重送多半成功')).toBeTruthy();
    expect(screen.getByText('為什麼：commit 訊息沒寫')).toBeTruthy();
    expect(screen.getByText('另外 7 個 commit')).toBeTruthy();
    expect(document.querySelector('[data-block="detail-spend"] .pm-big')?.textContent).toBe('980K');
    expect(document.querySelector('[data-action="open-task-page"]')?.getAttribute('href')).toBe('#/task/s-T1?tab=files');
  });

  it("去批准 sends the recommended option once, with the row's session and root", async () => {
    const f = open(threadOf());
    const go = await screen.findByText('去批准');
    fireEvent.click(go);
    await waitFor(() => expect(screen.getByText('已送出「Go to Audit」')).toBeTruthy());
    fireEvent.click(go);
    expect(posted(f)).toEqual([{ nonce: '', id: 's-T1', root: 'F:/ws/fankeel', answers: JSON.stringify({ [Q]: 'Go to Audit (Recommended)' }) }]);
  });

  it('a refused answer says why and leaves 去批准 to press again', async () => {
    open(threadOf(), () => new Response('boom', { status: 500 }));
    fireEvent.click(await screen.findByText('去批准'));
    await waitFor(() => expect(screen.getByText('沒送出：station 回了 500')).toBeTruthy());
    expect((screen.getByText('去批准') as HTMLButtonElement).disabled).toBe(false);
  });

  it.each([
    ['before-design', 'design 站之後才有需求線'],
    ['legacy', '舊格式，沒有需求線'],
  ] as const)('a %s thread says %s and has no approve', async (state, text) => {
    open(threadOf({ state, reqs: [], gate: null }));
    await waitFor(() => expect(screen.getByText(text)).toBeTruthy());
    expect(document.querySelector('[data-action="approve"]')).toBeNull();
  });

  it('a spec with no R ids gives one row marked 缺', async () => {
    open(threadOf({ state: 'no-ids', reqs: [] }));
    await waitFor(() => expect(screen.getByText('spec 沒有 R 編號')).toBeTruthy());
    expect(document.querySelector('[data-block="detail-thread"] .pm-miss')?.textContent).toBe('缺');
  });

  it('with the row not loaded yet, 去批准 waits and says why', async () => {
    serve(() => threadOf());
    render(<Detail id="s-T9" row={null} onClose={() => {}} />);
    expect(((await screen.findByText('去批准')) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('這個任務還沒載到，載到才能批准')).toBeTruthy();
  });

  it('a failed thread read says so in the thread block', async () => {
    open(new Response(JSON.stringify({ error: 'no such task' }), { status: 404 }));
    await waitFor(() => expect(document.querySelector('[data-block="detail-thread"][data-state="error"]')?.textContent).toContain('no such task'));
  });
});
```

2. Run it and watch it fail (`./Detail` does not exist):

```
cd station-ui && npx vitest run src/v3/pm/Detail.test.tsx
```

3. Write the panel. In `station-ui/src/v3/pm/Detail.tsx`:

```tsx
// station-ui/src/v3/pm/Detail.tsx — 任務右側詳情（design §3 R13；mockup.html 的 detail-head、detail-gate、gate-actions、detail-thread、detail-code、detail-spend）。
// 選到一列才讀 /station/v3/s/<id>/thread（R20，D 組的 route）：id 是這個任務第一個 session，列還沒載到時用網址上的 id。
// 去批准送 gate 的 (Recommended) 選項，走 ../api.ts 的 postForm('/answer')，與 GateAnswer 送的欄位相同。640 寬以下整頁蓋上、批准列釘在底部（detail.css）。
import { useState } from 'react';
import { postForm, usePoll } from '../api';
import { hrefPm, hrefV3 } from '../route';
import { threadPath, tokText } from './api';
import type { Plain, TaskRow, ThreadPayload, ThreadReq } from './api';
import './detail.css';

export const SEVEN = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
const PLAIN: [keyof Plain, string][] = [['done', '做了'], ['result', '結果'], ['decide', '要你決定'], ['risk', '風險']];
const EMPTY = { 'before-design': 'design 站之後才有需求線', 'no-ids': 'spec 沒有 R 編號', legacy: '舊格式，沒有需求線' } as const;
const bare = (o: string) => o.replace(/\s*\(Recommended\)\s*$/i, '');
const recOf = (opts: string[]) => opts.find((o) => bare(o) !== o) ?? opts[0] ?? null;
const Miss = () => <span className="pm-miss">缺</span>;
const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ block: 'start' });

export function Chain({ route, stage }: { route: string[]; stage: string | null }) {
  const steps = route.length ? route : SEVEN;
  const at = stage ? steps.indexOf(stage) : -1;
  return (
    <span className="pm-chain" aria-label={'七站，現在在 ' + (stage ?? '—')}>
      {steps.map((s, i) => <span key={s} className="sd-step" data-done={i < at || undefined} data-at={i === at ? 'cur' : undefined}>{s}</span>)}
    </span>
  );
}

type Send = { kind: 'idle' | 'busy' } | { kind: 'sent'; label: string } | { kind: 'fail'; why: string };

function GateBox({ row, sid, thread }: { row: TaskRow | null; sid: string; thread: ThreadPayload }) {
  const [st, setSt] = useState<Send>({ kind: 'idle' });
  const g = thread.gate;
  const said = thread.stages.filter((s) => s.plain);
  if (!g && said.length === 0) return null;
  const rec = g ? recOf(g.options) : null;
  const send = async (label: string) => {
    if (!g || !row || st.kind === 'busy' || st.kind === 'sent') return;
    setSt({ kind: 'busy' });
    const r = await postForm('/answer', { id: sid, root: row.root, answers: JSON.stringify({ [g.question]: label }) });
    setSt(r.ok ? { kind: 'sent', label: bare(label) } : { kind: 'fail', why: r.status === 409 ? '這關已經不在等了' : r.status === 0 ? 'station 沒回應，再按一次' : 'station 回了 ' + r.status });
  };
  const off = !row || st.kind === 'sent';
  const note = !row ? '這個任務還沒載到，載到才能批准' : st.kind === 'sent' ? '已送出「' + st.label + '」' : st.kind === 'fail' ? '沒送出：' + st.why : '去批准送出「' + bare(rec ?? '') + '」';
  return (
    <section className="pm-sec" data-block="detail-gate" aria-labelledby="pm-g-h">
      <h3 id="pm-g-h">{g ? '這個 gate 要你批准' : '前幾站說過什麼'} {row?.stage && <small>{row.stage}</small>}</h3>
      {g && <p className="pm-ask" dir="auto">{g.question}</p>}
      {g && rec && (
        <div className="pm-act" data-block="gate-actions">
          <button type="button" className="pm-btn" data-primary="" data-action="approve" disabled={off} aria-busy={st.kind === 'busy' || undefined} aria-describedby="pm-g-st" onClick={() => void send(rec)}>{st.kind === 'busy' ? '批准中' : '去批准'}</button>
          {g.options.filter((o) => o !== rec).map((o) => <button key={o} type="button" className="pm-btn" data-action="answer-other" disabled={off} onClick={() => void send(o)}>{bare(o)}</button>)}
          <p id="pm-g-st" role="status" className="pm-gst" data-state={st.kind}>{note}</p>
        </div>
      )}
      {said.length > 0 && (
        <details className="pm-prev" open>
          <summary>前幾站說過什麼 <small>{said.length} 站</small></summary>
          <ol>{said.map((s) => <li key={s.stage}><b>{s.stage}</b>{PLAIN.map(([k, l]) => <span key={k}><em>{l}</em>{s.plain?.[k]}</span>)}</li>)}</ol>
        </details>
      )}
    </section>
  );
}

function ReqRow({ r }: { r: ThreadReq }) {
  return (
    <tr data-req={r.id}>
      <th scope="row"><b>{r.id}</b> <span dir="auto">{r.text}</span></th>
      <td>{r.components.length ? r.components.map((c) => <span key={c} className="pm-tag">{c}</span>) : <span className="pm-dim">{r.tasks.length ? '未列檔案' : '—'}</span>}</td>
      <td>{r.tasks.length ? r.tasks.map((t) => <span key={t.n} title={t.name}>T{t.n} </span>) : <Miss />}</td>
      <td className="num">{r.commits.length ? r.commits.length + r.more.commits : <Miss />}</td>
      <td>{r.evidence.length ? <span className="pm-ok">verify {r.evidence.length + r.more.evidence} 行</span> : <Miss />}</td>
    </tr>
  );
}

function ThreadBox({ thread }: { thread: ThreadPayload }) {
  if (thread.state === 'before-design' || thread.state === 'legacy') {
    return <section className="pm-sec" data-block="detail-thread" data-state="empty" id="pm-th"><h3>需求線</h3><p className="pm-empty">{EMPTY[thread.state]}</p></section>;
  }
  const rs = thread.reqs;
  const gaps = thread.state === 'no-ids' ? 1 : rs.filter((r) => r.gaps.length > 0).length;
  const span = rs.length ? rs[0].id + (rs.length > 1 ? '–' + rs[rs.length - 1].id : '') + ' · ' : '';
  return (
    <section className="pm-sec" data-block="detail-thread" id="pm-th" aria-labelledby="pm-t-h">
      <h3 id="pm-t-h">需求線 <small>{span}{gaps ? '缺 ' + gaps : '都對上了'}</small><a href={hrefPm('reqs')}>在需求表看</a></h3>
      <table className="pm-mx">
        <thead><tr><th scope="col">需求</th><th scope="col">元件</th><th scope="col">任務</th><th scope="col" className="num">commit</th><th scope="col">證據</th></tr></thead>
        <tbody>{thread.state === 'no-ids' ? <tr><th scope="row">{EMPTY['no-ids']}</th><td colSpan={4}><Miss /></td></tr> : rs.map((r) => <ReqRow key={r.id} r={r} />)}</tbody>
      </table>
    </section>
  );
}

function CodeBox({ thread }: { thread: ThreadPayload }) {
  const seen = new Map<string, ThreadReq['commits'][number]>();
  for (const r of thread.reqs) for (const c of r.commits) if (!seen.has(c.sha)) seen.set(c.sha, c);
  const list = [...seen.values()];
  const more = thread.reqs.reduce((n, r) => n + r.more.commits, 0) + Math.max(0, list.length - 6);
  return (
    <section className="pm-sec" data-block="detail-code" id="pm-dc" aria-labelledby="pm-c-h">
      <h3 id="pm-c-h">程式做了什麼 <small>{list.length + more} commit</small><a href={hrefPm('commits')}>在 Commit 表看</a></h3>
      {list.length === 0 ? <p className="pm-empty">還沒有帶需求編號的 commit</p> : (
        <ul className="pm-cm">{list.slice(0, 6).map((c) => (
          <li key={c.sha}>
            <code>{c.sha.slice(0, 7)}</code><span dir="auto">{c.subject}</span>
            <span className="pm-why">{c.why ? '為什麼：' + c.why : <span className="pm-dim">為什麼：commit 訊息沒寫</span>}</span>
            {c.files[0] && <span className="pm-at" title={c.files.join('\n')}>{c.files[0]}</span>}
          </li>
        ))}</ul>
      )}
      {more > 0 && <a href={hrefPm('commits')}>另外 {more} 個 commit</a>}
    </section>
  );
}

export function Detail({ id, row, onClose }: { id: string; row: TaskRow | null; onClose(): void }) {
  const sid = row?.sessions[0] ?? id;
  const { data, error } = usePoll<ThreadPayload>(threadPath(sid), 15000);
  const title = row?.title || id;
  return (
    <aside className="pm-detail" data-block="detail" aria-label="任務詳情">
      <div className="pm-dhead" data-block="detail-head">
        <nav aria-label="位置" className="pm-crumb">
          <button type="button" onClick={onClose}>任務</button><span aria-hidden="true">&gt;</span>
          <span aria-current="page" className="truncate" title={title}>{title}</span>
        </nav>
        <button type="button" className="pm-x" aria-label="關閉詳情" data-action="close-detail" onClick={onClose}>×</button>
        <h2 dir="auto">{title}</h2>
        {row && <p className="pm-dim">{row.project} · plan {row.planTotal ? row.planDone + '/' + row.planTotal : '—'} · {row.stage ?? '—'}</p>}
        <Chain route={row?.route ?? []} stage={row?.stage ?? null} />
        <p className="pm-jump">
          <button type="button" onClick={() => jump('pm-th')}>需求線</button>
          <button type="button" onClick={() => jump('pm-dc')}>程式</button>
          <button type="button" onClick={() => jump('pm-ds')}>花費</button>
          <a href={hrefV3('task', sid, { tab: 'files' })} data-action="open-task-page">檔案、diff、對話、派工 ›</a>
        </p>
      </div>
      {error && !data ? (
        <section className="pm-sec" data-block="detail-thread" data-state="error"><h3>需求線</h3><p role="alert">讀不到需求線：{error}。15 秒後會自己再讀。</p></section>
      ) : !data ? (
        <section className="pm-sec" data-block="detail-thread" data-state="loading" aria-busy="true"><h3>需求線</h3><span className="sk" /><span className="sk" /></section>
      ) : (
        <><GateBox row={row} sid={sid} thread={data} /><ThreadBox thread={data} /><CodeBox thread={data} /></>
      )}
      <section className="pm-sec" data-block="detail-spend" id="pm-ds" aria-labelledby="pm-s-h">
        <h3 id="pm-s-h">花費 <small>到目前</small><a href={hrefPm('spend')}>在花費表看</a></h3>
        <p><span className="pm-big">{tokText(row?.tokens)}</span> token</p>
        <p className="pm-dim">各站 token 與同類中位數在花費表看。</p>
      </section>
    </aside>
  );
}
```

4. Write the panel styles. In `station-ui/src/v3/pm/detail.css`:

```css
/* station-ui/src/v3/pm/detail.css — 任務右側詳情（mockup.html 的 .ke-detail、.ke-sec、.ph-actbar）：寬時 440 寬的右欄，640 以下整頁蓋上、批准列釘在底部。 */
.pm-detail { flex: 0 0 440px; overflow-y: auto; border-inline-start: 1px solid var(--border); background: var(--background); }
.pm-dhead { position: relative; padding: 16px; border-bottom: 1px solid var(--border); }
.pm-crumb { display: flex; gap: 6px; align-items: center; min-width: 0; padding-inline-end: 44px; font-size: 12px; color: var(--muted-foreground); }
.pm-crumb button, .pm-jump > * { display: inline-flex; align-items: center; min-height: 44px; padding: 0 8px; border: 0; background: none; font-size: 13px; text-decoration: underline; cursor: pointer; }
.pm-x { position: absolute; top: 8px; inset-inline-end: 8px; min-width: 44px; min-height: 44px; border: 0; background: none; cursor: pointer; }
.pm-dhead h2 { margin: 8px 0 4px; font-size: 18px; }
.pm-dim, .pm-empty, .pm-why { color: var(--muted-foreground); font-size: 13px; }
.pm-chain { display: flex; flex-wrap: wrap; gap: 8px; margin: 8px 0; }
.pm-chain [data-at='cur'] { color: var(--foreground); font-weight: 600; }
.pm-jump { display: flex; flex-wrap: wrap; gap: 4px; margin: 0; }
.pm-sec { padding: 16px; border-bottom: 1px solid var(--border); }
.pm-sec h3 { display: flex; gap: 8px; align-items: baseline; margin: 0 0 8px; font-size: 15px; }
.pm-sec h3 a { margin-inline-start: auto; font-size: 12px; font-weight: 400; }
.pm-ask { margin: 0 0 12px; }
.pm-act { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.pm-btn { min-height: 44px; padding: 0 16px; border: 1px solid var(--border); border-radius: 8px; background: var(--background); cursor: pointer; }
.pm-btn[data-primary] { border-color: var(--primary); background: var(--primary); color: var(--primary-foreground); font-weight: 600; }
.pm-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.pm-gst { flex-basis: 100%; margin: 0; font-size: 12px; color: var(--muted-foreground); }
.pm-gst[data-state='fail'] { color: var(--destructive); }
.pm-prev ol { display: grid; gap: 8px; margin: 8px 0 0; padding: 0; list-style: none; }
.pm-prev li { display: grid; gap: 2px; font-size: 13px; }
.pm-prev em { margin-inline-end: 6px; font-style: normal; color: var(--muted-foreground); }
.pm-mx { width: 100%; border-collapse: collapse; font-size: 13px; }
.pm-mx th, .pm-mx td { padding: 6px 4px; border-top: 1px solid var(--border); text-align: start; vertical-align: top; }
.pm-mx .num { text-align: end; font-variant-numeric: tabular-nums; }
.pm-tag { display: inline-block; margin-inline-end: 4px; padding: 0 6px; border: 1px solid var(--border); border-radius: 4px; font-size: 12px; }
.pm-miss { color: var(--destructive); font-weight: 600; }
.pm-ok { color: var(--sd-ok); }
.pm-cm { display: grid; gap: 10px; margin: 0 0 8px; padding: 0; list-style: none; font-size: 13px; }
.pm-cm li { display: grid; gap: 2px; }
.pm-at { font-family: var(--font-mono); font-size: 12px; overflow-wrap: anywhere; }
.pm-big { font-size: 28px; font-weight: 600; font-variant-numeric: tabular-nums; }
@media (max-width: 640px) {
  .pm-detail { position: fixed; inset: 0; z-index: 40; flex: none; padding-bottom: 88px; border: 0; }
  .pm-act { position: fixed; inset-inline: 0; bottom: 0; justify-content: flex-end; padding: 12px; border-top: 1px solid var(--border); background: var(--background); }
}
```

5. Run it and watch it pass, then the types:

```
cd station-ui && npx vitest run src/v3/pm/Detail.test.tsx
cd station-ui && npx tsc --noEmit
```

6. Commit.

## Task 3: The 任務 tab — filters, table and the selected row

**Covers:** R12, R17
**Flows:** F1, F4
**Components:** button

**Files:**
- Modify: `station-ui/src/v3/pm/Tasks.tsx` — `TasksTab`, `pick`, `Steps`: task-pane, task-filters, task-table and its empty, filtered-empty, loading and error states; mounts `Detail`
- Modify: `station-ui/src/v3/pm/tasks.css` — table, filters, seven-segment bar, the 640 px cards
- Modify: `station-ui/src/v3/pm/index.ts` — `registerPage('pm-tasks', TasksTab)`
- Read: `station-ui/src/v3/api.ts` — `usePoll`, `resetApi`
- Read: `station-ui/src/v3/pages.ts` — `registerPage`
- Read: `station-ui/src/v3/route.ts` — `goPm`, `hrefPm`
- Read: `station-ui/src/v3/pm/api.ts` — `fetchTasks`, `tasksPath`, `tokText`, `TaskRow`, `TasksPage`
- Read: `station-ui/src/v3/pm/Detail.tsx` — `Detail`, `SEVEN`
- Read: `station-ui/src/v3/pm/Shell.tsx` — `TASKS_MS`
- Read: `station-ui/src/v3/pm/fixtures.ts` — `rowOf`, `threadOf`, `serve`
- Test: `station-ui/src/v3/pm/Tasks.test.tsx`

**Interfaces:**
- Consumes: `fetchTasks(cursor?: string | null): Promise<TasksPage>`, `tasksPath(cursor?)`, `tokText(n)`, `TaskRow`, `TasksPage` from Task 1's `pm/api.ts`; `goPm`, `hrefPm` from Task 1's `route.ts`; `TASKS_MS` from Task 1's `pm/Shell.tsx`; `Detail({ id, row, onClose })`, `SEVEN` from Task 2's `pm/Detail.tsx`; `rowOf`, `threadOf`, `serve` from Task 1's `pm/fixtures.ts`.
- Produces: `TasksTab({ id: string | null; query: URLSearchParams })` registered as page `pm-tasks`; `pick(rows: TaskRow[], q: URLSearchParams): TaskRow[]`; `Steps({ r: TaskRow })`.

**Dispatch:** implementer, opus — the task is architectural, so opus is the floor; the code is in the plan.

1. Write the failing test. In `station-ui/src/v3/pm/Tasks.test.tsx`:

```tsx
// station-ui/src/v3/pm/Tasks.test.tsx — 任務 tab（design §3 R12）：篩選與排序、欄位、空與讀不到、點一列開詳情、載入更多、專案下拉。
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetApi } from '../api';
import { rowOf, serve, threadOf } from './fixtures';
import { pick, TasksTab } from './Tasks';

beforeEach(() => resetApi());
afterEach(() => { vi.unstubAllGlobals(); location.hash = ''; });

const ROWS = [
  rowOf('T1'),
  rowOf('T2', { title: '成員頁照片延遲載入', project: 'ymlab-site', state: 'running', stage: 'build', planDone: 2, planTotal: 6, gaps: 0, tokens: 6_238_000, sessions: ['s-T2a', 's-T2b'] }),
  rowOf('T3', { title: '部署腳本改用 rsync', project: 'lab-notes', state: 'stopped', stage: 'design', planDone: 0, planTotal: 0, gaps: 0, tokens: 0 }),
  rowOf('T4', { title: '首頁改成三欄', state: 'done', stage: 'land', gaps: 6 }),
];
const q = (s: string) => new URLSearchParams(s);
const stamps = (rows: { stamp: string }[]) => rows.map((r) => r.stamp);
const urls = (f: ReturnType<typeof serve>) => f.mock.calls.map((c) => String(c[0]));

describe('pick', () => {
  it('filters by segment, project, stage and text, and sorts', () => {
    expect(stamps(pick(ROWS, q('')))).toEqual(['T1', 'T2']);
    expect(stamps(pick(ROWS, q('seg=wait')))).toEqual(['T1']);
    expect(stamps(pick(ROWS, q('seg=stop')))).toEqual(['T3']);
    expect(stamps(pick(ROWS, q('seg=all&project=fankeel')))).toEqual(['T1', 'T4']);
    expect(stamps(pick(ROWS, q('seg=all&stage=build')))).toEqual(['T2']);
    expect(stamps(pick(ROWS, q('seg=all&q=s-t2b')))).toEqual(['T2']);
    expect(stamps(pick(ROWS, q('seg=all&sort=tokens')))).toEqual(['T2', 'T1', 'T4', 'T3']);
    expect(stamps(pick(ROWS, q('seg=all&sort=gaps')))).toEqual(['T4', 'T1', 'T2', 'T3']);
  });
});

describe('TasksTab', () => {
  it('draws one row per task with its columns, and the segment counts', async () => {
    serve(() => ({ rows: ROWS, next: null }));
    render(<TasksTab id={null} query={q('seg=all')} />);
    await waitFor(() => expect(document.querySelectorAll('[data-block="task-table"] tbody tr')).toHaveLength(4));
    const [t1, , t3] = [...document.querySelectorAll('tbody tr')] as HTMLElement[];
    expect([...t1.children].map((c) => c.textContent)).toEqual(['等你批准', '手機推播失敗時重試三次再放棄', 'fankeel', 'verify', '6/6', '980K', '缺 1']);
    expect([...t3.children].slice(4).map((c) => c.textContent)).toEqual(['—', '0', '—']);
    expect([...document.querySelectorAll('[data-seg] em')].map((e) => e.textContent)).toEqual(['2', '1', '1', '4']);
    expect(t1.querySelector('[data-action="open-row"]')?.getAttribute('href')).toBe('#/pm/tasks/T1?seg=all');
  });

  it('says 還沒有任務 with no rows, and 讀不到任務表 on a failed read', async () => {
    serve(() => ({ rows: [], next: null }));
    const { unmount } = render(<TasksTab id={null} query={q('')} />);
    await waitFor(() => expect(screen.getByText('還沒有任務')).toBeTruthy());
    unmount();
    resetApi();
    serve(() => new Response(JSON.stringify({ error: 'builder threw' }), { status: 500 }));
    render(<TasksTab id={null} query={q('')} />);
    await waitFor(() => expect(document.querySelector('[data-block="task-table"][data-state="error"]')?.textContent).toContain('builder threw'));
  });

  it('a filter that matches nothing says so', async () => {
    serve(() => ({ rows: ROWS, next: null }));
    render(<TasksTab id={null} query={q('seg=wait&project=lab-notes')} />);
    await waitFor(() => expect(screen.getByText('沒有符合篩選的任務')).toBeTruthy());
  });

  it('a row picked by one of its sessions opens the detail beside the table', async () => {
    const f = serve((url) => (url.includes('/thread') ? threadOf() : { rows: ROWS, next: null }));
    render(<TasksTab id="s-T2b" query={q('')} />);
    await waitFor(() => expect(document.querySelector('[data-block="detail"] h2')?.textContent).toBe('成員頁照片延遲載入'));
    expect(document.querySelector('[data-on] [data-action="open-row"]')?.getAttribute('aria-current')).toBe('true');
    await waitFor(() => expect(urls(f)).toContain('/station/v3/s/s-T2a/thread'));
  });

  it('載入更多 asks for the next cursor and adds its rows', async () => {
    const f = serve((url) => (url.includes('cursor=c2') ? { rows: [rowOf('T9', { title: '第二頁的任務' })], next: null } : { rows: ROWS, next: 'c2' }));
    render(<TasksTab id={null} query={q('seg=all')} />);
    fireEvent.click(await screen.findByText('載入更多'));
    await waitFor(() => expect(screen.getByText('第二頁的任務')).toBeTruthy());
    expect(urls(f)).toContain('/station/v3/tasks?cursor=c2&limit=100');
    expect(screen.queryByText('載入更多')).toBeNull();
  });

  it('the project dropdown writes ?project= into the hash', async () => {
    serve(() => ({ rows: ROWS, next: null }));
    render(<TasksTab id={null} query={q('')} />);
    const sel = document.querySelector('[data-action="pm-project"]') as HTMLSelectElement;
    await waitFor(() => expect(sel.options.length).toBe(4));
    fireEvent.change(sel, { target: { value: 'ymlab-site' } });
    expect(location.hash).toBe('#/pm/tasks?project=ymlab-site');
  });
});
```

2. Run it and watch it fail (`./Tasks` does not exist):

```
cd station-ui && npx vitest run src/v3/pm/Tasks.test.tsx
```

3. Write the tab. In `station-ui/src/v3/pm/Tasks.tsx`:

```tsx
// station-ui/src/v3/pm/Tasks.tsx — 任務 tab（design §3 R12；mockup.html 的 task-pane、task-filters、task-table）：跨專案一列一個任務，
// 篩選 進行中／等你批准／停了沒收／全部 與 專案、站、排序；點一列在右側開 Detail（#/pm/tasks/<stamp>）。640 寬以下表格改卡片（tasks.css）。
// 第一頁與外框共用 usePoll(tasksPath())；「載入更多」用 fetchTasks(next) 往下接，一頁 100 列。
import { useMemo, useState } from 'react';
import { usePoll } from '../api';
import { goPm, hrefPm } from '../route';
import { fetchTasks, tasksPath, tokText } from './api';
import type { TaskRow, TasksPage } from './api';
import { Detail, SEVEN } from './Detail';
import { TASKS_MS } from './Shell';
import './tasks.css';

const SEGS: { seg: string; label: string; on: (r: TaskRow) => boolean }[] = [
  { seg: 'run', label: '進行中', on: (r) => r.state === 'running' || r.state === 'gate' },
  { seg: 'wait', label: '等你批准', on: (r) => r.state === 'gate' },
  { seg: 'stop', label: '停了沒收', on: (r) => r.state === 'stopped' },
  { seg: 'all', label: '全部', on: () => true },
];
const STATE: Record<TaskRow['state'], string> = { running: '在跑', gate: '等你批准', stopped: '停了', done: '落地' };
const SORTS: Record<string, string> = { recent: '最近有動靜', tokens: 'token 多到少', gaps: '缺最多' };

export function pick(rows: TaskRow[], q: URLSearchParams): TaskRow[] {
  const seg = SEGS.find((s) => s.seg === q.get('seg')) ?? SEGS[0];
  const project = q.get('project');
  const stage = q.get('stage');
  const text = (q.get('q') ?? '').toLowerCase();
  const out = rows.filter((r) => seg.on(r) && (!project || r.project === project) && (!stage || r.stage === stage)
    && (!text || [r.title, r.project, r.stamp, ...r.sessions].join(' ').toLowerCase().includes(text)));
  if (q.get('sort') === 'tokens') out.sort((a, b) => b.tokens - a.tokens);
  if (q.get('sort') === 'gaps') out.sort((a, b) => b.gaps - a.gaps);
  return out;
}

export function Steps({ r }: { r: TaskRow }) {
  const s = r.route.length ? r.route : SEVEN;
  const at = r.stage ? s.indexOf(r.stage) : -1;
  return (
    <span className="pm-stage">
      <span className="pm-steps" aria-hidden="true">{s.map((x, i) => <i key={x} data-s={i < at ? 'd' : i === at ? 'c' : undefined} />)}</span>
      <span>{r.stage ?? '—'}</span>
    </span>
  );
}

function Line({ r, on, href }: { r: TaskRow; on: boolean; href: string }) {
  const early = r.stage === 'survey' || r.stage === 'design';
  return (
    <tr className="pm-row" data-on={on || undefined}>
      <td><span className="pm-st" data-s={r.state}><i />{STATE[r.state]}</span></td>
      <th scope="row"><a href={href} aria-current={on ? 'true' : undefined} data-action="open-row"><b dir="auto" className="pm-name" title={r.title}>{r.title || r.stamp}</b></a></th>
      <td><span className="pm-pj truncate" dir="auto" title={r.project}>{r.project}</span></td>
      <td><Steps r={r} /></td>
      <td className="num">{r.planTotal ? r.planDone + '/' + r.planTotal : <span className="pm-dim" title="還沒有 plan">—</span>}</td>
      <td className="num">{tokText(r.tokens)}</td>
      <td className="num">{early ? <span className="pm-dim" title="design 站之後才有需求線">—</span> : r.gaps > 0 ? <span className="pm-miss">缺 {r.gaps}</span> : null}</td>
    </tr>
  );
}

export function TasksTab({ id, query }: { id: string | null; query: URLSearchParams }) {
  const { data, error } = usePoll<TasksPage>(tasksPath(), TASKS_MS);
  const [extra, setExtra] = useState<TasksPage | null>(null);
  const [moreErr, setMoreErr] = useState<string | null>(null);
  const rows = useMemo(() => [...(data?.rows ?? []), ...(extra?.rows ?? [])], [data, extra]);
  const next = extra ? extra.next : (data?.next ?? null);
  const shown = useMemo(() => pick(rows, query), [rows, query]);
  const sel = id ? (rows.find((r) => r.stamp === id || r.sessions.includes(id)) ?? null) : null;
  const projects = [...new Set(rows.map((r) => r.project))].sort();
  const seg = SEGS.find((s) => s.seg === query.get('seg')) ?? SEGS[0];
  const sort = query.get('sort') ?? 'recent';
  const set = (k: string, v: string | null) => {
    const n = new URLSearchParams(query);
    if (v) n.set(k, v);
    else n.delete(k);
    goPm('tasks', id, n);
  };
  const more = async () => {
    try {
      const p = await fetchTasks(next);
      setExtra({ rows: [...(extra?.rows ?? []), ...p.rows], next: p.next });
      setMoreErr(null);
    } catch (e) {
      setMoreErr(e instanceof Error ? e.message : String(e));
    }
  };
  const count = (on: (r: TaskRow) => boolean) => rows.filter(on).length;
  return (
    <div className="pm-tasks">
      <section className="pm-pane" data-block="task-pane" aria-labelledby="pm-h">
        <div className="pm-head">
          <h1 id="pm-h">任務</h1>
          <p><b>{count(SEGS[0].on)}</b> 個在動 · <b>{count(SEGS[1].on)}</b> 個等你批准 · <b>{count(SEGS[2].on)}</b> 個停了沒收</p>
        </div>
        <div className="pm-bar" data-block="task-filters">
          <div className="pm-seg" role="group" aria-label="狀態篩選">
            {SEGS.map((s) => <a key={s.seg} href={hrefPm('tasks', id, { ...Object.fromEntries(query), seg: s.seg })} data-seg={s.seg} aria-current={s === seg ? 'page' : undefined}>{s.label} <em>{count(s.on)}</em></a>)}
          </div>
          <label className="pm-dd"><span>專案</span>
            <select data-action="pm-project" value={query.get('project') ?? ''} onChange={(e) => set('project', e.target.value || null)}>
              <option value="">全部 {projects.length} 個</option>{projects.map((p) => <option key={p} value={p}>{p}</option>)}
            </select></label>
          <label className="pm-dd"><span>站</span>
            <select data-action="pm-stage" value={query.get('stage') ?? ''} onChange={(e) => set('stage', e.target.value || null)}>
              <option value="">全部</option>{SEVEN.map((s) => <option key={s} value={s}>{s}</option>)}
            </select></label>
          <label className="pm-dd"><span>排序</span>
            <select data-action="pm-sort" value={sort} onChange={(e) => set('sort', e.target.value === 'recent' ? null : e.target.value)}>
              {Object.entries(SORTS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select></label>
        </div>
        {error && !data ? (
          <div className="pm-tw" data-block="task-table" data-state="error" role="alert"><p className="pm-empty-h">讀不到任務表</p><p>{error}。15 秒後會自己再讀。</p></div>
        ) : !data ? (
          <div className="pm-tw" data-block="task-table" data-state="loading" aria-busy="true"><span className="sk" /><span className="sk" /><span className="sk" /></div>
        ) : rows.length === 0 ? (
          <div className="pm-tw" data-block="task-table" data-state="empty"><p className="pm-empty-h">還沒有任務</p><p>在任一個專案的 Claude Code 裡打 <code>/fankeel</code> 開一個任務，它會出現在這張表，帶著站別、plan n/m 和 token。</p></div>
        ) : shown.length === 0 ? (
          <div className="pm-tw" data-block="task-table" data-state="filtered-empty"><p className="pm-empty-h">沒有符合篩選的任務</p><p>換一個狀態，或 <a href={hrefPm('tasks')}>清除篩選</a> 看全部 {rows.length} 個。</p></div>
        ) : (
          <div className="pm-tw" data-block="task-table">
            <table className="pm-t">
              <caption className="sr-only">任務，依{SORTS[sort] ?? SORTS.recent}排序</caption>
              <thead><tr><th scope="col">狀態</th><th scope="col">任務</th><th scope="col">專案</th><th scope="col">站</th><th scope="col" className="num">plan n/m</th><th scope="col" className="num">token</th><th scope="col" className="num">需求線</th></tr></thead>
              <tbody>{shown.map((r) => <Line key={r.stamp} r={r} on={sel?.stamp === r.stamp} href={hrefPm('tasks', r.stamp, query)} />)}</tbody>
            </table>
            <div className="pm-foot">
              <span>{shown.length} 個任務 · token 合計 {tokText(shown.reduce((n, r) => n + r.tokens, 0))}</span>
              {next && <button type="button" className="pm-btn" data-action="load-more" onClick={() => void more()}>載入更多</button>}
              {moreErr && <span role="alert">沒載到下一頁：{moreErr}</span>}
            </div>
          </div>
        )}
      </section>
      {id && <Detail id={id} row={sel} onClose={() => goPm('tasks', null, query)} />}
    </div>
  );
}
```

4. Write the table styles. In `station-ui/src/v3/pm/tasks.css`:

```css
/* station-ui/src/v3/pm/tasks.css — 任務 tab（mockup.html 的 .ke-main、.ke-bar、.ke-t、.pc）：寬時表格，640 以下（305 手機頁）每列改成一張卡。 */
.pm-tasks { display: flex; flex: 1; min-width: 0; min-height: 0; }
.pm-pane { flex: 1; min-width: 0; overflow-y: auto; padding: 16px 20px; }
.pm-head h1 { margin: 0; font-size: 20px; }
.pm-head p { margin: 4px 0 12px; font-size: 13px; color: var(--muted-foreground); }
.pm-bar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 12px; }
.pm-seg { display: inline-flex; overflow: hidden; border: 1px solid var(--border); border-radius: 8px; }
.pm-seg a { display: inline-flex; align-items: center; gap: 4px; min-height: 44px; padding: 0 12px; font-size: 13px; }
.pm-seg a[aria-current='page'] { background: var(--accent); font-weight: 600; }
.pm-seg em, .pm-dd span { font-style: normal; font-size: 12px; color: var(--muted-foreground); }
.pm-dd { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 10px; border: 1px solid var(--border); border-radius: 8px; }
.pm-dd select { min-height: 40px; max-width: 160px; background: transparent; }
.pm-t { width: 100%; border-collapse: collapse; font-size: 13px; }
.pm-t th, .pm-t td { padding: 8px 6px; border-bottom: 1px solid var(--border); text-align: start; vertical-align: middle; }
.pm-t .num { text-align: end; font-variant-numeric: tabular-nums; }
.pm-row[data-on] { background: var(--accent); }
.pm-row a { display: flex; align-items: center; min-height: 44px; }
.pm-name { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.pm-st { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
.pm-st i { width: 8px; height: 8px; border-radius: 50%; background: var(--muted-foreground); }
.pm-st[data-s='running'] i { background: var(--sd-ok); }
.pm-st[data-s='gate'] i { background: var(--sd-warn); }
.pm-st[data-s='stopped'] i { background: var(--destructive); }
.pm-stage, .pm-steps { display: inline-flex; align-items: center; gap: 6px; }
.pm-steps { gap: 2px; }
.pm-steps i { width: 10px; height: 6px; border-radius: 2px; background: var(--border); }
.pm-steps i[data-s='d'] { background: var(--muted-foreground); }
.pm-steps i[data-s='c'] { background: var(--sd-warn); }
.pm-pj { display: block; max-width: 160px; }
.pm-foot { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; padding: 12px 0; font-size: 12px; color: var(--muted-foreground); }
.pm-empty-h { font-weight: 600; color: var(--foreground); }
@media (max-width: 640px) {
  .pm-pane { padding: 12px; }
  .pm-t thead { display: none; }
  .pm-t tr { display: grid; grid-template-columns: 1fr auto; gap: 4px 8px; padding: 10px 0; border-bottom: 1px solid var(--border); }
  .pm-t th, .pm-t td { padding: 0; border: 0; }
  .pm-t th[scope='row'] { grid-column: 1 / -1; order: -1; }
}
```

5. Register the tab. In `station-ui/src/v3/pm/index.ts`:

```ts
// station-ui/src/v3/pm/index.ts — PM 外框這組頁的入口：main.tsx 的 import.meta.glob 載入時登記任務 tab（pm-tasks）；F 組的 tab 在 pm-tabs/index.ts 登記 pm-<tab>。
import { registerPage } from '../pages';
import { TasksTab } from './Tasks';

registerPage('pm-tasks', TasksTab);
```

6. Run it and watch it pass, then the shell suites again (the glob now loads `pm/index.ts`), then the types:

```
cd station-ui && npx vitest run src/v3/pm/Tasks.test.tsx
cd station-ui && npx vitest run src/v3/pm/shell.test.tsx src/v3/shell.test.tsx src/v3/api.test.ts
cd station-ui && npx tsc --noEmit
```

7. Commit.

## Coverage

| R | promise | task |
|---|---|---|
| R11 | The station opens on a fixed left tab bar — 專案、任務、需求、Commit、證據、花費, 設定 at the bottom — with the 任務 tab selected and a search box in the top bar. | Task 1 |
| R12 | 任務 is one table across every project, one row per task (`task-<stamp>`, its sessions grouped): 狀態, 任務, 專案, 站 (seven-segment bar), plan n/m, token, 需求線 缺 n; filters 進行中／等你批准／停了沒收／全部, and 專案、站、排序 dropdowns. | Task 3 |
| R13 | Selecting a row opens the right panel: breadcrumb, the seven-station chain, the gate box (what it asks, each earlier stage's four plain lines, one 去批准 button), the 需求線 matrix, 程式做了什麼 with a 為什麼 line per commit, 花費 by stage against the median of finished tasks, and a link to the existing v3 task page for its files, diff, chat and dispatch tabs, which stay. | Task 2 |
| R17 | At 305 wide — the narrowest phone page `.fankeel/render.json` declares — the tabs move to a bottom bar, the table becomes cards, and the panel opens as a full page; render.json gains `pm-tasks` and `pm-tasks-305`. | Task 1 |
| R18 | `/v3#/task/<id>` and `/v3#/gate/<id>` open the new shell on that task; v2 stays at `/v2`. docs/01-guide/station.md describes the shell. | Task 1 |

R13's 花費 by stage against the median has no shape in 共用介面: Task 2 draws the task's total tokens and links to the 花費 tab (see the notes file). R17's cards are Task 3 and its full-page panel Task 2; its render.json pages are group G's. R18's docs page is group G's.
