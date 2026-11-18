---
status: design-intent
last_verified: 2026-11-18
---

# Station rework, group N: session 詳情 Implementation Plan

**Goal:** the session page answers 「這個任務做到哪、為什麼停、花多少、要不要停它」 on one screen — ask banner, head with route medians and a stop control, four KPI tiles and three cards — backed by a new `POST /station/stop`.
**Architecture:** `scripts/station.js` gains one nonce-checked POST route that ends the session's process tree and marks its registry entry inactive. `SessionTabs.tsx` gains three pure overview card bodies; `Session.tsx` drops the in-page gate card and Pane aside (the gate is answered on the gate page, F1 / group L), and draws the mockup's overview by default and the existing tabbed full view when `#/s/<id>/<tab>` names a tab.
**Tech Stack:** Node >= 22.13 with no dependencies (`package.json` engines; `scripts/station.js:28`); station-ui React 19.3.1, TypeScript 7.0.2, vitest 5.1.0, lucide-react 1.72.0 (`station-ui/package.json`).
**Spec:** [../../../.fankeel/build/task-20261118T051205/design.md](../../../.fankeel/build/task-20261118T051205/design.md)
**Planned at:** d33c7abd4

Index: [2026-11-18-station-rework-index.md](2026-11-18-station-rework-index.md) — this is row N; it waits for K (`Dash.tsx`, `PageKey`) and H2 (`sessions[].account`).

## Global Constraints

- Node code: `'use strict';`, 4-space indent, `node:` builtins only — "Zero dependencies, as everywhere in this repository: `node:http` and a form." (`scripts/station.js:28`).
- station-ui code: 2-space indent, `@/` imports, no new package in `station-ui/package.json`.
- Every POST carries the nonce the server printed, or a paired device's cookie; `formOf()` refuses anything else with `403 wrong nonce` (`scripts/station.js:645-654`). Through the tailnet a POST also needs the tailnet Origin (`scripts/station.js:611`).
- Session registry states are exactly `'down' | 'live' | 'stale'` (`lib/station.js:716`); a registry entry is changed only through `registry.update(root, id, change)` (`lib/registry.js:472`).
- Repo tests: `node --test <file>`; station-ui tests: `npx vitest run <file>` from `station-ui/`. An implementer runs only its own test file.
- vitest blanks every `.css` import, so a style test reads the stylesheet from disk (`station-ui/src/components/Session.test.tsx:17-18`).
- Under `@media (pointer: coarse)` every link and tab on the page is at least 44px (`Session.test.tsx:212-215`, `:454`).
- Colour marks state only; tokens come from `station-ui/src/index.css` (`--sd-ok`, `--sd-warn`, `--sd-muted-ink`, `--destructive`, index.css:41-43, 86-87).
- Dashboard layout (design §1): one 「要你做的事」 banner first; KPI tiles, then equal tool cards, each card one frame and one title row (標題・計數・看全部›).
- Copy is Traditional Chinese, as the mockup words it; code identifiers and commit messages English.

## Risks

- `SegTabs` (group K) may not draw its tabs as `<button>` — Task 3 — the phone test finds a tab by its label inside `[data-block="session-tabs"]`; if K draws `role="tab"` on another element, query `[role="tab"]` there instead of `button`.
- `hrefOf('now')` exists only once K lands its `PageKey` — Task 3 — read `station-ui/src/lib/route.ts` first; the crumb and the not-found link use `hrefOf('now')` / `hrefOf('sessions')`, never a literal hash.
- An earlier route in `serve()` could shadow `/station/stop` (the peer forward near `scripts/station.js:1150`, `STATIC` at :1274) — Task 1 — the 200 test proves the new branch is reached; insert it before `/clear` (:1286), not at the end.
- `live.keyAlive` could call a session with no pid file live — Task 1 — the stale-session 409 test fails if it does; then the route also requires `live.running(pid)`, which it already checks.
- jsdom runs no media query, so `hidden` cannot come from CSS — Task 3 — the page reads `matchMedia('(max-width: 640px)')` in `usePhone()` and sets `hidden` on the panes itself; the test stubs `matchMedia` the way `GateDrawer.test.tsx:116-126` does.
- Removing `GateCard` and `PaneAside` removes in-page answering; F1 now runs through the gate page (group L) — Task 3 — the ask banner's gate item links `hrefOf('gate', id)` with `data-action="answer"`.

## Task 1: POST /station/stop

**Files:**
- Modify: `scripts/station.js:33-70` — import `spawnSync`, add `killTree(pid)` after `forget()`
- Modify: `scripts/station.js:1280-1290` — the `/station/stop` route, inserted before `/clear`
- Read: `lib/registry.js` — `readSession`, `update`
- Read: `lib/live.js` — `running`, `runningSessions`
- Read: `tests/station-answer.test.js` — fixture and request helpers copied below
- Read: `tests/tmp.js` — temp dir helper
- Test: `tests/station-stop.test.js`

**Interfaces:**
- Consumes: none
- Produces: `POST /station/stop` — form body `session=<id>&nonce=<nonce>` (URL-encoded, as `/answer` takes it) → `200 { ok: true }`; session not on the page or not live `409 { ok: false, reason: string }`; nonce wrong `403` (text, from `formOf`). On 200 the session's process tree has ended and its registry entry reads `active: false`, `stopped: <ISO time>`.

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; one route and its test.

1. Write the failing test.

In `tests/station-stop.test.js`, write:

```js
'use strict';
// POST /station/stop (design F2): ends a live session's process tree and marks
// its registry entry inactive; 409 for a session not listed or not live, 403 for a wrong nonce.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const registry = require('../lib/registry.js');
const live = require('../lib/live.js');
const tmp = require('./tmp.js');

const SID = 'ffffffff-8888-4888-8888-888888888888';

function fixture(pid) {
    const base = tmp('fankeel-station-stop-');
    const cfg = path.join(base, 'cfg');
    const r1 = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(r1);
    registry.writeSession(r1, SID, { task: 't', stage: 'build', route: ['survey', 'build'], active: true, claims: [],
        started: '2026-11-18T10:00:00.000Z', updated: new Date().toISOString(), configDir: cfg, pid });
    // Claude Code's own record of a running session: what lib/live.js runningSessions reads.
    if (pid) fs.writeFileSync(path.join(cfg, 'sessions', pid + '.json'), JSON.stringify({ sessionId: SID, pid, cwd: r1, startedAt: Date.now() }));
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(r1)]: '2026-11-18T10:00:00.000Z' }) + '\n');
    return { cfg, r1 };
}

const request = (url, body) => new Promise((resolve, reject) => {
    const req = http.request(url, { method: body ? 'POST' : 'GET',
        headers: body ? { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' } : {} }, (res) => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { text += c; });
        res.on('end', () => resolve({ status: res.statusCode, text }));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
});

async function withServer(f, run) {
    const { serve } = require('../scripts/station.js');
    const s = await serve({ configDir: f.cfg, roots: [f.r1], port: 0, idleMs: 60e3, open: false });
    try {
        const data = await request(s.url + 'station/station-data.js');
        const nonce = /"nonce":"([^"]+)"/.exec(data.text)[1];
        const post = (o) => request(s.url + 'station/stop', new URLSearchParams(Object.assign({ nonce, session: SID }, o)).toString());
        await run(post);
    } finally {
        s.close();
    }
}

test('POST /station/stop ends the live session process and marks the entry stopped', async () => {
    const child = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore', windowsHide: true });
    const gone = new Promise((resolve) => child.on('exit', resolve));
    const f = fixture(child.pid);
    try {
        await withServer(f, async (post) => {
            assert.equal((await post({ nonce: 'wrong' })).status, 403);
            assert.equal(live.running(child.pid), true, 'a refused stop kills nothing');
            const ok = await post({});
            assert.equal(ok.status, 200);
            assert.deepEqual(JSON.parse(ok.text), { ok: true });
            await gone;
            const after = registry.readSession(f.r1, SID);
            assert.equal(after.active, false);
            assert.equal(typeof after.stopped, 'string');
            const again = await post({});
            assert.equal(again.status, 409, 'a stopped session is not stopped twice');
            assert.equal(JSON.parse(again.text).ok, false);
        });
    } finally {
        try { child.kill(); } catch (e) { /* already gone */ }
    }
});

test('POST /station/stop answers 409 with a reason for an unknown or not-running session', async () => {
    const f = fixture(0);
    await withServer(f, async (post) => {
        const none = await post({ session: 'aaaaaaaa-1111-4111-8111-111111111111' });
        assert.equal(none.status, 409);
        assert.match(JSON.parse(none.text).reason, /no such session/);
        const stale = await post({});
        assert.equal(stale.status, 409);
        assert.match(JSON.parse(stale.text).reason, /not running/);
        assert.equal(registry.readSession(f.r1, SID).active, true, 'a refused stop changes nothing');
    });
});
```

2. Run it and watch it fail: `node --test tests/station-stop.test.js` — the stop POST falls through to a 404.

3. Write the implementation.

In `scripts/station.js`, change the `node:child_process` import line:

```js
const { spawn, spawnSync } = require('node:child_process');
```

In `scripts/station.js`, after the closing brace of `function forget(configDir, dir)`, add:

```js
// Ends a session's process and what it started — the CLI's Bash calls and
// agents die with it (design F2 停止 session). taskkill /T on Windows, as
// lib/suite.js:755 does for a suite task; SIGTERM to the pid elsewhere.
function killTree(pid) {
    if (process.platform === 'win32') {
        const r = spawnSync('taskkill', ['/pid', String(pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
        return r.status === 0;
    }
    try {
        process.kill(pid, 'SIGTERM');
        return true;
    } catch (e) {
        return false;
    }
}
```

In `scripts/station.js`, directly above `if (req.method === 'POST' && url.pathname === '/clear') {`, add:

```js
        // 停止 session (design F2; mockup-session.html session-stop). Form
        // fields `session` and `nonce`. The pid is the one Claude Code's own
        // sessions/ file names for the session, else the registry's `pid`; the
        // entry goes inactive with `stopped` set, so the page reads it as down.
        if (req.method === 'POST' && url.pathname === '/station/stop') {
            const form = await formOf();
            if (!form) return;
            const id = form.get('session') || '';
            const reg = modelNow().registries.find((r) => r.sessions.some((s) => s.sessionId === id));
            const row = reg ? reg.sessions.find((s) => s.sessionId === id) : null;
            if (!row) return json(409, { ok: false, reason: 'no such session on this page' });
            if (row.state !== 'live') return json(409, { ok: false, reason: 'that session is not running' });
            const data = registry.readSession(reg.root, id) || {};
            const seen = (live.runningSessions(data.configDir || configDir) || []).find((r) => r.sessionId === id);
            const pid = seen ? seen.pid : Number(data.pid);
            if (!live.running(pid)) return json(409, { ok: false, reason: 'that session is not running: no live process' });
            if (!(opts.killTree || killTree)(pid)) return json(409, { ok: false, reason: 'could not end process ' + pid });
            registry.update(reg.root, id, (d) => {
                d.active = false;
                d.stopped = new Date().toISOString();
            });
            return json(200, { ok: true });
        }
```

4. Run it and watch it pass: `node --test tests/station-stop.test.js`.

5. Commit: `feat(station): POST /station/stop ends a live session`.

## Task 2: overview card bodies in SessionTabs

**Files:**
- Modify: `station-ui/src/components/SessionTabs.tsx` — `OutlineItem` shared by `SessionTalk` and `TalkRecent`; new `TimelineRows`, `TalkRecent`, `DispatchRows`
- Read: `station-ui/src/lib/detail.ts` — `timelineRows`, `agentViews`, `talkOutline`, `TalkItem`, `blankDetail`
- Read: `.fankeel/build/2026-11-18-station-rework/mockup-session.html` — `session-timeline`, `session-talk`, `session-dispatch` rows and their empty states (lines 559-687, 990-1040)
- Test: `station-ui/src/components/SessionTabs.test.tsx`

**Interfaces:**
- Consumes: none
- Produces: `export function TimelineRows(p: { detail: Detail; now: number; max?: number }): JSX.Element` (newest first, `max` default 30); `export function TalkRecent(p: { detail: Detail; n?: number }): JSX.Element` (last `n` default 8 outline items, newest at the bottom); `export function DispatchRows(p: { detail: Detail; now: number; max?: number }): JSX.Element` (`agentViews` order, `max` default 5). Each draws `<p data-state="empty">` when it has nothing.

**Flows:** F2

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; three presentational components and their tests.

1. Write the failing tests.

In `station-ui/src/components/SessionTabs.test.tsx`, change the import from the SessionTabs module to:

```tsx
import { DispatchRows, SessionCost, SessionDispatch, SessionTalk, SessionTimeline, TalkRecent, TimelineRows } from './SessionTabs';
```

In `station-ui/src/components/SessionTabs.test.tsx`, append:

```tsx
describe('overview cards (mockup-session.html session-cards)', () => {
  const ev = (i: number, kind: 'test' | 'prompt') => ({ t: T0 + i * MIN, kind, text: 'e' + i } as DetailEvent);
  it('TimelineRows puts the newest event first and stops at max', () => {
    const { container } = render(<TimelineRows detail={withEvents(Array.from({ length: 40 }, (_, i) => ev(i, 'test')))} now={T0} />);
    const rows = container.querySelectorAll('li');
    expect(rows).toHaveLength(30);
    expect(rows[0].querySelector('.st-mid')!.getAttribute('title')).toBe('e39');
  });
  it('TimelineRows with no events says what will appear', () => {
    const { container } = render(<TimelineRows detail={withEvents([])} now={T0} />);
    expect(container.querySelector('[data-state="empty"]')!.textContent).toContain('還沒有動靜');
  });
  it('TalkRecent keeps the last eight outline items, newest at the bottom', () => {
    const { container } = render(<TalkRecent detail={withEvents(Array.from({ length: 10 }, (_, i) => ev(i, 'prompt')))} />);
    const items = container.querySelectorAll('li');
    expect(items).toHaveLength(8);
    expect(items[0].textContent).toContain('e2');
    expect(items[7].textContent).toContain('e9');
  });
  it('DispatchRows lists five agents with the running one first', () => {
    const rows = Array.from({ length: 7 }, (_, i) => ({ id: 'a' + i, label: '審 task ' + i, agentType: 'fankeel-reviewer', from: T0 + i * MIN, durMs: 4 * MIN, usd: 0.01 }));
    const d = { ...blankDetail('s1'), rows, states: { a0: 'running' } } as unknown as Detail;
    const { container } = render(<DispatchRows detail={d} now={T0 + 10 * MIN} />);
    const li = container.querySelectorAll('li');
    expect(li).toHaveLength(5);
    expect(li[0].getAttribute('data-state')).toBe('running');
    expect(li[0].textContent).toContain('fankeel-reviewer');
  });
  it('DispatchRows with no agent says so', () => {
    const { container } = render(<DispatchRows detail={blankDetail('s1')} now={T0} />);
    expect(container.querySelector('[data-state="empty"]')!.textContent).toContain('還沒派出 agent');
  });
});
```

