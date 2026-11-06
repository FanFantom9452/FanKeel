---
status: current
last_verified: 2026-11-06
---

# 硬停排隊與 git 可逆性細分 Implementation Plan

**Goal:** While the user is away, a hard stop is refused and queued with the agent's own description instead of waiting at a prompt nobody answers, and deletions that cost nothing (an agent's own worktree, fankeel's scratch) no longer stop at all.
**Architecture:** `lib/guard.js` decides the kind (heredoc bodies masked, more git patterns, two free-delete places, a third `cwd` argument) and words the reason by whether `leavingAt` is set. `hooks/guard.js` turns a leaving-time hit into a `deny` and appends to `stopped`, now a list in `lib/registry.js`. On the user's next real prompt `hooks/inject.js` writes `queued.sh` (every command commented out) through the new `lib/queued.js` and tells the controller to go through it with the user; the four renderers draw the newest entry with `+N`.
**Tech Stack:** Node ≥ 22.13 (`package.json` engines), no dependencies, `node:test`; the mod files are TypeScript loaded by Claude Code's engine.
**Spec:** [design-3.md](../../../.fankeel/build/task-20261105T221424/design-3.md)

## Global Constraints

- `package.json`: `"engines": { "node": ">=22.13" }`, no `dependencies` key — add none.
- `tests/source.test.js:144` — every exported name is imported by something: export only names another file or a test requires.
- `tests/source.test.js:26` — no source file holds a NUL byte.
- Tests make temporary directories with `require('./tmp.js')(prefix)` (tests/tmp.js), never `fs.mkdtempSync` directly.
- Hook tests run the real hook with `execFileSync(process.execPath, [HOOK], { input: JSON.stringify(payload) })` (tests/guard-preanswer.test.js:31-38, tests/inject.test.js:59-66); inject runs carry `FANKEEL_SERVE: 'off'` and a `CLAUDE_CONFIG_DIR` from `tmp`.
- `.js` files under `lib/` and `hooks/` open with `'use strict';` and indent four spaces; `hooks/*.ts` indent two spaces with no semicolons.
- `hooks/*.js` must match what `plugin.json` references (tests/inventory.test.js:73) — this plan adds no hook file.
- mod files (`hooks/*.ts`) cannot `require` `lib/`; a shared shape is written twice (docs/03-decisions/2026-11-05-away-entrance.md:19).
- `.fankeel/map.md:55,66` — `hooks/guard.js` and `lib/guard.js` keep the scope guard, the read-only-agent deny and the controlled-stage deny unchanged; only the hard-stop path moves.
- Implementers run only their own test file; the parent runs `node scripts/suite.js --fast` before committing a group.

## Risks

- A free-delete rule lets a real deletion through — Task 1 — its tests include a worktree command that `cd`s out, one with a quoted absolute path outside the worktree, one with `..`, and one with a `$VAR`, each still `delete`.
- Masking a heredoc hides a command fed to a shell (`bash <<'EOF'`) — Task 1 — a test asserts `bash <<'EOF'\nrm -rf x\nEOF` is still `delete`.
- Changing `stopped` from an object to a list breaks a reader nobody listed — Task 2 — `grep -rn "\.stopped" lib hooks scripts assets` first; every reader goes through `stoppedOf` or `lastStopped`, and an old single-object record still reads as one entry.
- A commit the sensitive scan denies, chained to a push while the user is away, must stay the scan's deny and queue nothing — Task 3 — `emitCommit` runs first and an entry is written only when its return is falsy or `'ask'`, the same test the ask path already uses; the scan-deny case itself needs a staged sensitive word and is left to verify.
- `inject.js` writes the script and then `clearAway` forgets the list in the same run, so a failed write loses it — Task 4 — the write sits in a try, and the test asserts the file exists before `stopped` is gone.

## Task 1: lib/guard.js — heredocs masked, git split by reversibility, free deletes, the away reason

**Files:**
- Modify: `lib/guard.js` — `HARD_STOPS.delete`, new `maskHeredocs`, `freeDelete`, `headAt`, `QUEUE_PREFIX`; `preanswerHit` and `preanswerStop` take `cwd`
- Test: `tests/guard-split.test.js`

**Interfaces:**
- Consumes: none
- Produces: `preanswerHit(data, command, cwd) → 'push'|'delete'|'merge'|'launch'|null`; `preanswerStop(data, command, cwd) → string|null` — starts with `QUEUE_PREFIX` when `Number.isFinite(data.leavingAt)`, else with `STOP_PREFIX`; the hit kind is the first backticked word in both; `QUEUE_PREFIX = 'fankeel: queued while you are away'`; `headAt(cwd) → string|null` (short HEAD).

1. Write the failing test.

In `tests/guard-split.test.js`:

