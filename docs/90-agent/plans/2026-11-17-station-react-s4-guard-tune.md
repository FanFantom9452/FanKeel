---
status: design-intent
last_verified: 2026-11-17
---

# Station React small fixes: guard deletes and the tune tray (group S4) Implementation Plan

**Goal:** a deletion the user approved at the handover still runs when the line first changes directory (`cd <root> && cd <repo> && rm <listed>`), and the tune overlay's toolbar can be dragged and remembers its spot, while a click on an element during typing puts `@<block>` at the note's caret.
**Architecture:** Two independent tasks, one per TODO entry, with no shared file. Task 1 teaches `lib/guard.js` to follow leading plain `cd` links to the directory the `rm` runs in. When that directory is the session's own or one under it, the approved list is read from there. Task 2 adds a drag handle (the logo) and an `@` mention to `assets/tune/overlay.js`. Both get pure helpers tested under Node, the overlay keeps its ES5 IIFE shape, and the real-browser check runs through a DevTools probe.
**Tech Stack:** Node `>=22.13` (`package.json` `engines`), `node:test`, no runtime dependencies (root `package.json` has no `dependencies`). Node's global `WebSocket` (22.4 and later) carries the DevTools probe, as `scripts/render.js:345-349` already does. The overlay is plain ES5 in one IIFE, served unbuilt by `scripts/tune.js`.
**Spec:** [2026-11-17-station-react-design.md](2026-11-17-station-react-design.md)
**Planned at:** e9a7cd3e7

Index: [2026-11-17-station-react-index.md](2026-11-17-station-react-index.md), row `S4 guard-tune`. The row is in the first wave, takes no name from another group and exposes none. S5 waits for it.

## Global Constraints

