---
status: design-intent
task: task-20261127T225042
last_verified: 2026-11-28
---

# PM station — group E2 detail Implementation Plan

**Goal:** Build the 任務 tab — one table across every project with its filters — and the right detail panel with the gate, the requirement thread, the commits, each stage's spend against the median and each stage's report, in `station-ui/src/v3/pm/`.
**Architecture:** `pm/Tasks.tsx` registers itself as page `pm-tasks`, which group E1's `main.tsx` eager-globs and draws inside `<PmShell>`; it polls the first tasks page on the same `usePoll(tasksPath())` path as the shell and mounts `<Detail>` for the selected row. `Detail` polls `/station/v3/s/<session id>/thread` with the row's `sessions[0]` (group D lists the session holding the open gate first), draws the payload's `spend` per stage beside its median, and reads a stage report through `/station/files/read` only when its `<details>` opens. CSS media queries at 640 px turn the table into cards and the panel into a full page with the approve bar pinned.
**Tech Stack:** React 19.3.1, TypeScript 7.0.2, Vite 8.3.8 (one IIFE per bundle), Vitest 5.1.0 with jsdom 31.0.0 and @testing-library/react 16.3.3, Tailwind 4.3.5 (`sr-only`, `truncate`), versions pinned in `station-ui/package.json`.
**Spec:** [2026-11-28-pm-station-design.md](2026-11-28-pm-station-design.md)
**Planned at:** 631993576

## Global Constraints

- Dependencies are pinned exact in `station-ui/package.json` devDependencies; add none.
- Every source file opens with a `// station-ui/src/v3/<path> — <purpose in Traditional Chinese>` comment, as every file under `station-ui/src/v3/` does (`station-ui/src/v3/api.ts:1`).
- Only `station-ui/src/v3/api.ts` calls `fetch` or posts a form (`station-ui/src/v3/api.ts:1`): the panel posts through its `postForm`, polling goes through its `usePoll(path, ms)`, one-off reads go through group E1's `pm/api.ts`.
- The v3 bundle is one IIFE with no dynamic import: `shell.test.tsx:404` asserts `app.js` does not contain `import(`. No `React.lazy`, no `import()`.
- `station-ui/src/v3/shell.test.tsx:224-369` clears every page and then expects the old `<Shell>`; `pm/Tasks.tsx` registers `pm-tasks` at import, and `clearPages()` removes it again, so those assertions keep holding.
- Touch targets are at least 44 px (`min-h-11`, `shell.test.tsx:99`); a `.truncate` span carries its full text as `title` (`shell.test.tsx:100`, `:326`).
- Tokens are shown in K units (`980K`, `12,400K`; `0` stays `0`) through E1's `tokText`, as the 0.266.1 design direction does.
- `data-block` names this group draws are the mockup's literals: `task-pane`, `task-filters`, `task-table`, `detail`, `detail-head`, `detail-gate`, `detail-thread`, `detail-code`, `detail-spend`, `gate-actions`; the approve control carries `data-action="approve"`.
- UI strings are Traditional Chinese as `.fankeel/build/2026-11-28-pm-station/mockup.html` writes them.
- Group E1's `route.ts`, `main.tsx`, `pm/api.ts`, `pm/Shell.tsx`, `pm/shell.css` and `pm/fixtures.ts` are read, never changed here.
- `assets/station-v3/` is group G's: do not run `npm run build`. The task runs only its own test files, the shell suites, and `npx tsc --noEmit`.

## Risks

- `/station/v3/s/<id>/thread` takes a session id, not a stamp (group D, `scripts/station.js:977-981`) — Task 1 — the panel passes the row's `sessions[0]`; before the row has loaded it passes the URL's id only when that is not a stamp (`/^\d{8}T\d{6}$/`), and waits otherwise.
- 去批准 posts `/answer` with `id = sessions[0]`; a row whose first session is not the gate holder gets a 409 — Task 1 — group D's `/station/v3/tasks` orders the gate holder first (共用介面), and a 409 says 這關已經不在等了 rather than failing silently.
- A stage report is read through the existing `/station/files/read?project=<root>&path=<path>` route (`station-ui/src/lib/files.ts:30`, `scripts/station.js:868`), which answers `{ path, size, binary, tooBig, text, claimedBy }` — Task 1 — the report is fetched only when its `<details>` opens, and a `null` text says why.
- `spend.median` is `null` for a project with no finished task — Task 1 — a test draws that payload and expects `—` in the median column.
- The old `<Shell>` tests must keep passing once E1's glob finds `pm/Tasks.tsx` — Task 1 — the last step runs `src/v3/pm/shell.test.tsx` and `src/v3/shell.test.tsx` unchanged.