```js
'use strict';

// docs/03-decisions/2026-11-06-away-queue.md: deletions are split by what git
// can give back, an agent's own worktree and fankeel's scratch delete freely,
// a heredoc's body is not a command, and a user who has left gets a queue.

const test = require('node:test');
const assert = require('node:assert/strict');
const { preanswerHit, preanswerStop, QUEUE_PREFIX, STOP_PREFIX } = require('../lib/guard.js');

const PRE = { preanswer: { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 } };
const TREE = 'F:\\ymlab\\fankeel\\.claude\\worktrees\\agent-a3f9f741033cbc1c0';
const MAIN = 'F:\\ymlab\\fankeel';
const kind = (command, cwd) => preanswerHit(PRE, command, cwd);

test('newly caught: clean, checkout --, restore, stash drop, worktree remove --force, reset with flags before --hard', () => {
    assert.equal(kind('git clean -fd', MAIN), 'delete');
    assert.equal(kind('git checkout -- lib/a.js', MAIN), 'delete');
    assert.equal(kind('git checkout .', MAIN), 'delete');
    assert.equal(kind('git restore lib/a.js', MAIN), 'delete');
    assert.equal(kind('git stash drop', MAIN), 'delete');
    assert.equal(kind('git stash clear', MAIN), 'delete');
    assert.equal(kind('git worktree remove --force .claude/worktrees/agent-1', MAIN), 'delete');
    assert.equal(kind('git reset -q --hard HEAD~1', MAIN), 'delete');
    assert.equal(kind('git rm lib/a.js', MAIN), 'delete');
    assert.equal(kind('git branch -d fk/abc12345', MAIN), 'delete');
});

test('still not caught: unstaging, switching branches, a soft reset, stash push', () => {
    assert.equal(kind('git restore --staged lib/a.js', MAIN), null);
    assert.equal(kind('git checkout -b fk/new', MAIN), null);
    assert.equal(kind('git reset --soft HEAD~1', MAIN), null);
    assert.equal(kind('git stash', MAIN), null);
    assert.equal(kind('git worktree remove .claude/worktrees/agent-1', MAIN), null);
});

test('inside an agent worktree, a deletion that stays inside it runs', () => {
    assert.equal(kind('git reset --hard 5eb09857de54d669d3b6aa2a2e0cb69e66056b24', TREE), null);
    assert.equal(kind('git checkout -- lib/a.js && rm tests/old.test.js', TREE), null);
    assert.equal(kind('git reset --hard 5eb0985 && cat F:/ymlab/fankeel/.fankeel/build/2026-11-03-x/task-7-brief.md', TREE), null);
    assert.equal(kind('cd F:/ymlab/fankeel/.claude/worktrees/agent-a3f9f741033cbc1c0 && git reset --hard 5eb0985', MAIN), null);
    assert.equal(kind('cd /f/ymlab/fankeel/.claude/worktrees/agent-a45fb390c92df4c72 && git reset --hard 0fcbdb2', MAIN), null);
});

test('inside an agent worktree, a deletion that reaches outside it still stops', () => {
    assert.equal(kind('cd F:/ymlab/fankeel && rm lib/a.js', TREE), 'delete');
    assert.equal(kind('rm -rf "F:/ymlab/fankeel/lib"', TREE), 'delete');
    assert.equal(kind('rm -rf ../../lib', TREE), 'delete');
    assert.equal(kind('rm -rf $HOME/x', TREE), 'delete');
    assert.equal(kind('git -C F:/ymlab/fankeel reset --hard HEAD~1', TREE), 'delete');
    assert.equal(kind('git push origin HEAD', TREE), 'push');
    assert.equal(kind('git merge main', TREE), 'merge');
});

test('anywhere, removing only fankeel scratch or temp runs', () => {
    assert.equal(kind('rm -rf .fankeel/tmp/plancheck', MAIN), null);
    assert.equal(kind('rm -rf F:/ymlab/fankeel/.fankeel/build/2026-10-30-spend-quota/task-2', MAIN), null);
    assert.equal(kind('rm -rf /tmp/rz /tmp/rz2', MAIN), null);
    assert.equal(kind('Remove-Item -Recurse -Force $env:TEMP\\fk-x', MAIN), 'delete');
    assert.equal(kind('rm -rf "$TMP/x"', MAIN), null);
    assert.equal(kind('rm -rf .fankeel/tmp/x docs/a.md', MAIN), 'delete');
    assert.equal(kind('rm -rf .fankeel/tmp/x && rm docs/a.md', MAIN), 'delete');
});

test('a heredoc body is not a command, unless a shell reads it', () => {
    assert.equal(kind("cat > x.js <<'EOF'\nconst rm = 1; // rm -rf everything\nEOF\nnode x.js", MAIN), null);
    assert.equal(kind("cat > x.js <<'EOF' && rm docs/a.md\nhello\nEOF", MAIN), 'delete');
    assert.equal(kind("bash <<'EOF'\nrm -rf x\nEOF", MAIN), 'delete');
});

test('the reason: a queue while leavingAt is set, the ask otherwise; the kind is the first backticked word', () => {
    const away = Object.assign({ leavingAt: Date.now() }, PRE);
    const queued = preanswerStop(away, 'git push origin main', MAIN);
    assert.ok(queued.startsWith(QUEUE_PREFIX));
    assert.equal(/`(\w+)`/.exec(queued)[1], 'push');
    assert.match(queued, /還剩什麼/);
    const asked = preanswerStop(PRE, 'git push origin main', MAIN);
    assert.ok(asked.startsWith(STOP_PREFIX));
    assert.equal(preanswerStop(away, 'git status', MAIN), null);
});
```

2. Run it and watch it fail.

```
node --test tests/guard-split.test.js
```

3. Write the implementation.

In `lib/guard.js`, replace the `delete:` line of `HARD_STOPS` (lib/guard.js:401) with:

```js
    delete: { raw: false, re: /\b(?:rm|rmdir|del|Remove-Item)\b|\bgit(?:\s+-[Cc]\s+\S+)*\s+(?:reset\b[^\n;|&]*--hard\b|branch\s+(?:-[a-zA-Z]*[dD]\b|--delete\b)|clean\b|checkout\b[^\n;|&]*\s(?:--|\.)(?=\s|$)|restore\b(?![^\n;|&]*--staged\b)|stash\s+(?:drop|clear)\b|worktree\s+remove\b[^\n;|&]*\s(?:-f|--force)\b)|\bland\.js\b[^\n]*\bclean\b/i, says: 'deleting files or branches, or dropping uncommitted work' },
```

In `lib/guard.js`, after the `SHELL_WRAPPER` line (lib/guard.js:406), add:

```js
// docs/03-decisions/2026-11-06-away-queue.md: a heredoc's body is text the
// command writes, not a command — 28 of 632 delete hits in 30 sessions were
// words inside one. Its opening line stays; a body a shell reads stays whole.
const HEREDOC = /^([^\n]*?)(<<-?[ \t]*(['"]?)([A-Za-z_]\w*)\3)([^\n]*)\n[\s\S]*?\n[ \t]*\4[ \t]*(?=\n|$)/gm;
const HEREDOC_SHELL = /\b(?:(?:ba|z)?sh|powershell|pwsh|cmd)(?:\.exe)?\b/i;
function maskHeredocs(command) {
    return command.replace(HEREDOC, (all, lead, open, q, tag, rest) =>
        (HEREDOC_SHELL.test(lead) ? all : lead + open + rest + '\n' + tag));
}

// docs/03-decisions/2026-11-06-away-queue.md: two places a deletion costs
// nothing. An agent's own worktree is thrown away whole — 464 of the 632 delete
// hits were an implementer resetting one — so a deletion there runs when the
// command names nothing outside it: no `..`, no variable, no absolute path but
// the worktree's own, fankeel's scratch or a build file read. Anywhere else an
// rm runs when every path it names is scratch (.fankeel/build, .fankeel/tmp,
// $TMP, /tmp, the Windows temp directory).
const SEGMENT = /&&|\|\||[;|\n]/;
const SCRATCH = /(?:^|\/)\.fankeel\/(?:build|tmp)\/|^\/tmp\/|\/appdata\/local\/temp\/|^\$\{?(?:tmp|temp|tmpdir)\}?\//;
const TREE_ROOT = /^(.*?\/(?:\.claude\/worktrees\/agent-[0-9a-f]+|\.fankeel\/worktrees\/[0-9a-f]{8}))\//;
const ABS_TOKEN = /(?:^|[\s'"=(])((?:[a-zA-Z]:[\\/]|[\/~])[^\s'";|&)]*)/g;
const RM_WORD = /^(?:rm|rmdir|del|Remove-Item)$/i;
const LEAD_CD = /^(?:cd|Set-Location|pushd)\s+(['"]?)([^\s'"]+)\1/i;

function normPath(p) {
    return String(p).replace(/^['"]|['"]$/g, '').replace(/\\/g, '/').replace(/^\/([a-zA-Z])\//, '$1:/').toLowerCase();
}

function treeRoot(p) {
    const m = TREE_ROOT.exec(normPath(p) + '/');
    return m ? m[1] : null;
}

function insideOnly(command, tree) {
    if (/(?:^|[\s\/'"])\.\.(?=$|[\s\/'"])/.test(command) || /[$`]/.test(command)) return false;
    return [...command.matchAll(ABS_TOKEN)].every((m) => {
        const p = normPath(m[1]);
        return p === tree || p.startsWith(tree + '/') || SCRATCH.test(p) || p.includes('/.fankeel/build/');
    });
}

function scratchOnly(segment) {
    const words = segment.trim().split(/\s+/);
    if (!RM_WORD.test(words[0] || '')) return false;
    const paths = words.slice(1).filter((w) => w && !w.startsWith('-'));
    return paths.length > 0 && paths.every((w) => SCRATCH.test(normPath(w)));
}

