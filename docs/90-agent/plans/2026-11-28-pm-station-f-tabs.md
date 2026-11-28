---
status: design-intent
task: task-20261127T225042
last_verified: 2026-11-28
---

# PM station — F tabs Implementation Plan

**Goal:** Build the five left-bar tabs other than 任務 — 專案, 需求, Commit, 證據, 花費 — as pages the new shell mounts under `#/pm/<tab>`.
**Architecture:** Everything lives in `station-ui/src/v3/pm-tabs/`, a sibling of group E's `pm/`. A pure `model.ts` holds the row types (structural copies of the index's `/station/v3/tasks` and `/station/v3/threads` shapes), the formatting helpers and a `usePages` hook that reads one 100-row page at a time through group E's `pm/api.ts`. `ProjectsTab` groups task rows by project; one `CrossTab` draws 需求, Commit or 證據 by `kind`; `SpendTab` wraps the existing `ReviewSpend` unchanged. `index.ts` registers them through the existing `pages.ts` registry as `pm-<tab>`.
**Tech Stack:** React 19.3.1, TypeScript 7.0.2 strict, Vite 8.3.8, Vitest 5.1.0 with jsdom 31.0.0, @testing-library/react 16.3.3, lucide-react 1.72.0 (station-ui/package.json).
**Spec:** [2026-11-28-pm-station-design.md](2026-11-28-pm-station-design.md) — §3 bullets 4–6
**Planned at:** 631993576

## Global Constraints

- No new dependency, no new hook, no new generated name (CONTRIBUTING.md:41). Every package in station-ui/package.json is pinned exact; use only what is there.
- Tests are Vitest in jsdom, picked up by `src/**/*.test.{ts,tsx}`, setup `./src/vitest-setup.ts` (station-ui/vite.config.ts:175-179). Run from `station-ui/`: `npx vitest run <file>`.
- TypeScript is `strict` with `@/*` → `./src/*` (station-ui/tsconfig.json:8,16); `npm run check` is `tsc --noEmit` over `src`, tests included.
- Every source file opens with one comment line `// station-ui/src/v3/... — <what it is, in Traditional Chinese>`, as every file in station-ui/src/v3 does (e.g. station-ui/src/v3/review/Spend.tsx:1).
- UI strings are Traditional Chinese; plan prose and identifiers are English.
- The tabs never call `fetch`: station-ui/src/v3/api.ts:1 makes the api module the only place that fetches, and the pm tabs go through group E's `station-ui/src/v3/pm/api.ts` (`fetchTasks(cursor?)`, `fetchThreads(kind, cursor?, project?)`), mocked in every test with `vi.mock('../pm/api', …)`.
- Owned paths: only `station-ui/src/v3/pm-tabs/` (index row F). `station-ui/src/v3/pm/`, `route.ts` and `main.tsx` are group E's; `assets/station-v3/` is group G's and is not rebuilt here; `station-ui/src/v3/review/Spend.tsx` is reused unchanged.
- 花費 reuses `ReviewSpend` (station-ui/src/v3/review/Spend.tsx:160) as is; its own controls keep writing `#/review/spend?…` through `goV3('spend', …)` (station-ui/src/v3/route.ts:36).
- Pages register with `registerPage(page: string, component: PageView)`, `PageView = (props: { id: string | null; query: URLSearchParams }) => JSX.Element` (station-ui/src/v3/pages.ts:4,8).
- Data-block names follow the mockup's vocabulary; the ones this group owns are pinned by the index's 共用介面: `tab-projects`, `tab-reqs`, `tab-commits`, `tab-evidence`, `tab-spend`, with `data-state` = `loading | error | empty | filtered-empty` as the mockup's states section uses (.fankeel/build/2026-11-28-pm-station/mockup.html:752-830).
- The task class is architectural: `dispatch.floor` is opus for every task here (lib/profile.js:549-551).
- An implementer runs only its own test file; the build loop runs the fast suite and commits with `node scripts/commit.js <commit file>` — paths one per line, a blank line, the message (scripts/commit.js:4-8).

## Risks