2. Run them and watch them fail: `npx vitest run src/components/SessionTabs.test.tsx` (from `station-ui/`).

3. Write the implementation.

In `station-ui/src/components/SessionTabs.tsx`, change the type import from the detail module to:

```tsx
import type { AgentState, Detail, TalkItem, TalkPage, TalkTurn } from '@/lib/detail';
```

In `station-ui/src/components/SessionTabs.tsx`, directly above `export function SessionTalk`, add `OutlineItem`, then in `SessionTalk` replace the whole `items.map((t) => t.kind === 'sep' ? (...) : (...))` expression with `items.map((t) => <OutlineItem key={t.key} t={t} />)`:

```tsx
function OutlineItem({ t }: { t: TalkItem }) {
  if (t.kind === 'sep') {
    return (
      <li data-kind="sep" className={SEP}>
        <Stage name={t.text} /><span className="tabular-nums">{t.time ?? <Missing />}</span>
      </li>
    );
  }
  return (
    <li data-kind={t.kind} className={t.kind === 'you' ? YOU : TURN}>
      <p dir="auto" className={SAID}>{t.kind === 'gate' ? '關卡：' : ''}{t.text}</p>
      <span className={STAMP}>{t.time ?? <Missing />}</span>
    </li>
  );
}
```

In `station-ui/src/components/SessionTabs.tsx`, append at the end of the file:

```tsx
// 概要的三張卡（mockup-session.html session-cards）：卡框、標題列與「看全部」在 Session.tsx 的 ToolCard，這裡只畫列。
const LINE = 'flex min-h-6 items-start gap-2 border-t py-2 text-sm first:border-t-0';
const EMPTY = 'text-sm text-muted-foreground';

export function TimelineRows({ detail, now, max = 30 }: { detail: Detail; now: number; max?: number }) {
  const rows = timelineRows(detail, now).reverse().slice(0, max);
  if (!rows.length) return <p data-state="empty" className={EMPTY}>這個 session 還沒有動靜。它跑第一個工具或派出第一個 agent 後，經過會從新到舊列在這裡。</p>;
  return (
    <ul className="flex flex-col" aria-label="這個 session 的經過，新的在上">
      {rows.map((r) => (
        <li key={r.key} data-kind={r.kind} className={LINE}>
          <span className="flex min-w-0 flex-1 flex-col">
            <Mid text={r.text} />
            <span className="text-xs text-muted-foreground">{[r.stage, r.time].filter(Boolean).join(' · ')}</span>
          </span>
          <span className="shrink-0 tabular-nums text-muted-foreground">{r.took ?? <Missing />}</span>
        </li>
      ))}
    </ul>
  );
}

export function TalkRecent({ detail, n = 8 }: { detail: Detail; n?: number }) {
  const items = talkOutline(detail).slice(-n);
  if (!items.length) return <p data-state="empty" className={EMPTY}>這個 session 還沒有提示或關卡。</p>;
  return <ol className={TALK} aria-label="最近的對話，新的在下">{items.map((t) => <OutlineItem key={t.key} t={t} />)}</ol>;
}

export function DispatchRows({ detail, now, max = 5 }: { detail: Detail; now: number; max?: number }) {
  const agents = agentViews(detail, now).slice(0, max);
  if (!agents.length) return <p data-state="empty" className={EMPTY}>這個 session 還沒派出 agent。派出第一個後，誰在跑、跑了多久、花多少會列在這裡。</p>;
  return (
    <ul className="flex flex-col" aria-label="派出去的 agent，在跑的在上，再來是新的">
      {agents.map((a) => (
        <li key={a.id} data-state={a.state} className={LINE}>
          <span className="flex min-w-0 flex-1 flex-col">
            <Mid text={a.label} />
            <span className="flex flex-wrap gap-2 text-xs text-muted-foreground">
              <code className="font-mono">{a.role}</code><Stage name={a.stage} />
              <span className={STATE_INK[a.state]}>{STATE_LABEL[a.state]}</span>
              <span className="tabular-nums">{a.took ?? '—'}</span>
            </span>
          </span>
          <span className="shrink-0 tabular-nums">{a.usd ?? <Missing />}</span>
        </li>
      ))}
    </ul>
  );
}
```

4. Run them and watch them pass: `npx vitest run src/components/SessionTabs.test.tsx`.

5. Commit: `feat(station-ui): session overview card bodies`.

## Task 3: session page — ask banner, head, stop, KPI, cards

**Files:**
- Modify: `station-ui/src/components/Session.tsx` — new head, route with medians, stop control, KPI tiles, cards, phone tabs (`SegTabs`, block `session-tabs`), toast; drop gate card and Pane aside
- Modify: `station-ui/src/components/Session.css` — stop popover, route steps, KPI and card grids, toast; drop gate, option and Pane rules
- Read: `station-ui/src/components/Dash.tsx` — `AskBanner`, `KpiTile`, `ToolCard`, `SegTabs` (group K)
- Read: `station-ui/src/lib/route.ts` — `hrefOf`, `PageKey` with `'now'` (group K)
- Read: `station-ui/src/lib/model.js` — `isWaiting`, `usd`, `waitedLabel`
- Read: `station-ui/src/lib/detail.ts` — `talkOutline`
- Read: `.fankeel/build/2026-11-18-station-rework/mockup-session.html` — lines 475-558 (ask, head, stop, route, KPI), 709-800 (`screen-session-phone`, `session-tabs`: 概要・經過・對話・派工), 948-1049 (states, toast), 1133-1194 (stop behaviour)
- Read: `station-ui/src/components/GateDrawer.test.tsx` — lines 116-126, the `matchMedia` stub
- Test: `station-ui/src/components/Session.test.tsx`