function freeDelete(command, cwd) {
    const segments = command.split(SEGMENT).map((s) => s.trim()).filter(Boolean);
    const lead = LEAD_CD.exec(segments[0] || '');
    const tree = treeRoot(cwd || '') || (lead ? treeRoot(lead[2]) : null);
    if (tree && insideOnly(lead && !treeRoot(cwd || '') ? segments.slice(1).join(' && ') : command, tree)) return true;
    return segments.every((s) => !HARD_STOPS.delete.re.test(s.replace(QUOTED, "''")) || scratchOnly(s));
}

// The short HEAD where a queued command was refused, for the script that shows
// it to the user later (lib/queued.js); null where git cannot say.
function headAt(cwd) {
    try {
        return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd, encoding: 'utf8', timeout: gitTimeout(), windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }).trim() || null;
    } catch (e) {
        return null;
    }
}

// docs/03-decisions/2026-11-06-away-queue.md: the reason a refused hard stop
// carries while the user is away; tests/guard-split.test.js reads it here.
const QUEUE_PREFIX = 'fankeel: queued while you are away';
```

In `lib/guard.js`, replace `preanswerHit` and `preanswerStop` (lib/guard.js:415-433) with:

```js
// The hard-stop kind `command` hits while this task is pre-answered, or null.
// `cwd` is where the shell runs (the hook payload's), for the free deletes.
function preanswerHit(data, command, cwd) {
    const pre = preanswerOf(data);
    if (!pre || typeof command !== 'string' || !command.trim()) return null;
    const plain = maskHeredocs(command);
    const bare = plain.replace(QUOTED, "''");
    const wrapped = SHELL_WRAPPER.test(bare);
    const stops = Array.isArray(pre.stops) && pre.stops.length ? pre.stops : Object.keys(HARD_STOPS);
    return stops.find((s) => {
        const stop = HARD_STOPS[s];
        if (!stop || !stop.re.test(stop.raw || wrapped ? command : bare)) return false;
        return !(s === 'delete' && !wrapped && freeDelete(plain, cwd));
    }) || null;
}

function preanswerStop(data, command, cwd) {
    const hit = preanswerHit(data, command, cwd);
    if (!hit) return null;
    if (Number.isFinite(data && data.leavingAt)) {
        return QUEUE_PREFIX + ' — `' + hit + '` (' + HARD_STOPS[hit].says + ') did not run; it is on the list the user '
            + 'is shown when they are back. Skip this step, carry on with the work that does not need it, and name it '
            + 'under 還剩什麼 in your handoff.';
    }
    return STOP_PREFIX + ' (task.js preanswer), so `' + hit + '` waits for a person — '
        + HARD_STOPS[hit].says + '. Approve it if you are here; if not, it waits until you are.';
}
```

In `lib/guard.js`, in the `module.exports` line (lib/guard.js:467), add `QUEUE_PREFIX, headAt` after `STOP_PREFIX`.

4. Run it and watch it pass, then the neighbour that pins the old kinds.

```
node --test tests/guard-split.test.js tests/guard-preanswer.test.js
```

5. Commit: `feat: hard stops split by what git can give back; agent worktrees and scratch delete freely`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

## Task 2: lib/registry.js — `stopped` is a list

**Files:**
- Modify: `lib/registry.js` — `setStopped` appends, new `stoppedOf`, `stoppedLine`, `STOPPED_LIST_MAX`
- Test: `tests/away-leave.test.js`

**Interfaces:**
- Consumes: none
- Produces: `setStopped(projectRoot, sessionId, kind, command, extra?) → boolean`, `extra` = `{ why?, cwd?, head?, queued? }`; `stoppedOf(data) → Array<{kind, command, at, why?, cwd?, head?, queued?}>` (an old single object reads as one entry); `stoppedLine(command, count) → string` (cut to `STOPPED_MAX`, ` (+N)` when more wait); `STOPPED_LIST_MAX = 20`.

1. Write the failing test.

In `tests/away-leave.test.js`, replace the test `setStopped records the kind, the command cut to STOPPED_MAX, and when` (tests/away-leave.test.js:54-63) with:

```js
test('setStopped appends kind, the whole command, why, cwd, head and when', () => {
  const root = project();
  const long = 'git push origin ' + 'x'.repeat(200);
  assert.equal(registry.setStopped(root, SID, 'push', long, { why: 'push the branch', cwd: 'F:/p', head: 'abc1234', queued: true }), true);
  const [s] = registry.stoppedOf(read(root));
  assert.equal(s.kind, 'push');
  assert.equal(s.command, long);
  assert.equal(s.why, 'push the branch');
  assert.equal(s.cwd, 'F:/p');
  assert.equal(s.head, 'abc1234');
  assert.equal(s.queued, true);
  assert.ok(Number.isFinite(s.at));
});

test('the same command from the same place is one entry, the newest; the list keeps the last STOPPED_LIST_MAX', () => {
  const root = project();
  registry.setStopped(root, SID, 'push', 'git push', { cwd: 'F:/p' });
  registry.setStopped(root, SID, 'delete', 'rm a', { cwd: 'F:/p' });
  registry.setStopped(root, SID, 'push', 'git push', { cwd: 'F:/p' });
  assert.deepEqual(registry.stoppedOf(read(root)).map((e) => e.command), ['rm a', 'git push']);
  for (let i = 0; i < registry.STOPPED_LIST_MAX + 5; i++) registry.setStopped(root, SID, 'delete', 'rm f' + i);
  const list = registry.stoppedOf(read(root));
  assert.equal(list.length, registry.STOPPED_LIST_MAX);
  assert.equal(list[list.length - 1].command, 'rm f' + (registry.STOPPED_LIST_MAX + 4));
});

test('an older record holding one object reads as one entry; stoppedLine cuts and counts', () => {
  assert.deepEqual(registry.stoppedOf({ stopped: { kind: 'merge', command: 'git merge', at: 3 } }).map((e) => e.kind), ['merge']);
  assert.deepEqual(registry.stoppedOf({}), []);
  assert.deepEqual(registry.stoppedOf({ stopped: [{ kind: 1 }] }), []);
  assert.equal(registry.stoppedLine('git push', 1), 'git push');
  assert.equal(registry.stoppedLine('git push', 3), 'git push (+2)');
  assert.equal(registry.stoppedLine('x'.repeat(300), 1).length, registry.STOPPED_MAX);
});
```

2. Run it and watch it fail.

```
node --test tests/away-leave.test.js
```

3. Write the implementation.

In `lib/registry.js`, replace `setStopped` and the comment above it (lib/registry.js:788-797) with:

```js
// hooks/guard.js stopped a pre-answered task's hard stop: asked while the user
// is here, refused and queued while they are away
// (docs/03-decisions/2026-11-06-away-queue.md). A list, newest last: the same
// command from the same cwd is one entry, moved to the end; the last
// STOPPED_LIST_MAX are kept. The command is kept whole for the script
// lib/queued.js writes, up to STOPPED_COMMAND_MAX; screens cut it with
// stoppedLine. `why` is the agent's own tool description. clearAway takes it.
const STOPPED_MAX = 120;
const STOPPED_LIST_MAX = 20;
const STOPPED_COMMAND_MAX = 4000;

function stoppedOf(data) {
    const s = data && data.stopped;
    const list = Array.isArray(s) ? s : isRecord(s) ? [s] : [];
    return list.filter((e) => isRecord(e) && typeof e.kind === 'string' && typeof e.command === 'string');
}

function stoppedLine(command, count) {
    return trim(command, STOPPED_MAX) + (count > 1 ? ' (+' + (count - 1) + ')' : '');
}

