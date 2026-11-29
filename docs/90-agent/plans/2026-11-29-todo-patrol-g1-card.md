---
status: design-intent
task: task-20261129T020731
date: 2026-11-29
---

# TODO 全表盤點 G1 card Implementation Plan

**Goal:** the v3 card's change map refreshes on a commit made only on the task's fk/ branch (station-120), and a test requests `/station/v3/s/<id>/card` itself and finds its blocks (station-119).
**Architecture:** `changeMapOf` (lib/station-v3-card.js:434-446) holds `taskcard.blocksFor`'s answer under a key of three stats; a fourth part, the branch tip `rangeOf` (lib/taskcard.js:253-259) reads, joins the key. The endpoint test starts `serve()` from scripts/station.js on port 0 the way tests/station-v3-routes.test.js:94-112 does, over the card test's own git fixture.
**Tech Stack:** Node >= 22.13 (package.json `engines`), `node:test`, `node:assert/strict`, the git CLI; no dependencies (package.json has none).
**Spec:** [2026-11-29-todo-patrol-design.md](2026-11-29-todo-patrol-design.md)
**Planned at:** a6c1576db

## Global Constraints

- CommonJS with `'use strict';` on line 1, four-space indent, single quotes, as every file under lib/ and tests/.
- No new dependency: package.json declares none and adds none.
- Test temp dirs come from `tests/tmp.js` (`tmp('<prefix>')`), never the system temp by hand; scratch goes under `.fankeel/build/task-20261129T020731/scratch/`.
- Git in tests runs through the file's own `gitIn(root)` (tests/station-v3-card.test.js:58), which pins `user.name=t`, `user.email=t@t`, `commit.gpgsign=false`.
- The memo-key unit is `statOf` (lib/station-v3-card.js:51-58): `size:mtime`, `dir`, or `-`.
- The fk/ branch name is `(worktree.branch) || 'fk/' + id.slice(0, 8)`, as `leftoverOf` builds it (lib/taskcard.js:47); `worktreeOf` is exported by lib/guard.js:212 and already imported by lib/dirty.js:38 and lib/render.js:16.
- An implementer runs only `node --test tests/station-v3-card.test.js`; the parent runs `node scripts/suite.js --fast` before committing the group.
- Commit subjects use the repo's prefix style (`fix:`, `test:`), as the log at a6c1576db shows.
- The TODO entries are closed by `record.js write` at land, not by editing docs/90-agent/todo/station-119.md or station-120.md.

## Risks

- The TODO station-119 names scripts/station.js:987 as the `/card` branch; at a6c1576db that line is the `tasks` route and the card is served at scripts/station.js:1020-1022 — Task 2 — it reads 1001-1026 before writing the test and asserts against what `cardOf` returns, not against a line number.
- A commit on a branch could land in packed-refs rather than a loose ref (after `git pack-refs`) — Task 1 — the key carries both the loose ref's text and packed-refs' stat, so either moving refreshes it.
- `serve()` adds the registry above `process.cwd()` to its roots (tests/station-v3-routes.test.js:96-97) — Task 2 — the test chdirs into the fixture root for the `serve()` call and back in a `finally`.
- `git worktree add` could touch the main `.git/logs/HEAD` and hide the bug — Task 1 — the test records the main reflog after the first read and asserts it unchanged after the worktree commit, so a green test cannot come from the reflog part of the key.

## Task 1: change map key carries the fk/ branch tip

**Components:** none

**Files:**
- Modify: `lib/station-v3-card.js` — `branchKeyOf` helper; `changeMapOf` key gains it
- Read: `lib/taskcard.js` — `rangeOf` / `leftoverOf` branch name (:47, :253-259)
- Read: `lib/guard.js` — `worktreeOf` (:212-216)
- Test: `tests/station-v3-card.test.js`