- Tests: `node --test tests/<file>`. The full suite is `npm test` = `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`. The fast suite skips `@slow` (`package.json` `test:fast`). A test that starts a server or spawns a process that runs git puts ` @slow` at the end of its name (`tests/ab-pin.test.js:47`).
- Every exported name needs an importer, and a name only a test reaches counts as imported (`tests/source.test.js:144`). A new test file must be staged (`git add`) before `tests/source.test.js` can see it (CONTRIBUTING.md, Tests row).
- `lib/` never requires `scripts/` or `hooks/` (CONTRIBUTING.md, Core logic row). `hooks/guard.js` belongs to group S1 and is not changed here. It already passes the payload's `cwd` to `preanswerHit` (`hooks/guard.js:198`).
- `READ_CAP` 1500 lines and `FILE_CAP` 3 `Modify:` files per task (`lib/plantasks.js`). `lib/guard.js` (about 1114 lines) and `assets/tune/overlay.js` (1264 lines) are both under the cap and are modified whole.
- `tests/tune-overlay.test.js` must stay green and is not owned here. Its first 12 lines must keep `(out only)` and `the wheel goes both ways` (`:124-127`). No `border-radius:0` may appear (`:93`). Every wording string at `:82` stays. Its DOM stub only matches `tag`, `.class`, `:nth-of-type` and `[data-block="…"]` selectors (`:210-218`), and its `focus()` only sets `doc.activeElement` (`:204`).
- The overlay's own elements all carry `fk-live-` classes and never take `data-block` (`assets/tune/overlay.js:14-15`). It is ES5: `var`, `function`, no arrow functions, no build step.
- The server cuts a note to 4000 characters (`scripts/tune.js:264`, `str(d.note, 4000)`) and passes it through to `tune.js wait` unchanged (`scripts/tune.js:304`, `:354`). A mention therefore travels inline in `note`, and no new request field is added.
- Version moves through `scripts/version.js` only, at land, not in any task here. TODO entries are closed at land, not here.
- The real-browser check uses Chrome by its full path in `FANKEEL_BROWSER` (the suite's own requirement).

## Risks

- The cwd the approved list is relative to. `preanswerHit` receives the shell's `cwd` from the hook payload (`hooks/guard.js:198`), not the session root. If Trovara's shell was outside the repo when it ran `cd <root> && cd <repo> && rm`, the landing directory is not under that `cwd`, and this fix still queues the command. This hits Task 1. Its step 1 reproduces the exact Trovara shape with the shell `cwd` at the repo, the case the done condition names. A fix for a drifted shell cwd would need `hooks/guard.js` (S1's) to pass the session root, so the task returns that as a finding rather than editing the hook.
- `deleteAllows` compares paths case-exactly (`lib/guard.js:891`), but `normPath` lowercases directories. This hits Task 1. The landing prefix is cut case-blind and the rest is compared as written. The test's `cd F:/ws && cd Trovara` against `REPO = 'F:/ws/Trovara'` checks the mixed case.
- The `@` mention changes a click the page used to own. With no item open and a note focused, a click on a block now goes to the note. `tests/tune-overlay.test.js:793-813` clicks `page.hero` right after 完成這則 has focused a note, and then adds hero to that item. Its asserts (`block`, `opener`, `text` of the first pick) still hold, because the first pick stays first. This hits Task 2. It runs `tests/tune-overlay.test.js` beside its own file before it commits.
- The stub's detached textareas. The stub's `innerHTML` setter empties `children` without clearing each child's `parentNode` (`tests/tune-overlay.test.js:173-176`), so an old focused note still looks attached. This hits Task 2. `typing()` accepts only the textarea that `noteArea(i)` finds in the live tree, which is why tests like `:499` (two drafts in a row) do not get a stray mention.

## Task 1: An approved deletion survives leading `cd` links (guard-delete-1)

**Files:**
- Modify: `lib/guard.js` — new `CD_LINK`, `resolveDir`, `landing` and `listedAllows` beside `deleteAllows`. `deleteAllows(data, under)` takes a landing prefix. `preanswerHit` asks `listedAllows` instead of dropping the list on any `cd`.
- Read: `hooks/guard.js:121-200` — passes `payload.cwd` to `preanswerHit` and records a queued stop, unchanged
- Read: `lib/registry.js` — `readSession`, `stoppedOf` for the hook test
- Read: `tests/tmp.js` — the scratch-directory helper
- Read: `docs/90-agent/todo/guard-delete-1.md` — the two Trovara commands and the done condition
- Read: `tests/guard-preanswer.test.js:153-208` — the `handed()` fixture shape this test copies
- Test: `tests/guard-delete-cd.test.js`

**Interfaces:**
- Consumes: `normPath`, `PLAIN`, `DRIVE`, `DIRCHANGE`, `noClimb`, `named`, `preanswerOf`, `awayInForce` (all already in `lib/guard.js`)
- Produces: `deleteAllows(data, under?: string) → RegExp[]` (`under` is a lowercased `dir/` prefix cut off each listed path); `landing(command: string, cwd: string) → string | null` (the `normPath` directory the leading `cd … &&` links land in); `listedAllows(command, cwd, data) → RegExp[]`. None is exported, and `preanswerHit`'s signature is unchanged.

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test. It reproduces the two Trovara commands (`docs/90-agent/todo/guard-delete-1.md`, queued.sh lines 1–2) with the shell in the repo.

In `tests/guard-delete-cd.test.js`, the whole file:

```js
'use strict';
// guard-delete-1: the deletions approved at the handover gate
// (preanswer.deletes) are relative to where the shell runs. Trovara's land on
// 2026-11-16 ran `cd <workspace root> && cd <repo> && rm <listed path>` and was
// queued, because any cd took the whole list away (lib/guard.js preanswerHit).
// Leading plain `cd … &&` links are now followed: landing back in that
// directory, or under it, keeps the list; landing anywhere else, or a cd the
// text cannot place, keeps the stop, queued after the handover.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');
const { preanswerHit, preanswerStop, HANDOVER_PREFIX } = require('../lib/guard.js');

const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const PRE = { answers: { verify: 'Land' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 };
const HANDED = '2026-11-16T00:00:00.000Z';
const LISTED = ['frontend/tests/e2e/zz-tmp-cleanup.spec.ts', 'frontend/tests/e2e/decision-overview-matrix.spec.ts'];
const handed = (deletes) => ({ handoverAt: HANDED, preanswer: Object.assign({}, PRE, { deletes }) });
const REPO = 'F:/ws/Trovara';

test('the Trovara commands run: cd to the workspace root, cd into the repo, rm a listed path', () => {
    const data = handed(LISTED);
    assert.equal(preanswerHit(data, 'cd F:/ws && cd Trovara && rm frontend/tests/e2e/zz-tmp-cleanup.spec.ts', REPO), null);
    assert.equal(preanswerHit(data, 'cd F:/ws && cd Trovara && rm -f frontend/tests/e2e/decision-overview-matrix.spec.ts', REPO), null);
    assert.equal(preanswerHit(data, 'cd /f/ws && cd Trovara && rm frontend/tests/e2e/zz-tmp-cleanup.spec.ts', REPO), null, 'the Git Bash drive form');
    assert.equal(preanswerHit(data, 'cd .. && cd Trovara && rm frontend/tests/e2e/zz-tmp-cleanup.spec.ts', REPO), null);
    assert.equal(preanswerHit(data, 'cd "F:/ws/Trovara" && rm frontend/tests/e2e/zz-tmp-cleanup.spec.ts', REPO), null);
});

test('landing under the shell directory reads the listed path from there', () => {
    const data = handed(LISTED);
    assert.equal(preanswerHit(data, 'cd frontend && rm tests/e2e/zz-tmp-cleanup.spec.ts', REPO), null);
    assert.equal(preanswerHit(data, 'cd F:/ws && cd Trovara/frontend/tests && rm e2e/zz-tmp-cleanup.spec.ts', REPO), null);
    assert.equal(preanswerHit(data, 'cd frontend && rm frontend/tests/e2e/zz-tmp-cleanup.spec.ts', REPO), 'delete', 'that names frontend/frontend/…');
});

test('a path off the list, or a cd landing elsewhere, still stops and is queued after the handover', () => {
    const data = handed(LISTED);
    for (const c of [
        'cd F:/ws && cd Trovara && rm frontend/tests/e2e/other.spec.ts',
        'cd F:/ws && cd Other && rm frontend/tests/e2e/zz-tmp-cleanup.spec.ts',
        'cd F:/ws && rm frontend/tests/e2e/zz-tmp-cleanup.spec.ts',
        'cd F:/ws && cd Trovara && rm frontend/tests/e2e/zz-tmp-cleanup.spec.ts frontend/x.ts',
        'cd F:/ws && cd Trovara && rm frontend/tests/e2e/zz-tmp-cleanup.spec.ts && cd ..',
        'cd - && rm frontend/tests/e2e/zz-tmp-cleanup.spec.ts',
        'cd $HOME && cd Trovara && rm frontend/tests/e2e/zz-tmp-cleanup.spec.ts',
        'cd F:/ws; cd Trovara; rm frontend/tests/e2e/zz-tmp-cleanup.spec.ts',
        'rm frontend/x.ts && cd frontend && rm tests/e2e/zz-tmp-cleanup.spec.ts',
    ]) {
        assert.equal(preanswerHit(data, c, REPO), 'delete', c);
        const why = preanswerStop(data, c, REPO);
        assert.ok(why && why.startsWith(HANDOVER_PREFIX), c + ': ' + why);
    }
});

test('before the handover the list excuses nothing, cd or not', () => {
    const bare = { preanswer: Object.assign({}, PRE, { deletes: LISTED }) };
    assert.equal(preanswerHit(bare, 'cd F:/ws && cd Trovara && rm frontend/tests/e2e/zz-tmp-cleanup.spec.ts', REPO), 'delete');
});

function seed(over) {
    const root = tmp('fankeel-guard-delete-cd-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'land', active: true, started: '2026-09-19T09:30:12.345Z',
        updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
    }, over)) + '\n');
    return root;
}
const guard = (root, command) => execFileSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'guard.js')], {
    input: JSON.stringify({ session_id: MINE, cwd: root, tool_name: 'Bash', tool_input: { command } }), encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
});
const stopped = (root) => registry.stoppedOf(registry.readSession(root, MINE));

test('through the hook: the listed rm after two cds stops nothing, an unlisted one is queued @slow', () => {
    const root = seed(handed(['old.js']));
    const up = path.dirname(root).replace(/\\/g, '/');
    const name = path.basename(root);
    guard(root, 'cd ' + up + ' && cd ' + name + ' && rm old.js');
    assert.equal(stopped(root).length, 0);
    guard(root, 'cd ' + up + ' && cd ' + name + ' && rm other.js');
    const s = stopped(root);
    assert.equal(s.length, 1);
    assert.equal(s[0].queued, true);
});
```

2. Run it and watch it fail.

```
node --test tests/guard-delete-cd.test.js
```

Expected: the first, second and fifth tests fail (`'delete' !== null`), because `preanswerHit` drops `deleteAllows` whenever `DIRCHANGE` matches (`lib/guard.js:963-966`). The third and fourth pass already. If the third fails on `startsWith(HANDOVER_PREFIX)`, read `stopReason` and assert what it returns for `handoverAt`, then stop and report before changing anything else. If the `@slow` test fails on its queued line rather than its first, the same holds.

3. Write the implementation. Replace `deleteAllows` and add the three helpers after it.

In `lib/guard.js`, replace the whole `function deleteAllows(data) { … }` (`:896-911`) with:

```js
// `under`, from listedAllows: the lowercased `dir/` the line's leading cds
// landed in below where the shell runs. A listed path that starts with it,
// case-blind, is read from there with that part cut off; any other excuses
// nothing on this line. The checks above run on the path as listed, so
// `.fankeel/` and `.git/` stay out whatever the landing.
function deleteAllows(data, under) {
    const pre = preanswerOf(data);
    if (!pre || !Array.isArray(pre.deletes) || !awayInForce(data)) return [];
    const out = [];
    for (const raw of pre.deletes) {
        if (typeof raw !== 'string') continue;
        const p = raw.trim().replace(/\\/g, '/').replace(/^(?:\.\/)+/, '');
        if (!PLAIN.test(p) || p.startsWith('/') || !noClimb(p) || !named(p) || NEVER_LISTED.test(p)) continue;
        if (under && !p.toLowerCase().startsWith(under)) continue;
        const rel = under ? p.slice(under.length) : p;
        if (!named(rel)) continue;
        const body = rel.split('/').filter(Boolean)
            .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
            .join(String.raw`[\\/]+`);
        out.push(new RegExp(String.raw`^\s*` + DELETE_PROGRAM + String.raw`(?:\s+-{1,2}[A-Za-z]+)*\s+(['"]?)(?:\.[\\/])?`
            + body + String.raw`[\\/]?\1\s*$`));
    }
    return out;
}