function setStopped(projectRoot, sessionId, kind, command, extra) {
    const more = isRecord(extra) ? extra : {};
    return update(projectRoot, sessionId, (data) => {
        const entry = { kind: String(kind), command: String(command == null ? '' : command).slice(0, STOPPED_COMMAND_MAX), at: Date.now() };
        if (typeof more.why === 'string' && more.why.trim()) entry.why = trim(more.why, STOPPED_MAX);
        if (typeof more.cwd === 'string' && more.cwd) entry.cwd = more.cwd;
        if (typeof more.head === 'string' && more.head) entry.head = more.head;
        if (more.queued === true) entry.queued = true;
        const list = stoppedOf(data).filter((e) => !(e.command === entry.command && (e.cwd || '') === (entry.cwd || '')));
        list.push(entry);
        data.stopped = list.slice(-STOPPED_LIST_MAX);
        return true;
    });
}
```

In `lib/registry.js`, in `module.exports` (lib/registry.js:1112), add `stoppedOf, stoppedLine, STOPPED_LIST_MAX,` beside the existing `setStopped` and `STOPPED_MAX` entries.

4. Run it and watch it pass.

```
node --test tests/away-leave.test.js
```

5. Commit: `feat: stopped is a list, with the agent's description, cwd and HEAD per entry`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

## Task 3: hooks/guard.js — refuse and queue while the user is away

**Files:**
- Modify: `hooks/guard.js` — the shell block's hard-stop path (hooks/guard.js:126-164)
- Modify: `hooks/mod.ts` — the comment above `personDecides` (hooks/mod.ts:24-27)
- Test: `tests/away-queue.test.js`

**Interfaces:**
- Consumes: `preanswerHit(data, command, cwd)`, `preanswerStop(data, command, cwd)`, `headAt(cwd)`, `QUEUE_PREFIX` (Task 1); `setStopped(root, sid, kind, command, extra)`, `stoppedOf(data)` (Task 2)
- Produces: the hook's output `{ hookSpecificOutput: { permissionDecision: 'deny', permissionDecisionReason: <QUEUE_PREFIX…> } }` while `leavingAt` is set; `stopped` entries with `queued: true`.

1. Write the failing test.

In `tests/away-queue.test.js`:

```js
'use strict';

// docs/03-decisions/2026-11-06-away-queue.md: while the user is away a hard
// stop is refused and queued with the agent's description; while they are
// here it still asks.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');
const { QUEUE_PREFIX } = require('../lib/guard.js');

const GUARD = path.join(__dirname, '..', 'hooks', 'guard.js');
const MINE = 'aaaaaaaa-0000-4000-8000-0000000000b7';
const PRE = { preanswer: { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 } };

function seed(over) {
    // design, not build: a controlled stage refuses the controller's rm before
    // the hard stop is reached, which is another rule's test.
    const root = tmp('fankeel-away-queue-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'design', active: true, started: '2026-09-19T09:30:12.345Z',
        updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
    }, PRE, over)) + '\n');
    return root;
}

function shell(root, command, description) {
    const out = execFileSync(process.execPath, [GUARD], {
        input: JSON.stringify({ session_id: MINE, cwd: root, tool_name: 'Bash', tool_input: { command, description } }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    }).trim();
    return out ? JSON.parse(out).hookSpecificOutput : {};
}

test('away: a hard stop is denied with the queue reason and listed once, with its description and cwd', () => {
    const root = seed({ leavingAt: Date.now() });
    const out = shell(root, 'git push origin main', 'push main to origin');
    assert.equal(out.permissionDecision, 'deny');
    assert.ok(out.permissionDecisionReason.startsWith(QUEUE_PREFIX));
    shell(root, 'git push origin main', 'push main to origin');
    const list = registry.stoppedOf(registry.readSession(root, MINE));
    assert.equal(list.length, 1);
    assert.equal(list[0].kind, 'push');
    assert.equal(list[0].why, 'push main to origin');
    assert.equal(list[0].cwd, root);
    assert.equal(list[0].queued, true);
});

test('here: with a pre-answer and no leavingAt it still asks, and the entry is not marked queued', () => {
    const root = seed({});
    const out = shell(root, 'git push origin main', 'push main');
    assert.equal(out.permissionDecision, 'ask');
    const [entry] = registry.stoppedOf(registry.readSession(root, MINE));
    assert.equal(entry.queued, undefined);
});

test('away: a commit chained to a push goes through the commit scan and still comes out a queued deny', () => {
    const root = seed({ leavingAt: Date.now() });
    const out = shell(root, 'git commit -q -m x && git push origin main', 'commit and push');
    assert.equal(out.permissionDecision, 'deny');
    assert.ok(out.permissionDecisionReason.startsWith(QUEUE_PREFIX));
    assert.equal(registry.stoppedOf(registry.readSession(root, MINE))[0].queued, true);
});

test('away: ordinary work and a free delete pass untouched and queue nothing', () => {
    const root = seed({ leavingAt: Date.now() });
    assert.deepEqual(shell(root, 'git status', 'status'), {});
    assert.deepEqual(shell(root, 'rm -rf .fankeel/tmp/x', 'drop scratch'), {});
    assert.deepEqual(registry.stoppedOf(registry.readSession(root, MINE)), []);
});
```

2. Run it and watch it fail.

```
node --test tests/away-queue.test.js
```

3. Write the implementation.

In `hooks/guard.js`, in the line that destructures the lib/guard.js names (hooks/guard.js:17), add `headAt`.

In `hooks/guard.js`, replace the two calls in the `try` at hooks/guard.js:136-139 so they pass the payload's cwd:

```js
        try {
            hit = preanswerHit(mine, command, payload.cwd);
            stop = hit ? preanswerStop(mine, command, payload.cwd) : null;
        } catch (e) { /* housekeeping: the command goes to the user's own rules */ }
```

In `hooks/guard.js`, give `emitCommit` the decision its merged verdict carries. Replace its signature line (hooks/guard.js:52) with:

```js
function emitCommit(root, mine, payload, stop, decision = 'ask') {
```

In `hooks/guard.js`, inside `emitCommit`, replace the line that merges the pre-answer ask into a warn-mode verdict (hooks/guard.js:67) with:

```js
    if (stop && !verdict.permissionDecision) verdict = Object.assign({}, verdict, { permissionDecision: decision, permissionDecisionReason: stop });
```

In `hooks/guard.js`, replace the block from the `away-entrance` comment to the `return;` that closes the shell branch (hooks/guard.js:154-165) with:

```js
        // docs/03-decisions/2026-11-05-away-entrance.md: what this task waits
        // for, read by the band, the Pane and the phone. Written after the ask
        // is out; a write that fails costs the summary, never the ask.
        // A denying scan verdict replaces the ask, so nothing is waiting then.
        // docs/03-decisions/2026-11-06-away-queue.md: while the user is away the
        // stop is a deny, and the entry is queued for the list they are shown
        // when back (hooks/inject.js); the scan's own deny still wins.
        const input = payload.tool_input || {};
        const away = Boolean(stop) && Number.isFinite(mine.leavingAt);
        const decision = away ? 'deny' : 'ask';
        const emitted = emitCommit(root, mine, payload, stop, decision);
        if (!emitted && stop) {
            process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: decision, permissionDecisionReason: stop } }));
        }
        if (hit && (!emitted || emitted === 'ask')) {
            const extra = away
                ? { why: input.description, cwd: payload.cwd, head: payload.cwd ? headAt(payload.cwd) : null, queued: true }
                : { why: input.description, cwd: payload.cwd };
            try { registry.setStopped(root, payload.session_id, hit, command, extra); } catch (e) { /* housekeeping */ }
        }
        return;
```

