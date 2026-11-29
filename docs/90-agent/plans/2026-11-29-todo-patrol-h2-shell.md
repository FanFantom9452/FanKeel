---
status: design-intent
task: task-20261129T020731
date: 2026-11-29
---

# TODO 全表盤點 H2 shell Implementation Plan

**Goal:** the PM shell closes only the top layer on Escape, its four tabs show G2's `counts`, and a node test pins the POST /todo refusal lines for the three sections.
**Architecture:** Shell.tsx moves its Escape handling to a capture-phase listener on `window` that closes 更多 and stops the event, so the task detail's bubble listener (Tasks.tsx:115, `!e.defaultPrevented`) never sees it, whatever the registration order. The tab links read `data.counts` from the same tasks poll the 任務 count already uses. The TODO form half is a server test: scripts/station.js:423 already returns every lint line; the test pins that.
**Tech Stack:** React 19.3.1, vitest 5.1.0, @testing-library/react 16.3.3, TypeScript 7.0.2 (station-ui/package.json); node >= 22.13 with `node:test` (package.json).
**Spec:** [2026-11-29-todo-patrol-design.md](2026-11-29-todo-patrol-design.md)
**Planned at:** a6c1576db

## Global Constraints

- No new dependencies in either package.json. station-ui already has everything these tests use.
- station-ui tests run from inside station-ui: `cd station-ui && npx vitest run src/v3/pm/<file>`. There is no vitest config at the repository root.
- station-ui sources use 2-space indents, single quotes and semicolons (Shell.tsx, shell.test.tsx). Node tests use `'use strict'`, 4-space indents, `node:test` with `node:assert/strict`, and scratch directories from `tests/tmp.js`. A test that starts the station server is named with `@slow` (tests/station-todo-files.test.js:84), so `npm run test:fast` skips it.
- Comments in station-ui/src/v3 are in Traditional Chinese. They say why, and cite the TODO id.
- The built bundle under assets/station-v3/ is committed (tests/station-v3-budget.test.js:40). No group owns it. These tasks do not rebuild it; see the notes file.
- Keep tests/station-todo-files.test.js, tests/station-todo.test.js, station-ui/src/v3/pm/shell.test.tsx and station-ui/src/v3/pm/Tasks.test.tsx green. The TODO entries list them under `skip:`, so they do not count as acceptance.
- `counts` shape (index 共用介面, from G2): the `/station/v3/tasks` response gains `counts: { projects: number, reqs: number, commits: number, evidence: number }`, the Shell tab ids, all four always sent together. An older server sends no `counts`, and then no number is drawn on those tabs.

## Risks

- jsdom may fire at-target listeners in a different order than browsers when an event is dispatched on `window` itself. Task 1 dispatches on `document.body`, the way a real keypress arrives. The existing shell.test.tsx:196 dispatch on `window` still closes 更多, because the capture listener fires either way.
- G2's `counts` may land with other keys, or with none for an empty project. Task 2 draws a number only where `typeof counts[tab] === 'number'`. It checks G2's builder in lib/station-v3-tasks.js first, and stops and reports if the keys differ from the four tab ids.
- The detail pane fetches `/thread` and rerenders. Tasks.tsx:113-118 re-adds its Escape listener on every render. Task 1's test waits for the detail heading before it presses Escape, so the listener in place is the latest one.
- POST /todo needs the station nonce from `station/station-data.js` (tests/station-todo-files.test.js:89-90). If serve() changes that, Task 3 fails at its first request. Task 3 copies that sibling's request path exactly.

## Task 1: Escape closes only the top layer

**Files:**
- Modify: `station-ui/src/v3/pm/Shell.tsx` — the keydown/pointerdown effect at lines 53-71: Escape moves to a capture listener that closes 更多, calls `preventDefault` and `stopPropagation`, and does nothing while 更多 is shut
- Read: `station-ui/src/v3/pm/Tasks.tsx` — the detail's Escape listener at :113-118, already `!e.defaultPrevented`; not changed
- Read: `station-ui/src/v3/pm/fixtures.ts` — `rowOf`, `threadOf`, `serve`
- Read: `station-ui/src/v3/pm/shell.test.tsx` — how V3App is rendered with a registered page
- Test: `station-ui/src/v3/pm/escape-layers.test.tsx`