**Interfaces:**
- Consumes: `TimelineRows`, `TalkRecent`, `DispatchRows` from Task 2, exactly as its `Produces:`; `POST /station/stop` from Task 1; from 共用介面: `station-ui/src/components/Dash.tsx` (`AskBanner`, `KpiTile`, `ToolCard`, `SegTabs`), `station-ui/src/lib/route.ts` `PageKey` (`'now'`, `'sessions'`), station data `sessions[].account`.
- Produces: `export function stageMedians(rows: SessionRow[], s: SessionRow): Map<string, number>`; `export function stepViews(s: SessionRow, med: Map<string, number>): StepView[]` — used only by this file and its test.

**Flows:** F2

**Dispatch:** implementer, opus, high — class architectural floor; the plan names the old gate-card, Pane and head tests to delete or re-point rather than reprinting them, and sorting what stays from what goes in a 586-line component takes judgement, not transcription.

1. Write the failing tests.

In `station-ui/src/components/Session.test.tsx`:
- In the `vi.mock('@/components/SessionTabs', ...)` factory add `TimelineRows: () => '經過卡', TalkRecent: () => '對話卡', DispatchRows: () => '派工卡',`.
- Remove the `HOLD_MS` import, `answerStatus`, `card`, `answerBtn`, `posts`, `sentAnswers`, `hold`, `paneBody`, `paneMiss`, `aside`, `paneCalls`, the `/answer` and `/station/pane/` branches of `net`, and these whole blocks: `describe('Session head', …)`, `describe('Session gate card (F1)', …)`, `describe('Session styles', …)`, and in the remaining describes every `it` whose name contains `Pane`. Drop `'below 1024px the Pane aside sorts after the tabs…'` from `Session tab styles`.
- Every remaining test rendered with the default hash `'#/s/' + ID` that reads the tablist or `panel()` (`shows five tabs…`, `經過 reads the two-statement detail script…`, `each detail tab carries its count…`, `an unpriced detail draws…`) now passes `'#/s/' + ID + '/timeline'`; in `shows five tabs…` drop its two Pane `expect`s.
- `import { hrefOf, parseRoute, … } from '@/lib/route'`; add `afterEach` to the `vitest` import if it is not there.

In `station-ui/src/components/Session.test.tsx`, beside the other `let` fixtures, add and reset in `beforeEach` (`stopStatus = 200; stopBody = { ok: true };`), and add as the first branch of `net`:

```tsx
let stopStatus = 200, stopBody: object = { ok: true };
const stopNet = (url: string) => (url === '/station/stop' ? new Response(JSON.stringify(stopBody), { status: stopStatus }) : null);
```

In `station-ui/src/components/Session.test.tsx`, the first line inside `net`'s body:

```tsx
  const stop = stopNet(url); if (stop) return stop;
```

In `station-ui/src/components/Session.test.tsx`, after the `net` helpers, add:

```tsx
const head = () => document.querySelector('[data-block="session-head"]') as HTMLElement;
const ask = () => document.querySelector('[data-block="session-ask"]') as HTMLElement;
const OTHER = { ...ROW, id: 'c'.repeat(8), state: 'down', gateAt: null, pending: null,
  stages: [{ stage: 'design', from: NOW - 30 * MIN, to: NOW - 20 * MIN, usd: 1, waited: 0 }] };
const LIVE = { ...ROW, gateAt: null, pending: null };

describe('Session head and route (F2)', () => {
  it('names the task, crumbs back to 現在, and marks each stage done, now or todo', () => {
    render(<Session {...props()} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('TODO 全表盤點');
    for (const t of ['fankeel', '1f5af144', 'opus 5.5 · high']) expect(head().textContent).toContain(t);
    expect(head().querySelector('a[href="' + hrefOf('now') + '"]')).not.toBeNull();
    const steps = [...document.querySelectorAll('[data-block="session-route"] li')];
    expect(steps.map((li) => li.getAttribute('data-at'))).toEqual(['done', 'now', 'todo', 'todo', 'todo', 'todo']);
  });
  it('a stage over this project\'s median carries data-over and shows took / median · cost', () => {
    render(<Session {...props([ROW, OTHER])} />);
    const design = document.querySelectorAll('[data-block="session-route"] li')[1];
    expect(design.hasAttribute('data-over')).toBe(true);
    expect(design.textContent).toContain('54 分 / 10 分 · $1.27');
  });
  it('stepViews and stageMedians: no other session of the project means no median and no over', () => {
    const steps = stepViews(ROW as never, stageMedians([ROW] as never, ROW as never));
    expect(steps[1]).toMatchObject({ name: 'design', at: 'now', took: 54 * MIN, med: null, over: false });
  });
  it('an id the station does not list says so and points to Sessions', () => {
    render(<Session {...props([], '#/s/deadbeef')} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('找不到這個 session');
    expect(head().querySelector('a[href="' + hrefOf('sessions') + '"]')).not.toBeNull();
  });
});

describe('Session ask banner and KPI', () => {
  it('a waiting gate is the one thing asked, linking to the gate page', () => {
    render(<Session {...props()} />);
    expect(ask().textContent).toContain('design 關卡等你回答');
    expect(ask().querySelector('a[href="' + hrefOf('gate', ID) + '"]')).not.toBeNull();
  });
  it('a live stage over its median asks you to look and decide whether to stop it', () => {
    render(<Session {...props([LIVE, OTHER])} />);
    expect(ask().textContent).toContain('決定要不要停它');
  });
  it('a stopped session has nothing to ask and says it stopped', () => {
    render(<Session {...props([{ ...LIVE, state: 'down' }])} />);
    expect(ask().textContent).toContain('已停止');
    expect(document.querySelector('[data-action="stop-session"]')).toBeNull();
  });
  it('four tiles: 狀態, 本站耗時, 花費 with the total, 派工', () => {
    render(<Session {...props()} />);
    const kpi = document.querySelector('[data-block="session-kpi"]')!;
    for (const t of ['狀態', '本站耗時', '花費', '$4.21', '派工', '3 個 agent']) expect(kpi.textContent).toContain(t);
  });
  it('the overview draws the three cards; a tab in the route draws the tablist instead', () => {
    const { unmount } = render(<Session {...props()} />);
    for (const b of ['session-timeline', 'session-talk', 'session-dispatch']) expect(document.querySelector('[data-block="' + b + '"]')).not.toBeNull();
    expect(document.querySelectorAll('[data-pane][hidden]')).toHaveLength(0);
    expect(screen.queryAllByRole('tab')).toHaveLength(0);
    unmount();
    render(<Session {...props([ROW], '#/s/' + ID + '/talk')} />);
    expect(document.querySelector('[data-block="session-cards"]')).toBeNull();
    expect(screen.getAllByRole('tab')).toHaveLength(5);
  });
});

describe('Session stop (F2)', () => {
  beforeEach(() => vi.useRealTimers());
  const stopBtn = () => document.querySelector('[data-action="stop-session"]') as HTMLButtonElement;
  it('停止 session opens the consequence card with focus on 不要停; Escape closes it', () => {
    render(<Session {...props([LIVE])} />);
    fireEvent.click(stopBtn());
    expect(stopBtn().getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('dialog').textContent).toContain('停了就收不回來');
    expect(document.activeElement!.getAttribute('data-action')).toBe('stop-cancel');
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(stopBtn());
  });
  it('confirm posts session and nonce, then shows 已停止, the toast, and reloads', async () => {
    const p = props([LIVE]);
    render(<Session {...p} />);
    fireEvent.click(stopBtn());
    fireEvent.click(document.querySelector('[data-action="stop-confirm"]')!);
    await waitFor(() => expect(document.querySelector('[data-block="toast-stop"]')).not.toBeNull());
    const call = net.mock.calls.find(([u]) => u === '/station/stop')!;
    const body = call[1]!.body as URLSearchParams;
    expect([body.get('session'), body.get('nonce')]).toEqual([ID, 'n1']);
    expect(head().textContent).toContain('已停止');
    expect(p.reload).toHaveBeenCalled();
  });
  it('a refused stop keeps the card open and says why', async () => {
    stopStatus = 409;
    stopBody = { ok: false, reason: 'that session is not running' };
    render(<Session {...props([LIVE])} />);
    fireEvent.click(stopBtn());
    fireEvent.click(document.querySelector('[data-action="stop-confirm"]')!);
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('that session is not running');
    expect(screen.getByRole('dialog')).not.toBeNull();
  });
});

describe('Session on a phone (412px, mockup-session.html ?frame=phone)', () => {
  const real = window.matchMedia;
  const realW = window.innerWidth;
  beforeEach(() => {
    window.innerWidth = 412;
    window.matchMedia = ((query: string) => ({
      matches: query === '(max-width: 640px)', media: query, onchange: null,
      addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
  });
  afterEach(() => {
    window.matchMedia = real;
    window.innerWidth = realW;
  });
  const pane = (b: string) => document.querySelector('[data-block="' + b + '"]')!.closest('[data-pane]') as HTMLElement;
  const BLOCKS = ['session-kpi', 'session-timeline', 'session-talk', 'session-dispatch'];
  it('session-tabs shows one block at a time: 概要 first, the other three carry hidden', () => {
    render(<Session {...props()} />);
    expect(document.querySelector('[data-block="session-tabs"]')).not.toBeNull();
    expect(BLOCKS.map((b) => pane(b).hidden)).toEqual([false, true, true, true]);
  });
  it('picking 派工 shows only the dispatch card', () => {
    render(<Session {...props()} />);
    const tabs = document.querySelector('[data-block="session-tabs"]')!;
    const pick = [...tabs.querySelectorAll('button')].find((b) => (b.textContent ?? '').startsWith('派工'))!;
    fireEvent.click(pick);
    expect(BLOCKS.map((b) => pane(b).hidden)).toEqual([true, true, true, false]);
  });
});

describe('Session styles', () => {
  it('the stop card floats under its button and the cards sit three across from 1024px', () => {
    expect(css).toMatch(/\.sd-stop-pop \{[^}]*position:\s*absolute/);
    expect(css).toMatch(/@media \(min-width: 1024px\) \{ \.sd-cards \{ grid-template-columns: repeat\(3, minmax\(0, 1fr\)\); \} \}/);
  });
});
```