`emitCommit` still returns `'ask'` when the stop's reason became the output, whatever the decision; the name stays, its meaning is "the stop went out".

In `hooks/mod.ts`, replace the comment above `personDecides` (hooks/mod.ts:24-27) with:

```ts
// A dispatch-gate ask and a pre-answered hard stop's ask are the person's to
// answer, never the auto-mode classifier's (CC 2.1.304 decider "person"): the
// engine waits for that person — on 2026-11-04 a verify agent sat 40 minutes on
// a git push. While the user is away hooks/guard.js denies a hard stop instead
// and queues it (docs/03-decisions/2026-11-06-away-queue.md), so no such ask
// reaches here then. Every other verdict passes as it came.
```

4. Run it and watch it pass, with the two neighbours that drive this hook.

```
node --test tests/away-queue.test.js tests/guard-preanswer.test.js tests/mod-decider.test.js
```

5. Commit: `feat: a hard stop while the user is away is refused and queued, not left waiting`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

## Task 4: lib/queued.js and hooks/inject.js — the list goes to the user when they are back

**Files:**
- Modify: `lib/queued.js` — new: `queuedOf`, `queuedScript`, `queuedLine`
- Modify: `hooks/inject.js` — write `queued.sh` and add the line before `clearAway`
- Read: `lib/registry.js` — `stoppedOf` from Task 2
- Read: `lib/handoff.js` — `dirFor(root, data)`
- Read: `lib/guard.js` — `headAt` from Task 1
- Test: `tests/queued.test.js`

**Interfaces:**
- Consumes: `stoppedOf(data)` (Task 2), `headAt(cwd)` (Task 1), `dirFor(root, data)` (lib/handoff.js:44)
- Produces: `queuedOf(data) → entries with queued === true`; `queuedScript(entries, headOf) → string`; `queuedLine(count, file) → string` starting `fankeel: while the user was away`.

1. Write the failing test.

In `tests/queued.test.js`:

```js
'use strict';

// docs/03-decisions/2026-11-06-away-queue.md: what was queued while the user
// was away is written out as a script with every command commented, and the
// user's next prompt tells the controller to go through it with them.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');
const { queuedOf, queuedScript, queuedLine } = require('../lib/queued.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'inject.js');
const MINE = 'aaaaaaaa-0000-4000-8000-0000000000c3';
const ENTRY = { kind: 'delete', command: 'git clean -fd\necho done', why: 'drop build output', cwd: 'F:/p', head: 'abc1234', queued: true, at: Date.UTC(2026, 10, 6, 3, 12) };

test('queuedOf keeps only what was queued', () => {
    assert.deepEqual(queuedOf({ stopped: [ENTRY, { kind: 'push', command: 'git push', at: 1 }] }).map((e) => e.kind), ['delete']);
});

test('the script comments every command, says why, where, and when HEAD moved', () => {
    const text = queuedScript([ENTRY], () => 'def5678');
    assert.match(text, /^#!\/usr\/bin\/env bash/);
    assert.match(text, /# 1\. .* · delete · drop build output/);
    assert.match(text, /#    cwd: F:\/p   HEAD then abc1234, now def5678 — check before running/);
    assert.match(text, /# cd "F:\/p" && git clean -fd\n# echo done/);
    const two = [ENTRY, Object.assign({}, ENTRY, { command: 'git stash drop' })];
    assert.equal((queuedScript(two, () => null).match(/^# \d+\. /gm) || []).length, two.length, 'one numbered item per queued entry');
    assert.ok(text.split('\n').every((l) => l === '' || l.startsWith('#')), 'nothing runs as written');
    assert.doesNotMatch(queuedScript([ENTRY], () => 'abc1234'), /check before running/);
});

test('the line names the count and the file and asks for a multiSelect', () => {
    const line = queuedLine(2, 'F:/p/.fankeel/build/task-x/queued.sh');
    assert.match(line, /^fankeel: while the user was away, 2 hard-stop/);
    assert.match(line, /queued\.sh/);
    assert.match(line, /multiSelect/);
});

test('the user back: inject writes queued.sh, adds the line, then clears the list', () => {
    const root = tmp('fankeel-queued-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify({
        task: 't', stage: 'build', active: true, started: '2026-11-06T03:00:00.000Z', updated: new Date().toISOString(),
        leavingAt: Date.now() - 60e3, stopped: [Object.assign({}, ENTRY, { cwd: root, head: null })],
    }) + '\n');
    const out = execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify({ session_id: MINE, cwd: root, prompt: 'I am back' }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-'), FANKEEL_SERVE: 'off' }),
    });
    const extra = JSON.parse(out).hookSpecificOutput.additionalContext;
    assert.match(extra, /fankeel: while the user was away, 1 hard-stop/);
    const script = path.join(root, '.fankeel', 'build', 'task-20261106T030000', 'queued.sh');
    assert.match(fs.readFileSync(script, 'utf8'), /drop build output/);
    assert.deepEqual(registry.stoppedOf(registry.readSession(root, MINE)), []);
});

test('a task notification is not the user: nothing is written or said', () => {
    const root = tmp('fankeel-queued-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify({
        task: 't', stage: 'build', active: true, started: '2026-11-06T03:00:00.000Z', updated: new Date().toISOString(),
        leavingAt: Date.now() - 60e3, stopped: [ENTRY],
    }) + '\n');
    const out = execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify({ session_id: MINE, cwd: root, prompt: '<task-notification>x</task-notification>' }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-'), FANKEEL_SERVE: 'off' }),
    });
    assert.doesNotMatch(JSON.parse(out).hookSpecificOutput.additionalContext, /while the user was away/);
    assert.equal(registry.stoppedOf(registry.readSession(root, MINE)).length, 1);
});
```

2. Run it and watch it fail.

```
node --test tests/queued.test.js
```

3. Write the implementation.

In `lib/queued.js`:

```js
'use strict';

// docs/03-decisions/2026-11-06-away-queue.md: what hooks/guard.js refused while
// the user was away, written out for them as a script with every command
// commented, and the line that asks the controller to go through it with them.
// hooks/inject.js writes both on the user's next real prompt, before clearAway.

const { stoppedOf } = require('./registry.js');

const queuedOf = (data) => stoppedOf(data).filter((e) => e.queued === true);

function stamp(at) {
    const d = new Date(at);
    const p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}

// headOf(cwd) is the short HEAD there now, or null: a HEAD that moved since the
// command was queued is named beside it.
function queuedScript(entries, headOf) {
    const out = [
        '#!/usr/bin/env bash',
        '# fankeel — ' + entries.length + ' command(s) queued while you were away. Every one is commented out:',
        '# read it, take the # off the ones to run, then run this file.',
        '',
    ];
    entries.forEach((e, i) => {
        out.push('# ' + (i + 1) + '. ' + stamp(e.at) + ' · ' + e.kind + ' · ' + (e.why || '(no description)'));
        if (e.cwd) {
            const now = e.head ? headOf(e.cwd) : null;
            const moved = now && now !== e.head ? ', now ' + now + ' — check before running' : '';
            out.push('#    cwd: ' + e.cwd + (e.head ? '   HEAD then ' + e.head + moved : ''));
        }
        String(e.command).split('\n').forEach((line, j) => {
            out.push('# ' + (j === 0 && e.cwd ? 'cd ' + JSON.stringify(e.cwd) + ' && ' : '') + line);
        });
        out.push('');
    });
    return out.join('\n');
}

function queuedLine(count, file) {
    return 'fankeel: while the user was away, ' + count + ' hard-stop command(s) were queued and not run; every one is in '
        + file + ', commented out. Before anything else, show the user each one\'s why and command, ask with '
        + 'AskUserQuestion (multiSelect) which to run, and run only those, each from its cwd.';
}

module.exports = { queuedOf, queuedScript, queuedLine };
```

