---
status: design-intent
task: task-20261121T201432
---

# 手機版 /m 重新設計 — E todos Implementation Plan

**Goal:** give /m's two TODO tabs — the bottom bar's TODO and the session page's TODO — a real list: one project's open TODO entries over `GET /station/todos.json`, drawn by `MobileTodos`.
**Architecture:** `lib/phonetodos.js` reads one project's open entries with `lib/todo.js` (folder mode, or a hand-written `TODO.md`) and names, per entry, the session it belongs to — the one whose registry entry lists it under `todo` (`task.js start --todo`), else the one whose build-dir name `task-<stamp>` its text names. `scripts/station.js` serves it beside `/station/mobile.json`; `lib/peers.js` lets a phone read another computer's through `/station/peer/<machine>/…`. `station-ui/src/components/MobileTodos.tsx` fetches it — one root, or (scope 全部專案) every project dir the mobile.json rows name, `machine` keeping one computer's — and draws rows grouped by state. A session whose registry entry sets `project` works in `<registry root>/<project>` (`lib/station.js:839-841` walks such dirs), while mobile.json rows carry the registry `root` and only a project name (`lib/mobile.js:57`): so `task=` makes the server read the dir that session works in, and 全部專案 joins a row's `project` to its `root`.
**Tech Stack:** Node >=22.13 (`package.json` `engines`), CommonJS, `node:test` + `node:assert/strict`; station-ui React 19.3.1, TypeScript 7.0.2, vitest 5.1.0, @testing-library/react 16.3.3 (`station-ui/package.json`). No dependencies added.
**Spec:** [2026-11-23-mobile-station-design.md](2026-11-23-mobile-station-design.md) §1
**Planned at:** 4fce1a7cb

## Global Constraints