- `fetchTasks` / `fetchThreads` might not return `Promise<{ rows, next }>`, or E's exported row types may differ from the index's shapes — Tasks 1 and 2 — open `station-ui/src/v3/pm/api.ts` first; `model.ts` keeps its own structural types and casts the promise once at the call site, so only a non-Promise return or a renamed field breaks it.
- The tabs reach the screen only if E's `main.tsx` imports `./pm-tabs/index.ts` and renders `pageOf('pm-' + tab)` inside `<PmShell>`; nothing in 共用介面 says so — Task 3 — written to the notes file beside this plan; Task 3 tests the registration names, not E's mounting.
- `ReviewSpend` navigates to `#/review/spend?…`; unless E routes that hash into `<PmShell tab="spend">`, the first control click leaves the shell — Task 3 — same notes file; Task 3 checks only that the query reaches `ReviewSpend` unchanged.
- 只看缺 runs in the browser over the rows already loaded, not on the server: `/threads` takes no gap filter — Task 2 — 需求 keeps rows whose `gaps` is non-empty, Commit rows whose `why` is empty, 證據 rows whose `proof` is empty; 再載 100 列 stays while `next` is non-null so more rows can be pulled into the filter, and an empty result says `已載入的列裡沒有缺的。`
- A `kind=req` row carries no `commits` or `evidence` list (D's `itemsOf` drops them: `{ stamp, project, title, id, text, components, tasks, gaps, more }`), so 需求's commit and 證據 cells read `gaps` — `缺` when that hop is in it, `有` otherwise — not a count — Task 2.
- Group sums on 專案 cover only the loaded pages (100 rows each, 1,600 tasks a year) — Task 1 — the head line says `只算已載入的列` while `next` is non-null.

## Task 1: Shared model, usePages and the 專案 tab

**Files:**
- Modify: `station-ui/src/v3/pm-tabs/model.ts` — new: row types, `fmtK`, `planCell`, `stageSegs`, `groupByProject`, `taskHref`, `files3`, `STATE`, `usePages`
- Modify: `station-ui/src/v3/pm-tabs/ProjectsTab.tsx` — new: the 專案 tab, `StageBar`, `Gaps`
- Modify: `station-ui/src/v3/pm-tabs/tabs.css` — new: table, status dot, seven-segment bar, 缺 badge, skeleton, narrow cards
- Read: `station-ui/src/v3/pm/api.ts` — `fetchTasks(cursor?)`, group E's
- Read: `station-ui/src/v3/review/Spend.tsx` — the `f4-` CSS idiom and `sr-only` use it copies
- Test: `station-ui/src/v3/pm-tabs/model.test.ts`
- Test: `station-ui/src/v3/pm-tabs/ProjectsTab.test.tsx`

**Interfaces:**
- Consumes: `fetchTasks(cursor?: string): Promise<{ rows: TaskRow[]; next: string | null }>` from `station-ui/src/v3/pm/api.ts` (index 共用介面, group E)
- Produces: from `model.ts` — `type TaskState`, `type TaskRow`, `type Page<T> = { rows: T[]; next: string | null }`, `type Gap`, `type CommitItem`, `type EvidenceItem`, `type ReqItem`, `type Owner`, `type ThreadKind = 'req' | 'commit' | 'evidence'`, `type KindRow`, `type ProjectGroup`, `STATE: Record<TaskState, [string, string]>`, `fmtK(n: number): string`, `planCell(done: number, total: number): string`, `stageSegs(route: string[], stage: string, state: TaskState): ('d' | 'c' | '')[]`, `groupByProject(rows: TaskRow[]): ProjectGroup[]`, `taskHref(stamp: string): string`, `files3(files: string[]): { shown: string[]; rest: number }`, `usePages<T>(load: (cursor?: string) => Promise<Page<T>>, key: string): Pages<T>`; from `ProjectsTab.tsx` — `ProjectsTab(): JSX.Element`, `StageBar({ r }: { r: TaskRow })`, `Gaps({ n }: { n: number })`

**Components:** button
**Flows:** none — design.md's flow table rows F1–F5 all enter on the 任務 tab, group E's
**Covers:** R14
**Dispatch:** implementer, opus

1. Write the failing test for the model.

In `station-ui/src/v3/pm-tabs/model.test.ts`, write:

```ts
// station-ui/src/v3/pm-tabs/model.test.ts — 純函式與 usePages：token 寫成 K、plan n/m、七段站條、依專案分組加總、一頁一頁接、換 key 從頭讀、舊回應丟掉、讀不到留著已有的列。
import { describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { files3, fmtK, groupByProject, planCell, stageSegs, taskHref, usePages } from './model';
import type { Page, TaskRow } from './model';

const ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
const task = (stamp: string, project: string, o: Partial<TaskRow> = {}): TaskRow => ({ stamp, title: '任務 ' + stamp, project, root: 'F:/p/' + project, stage: 'build', route: ROUTE, state: 'running', planDone: 1, planTotal: 3, gaps: 0, tokens: 980_000, sessions: ['s-' + stamp], ...o });

describe('model', () => {
  it('writes tokens in K, plan as n/m or —, a task link into the shell, and the first three files', () => {
    expect([0, 420, 980_000, 12_400_000].map(fmtK)).toEqual(['0', '<1K', '980K', '12,400K']);
    expect([planCell(3, 5), planCell(0, 20), planCell(0, 0)]).toEqual(['3/5', '0/20', '—']);
    expect(taskHref('task-20261127T225042')).toBe('#/pm/tasks/task-20261127T225042');
    expect(files3(['a:1', 'b:2', 'c:3', 'd:4', 'e:5'])).toEqual({ shown: ['a:1', 'b:2', 'c:3'], rest: 2 });
  });
  it('marks earlier stations done, the current one c, and all of them done once the task landed', () => {
    expect(stageSegs(ROUTE, 'build', 'running')).toEqual(['d', 'd', 'd', 'c', '', '', '']);
    expect(stageSegs(ROUTE, 'land', 'done')).toEqual(['d', 'd', 'd', 'd', 'd', 'd', 'd']);
    expect(stageSegs(['survey', 'build', 'land'], 'nowhere', 'running')).toEqual(['', '', '']);
  });
  it('groups by project in first-seen order and sums count, plan and tokens', () => {
    const g = groupByProject([task('a', 'fankeel'), task('b', 'lab-notes', { planDone: 0, planTotal: 0, tokens: 0 }), task('c', 'fankeel', { planDone: 2, planTotal: 5, tokens: 20_000 })]);
    expect(g.map((x) => [x.project, x.count, x.planDone, x.planTotal, x.tokens])).toEqual([['fankeel', 2, 3, 8, 1_000_000], ['lab-notes', 1, 0, 0, 0]]);
    expect(g[0].rows.map((r) => r.stamp)).toEqual(['a', 'c']);
  });
});

describe('usePages', () => {
  it('reads the first page, appends the next on more(), and stops when next is null', async () => {
    const load = vi.fn((c?: string): Promise<Page<number>> => Promise.resolve(c ? { rows: [3], next: null } : { rows: [1, 2], next: 'p2' }));
    const { result } = renderHook(() => usePages(load, 'k'));
    await waitFor(() => expect(result.current.rows).toEqual([1, 2]));
    expect(result.current.next).toBe('p2');
    act(() => result.current.more());
    await waitFor(() => expect(result.current.rows).toEqual([1, 2, 3]));
    expect(result.current.next).toBeNull();
    expect(load.mock.calls.map((c) => c[0])).toEqual([undefined, 'p2']);
  });
  it('starts over when the key changes and drops the answer to the old key', async () => {
    const answers: Record<string, (p: Page<string>) => void> = {};
    const { result, rerender } = renderHook(({ k }) => usePages((_c?: string) => new Promise<Page<string>>((r) => { answers[k] = r; }), k), { initialProps: { k: 'a' } });
    rerender({ k: 'b' });
    expect(result.current.rows).toEqual([]);
    expect(result.current.loading).toBe(true);
    await act(async () => { answers.b({ rows: ['b1'], next: null }); });
    await act(async () => { answers.a({ rows: ['a1'], next: null }); });
    expect(result.current.rows).toEqual(['b1']);
  });
  it('keeps the rows it has and says why when a later page fails', async () => {
    const load = vi.fn((c?: string): Promise<Page<number>> => (c ? Promise.reject(new Error('503 serve down')) : Promise.resolve({ rows: [1], next: 'p2' })));
    const { result } = renderHook(() => usePages(load, 'k'));
    await waitFor(() => expect(result.current.rows).toEqual([1]));
    act(() => result.current.more());
    await waitFor(() => expect(result.current.error).toBe('503 serve down'));
    expect(result.current.rows).toEqual([1]);
    expect(result.current.loading).toBe(false);
    expect(result.current.next).toBe('p2');
  });
});
```

2. Run it and watch it fail (no `./model`):

```sh
cd station-ui && npx vitest run src/v3/pm-tabs/model.test.ts
```

3. Write the model.

In `station-ui/src/v3/pm-tabs/model.ts`, write:

```ts
// station-ui/src/v3/pm-tabs/model.ts — 專案、需求、Commit、證據 四個 tab 共用的型別與純函式（spec §3 第 4、6 條）：形狀照 plan index 的共用介面
// （/station/v3/tasks、/station/v3/threads），usePages 一次讀一頁 100 列、往後接；換 key 從頭讀，舊 key 的回應丟掉。
import { useCallback, useEffect, useRef, useState } from 'react';

export type TaskState = 'running' | 'gate' | 'stopped' | 'done';
export type TaskRow = { stamp: string; title: string; project: string; root: string; stage: string; route: string[]; state: TaskState; planDone: number; planTotal: number; gaps: number; tokens: number; sessions: string[] };
export type Page<T> = { rows: T[]; next: string | null };
export type Gap = 'task' | 'commit' | 'evidence';
export type CommitItem = { req: string; sha: string; subject: string; why: string; files: string[] };
export type EvidenceItem = { req: string; claim: string; proof: string };
/** kind=req 的列不帶 commits、evidence 清單（D 的 itemsOf 拿掉了），只有 gaps 與 more。 */
export type ReqItem = { id: string; text: string; components: string[]; tasks: { n: number; name: string; why: string }[]; gaps: Gap[]; more: { commits: number; evidence: number } };
export type Owner = { stamp: string; project: string; title: string };
export type ThreadKind = 'req' | 'commit' | 'evidence';
export type KindRow = { req: Owner & ReqItem; commit: Owner & CommitItem; evidence: Owner & EvidenceItem };
export type ProjectGroup = { project: string; rows: TaskRow[]; count: number; planDone: number; planTotal: number; tokens: number };
export type Pages<T> = { rows: T[]; next: string | null; loading: boolean; error: string | null; more(): void };

/** 狀態 → [mockup 的 data-s, 表上的字]。 */
export const STATE: Record<TaskState, [string, string]> = { running: ['run', '在跑'], gate: ['wait', '等你批准'], stopped: ['stop', '停了沒收'], done: ['done', '已落地'] };

export function fmtK(n: number): string {
  if (!(n > 0)) return '0';
  if (n < 1000) return '<1K';
  return Math.round(n / 1000).toLocaleString('en-US') + 'K';
}
export const planCell = (done: number, total: number): string => (total > 0 ? done + '/' + total : '—');
export function stageSegs(route: string[], stage: string, state: TaskState): ('d' | 'c' | '')[] {
  const at = route.indexOf(stage);
  return route.map((_, i) => (state === 'done' || (at >= 0 && i < at) ? 'd' : i === at ? 'c' : ''));
}
export function groupByProject(rows: TaskRow[]): ProjectGroup[] {
  const by = new Map<string, ProjectGroup>();
  for (const r of rows) {
    let g = by.get(r.project);
    if (!g) { g = { project: r.project, rows: [], count: 0, planDone: 0, planTotal: 0, tokens: 0 }; by.set(r.project, g); }
    g.rows.push(r); g.count++; g.planDone += r.planDone; g.planTotal += r.planTotal; g.tokens += r.tokens;
  }
  return [...by.values()];
}
export const taskHref = (stamp: string): string => '#/pm/tasks/' + encodeURIComponent(stamp);
export const files3 = (files: string[]): { shown: string[]; rest: number } => ({ shown: files.slice(0, 3), rest: Math.max(0, files.length - 3) });

type S<T> = { key: string; rows: T[]; next: string | null; loading: boolean; error: string | null };
/** load 每次 render 都可以是新的箭頭函式：存在 ref 裡，只有 key 變了才從頭讀。 */
export function usePages<T>(load: (cursor?: string) => Promise<Page<T>>, key: string): Pages<T> {
  const [s, set] = useState<S<T>>({ key, rows: [], next: null, loading: true, error: null });
  const ld = useRef(load), gen = useRef(0);
  ld.current = load;
  const run = useCallback((cursor: string | undefined, keep: T[]) => {
    const me = ++gen.current;
    set((p) => (cursor === undefined ? { key, rows: [], next: null, loading: true, error: null } : { ...p, loading: true, error: null }));
    ld.current(cursor).then(
      (pg) => { if (me === gen.current) set({ key, rows: keep.concat(pg.rows), next: pg.next, loading: false, error: null }); },
      (e: unknown) => { if (me === gen.current) set((p) => ({ ...p, loading: false, error: e instanceof Error ? e.message : String(e) })); },
    );
  }, [key]);
  useEffect(() => { run(undefined, []); }, [run]);
  const mine = s.key === key;
  return { rows: mine ? s.rows : [], next: mine ? s.next : null, loading: !mine || s.loading, error: mine ? s.error : null, more: () => { if (mine && s.next && !s.loading) run(s.next, s.rows); } };
}
```

4. Run it and watch it pass:

```sh
cd station-ui && npx vitest run src/v3/pm-tabs/model.test.ts
```

5. Write the failing test for the 專案 tab.

In `station-ui/src/v3/pm-tabs/ProjectsTab.test.tsx`, write:

```tsx
// station-ui/src/v3/pm-tabs/ProjectsTab.test.tsx — 專案 tab：依專案分組、組標題的任務數、n/m 與 token 加總、收合一組、再載 100 列、讀取中／讀不到／還沒有任務。
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { fetchTasks } from '../pm/api';
import type { TaskRow } from './model';
import { ProjectsTab } from './ProjectsTab';

vi.mock('../pm/api', () => ({ fetchTasks: vi.fn() }));
const ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
const task = (stamp: string, project: string, o: Partial<TaskRow> = {}): TaskRow => ({ stamp, title: '任務 ' + stamp, project, root: 'F:/p/' + project, stage: 'build', route: ROUTE, state: 'running', planDone: 1, planTotal: 3, gaps: 0, tokens: 980_000, sessions: ['s-' + stamp], ...o });
const answer = (rows: TaskRow[], next: string | null = null) => vi.mocked(fetchTasks).mockResolvedValueOnce({ rows, next } as never);
const tab = (c: HTMLElement) => c.querySelector('[data-block="tab-projects"]')!;
afterEach(() => vi.clearAllMocks());

describe('ProjectsTab', () => {
  it('groups the tasks by project, heads each group with its count, n/m sum and token sum, and links each task into the shell', async () => {
    answer([task('t1', 'fankeel'), task('t2', 'lab-notes', { state: 'gate', planDone: 0, planTotal: 0, gaps: 2, tokens: 0 }), task('t3', 'fankeel', { planDone: 2, planTotal: 5, tokens: 20_000 })]);
    const { container } = render(<ProjectsTab />);
    await waitFor(() => expect(container.querySelectorAll('tbody')).toHaveLength(2));
    expect([...container.querySelectorAll('.pm-gh button')].map((b) => b.textContent)).toEqual(['fankeel2 個任務 · plan 3/8 · 1,000K', 'lab-notes1 個任務 · plan — · 0']);
    expect(container.querySelector('.pm-head')?.textContent).toBe('專案2 個專案 · 3 個任務');
    expect(screen.getByRole('link', { name: '任務 t3' }).getAttribute('href')).toBe('#/pm/tasks/t3');
    const t2 = screen.getByRole('link', { name: '任務 t2' }).closest('tr')!;
    expect(within(t2).getByText('等你批准')).toBeTruthy();
    expect(t2.textContent).toContain('缺 2');
    expect(t2.querySelectorAll('.pm-steps i')).toHaveLength(7);
    expect(t2.querySelector('.pm-steps i.c')).not.toBeNull();
    expect(fetchTasks).toHaveBeenCalledTimes(1);
  });
  it('folds a group away and back from its head', async () => {
    answer([task('t1', 'fankeel'), task('t2', 'lab-notes')]);
    render(<ProjectsTab />);
    const head = await screen.findByRole('button', { name: /^fankeel/ });
    expect(head.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(head);
    expect(head.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('link', { name: '任務 t1' })).toBeNull();
    expect(screen.getByRole('link', { name: '任務 t2' })).toBeTruthy();
    fireEvent.click(head);
    expect(screen.getByRole('link', { name: '任務 t1' })).toBeTruthy();
  });
  it('再載 100 列 reads the next page with its cursor and folds it into the groups; the head says the sums cover only what is loaded', async () => {
    answer([task('t1', 'fankeel')], 'c2');
    answer([task('t2', 'fankeel', { tokens: 20_000 })]);
    const { container } = render(<ProjectsTab />);
    const more = await screen.findByRole('button', { name: '再載 100 列' });
    expect(container.querySelector('.pm-head p')?.textContent).toBe('1 個專案 · 1 個任務，只算已載入的列');
    fireEvent.click(more);
    await screen.findByRole('link', { name: '任務 t2' });
    expect(vi.mocked(fetchTasks).mock.calls.map((c) => c[0])).toEqual([undefined, 'c2']);
    expect(container.querySelector('.pm-gh button')?.textContent).toBe('fankeel2 個任務 · plan 2/6 · 1,000K');
    expect(screen.queryByRole('button', { name: '再載 100 列' })).toBeNull();
  });
  it('shows a grey block while loading, says why when the read fails, and says 還沒有任務 when there are none', async () => {
    vi.mocked(fetchTasks).mockReturnValueOnce(new Promise(() => {}) as never);
    const a = render(<ProjectsTab />);
    expect(tab(a.container).getAttribute('data-state')).toBe('loading');
    expect(tab(a.container).getAttribute('aria-busy')).toBe('true');
    a.unmount();
    vi.mocked(fetchTasks).mockRejectedValueOnce(new Error('503 serve down'));
    const b = render(<ProjectsTab />);
    expect((await screen.findByRole('alert')).textContent).toContain('讀不到任務：503 serve down');
    expect(tab(b.container).getAttribute('data-state')).toBe('error');
    b.unmount();
    answer([]);
    const c = render(<ProjectsTab />);
    expect(await screen.findByText('還沒有任務。')).toBeTruthy();
    expect(tab(c.container).getAttribute('data-state')).toBe('empty');
  });
});
```

6. Run it and watch it fail (no `./ProjectsTab`):

```sh
cd station-ui && npx vitest run src/v3/pm-tabs/ProjectsTab.test.tsx
```

7. Write the tab.

In `station-ui/src/v3/pm-tabs/ProjectsTab.tsx`, write:

```tsx
// station-ui/src/v3/pm-tabs/ProjectsTab.tsx — 專案 tab（spec §3 第 4 條）：任務表依專案分組，每組標題帶任務數、plan n/m 加總與 token 加總，點標題收合；
// 讀 fetchTasks 一頁 100 列，「再載 100 列」接下一頁，加總只算已載入的列。點任務進 #/pm/tasks/<stamp>。
import { useState } from 'react';
import { ChevronDown, CircleAlert } from 'lucide-react';
import { fetchTasks } from '../pm/api';
import { fmtK, groupByProject, planCell, stageSegs, STATE, taskHref, usePages } from './model';
import type { Page, TaskRow } from './model';
import './tabs.css';

export function StageBar({ r }: { r: TaskRow }) {
  return <span className="pm-stage"><span className="pm-steps" aria-hidden="true">{stageSegs(r.route, r.stage, r.state).map((c, i) => <i key={i} className={c || undefined} />)}</span><span>{r.stage}</span></span>;
}
export function Gaps({ n }: { n: number }) {
  return n > 0 ? <span className="pm-miss"><CircleAlert aria-hidden="true" />缺 {n}</span> : null;
}
function Row({ r }: { r: TaskRow }) {
  const [s, label] = STATE[r.state];
  return (
    <tr className="pm-row">
      <td><span className="pm-st" data-s={s}><i />{label}</span></td>
      <th scope="row"><a href={taskHref(r.stamp)} data-action="open-task"><b dir="auto" title={r.title}>{r.title}</b></a></th>
      <td><StageBar r={r} /></td>
      <td className="num">{planCell(r.planDone, r.planTotal)}</td>
      <td className="num">{fmtK(r.tokens)}</td>
      <td className="num"><Gaps n={r.gaps} /></td>
    </tr>
  );
}

export function ProjectsTab() {
  const p = usePages<TaskRow>((c) => fetchTasks(c) as Promise<Page<TaskRow>>, 'tasks');
  const [shut, setShut] = useState<Set<string>>(() => new Set());
  const groups = groupByProject(p.rows);
  const flip = (k: string) => setShut((o) => { const n = new Set(o); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const state = p.rows.length ? undefined : p.loading ? 'loading' : p.error ? 'error' : 'empty';
  return (
    <section className="pm-tab" data-block="tab-projects" data-state={state} aria-labelledby="pm-projects-h" aria-busy={p.loading || undefined}>
      <div className="pm-head"><h1 id="pm-projects-h">專案</h1>
        {p.rows.length > 0 && <p><b>{groups.length}</b> 個專案 · <b>{p.rows.length}</b> 個任務{p.next ? '，只算已載入的列' : ''}</p>}</div>
      {p.error && <p className="pm-err" role="alert"><CircleAlert aria-hidden="true" />讀不到任務：{p.error}。</p>}
      {state === 'loading' && <span className="pm-sk" />}
      {state === 'empty' && <p className="pm-note">還沒有任務。</p>}
      {groups.length > 0 && <div className="pm-tw" tabIndex={0} aria-label="依專案分組的任務，可捲動"><table className="pm-t">
        <caption className="sr-only">依專案分組的任務</caption>
        <thead><tr><th scope="col">狀態</th><th scope="col">任務</th><th scope="col">站</th><th scope="col" className="num">plan n/m</th><th scope="col" className="num">token</th><th scope="col" className="num">需求線</th></tr></thead>
        {groups.map((g) => { const open = !shut.has(g.project); return (
          <tbody key={g.project} data-project={g.project}>
            <tr className="pm-gh"><th scope="rowgroup" colSpan={6}>
              <button type="button" data-action="toggle-project" aria-expanded={open} onClick={() => flip(g.project)}><ChevronDown aria-hidden="true" /><b dir="auto">{g.project}</b><span>{g.count} 個任務 · plan {planCell(g.planDone, g.planTotal)} · {fmtK(g.tokens)}</span></button>
            </th></tr>
            {open && g.rows.map((r) => <Row key={r.stamp} r={r} />)}
          </tbody>); })}
      </table></div>}
      {p.next && <button type="button" className="pm-more" data-action="more" disabled={p.loading} onClick={p.more}>{p.loading ? '讀取中…' : '再載 100 列'}</button>}
    </section>
  );
}
```

8. Write the stylesheet.

In `station-ui/src/v3/pm-tabs/tabs.css`, write:

```css
/* station-ui/src/v3/pm-tabs/tabs.css — 專案、需求、Commit、證據 tab 的表格：mockup.html 的 ke-t、ke-st、ke-steps、ke-miss 照抄成 pm- 前綴（E 的 class 不在共用介面）；640 以下一列變一張卡。 */
.pm-tab { display: flex; flex-direction: column; gap: 12px; padding: 16px 20px; min-inline-size: 0; }
.pm-head { display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap; }
.pm-head h1 { margin: 0; font-size: 18px; font-weight: 600; }
.pm-head p { margin: 0; color: var(--muted-foreground); font-size: 13px; }
.pm-tw { overflow: auto; border: 1px solid var(--border); border-radius: 8px; }
.pm-t { inline-size: 100%; border-collapse: collapse; font-size: 13px; }
.pm-t th, .pm-t td { padding: 8px 10px; text-align: start; vertical-align: top; border-block-end: 1px solid var(--border); }
.pm-t thead th { position: sticky; inset-block-start: 0; background: var(--card); color: var(--muted-foreground); font-weight: 500; }
.pm-t .num { text-align: end; font-variant-numeric: tabular-nums; white-space: nowrap; }
.pm-t th[scope="row"] { max-inline-size: 48ch; font-weight: 400; }
.pm-t th[scope="row"] b { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-weight: 500; }
.pm-t a { color: inherit; text-decoration: none; }
.pm-t a:hover b, .pm-t a:focus-visible b { text-decoration: underline; }
.pm-gh th { background: var(--muted); }
.pm-gh button { display: flex; align-items: center; gap: 8px; inline-size: 100%; min-block-size: 32px; padding: 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; }
.pm-gh button svg { inline-size: 14px; block-size: 14px; transition: transform 0.15s; }
.pm-gh button[aria-expanded="false"] svg { transform: rotate(-90deg); }
.pm-gh span { color: var(--muted-foreground); font-variant-numeric: tabular-nums; }
.pm-st { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
.pm-st i { inline-size: 8px; block-size: 8px; border-radius: 50%; background: var(--muted-foreground); }
.pm-st[data-s="run"] i { background: oklch(0.72 0.15 150); }
.pm-st[data-s="wait"] i { background: oklch(0.8 0.15 85); }
.pm-st[data-s="stop"] i { background: oklch(0.65 0.2 25); }
.pm-stage { display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; }
.pm-steps { display: inline-flex; gap: 2px; }
.pm-steps i { inline-size: 10px; block-size: 6px; border-radius: 2px; background: var(--muted); }
.pm-steps i.d { background: var(--muted-foreground); }
.pm-steps i.c { background: var(--foreground); }
.pm-miss { display: inline-flex; align-items: center; gap: 4px; color: oklch(0.65 0.2 25); font-weight: 500; white-space: nowrap; }
.pm-miss svg { inline-size: 14px; block-size: 14px; }
.pm-err { display: flex; align-items: center; gap: 8px; margin: 0; color: oklch(0.65 0.2 25); }
.pm-err svg { inline-size: 16px; block-size: 16px; }
.pm-note { margin: 0; color: var(--muted-foreground); }
.pm-sk { display: block; block-size: 160px; border-radius: 8px; background: var(--muted); }
.pm-more { align-self: center; min-block-size: 32px; padding: 6px 14px; border: 1px solid var(--border); border-radius: 6px; background: var(--card); color: inherit; font: inherit; cursor: pointer; }
.pm-more:disabled { opacity: 0.6; cursor: default; }
@media (max-width: 640px) {
  .pm-tab { padding: 12px; }
  .pm-t thead { display: none; }
  .pm-t tr.pm-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 8px; padding: 8px 10px; border-block-end: 1px solid var(--border); }
  .pm-t tr.pm-row > * { padding: 0; border: 0; }
  .pm-t tr.pm-row > th { grid-column: 1 / -1; order: -1; max-inline-size: none; }
}
@media (prefers-reduced-motion: reduce) { .pm-gh button svg { transition: none; } }
```

9. Run both tests and watch them pass:

```sh
cd station-ui && npx vitest run src/v3/pm-tabs/model.test.ts src/v3/pm-tabs/ProjectsTab.test.tsx
```

10. Commit. Write `.fankeel/build/task-20261127T225042/scratch/commit-f1.md`:

```text
station-ui/src/v3/pm-tabs/model.ts
station-ui/src/v3/pm-tabs/model.test.ts
station-ui/src/v3/pm-tabs/ProjectsTab.tsx
station-ui/src/v3/pm-tabs/ProjectsTab.test.tsx
station-ui/src/v3/pm-tabs/tabs.css

feat(station-ui): pm 專案 tab — tasks grouped by project with count, n/m and token sums
```

```sh
node scripts/commit.js .fankeel/build/task-20261127T225042/scratch/commit-f1.md
```

## Task 2: The 需求、Commit、證據 cross-task tabs

**Files:**
- Modify: `station-ui/src/v3/pm-tabs/CrossTab.tsx` — new: one component drawing 需求, Commit or 證據 by `kind`
- Modify: `station-ui/src/v3/pm-tabs/cross.css` — new: filter bar, R id, component tags, sha and path:line, owner column
- Read: `station-ui/src/v3/pm-tabs/model.ts` — `usePages`, `taskHref`, `files3`, the row types (Task 1)
- Read: `station-ui/src/v3/pm-tabs/tabs.css` — the `pm-` table classes it reuses (Task 1)
- Read: `station-ui/src/v3/pm/api.ts` — `fetchThreads(kind, cursor?, project?)`, group E's
- Test: `station-ui/src/v3/pm-tabs/CrossTab.test.tsx`

**Interfaces:**
- Consumes: `fetchThreads(kind: 'req' | 'commit' | 'evidence', cursor?: string, project?: string): Promise<{ rows: …; next: string | null }>` from `station-ui/src/v3/pm/api.ts` (index 共用介面, group E); `usePages`, `taskHref`, `files3`, `type KindRow`, `type Owner`, `type Page`, `type ThreadKind` from Task 1's `model.ts`
- Produces: `CrossTab({ kind }: { kind: ThreadKind }): JSX.Element` in `CrossTab.tsx`

**Components:** button
**Flows:** none — the cross-task tabs are no row of design.md's flow table
**Covers:** R16
**Dispatch:** implementer, opus

1. Write the failing test.

In `station-ui/src/v3/pm-tabs/CrossTab.test.tsx`, write:

```tsx
// station-ui/src/v3/pm-tabs/CrossTab.test.tsx — 需求、Commit、證據 三個跨任務 tab：每列的格子、缺的那一段寫「缺」、所屬任務的連結、專案篩選送給 server、三個 tab 各自的只看缺、再載 100 列、讀不到。
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { fetchThreads } from '../pm/api';
import { CrossTab } from './CrossTab';

vi.mock('../pm/api', () => ({ fetchThreads: vi.fn() }));
const own = (stamp: string, project: string) => ({ stamp, project, title: '任務 ' + stamp });
const req = (id: string, o: object = {}) => ({ ...own('t1', 'fankeel'), id, text: '需求 ' + id, components: ['lib/'], tasks: [{ n: 1, name: 'thread', why: '串起來' }], gaps: [], more: { commits: 0, evidence: 0 }, ...o });
const answer = (rows: object[], next: string | null = null) => vi.mocked(fetchThreads).mockResolvedValueOnce({ rows, next } as never);
const cells = (el: HTMLElement) => [...el.closest('tr')!.children].map((c) => c.textContent);
afterEach(() => vi.clearAllMocks());

describe('CrossTab', () => {
  it('需求 lists each R with its components and tasks, reads 有 or 缺 for commit and evidence from gaps, and links its task', async () => {
    answer([req('R1'), req('R2', { ...own('t2', 'lab-notes'), components: [], tasks: [{ n: 3, name: 'x', why: '' }], gaps: ['evidence'] }), req('R3', { components: [], tasks: [], gaps: ['task', 'commit', 'evidence'] })]);
    const { container } = render(<CrossTab kind="req" />);
    await screen.findByText('需求 R1');
    expect(vi.mocked(fetchThreads).mock.calls[0]).toEqual(['req', undefined, undefined]);
    expect(cells(screen.getByText('需求 R1'))).toEqual(['R1 需求 R1', 'lib/', 'T1', '有', '有', '任務 t1fankeel']);
    expect(cells(screen.getByText('需求 R2'))).toEqual(['R2 需求 R2', '未列檔案', 'T3', '有', '缺', '任務 t2lab-notes']);
    expect(cells(screen.getByText('需求 R3'))).toEqual(['R3 需求 R3', '—', '缺', '缺', '缺', '任務 t1fankeel']);
    expect(screen.getByRole('link', { name: '任務 t2' }).getAttribute('href')).toBe('#/pm/tasks/t2');
    expect([...container.querySelectorAll('thead th')].map((t) => t.textContent)).toEqual(['需求', '元件', '任務', 'commit', '證據', '所屬任務']);
    expect(container.querySelector('[data-block="tab-reqs"]')?.getAttribute('data-kind')).toBe('req');
  });
  it('the 專案 select asks the server again with project= and keeps the other projects on offer; 只看缺 keeps only R rows with a gap', async () => {
    const r2 = req('R2', { ...own('t2', 'lab-notes'), gaps: ['evidence'] });
    answer([req('R1'), r2]);
    answer([r2]);
    render(<CrossTab kind="req" />);
    await screen.findByText('需求 R1');
    fireEvent.click(screen.getByRole('button', { name: '只看缺' }));
    expect(screen.getByRole('button', { name: '只看缺' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.queryByText('需求 R1')).toBeNull();
    expect(screen.getByText('需求 R2')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('專案'), { target: { value: 'lab-notes' } });
    await waitFor(() => expect(vi.mocked(fetchThreads).mock.calls[1]).toEqual(['req', undefined, 'lab-notes']));
    await screen.findByText('需求 R2');
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['全部專案', 'fankeel', 'lab-notes']);
  });
  it('says so when 只看缺 leaves nothing, and when a tab has no row at all', async () => {
    answer([req('R1')]);
    const a = render(<CrossTab kind="req" />);
    await screen.findByText('需求 R1');
    fireEvent.click(screen.getByRole('button', { name: '只看缺' }));
    expect(screen.getByText('已載入的列裡沒有缺的。')).toBeTruthy();
    expect(a.container.querySelector('[data-block="tab-reqs"]')?.getAttribute('data-state')).toBe('filtered-empty');
    a.unmount();
    answer([]);
    const b = render(<CrossTab kind="evidence" />);
    expect(await screen.findByText('還沒有證據列。')).toBeTruthy();
    expect(b.container.querySelector('[data-block="tab-evidence"]')?.getAttribute('data-state')).toBe('empty');
    expect(screen.getByRole('button', { name: '只看缺' }).getAttribute('aria-pressed')).toBe('false');
  });
  it('Commit shows the short sha, what it did, why, and the first three path:line with a count of the rest; an empty why is 缺', async () => {
    answer([{ ...own('t1', 'fankeel'), req: 'R1', sha: 'abcdef1234567', subject: 'feat: thread', why: '把 R 串成一條線', files: ['lib/thread.js:12', 'lib/thread.js:40', 'tests/thread.test.js:3', 'lib/plantasks.js:9'] }, { ...own('t2', 'lab-notes'), req: 'R2', sha: '0123456789', subject: 'fix: x', why: '', files: [] }]);
    const { container } = render(<CrossTab kind="commit" />);
    expect(cells(await screen.findByText('abcdef1'))).toEqual(['abcdef1', 'feat: thread', '把 R 串成一條線', 'lib/thread.js:12lib/thread.js:40tests/thread.test.js:3還有 1 個', '任務 t1fankeel']);
    expect(cells(screen.getByText('0123456'))[2]).toBe('缺');
    expect(vi.mocked(fetchThreads).mock.calls[0][0]).toBe('commit');
    expect([...container.querySelectorAll('thead th')].map((t) => t.textContent)).toEqual(['commit', '做了什麼', '為什麼', '檔案', '所屬任務']);
  });
  it('Commit 只看缺 keeps only the loaded commits with no why, and 再載 100 列 stays to pull in more', async () => {
    answer([{ ...own('t1', 'fankeel'), req: 'R1', sha: 'abcdef1234567', subject: 'a', why: '有理由', files: [] }, { ...own('t2', 'lab-notes'), req: 'R2', sha: '0123456789', subject: 'b', why: '', files: [] }], 'c2');
    render(<CrossTab kind="commit" />);
    await screen.findByText('abcdef1');
    fireEvent.click(screen.getByRole('button', { name: '只看缺' }));
    expect(screen.queryByText('abcdef1')).toBeNull();
    expect(cells(screen.getByText('0123456'))[2]).toBe('缺');
    expect(screen.getByRole('button', { name: '再載 100 列' })).toBeTruthy();
    expect(fetchThreads).toHaveBeenCalledTimes(1);
  });
  it('證據 只看缺 keeps only the loaded rows with no proof', async () => {
    answer([{ ...own('t1', 'fankeel'), req: 'R1', claim: '重試三次', proof: 'tests/thread.test.js:20' }, { ...own('t2', 'lab-notes'), req: 'R2', claim: '空清單不報錯', proof: '' }]);
    const { container } = render(<CrossTab kind="evidence" />);
    await screen.findByText('重試三次');
    fireEvent.click(screen.getByRole('button', { name: '只看缺' }));
    expect(screen.queryByText('重試三次')).toBeNull();
    expect(cells(screen.getByText('空清單不報錯'))).toEqual(['空清單不報錯', '缺', '任務 t2lab-notes']);
    expect(container.querySelector('[data-block="tab-evidence"]')?.getAttribute('data-state')).toBeNull();
  });
  it('證據 pages on with 再載 100 列 and its cursor, and keeps the rows and says why when that read fails', async () => {
    answer([{ ...own('t1', 'fankeel'), req: 'R1', claim: 'R1 重試三次', proof: 'tests/thread.test.js:20' }], 'c2');
    vi.mocked(fetchThreads).mockRejectedValueOnce(new Error('503 serve down'));
    render(<CrossTab kind="evidence" />);
    expect(cells(await screen.findByText('R1 重試三次'))).toEqual(['R1 重試三次', 'tests/thread.test.js:20', '任務 t1fankeel']);
    fireEvent.click(screen.getByRole('button', { name: '再載 100 列' }));
    expect((await screen.findByRole('alert')).textContent).toContain('讀不到證據：503 serve down');
    expect(screen.getByText('R1 重試三次')).toBeTruthy();
    expect(vi.mocked(fetchThreads).mock.calls[1]).toEqual(['evidence', 'c2', undefined]);
  });
});
```

2. Run it and watch it fail (no `./CrossTab`):

```sh
cd station-ui && npx vitest run src/v3/pm-tabs/CrossTab.test.tsx
```

3. Write the component.

In `station-ui/src/v3/pm-tabs/CrossTab.tsx`, write:

```tsx
// station-ui/src/v3/pm-tabs/CrossTab.tsx — 需求、Commit、證據 三個跨任務 tab（spec §3 第 6 條）：每個任務的 R 列、commit、證據列，各帶所屬任務與專案；
// 讀 fetchThreads(kind, cursor, project) 一頁 100 列。專案篩選送給 server；「只看缺」在瀏覽器裡篩已載入的列（需求看 gaps、Commit 看空的 why、證據看空的 proof），
// 「再載 100 列」照舊在。需求列不帶 commit、證據清單，那兩格照 gaps 寫「有」或「缺」。沒有的那一段寫「缺」，不留白。
import { useRef, useState } from 'react';
import { CircleAlert } from 'lucide-react';
import { fetchThreads } from '../pm/api';
import { files3, taskHref, usePages } from './model';
import type { KindRow, Owner, Page, ThreadKind } from './model';
import './tabs.css';
import './cross.css';

type AnyRow = KindRow[ThreadKind];
const TITLE: Record<ThreadKind, string> = { req: '需求', commit: 'Commit', evidence: '證據' };
const BLOCK: Record<ThreadKind, string> = { req: 'tab-reqs', commit: 'tab-commits', evidence: 'tab-evidence' };
const COLS: Record<ThreadKind, string[]> = { req: ['需求', '元件', '任務', 'commit', '證據'], commit: ['commit', '做了什麼', '為什麼', '檔案'], evidence: ['主張', '證據'] };
const EMPTY: Record<ThreadKind, string> = { req: '還沒有需求：design 站之後才有需求線。', commit: '還沒有帶需求編號的 commit。', evidence: '還沒有證據列。' };
const Miss = () => <span className="pm-miss"><CircleAlert aria-hidden="true" />缺</span>;
/** 只看缺留下哪些列：R 有缺的一段、commit 沒寫為什麼、證據沒有出處。 */
const GAP: { [K in ThreadKind]: (r: KindRow[K]) => boolean } = { req: (r) => r.gaps.length > 0, commit: (r) => !r.why, evidence: (r) => !r.proof };
const hasGap = (kind: ThreadKind, r: AnyRow): boolean => (GAP[kind] as (x: AnyRow) => boolean)(r);

function Owned({ o }: { o: Owner }) {
  return <td className="cx-own"><a href={taskHref(o.stamp)} data-action="open-task"><b dir="auto" title={o.title}>{o.title}</b></a><small dir="auto">{o.project}</small></td>;
}
function ReqCells({ r }: { r: KindRow['req'] }) {
  const g = new Set(r.gaps);
  return <>
    <th scope="row"><b className="cx-id">{r.id}</b> <span dir="auto">{r.text}</span></th>
    <td>{r.components.length ? r.components.map((c) => <span key={c} className="cx-tag">{c}</span>) : r.tasks.length ? <span className="pm-note">未列檔案</span> : '—'}</td>
    <td>{g.has('task') || !r.tasks.length ? <Miss /> : r.tasks.map((t) => 'T' + t.n).join(', ')}</td>
    <td>{g.has('commit') ? <Miss /> : '有'}</td>
    <td>{g.has('evidence') ? <Miss /> : '有'}</td>
  </>;
}
function CommitCells({ r }: { r: KindRow['commit'] }) {
  const f = files3(r.files);
  return <>
    <th scope="row"><code className="cx-sha">{r.sha.slice(0, 7)}</code></th>
    <td dir="auto">{r.subject}</td>
    <td dir="auto">{r.why || <Miss />}</td>
    <td>{f.shown.map((x) => <code key={x} className="cx-path">{x}</code>)}{f.rest > 0 && <small>還有 {f.rest} 個</small>}</td>
  </>;
}
function EvidenceCells({ r }: { r: KindRow['evidence'] }) {
  return <><th scope="row" dir="auto">{r.claim}</th><td dir="auto">{r.proof || <Miss />}</td></>;
}

export function CrossTab({ kind }: { kind: ThreadKind }) {
  const [project, setProject] = useState(''), [onlyGaps, setOnlyGaps] = useState(false);
  const p = usePages<AnyRow>((c) => fetchThreads(kind, c, project || undefined) as Promise<Page<AnyRow>>, kind + '|' + project);
  const seen = useRef(new Set<string>());
  for (const r of p.rows) seen.current.add(r.project);
  const projects = [...seen.current].sort();
  const rows = onlyGaps ? p.rows.filter((r) => hasGap(kind, r)) : p.rows;
  const state = rows.length ? undefined : p.loading ? 'loading' : p.error ? 'error' : p.rows.length ? 'filtered-empty' : 'empty';
  return (
    <section className="pm-tab" data-block={BLOCK[kind]} data-kind={kind} data-state={state} aria-labelledby="pm-cross-h" aria-busy={p.loading || undefined}>
      <div className="pm-head"><h1 id="pm-cross-h">{TITLE[kind]}</h1>{p.rows.length > 0 && <p>已載入 <b>{p.rows.length}</b> 列{p.next ? '，還有更多' : ''}</p>}</div>
      <div className="cx-bar" role="group" aria-label="篩選">
        <label className="cx-lab" htmlFor="cx-project">專案</label>
        <select id="cx-project" data-action="set-project" value={project} onChange={(e) => setProject(e.target.value)}>
          <option value="">全部專案</option>{projects.map((x) => <option key={x} value={x}>{x}</option>)}
        </select>
        <button type="button" className="cx-gap" data-action="only-gaps" aria-pressed={onlyGaps} onClick={() => setOnlyGaps(!onlyGaps)}>只看缺</button>
      </div>
      {p.error && <p className="pm-err" role="alert"><CircleAlert aria-hidden="true" />讀不到{TITLE[kind]}：{p.error}。</p>}
      {state === 'loading' && <span className="pm-sk" />}
      {state === 'empty' && <p className="pm-note">{EMPTY[kind]}</p>}
      {state === 'filtered-empty' && <p className="pm-note">已載入的列裡沒有缺的。</p>}
      {rows.length > 0 && <div className="pm-tw" tabIndex={0} aria-label={TITLE[kind] + '，可捲動'}><table className="pm-t">
        <caption className="sr-only">{TITLE[kind]}，每列帶所屬任務與專案</caption>
        <thead><tr>{COLS[kind].map((c) => <th key={c} scope="col">{c}</th>)}<th scope="col">所屬任務</th></tr></thead>
        <tbody>{rows.map((r, i) => (
          <tr key={r.stamp + ':' + i} className="pm-row">
            {kind === 'req' ? <ReqCells r={r as KindRow['req']} /> : kind === 'commit' ? <CommitCells r={r as KindRow['commit']} /> : <EvidenceCells r={r as KindRow['evidence']} />}
            <Owned o={r} />
          </tr>))}</tbody>
      </table></div>}
      {p.next && <button type="button" className="pm-more" data-action="more" disabled={p.loading} onClick={p.more}>{p.loading ? '讀取中…' : '再載 100 列'}</button>}
    </section>
  );
}
```

4. Write its stylesheet.

In `station-ui/src/v3/pm-tabs/cross.css`, write:

```css
/* station-ui/src/v3/pm-tabs/cross.css — 需求、Commit、證據 tab 自己的部分：篩選列、R 編號、元件標籤、sha 與 path:line、所屬任務欄。表格本身在 tabs.css。 */
.cx-bar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.cx-lab { color: var(--muted-foreground); font-size: 13px; }
.cx-bar select { max-inline-size: 24ch; min-block-size: 32px; padding: 4px 8px; border: 1px solid var(--border); border-radius: 6px; background: var(--card); color: inherit; font: inherit; }
.cx-gap { min-block-size: 32px; padding: 4px 10px; border: 1px solid var(--border); border-radius: 6px; background: var(--card); color: inherit; font: inherit; cursor: pointer; }
.cx-gap[aria-pressed="true"] { background: var(--foreground); color: var(--card); }
.cx-id { margin-inline-end: 4px; font-variant-numeric: tabular-nums; }
.cx-tag { display: inline-block; margin: 0 4px 2px 0; padding: 0 6px; border-radius: 4px; background: var(--muted); font-size: 12px; }
.cx-sha, .cx-path { font-family: ui-monospace, monospace; font-size: 12px; }
.cx-path { display: block; overflow-wrap: anywhere; }
.cx-own { min-inline-size: 16ch; max-inline-size: 32ch; }
.cx-own b { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; }
.cx-own small { color: var(--muted-foreground); }
```

5. Run it and watch it pass:

```sh
cd station-ui && npx vitest run src/v3/pm-tabs/CrossTab.test.tsx
```

6. Commit. Write `.fankeel/build/task-20261127T225042/scratch/commit-f2.md`:

```text
station-ui/src/v3/pm-tabs/CrossTab.tsx
station-ui/src/v3/pm-tabs/CrossTab.test.tsx
station-ui/src/v3/pm-tabs/cross.css

feat(station-ui): pm 需求、Commit、證據 tabs — cross-task rows with their task, project filter and 缺
```

```sh
node scripts/commit.js .fankeel/build/task-20261127T225042/scratch/commit-f2.md
```

## Task 3: The 花費 tab and the pm-<tab> registrations

**Files:**
- Modify: `station-ui/src/v3/pm-tabs/SpendTab.tsx` — new: wraps `ReviewSpend` unchanged
- Modify: `station-ui/src/v3/pm-tabs/index.ts` — new: `registerPage('pm-projects' | 'pm-reqs' | 'pm-commits' | 'pm-evidence' | 'pm-spend', …)`
- Read: `station-ui/src/v3/review/Spend.tsx` — `ReviewSpend({ query }: { id: string | null; query: URLSearchParams })`
- Read: `station-ui/src/v3/pages.ts` — `registerPage`, `PageView`
- Read: `station-ui/src/v3/pm/Shell.tsx` — `<PmShell tab>`'s tab names `projects | reqs | commits | evidence | spend`, which the `pm-<tab>` names follow (group E's)
- Read: `station-ui/src/v3/pm-tabs/ProjectsTab.tsx` — `ProjectsTab` (Task 1)
- Test: `station-ui/src/v3/pm-tabs/index.test.tsx`