In `hooks/inject.js`, change the handoff require (hooks/inject.js:19) and the guard require (hooks/inject.js:25), and add one require after them:

```js
const { checkoutFor, dirFor } = require('../lib/handoff.js');
const { guardMode, sharedWith, headAt } = require('../lib/guard.js');
const { queuedOf, queuedScript, queuedLine } = require('../lib/queued.js');
```

In `hooks/inject.js`, after the `BACK` constant (hooks/inject.js:273), add:

```js
    // docs/03-decisions/2026-11-06-away-queue.md: the user is back, and what was
    // queued while they were away goes to them before clearAway below forgets
    // it. A failed write costs the script and the line, never the injection.
    let queued = '';
    if (!notice) {
        try {
            const list = queuedOf(mine);
            const dir = list.length ? dirFor(root, mine) : null;
            if (dir) {
                const file = path.join(dir, 'queued.sh').replace(/\\/g, '/');
                fs.mkdirSync(dir, { recursive: true });
                fs.writeFileSync(file, queuedScript(list, headAt) + '\n');
                queued = '\n' + queuedLine(list.length, file);
            }
        } catch (e) { /* housekeeping */ }
    }
```

In `hooks/inject.js`, in the `additionalContext:` line (hooks/inject.js:291), append `+ queued` after `(back ? '\n' + BACK : '')`.

4. Run it and watch it pass, with the inject suite it shares a hook with.

```
node --test tests/queued.test.js tests/inject.test.js tests/away-leave.test.js
```

5. Commit: `feat: the user's first prompt back writes queued.sh and asks which queued commands to run`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

## Task 5: lib/mobile.js and lib/station.js — the newest stop and how many wait

**Files:**
- Modify: `lib/mobile.js` — `awayOf` (lib/mobile.js:68-74)
- Modify: `lib/station.js:620-660` — the `stopped:` field (lib/station.js:640)
- Read: `lib/registry.js` — `stoppedOf`, `stoppedLine` from Task 2
- Test: `tests/stopped-view.test.js`

**Interfaces:**
- Consumes: `stoppedOf(data)`, `stoppedLine(command, count)` (Task 2)
- Produces: `awayOf(s, now).stopped` and the station row's `stopped` stay `{ kind, command } | null`; `command` is now `stoppedLine(newest.command, list.length)`.

1. Write the failing test.

In `tests/stopped-view.test.js`:

```js
'use strict';

// docs/03-decisions/2026-11-06-away-queue.md: the phone card and the station
// row draw the newest stop and how many more wait, from the list or from an
// older record's single object.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const NOW = Date.UTC(2026, 10, 6, 4, 0);
const LIST = [{ kind: 'delete', command: 'git clean -fd', at: NOW - 2000 }, { kind: 'push', command: 'git push origin main', at: NOW - 1000 }];

test('mobile.js and station.js read stopped through stoppedOf and stoppedLine', () => {
    for (const file of ['mobile.js', 'station.js']) {
        const src = fs.readFileSync(path.join(__dirname, '..', 'lib', file), 'utf8');
        assert.match(src, /registry\.stoppedOf\(/, file);
        assert.match(src, /registry\.stoppedLine\(/, file);
        assert.doesNotMatch(src, /\.stopped\.kind/, file);
    }
});

test('the newest stop, with (+N) for the rest; an older single object reads the same', () => {
    const registry = require('../lib/registry.js');
    const newest = (data) => {
        const list = registry.stoppedOf(data);
        const last = list[list.length - 1];
        return last ? { kind: last.kind, command: registry.stoppedLine(last.command, list.length) } : null;
    };
    assert.deepEqual(newest({ stopped: LIST }), { kind: 'push', command: 'git push origin main (+1)' });
    assert.deepEqual(newest({ stopped: LIST[0] }), { kind: 'delete', command: 'git clean -fd' });
    assert.equal(newest({}), null);
});
```

2. Run it and watch it fail.

```
node --test tests/stopped-view.test.js
```

3. Write the implementation.

In `lib/mobile.js`, inside `awayOf`, replace the `const st = …` line (lib/mobile.js:72) with:

```js
    const list = registry.stoppedOf(s);
    const last = list[list.length - 1];
    const st = last ? { kind: last.kind, command: registry.stoppedLine(last.command, list.length) } : null;
```

In `lib/station.js`, replace the `stopped:` line (lib/station.js:640) with:

```js
                stopped: (() => { const list = registry.stoppedOf(data); const last = list[list.length - 1]; return last ? { kind: last.kind, command: registry.stoppedLine(last.command, list.length) } : null; })(),
```

4. Run it and watch it pass, with the two suites that render these fields.

```
node --test tests/stopped-view.test.js tests/mobile-away.test.js tests/mobile-model.test.js
```

5. Commit: `feat: phone and station draw the newest queued stop with how many wait`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

## Task 6: hooks/pane-band.ts and hooks/pane-status.ts — the same for the band and the Pane

**Files:**
- Modify: `hooks/pane-band.ts` — new exported `lastStopped`; `awaySegs` uses it (hooks/pane-band.ts:106-118)
- Modify: `hooks/pane-status.ts` — `awayBlock` uses it (hooks/pane-status.ts:452-462)
- Test: `tests/pane-stopped.test.js`

**Interfaces:**
- Consumes: none (mod files cannot require `lib/`; the shape is written again here)
- Produces: `lastStopped(v: unknown) → { kind?: unknown, command?: unknown, more: number } | null`, exported from `hooks/pane-band.ts`.

1. Write the failing test.

In `tests/pane-stopped.test.js`:

```js
'use strict';

// docs/03-decisions/2026-11-06-away-queue.md: the band and the Pane draw the
// newest entry of `stopped`, now a list, with +N for the rest.

const test = require('node:test');
const assert = require('node:assert/strict');

const NOW = Date.UTC(2026, 10, 6, 4, 0);
const LIST = [{ kind: 'delete', command: 'git clean -fd', at: NOW - 2000 }, { kind: 'push', command: 'git push origin main', at: NOW - 1000 }];

test('lastStopped: newest of a list, an older single object, nothing', async () => {
    const { lastStopped } = await import('../hooks/pane-band.ts');
    assert.deepEqual(lastStopped(LIST), Object.assign({}, LIST[1], { more: 1 }));
    assert.deepEqual(lastStopped(LIST[0]), Object.assign({}, LIST[0], { more: 0 }));
    assert.equal(lastStopped(undefined), null);
    assert.equal(lastStopped([]), null);
});

test('the band and the Pane say +1 beside the newest stop', async () => {
    const { awaySegs } = await import('../hooks/pane-band.ts');
    const { awayBlock } = await import('../hooks/pane-status.ts');
    const entry = { leavingAt: NOW - 7 * 60000, preanswered: {}, stopped: LIST };
    const band = awaySegs(entry, NOW, 'en').map((s) => s.text).join(' ');
    assert.match(band, /stopped at push: git push origin main \+1/);
    const pane = awayBlock(entry, 80, NOW, 'en').map((r) => JSON.stringify(r)).join('\n');
    assert.match(pane, /stopped at push: git push origin main \+1/);
});
```