**Interfaces:**
- Consumes: `TasksTab` from `station-ui/src/v3/pm/Tasks.tsx`; `rowOf`, `threadOf`, `serve` from `./fixtures`; `V3App` from `../main`; `registerPage`, `clearPages` from `../pages`; `hrefPm` from `../route`
- Produces: none

**Flows:** none — no flow table in the design; the screen is the existing PM shell
**Components:** none
**Covers:** none — the design numbers no R promises
**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus one test file.

1. Write the failing test. Create `station-ui/src/v3/pm/escape-layers.test.tsx`:

In `station-ui/src/v3/pm/escape-layers.test.tsx`, the whole file:

```tsx
// station-ui/src/v3/pm/escape-layers.test.tsx — station-ui-30：詳情與「更多」同時開著，按一次 Escape 只關最上層（更多），再按一次才關詳情；
// 與兩個監聽誰先註冊無關（Shell 在 capture 階段攔，Tasks 看 defaultPrevented）。
import { fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetApi } from '../api';
import { V3App } from '../main';
import { clearPages, registerPage } from '../pages';
import { hrefPm } from '../route';
import { rowOf, serve, threadOf } from './fixtures';
import { TasksTab } from './Tasks';

beforeEach(() => { resetApi(); clearPages(); registerPage('pm-tasks', TasksTab); });
afterEach(() => { vi.unstubAllGlobals(); location.hash = ''; });

const ROWS = [rowOf('T1'), rowOf('T2', { state: 'running', stage: 'build' })];
const detail = () => document.querySelector('[data-block="detail"]');
const escape = () => fireEvent.keyDown(document.body, { key: 'Escape' });

async function open() {
  serve((url) => (url.includes('/thread') ? threadOf() : { rows: ROWS, next: null }));
  location.hash = hrefPm('tasks', 'T1');
  render(<V3App />);
  await waitFor(() => expect(detail()?.querySelector('h2')?.textContent).toBe('手機推播失敗時重試三次再放棄'));
  const more = document.querySelector('.pm-nav-more') as HTMLDetailsElement;
  more.open = true;
  return more;
}

describe('Escape layers', () => {
  it('one Escape closes 更多 and leaves the detail open; the next one closes the detail', async () => {
    const more = await open();
    escape();
    expect(more.open).toBe(false);
    expect(location.hash).toBe(hrefPm('tasks', 'T1'));
    expect(detail()).not.toBeNull();
    escape();
    await waitFor(() => expect(location.hash).toBe(hrefPm('tasks')));
    await waitFor(() => expect(detail()).toBeNull());
    expect(more.open).toBe(false);
  });

  it('with 更多 shut, Escape goes straight to the detail', async () => {
    const more = await open();
    more.open = false;
    escape();
    await waitFor(() => expect(location.hash).toBe(hrefPm('tasks')));
  });

  it('a keydown listener added before or after the shell never sees the Escape that closed 更多 un-prevented', async () => {
    const early = vi.fn();
    window.addEventListener('keydown', early);
    try {
      const more = await open();
      const late = vi.fn();
      window.addEventListener('keydown', late);
      try {
        escape();
        expect(more.open).toBe(false);
        const seen = [...early.mock.calls, ...late.mock.calls].map(([e]) => (e as KeyboardEvent).defaultPrevented);
        expect(seen.every(Boolean)).toBe(true);
      } finally { window.removeEventListener('keydown', late); }
    } finally { window.removeEventListener('keydown', early); }
  });
});
```

2. Run it and watch the first case fail. The detail closes on the same Escape, so `location.hash` is `#/pm/tasks`:

```
cd station-ui && npx vitest run src/v3/pm/escape-layers.test.tsx
```

3. Write the implementation. In `station-ui/src/v3/pm/Shell.tsx`, replace the whole `useEffect(() => { … }, []);` that starts at line 53 (the one holding `shut`, `down` and `on`) with:

```tsx
  useEffect(() => {
    // 「更多」是蓋在畫面上的選單：Escape 或按在選單外要收起來，不然只能再按一次「更多」。
    const down = (e: PointerEvent) => {
      if (more.current?.open && !more.current.contains(e.target as Node)) more.current.open = false;
    };
    // station-ui-30：Escape 只關最上層。選單開著時在 capture 階段收起它、preventDefault 並停下事件，
    // 底下任務詳情的監聽（Tasks.tsx 看 defaultPrevented）就不動，與誰先註冊無關；選單沒開時不攔。
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !more.current?.open) return;
      more.current.open = false;
      e.preventDefault();
      e.stopPropagation();
    };
    const on = (e: KeyboardEvent) => {
      if (e.key !== '/' || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName)) return;
      e.preventDefault();
      box.current?.focus();
    };
    window.addEventListener('keydown', esc, true);
    window.addEventListener('keydown', on);
    document.addEventListener('pointerdown', down);
    return () => {
      window.removeEventListener('keydown', esc, true);
      window.removeEventListener('keydown', on);
      document.removeEventListener('pointerdown', down);
    };
  }, []);
```

4. Run it and watch it pass. Then run the shell's and the tab's own files, which press Escape too:

```
cd station-ui && npx vitest run src/v3/pm/escape-layers.test.tsx src/v3/pm/shell.test.tsx src/v3/pm/Tasks.test.tsx
```

5. Commit:

```
git add station-ui/src/v3/pm/Shell.tsx station-ui/src/v3/pm/escape-layers.test.tsx
git commit -m "fix(station-ui): Escape closes only the top layer — 更多 before the task detail (station-ui-30)"
```

## Task 2: the four tabs show their counts

**Files:**
- Modify: `station-ui/src/v3/pm/Shell.tsx` — the comment at line 25 goes; the poll reads `counts`; `link()` draws `<em data-count={tab}>` for 專案, 需求, Commit and 證據
- Read: `lib/station-v3-tasks.js` — G2's `counts` builder, to confirm the four keys before writing
- Read: `station-ui/src/v3/pm/api.ts` — `TasksPage` and `tasksPath`; not changed (see notes)
- Read: `station-ui/src/v3/pm/fixtures.ts` — `rowOf`, `serve`
- Test: `station-ui/src/v3/pm/shell-counts.test.tsx`

**Interfaces:**
- Consumes: `counts: { projects: number, reqs: number, commits: number, evidence: number }` on the `/station/v3/tasks` response (G2, index 共用介面)
- Produces: `<em data-count="projects|reqs|commits|evidence">` on the shell's tab links, written the same way as the existing `<em data-count="tasks">`

**Flows:** none — no flow table in the design; the screen is the existing PM shell
**Components:** tab-bar
**Covers:** none — the design numbers no R promises
**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus one test file.

1. Write the failing test. Create `station-ui/src/v3/pm/shell-counts.test.tsx`:

In `station-ui/src/v3/pm/shell-counts.test.tsx`, the whole file:

```tsx
// station-ui/src/v3/pm/shell-counts.test.tsx — station-ui-33 畫面那半：/station/v3/tasks 的 counts 餵進殼層，專案、需求、Commit、證據四個 tab 各顯示對應數字；
// 舊 server 沒送 counts 時這四個 tab 不畫數字（不寫 0）。
import { render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetApi } from '../api';
import { V3App } from '../main';
import { clearPages, registerPage } from '../pages';
import { rowOf, serve } from './fixtures';

beforeEach(() => { resetApi(); clearPages(); registerPage('pm-tasks', () => <p>任務表</p>); });
afterEach(() => { vi.unstubAllGlobals(); location.hash = ''; });

const ROWS = [rowOf('T1'), rowOf('T2', { state: 'running', stage: 'build' })];
const labels = () => [...document.querySelectorAll('.pm-nav > .pm-nav-tab, .pm-end > .pm-nav-tab')].map((a) => a.textContent);
const count = (tab: string) => document.querySelector(`.pm-nav > [data-action="pm-${tab}"] [data-count="${tab}"]`)?.textContent;

describe('PmShell tab counts', () => {
  it('draws each of the four counts on its tab, with thousands separators', async () => {
    serve(() => ({ rows: ROWS, next: null, counts: { projects: 9, reqs: 612, commits: 1284, evidence: 506 } }));
    location.hash = '#/pm/tasks';
    render(<V3App />);
    await waitFor(() => expect(count('projects')).toBe('9'));
    expect([count('reqs'), count('commits'), count('evidence')]).toEqual(['612', '1,284', '506']);
    expect(labels()).toEqual(['專案9', '任務2', '需求612', 'Commit1,284', '證據506', '花費', '設定', '側欄']);
    const menu = document.querySelector('.pm-menu [data-action="pm-commits"] [data-count="commits"]');
    expect(menu?.textContent).toBe('1,284');
  });

  it('a response with no counts draws no number on those four tabs', async () => {
    serve(() => ({ rows: ROWS, next: null }));
    location.hash = '#/pm/tasks';
    render(<V3App />);
    await waitFor(() => expect(document.querySelector('[data-count="tasks"]')?.textContent).toBe('2'));
    expect(['projects', 'reqs', 'commits', 'evidence'].map(count)).toEqual([undefined, undefined, undefined, undefined]);
    expect(labels()).toEqual(['專案', '任務2', '需求', 'Commit', '證據', '花費', '設定', '側欄']);
  });
});
```