**Interfaces:**
- Consumes: `ProjectsTab()` (Task 1), `CrossTab({ kind })` (Task 2), `ReviewSpend` from `station-ui/src/v3/review/Spend.tsx`, `registerPage(page: string, component: PageView)` from `station-ui/src/v3/pages.ts`
- Produces: `SpendTab({ query }: { query: URLSearchParams }): JSX.Element`; page names `pm-projects`, `pm-reqs`, `pm-commits`, `pm-evidence`, `pm-spend` in the `pages.ts` registry, for E's shell to fetch with `pageOf('pm-' + tab)` (see the notes file beside this plan)

**Components:** none
**Flows:** none — 花費 is no row of design.md's flow table
**Covers:** R15
**Dispatch:** implementer, opus

1. Write the failing test.

In `station-ui/src/v3/pm-tabs/index.test.tsx`, write:

```tsx
// station-ui/src/v3/pm-tabs/index.test.tsx — 五個 tab 的登記名：pm-<tab> 各畫自己的 tab；花費 tab 把外框給的 query 原樣交給現有的花費頁。
import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { registerPage } from '../pages';
import type { PageView } from '../pages';

vi.mock('../pages', () => ({ registerPage: vi.fn() }));
vi.mock('../pm/api', () => ({ fetchTasks: vi.fn(() => new Promise(() => {})), fetchThreads: vi.fn(() => new Promise(() => {})) }));
vi.mock('../review/Spend', () => ({ ReviewSpend: ({ query }: { id: string | null; query: URLSearchParams }) => <p data-testid="spend">{query.toString()}</p> }));

describe('pm tabs', () => {
  it('registers pm-projects, pm-reqs, pm-commits, pm-evidence and pm-spend, each drawing its own tab', async () => {
    await import('./index');
    const got = new Map(vi.mocked(registerPage).mock.calls as [string, PageView][]);
    expect([...got.keys()]).toEqual(['pm-projects', 'pm-reqs', 'pm-commits', 'pm-evidence', 'pm-spend']);
    const draw = (k: string, q = '') => render(got.get(k)!({ id: null, query: new URLSearchParams(q) })).container;
    expect(draw('pm-projects').querySelector('[data-block="tab-projects"]')).not.toBeNull();
    for (const [k, kind] of [['pm-reqs', 'req'], ['pm-commits', 'commit'], ['pm-evidence', 'evidence']]) expect(draw(k).querySelector('[data-block="tab-' + k.slice(3) + '"]')?.getAttribute('data-kind')).toBe(kind);
    expect(draw('pm-spend', 'days=7&by=model').querySelector('[data-block="tab-spend"] [data-testid="spend"]')?.textContent).toBe('days=7&by=model');
  });
});
```