- No new dependency, no new file under `hooks/`, no new generated name (`CONTRIBUTING.md:41`).
- `lib/*.js` stays pure and never requires `scripts/` or `hooks/` (`CONTRIBUTING.md:20`).
- Tests are `node --test`; every exported name needs an importer, and a new test file is staged with `git add` before `tests/source.test.js` can see it (`CONTRIBUTING.md:24`). Temp dirs come from `tests/tmp.js` (`tmp(prefix)`).
- TODO entries are read only through `lib/todo.js` (`folderOf`, `readFolder`, `load`, `serialize`) — the one reader every consumer shares (`lib/todo.js:3`); nothing here writes an entry.
- Node code: four-space indentation, `'use strict';` first line, single quotes — as in `lib/todo.js`, `lib/peers.js`. station-ui code: two-space indentation, a leading Chinese comment naming the file and the mockup blocks, `@/` imports — as in `station-ui/src/components/MobileFiles.tsx`.
- station-ui reads the station only through `getJson` in `station-ui/src/lib/fetch.ts` (it never throws; a failure is `ok: false`).
- Class names come from what `station-ui/src/components/Mobile.css` already has (`m-sec`, `m-sec-head`, `m-rows`, `m-row`, `m-row-1`, `m-row-name`, `m-row-2`, `m-state`, `m-problem`, `m-btn`) plus Tailwind utilities; `Mobile.css` is group F's and is not edited here.
- Do not touch `scripts/station.js:700-800`, `station-ui/src/App.tsx` (`useStation`), `station-ui/src/lib/poll.js` (index; the TODO 全表盤點 session owns them). `scripts/station.js` is edited only inside `1220-1230` (this group's `owns`), so the new module is required inside the handler, not at the top of the file.
- `/station/todos.json` keeps the index's exact shape: `{ todos: { id: string; title: string; state: string; task: string | null }[] }`, open entries only, 404 for a root no registry lists.
- Version: do not hand-edit a version number; `scripts/version.js` moves it at land (`CONTRIBUTING.md:29`).
- An implementer runs only its own test file; the parent runs `suite.js --fast` before committing the group.

## Risks

- The handler finds a project by `path.resolve(root)` among each registry's `root` and its `profiles` keys (`lib/station.js:843`, keyed by the project dirs it walked) — Task 1 — the HTTP test written in step 1 (run in steps 2 and 5) asserts 200 on the fixture root before anything else, and 200 on its `sub` project dir; a 404 there means the key is not resolved the same way, and the handler compares `path.resolve` of both sides.
- mobile.json rows carry the registry `root` and a project name that is `s.project || tail(root)` (`lib/mobile.js:57`), so "no project" and "a project named like the root's own folder" look the same — Task 2 — `projectDir` reads `root` itself when the name equals the root's last segment and `root + sep + project` otherwise; a session whose `project` happens to equal the root's folder name is read at the root under 全部專案. The session page is not affected: there `task=` makes the server take the dir from the session's registry entry (Task 1).
- `scripts/station.js` line numbers drift when a neighbour commits on the shared checkout — Task 1 — the step anchors on the text of the `/m/manifest.webmanifest` line, not on 1220.
- Only some entries name their task: in this repository 20 of 47 open entries carry a `task-<stamp>` in their text, and `todo` links exist only for tasks started with `--todo` — Task 1 — the session page's TODO tab will often be empty; the test covers both links and a session in another project of the same registry, and the empty text says so (group D passes it).
- vitest's fetch stub matches whole URL strings — Task 2 — the test builds every expected URL with `encodeURIComponent`, which is what `todosUrl` uses; a component switched to `URLSearchParams` would encode the same characters differently (`%5C` either way, but spaces as `+`).

## Task 1: one project's open TODO entries over GET /station/todos.json

**Files:**
- Modify: `lib/phonetodos.js` — new: `todosOf(dir, regRoot, task)` and `stampOf(started)`
- Modify: `scripts/station.js:1220-1230` — the `GET /station/todos.json` handler, above `/m/manifest.webmanifest`
- Modify: `lib/peers.js` — `FORWARD.GET` adds `/station/todos.json`
- Read: `lib/todo.js` — `folderOf`, `readFolder`, `load`, `SECTIONS`, `serialize` (the fixture)
- Read: `lib/registry.js` — `readAll`, `todosOf`, `projectOf`, `ensureLayout`, `writeSession`
- Read: `lib/intercepts.js` — line 127, the `task-<stamp>` rule `stampOf` repeats
- Read: `tests/station-todo.test.js` — the served-station fixture this test copies
- Read: `tests/peers-forward-files.test.js` — the `peers.forward` fake sender this test copies
- Read: `tests/peers-forward.test.js` — only run, in step 5, to show the widened `FORWARD.GET` breaks none of its forwards; not edited
- Read: `lib/station.js` — 733 (a row's `project`) and 837-843 (the project dirs a registry walks, `profiles`' keys)
- Test: `tests/phone-todos.test.js`

**Interfaces:**
- Consumes: none
- Produces: `todosOf(dir: string, regRoot: string, task: string | null) → { todos: { id: string; title: string; state: string; task: string | null }[] }` — with `task` a session of `regRoot`, the dir read is the one that session works in (`path.resolve(regRoot, project)` when its entry sets `project`, else `regRoot`), not `dir` — and `stampOf(started: string | null) → string` in `lib/phonetodos.js`; `GET /station/todos.json?root=<project root>[&task=<session id>]` → 200 that JSON, 404 `no such project on this station` for a root no registry lists or none given, 500 `cannot read the TODO entries: <why>`; `peers.forward(…, 'GET', '/station/todos.json?…')` passes on

**Flows:** none

**Dispatch:** implementer, opus, high — the profile raises an architectural task to at least opus at high effort; which session an entry belongs to is a rule to reason about (links first, then the build-dir name, only sessions of that project), not a transcription.

1. Write the failing test.

   In `tests/phone-todos.test.js`, write:

   ```js
   'use strict';
   // mobile-station design §1: /m's TODO tabs read one project's open entries through
   // lib/phonetodos.js and GET /station/todos.json; another computer's pass on through lib/peers.js.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const http = require('node:http');
   const todo = require('../lib/todo.js');
   const registry = require('../lib/registry.js');
   const peers = require('../lib/peers.js');
   const { todosOf, stampOf } = require('../lib/phonetodos.js');
   const tmp = require('./tmp.js');

   const A = 'aaaaaaaa-2323-4323-8323-00000000e001';
   const B = 'aaaaaaaa-2323-4323-8323-00000000e002';
   const C = 'aaaaaaaa-2323-4323-8323-00000000e003';
   const entry = (state, title, more) => todo.serialize(Object.assign({ label: 'ui', title, description: title + '的說明', state,
       link: '', group: '', timing: '', stamp: '', done: null, body: '' }, more));

   // A folder-mode TODO under dir: one docs/todo/<id>.md per [id, text].
   function folder(dir, files) {
       fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
       fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
       fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
           { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
       for (const [id, text] of files) fs.writeFileSync(path.join(dir, 'docs', 'todo', id + '.md'), text);
   }

   // A folder-mode project: four open entries and a done one; A links ui-2 and ui-1, B's build
   // dir is named in ui-3's body. C's registry entry sets project 'sub' (lib/station.js:839-841
   // walks <root>/sub), so its TODO is sub's: it links sub-1 there, and ui-10 here is not its.
   function project(cfg) {
       const r = tmp('fankeel-phone-todos-');
       folder(r, [
           ['ui-1', entry('blocked', '等 B 的那條')],
           ['ui-2', entry('ready', '先做這條')],
           ['ui-3', entry('decision', '要不要改', { body: '來源：task-20261122T090000 的 plan 記下。' })],
           ['ui-4', entry('watch', '看著就好')],
           ['ui-10', entry('ready', '第十條')],
           ['ui-5', entry('done', '做完了', { done: { at: '2026-11-20', sha: 'abcdef1', disposition: 'done', session: '' } })],
       ]);
       folder(path.join(r, 'sub'), [['sub-1', entry('ready', '子專案那條')]]);
       registry.ensureLayout(r);
       const s = Object.assign({ task: 't', stage: 'build', route: ['survey', 'build'], active: true, claims: [],
           updated: new Date().toISOString() }, cfg ? { configDir: cfg } : {});
       registry.writeSession(r, A, Object.assign({ started: '2026-11-21T20:14:32.000Z', todo: ['ui-2', 'ui-1'] }, s));
       registry.writeSession(r, B, Object.assign({ started: '2026-11-22T09:00:00.000Z' }, s));
       registry.writeSession(r, C, Object.assign({ started: '2026-11-22T10:00:00.000Z', project: 'sub', todo: ['ui-10', 'sub-1'] }, s));
       return r;
   }
   const SUB = [{ id: 'sub-1', title: '子專案那條', state: 'ready', task: C }];

   const ALL = [
       { id: 'ui-2', title: '先做這條', state: 'ready', task: A },
       { id: 'ui-10', title: '第十條', state: 'ready', task: null },
       { id: 'ui-3', title: '要不要改', state: 'decision', task: B },
       { id: 'ui-1', title: '等 B 的那條', state: 'blocked', task: A },
       { id: 'ui-4', title: '看著就好', state: 'watch', task: null },
   ];

   test('stampOf is the build directory name a task starts under', () => {
       assert.equal(stampOf('2026-11-21T20:14:32.000Z'), 'task-20261121T201432');
       assert.equal(stampOf(null), '');
   });

   test('a folder project: open entries only, by state then id, each with the session it belongs to', () => {
       const r = project();
       assert.deepEqual(todosOf(r, r, null), { todos: ALL });
   });

   test('task keeps that session\'s entries: its links, or the entries naming its build dir', () => {
       const r = project();
       assert.deepEqual(todosOf(r, r, A).todos.map((t) => t.id), ['ui-2', 'ui-1']);
       assert.deepEqual(todosOf(r, r, B).todos.map((t) => t.id), ['ui-3']);
       assert.deepEqual(todosOf(r, r, C), { todos: SUB }, 'a session whose entry sets project reads that project\'s TODO, not the root\'s');
   });

   test('a project dir of the registry: its own entries with the sessions working there; task reads that session\'s dir', () => {
       const r = project();
       assert.deepEqual(todosOf(path.join(r, 'sub'), r, null), { todos: SUB });
       assert.deepEqual(todosOf(path.join(r, 'sub'), r, A).todos.map((t) => t.id), ['ui-2', 'ui-1'], 'A works in the root, whichever dir was asked');
   });

   test('a hand-written TODO.md reads its bullets by heading; no TODO at all is none', () => {
       const r = tmp('fankeel-phone-todos-md-');
       fs.writeFileSync(path.join(r, 'TODO.md'), '# TODO\n\n## Ready\n\n- 〔ui〕先做這條 — 說明\n\n## Needs a decision\n\n- 要不要改\n\n## Blocked\n\n## Watch\n');
       assert.deepEqual(todosOf(r, r, null).todos, [
           { id: 'TODO.md:5', title: '先做這條 — 說明', state: 'ready', task: null },
           { id: 'TODO.md:9', title: '要不要改', state: 'decision', task: null },
       ]);
       assert.deepEqual(todosOf(tmp('fankeel-phone-todos-none-'), null, null), { todos: [] });
   });

   function station() {
       const base = tmp('fankeel-phone-todos-http-');
       const cfg = path.join(base, 'cfg');
       fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
       const r1 = project(cfg);
       fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
       fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(r1)]: '2026-11-23T08:00:00.000Z' }) + '\n');
       return { cfg, r1 };
   }

   const request = (url) => new Promise((resolve, reject) => {
       const req = http.request(url, { method: 'GET' }, (res) => {
           let text = '';
           res.setEncoding('utf8');
           res.on('data', (c) => { text += c; });
           res.on('end', () => resolve({ status: res.statusCode, text }));
       });
       req.on('error', reject);
       req.end();
   });
   const was = process.cwd();
   test.after(() => process.chdir(was));

   test('GET /station/todos.json answers a listed project and its project dirs, filters by task, and 404s any other root', async () => {
       const f = station();
       const { serve } = require('../scripts/station.js');
       process.chdir(path.dirname(f.cfg));
       const s = await serve({ configDir: f.cfg, roots: [f.r1], port: 0, idleMs: 60e3, open: false });
       const get = (q) => request(s.url + 'station/todos.json' + q);
       try {
           const all = await get('?root=' + encodeURIComponent(f.r1));
           assert.equal(all.status, 200, all.text);
           assert.deepEqual(JSON.parse(all.text), { todos: ALL });
           const mine = await get('?root=' + encodeURIComponent(f.r1) + '&task=' + B);
           assert.deepEqual(JSON.parse(mine.text), { todos: [{ id: 'ui-3', title: '要不要改', state: 'decision', task: B }] });
           const theirs = await get('?root=' + encodeURIComponent(f.r1) + '&task=' + C);
           assert.deepEqual(JSON.parse(theirs.text), { todos: SUB }, 'the session page asks with the registry root; C\'s TODO is sub\'s');
           const sub = await get('?root=' + encodeURIComponent(path.join(f.r1, 'sub')));
           assert.equal(sub.status, 200, sub.text);
           assert.deepEqual(JSON.parse(sub.text), { todos: SUB }, '全部專案 asks for the project dir itself');
           const other = await get('?root=' + encodeURIComponent(tmp('fankeel-phone-todos-other-')));
           assert.equal(other.status, 404);
           assert.match(other.text, /no such project on this station/);
           assert.equal((await get('')).status, 404);
       } finally {
           s.close();
       }
   });

   test('a phone reads another computer\'s TODO through this station: the GET passes on with its query', async () => {
       const dir = tmp('fankeel-phone-todos-peer-');
       const TOKEN = 'T'.repeat(43);
       fs.mkdirSync(path.join(dir, 'fankeel'), { recursive: true });
       fs.writeFileSync(path.join(dir, 'fankeel', 'peers.json'), JSON.stringify({ peers: [{ dnsName: 'lab.t.ts.net', name: 'lab', token: TOKEN, paired: 1, seen: null, last: null }] }));
       const calls = [];
       const send = async (o) => {
           calls.push(o);
           return { status: 200, headers: { 'content-type': 'application/json' }, body: Buffer.from('{"todos":[]}') };
       };
       const q = '/station/todos.json?root=' + encodeURIComponent('F:\\ymlab\\lab') + '&task=' + A;
       const got = await peers.forward(dir, 'lab', 'GET', q, {}, null, send);
       assert.deepEqual([got.status, String(got.body)], [200, '{"todos":[]}']);
       assert.equal(calls.length, 1);
       assert.equal(calls[0].url, 'https://lab.t.ts.net' + q);
       assert.equal(calls[0].headers.cookie, 'fk_device=' + TOKEN, 'never the phone\'s own cookie');
   });
   ```

2. Run it and watch it fail:

   ```
   node --test tests/phone-todos.test.js
   ```

   Expected: `Cannot find module '../lib/phonetodos.js'`.

3. Write the module.

   In `lib/phonetodos.js`, write:

   ```js
   'use strict';

   // mobile-station design §1: the open TODO entries of one project for /m — the bottom bar's
   // TODO tab and the session page's TODO tab (GET /station/todos.json, scripts/station.js).
   // Read with lib/todo.js, the reader every consumer shares; a done entry is never one.
   //
   // `task` is the session an entry belongs to: the one whose registry entry lists it under
   // `todo` (`task.js start --todo`, registry.todosOf), else the one whose build directory
   // name — `task-<started stamp>`, the rule lib/intercepts.js:127 uses — the entry's
   // description or body names, which is how a stage's `found:` entry says where it came
   // from. Only sessions working in this project count: ids are per folder. A session whose
   // entry sets `project` works in <registry root>/<project> (lib/station.js:839-841).

   const path = require('node:path');
   const todo = require('./todo.js');
   const registry = require('./registry.js');

   const ORDER = ['ready', 'decision', 'blocked', 'watch'];
   // TODO.md mode: the heading a bullet sits under is its state, in todo.SECTIONS' order.
   const SECTION_STATE = new Map(todo.SECTIONS.map((s, i) => [s, ORDER[i]]));
   const TITLE_MAX = 60;

   function stampOf(started) {
       return typeof started === 'string' && started ? 'task-' + started.replace(/[-:]/g, '').slice(0, 15) : '';
   }

   // Every session of the registry at regRoot, with the dir it works in: the root, or the
   // project dir its entry names.
   function sessionsIn(regRoot) {
       return registry.readAll(regRoot).entries.map(({ sessionId, data }) => ({
           id: sessionId, dir: path.resolve(regRoot, registry.projectOf(data) || ''),
           todo: registry.todosOf(data), stamp: stampOf(data.started),
       }));
   }

   function taskOf(id, text, sessions) {
       const linked = sessions.find((s) => s.todo.includes(id));
       if (linked) return linked.id;
       const named = sessions.find((s) => s.stamp && text.includes(s.stamp));
       return named ? named.id : null;
   }

   function cut(text) {
       const chars = Array.from(String(text || '').replace(/\s+/g, ' ').trim());
       return chars.length > TITLE_MAX ? chars.slice(0, TITLE_MAX - 1).join('') + '…' : chars.join('');
   }

   // `regRoot` is the registry holding the sessions; null reads none, so no entry has a task.
   // With `task` a session of that registry, the dir read is the one it works in, not `dir`:
   // the session page asks with the registry root mobile.json carries (lib/mobile.js:57).
   function todosOf(dir, regRoot, task) {
       const all = regRoot ? sessionsIn(regRoot) : [];
       const own = task ? all.find((s) => s.id === task) : null;
       const at = own ? own.dir : path.resolve(dir);
       const sessions = all.filter((s) => s.dir === at);
       const folder = todo.folderOf(at);
       let list;
       if (folder) {
           list = todo.readFolder(at, folder).filter((e) => e.state !== 'done').map((e) => ({
               id: e.id, title: e.title || cut(e.description) || e.id, state: e.state,
               task: taskOf(e.id, e.description + '\n' + e.body, sessions),
           }));
       } else {
           const loaded = todo.load(at);
           list = (loaded ? loaded.entries : []).filter((e) => SECTION_STATE.has(e.section)).map((e) => {
               const id = 'TODO.md:' + e.line;
               return { id, title: cut(e.text.replace(/^〔[^〕]*〕\s*/, '')) || id, state: SECTION_STATE.get(e.section), task: taskOf(id, e.text, sessions) };
           });
       }
       const rank = (s) => (ORDER.includes(s) ? ORDER.indexOf(s) : ORDER.length);
       list.sort((a, b) => rank(a.state) - rank(b.state) || a.id.localeCompare(b.id, 'en', { numeric: true }));
       return { todos: task ? list.filter((t) => t.task === task) : list };
   }

   module.exports = { todosOf, stampOf };
   ```

4. Serve it, and let it through to another computer.

   In `scripts/station.js:1220-1230`, directly above the line `if (req.method === 'GET' && url.pathname === '/m/manifest.webmanifest') {`, add:

   ```js
           // mobile-station design §1: one project's open TODO entries (lib/phonetodos.js), for /m's
           // TODO tab and the session page's TODO tab; `task` keeps that session's, read from the dir
           // it works in. A root is one a registry here lists — its own root or a project dir it
           // walked — and nothing else is read.
           if (req.method === 'GET' && url.pathname === '/station/todos.json') {
               const asked = url.searchParams.get('root') || '';
               const want = asked ? path.resolve(asked) : '';
               const reg = want ? sharedModel().registries.find((r) => !r.gone
                   && (path.resolve(r.root) === want || Object.keys(r.profiles || {}).some((p) => path.resolve(p) === want))) : null;
               if (!reg) return fail(404, 'no such project on this station');
               let body;
               try {
                   body = require('../lib/phonetodos.js').todosOf(want, reg.root, url.searchParams.get('task') || null);
               } catch (e) {
                   return fail(500, 'cannot read the TODO entries: ' + ((e && e.message) || e));
               }
               return send(200, 'application/json', JSON.stringify(body), noStore);
           }
   ```

   In `lib/peers.js`, replace the two lines of `FORWARD.GET` (171-172, from `GET: new Set(['/station/phone.json',` to `'/station/files/tree', '/station/files/read', '/station/files/diff', '/station/files/download']),`) with:

   ```js
       GET: new Set(['/station/phone.json', '/station/unreg.json', '/phone/img',
           '/station/files/tree', '/station/files/read', '/station/files/diff', '/station/files/download',
           // mobile-station design §1: the TODO tabs of a session on that computer, and its projects in 全部專案.
           '/station/todos.json']),
   ```

5. Run it and watch it pass:

   ```
   node --test tests/phone-todos.test.js tests/peers-forward-files.test.js tests/peers-forward.test.js
   ```

6. Commit:

   ```
   git add lib/phonetodos.js scripts/station.js lib/peers.js tests/phone-todos.test.js
   git commit -m "feat(station): /station/todos.json, one project's open TODO for the phone"
   ```

## Task 2: MobileTodos draws the list for both TODO tabs

**Files:**
- Modify: `station-ui/src/components/MobileTodos.tsx` — new: `MobileTodos` and its helpers
- Read: `station-ui/src/lib/fetch.ts` — `getJson`, `Got`
- Read: `station-ui/src/components/Mobile.css` — the `m-*` classes it uses
- Read: `station-ui/src/components/MobileSession.test.tsx` — the `vi.stubGlobal('fetch', …)` stub this test copies
- Read: `lib/mobile.js` — 57, a row's `root` (the registry's) and `project` (a name, `tail(root)` when unset)
- Read: `.fankeel/build/2026-11-22-mobile-station/prototype.html` — `todoHTML` (1364-1375) and the session `TODO` tab (1696-1697): the groups, the words, the empty and error states
- Test: `station-ui/src/components/MobileTodos.test.tsx`