2. Run it and watch the first case fail, with no `[data-count="projects"]`:

```
cd station-ui && npx vitest run src/v3/pm/shell-counts.test.tsx
```

3. Open `lib/station-v3-tasks.js` and find where G2 builds `counts`. If its keys are not `projects`, `reqs`, `commits` and `evidence`, stop and report that rather than renaming them here.

4. Write the implementation. In `station-ui/src/v3/pm/Shell.tsx`, replace line 25 (the comment that starts `// mockup 在專案、需求、Commit、證據 tab 上也有數字`) with:

```tsx
// station-ui-33：專案、需求、Commit、證據 tab 的數字從 /station/v3/tasks 的 counts 來（lib/station-v3-tasks.js），
// 鍵是這裡的 tab id，四個一起送；舊 server 沒送就不畫，不寫 0 冒充。api.ts 的 TasksPage 不歸這組，先在這裡加寬。
type Counted = TasksPage & { counts?: { projects: number; reqs: number; commits: number; evidence: number } };
```

Then, in `station-ui/src/v3/pm/Shell.tsx`, replace the poll line `const { data, error } = usePoll<TasksPage>(tasksPath(), TASKS_MS);` with:

```tsx
  const { data, error } = usePoll<Counted>(tasksPath(), TASKS_MS);
  const counts: Partial<Record<string, number>> = data?.counts ?? {};
```

Then, in `station-ui/src/v3/pm/Shell.tsx` inside `link()`, replace the line `{t.tab === 'tasks' && data && <em data-count="tasks">{rows.length}{plus}</em>}` with:

```tsx
      {t.tab === 'tasks'
        ? data && <em data-count="tasks">{rows.length}{plus}</em>
        : typeof counts[t.tab] === 'number' && <em data-count={t.tab}>{(counts[t.tab] as number).toLocaleString('en')}</em>}
```

5. Run it and watch it pass, with the shell's own file beside it. shell.test.tsx:28 still expects `專案` with no number, because its page sends no `counts`:

```
cd station-ui && npx vitest run src/v3/pm/shell-counts.test.tsx src/v3/pm/shell.test.tsx
```

6. Commit:

```
git add station-ui/src/v3/pm/Shell.tsx station-ui/src/v3/pm/shell-counts.test.tsx
git commit -m "feat(station-ui): PM tabs show the counts /station/v3/tasks sends (station-ui-33)"
```

## Task 3: POST /todo returns every refusal line for the three sections

**Files:**
- Read: `scripts/station.js` — `addTodoFile` at :412-437 and the `/todo` route at :1662-1678
- Read: `lib/todolint.js` — `lint` at :289, `HEADS` at :15
- Read: `tests/station-todo-files.test.js` — the fixture and the nonce request this copies
- Read: `lib/registry.js` — `ensureLayout`, `writeSession`
- Read: `lib/todo.js` — `add`, `parse`
- Read: `tests/tmp.js` — the scratch directory helper
- Test: `tests/station-todo-form.test.js` — new file; no production file changes, because scripts/station.js:423 already returns `'entry lint — ' + said.join('\n')`