**Interfaces:**
- Consumes: `worktreeOf(data) → { path: string, branch: string } | null` from lib/guard.js
- Produces: none (the helper is module-private; `cardOf`'s shape is unchanged)

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus one test.

1. Write the failing test. In `tests/station-v3-card.test.js`, after the test ending at line 578, add:

```js
// station-120: a commit made only on the task's fk/ branch, from its worktree, moves neither the main
// .git/logs/HEAD nor the entry nor the suite record; the held change map is read again because the
// branch tip moved.
test('a commit made only on the fk/ branch refreshes the held change map', () => {
    const f = fixture();
    const memo = new Map();
    const g = gitIn(f.root);
    const wt = path.join(tmp('fankeel-v3card-wt-'), 'wt');
    g('worktree', 'add', '-q', '-b', 'fk/' + SID.slice(0, 8), wt);
    assert.deepEqual(card.cardOf(f.root, SID, { model: null, memo }).blocks, [], 'the branch is HEAD: nothing ahead');
    const reflog = fs.readFileSync(path.join(f.root, '.git', 'logs', 'HEAD'), 'utf8');
    const w = gitIn(wt);
    fs.mkdirSync(path.join(wt, 'lib'), { recursive: true });
    fs.writeFileSync(path.join(wt, 'lib', 'y.js'), 'y\n');
    w('add', 'lib/y.js');
    w('commit', '-q', '-m', 'feat: y');
    assert.equal(fs.readFileSync(path.join(f.root, '.git', 'logs', 'HEAD'), 'utf8'), reflog, 'the main reflog did not move');
    const got = card.cardOf(f.root, SID, { model: null, memo }).blocks;
    assert.deepEqual(got, [{ name: 'lib/', kind: '+', files: ['lib/y.js'], add: 1, del: 0, evidence: 'none', why: 'feat: y' }]);
    assert.deepEqual(card.cardOf(f.root, SID, { model: null }).blocks, got, 'the held answer and a fresh read agree');
});
```

2. Run it and watch it fail on the `got` assertion (the held `[]` comes back):

```
node --test --test-name-pattern="fk/ branch refreshes" tests/station-v3-card.test.js
```

3. Write the implementation. In `lib/station-v3-card.js`, below the suite require (line 20), add:

```js
const { worktreeOf } = require('./guard.js');
```

4. In `lib/station-v3-card.js`, directly above the comment that opens `changeMapOf` (line 430), add:

```js
// The tip of the branch rangeOf reads (lib/taskcard.js leftoverOf: the worktree's branch, else
// fk/<id8>): the loose ref's text, else '-', and packed-refs' stat. A commit made on that branch from
// its worktree moves neither the main reflog nor the entry (station-120), only this.
function branchKeyOf(root, id, data) {
    const wt = worktreeOf(data);
    const name = (wt && wt.branch) || 'fk/' + id.slice(0, 8);
    const git = path.join(root, '.git');
    let tip = '-';
    try { tip = fs.readFileSync(path.join(git, 'refs', 'heads', ...name.split('/')), 'utf8').trim(); } catch (e) { tip = '-'; }
    return tip + '|' + statOf(path.join(git, 'packed-refs'));
}
```

5. In `lib/station-v3-card.js`, replace line 438 of `changeMapOf`:

```js
    const key = [reflog, statOf(registry.sessionPath(root, id) || ''), record ? statOf(record) : '-'].join('|');
```

with this line in `lib/station-v3-card.js`:

```js
    const key = [reflog, statOf(registry.sessionPath(root, id) || ''), record ? statOf(record) : '-', branchKeyOf(root, id, data)].join('|');
```

6. In `lib/station-v3-card.js`, extend the comment above `changeMapOf` (lines 430-433) so its second sentence reads:

```js
// blocksFor asks git five times, so the answer is held under a `v3:` slot while the reflog, the entry,
// the suite record and the task's branch tip (branchKeyOf) keep their stat. A checkout with no
// .git/logs/HEAD (a worktree's .git is a file) is read every time, rather than held past a commit
// nothing here would see.
```

7. Run the whole file and watch it pass, including the existing change-map test at line 566:

```
node --test tests/station-v3-card.test.js
```

8. Commit: `fix: v3 change map refreshes on a commit made only on the fk/ branch` (lib/station-v3-card.js, tests/station-v3-card.test.js).

## Task 2: the /card route answers the change map

**Components:** none

**Files:**
- Modify: `tests/station-v3-card.test.js` — one endpoint test after Task 1's
- Read: `scripts/station.js` — `serve()` options and the v3 card branch (:1001-1026), `focusRoot` (:540-548)
- Read: `tests/station-v3-routes.test.js` — the `served` / `get` pattern (:81-112) and the roots.json layout (:60-61)
- Test: `tests/station-v3-card.test.js`

**Interfaces:**
- Consumes: `serve(opts) → Promise<{ url: string, close(): void }>` from scripts/station.js, opts `{ configDir, port: 0, idleMs, memoMs, open: false }`; Task 1's `stampOf` is the file's existing helper at line 565
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; one test copying an existing pattern.

1. Write the test. In `tests/station-v3-card.test.js`, after Task 1's test, add:

```js
// station-119: the /card route itself (scripts/station.js:1020-1022, inside the try that answers 500)
// carries the card's change map, so a route that stopped passing blocks through turns this red.
test('GET /station/v3/s/<id>/card answers 200 with the task\'s change map in blocks', async () => {
    const http = require('node:http');
    const { serve } = require('../scripts/station.js');
    const f = fixture();
    const g = gitIn(f.root);
    fs.mkdirSync(path.join(f.root, 'lib'), { recursive: true });
    fs.writeFileSync(path.join(f.root, 'lib', 'x.js'), 'x\ny\n');
    g('add', 'lib/x.js');
    g('commit', '-q', '-m', 'feat: x', '-m', 'Fankeel-Task: task-' + stampOf(f.data));
    const cfg = f.data.configDir;
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(f.root)]: new Date().toISOString() }) + '\n');
    const back = process.cwd();
    let s;
    process.chdir(f.root);
    try {
        s = await serve({ configDir: cfg, port: 0, idleMs: 60e3, memoMs: 60e3, open: false });
    } finally {
        process.chdir(back);
    }
    try {
        const port = Number(new URL(s.url).port);
        const got = await new Promise((resolve, reject) => {
            http.get({ hostname: '127.0.0.1', port, path: '/station/v3/s/' + SID + '/card' }, (res) => {
                let text = '';
                res.setEncoding('utf8');
                res.on('data', (c) => { text += c; });
                res.on('end', () => resolve({ status: res.statusCode, text }));
            }).on('error', reject);
        });
        assert.equal(got.status, 200, got.text);
        const body = JSON.parse(got.text);
        assert.equal(body.row.id, SID);
        assert.deepEqual(body.blocks, [{ name: 'lib/', kind: '+', files: ['lib/x.js'], add: 2, del: 0, evidence: 'none', why: 'feat: x' }]);
        assert.deepEqual(body.blocks, card.cardOf(f.root, SID, { model: null }).blocks, 'the route carries cardOf\'s blocks');
    } finally {
        s.close();
    }
});
```

2. Run it and watch it pass:

```
node --test --test-name-pattern="answers 200 with the task" tests/station-v3-card.test.js
```

3. The entry's 完成條件 (drop blocks from the route, watch it go red) is met by the literal `body.blocks` assertion: scripts/station.js is not this group's file, so no implementer edits it, not even for a temporary mutation.

4. Run the whole file: `node --test tests/station-v3-card.test.js`.

5. Commit: `test: v3 /card route answers the change map in blocks` (tests/station-v3-card.test.js).

## Coverage

| promise | task |
|---|---|
| station-119 「v3 卡片端點｜blocks 沒測」: tests/station-v3-card.test.js:562 tests only `cardOf`. Add a test for the `/card` endpoint itself. | Task 2 |
| station-120 「變更圖｜fk 分支新提交不更新」: the cache key at lib/station-v3-card.js:438 does not include the fk branch ref. Add the ref, so a new commit there refreshes the graph. | Task 1 |
| entries closed — every entry in §6–§12 is closed by `record.js write` at land | land: station-119 and station-120 closed by `record.js write` once Tasks 1 and 2 are green |