2. Run it and watch it fail.

```
node --test tests/pane-stopped.test.js
```

3. Write the implementation.

In `hooks/pane-band.ts`, above `const STOPPED_COLS = 40` (hooks/pane-band.ts:106), add:

```ts
// docs/03-decisions/2026-11-06-away-queue.md: `stopped` is a list now, an older
// record one object; the newest is drawn, with how many more wait behind it.
// lib/registry.js stoppedOf is the same shape — the mod cannot require it.
export function lastStopped(v: unknown): { kind?: unknown; command?: unknown; more: number } | null {
  const list = Array.isArray(v) ? v : v && typeof v === 'object' ? [v] : []
  const last = list[list.length - 1]
  return last && typeof last === 'object' ? { ...(last as { kind?: unknown; command?: unknown }), more: list.length - 1 } : null
}
```

In `hooks/pane-band.ts`, inside `awaySegs`, replace the `const stopped = …` line and the `if (stopped …)` block (hooks/pane-band.ts:111-117) with:

```ts
  const stopped = lastStopped(entry.stopped)
  const segs: Seg[] = [{ text: say(lang, 'band.away', { n: minutes(now - since) }), backgroundColor: GUARD, color: INK, bold: true, gap: 2 }]
  if (marks.length) segs.push({ text: say(lang, 'band.passed', { s: marks.join(' ') }), color: GUARD, gap: 1 })
  if (stopped && typeof stopped.kind === 'string') {
    const c = [...String(stopped.command ?? '')].slice(0, STOPPED_COLS).join('') + (stopped.more > 0 ? ` +${stopped.more}` : '')
    segs.push({ text: say(lang, 'band.stopped', { k: stopped.kind, c }), color: FLAG, bold: true, gap: 1 })
  }
```

In `hooks/pane-status.ts`, change the pane-band import line (hooks/pane-status.ts:6) to:

```ts
import { WHERE, FLAG, GUARD, TODO, claimsOf, lastStopped } from './pane-band.ts'
```

In `hooks/pane-status.ts`, inside `awayBlock`, replace `const stopped = record(entry.stopped)` and the `if (typeof stopped.kind …)` line (hooks/pane-status.ts:457-460) with:

```ts
  const stopped = lastStopped(entry.stopped)
  const rows: Row[] = [row('away', title('away', say(lang, 'status.away', { n: mins(now - since) })))]
  rows.push(row('away', { text: cut(`· ${say(lang, 'status.passed', { s: marks.length ? marks.join(' ') : '—' })}`, inner) }))
  if (stopped && typeof stopped.kind === 'string') rows.push(row('away', { text: cut(`· ${say(lang, 'status.stopped', { k: stopped.kind, c: String(stopped.command ?? '') + (stopped.more > 0 ? ` +${stopped.more}` : '') })}`, inner), color: FLAG, bold: true }))
```

4. Run it and watch it pass, with the two suites that pin the old single-object rows.

```
node --test tests/pane-stopped.test.js tests/pane-band.test.js tests/pane-status.test.js
```

5. Commit: `feat: band and Pane draw the newest queued stop with +N`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

## Task 7: the decision — 2026-11-06 away queue

**Files:**
- Modify: `docs/03-decisions/2026-11-06-away-queue.md` — new decision page
- Modify: `docs/README.md` — the page in the decisions table and the list, like 2026-11-05-away-entrance.md
- Test: `tests/away-queue-decision.test.js`

**Interfaces:**
- Consumes: none
- Produces: `docs/03-decisions/2026-11-06-away-queue.md`, `status: decision`.

1. Write the failing test.

In `tests/away-queue-decision.test.js`:

```js
'use strict';
// docs/03-decisions/2026-11-06-away-queue.md exists in the decision shape, names
// what it revises, and is indexed twice.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const DOCS = path.join(__dirname, '..', 'docs');
const PAGE = path.join(DOCS, '03-decisions', '2026-11-06-away-queue.md');

test('the decision page opens with one sentence, carries the three headings and names what it revises', () => {
    const text = fs.readFileSync(PAGE, 'utf8');
    assert.match(text, /^---\nstatus: decision\nlast_verified: 2026-11-06\n---/);
    assert.match(text, /\n一句話：/);
    for (const h of ['## 決定', '## 為什麼', '## 放棄了什麼']) assert.ok(text.includes('\n' + h + '\n'), h);
    for (const w of ['2026-11-03-preanswered-gate.md', '2026-11-05-away-entrance.md', 'queued.sh', 'description', 'leavingAt', 'deny']) assert.ok(text.includes(w), w);
});

test('the index names it twice: the table and the list', () => {
    const index = fs.readFileSync(path.join(DOCS, 'README.md'), 'utf8');
    assert.equal((index.match(/03-decisions\/2026-11-06-away-queue\.md/g) || []).length, 2);
});
```

2. Run it and watch it fail.

```
node --test tests/away-queue-decision.test.js
```

3. Write the implementation.

In `docs/03-decisions/2026-11-06-away-queue.md`:

```md
---
status: decision
last_verified: 2026-11-06
---

# 人不在時硬停改排隊（11-06）

一句話：`leavingAt` 有值時，預答 task 的硬停不再 `ask` 一個不在的人，而是 `deny` 並記進 `stopped` 清單（附 agent 自己的 `description`、`cwd` 與 HEAD），工作繼續；使用者回來的第一句話寫出 `queued.sh`（每條都註解掉），controller 列給使用者多選要跑哪幾條。agent 自己的 worktree 內的刪除與刪 fankeel 暫存不再是硬停。

修訂 [2026-11-03 先問完、剩下自己跑](2026-11-03-preanswered-gate.md) 的「硬停等人」（:8、:17）與 [2026-11-05 人離開的一個入口](2026-11-05-away-entrance.md) 的「`stopped = { kind, command, at }`」（:18）。來由在 docs/90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md 與 task-20261105T221424 的 design 紀錄。

## 決定

- `lib/guard.js` `preanswerStop(data, command, cwd)`：`leavingAt` 是數字時回 `QUEUE_PREFIX` 開頭的 reason；人在場（只有預答）照舊回 `STOP_PREFIX` 的 ask。`hooks/guard.js` 對前者發 `deny`。
- `stopped` 是清單，最新的在最後，最多 20 條；同一條指令同一個 `cwd` 只留最新一條；每條 `{kind, command, why, cwd, head, at, queued}`，`why` 取 Bash／PowerShell 工具輸入的 `description`。舊的單一物件讀成一條（`stoppedOf`）。
- 使用者下一句真話（`hooks/inject.js`，`clearAway` 之前）：有 `queued` 的條目就寫 `.fankeel/build/task-<started>/queued.sh`，每條都註解掉，附時間、kind、why、cwd，HEAD 已移動的那條標「check before running」；並注入一行要 controller 列出每條、用 AskUserQuestion 多選、只跑選到的。這時人在場，硬停照常 ask。
- delete 類細分：新增 `git clean`、`git checkout -- <path>`／`git checkout .`、`git restore`（`--staged` 除外）、`git stash drop|clear`、`git worktree remove -f|--force`、`git reset <旗標> --hard`。放行：`cwd`（或指令開頭 `cd` 的目錄）是 `.claude/worktrees/agent-*` 或 `.fankeel/worktrees/<id8>`，且指令沒有 `..`、變數、或 worktree 外的絕對路徑（fankeel 暫存與 `.fankeel/build/` 的讀取除外）；任何地方的 `rm` 只刪暫存（`.fankeel/build`、`.fankeel/tmp`、`$TMP`、`/tmp`、Windows temp）。heredoc 內文先遮掉再比對，餵給 shell 的 heredoc 不遮。
- `git rm`、`git branch -d/-D`、所有 `git push`、merge、launch 照樣是硬停：使用者在 design 決定不放行。

## 為什麼

- 2026-11-04 夜 verify agent 因 git push 停了 40 分鐘：`ask` 交給 `decider: 'person'` 是等人，不是拒絕；人不在時整條線停住。
- 30 個 session（10-29～11-05，22,307 次 shell 呼叫）若全程預答，delete 會攔 632 次：464 次是 implementer 在自己的 worktree `git reset --hard` 歸零，48 次刪暫存，28 次是 heredoc 內文誤判；真正在主 checkout 刪東西的約 92 次。不細分，人一離開 build 幾乎每個 task 都會卡。
- `description` 是 agent 每次呼叫 shell 本來就寫的，拿它當「這條在做什麼」不必多一個步驟。

## 放棄了什麼

- 用 `git ls-files` 判定 tracked 讓 `git rm` 放行：使用者不放行 `git rm`，就不需要。
- push 到 `fk/*` 放行：實測只有使用者自己叫過 push，且這個專案 `land.push` 是 false。
- launch 只開本機頁時放行：人不在，開了也沒人看；排隊後回來再開。
- 回來時自動執行選到的指令：仍由 controller 在人在場時逐條跑，硬停照常 ask。

## 還沒驗的

- agent 收到排隊的 deny 後，在真實的 stage agent 裡是否繼續做別的事而不是停掉整站：只有 reason 文字引導。
```

In `docs/README.md`, find the two places `03-decisions/2026-11-05-away-entrance.md` appears (the decisions table row and the list item) and add a row and an item for `03-decisions/2026-11-06-away-queue.md` directly after each, in the same shape, titled 「人不在時硬停改排隊（11-06）」.

4. Run it and watch it pass, with the two pages' existing shape tests.

```
node --test tests/away-queue-decision.test.js tests/away-decision.test.js tests/away-docs.test.js
```

5. Commit: `docs: decision — hard stops queue while the user is away, deletions split by reversibility`.

**Dispatch:** implementer, sonnet — the plan carries the text; transcription plus tests.

## Task 8: the 11-03 and 11-05 decisions point at the 11-06 page

**Files:**
- Modify: `docs/03-decisions/2026-11-05-away-entrance.md` — one line under 一句話 pointing at the new page
- Modify: `docs/03-decisions/2026-11-03-preanswered-gate.md` — one line under 一句話 pointing at the new page
- Test: `tests/away-queue-pointers.test.js`

**Consumes:** Task 7 — the 11-06 decision page exists.

1. Write the failing test, in new file `tests/away-queue-pointers.test.js`:

```js
'use strict';
// The two decisions the 11-06 away queue revises each point at it.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const DECISIONS = path.join(__dirname, '..', 'docs', '03-decisions');

for (const old of ['2026-11-03-preanswered-gate.md', '2026-11-05-away-entrance.md']) {
    test(`${old} points at the 11-06 away queue`, () => {
        assert.match(fs.readFileSync(path.join(DECISIONS, old), 'utf8'), /\(2026-11-06-away-queue\.md\)/);
    });
}
```

2. Run it and watch both fail: `node --test tests/away-queue-pointers.test.js`.

3. In `docs/03-decisions/2026-11-05-away-entrance.md`, after the 一句話 paragraph (line 8), add the line:

```md
硬停「等人」與 `stopped` 單一物件已由 [2026-11-06 人不在時硬停改排隊](2026-11-06-away-queue.md) 修訂。
```

In `docs/03-decisions/2026-11-03-preanswered-gate.md`, after the 一句話 paragraph (line 8), add the line:

```md
人離開時硬停不再「停下等人」：已由 [2026-11-06 人不在時硬停改排隊](2026-11-06-away-queue.md) 修訂為拒絕並排隊。
```

4. Run it and watch it pass, with the two pages' existing shape tests:

```
node --test tests/away-queue-pointers.test.js tests/away-decision.test.js tests/away-docs.test.js
```

5. Commit: `docs: 11-03 and 11-05 decisions point at the 11-06 away queue`.

**Dispatch:** implementer, sonnet — two one-line insertions plus a test.

## Coverage

| promise | task |
|---|---|
| `lib/guard.js` `preanswerStop(data, command)`：`leavingAt` 是數字時回排隊的 reason | Task 1 |
| `hooks/guard.js`：排隊時發 `permissionDecision: 'deny'`，否則照舊 `ask` | Task 3 |
| `lib/registry.js` `setStopped` 改成附加到清單 `stopped: [{kind, command, why, cwd, head, at}]` | Task 2 |
| 每一條排隊紀錄存 `{kind, command, why, cwd, at}`。`why` 取 Bash／PowerShell 工具輸入裡的 `description` | Task 3 |
| 使用者回來的第一句話（`hooks/inject.js`，在 `clearAway` 之前）：清單非空時，寫出 `.fankeel/build/task-<started>/queued.sh` | Task 4 |
| 排隊時記下的 HEAD 若和回來時不同，腳本在那條旁邊註明「排隊後 HEAD 已移動，先確認」。 | Task 4 |
| `hooks/mod.ts:24-27` 註解改正：ask 交給人是「等人」，不是「沒人就拒絕」；排隊走的是 deny，不經 decider。 | Task 3 |
| `lib/mobile.js`、`lib/station.js`、`hooks/pane-band.ts`、`hooks/pane-status.ts`：顯示最新一條，後面加 `+N` | Task 5, Task 6 |
| 產出物的檢查：band 和 /m 顯示的 `+N`、`queued.sh` 的條數，三者與 `stoppedOf` 的長度一致 | Task 5, Task 6 (`+N` = `stoppedOf` length − 1); Task 4 (`queued.sh` items = `queuedOf` length — while the user is away every entry is queued, so the two lengths agree then; an asked-while-present entry is on screen but never in the script) |
| `hooks/mod.ts:24-27` 註解改正 | Task 3 |
| 新增 `docs/03-decisions/2026-11-06-away-queue.md`，修訂 11-03 的 `:8,17` 與 11-05 的 `:8,18` | Task 7 (page, index); Task 8 (the line in each old page pointing at it) |
| agent worktree 內的刪除放行，只限指令沒碰到 worktree 外的路徑 | Task 1 |
| 刪 `.fankeel/build`、`.fankeel/tmp` 與暫存放行 | Task 1 |
| `git rm`、`git branch -d`、push 到 `fk/*` 不放行，照樣排隊 | Task 1 |
| 排隊的指令要留給使用者回來時查看，每條附上 agent 說明它是做什麼的，並給一份可以執行的腳本。launch 也走這條路。 | Task 4 |
| 把 `.fankeel/tmp/fkscan.js` 對同樣 30 個 session 重跑，delete 命中從 632 降到約 92 | struck — the scan is not in the repository and reads transcripts outside it; verify reruns it with each call's `cwd` and reports the figure |