**Interfaces:**
- Consumes: `lint(text, { state, froms, root, plugin })` from `lib/todolint.js`; `serve(opts)` from `scripts/station.js`
- Produces: none

**Covers:** none — the design numbers no R promises
**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus one test file.

1. Write the test. In `tests/station-todo-form.test.js`, the whole file:

```js
'use strict';
// station-ui-28: 記成 TODO's POST /todo, refused by the entry lint, answers with
// every line lib/todolint.js printed, verbatim and one per line, so a form can show
// them: one 「缺標題」 line for each of ## 要做的, ## 驗收 and ## 不算完成 that is
// missing. A body with all three is written. The form that prefills the three
// headings has no surface in station-ui today (a76361f4f removed the old pages);
// see docs/90-agent/plans/2026-11-29-todo-patrol-h2-shell-notes.md.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const registry = require('../lib/registry.js');
const lib = require('../lib/todo.js');
const tmp = require('./tmp.js');
const { lint } = require('../lib/todolint.js');

const PLUGIN = path.join(__dirname, '..');
const SID = 'ffffffff-8888-4888-8888-888888888888';
const GAP = '現在：表單送來一個問題。 缺什麼：還沒有人回答。 不補會怎樣：問題會被忘掉。';
const FORM = (what) => '〔station〕station｜' + what + ' ' + GAP;
const HEADS = ['## 要做的', '## 驗收', '## 不算完成'];
const BODY = 'From the station, 2026-10-02: a question raised in the middle of a session and parked here. '
    + 'It should become one decided change, written down where the next session can pick it up. '
    + 'Done when the change lands and this entry is closed by the sha that landed it.';
const INTRO = 'From the station, 2026-10-02: a question raised in the middle of a session and parked here.';
const TODO = ['## 要做的', '- docs/station.md 寫下這個問題的決定'];
const ACCEPT = ['## 驗收', '- user: docs/station.md 「這樣決定可以」'];
const FORBID = ['## 不算完成', '- touch: docs/todo/a-1.md'];
const bodyOf = (...parts) => [INTRO, ...parts.flatMap((p) => ['', ...p])].join('\n');

function fixture() {
    const base = tmp('fankeel-station-todoform-');
    const cfg = path.join(base, 'cfg');
    const r1 = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(r1);
    registry.writeSession(r1, SID, { task: 't', stage: 'land', route: ['build', 'land'], active: false, claims: [],
        started: '2026-09-11T10:00:00.000Z', updated: '2026-09-11T10:05:00.000Z', configDir: cfg });
    fs.mkdirSync(path.join(r1, 'docs', 'todo'), { recursive: true });
    fs.writeFileSync(path.join(r1, 'docs', 'station.md'), '# station\n');
    fs.writeFileSync(path.join(r1, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
        { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
    lib.add(r1, { label: 'a', title: '條目｜一', description: GAP, state: 'ready', body: BODY });
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(r1)]: '2026-09-11T10:00:00.000Z' }) + '\n');
    return { cfg, r1 };
}

const request = (url, body) => new Promise((resolve, reject) => {
    const req = http.request(url, { method: body ? 'POST' : 'GET', headers: body ? { 'content-type': 'application/x-www-form-urlencoded' } : {} }, (res) => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { text += c; });
        res.on('end', () => resolve({ status: res.statusCode, text }));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
});

async function station(f, run) {
    const { serve } = require('../scripts/station.js');
    const s = await serve({ configDir: f.cfg, roots: [f.r1], port: 0, idleMs: 60e3, open: false });
    try {
        const data = await request(s.url + 'station/station-data.js');
        const nonce = /"nonce":"([^"]+)"/.exec(data.text)[1];
        const post = (o) => request(s.url + 'todo', new URLSearchParams(Object.assign({ nonce, root: f.r1, id: SID }, o)).toString());
        await run(post);
    } finally {
        s.close();
    }
}

const linesOf = (text) => {
    assert.ok(text.startsWith('entry lint — '), text);
    return text.slice('entry lint — '.length).replace(/\n$/, '').split('\n');
};
const said = (f, body) => lint(body, { state: 'decision', froms: [], root: f.r1, plugin: PLUGIN });

test('a body with none of the three sections gets one 缺標題 line per section, every lint line verbatim, and no file @slow', async () => {
    const f = fixture();
    const dir = path.join(f.r1, 'docs', 'todo');
    const before = fs.readdirSync(dir).sort();
    await station(f, async (post) => {
        const res = await post({ text: FORM('沒有三段'), link: 'docs/station.md', body: BODY });
        assert.equal(res.status, 400, res.text);
        const lines = linesOf(res.text);
        assert.deepEqual(lines, said(f, BODY), 'the response carries what lint printed, line for line');
        for (const h of HEADS) assert.ok(lines.includes('缺標題 ' + h), h + ' missing from ' + res.text);
        assert.deepEqual(fs.readdirSync(dir).sort(), before, 'a refused body leaves no file');
    });
});

test('a body missing only ## 不算完成 is refused for that section alone @slow', async () => {
    const f = fixture();
    const body = bodyOf(TODO, ACCEPT);
    await station(f, async (post) => {
        const res = await post({ text: FORM('少一段'), link: 'docs/station.md', body });
        assert.equal(res.status, 400, res.text);
        const lines = linesOf(res.text);
        assert.deepEqual(lines, said(f, body));
        assert.deepEqual(HEADS.map((h) => lines.includes('缺標題 ' + h)), [false, false, true]);
    });
});

test('a body with all three sections is written as an entry file @slow', async () => {
    const f = fixture();
    const body = bodyOf(TODO, ACCEPT, FORBID);
    assert.deepEqual(said(f, body), [], 'the three-section body is one the lint accepts');
    await station(f, async (post) => {
        const res = await post({ text: FORM('三段都有'), link: 'docs/station.md', body });
        assert.equal(res.status, 201, res.text);
        const made = lib.parse(fs.readFileSync(path.join(f.r1, 'docs', 'todo', res.text.trim() + '.md'), 'utf8'));
        assert.equal(made.body, body);
    });
});
```