## Task 1: The 任務 tab and its detail panel

**Covers:** R12, R13, R17, R22
**Flows:** F1, F2, F3, F4, F5
**Components:** button

**Files:**
- Modify: `station-ui/src/v3/pm/Detail.tsx` — `Detail`, `Chain`, `SEVEN`, `SpendBox`: detail-head, detail-gate with gate-actions and each stage's report on open, detail-thread, detail-code, detail-spend with each stage's tokens beside the median
- Modify: `station-ui/src/v3/pm/Tasks.tsx` — `TasksTab`, `pick`, `Steps`: task-pane, task-filters, task-table and its empty, filtered-empty, loading and error states; mounts `Detail`; registers itself as `pm-tasks`
- Modify: `station-ui/src/v3/pm/pm.css` — table, filters, seven-segment bar, panel; the 640 px cards, full-page panel and pinned approve bar
- Read: `station-ui/src/v3/api.ts` — `postForm`, `usePoll`, `resetApi`
- Read: `station-ui/src/v3/pages.ts` — `registerPage`
- Read: `station-ui/src/v3/route.ts` — group E1's `goPm`, `hrefPm`; `hrefV3`
- Read: `station-ui/src/v3/pm/api.ts` — group E1's: `fetchTasks`, `fetchReport`, `tasksPath`, `threadPath`, `tokText`, `Plain`, `Spend`, `TaskRow`, `TasksPage`, `ThreadPayload`, `ThreadReq`
- Read: `station-ui/src/v3/pm/Shell.tsx` — group E1's `TASKS_MS`
- Read: `station-ui/src/v3/pm/fixtures.ts` — group E1's `rowOf`, `threadOf` (its `spend` has a median), `serve`
- Test: `station-ui/src/v3/pm/Detail.test.tsx`
- Test: `station-ui/src/v3/pm/Tasks.test.tsx`

**Interfaces:**
- Consumes: `fetchTasks(cursor?: string | null): Promise<TasksPage>`, `fetchReport(project: string, path: string): Promise<ReportText>`, `tasksPath(cursor?)`, `threadPath(sessionId: string): string`, `tokText(n): string`, `Plain`, `Spend`, `TaskRow`, `TasksPage`, `ThreadPayload`, `ThreadReq` from group E1's `station-ui/src/v3/pm/api.ts`; `goPm`, `hrefPm` from group E1's `station-ui/src/v3/route.ts`; `TASKS_MS` from group E1's `station-ui/src/v3/pm/Shell.tsx`; `rowOf`, `threadOf`, `serve` from group E1's `station-ui/src/v3/pm/fixtures.ts`; `postForm(path, fields): Promise<{ ok: boolean; status: number; text: string }>` and `usePoll` from `station-ui/src/v3/api.ts`.
- Produces: `Detail({ id: string; row: TaskRow | null; onClose(): void })`, `SpendBox({ row: TaskRow | null; spend: Spend | null })`, `Chain({ route, stage })`, `SEVEN: string[]` in `station-ui/src/v3/pm/Detail.tsx`; `TasksTab({ id: string | null; query: URLSearchParams })` registered as page `pm-tasks`, `pick(rows: TaskRow[], q: URLSearchParams): TaskRow[]`, `Steps({ r: TaskRow })` in `station-ui/src/v3/pm/Tasks.tsx`.

**Dispatch:** implementer, opus — the task is architectural, so opus is the floor; the code is in the plan.

1. Write the failing test. In `station-ui/src/v3/pm/Detail.test.tsx`:

```tsx
// station-ui/src/v3/pm/Detail.test.tsx — 任務右側詳情（design §3 R13、§4 R22）：gate 區與去批准、各站報告全文、需求線矩陣與「缺」、程式做了什麼、各站花費對中位數、舊任務頁連結。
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
    const spend = [...document.querySelectorAll('[data-block="detail-spend"] tbody tr')].map((tr) => [...tr.children].map((c) => c.textContent));
    expect(spend).toEqual([['survey', '120K', '90K'], ['build', '640K', '700K']]);
    expect(document.querySelector('[data-block="detail-spend"] [data-stage="survey"]')?.hasAttribute('data-over')).toBe(true);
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

  it('with no finished task to compare, each stage shows its tokens beside —', async () => {
    open(threadOf({ spend: { stages: [{ stage: 'survey', tokens: 120_000 }], median: null } }));
    await waitFor(() => expect(document.querySelector('[data-block="detail-spend"] tbody tr')?.textContent).toBe('survey120K—'));
    expect(screen.getByText('同類中位數')).toBeTruthy();
  });

  it('with the row not loaded yet, 去批准 waits and says why', async () => {
    serve(() => threadOf());
    render(<Detail id="s-T9" row={null} onClose={() => {}} />);
    expect(((await screen.findByText('去批准')) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('這個任務還沒載到，載到才能批准')).toBeTruthy();
  });

  it('a stage report is read only when its details open, as plain text', async () => {
    const f = open(threadOf());
    await waitFor(() => expect(screen.getByText('看這站的全文')).toBeTruthy());
    const url = '/station/files/read?project=F%3A%2Fws%2Ffankeel&path=.fankeel%2Fbuild%2Ftask-20261126T090000%2Fsurvey.md';
    expect(f.mock.calls.map((c) => String(c[0]))).not.toContain(url);
    f.mockImplementation(async (input: RequestInfo | URL) => new Response(JSON.stringify(String(input) === url ? { path: 'survey.md', size: 9, binary: false, tooBig: false, text: '# survey 全文', claimedBy: null } : threadOf())));
    const d = screen.getByText('看這站的全文').closest('details') as HTMLDetailsElement;
    d.open = true;
    fireEvent(d, new Event('toggle'));
    await waitFor(() => expect(screen.getByText('# survey 全文')).toBeTruthy());
    expect(f.mock.calls.map((c) => String(c[0]))).toContain(url);
  });

  it('before the row loads a stamp in the URL is not sent as a session id', async () => {
    const f = serve(() => threadOf());
    render(<Detail id="20261126T090000" row={null} onClose={() => {}} />);
    expect(document.querySelector('[data-block="detail-thread"][data-state="loading"]')).not.toBeNull();
    expect(f).not.toHaveBeenCalled();
  });

  it('a failed thread read says so in the thread block', async () => {
    open(new Response(JSON.stringify({ error: 'no such task' }), { status: 404 }));
    await waitFor(() => expect(document.querySelector('[data-block="detail-thread"][data-state="error"]')?.textContent).toContain('no such task'));
  });
});
```

2. Write the failing test. In `station-ui/src/v3/pm/Tasks.test.tsx`:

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

3. Run them and watch them fail (`./Detail` and `./Tasks` do not exist):

```
cd station-ui && npx vitest run src/v3/pm/Detail.test.tsx src/v3/pm/Tasks.test.tsx
```

4. Write the panel. In `station-ui/src/v3/pm/Detail.tsx`:

```tsx
// station-ui/src/v3/pm/Detail.tsx — 任務右側詳情（design §3 R13；mockup.html 的 detail-head、detail-gate、gate-actions、detail-thread、detail-code、detail-spend）。
// 選到一列才讀 /station/v3/s/<session id>/thread（R20，D 組的 route 只收 session id）：用這個任務第一個 session；列還沒載到時，網址上的 id 不是 stamp 才拿來用。
// 一站的報告全文（R22）在它的 <details> 打開時才讀 /station/files/read，共用渲染器落地前照純文字放進 <pre>。
// 花費（R13）是需求線回的 spend：各站 token 旁邊放同專案已落地任務的中位數，沒有可比的任務時放「—」。
// 去批准送 gate 的 (Recommended) 選項，走 ../api.ts 的 postForm('/answer')，與 GateAnswer 送的欄位相同。640 寬以下整頁蓋上、批准列釘在底部（pm.css）。
import { useState } from 'react';
import { postForm, usePoll } from '../api';
import { hrefPm, hrefV3 } from '../route';
import { fetchReport, threadPath, tokText } from './api';
import type { Plain, Spend, TaskRow, ThreadPayload, ThreadReq } from './api';
import './pm.css';

export const SEVEN = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
const PLAIN: [keyof Plain, string][] = [['done', '做了'], ['result', '結果'], ['decide', '要你決定'], ['risk', '風險']];
const EMPTY = { 'before-design': 'design 站之後才有需求線', 'no-ids': 'spec 沒有 R 編號', legacy: '舊格式，沒有需求線' } as const;
const bare = (o: string) => o.replace(/\s*\(Recommended\)\s*$/i, '');
const recOf = (opts: string[]) => opts.find((o) => bare(o) !== o) ?? opts[0] ?? null;
const Miss = () => <span className="pm-miss">缺</span>;
const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ block: 'start' });
const STAMP = /^\d{8}T\d{6}$/;

function Report({ root, path }: { root: string; path: string }) {
  const [got, setGot] = useState<string | null>(null);
  const load = (open: boolean) => {
    if (!open || got !== null) return;
    setGot('讀取中…');
    fetchReport(root, path).then(
      (f) => setGot(f.text ?? (f.tooBig ? '報告太大，到檔案頁看' : '這份報告不是文字檔')),
      (e) => setGot('讀不到報告：' + (e instanceof Error ? e.message : String(e))),
    );
  };
  return (
    <details className="pm-rep" onToggle={(e) => load(e.currentTarget.open)}>
      <summary>看這站的全文</summary>
      <pre dir="auto" title={path}>{got}</pre>
    </details>
  );
}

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
  const said = thread.stages.filter((s) => s.plain || s.path);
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
          <ol>{said.map((s) => (
            <li key={s.stage}><b>{s.stage}</b>
              {s.plain && PLAIN.map(([k, l]) => <span key={k}><em>{l}</em>{s.plain?.[k]}</span>)}
              {s.path && row && <Report root={row.root} path={s.path} />}
            </li>
          ))}</ol>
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

export function SpendBox({ row, spend }: { row: TaskRow | null; spend: Spend | null }) {
  return (
    <section className="pm-sec" data-block="detail-spend" id="pm-ds" aria-labelledby="pm-s-h">
      <h3 id="pm-s-h">花費 <small>到目前</small><a href={hrefPm('spend')}>在花費表看</a></h3>
      <p><span className="pm-big">{tokText(row?.tokens)}</span> token</p>
      {!spend ? <span className="sk" /> : spend.stages.length === 0 ? <p className="pm-empty">還沒有各站的 token</p> : (
        <table className="pm-mx pm-sp">
          <caption className="sr-only">各站 token 與同專案已落地任務的中位數</caption>
          <thead><tr><th scope="col">站</th><th scope="col" className="num">token</th><th scope="col" className="num">同類中位數</th></tr></thead>
          <tbody>{spend.stages.map((s) => {
            const m = spend.median?.[s.stage];
            return (
              <tr key={s.stage} data-stage={s.stage} data-over={(m != null && s.tokens > m) || undefined}>
                <th scope="row">{s.stage}</th><td className="num">{tokText(s.tokens)}</td>
                <td className="num">{m == null ? <span className="pm-dim" title="還沒有已落地的同類任務">—</span> : tokText(m)}</td>
              </tr>
            );
          })}</tbody>
        </table>
      )}
    </section>
  );
}

export function Detail({ id, row, onClose }: { id: string; row: TaskRow | null; onClose(): void }) {
  const sid = row?.sessions[0] ?? (STAMP.test(id) ? null : id);
  const { data, error } = usePoll<ThreadPayload>(sid ? threadPath(sid) : null, 15000);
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
          {sid && <a href={hrefV3('task', sid, { tab: 'files' })} data-action="open-task-page">檔案、diff、對話、派工 ›</a>}
        </p>
      </div>
      {error && !data ? (
        <section className="pm-sec" data-block="detail-thread" data-state="error"><h3>需求線</h3><p role="alert">讀不到需求線：{error}。15 秒後會自己再讀。</p></section>
      ) : !data ? (
        <section className="pm-sec" data-block="detail-thread" data-state="loading" aria-busy="true"><h3>需求線</h3><span className="sk" /><span className="sk" /></section>
      ) : (
        <>{sid && <GateBox row={row} sid={sid} thread={data} />}<ThreadBox thread={data} /><CodeBox thread={data} /></>
      )}
      <SpendBox row={row} spend={data?.spend ?? null} />
    </aside>
  );
}
```