// guard-delete-1: `cd <plain> && cd <plain> && … rm <listed>` — where the
// leading cds land is in the text, so the list can be read from there.
const CD_LINK = /^(?:cd|Set-Location|pushd)\s+(['"]?)([^\s'"]+)\1\s*&&\s*/i;

// `target` (normPath form) taken from `dir`: an absolute target as it is, a
// relative one joined on, `.` dropped and `..` taken back; null when `..`
// climbs above the root.
function resolveDir(dir, target) {
    const abs = /^(?:[a-z]:)?\//.test(target) ? target : dir + '/' + target;
    const head = /^(?:[a-z]:)?/.exec(abs)[0];
    const out = [];
    for (const s of abs.slice(head.length).split('/')) {
        if (!s || s === '.') continue;
        if (s !== '..') out.push(s);
        else if (!out.length) return null;
        else out.pop();
    }
    return head + '/' + out.join('/');
}

// The directory, in normPath form, the leading `cd … &&` links of `command`
// land in from `cwd`; null when the line does not open with one, a target is
// not plain or is `-`, or a directory change follows them.
function landing(command, cwd) {
    let dir = cwd ? resolveDir('', normPath(cwd)) : null;
    let rest = command.trim();
    let m = CD_LINK.exec(rest);
    if (!dir || !m) return null;
    for (; m; m = CD_LINK.exec(rest)) {
        if (m[2] === '-' || !PLAIN.test(m[2].replace(DRIVE, ''))) return null;
        dir = resolveDir(dir, normPath(m[2]));
        if (!dir) return null;
        rest = rest.slice(m[0].length);
    }
    return DIRCHANGE.test(rest) ? null : dir;
}

// The approved deletions that can cover this line. A listed path is relative
// to where the shell runs (`cwd`); after a cd it names another file, unless
// the cds lead the line and land back in `cwd` or under it.
function listedAllows(command, cwd, data) {
    if (!DIRCHANGE.test(command)) return deleteAllows(data);
    const dir = landing(command, cwd);
    const base = cwd ? resolveDir('', normPath(cwd)) : null;
    if (!dir || !base) return [];
    if (dir === base) return deleteAllows(data);
    const below = base.endsWith('/') ? base : base + '/';
    return dir.startsWith(below) ? deleteAllows(data, dir.slice(below.length) + '/') : [];
}
```

4. Point `preanswerHit` at it.

In `lib/guard.js`, in `preanswerHit`, replace the two comment lines and the `allows` declaration (`:963-967`) with:

```js
        // A listed path is relative to where the shell runs; listedAllows
        // follows the leading cds (guard-delete-1). landAllows' clean names no
        // path, so a cd does not take it away.
        const allows = s === 'delete'
            ? own.allow.delete.concat(listedAllows(plain, cwd, data), landAllows('delete', data, extra))
            : own.allow[s].concat(s === 'merge' ? landAllows('merge', data, extra) : []);
```

5. Run it and watch it pass, together with the suites that already pin the list and the free deletes.

```
node --test tests/guard-delete-cd.test.js tests/guard-preanswer.test.js tests/guard-scratch-rm.test.js tests/guard-false-positives.test.js tests/guard-mktemp.test.js
```

Expected: all pass. `tests/guard-preanswer.test.js:187-208` still holds: with no `cd`, `listedAllows` is `deleteAllows(data)` as before.

6. Commit.

```
git add tests/guard-delete-cd.test.js lib/guard.js
git commit -m "fix: guard-delete-1 approved deletes follow leading cd links"
```

## Task 2: The tune tray drags, stays put, and `@` mentions elements (tune-10)

**Files:**
- Modify: `assets/tune/overlay.js` — the header says so. New pure `SPOT`, `barAt`, `mentionAt`, exported. The logo becomes a drag handle that moves the bar, the folded logo and the docked cards, and the spot is kept in `localStorage`. Notes carry `fk-live-note` and `data-fk-draft`. A click on an element while a note has focus inserts `@<block>` at the caret and takes the element into that item.
- Read: `tests/tune-overlay.test.js` — the DOM stub and the asserts that must stay green (`:82`, `:93`, `:124-127`, `:499`, `:793-813`)
- Read: `scripts/tune.js:250-310` and `:350-360` — the note passes through `POST /__live/request` to `tune.js wait` unchanged
- Read: `tests/tune.test.js:90-114` — `startServer` and `request`, copied into the new test
- Read: `scripts/render.js:345-441` — the DevTools connect and mouse shapes the browser probe copies
- Read: `tests/tmp.js` — the scratch-directory helper
- Test: `tests/tune-overlay-drag.test.js`

**Interfaces:**
- Consumes: `itemsOf`, `NOTE_MAX` (already exported from `assets/tune/overlay.js`); `scripts/tune.js serve` / `wait` as they stand
- Produces: `SPOT === 'fk-live-bar-at'` (the localStorage key holding `{"x":<int>,"y":<int>}`); `barAt(at: {x,y} | null, size: [w,h], view: [vw,vh]) → {x,y} | null`; `mentionAt(text: string, start: number, end: number, block: string) → { text: string, caret: number } | null` (null when the result passes `NOTE_MAX`). The note text sent in `items[].note` carries `@<block>` inline, and `tune.js wait` prints it in `note` and `items[].note`.

**Flows:** none — the overlay is not in the design's flow table

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test.

In `tests/tune-overlay-drag.test.js`, the whole file:

```js
'use strict';
// tune-10: the toolbar goes where its logo is dragged and stays there across a
// reload, and a click on an element while a note has focus puts @<block> at
// the caret. The pure halves (barAt, mentionAt) are called here, and a note
// carrying mentions goes to `tune.js serve` and back out of `tune.js wait`
// whole. The drag, the reload and the click in a real browser are checked by
// the DevTools probe in the plan (2026-11-17-station-react-s4-guard-tune.md).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn, spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { barAt, mentionAt, itemsOf, NOTE_MAX, SPOT } = require('../assets/tune/overlay.js');

const CLI = path.join(__dirname, '..', 'scripts', 'tune.js');

test('barAt keeps the whole toolbar inside the viewport, in whole pixels', () => {
    assert.deepEqual(barAt({ x: 100.4, y: 50.6 }, [300, 48], [1280, 800]), { x: 100, y: 51 });
    assert.deepEqual(barAt({ x: -40, y: 900 }, [300, 48], [1280, 800]), { x: 0, y: 752 });
    assert.deepEqual(barAt({ x: 1200, y: 10 }, [300, 48], [1280, 800]), { x: 980, y: 10 });
    assert.deepEqual(barAt({ x: 10, y: 10 }, [2000, 900], [1280, 800]), { x: 0, y: 0 });
});

test('barAt reads nothing from a missing or broken spot, and a size it cannot read is zero', () => {
    assert.equal(barAt(null, [300, 48], [1280, 800]), null);
    assert.equal(barAt({ x: 'a', y: 1 }, [300, 48], [1280, 800]), null);
    assert.equal(barAt({ x: 1 }, [300, 48], [1280, 800]), null);
    assert.deepEqual(barAt({ x: 5, y: 5 }, [NaN, undefined], [1280, 800]), { x: 5, y: 5 });
    assert.equal(SPOT, 'fk-live-bar-at');
});

test('mentionAt puts @<block> at the caret, spaced from the words around it', () => {
    assert.deepEqual(mentionAt('', 0, 0, 'hero'), { text: '@hero ', caret: 6 });
    assert.deepEqual(mentionAt('改這裡', 3, 3, 'hero'), { text: '改這裡 @hero ', caret: 10 });
    assert.deepEqual(mentionAt('把 和 對齊', 2, 2, 'card'), { text: '把 @card 和 對齊', caret: 8 });
    assert.deepEqual(mentionAt('ab', 99, 99, 'x'), { text: 'ab @x ', caret: 6 });
});

test('mentionAt replaces a selection, and gives up past the note limit', () => {
    assert.deepEqual(mentionAt('改成 XX 吧', 3, 5, 'hero'), { text: '改成 @hero 吧', caret: 8 });
    assert.equal(mentionAt('a'.repeat(NOTE_MAX - 2), NOTE_MAX - 2, NOTE_MAX - 2, 'hero'), null);
});

test('itemsOf sends the note with its mentions in it, and every mentioned block', () => {
    const p = (block, selector) => ({ block, selector, classes: [], text: '' });
    const got = itemsOf([{ note: '@hero 改短，跟 @card 對齊', picks: [p('hero', 's1'), p('card', 's2')] }]);
    assert.equal(got[0].note, '@hero 改短，跟 @card 對齊');
    assert.deepEqual(got[0].blocks, ['hero', 'card']);
});

const PAGE = '<!DOCTYPE html><html><body><section data-block="hero">Welcome</section><section data-block="card">Card</section></body></html>\n';

function startServer(t, cwd) {
    return new Promise((resolve, reject) => {
        const child = spawn(process.execPath, [CLI, 'serve', 'site', '--port', '0'], { cwd });
        t.after(() => child.kill());
        let out = '';
        child.stdout.on('data', (d) => {
            out += d;
            if (out.includes('\n')) resolve(out.trim());
        });
        child.on('exit', (code) => reject(new Error('tune serve exited ' + code)));
    });
}

function post(url, body) {
    return new Promise((resolve, reject) => {
        const req = http.request(url, { method: 'POST', agent: false, headers: { 'content-type': 'application/json' } }, (res) => {
            let text = '';
            res.on('data', (d) => { text += d; });
            res.on('end', () => resolve({ status: res.statusCode, text }));
        });
        req.on('error', reject);
        req.end(JSON.stringify(body));
    });
}

test('a note with mentions comes out of tune.js wait with them in place @slow', async (t) => {
    const cwd = tmp('fankeel-tune-mention-');
    fs.mkdirSync(path.join(cwd, 'site'));
    fs.writeFileSync(path.join(cwd, 'site', 'page.html'), PAGE);
    const base = await startServer(t, cwd);
    const note = '@hero 標題改短，跟 @card 對齊';
    const items = [{ note, block: 'hero', blocks: ['hero', 'card'], selector: 'section:nth-of-type(1)', selectors: ['section:nth-of-type(1)', 'section:nth-of-type(2)'], classes: [], text: 'Welcome' }];
    const made = await post(base + '__live/request', { page: '/page.html', items });
    assert.equal(made.status, 200, made.text);
    const waited = spawnSync(process.execPath, [CLI, 'wait', '--timeout', '5'], { cwd, encoding: 'utf8' });
    assert.equal(waited.status, 0, waited.stderr);
    const job = JSON.parse(waited.stdout);
    assert.equal(job.note, note);
    assert.equal(job.items[0].note, note);
});
```

2. Run it and watch it fail.

```
node --test tests/tune-overlay-drag.test.js
```

Expected: `barAt is not a function`, and the same for `mentionAt`. The `@slow` round-trip already passes, which shows the server needs no change.

3. Write the pure half. Add the constants and the two helpers after `bytesOf`, and export them.

In `assets/tune/overlay.js`, directly after the closing `}` of `function bytesOf(s) { … }`, add:

```js
    // tune-10: where a dragged toolbar sits, kept under SPOT in localStorage
    // as { x, y } viewport pixels. barAt keeps the whole bar inside the
    // viewport, in whole pixels; a spot that is not two numbers is none, and
    // a size it cannot read counts as zero.
    var SPOT = 'fk-live-bar-at';
    function barAt(at, size, view) {
        if (!at || typeof at.x !== 'number' || typeof at.y !== 'number' || !isFinite(at.x) || !isFinite(at.y)) return null;
        var w = Number(size[0]) || 0;
        var h = Number(size[1]) || 0;
        return {
            x: Math.round(Math.min(Math.max(0, at.x), Math.max(0, view[0] - w))),
            y: Math.round(Math.min(Math.max(0, at.y), Math.max(0, view[1] - h)))
        };
    }
    // A click on an element while a note is typed in: `@<block>` replaces the
    // selection [start, end], a space before it unless the text there already
    // ends in one, and one after it unless whitespace follows. The caret goes
    // after that space. Null when the note would pass NOTE_MAX.
    function mentionAt(text, start, end, block) {
        var s = String(text || '');
        var a = Math.max(0, Math.min(Number(start) || 0, s.length));
        var b = Math.max(a, Math.min(Number(end) || 0, s.length));
        var before = s.slice(0, a);
        var after = s.slice(b);
        var token = (before && !/\s$/.test(before) ? ' ' : '') + '@' + block + (/^\s/.test(after) ? '' : ' ');
        if ((before + token + after).length > NOTE_MAX) return null;
        return { text: before + token + after, caret: (before + token).length };
    }
```

In `assets/tune/overlay.js`, replace the `module.exports = { … }` line inside `if (typeof document === 'undefined')` with:

```js
        if (typeof module !== 'undefined') module.exports = { selectorOf: selectorOf, labelOf: labelOf, pathOf: pathOf, toggleIn: toggleIn, itemsOf: itemsOf, SHAPES: SHAPES, toolOfKey: toolOfKey, inkOf: inkOf, stretch: stretch, kept: kept, roomFor: roomFor, bytesOf: bytesOf, NOTE_MAX: NOTE_MAX, BODY_MAX: BODY_MAX, SPOT: SPOT, barAt: barAt, mentionAt: mentionAt };
```

4. Run the pure tests and watch them pass.

```
node --test tests/tune-overlay-drag.test.js
```

5. Write the header. Lines 3–8 stay as they are, so `(out only)` and `the wheel goes both ways` remain inside the first 12 lines.

In `assets/tune/overlay.js`, replace the header line `// the wheel goes both ways; 完成這則 ends it and Esc throws the pick away.` with:

```js
// the wheel goes both ways; 完成這則 ends it and Esc throws the pick away.
// Dragging the logo moves the toolbar, which stays where it was let go across
// reloads; while a note has focus, a click on an element puts @<its block> at
// the caret and takes the element into that item (tune-10).
```

6. Make the logo a handle. Give the glyph a grab cursor and a title.

In `assets/tune/overlay.js`, in `CSS`, replace the `.fk-live-glyph{…}` line with:

```js
        '.fk-live-glyph{width:40px;height:40px;display:grid;place-items:center;cursor:grab;touch-action:none}',
```

In `assets/tune/overlay.js`, in the `bar` markup, replace `'<span class="fk-live-glyph" aria-hidden="true">'` with:

```js
        '<span class="fk-live-glyph" aria-hidden="true" title="拖動工具列">'
```

7. Write the drag, the dock and the spot. Put this block directly after `function toggleBar(open) { … }`.

In `assets/tune/overlay.js`, after `function toggleBar(open) { … }`, add:

```js
    // tune-10: the logo is the handle. A drag moves the toolbar and the logo
    // it folds into, and the item card and the 修改項 panel dock to it, above
    // it in the lower half of the viewport and below it in the upper half.
    // The release keeps the spot under SPOT; the next load reads it back,
    // kept inside the viewport. With no spot nothing moves: the CSS centres
    // everything at the bottom, as before.
    var spot = null;
    var dragging = null;
    function viewSize() {
        return [doc.documentElement.clientWidth, doc.documentElement.clientHeight];
    }
    function readSpot() {
        try {
            return JSON.parse(localStorage.getItem(SPOT) || 'null');
        } catch (e) {
            return null;
        }
    }
    function dock() {
        if (!spot) return;
        var r = (bar.hidden ? fab : bar).getBoundingClientRect();
        var v = viewSize();
        [draft, panel].forEach(function (e) {
            e.style.transform = 'none';
            e.style.left = Math.max(16, Math.min(r.left, v[0] - (e.offsetWidth || 0) - 16)) + 'px';
            if (r.top > v[1] / 2) {
                e.style.top = 'auto';
                e.style.bottom = (v[1] - r.top + 12) + 'px';
                e.style.maxHeight = Math.max(160, r.top - 24) + 'px';
            } else {
                e.style.bottom = 'auto';
                e.style.top = (r.top + r.height + 12) + 'px';
                e.style.maxHeight = Math.max(160, v[1] - r.top - r.height - 24) + 'px';
            }
        });
    }
    function putBar(at) {
        spot = at;
        if (!at) return;
        [bar, fab].forEach(function (e) {
            e.style.left = at.x + 'px';
            e.style.top = at.y + 'px';
            e.style.bottom = 'auto';
            e.style.transform = 'none';
        });
        dock();
    }
    var glyph = bar.querySelector('.fk-live-glyph');
    glyph.addEventListener('pointerdown', function (ev) {
        if (ev.button !== 0) return;
        ev.preventDefault();
        var r = bar.getBoundingClientRect();
        dragging = { dx: ev.clientX - r.left, dy: ev.clientY - r.top };
        if (glyph.setPointerCapture && ev.pointerId !== undefined) glyph.setPointerCapture(ev.pointerId);
    });
    window.addEventListener('pointermove', function (ev) {
        if (!dragging) return;
        putBar(barAt({ x: ev.clientX - dragging.dx, y: ev.clientY - dragging.dy }, [bar.offsetWidth, bar.offsetHeight], viewSize()));
    }, true);
    window.addEventListener('pointerup', function () {
        if (!dragging) return;
        dragging = null;
        try {
            if (spot) localStorage.setItem(SPOT, JSON.stringify(spot));
        } catch (e) {
            return;
        }
    }, true);
```

In `assets/tune/overlay.js`, at the end of `function draw() { … }`, replace its last line `        save();` (the one after `drawInk();`) with:

```js
        save();
        dock();
```

In `assets/tune/overlay.js`, replace `    window.addEventListener('resize', function () { reflow(); drawInk(); });` with:

```js
    window.addEventListener('resize', function () {
        if (spot) putBar(barAt(spot, [bar.offsetWidth, bar.offsetHeight], viewSize()));
        reflow();
        drawInk();
    });
```

In `assets/tune/overlay.js`, at the bottom, replace `    load();` (the line before `draw();` and `refreshQueue();`) with:

```js
    putBar(barAt(readSpot(), [bar.offsetWidth, bar.offsetHeight], viewSize()));
    load();
```

8. Write the mention. Mark each note field, then add the helpers after `function describe(node) { … }`.

In `assets/tune/overlay.js`, in `row(d, i)`, directly after `        area.value = d.note;`, add:

```js
        area.className = 'fk-live-note';
        area.setAttribute('data-fk-draft', String(i));
```

In `assets/tune/overlay.js`, after `function describe(node) { … }`, add:

```js
    // tune-10: the note field of draft i as it is in the page now, or null.
    function noteArea(i) {
        return [].slice.call(doc.querySelectorAll('textarea')).filter(function (a) {
            return a.getAttribute('data-fk-draft') === String(i);
        })[0] || null;
    }
    // The note being typed in: the focused note field, only while it is the
    // one in the page for its draft (a redraw replaces every field), or null.
    function typing() {
        var a = doc.activeElement;
        if (!a || !a.classList || !a.classList.contains('fk-live-note')) return null;
        var i = Number(a.getAttribute('data-fk-draft'));
        return drafts[i] && noteArea(i) === a ? { i: i, area: a } : null;
    }
    // A click on `node` while note `t` is typed in: @<its block> at the caret,
    // the element taken into that item once, and the caret back after the
    // mention. False when the element names no block, so the click goes on
    // as a plain pick; true otherwise, a note already full included.
    function mention(t, node) {
        var name = blocksOf(node)[0] || (opener && opener.block) || '';
        if (!name) return false;
        var a = t.area;
        var start = typeof a.selectionStart === 'number' ? a.selectionStart : String(a.value).length;
        var end = typeof a.selectionEnd === 'number' ? a.selectionEnd : start;
        var got = mentionAt(a.value, start, end, name);
        if (!got) return true;
        var d = drafts[t.i];
        d.note = got.text;
        if (d.picks.indexOf(node) < 0) d.picks = d.picks.concat([node]);
        if (seen) seen.set(node, describe(node));
        draw();
        var again = noteArea(t.i);
        if (again) {
            again.focus();
            if (again.setSelectionRange) again.setSelectionRange(got.caret, got.caret);
        }
        return true;
    }
    // With no item open, a press on a block while a note has focus is the
    // note's: focus stays in the field and the page does not see the press.
    function noting(ev) {
        return picking < 0 && !ours(ev.target) && pickable(ev.target) && blocksOf(ev.target).length > 0 && !!typing();
    }
```

9. Route the presses and the click. With no item open, the swallowing listeners take a press that `noting` claims. The click then mentions, both with no item open and while selecting.

In `assets/tune/overlay.js`, in the `['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'dblclick', 'auxclick'].forEach` listener, replace its first line `            if (picking < 0 || (type !== 'auxclick' && ev.button !== 0) || ours(ev.target)) return;` with:

```js
            if ((picking < 0 && !noting(ev)) || (type !== 'auxclick' && ev.button !== 0) || ours(ev.target)) return;
```

In `assets/tune/overlay.js`, in the `window.addEventListener('click', …)` listener, replace the opening `if (picking < 0) {` line with:

```js
        if (noting(ev)) {
            ev.preventDefault();
            ev.stopImmediatePropagation();
            mention(typing(), ev.target);
            return;
        }
        if (picking < 0) {
```

In `assets/tune/overlay.js`, in the same listener, replace `        if (!pickable(picked)) return;` with:

```js
        if (!pickable(picked)) return;
        var note = typing();
        if (note && mention(note, picked)) return;
```

10. Run the new file and the overlay's own suite, and watch both pass.

```
node --test tests/tune-overlay-drag.test.js tests/tune-overlay.test.js tests/tune.test.js
```

Expected: all pass. If `tests/tune-overlay.test.js:793` fails, check whether its `page.hero` click (right after 完成這則 focused the note) now mentions. It should, and the first pick must stay the dialog's item. Report the failing assert rather than editing that file.

11. Check it in a real browser. Set `FANKEEL_BROWSER` to Chrome's full path. Write the page and the DevTools probe into this task's scratch, start `tune.js serve` in the background, run the probe, then `wait`.

```sh
S=F:/ymlab/fankeel/.fankeel/build/task-20261116T163417/scratch/tune10
mkdir -p $S/site
cat > $S/site/page.html <<'EOF'
<!DOCTYPE html><html><body style="margin:0;height:1600px">
<section data-block="hero" style="height:120px;background:#eef">Welcome</section>
<section data-block="card" style="height:200px;background:#efe">Card</section>
</body></html>
EOF
cat > $S/probe.js <<'EOF'
'use strict';
// tune-10 in Chrome: drag the logo, reload, open an item, type, click hero, send.
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const [url, prof] = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
    fs.mkdirSync(prof, { recursive: true });
    const chrome = spawn(process.env.FANKEEL_BROWSER, ['--headless=new', '--no-first-run', '--remote-debugging-port=0', '--window-size=1280,800', '--user-data-dir=' + prof, 'about:blank']);
    let port = 0;
    for (let i = 0; i < 100 && !port; i++) { await sleep(100); try { port = Number(fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0]); } catch (e) { port = 0; } }
    const list = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
    const ws = new WebSocket(list.find((p) => p.type === 'page').webSocketDebuggerUrl);
    await new Promise((r) => ws.addEventListener('open', r));
    let id = 0;
    const waiting = new Map();
    ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (waiting.has(d.id)) { waiting.get(d.id)(d.result); waiting.delete(d.id); } });
    const send = (method, params) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params: params || {} })); });
    const js = async (e) => (await send('Runtime.evaluate', { expression: e, returnByValue: true })).result.value;
    const at = (sel) => js('(()=>{const b=document.querySelector(' + JSON.stringify(sel) + ').getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2]})()');
    const mouse = (type, x, y, buttons) => send('Input.dispatchMouseEvent', { type, x, y, buttons, button: type === 'mouseMoved' && !buttons ? 'none' : 'left', clickCount: type === 'mouseMoved' ? 0 : 1 });
    const click = async (sel) => { const [x, y] = await at(sel); await mouse('mouseMoved', x, y, 0); await mouse('mousePressed', x, y, 1); await mouse('mouseReleased', x, y, 0); await sleep(150); };
    const bar = () => js('(()=>{const b=document.querySelector(".fk-live-bar").getBoundingClientRect();return [Math.round(b.left),Math.round(b.top)]})()');
    await send('Page.navigate', { url });
    await sleep(1500);
    const before = await bar();
    const [gx, gy] = await at('.fk-live-glyph');
    await mouse('mouseMoved', gx, gy, 0);
    await mouse('mousePressed', gx, gy, 1);
    for (let k = 1; k <= 10; k++) await mouse('mouseMoved', gx - 30 * k, gy - 50 * k, 1);
    await mouse('mouseReleased', gx - 300, gy - 500, 0);
    await sleep(200);
    const dragged = await bar();
    await send('Page.reload');
    await sleep(1500);
    const reloaded = await bar();
    await click('.fk-live-tool[data-tool="select"]');
    await click('.fk-live-draft textarea');
    await send('Input.insertText', { text: '標題改短 ' });
    await click('[data-block="hero"]');
    const note = await js('document.querySelector(".fk-live-draft textarea").value');
    await click('.fk-live-fin');
    await click('.fk-live-all');
    await sleep(500);
    process.stdout.write(JSON.stringify({ before, dragged, reloaded, note }) + '\n');
    chrome.kill();
    process.exit(0);
})().catch((e) => { process.stderr.write(String((e && e.stack) || e) + '\n'); process.exit(1); });
EOF
cd $S && node F:/ymlab/fankeel/scripts/tune.js serve site --port 0
```

Run that last line in the background (`run_in_background`). Read the URL it prints on its first line, then run the probe against `<that url>page.html`:

```sh
S=F:/ymlab/fankeel/.fankeel/build/task-20261116T163417/scratch/tune10
node $S/probe.js http://127.0.0.1:<printed port>/page.html $S/profile
cd $S && node F:/ymlab/fankeel/scripts/tune.js wait --timeout 10
```

The check passes when all of these hold:
- `dragged` differs from `before` by about `[-300, -500]`.
- `reloaded` equals `dragged` within 1px.
- `note` is `標題改短 @hero `.
- The `wait` JSON's `note` contains `@hero`, with `hero` among its blocks.

Put the probe's JSON line and the `wait` line in the task's return. A probe that cannot start Chrome is a `Not run:` with its stderr, not a pass. Stop the background `serve` afterwards.

12. Commit.

```
git add tests/tune-overlay-drag.test.js assets/tune/overlay.js
git commit -m "feat: tune-10 draggable tune tray and @block mentions in notes"
```

## Coverage

| promise | task |
|---|---|
| 15 條小修（survey 的 do-now） — guard-delete-1 guard｜核准刪除仍被擋：「cd <工作區根> && cd <repo> && rm <相對路徑>」時 guard 放行；清單外的路徑仍被擋並排隊 | Task 1 |
| 15 條小修（survey 的 do-now） — tune-10 托盤｜不能拖也不會 @元素：托盤可拖動、重新載入後仍在原處；打字時點元素在游標處插入 @<block>；tune.js wait 的 JSON 在備註內帶著提及；真實瀏覽器檢查 | Task 2 |