2. Run it. It should pass on the first run, because the behaviour landed in 27ad60586. This task pins that behaviour. If a case fails, report the failing assertion. Do not edit scripts/station.js, which this group does not own.

```
node --test tests/station-todo-form.test.js
```

3. Check that the test could fail, without touching scripts/station.js. The first case only tells `said.join('\n')` from `said[0]` if its fixture draws two or more lint lines. Write the first case's entry text to `.fankeel/build/task-20261129T020731/scratch/todo-form-fixture.md`, then print how many lines `lint` returns for it:

```
node -e "const {lint}=require('./lib/todolint.js');const t=require('fs').readFileSync(process.argv[1],'utf8');console.log('lint lines',lint(t,{state:'open',froms:[],root:process.cwd()}).length)" .fankeel/build/task-20261129T020731/scratch/todo-form-fixture.md
```

Expected: `lint lines 3` or more. With fewer than two, widen the fixture until each of the three sections draws its own line.

4. Commit:

```
git add tests/station-todo-form.test.js
git commit -m "test: POST /todo answers with every entry-lint line for the three sections (station-ui-28)"
```

## Coverage

| promise | task |
|---|---|
| station-ui-30 「PM 詳情｜Escape 連關更多選單」: station-ui/src/v3/pm/Shell.tsx:60 calls `preventDefault` and stops the event once the first layer has closed. | Task 1 |
| station-ui-28 「TODO 表單｜沒顯示三段」: 27ad60586 merged the form. tests/station-todo-form.test.js is still missing; add it, pinning the three sections. | Task 3 (server half: every refusal line, one 缺標題 per missing section). The prefilled-form half has no surface in station-ui; see notes |
| station-ui-33, screen half: the four tabs show the `counts` from §8. | Task 2 |
| station-ui-32 「PM 詳情｜全文沒渲染表格」: station-ui/src/v3/pm/Detail.tsx:38 renders the full text as markdown | struck — group H1 |
| station-ui-29 「PM 詳情｜程式跳轉捲整頁」: Detail.tsx:20 scrolls only the detail pane | struck — group H1 |
| station-122 「PM 詳情頭行｜開頭多分隔點」: Detail.tsx:191 prints the project and the `·` separator | struck — group H1 |