2. Run it and watch it fail (no `./index`):

```sh
cd station-ui && npx vitest run src/v3/pm-tabs/index.test.tsx
```

3. Write the 花費 tab.

In `station-ui/src/v3/pm-tabs/SpendTab.tsx`, write:

```tsx
// station-ui/src/v3/pm-tabs/SpendTab.tsx — 花費 tab（spec §3 第 5 條）：外框裡放現有的 v3 花費頁（review/Spend.tsx），不重做；
// query 照外框路由給的那份傳下去，花費頁自己的期間、依什麼分、帳號照舊寫 #/review/spend 的 hash query。
import { ReviewSpend } from '../review/Spend';

export function SpendTab({ query }: { query: URLSearchParams }) {
  return <div className="pm-spend" data-block="tab-spend"><ReviewSpend id={null} query={query} /></div>;
}
```

4. Write the registrations.

In `station-ui/src/v3/pm-tabs/index.ts`, write:

```ts
// station-ui/src/v3/pm-tabs/index.ts — 左側 tab 除了「任務」以外的五個在這裡登記（pages.ts 的 registerPage），名字是 pm-<tab>；
// 外框（group E 的 main.tsx）照 #/pm/<tab> 取 pageOf('pm-' + tab) 放進 <PmShell tab={tab}>。三個跨任務 tab 各帶 key，換 tab 時篩選從頭來。
import { createElement } from 'react';
import { registerPage } from '../pages';
import { CrossTab } from './CrossTab';
import { ProjectsTab } from './ProjectsTab';
import { SpendTab } from './SpendTab';

registerPage('pm-projects', () => createElement(ProjectsTab));
registerPage('pm-reqs', () => createElement(CrossTab, { kind: 'req', key: 'req' }));
registerPage('pm-commits', () => createElement(CrossTab, { kind: 'commit', key: 'commit' }));
registerPage('pm-evidence', () => createElement(CrossTab, { kind: 'evidence', key: 'evidence' }));
registerPage('pm-spend', ({ query }) => createElement(SpendTab, { query }));
```

5. Run it, then the whole tabs folder and the type check, and watch them pass:

```sh
cd station-ui && npx vitest run src/v3/pm-tabs/ && npx tsc --noEmit
```

6. Commit. Write `.fankeel/build/task-20261127T225042/scratch/commit-f3.md`:

```text
station-ui/src/v3/pm-tabs/SpendTab.tsx
station-ui/src/v3/pm-tabs/index.ts
station-ui/src/v3/pm-tabs/index.test.tsx

feat(station-ui): pm 花費 tab reuses the v3 spend page; register the five pm-<tab> pages
```

```sh
node scripts/commit.js .fankeel/build/task-20261127T225042/scratch/commit-f3.md
```

## Coverage

| R | promise | task |
|---|---|---|
| R14 | 專案 is the 任務 table grouped by project, with each group's task count, n/m sum and token sum. | Task 1 |
| R15 | 花費 opens the existing spend page (`/v3#/review/spend`) inside the shell. | Task 3 |
| R16 | 需求、Commit、證據 are cross-task tables: every task's `R` rows, commits and evidence rows, each with its task and project, filterable by project and 缺. | Task 2 (只看缺 on all three, over the loaded pages) |