**Interfaces:**
- Consumes: `GET /station/todos.json?root=<project root>[&task=<session id>]` → `{ todos: { id: string; title: string; state: string; task: string | null }[] }` (Task 1); `/station/mobile.json` `host` and the `root`, `machine`, `project` of its `gates`, `tasks`, `stopped`, `done` rows (existing, `lib/mobile.js:57`, `lib/mobile.js:224`)
- Produces: `export function MobileTodos(p: { base?: string; root: string | null; machine?: string; task?: string; empty: string })` in `station-ui/src/components/MobileTodos.tsx` — with `root: null` and `machine` set, only that machine's roots; also exported for its test: `stateWord(s: string): string`, `projectName(root: string): string`, `projectDir(root: string, project?: string): string`, `todosUrl(prefix: string, root: string, task?: string): string`, `sourcesOf(m: MobileJson, base: string, machine?: string): Source[]`, `sortRows(rows: TodoRow[]): TodoRow[]`, `loadTodos(base: string, root: string | null, task?: string, machine?: string): Promise<Loaded>`, types `Todo`, `TodoRow`

**Flows:** none

**Dispatch:** implementer, opus, high — the profile raises an architectural task to at least opus at high effort; the merge across machines (which rows are this computer's, which go through `/station/peer/<machine>`, what a half-failed read shows) is a rule to reason about, not a transcription.

1. Write the failing test.

   In `station-ui/src/components/MobileTodos.test.tsx`, write:

   ```tsx
   import { fireEvent, render, screen, waitFor } from '@testing-library/react';
   import { afterEach, describe, expect, it, vi } from 'vitest';
   import { MobileTodos, loadTodos, projectDir, projectName, sortRows, sourcesOf, stateWord, todosUrl } from './MobileTodos';

   const ROOT = 'F:\\ymlab\\fankeel';
   const LAB = 'D:\\work\\sbir';
   const A = 'aaaaaaaa-2323-4323-8323-00000000e001';
   const ONE = '/station/todos.json?root=' + encodeURIComponent(ROOT);
   const T = (id: string, state: string, title = id, task: string | null = null) => ({ id, title, state, task });
   function stub(routes: Record<string, () => Response>) {
     const hits: string[] = [];
     vi.stubGlobal('fetch', vi.fn(async (url: string) => {
       hits.push(url);
       const route = routes[url];
       return route ? route() : new Response('no route', { status: 404 });
     }));
     return hits;
   }
   const json = (v: unknown, status = 200) => () => new Response(JSON.stringify(v), { status });
   // waitFor only retries on a throw, so a null from querySelector must throw.
   const shown = (block: string) => waitFor(() => {
     const b = document.querySelector<HTMLElement>('[data-block="' + block + '"]');
     if (!b) throw new Error(block + ' not shown yet');
     return b;
   });
   const ids = () => [...document.querySelectorAll('[data-todo]')].map((r) => r.getAttribute('data-todo'));

   afterEach(() => { vi.unstubAllGlobals(); });

   describe('MobileTodos helpers', () => {
     it('words, project names and the URL it reads', () => {
       expect([stateWord('ready'), stateWord('decision'), stateWord('blocked'), stateWord('watch'), stateWord('later')]).toEqual(['Ready', '待決定', 'Blocked', 'Watch', 'later']);
       expect([projectName(ROOT), projectName('/home/u/lab/')]).toEqual(['fankeel', 'lab']);
       expect(todosUrl('/station/peer/lab', ROOT, A)).toBe('/station/peer/lab/station/todos.json?root=' + encodeURIComponent(ROOT) + '&task=' + A);
       expect(todosUrl('', ROOT)).toBe(ONE);
     });

     it('sourcesOf: each machine and project once, another computer through its peer prefix, a bad name skipped', () => {
       const m = { host: 'pc', gates: [{ root: LAB, machine: 'Bad Name' }], tasks: [{ root: ROOT, machine: 'pc' }, { root: ROOT, machine: 'pc' }], stopped: [{ root: LAB, machine: 'lab' }], done: [{ root: ROOT }] };
       expect(sourcesOf(m, '')).toEqual([{ prefix: '', root: ROOT, machine: null }, { prefix: '/station/peer/lab', root: LAB, machine: 'lab' }]);
     });

     it('projectDir and sourcesOf: a row whose session sets project reads that dir; machine keeps that computer only', () => {
       expect([projectDir(ROOT, 'sub'), projectDir(ROOT, 'fankeel'), projectDir(ROOT), projectDir('/home/u/lab/', 'x')]).toEqual([ROOT + '\\sub', ROOT, ROOT, '/home/u/lab/x']);
       const m = { host: 'pc', tasks: [{ root: ROOT, machine: 'pc', project: 'sub' }, { root: ROOT, machine: 'pc', project: 'fankeel' }], stopped: [{ root: LAB, machine: 'lab', project: 'sbir' }] };
       expect(sourcesOf(m, '')).toEqual([{ prefix: '', root: ROOT + '\\sub', machine: null }, { prefix: '', root: ROOT, machine: null }, { prefix: '/station/peer/lab', root: LAB, machine: 'lab' }]);
       expect(sourcesOf(m, '', 'lab')).toEqual([{ prefix: '/station/peer/lab', root: LAB, machine: 'lab' }]);
       expect(sourcesOf(m, '', 'pc').map((s) => s.root)).toEqual([ROOT + '\\sub', ROOT]);
     });

     it('sortRows: Ready, 待決定, Blocked, Watch, then anything else, keeping the order within a state', () => {
       const r = (id: string, state: string) => ({ ...T(id, state), root: ROOT, machine: null });
       expect(sortRows([r('x', 'later'), r('b', 'blocked'), r('r2', 'ready'), r('w', 'watch'), r('d', 'decision'), r('r1', 'ready')]).map((x) => x.id)).toEqual(['r2', 'r1', 'd', 'b', 'w', 'x']);
     });

     it('loadTodos: one root that fails is no rows', async () => {
       stub({ [ONE]: json('boom', 500) });
       expect(await loadTodos('', ROOT)).toEqual({ rows: null, missed: 0 });
     });
   });

   describe('MobileTodos', () => {
     it('one project: its open entries by state, each with title, chip and id, read from that root only', async () => {
       const hits = stub({ [ONE]: json({ todos: [T('ui-1', 'blocked', '等 B'), T('ui-2', 'ready', '先做這條'), T('ui-3', 'decision', '要不要改'), T('ui-4', 'watch', '看著')] }) });
       render(<MobileTodos root={ROOT} empty="沒有" />);
       await shown('m-todo');
       expect([...document.querySelectorAll('[data-group]')].map((s) => s.getAttribute('aria-label'))).toEqual(['Ready', '待決定', 'Blocked', 'Watch']);
       expect(ids()).toEqual(['ui-2', 'ui-3', 'ui-1', 'ui-4']);
       expect(document.querySelector('[data-todo="ui-2"]')!.textContent).toBe('先做這條Readyui-2');
       expect(hits).toEqual([ONE]);
     });

     it('a session page on another computer reads through its base and asks for that task only', async () => {
       const url = '/station/peer/lab' + ONE + '&task=' + A;
       const hits = stub({ [url]: json({ todos: [T('ui-2', 'ready', '先做這條', A)] }) });
       render(<MobileTodos base="/station/peer/lab" root={ROOT} task={A} empty="這個任務沒有 TODO" />);
       await shown('m-todo');
       expect(ids()).toEqual(['ui-2']);
       expect(hits).toEqual([url]);
     });

     it('no open entry shows the empty text it was given', async () => {
       stub({ [ONE]: json({ todos: [] }) });
       render(<MobileTodos root={ROOT} empty="這個任務沒有 TODO" />);
       expect((await shown('m-todo-empty')).textContent).toBe('這個任務沒有 TODO');
     });

     it('a failed read says so, and 再讀一次 reads again', async () => {
       let up = false;
       const hits = stub({ [ONE]: () => (up ? json({ todos: [T('ui-2', 'ready')] })() : new Response('no such project on this station', { status: 404 })) });
       render(<MobileTodos root={ROOT} empty="沒有" />);
       expect((await shown('m-todo-error')).getAttribute('role')).toBe('alert');
       up = true;
       fireEvent.click(screen.getByRole('button', { name: '再讀一次' }));
       await shown('m-todo');
       expect(ids()).toEqual(['ui-2']);
       expect(hits).toEqual([ONE, ONE]);
     });

     it('全部專案: every project the rows name, this computer and another, merged with project tags', async () => {
       const peer = '/station/peer/lab/station/todos.json?root=' + encodeURIComponent(LAB);
       const hits = stub({
         '/station/mobile.json': json({ host: 'pc', gates: [], tasks: [{ root: ROOT, machine: 'pc' }], stopped: [{ root: LAB, machine: 'lab' }], done: [] }),
         [ONE]: json({ todos: [T('ui-3', 'decision', '要不要改'), T('ui-2', 'ready', '先做這條')] }),
         [peer]: json({ todos: [T('lab-1', 'ready', '附件頁碼')] }),
       });
       render(<MobileTodos root={null} empty="沒有開著的 TODO" />);
       await shown('m-todo');
       expect(ids()).toEqual(['ui-2', 'lab-1', 'ui-3']);
       expect(document.querySelector('[data-todo="ui-2"]')!.textContent).toBe('先做這條Readyui-2 · fankeel');
       expect(document.querySelector('[data-todo="lab-1"]')!.textContent).toBe('附件頁碼Readylab-1 · sbir · lab');
       expect(hits).toEqual(['/station/mobile.json', ONE, peer]);
     });

     it('全部專案 on one computer: machine keeps its projects, a session\'s project dir included, and reads no other', async () => {
       const sub = '/station/todos.json?root=' + encodeURIComponent(ROOT + '\\sub');
       const peer = '/station/peer/lab/station/todos.json?root=' + encodeURIComponent(LAB);
       const hits = stub({
         '/station/mobile.json': json({ host: 'pc', tasks: [{ root: ROOT, machine: 'pc', project: 'sub' }], stopped: [{ root: LAB, machine: 'lab' }] }),
         [sub]: json({ todos: [T('sub-1', 'ready', '子專案那條')] }),
         [peer]: json({ todos: [T('lab-1', 'ready')] }),
       });
       render(<MobileTodos root={null} machine="pc" empty="沒有" />);
       await shown('m-todo');
       expect(ids()).toEqual(['sub-1']);
       expect(document.querySelector('[data-todo="sub-1"]')!.textContent).toBe('子專案那條Readysub-1 · sub');
       expect(hits).toEqual(['/station/mobile.json', sub]);
     });

     it('全部專案: a computer that does not answer is counted, the rest still shows; no mobile.json is an error', async () => {
       stub({
         '/station/mobile.json': json({ host: 'pc', tasks: [{ root: ROOT, machine: 'pc' }], stopped: [{ root: LAB, machine: 'lab' }] }),
         [ONE]: json({ todos: [T('ui-2', 'ready')] }),
       });
       const { unmount } = render(<MobileTodos root={null} empty="沒有" />);
       expect((await shown('m-todo-missed')).textContent).toContain('1 個專案的 TODO'); // worded by cause (讀不到（reason）for an error reply, 沒回應 only for no answer, 連不到 <machine>… for a peer's 502), no fixed 「那台電腦沒回應」 line
       expect(ids()).toEqual(['ui-2']);
       unmount();
       stub({});
       render(<MobileTodos root={null} empty="沒有" />);
       await shown('m-todo-error');
     });
   });
   ```

2. Run it and watch it fail:

   ```
   cd station-ui && npx vitest run src/components/MobileTodos.test.tsx
   ```

   Expected: `Failed to resolve import "./MobileTodos"`.

3. Write the component.

   In `station-ui/src/components/MobileTodos.tsx`, write:

   ```tsx
   // station-ui/src/components/MobileTodos.tsx — /m 的 TODO 清單（prototype.html m-todo、m-task-todo）：底部列的 TODO 分頁和
   // session 頁的 TODO 分頁共用。資料是 GET /station/todos.json（lib/phonetodos.js），只有開著的條目；依 Ready、待決定、
   // Blocked、Watch 分段，每列標題、狀態、id。root 是 null（範圍「全部專案」）：先讀 mobile.json，列裡每個專案各讀一次再合併，
   // 別台電腦的走 /station/peer/<machine>（lib/peers.js 放行）；machine 有給就只讀那台的。列只帶登記處 root 和專案名
   // （lib/mobile.js:57），設了 project 的 session 在 root/<project>（lib/station.js:839-841），所以讀那個目錄。
   // 只能看：作答待決定、開成任務不在這裡。
   import { useEffect, useState } from 'react';
   import { getJson } from '@/lib/fetch';

   export type Todo = { id: string; title: string; state: string; task: string | null };
   export type TodoRow = Todo & { root: string; machine: string | null };
   type Place = { root?: string; machine?: string; project?: string };
   type MobileJson = { host?: string; gates?: Place[]; tasks?: Place[]; stopped?: Place[]; done?: Place[] };
   type Source = { prefix: string; root: string; machine: string | null };
   type Loaded = { rows: TodoRow[] | null; missed: number };
   type Props = { base?: string; root: string | null; machine?: string; task?: string; empty: string };

   const ORDER = ['ready', 'decision', 'blocked', 'watch'];
   const WORD: Record<string, string> = { ready: 'Ready', decision: '待決定', blocked: 'Blocked', watch: 'Watch' };
   // scripts/station.js 的 peer 路由只認這種名字（/station/peer/([a-z0-9-]+)）。
   const PEER = /^[a-z0-9-]+$/;

   export const stateWord = (s: string) => WORD[s] || s;
   export const projectName = (root: string) => root.replace(/[\\/]+$/, '').split(/[\\/]/).pop() || root;
   /** 列的專案目錄：專案名等於 root 最後一段（沒設 project）就是 root，否則 root/<project>，分隔符照 root 的。 */
   export const projectDir = (root: string, project?: string) =>
     project && project !== projectName(root) ? root.replace(/[\\/]+$/, '') + (root.includes('\\') ? '\\' : '/') + project : root;
   export const todosUrl = (prefix: string, root: string, task?: string) =>
     prefix + '/station/todos.json?root=' + encodeURIComponent(root) + (task ? '&task=' + encodeURIComponent(task) : '');

   /** mobile.json 列裡每個不重複的（電腦, 專案目錄）：這台的走 base，別台的走 base + /station/peer/<machine>；名字不合路由的略過；machine 有給只留那台。 */
   export function sourcesOf(m: MobileJson, base: string, machine?: string): Source[] {
     const host = m.host || '';
     const seen = new Set<string>();
     const out: Source[] = [];
     for (const r of [...(m.gates || []), ...(m.tasks || []), ...(m.stopped || []), ...(m.done || [])]) {
       if (!r || !r.root) continue;
       const other = r.machine && r.machine !== host ? r.machine : null;
       if (machine && (other || host) !== machine) continue;
       if (other !== null && !PEER.test(other)) continue;
       const dir = projectDir(r.root, r.project);
       const k = (other || '') + '\n' + dir;
       if (seen.has(k)) continue;
       seen.add(k);
       out.push({ prefix: other ? base + '/station/peer/' + other : base, root: dir, machine: other });
     }
     return out;
   }

   /** Ready、待決定、Blocked、Watch、其他；同一個狀態裡照讀回來的順序（sort 是穩定的）。 */
   export function sortRows(rows: TodoRow[]): TodoRow[] {
     const rank = (s: string) => (ORDER.includes(s) ? ORDER.indexOf(s) : ORDER.length);
     return [...rows].sort((a, b) => rank(a.state) - rank(b.state));
   }

   /** 一個 root：讀它，失敗就是 rows null。root null：每個專案各讀，全部失敗才算失敗，部分失敗記在 missed。 */
   export async function loadTodos(base: string, root: string | null, task?: string, machine?: string): Promise<Loaded> {
     const one = async (s: Source): Promise<TodoRow[] | null> => {
       const r = await getJson<{ todos: Todo[] }>(todosUrl(s.prefix, s.root, task));
       return r.ok && Array.isArray(r.data.todos) ? r.data.todos.map((t) => ({ ...t, root: s.root, machine: s.machine })) : null;
     };
     if (root !== null) {
       const rows = await one({ prefix: base, root, machine: null });
       return { rows: rows ? sortRows(rows) : null, missed: 0 };
     }
     const m = await getJson<MobileJson>(base + '/station/mobile.json');
     if (!m.ok) return { rows: null, missed: 0 };
     const src = sourcesOf(m.data, base, machine);
     const got = await Promise.all(src.map(one));
     if (src.length && got.every((g) => g === null)) return { rows: null, missed: 0 };
     return { rows: sortRows(got.flatMap((g) => g || [])), missed: got.filter((g) => g === null).length };
   }

   export function MobileTodos(p: Props) {
     const base = p.base || '';
     // 結果記著是哪個 base/root/machine/task 的：換了，舊清單在新的讀回來之前就不算數。
     const key = base + '\n' + (p.root === null ? '' : 'root:' + p.root) + '\n' + (p.machine || '') + '\n' + (p.task || '');
     const [got, setGot] = useState<(Loaded & { key: string }) | null>(null);
     const [round, setRound] = useState(0);
     useEffect(() => {
       let live = true;
       void loadTodos(base, p.root, p.task, p.machine).then((r) => { if (live) setGot({ ...r, key }); });
       return () => { live = false; };
     }, [base, p.root, p.machine, p.task, key, round]);
     const mine = got && got.key === key ? got : null;
     if (!mine) return <p className="m-row-2 p-4" role="status" data-block="m-todo-loading">讀取 TODO…</p>;
     const rows = mine.rows;
     if (!rows) {
       return (
         <div className="m-problem p-4" role="alert" data-block="m-todo-error">
           <p className="font-medium">{/* worded by cause, no fixed 「那台電腦沒回應」 line: 讀不到（reason）for an error reply, 沒回應 only for no answer, 連不到 <machine>… for a peer's 502 */}</p>
           <button type="button" className="m-btn min-h-11" data-action="retry" onClick={() => { setGot(null); setRound((n) => n + 1); }}>再讀一次</button>
         </div>
       );
     }
     const many = p.root === null;
     const missed = mine.missed > 0 && <p className="m-row-2 px-4" role="note" data-block="m-todo-missed">{mine.missed + ' 個專案的 TODO 讀不到'/* worded by cause, no fixed 「那台電腦沒回應」 line */}</p>;
     if (!rows.length) return <div data-block="m-todo-none">{missed}<p className="m-row-2 p-4" data-block="m-todo-empty">{p.empty}</p></div>;
     const groups = [...new Set(rows.map((r) => r.state))];
     return (
       <div data-block="m-todo">
         {missed}
         {groups.map((g) => {
           const mineRows = rows.filter((r) => r.state === g);
           return (
             <section key={g} className="m-sec" aria-label={stateWord(g)} data-group={g}>
               <div className="m-sec-head"><h2>{stateWord(g)}</h2><span>{mineRows.length + ' 條'}</span></div>
               <ul className="m-rows">
                 {mineRows.map((r) => (
                   <li key={(r.machine || '') + '\n' + r.root + '\n' + r.id} className="m-row" data-todo={r.id}>
                     <div className="m-row-1">
                       <p className="m-row-name" dir="auto" title={r.title}>{r.title}</p>
                       <span className="m-state" data-state={r.state}>{stateWord(r.state)}</span>
                     </div>
                     <p className="m-row-2"><code>{r.id}</code>{many && <span dir="auto">{' · ' + projectName(r.root) + (r.machine ? ' · ' + r.machine : '')}</span>}</p>
                   </li>
                 ))}
               </ul>
             </section>
           );
         })}
       </div>
     );
   }
   ```

   The 全部專案 test's missed case renders `m-todo` (rows present) with the note above it; the note sits in both the list and the empty wrapper so a half-failed read never looks like an empty project.

4. Run it and watch it pass, then type-check:

   ```
   cd station-ui && npx vitest run src/components/MobileTodos.test.tsx && npm run check
   ```

   `npm run check` may be red for `Mobile.tsx` between groups D and C (group D's notes, item 5); only an error naming `MobileTodos.tsx` or `MobileTodos.test.tsx` is this task's.

5. Commit:

   ```
   git add station-ui/src/components/MobileTodos.tsx station-ui/src/components/MobileTodos.test.tsx
   git commit -m "feat(station-ui): MobileTodos, the phone's TODO list"
   ```

## Coverage

| promise | task |
|---|---|
| Bottom bar: 等你 · Sessions · TODO · 回顧. Home is the 等你 inbox; a simple gate is answered on the row (with 復原). | Task 1, Task 2 — the TODO tab's data and list (`MobileTodos root={null}`); the bar, the inbox and 復原 are group C's |
| ☰ top-left holds only the secondary: 範圍, 檔案, 設定 (配對, 機器, JUSSAY, 深淺色), 關於. | struck — group C's (`2026-11-23-mobile-station-c-shell.md`); nothing here draws ☰ |
| Scope = a machine · project chip opening a sheet (machine state, pinned, recent, search). Default 全部機器 · 全部專案. | Task 2 — `root: null` reads every machine's and project's rows, a session's `project` dir included (`projectDir`), and tags each with project and machine; `machine` (one machine · 全部專案) keeps that machine's roots only; Task 1 — a project dir a registry walked answers too; the chip, the sheet and the online dot are group C's |
| Session page is pushed: `← 任務名 •••`; tabs 對話 · 進度 · Diff · 派工 · TODO; reply box at the bottom | Task 1, Task 2 — the TODO tab's data (`task=<session id>`, read from the dir that session works in when its entry sets `project`; `base` for another computer); the page, the other tabs and the reply box are group D's |
| Nothing opens from a screen edge (Android gesture nav = back). Back closes one level at a time through history entries. | struck — groups C and D own navigation; `MobileTodos` opens nothing |
| `station-ui/src/components/MobileAsk.test.tsx`: a 4-question ask sends all four answers in one POST `/answer` | struck — group B's (`2026-11-23-mobile-station-b-ask.md`) |
| `tests/phone-say-attach.test.js`: `say()` on a session the phone has not attached returns `ok: true` and attaches it | struck — group A's (`2026-11-23-mobile-station-a-backend.md`) |
| `tests/mobile-ask.test.js`: a mobile.json row whose session is held at an ask carries `ask.questions` | struck — group A's (`2026-11-23-mobile-station-a-backend.md`) |
| the user opens the built /m on their phone and approves the screens | struck — the land gate, after groups C and D |