In `station-ui/src/components/Session.test.tsx`, import the two helpers with the component:

```tsx
import { Session, stageMedians, stepViews } from './Session';
```

2. Run them and watch them fail: `npx vitest run src/components/Session.test.tsx` (from `station-ui/`).

3. Write the implementation in `station-ui/src/components/Session.tsx`.

Delete: the `HOLD_MS, optionsOf, sendHeld` import, `Phase`, `Answer`, `FORM`, `firstPicks`, `cap`, `stepsOf`, the old `Head`, `CardProps`, `GateCard`, `TerminalGate`, `PaneRecord`, `PANE_MS`, `usePane`, `reasonOf`, `PaneAside`, and the old `Session` export. Keep `spanLabel`, `stagesOf`, `waitedText`, `Sk`, `Err`, `NoData`, `useDetail`, `useTalk`, `InterceptsBlock`, `CardTab`, `countOf`, `SessionBody`.

In `station-ui/src/components/Session.tsx`, replace the import block and the `SessionRow` / `AT_WORD` lines with:

```tsx
import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { ChevronRight, CircleAlert, CircleCheck, RefreshCw, Square, TriangleAlert, X } from 'lucide-react';
import { Missing } from '@/components/BlockState';
import { Button } from '@/components/ui/button';
import { AskBanner, KpiTile, SegTabs, ToolCard } from '@/components/Dash';
import { DispatchRows, SessionCost, SessionDispatch, SessionTalk, SessionTimeline, TalkRecent, TimelineRows } from '@/components/SessionTabs';
import { costByStage, detailOf, detailUrl, dollars, talkOutline, type Detail, type TalkPage } from '@/lib/detail';
import { getJson, getText, type Got } from '@/lib/fetch';
import { isWaiting, usd, waitedLabel, type Session as Row } from '@/lib/model.js';
import { hrefOf, type PageProps } from '@/lib/route';
import './Session.css';

type SessionRow = Row & {
  route?: string[]; started?: string | null; model?: string | null; effort?: string | null; account?: string | null;
  usd?: number; agentUsd?: number; agents?: number; stages?: StageWin[]; hasDetail?: boolean;
  taskRecord?: TaskRecord | null; intercepts?: Intercepts | null;
};
const AT_WORD = { done: '走完', now: '目前', todo: '還沒到' } as const;
```

In `station-ui/src/components/Session.tsx`, in `NotFound` replace `href={hrefOf('list')}` with `href={hrefOf('sessions')}` and the link text with `到 Sessions 找`.

In `station-ui/src/components/Session.tsx`, lift `need` out of `SessionBody` — inside `SessionBody` the line becomes `const need = (draw: (d: Detail) => ReactNode) => needDetail(s, detail, retry, draw);` — and add above `SessionBody`:

```tsx
function needDetail(s: SessionRow, detail: Got<Detail> | null, retry: () => void, draw: (d: Detail) => ReactNode): ReactNode {
  if (!s.hasDetail) return <p className="sd-empty">這台機器上沒有這個 session 的 transcript，經過、派工、花費與對話讀不到。到跑它的那台機器開測站就看得到。</p>;
  if (!detail) return <p className="sd-empty" role="status" aria-busy="true">讀取細節…</p>;
  if (!detail.ok) {
    return (
      <div role="alert" className="sd-empty">
        <p>細節讀不到（{detail.why}）。</p>
        <Button variant="outline" size="sm" data-action="retry-detail" onClick={retry}>重新讀取細節</Button>
      </div>
    );
  }
  return draw(detail.data);
}
```

In `station-ui/src/components/Session.tsx`, after `stagesOf`, add the route model:

```tsx
export function medianOf(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
// 這個專案每一站的中位耗時：同專案其他 session 在那一站的窗加總（mockup-session.html step-med）。
export function stageMedians(rows: SessionRow[], s: SessionRow): Map<string, number> {
  const by = new Map<string, number[]>();
  for (const r of rows) {
    if (r.id === s.id || r.project !== s.project) continue;
    const per = new Map<string, number>();
    for (const g of stagesOf(r)) per.set(g.stage, (per.get(g.stage) ?? 0) + g.to - g.from);
    for (const [k, v] of per) by.set(k, [...(by.get(k) ?? []), v]);
  }
  return new Map([...by].map(([k, v]) => [k, medianOf(v) ?? 0]));
}
export type StepView = { name: string; at: keyof typeof AT_WORD; took: number | null; med: number | null; usd: number | null; over: boolean };
export function stepViews(s: SessionRow, med: Map<string, number>): StepView[] {
  const route = Array.isArray(s.route) ? s.route : [];
  const cur = s.stage ? route.indexOf(s.stage) : -1;
  const wins = stagesOf(s);
  return route.map((name, i) => {
    const mine = wins.filter((g) => g.stage === name);
    const took = mine.length ? mine.reduce((n, g) => n + g.to - g.from, 0) : null;
    const cost = mine.some((g) => typeof g.usd === 'number') ? mine.reduce((n, g) => n + (g.usd ?? 0), 0) : null;
    const m = med.get(name) ?? null;
    return { name, at: i < cur ? 'done' : i === cur ? 'now' : 'todo', took, med: m, usd: cost, over: took !== null && m !== null && took > m };
  });
}
const whereOf = (s: SessionRow) => {
  const route = Array.isArray(s.route) ? s.route : [];
  const cur = s.stage ? route.indexOf(s.stage) : -1;
  return (s.stage ?? '') + (cur >= 0 ? ' ' + (cur + 1) + '/' + route.length : '');
};
// 手機（≤ 640px）一次只給一塊（design §1；mockup-session.html session-tabs），其餘帶 hidden。
const PHONE = '(max-width: 640px)';
function usePhone() {
  const [phone, setPhone] = useState(() => window.matchMedia(PHONE).matches);
  useEffect(() => {
    const m = window.matchMedia(PHONE);
    const on = () => setPhone(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return phone;
}
```

In `station-ui/src/components/Session.tsx`, in place of the old `Head`, add the ask banner, stop control and head:

```tsx
type Ask = { items: { text: string; href?: string; action?: string }[]; empty?: string };
function askOf(s: SessionRow, now: number, step: StepView | undefined, stoppedAt: number | null): Ask {
  if (isWaiting(s)) {
    const w = typeof s.gateAt === 'number' ? waitedLabel(now - s.gateAt) : null;
    return { items: [{ text: (s.stage ?? '') + ' 關卡等你回答' + (w ? '，' + w : ''), href: hrefOf('gate', s.id), action: 'answer' }] };
  }
  if (s.state === 'live' && !stoppedAt && step && step.over && step.took !== null && step.med !== null) {
    return { items: [{ text: step.name + ' 已 ' + spanLabel(step.took) + '（中位 ' + spanLabel(step.med) + '）：看經過，決定要不要停它', href: hrefOf('session', s.id, 'timeline'), action: 'see-why' }] };
  }
  if (stoppedAt || s.state === 'down') return { items: [], empty: '沒有要你處理的：這個 session 已停止，任務留在 ' + whereOf(s) };
  return { items: [] };
}

type Stop = { kind: 'idle' } | { kind: 'open' } | { kind: 'busy' } | { kind: 'refused'; why: string };
function StopControl({ s, nonce, onStopped }: { s: SessionRow; nonce?: string; onStopped(at: number): void }) {
  const [st, setSt] = useState<Stop>({ kind: 'idle' });
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const open = st.kind !== 'idle';
  useEffect(() => {
    if (st.kind === 'open') cancel.current?.focus();
    if (!open) return;
    const away = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setSt((x) => (x.kind === 'busy' ? x : { kind: 'idle' })); };
    document.addEventListener('click', away);
    return () => document.removeEventListener('click', away);
  }, [st.kind, open]);
  const close = () => (setSt({ kind: 'idle' }), btn.current?.focus());
  const confirm = async () => {
    setSt({ kind: 'busy' });
    const r = await fetch('/station/stop', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
      body: new URLSearchParams({ session: s.id, nonce: nonce ?? '' }) }).catch(() => null);
    const body = r ? ((await r.json().catch(() => null)) as { ok?: boolean; reason?: string } | null) : null;
    if (r && r.ok && body && body.ok) return void (setSt({ kind: 'idle' }), onStopped(Date.now()));
    setSt({ kind: 'refused', why: body?.reason ?? (r ? '回 ' + r.status : 'station serve 沒有回應') });
  };
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && open && st.kind !== 'busy') (e.preventDefault(), close()); };
  return (
    <div ref={wrap} className="sd-stop" data-block="session-stop" onKeyDown={onKey}>
      <Button ref={btn} variant="outline" data-action="stop-session" aria-haspopup="dialog" aria-expanded={open} aria-controls="sd-stop-pop"
        onClick={() => (open ? close() : setSt({ kind: 'open' }))}><Square className="size-4" aria-hidden="true" />停止 session</Button>
      {open && (
        <div className="sd-stop-pop" id="sd-stop-pop" role="dialog" aria-labelledby="sd-stop-h">
          <p className="sd-stop-h" id="sd-stop-h">停止「<span dir="auto">{s.task || '（未命名）'}</span>」？</p>
          <p className="sd-muted">正在跑的指令會被中斷，派出去的 agent 一起停。任務卡與已經 commit 的東西留著，任務停在 {whereOf(s)}；停了就收不回來，要接著做得在專案裡再打 /fankeel。</p>
          {st.kind === 'refused' && <p role="alert" className="sd-stop-err"><CircleAlert className="size-4" aria-hidden="true" />沒停下來：{st.why}</p>}
          <div className="sd-stop-acts">
            <Button ref={cancel} variant="outline" data-action="stop-cancel" disabled={st.kind === 'busy'} onClick={close}>不要停</Button>
            <Button variant="outline" className="sd-stop-go" data-action="stop-confirm" disabled={st.kind === 'busy'} aria-busy={st.kind === 'busy' || undefined}
              onClick={() => void confirm()}><Square className="size-4" aria-hidden="true" />{st.kind === 'busy' ? '停止中…' : '停止這個 session'}</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function Head({ s, steps, stoppedAt, nonce, onStopped }: { s: SessionRow; steps: StepView[]; stoppedAt: number | null; nonce?: string; onStopped(at: number): void }) {
  const started = s.started ? Date.parse(s.started) : NaN;
  const down = stoppedAt !== null || s.state === 'down';
  const now = steps.find((x) => x.at === 'now');
  const said = 'route：' + (now ? '第 ' + (steps.indexOf(now) + 1) + ' 站 ' + now.name + '，共 ' + steps.length + ' 站' : '不在 route 上');
  return (
    <section data-block="session-head" className="sd-head" aria-labelledby="sd-title">
      <div className="sd-head-main">
        <div className="sd-head-title">
          <nav aria-label="位置" className="sd-crumbs">
            <a className="sd-link-quiet" data-action="back-now" href={hrefOf('now')}>現在</a>
            <ChevronRight className="size-4 sd-crumb-sep" aria-hidden="true" /><span aria-current="page">session 詳情</span>
          </nav>
          <h1 id="sd-title" tabIndex={-1} className="sd-h1" dir="auto">{s.task || '（未命名）'}</h1>
          <p className="sd-meta">
            {s.project && <span className="sd-chip" dir="auto">{s.project}</span>}
            <code className="sd-code">{s.id.slice(0, 8)}</code>
            {s.model && <span>{s.model + (s.effort ? ' · ' + s.effort : '')}</span>}
            {s.account && <span className="sd-chip">{s.account}</span>}
            {Number.isFinite(started) && <span>開始於 <span className="tabular-nums">{hm(started)}</span></span>}
            <span>route 各站：耗時 / 這個專案這站的中位 · 花費</span>
          </p>
        </div>
        {down ? <span className="sd-chip" data-tone="stop"><Square className="size-4" aria-hidden="true" />已停止{stoppedAt ? ' · ' + hm(stoppedAt) : ''}</span>
          : s.state === 'live' ? <StopControl s={s} nonce={nonce} onStopped={onStopped} /> : null}
      </div>
      {steps.length > 0 && (
        <ol data-block="session-route" className="sd-route" aria-label={said}>
          {steps.map((st) => (
            <li key={st.name} className="sd-step" data-at={st.at} data-over={st.over ? '' : undefined}>
              <span className="sd-step-name">{st.name}<span className="sr-only">（{AT_WORD[st.at]}）</span></span>
              <span className="sd-step-t tabular-nums">
                {st.over && <><TriangleAlert className="size-3 sd-warn-ic" aria-hidden="true" /><span className="sr-only">超過中位，</span></>}
                <b>{st.took === null ? '—' : spanLabel(st.took)}</b>
                {st.med !== null && <span className="sd-muted">{' / ' + spanLabel(st.med)}</span>}
                {st.usd !== null && <span className="sd-muted">{' · ' + usd(st.usd)}</span>}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
```