5. Write the tab. In `station-ui/src/v3/pm/Tasks.tsx`:

```tsx
// station-ui/src/v3/pm/Tasks.tsx — 任務 tab（design §3 R12；mockup.html 的 task-pane、task-filters、task-table）：跨專案一列一個任務，
// 篩選 進行中／等你批准／停了沒收／全部 與 專案、站、排序；點一列在右側開 Detail（#/pm/tasks/<stamp>）。640 寬以下表格改卡片（pm.css）。
// 檔尾自己登記成 pm-tasks（main.tsx 的 glob 載它）。第一頁與外框共用 usePoll(tasksPath())；「載入更多」用 fetchTasks(next) 往下接，一頁 100 列。
import { useMemo, useState } from 'react';
import { usePoll } from '../api';
import { registerPage } from '../pages';
import { goPm, hrefPm } from '../route';
import { fetchTasks, tasksPath, tokText } from './api';
import type { TaskRow, TasksPage } from './api';
import { Detail, SEVEN } from './Detail';
import { TASKS_MS } from './Shell';
import './pm.css';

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

registerPage('pm-tasks', TasksTab);
```

6. Write the styles. In `station-ui/src/v3/pm/pm.css`:

```css
/* station-ui/src/v3/pm/pm.css — 任務 tab 與右側詳情（mockup.html 的 .ke-main、.ke-t、.ke-detail、.ke-sec、.ph-actbar）：寬時表格加 440 寬的右欄；
 * 640 以下（305 手機頁）每列改成一張卡，詳情整頁蓋上、批准列釘在底部。 */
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
.pm-sp { margin-top: 8px; }
.pm-sp tr[data-over] td:nth-of-type(1) { color: var(--sd-warn); font-weight: 600; }
.pm-rep pre { max-height: 320px; overflow: auto; white-space: pre-wrap; font-size: 12px; }
@media (max-width: 640px) {
  .pm-pane { padding: 12px; }
  .pm-t thead { display: none; }
  .pm-t tr { display: grid; grid-template-columns: 1fr auto; gap: 4px 8px; padding: 10px 0; border-bottom: 1px solid var(--border); }
  .pm-t th, .pm-t td { padding: 0; border: 0; }
  .pm-t th[scope='row'] { grid-column: 1 / -1; order: -1; }
  .pm-detail { position: fixed; inset: 0; z-index: 40; flex: none; padding-bottom: 88px; border: 0; }
  .pm-act { position: fixed; inset-inline: 0; bottom: 0; justify-content: flex-end; padding: 12px; border-top: 1px solid var(--border); background: var(--background); }
}
```

7. Run them and watch them pass, then the shell suites again (the glob now loads `pm/Tasks.tsx`), then the types:

```
cd station-ui && npx vitest run src/v3/pm/Detail.test.tsx src/v3/pm/Tasks.test.tsx src/v3/pm/shell.test.tsx src/v3/shell.test.tsx
cd station-ui && npx tsc --noEmit
```

8. Commit.

## Coverage

| R | promise | task |
|---|---|---|
| R12 | 任務 is one table across every project, one row per task (`task-<stamp>`, its sessions grouped): 狀態, 任務, 專案, 站 (seven-segment bar), plan n/m, token, 需求線 缺 n; filters 進行中／等你批准／停了沒收／全部, and 專案、站、排序 dropdowns. | Task 1 |
| R13 | Selecting a row opens the right panel: breadcrumb, the seven-station chain, the gate box (what it asks, each earlier stage's four plain lines, one 去批准 button), the 需求線 matrix, 程式做了什麼 with a 為什麼 line per commit, 花費 by stage against the median of finished tasks, and a link to the existing v3 task page for its files, diff, chat and dispatch tabs, which stay. | Task 1 |
| R17 | At 305 wide — the narrowest phone page `.fankeel/render.json` declares — the tabs move to a bottom bar, the table becomes cards, and the panel opens as a full page; render.json gains `pm-tasks` and `pm-tasks-305`. | Task 1 |
| R22 | A stage's full report is fetched only when opened, as html from the shared renderer task-20261127T211413 is building; until that lands the panel shows the report as plain text. | Task 1 |

R17 here is the cards and the full-page panel (`pm.css`); its bottom tab bar is group E1's, its render.json pages group G's.