In `station-ui/src/components/Session.tsx`, after `Head`, add the KPI row and the cards:

```tsx
function Kpis({ s, now, step, down }: { s: SessionRow; now: number; step: StepView | undefined; down: boolean }) {
  const cost = (s.usd ?? 0) + (s.agentUsd ?? 0);
  const upd = Number(s.updated);
  const quiet = Number.isFinite(upd) ? now - upd : null;
  let run = 0;
  const spark = stagesOf(s).map((g) => (run += g.usd ?? 0));
  const state = down ? { value: '已停止', sub: '任務留在 ' + whereOf(s) }
    : isWaiting(s) ? { value: '等你回答', sub: waitedText(typeof s.gateAt === 'number' ? waitedLabel(now - s.gateAt) : null) ?? '' }
    : { value: quiet !== null ? spanLabel(quiet) : '—', sub: '沒動靜' + (Number.isFinite(upd) ? '：最後一次更新在 ' + hm(upd) : '') };
  return (
    <div data-block="session-kpi" className="sd-kpis" aria-label="這個 session 的四個數字：狀態、本站耗時、花費、派工">
      <KpiTile label="狀態" value={state.value} sub={state.sub} tone={!down && isWaiting(s) ? 'warn' : undefined} />
      <KpiTile label="本站耗時" value={step && step.took !== null ? spanLabel(step.took) : '—'} tone={step?.over ? 'warn' : undefined} emphasis={step?.over}
        sub={step && step.med !== null ? '中位 ' + spanLabel(step.med) + (step.over && step.took !== null ? '，多 ' + spanLabel(step.took - step.med) : '') : '這個專案還沒有這站的中位'} />
      <KpiTile label="花費" value={cost > 0 ? usd(cost) : '—'} sub={'主 session ' + usd(s.usd ?? 0) + ' · 派工 ' + usd(s.agentUsd ?? 0)} spark={spark.length > 1 ? spark : undefined} />
      <KpiTile label="派工" value={typeof s.agents === 'number' ? s.agents + ' 個 agent' : '—'} sub={(s.running ?? 0) + ' 在跑'} />
    </div>
  );
}

function Cards({ s, detail, retry, now, off }: { s: SessionRow; detail: Got<Detail> | null; retry(): void; now: number; off(k: string): boolean }) {
  const d = detail && detail.ok ? detail.data : null;
  const body = (draw: (x: Detail) => ReactNode) => needDetail(s, detail, retry, draw);
  return (
    <div data-block="session-cards" className="sd-cards">
      <div data-pane="timeline" id="sd-pane-timeline" hidden={off('timeline')}>
        <ToolCard title="經過" block="session-timeline" count={d ? (d.events || []).length : undefined} more={hrefOf('session', s.id, 'timeline')} scroll>
          {body((x) => <TimelineRows detail={x} now={now} />)}
        </ToolCard>
      </div>
      <div data-pane="talk" id="sd-pane-talk" hidden={off('talk')}>
        <ToolCard title="對話" block="session-talk" count={d ? talkOutline(d).length : undefined} more={hrefOf('session', s.id, 'talk')} scroll>
          {body((x) => <TalkRecent detail={x} />)}
        </ToolCard>
      </div>
      <div data-pane="dispatch" id="sd-pane-dispatch" hidden={off('dispatch')}>
        <ToolCard title="派工" block="session-dispatch" count={d ? (d.rows || []).length : undefined} more={hrefOf('session', s.id, 'dispatch')}>
          {body((x) => <DispatchRows detail={x} now={now} />)}
        </ToolCard>
      </div>
    </div>
  );
}
```

In `station-ui/src/components/Session.tsx`, the new page export:

```tsx
export function Session({ data, load, now, route, go, reload }: PageProps) {
  const id = route.parts[0] ?? '';
  const sessions = (data?.sessions ?? []) as SessionRow[];
  const s = sessions.find((x) => x.id === id) ?? null;
  const tab = route.parts[1] ? tabOf(route.parts[1]) : null;
  const [stopped, setStopped] = useState<Record<string, number>>({});
  const [toast, setToast] = useState<string | null>(null);
  const phone = usePhone();
  const [pane, setPane] = useState('kpi');
  const off = (k: string) => phone && pane !== k;
  const [detail, retry] = useDetail(id, Boolean(s && s.hasDetail), s ? s.updated : null);
  const [talk, more, talkFail, reTalk] = useTalk(id, Boolean(s && s.hasDetail) && tab === 'talk');
  if (!s) {
    return (
      <div data-block="session-detail" className="sd-detail">
        {load.hasData && !load.error ? <NotFound id={id} /> : <NoData load={load} reload={reload} />}
      </div>
    );
  }
  const steps = stepViews(s, stageMedians(sessions, s));
  const step = steps.find((x) => x.at === 'now');
  const at = stopped[s.id] ?? null;
  const ask = askOf(s, now, step, at);
  const onStopped = (t: number) => {
    setStopped((m) => ({ ...m, [s.id]: t }));
    setToast(s.id);
    reload();
    window.setTimeout(() => document.getElementById('sd-title')?.focus(), 0);
  };
  return (
    <div data-block="session-detail" className="sd-detail">
      <div data-block="session-ask"><AskBanner items={ask.items} empty={ask.empty} /></div>
      <Head s={s} steps={steps} stoppedAt={at} nonce={data?.nonce} onStopped={onStopped} />
      {tab ? (
        <SessionBody s={s} tab={tab} detail={detail} retry={retry} talk={talk} onMore={more} talkFail={talkFail} reTalk={reTalk} now={now} go={go} />
      ) : (
        <>
          <SegTabs block="session-tabs" active={pane} onPick={setPane}
            tabs={[{ key: 'kpi', label: '概要' }, { key: 'timeline', label: '經過' }, { key: 'talk', label: '對話' }, { key: 'dispatch', label: '派工', count: s.agents }]} />
          <div data-pane="kpi" id="sd-pane-kpi" hidden={off('kpi')}>
            <Kpis s={s} now={now} step={step} down={at !== null || s.state === 'down'} />
          </div>
          <Cards s={s} detail={detail} retry={retry} now={now} off={off} />
        </>
      )}
      {toast === s.id && at !== null && (
        <div data-block="toast-stop" className="sd-toast" role="status" aria-live="polite">
          <CircleCheck className="size-4" aria-hidden="true" />
          <p className="sd-toast-t"><span>已停止「{s.task || '（未命名）'}」</span><span className="sd-muted">任務留在 {whereOf(s)}；要接著做，在專案裡再打 /fankeel。</span></p>
          <button type="button" className="sd-toast-x" data-toast-close aria-label="關閉通知" onClick={() => setToast(null)}><X className="size-4" aria-hidden="true" /></button>
        </div>
      )}
    </div>
  );
}
```

In `station-ui/src/components/Session.css`, delete the rules whose selectors start `.sd-step-mark`, `.sd-gate`, `.sd-gate-mark`, `.sd-badge`, `.sd-q`, `.sd-opt`, `.sd-kbd`, `.sd-hint`, `.sd-send`, `.sd-sent`, `.sd-grid`, `.sd-pane`, `.sd-figs`, the `.sd-step + .sd-step::before` and `.sd-step[data-at='gate']` lines and both `.sd-grid` media queries; change the coarse rule at line 67 to `@media (pointer: coarse) { .sd-link, .sd-link-quiet { min-block-size: 44px; } }`; then append:

```css
/* session 詳情的概要（mockup-session.html session-head, session-stop, session-route, session-kpi, session-cards, toast-stop）。 */
.sd-stop { position: relative; flex-shrink: 0; }
.sd-stop-pop { position: absolute; inset-block-start: calc(100% + 8px); inset-inline-end: 0; z-index: 20; display: flex; flex-direction: column; gap: 8px; inline-size: min(22rem, 90vw); padding: 16px; border: 1px solid var(--border); border-radius: var(--radius); background: var(--popover); color: var(--popover-foreground); box-shadow: 0 8px 24px rgb(0 0 0 / 0.12); font-size: 0.875rem; }
.sd-stop-h { font-weight: 600; overflow-wrap: anywhere; }
.sd-stop-acts { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
.sd-stop-go, .sd-stop-err { color: var(--destructive); }
.sd-stop-err { display: flex; align-items: flex-start; gap: 4px; }
.sd-chip[data-tone='stop'] { display: inline-flex; align-items: center; gap: 4px; padding-block: 4px; color: var(--sd-muted-ink); }
.sd-route { display: grid; grid-template-columns: repeat(auto-fit, minmax(7rem, 1fr)); gap: 8px; }
.sd-step { display: flex; flex-direction: column; gap: 4px; padding-block-start: 8px; border-block-start: 2px solid var(--border); font-size: 0.875rem; }
.sd-step[data-at='done'] { border-block-start-color: var(--muted-foreground); }
.sd-step[data-at='now'] { border-block-start-color: var(--primary); }
.sd-step[data-at='now'] .sd-step-name { font-weight: 600; }
.sd-step-t { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 2px; font-size: 0.75rem; }
.sd-step[data-over] .sd-step-t b, .sd-warn-ic { color: var(--sd-warn); }
.sd-kpis { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
@media (min-width: 1024px) { .sd-kpis { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
.sd-cards { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; }
@media (min-width: 1024px) { .sd-cards { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
.sd-toast { position: fixed; inset-block-end: 24px; inset-inline-end: 24px; z-index: 30; display: flex; align-items: flex-start; gap: 8px; max-inline-size: min(28rem, calc(100vw - 48px)); padding: 16px; border: 1px solid var(--border); border-radius: var(--radius); background: var(--popover); box-shadow: 0 8px 24px rgb(0 0 0 / 0.12); font-size: 0.875rem; }
.sd-toast-t { display: flex; flex: 1; flex-direction: column; gap: 4px; }
.sd-toast-x { display: inline-flex; align-items: center; justify-content: center; min-inline-size: 24px; min-block-size: 24px; border-radius: var(--radius-sm); }
.sd-toast-x:hover { background: var(--accent); }
.sd-toast-x:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
@media (pointer: coarse) { .sd-toast-x { min-inline-size: 44px; min-block-size: 44px; } }
```

4. Run them and watch them pass: `npx vitest run src/components/Session.test.tsx` (from `station-ui/`), then `npx tsc --noEmit -p .` from `station-ui/` for the removed names.

5. Commit: `feat(station-ui): session page overview with stop control`.

## Coverage

| promise | task |
|---|---|
| F2 guest 看一個 session 做到哪、花多少 — 現在 → 列 → session (2); done when session 頁頭顯示該任務、route 與花費 | Task 3 |
| §0 session 頁：這個任務做到哪、為什麼停、花多少、要不要停它 | Task 3 (head + route = 做到哪；ask + 狀態 tile = 為什麼停；花費 tile + route cost = 花多少；stop control = 要不要停它) |
| mockup-session.html `session-ask` — 卡住、關卡、沒事三種「要你做的事」 | Task 3 |
| mockup-session.html `session-head` — 任務、專案、id、model、開始於、麵包屑回「現在」 | Task 3 |
| mockup-session.html `session-stop` — 停止前說後果的小卡、送出中、焦點在「不要停」、Esc 關 | Task 3 (UI), Task 1 (`POST /station/stop`) |
| mockup-session.html `toast-stop` — 已停止通知，可關 | Task 3 |
| mockup-session.html `session-route` — 各站耗時 / 這個專案這站的中位 · 花費，超過中位標 ⚠ | Task 3 |
| mockup-session.html `session-kpi` — 狀態、本站耗時、花費（走勢）、派工 | Task 3 |
| mockup-session.html `session-cards` — 經過（新的在上）、對話（新的在下）、派工（在跑的在上，最多 5） | Task 2 (rows), Task 3 (cards) |
| mockup-session.html empty / loading / error states of head and the three cards | Task 2 (empty), Task 3 (`needDetail` loading and error, `NotFound`, `NoData`) |
| design §1 手機用分頁切換區塊；mockup-session.html `screen-session-phone` `session-tabs` — 概要・經過・對話・派工，一次一塊 | Task 3 (`SegTabs` block `session-tabs`, `usePhone`, `data-pane` + `hidden`) |
| design Data per screen: no session row for the session page | struck — the table has no session-page row; extremes come from mockup-session.html `data-x` and are covered by `Mid` truncation (Task 2) |
