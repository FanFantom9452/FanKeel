---
status: current
task: task-20261126T085711
date: 2026-11-26
---

# TODO 全表盤點 11-26 — C guard Implementation Plan

**Goal:** a subagent's untimed whole-tree walk is refused with a message that names `timeout`, the same walk wrapped in `timeout <n>` or a PowerShell `Wait-Job -Timeout <n>` job runs, the stall watchdog kills an orphaned search past ten minutes with one log line, and the reader, implementer, verifier and render reviewer are told never to find a file from a root.
**Architecture:** `recursiveSearchReason` (`lib/guard.js:1397`) peels a leading `timeout <n>` off each segment and reads a line holding `Start-Job … | Wait-Job -Timeout <n>` as timed; a timed walk skips every walk rule (the pattern-span rule still binds), and an untimed find/grep/rg/du/dir /s/Get-ChildItem -Recurse over the repository top, a drive root, a home directory or `.claude/worktrees` is refused. `snap()` (`lib/stall.js:493`) reads one process listing for both its suspects and a new reaper, which kills a find/grep/rg/du whose parent is gone and that has lived `ORPHAN_MS`, through a `kill` probe a test replaces.
**Tech Stack:** Node >= 22.13 (`package.json:8`), `node:test`, no dependencies.
**Spec:** [2026-11-26-todo-patrol-design.md](2026-11-26-todo-patrol-design.md)
**Planned at:** eb7009bb5

## Global Constraints

- No dependency may be added: `package.json` has no `dependencies` key; Node's own modules only, `engines.node` `>=22.13` (`package.json:8`).
- `'use strict';` first line, 4-space indent, single quotes, `require('node:…')` for built-ins — as every file under `lib/` and `tests/`.
- `lib/` holds the logic as functions tested directly; nothing in `lib/` reaches into `scripts/` or `hooks/` (`.fankeel/map.md:62`).
- Every scratch directory in a test comes from `tests/tmp.js` (`.fankeel/map.md:89`); a stall test sets `process.env.CLAUDE_CONFIG_DIR = tmp(…)` before requiring `lib/stall.js` (`tests/stall-snap.test.js:13`).
- Every exported name must have an importer (`tests/source.test.js:144`): this group adds no export.
- `lib/guard.js` is 1513 lines, over `READ_CAP` 1500 (`lib/plantasks.js`): its `Modify:` names the span `1185-1513`, the search-scope block.
- A stall record keeps exactly its keys (`tests/stall-snap.test.js:18` `KEYS`): the reaper writes its own file, `reaped.log`, and adds no record field.
- The recursive-search refusal binds subagents only — `hooks/guard.js:190` asks `brainGitReason` only when `payload.agent_id` is set, for the tools in `SHELL_TOOLS` (`hooks/guard.js:36`: Bash, PowerShell, Monitor); `tests/guard-search-scope.test.js:115` keeps the main thread untouched.
- An implementer runs only its own test file (`node --test tests/<file>`); the parent runs `npm run test:fast` before committing the group.

## Risks

- `tests/guard-search-scope.test.js:68` (`rg foo .`), `:69` (`find . -name "*.js"`) and `:163` (`find . -name x`) assert the 2026-11-18 rule that a walk from the repository top runs; §3 refuses those untimed — Task 1 — its Step 1 rewrites the three cases (two to a `timeout 60` form, one to a start one directory down) and renames their tests, and Step 4 expects that file all green: every other assertion in it is a rule this task keeps. guard-20.md:31's 完成條件 still names `find . -name x` 放行, so guard-20's close note at land says guard-21 superseded that one case.
- The refusal binds subagents only, and stays that way: `hooks/guard.js:190` asks `brainGitReason` (and so `recursiveSearchReason`) only when `payload.agent_id` is set, so a main-session `find /` still runs untimed and only Task 2's reaper catches it once orphaned. The user picked 擋下加回收 knowing guard covers subagents only — Task 1 — `hooks/guard.js` is `Read:` only, and `tests/guard-search-scope.test.js:115-120`, `:174` and the last test of `tests/guard-search-time.test.js` keep asserting the main thread is untouched. guard-20.md:27's 「考慮讓主對話的 Bash 也套用」 closes as considered and declined.
- `tests/agents.test.js:115-116` reads the render reviewer's `## Tools` for `scripts/render.js` and `:139-140` the reader's `## Searching` for `same response` — Tasks 1 and 3 — each sentence is a new paragraph after the existing text of its section, so neither match moves; Task 1 Step 4 and Task 3 Step 3 run that file.
- A real process killed by a test: `snap()`'s default `kill` probe is `reap.kill` — Task 2 — every test in `tests/stall-orphan-search.test.js` passes a fake `kill`; Step 4 runs `tests/stall-snap.test.js` and `tests/stall-parent.test.js`, whose search rows are under ten minutes old (`tests/stall-parent.test.js:57`, `:68`), so they kill nothing.
- `shellSegments` and `subcommands` reading `Start-Job { … }` — Task 1 — the test for the PowerShell form asserts both the timed run and the untimed refusal, so a split that loses the walk shows as a pass where a refusal was expected.

## Task 1: Refuse an untimed whole-tree walk, naming `timeout`

**Files:**
- Modify: `lib/guard.js:1185-1513` — after `SEARCH_CD` (`:1395`) add `SHALLOW`, `TIMEOUT_LEAD`, `PS_TIMED`, `TIMED_HINT`, `RECURSE`, `walkOf`, `wideOf`, `untimed`; `recursiveSearchReason` (`:1397-1469`) peels the timeout, skips walk rules when timed, appends `TIMED_HINT` to its three walk refusals, and refuses the new wide walks
- Read: `hooks/guard.js` — `:190` calls `brainGitReason` for a subagent, `:36` the shell tools
- Test: `tests/guard-search-scope.test.js` — the test name at `:59` and its cases `:68`, `:69`; the test name at `:159` and its case `:163` — the 11-18 cases §3 reverses; `repo()` and `guard()` (`:21-38`) are the helpers copied into the new file
- Read: `tests/tmp.js` — scratch directories
- Modify: `agents/fankeel-render-reviewer.md` — a paragraph at the end of `## Tools`, after `:23`: the guard-20 sentence, here because Task 3 is at FILE_CAP
- Read: `tests/agents.test.js` — `:110-122`, the render reviewer's `## Tools` must still name `scripts/render.js`
- Test: `tests/guard-search-time.test.js`

**Interfaces:**
- Consumes: `recursiveSearchReason(command: string, cwd: string) → string | null` (`lib/guard.js:1397`) and the hook's `hookSpecificOutput.permissionDecision` / `permissionDecisionReason`, both as they are
- Produces: `agents/fankeel-render-reviewer.md` with one paragraph added to `## Tools` and no shooting step changed (共用介面, read by group B); `recursiveSearchReason` keeps its signature; `walkOf`, `wideOf`, `untimed` are file-private

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test, `tests/guard-search-time.test.js`:

In `tests/guard-search-time.test.js`, the whole file:

```js
'use strict';
// guard-21 (docs/90-agent/todo/guard-21.md 完成條件), in lib/guard.js
// recursiveSearchReason, which hooks/guard.js asks for every subagent through
// brainGitReason: a find, grep -r, rg, du, dir /s or Get-ChildItem -Recurse over
// the repository top, a drive root, a home directory or .claude/worktrees is
// refused unless it runs under timeout <n> or a Wait-Job -Timeout <n> job, and
// the refusal names timeout. guard-20's drive-root refusal still holds.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { recursiveSearchReason } = require('../lib/guard.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'guard.js');
const SID = 'aaaaaaaa-0000-4000-8000-0000000000f6';
process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-guard-time-cfg-');

function repo() {
    const root = tmp('fankeel-guard-time-');
    for (const d of ['.git', 'lib', '.claude/worktrees/agent-1/lib', '.fankeel/tmp/abcd1234']) {
        fs.mkdirSync(path.join(root, d), { recursive: true });
    }
    fs.writeFileSync(path.join(root, 'lib', 'a.js'), 'x\n');
    return root;
}

function guard(root, command, sub = true) {
    const out = execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify(Object.assign({ session_id: SID, cwd: root, tool_name: 'Bash', tool_input: { command } },
            sub ? { agent_id: 'agt_06', agent_type: 'fankeel:fankeel-implementer' } : {})),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-guard-time-cfg-') }),
    });
    return out ? JSON.parse(out).hookSpecificOutput : null;
}

const denied = (h) => Boolean(h) && h.permissionDecision === 'deny';

test('guard-21: find . -maxdepth 8 at the top and grep -r x .claude/worktrees are refused, naming timeout', () => {
    const root = repo();
    for (const c of ['find . -maxdepth 8', 'grep -r x .claude/worktrees']) {
        const h = guard(root, c);
        assert.ok(denied(h), c);
        assert.match(h.permissionDecisionReason, /^fankeel: .*\btimeout\b/, c);
    }
});

test('guard-21: the same commands wrapped in timeout run', () => {
    const root = repo();
    for (const c of ['timeout 60 find . -maxdepth 8', 'timeout 60 grep -r x .claude/worktrees']) {
        assert.equal(guard(root, c), null, c);
    }
    for (const c of [
        'timeout -k 5 2m find / -name x',
        'timeout --signal=KILL 90 rg foo .',
        'cd lib && timeout 30 du -sh ..',
        'timeout 60 sudo find ~ -name x',
        'timeout 60 find . -name x | head -5',
    ]) {
        assert.equal(recursiveSearchReason(c, root), null, c);
    }
});

test('guard-21: the other whole-tree walks are refused untimed', () => {
    const root = repo();
    for (const c of [
        'rg foo .',
        'rg foo',
        'find . -name "*.js"',
        'find / -maxdepth 6 -name x',
        'find .claude -maxdepth 5 -name x',
        'find .. -maxdepth 4',
        'du -sh .',
        'du -sh ~',
        'dir /s C:\\',
        'Get-ChildItem -Recurse C:\\',
        'gci -Path . -Recurse -Filter *.md',
        'timeout 0 find . -maxdepth 8',
        'find . -maxdepth 8 | timeout 5 head',
    ]) {
        assert.match(recursiveSearchReason(c, root) || '', /^fankeel: .*\btimeout\b/, c);
    }
});

test('guard-21: narrow or shallow walks run untimed', () => {
    const root = repo();
    for (const c of [
        'find lib -name "*.js"',
        'find / -maxdepth 2 -name x',
        'find . -maxdepth 3 -name x',
        'rg foo lib',
        'rg foo .claude/worktrees/agent-1',
        'du -sh lib',
        'Get-ChildItem -Recurse lib',
        'Get-ChildItem -Recurse -Depth 2 C:\\',
        'ls -r .',
        'grep foo lib/a.js',
    ]) {
        assert.equal(recursiveSearchReason(c, root), null, c);
    }
});

test('guard-21: a PowerShell job held to Wait-Job -Timeout runs; one without it is refused', () => {
    const root = repo();
    assert.equal(recursiveSearchReason('Start-Job { Get-ChildItem -Recurse C:\\ } | Wait-Job -Timeout 60', root), null);
    assert.match(recursiveSearchReason('Start-Job { Get-ChildItem -Recurse C:\\ } | Wait-Job', root) || '', /\btimeout\b/i);
});

test('guard-21: a timeout lifts the walk rules, not the pattern-span rule', () => {
    const root = repo();
    assert.match(recursiveSearchReason("timeout 60 grep -o 'x.\\{0,2600\\}' lib/a.js", root) || '', /cut -c1-/);
});

test('guard-20: find / with no -maxdepth is still refused with its own reason, now naming timeout too', () => {
    const root = repo();
    for (const c of ['find / -name x', "find / -path '*a*' -name b", 'find /c -name x']) {
        const why = recursiveSearchReason(c, root);
        assert.match(why || '', /guard-20.*Glob tool.*\btimeout\b/, c);
    }
    assert.equal(recursiveSearchReason('find / -maxdepth 2 -name x', root), null);
});

test('the main thread is not touched', () => {
    const root = repo();
    assert.equal(guard(root, 'find . -maxdepth 8', false), null);
    assert.equal(guard(root, 'grep -r x .claude/worktrees', false), null);
});
```

In `tests/guard-search-scope.test.js`, replace the test name line at `:59` with:

```js
test('pick 1: a subdirectory, a file, git grep, a piped grep, and a timed rg or find from the top all run', () => {
```

In `tests/guard-search-scope.test.js`, replace `:68-69` (`'rg foo .',` and `'find . -name "*.js"',`) with:

```js
        'timeout 60 rg foo .',
        'timeout 60 find . -name "*.js"',
```

In `tests/guard-search-scope.test.js`, replace the test name line at `:159` with:

```js
test('guard-20: find one directory down, a subdirectory, and a root held to -maxdepth all run', () => {
```

In `tests/guard-search-scope.test.js`, replace `:163` (`'find . -name x',`) with:

```js
        'find lib -name x',
```
2. Run it and watch it fail:

```
node --test tests/guard-search-time.test.js
node --test tests/guard-search-scope.test.js
```

Expected: in `tests/guard-search-time.test.js` the first, third, fifth, sixth and seventh tests fail (`find . -maxdepth 8` passes today, no message names `timeout`, and a `timeout`-led grep skips the span rule). Its second passes already — `timeout` is not in `WRAPPERS` (`lib/guard.js:1355`), so `searchOf` sees no searcher — which is the behaviour this task keeps on purpose. `tests/guard-search-scope.test.js` passes as edited, for the same reason and because `find lib -name x` is scoped; it is the guard that Step 3 keeps the 11-18 and guard-20 rules.

3. Write the implementation.

In `lib/guard.js`, directly after the `SEARCH_CD` line (`:1395`), add:

```js
// guard-21 (docs/90-agent/todo/guard-21.md, the user's pick 2026-11-26): a walk
// over the repository top, a drive root, a home directory or .claude/worktrees
// runs only under a wall-clock limit. A Bash timeout leaves an MSYS child
// running on win32, and one find / ran 2 h 40 min as an orphan. `timeout <n>`
// leading a segment, or a line holding Start-Job … | Wait-Job -Timeout <n>,
// lifts every walk rule; the pattern-span rule still binds. A find held to
// SHALLOW levels or fewer is no whole-tree walk (`find / -maxdepth 2` runs).
const SHALLOW = 3;
const TIMEOUT_LEAD = /^timeout(?:\.exe)?(?:\s+(?:-[sk]\s+\S+|--?[A-Za-z][\w-]*(?:=\S+)?))*?\s+(\d+(?:\.\d+)?)[smhd]?\s+(?=\S)/i;
const PS_TIMED = /\bStart-Job\b[^]*?\|\s*Wait-Job\b[^|;\n]*?-Timeout\s+(\d+)/i;
const TIMED_HINT = ' Or keep the walk and give it a limit: timeout 120 <the same command> in Bash, '
    + 'Start-Job { <the same command> } | Wait-Job -Timeout 120 in PowerShell (guard-21).';
const RECURSE = /^-rec(?:u(?:r(?:s(?:e)?)?)?)?$/i;

// guard-21: the walks searchOf does not read — du, cmd's dir /s and
// PowerShell's Get-ChildItem -Recurse (gci, dir, ls) — as { tool, paths }, or
// null. A Get-ChildItem held to -Depth SHALLOW or less is none; bash's ls -r
// sorts, it does not recurse, so only -rec… counts.
function walkOf(segment) {
    const raw = segment.trim().match(/"[^"]*"|'[^']*'|\S+/g) || [];
    const words = raw.map((w) => w.replace(/^(["'])([^]*)\1$/, '$2'));
    const tool = (words[0] || '').replace(/^.*[\\/]/, '').replace(/\.exe$/i, '').toLowerCase();
    const rest = [];
    for (let i = 1; i < words.length; i++) {
        if (/^\d*[<>]/.test(raw[i])) { if (/^\d*[<>]+&?$/.test(raw[i])) i++; continue; }
        rest.push(words[i]);
    }
    const found = (paths) => ({ tool, paths: paths.length ? paths : ['.'] });
    if (tool === 'du') return found(rest.filter((w) => !w.startsWith('-')));
    if (tool === 'dir' && rest.some((w) => /^\/s$/i.test(w))) return found(rest.filter((w) => !/^\/[A-Za-z?](?::\S*)?$/.test(w)));
    if (!/^(?:get-childitem|gci|dir|ls)$/.test(tool) || !rest.some((w) => RECURSE.test(w))) return null;
    const paths = [];
    let depth = null;
    for (let i = 0; i < rest.length; i++) {
        const w = rest[i];
        if (/^-(?:path|literalpath|lp)$/i.test(w)) { if (i + 1 < rest.length) paths.push(rest[++i]); continue; }
        if (/^-depth$/i.test(w)) { depth = Number(rest[++i]); continue; }
        if (/^-(?:filter|include|exclude)$/i.test(w)) { i++; continue; }
        if (!w.startsWith('-')) paths.push(w);
    }
    if (Number.isFinite(depth) && depth <= SHALLOW) return null;
    return found(paths);
}

// guard-21: what a walk of `p` covers that needs a time limit, or null:
// diskWalkOf's roots and above, the repository's own top, and
// .claude/worktrees or the repository's .claude holding it. `t` is normPath(abs).
function wideOf(p, abs, t, top) {
    const disk = diskWalkOf(p, abs, top);
    if (disk) return disk;
    if (top && t === top) return 'the top of this repository';
    if (/(?:^|\/)\.claude\/worktrees$/.test(t) || (top && t === top + '/.claude')) return 'every agent worktree under .claude/worktrees';
    return null;
}

function untimed(tool, p, what) {
    return 'fankeel: this ' + tool + ' walks ' + p + ', ' + what + ', with no time limit (guard-21: an orphaned find / ran '
        + '2 h 40 min after its Bash call timed out, and held the machine). Wrap it in timeout <n> — timeout 120 <the same '
        + 'command> — or, in PowerShell, Start-Job { <the same command> } | Wait-Job -Timeout 120; or name the directory nearer the files.';
}
```

In `lib/guard.js`, replace the whole of `recursiveSearchReason` (`:1397-1469`) with:

```js
function recursiveSearchReason(command, cwd) {
    if (typeof command !== 'string' || !command.trim()) return null;
    const start = cwd || process.env.CLAUDE_PROJECT_DIR || process.cwd();
    let here = start;
    let top;
    // guard-21: a PowerShell job held to Wait-Job -Timeout times every walk on the line.
    const job = PS_TIMED.exec(command);
    const jobTimed = Boolean(job && Number(job[1]) > 0);
    // Each segment is a run of pieces; the group openers come before them and the closers after.
    const steps = [];
    let ticked = false;
    for (const segment of shellSegments(maskHeredocs(command))) {
        const bare = segment.replace(QUOTED, (m) => ' '.repeat(m.length));
        let open = (bare.match(/\$?\(/g) || []).length;
        let close = (bare.match(/\)/g) || []).length;
        if ((bare.match(/`/g) || []).length % 2) { if (ticked) close++; else open++; ticked = !ticked; }
        steps.push(open, ...subcommands(segment), -close);
    }
    const saved = [];
    for (const piece of steps) {
        if (typeof piece === 'number') {
            if (piece >= 0) for (let i = 0; i < piece; i++) saved.push(here);
            else for (let i = 0; i < -piece && saved.length; i++) here = saved.pop();
            continue;
        }
        let seg = unwrapSegment(piece);
        const cd = SEARCH_CD.exec(seg);
        if (cd) {
            const to = (cd[1] || '~').replace(/^(["'])([^]*)\1$/, '$2');
            if (to !== '-') here = path.resolve(here, expandHome(to));
            continue;
        }
        // guard-21: `timeout <n>` leading the segment; `timeout 0` disables the limit, so it is none.
        const lead = TIMEOUT_LEAD.exec(seg);
        const timed = jobTimed || Boolean(lead && Number(lead[1]) > 0);
        if (lead) seg = unwrapSegment(seg.slice(lead[0].length));
        const s = searchOf(seg);
        if (!s) {
            const w = timed ? null : walkOf(seg);
            if (!w) continue;
            if (top === undefined) top = repoTop(start);
            for (const p of w.paths) {
                const abs = path.resolve(here, expandHome(p));
                try { if (fs.statSync(abs).isFile()) continue; } catch (e) { /* not there: read as a directory */ }
                const what = wideOf(p, abs, normPath(abs), top);
                if (what) return untimed(w.tool, p, what);
            }
            continue;
        }
        const span = Math.max(0, ...s.patterns.map(spanOf));
        if (span > SPAN_CAP) {
            return 'fankeel: this ' + s.tool + ' pattern repeats up to ' + span + ' characters, more than ' + SPAN_CAP
                + ' (judgement 2026-11-18-search-scope: `.\\{0,2600\\}` took 4.5 s on 24 bytes). '
                + 'Match `X.*` and cut the line instead: grep -o "X.*" | cut -c1-' + span + '.';
        }
        if (!s.walks || timed) continue;
        if (top === undefined) top = repoTop(start);
        for (const p of s.paths) {
            const abs = path.resolve(here, expandHome(p));
            try { if (fs.statSync(abs).isFile()) continue; } catch (e) { /* not there: read as a directory */ }
            const t = normPath(abs);
            if (s.tool === 'find' && s.depth === null) {
                const disk = diskWalkOf(p, abs, top);
                if (disk) {
                    return 'fankeel: this find starts at ' + p + ', ' + disk + ', with no -maxdepth. -name and -path only filter '
                        + 'what it prints; it still walks every directory below (guard-20: an orphaned find / -name … ran 2 h 40 min '
                        + 'and held the machine). Use the Glob tool, git ls-files | grep <name>, node scripts/why.js, or the worktree '
                        + 'path you already know; or add -maxdepth <n>.' + TIMED_HINT;
                }
            }
            // Ahead of the walls: a directory above the top can hold ~/.claude too,
            // and the Grep tool is the way out of both.
            if (GREPS.test(s.tool) && top && within(top, t)) {
                return 'fankeel: this ' + s.tool + ' walks ' + p + ', the top of this repository or above it: about 180,000 files '
                    + 'on disk against 6,211 tracked (judgement 2026-11-18-search-scope). Use the Grep tool, which skips ignored '
                    + 'files; or git grep -n, which reads tracked files only; or name the subdirectory you need.' + TIMED_HINT;
            }
            const what = walledOf(t, top, s.tool === 'find' ? s.depth : null);
            if (what) {
                return 'fankeel: this ' + s.tool + ' walks ' + p + ', which holds ' + what + ' (guard-17: one grep there read 224,756 files in 58.7 s). '
                    + 'Search the one file or directory you need, by its full path.' + TIMED_HINT;
            }
            // guard-21: a find held to SHALLOW levels or fewer reads too little to need a limit.
            if (s.tool !== 'find' || s.depth === null || s.depth > SHALLOW) {
                const wide = wideOf(p, abs, t, top);
                if (wide) return untimed(s.tool, p, wide);
            }
            if (s.scoped) continue;
            if (top && !within(t, top)) {
                return 'fankeel: this ' + s.tool + ' walks ' + p + ', outside this repository, with no file glob or depth. '
                    + 'Add one — --include=*.js for grep, -g "*.md" for rg, -name "*.json" or -maxdepth 2 for find — or name the directory nearer the files.';
            }
        }
    }
    return null;
}
```

In `agents/fankeel-render-reviewer.md`, after `:23` (`` `Read` opens PNGs: this tool reads images. ``), add a blank line and:

```md
Never look for a file by walking from a root — `find /`, a drive root such as
`/c` or `C:\`, `~`, the repository's top or `.claude/worktrees`.
`hooks/guard.js` refuses that walk with no time limit (guard-20, guard-21):
an orphaned `find /` once held the machine for 2 h 40 min. A mockup or a shot
is found with the `Glob` tool or by the path the brief gives.
```

4. Run it and watch it pass, then the older scope test and the render reviewer's check:

```
node --test tests/guard-search-time.test.js
node --test tests/guard-search-scope.test.js
node -e "const fs=require('fs');const bad=['render-reviewer'].filter((n)=>!/guard-20[^]*Glob/.test(fs.readFileSync('agents/fankeel-'+n+'.md','utf8')));if(bad.length){console.error('no root-find sentence: '+bad.join(', '));process.exit(1)}"
node --test tests/agents.test.js
```

Expected: all pass, and the check exits 0 with no output. A failure in `tests/guard-search-scope.test.js` is a bug in this task: every assertion left in it is an 11-18 or guard-20 rule Step 3 keeps, the guard-20 refusals at `:150-152` included (`TIMED_HINT` is appended after `git ls-files`, so their match still holds).

5. Commit:

```
git add lib/guard.js tests/guard-search-time.test.js tests/guard-search-scope.test.js agents/fankeel-render-reviewer.md
git commit -m "fix: guard refuses an untimed whole-tree walk, naming timeout (guard-21)"
```

## Task 2: The stall watchdog reaps an orphaned search

**Files:**
- Modify: `lib/stall.js` — `SEARCH_IMAGES` and `REAPED_LOG` beside `SCANNERS` (`:178`); `listingFrom` replaces `suspectsFrom` (`:226-235`); `orphanSearches` and `reapSearches` after `suspectsOf`; a `kill` probe in `defaults()` (`:469`); `snap()` (`:535`) reads one listing for suspects and the reaper
- Read: `lib/reap.js` — `processes('*', fail)` behind the `allProcs` probe (`lib/stall.js:482`) and `kill(procs) → number` behind the new `kill` probe, as they are
- Read: `tests/stall-parent.test.js` — the probe shape copied here
- Read: `tests/tmp.js` — scratch directories
- Test: `tests/stall-orphan-search.test.js`

**Interfaces:**
- Consumes: `processes(list, fail)` with `list` `'*'` → `{ pid, ppid, name, cmd, started }[]` (`lib/reap.js:23`, 共用介面); `kill(procs: { pid }[]) → number` (`lib/reap.js:115`), unchanged
- Produces: a `kill(pid: number) → boolean` member of `snap()`'s probe (`opts.probe.kill`), true when the process was killed; `<opts.dir>/reaped.log`, one line per kill: `<ISO at> reaped <pid> <name>, <n> min old, parent <ppid> gone: <cmd, first 200 chars, whitespace collapsed>`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test, `tests/stall-orphan-search.test.js`:

In `tests/stall-orphan-search.test.js`, the whole file:

```js
'use strict';
// guard-21 (docs/90-agent/todo/guard-21.md 完成條件): lib/stall.js snap() kills
// a find, grep, rg or du whose parent is gone and that has run ORPHAN_MS (10
// min), and writes one line per kill to reaped.log beside the snapshots. Every
// probe is faked, kill included, so nothing here touches a real process.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');

process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-stall-orphan-cfg-');
const stall = require('../lib/stall.js');

const AT = Date.parse('2026-11-25T14:23:00Z');
const MIN = 60000;
const tick = (busy, idle) => ({ model: 'fake', speed: 1, times: { user: busy, nice: 0, sys: 0, idle, irq: 0 } });
const proc = (pid, ppid, name, ageMin, cmd) => ({ pid, ppid, name, cpuS: 1, mem: 1048576, started: AT - ageMin * MIN, cmd });

// pid 7 is alive; 998 and 999 are gone from the listing.
const FIND = proc(33972, 999, 'find.exe', 160, '"C:\\Program Files\\Git\\usr\\bin\\find.exe" / -name x');
const ROWS = [
    proc(7, 1, 'bash.exe', 200, 'bash -c x'),
    FIND,
    proc(41, 7, 'find.exe', 60, 'find . -name x'),
    proc(42, 998, 'grep.exe', 3, 'grep -r x .'),
    proc(43, 998, 'node.exe', 60, 'node x.js'),
];

function probe(rows, killed, over) {
    let calls = 0;
    return {
        platform: 'linux',
        now: () => AT,
        wait: async () => {},
        cpus: () => (calls++ === 0 ? [tick(1000, 9000), tick(1000, 9000)] : [tick(1300, 9700), tick(1300, 9700)]),
        mem: () => ({ free: 1, total: 2 }),
        uptime: () => 7200,
        exec: async () => ({ code: 1, stdout: '', stderr: '', timedOut: false, error: null }),
        sample: async () => ({ first: rows, second: rows, ms: 2000 }),
        git: async () => ({ ms: 1 }),
        net: async () => 1,
        nodeProcs: () => [],
        roots: () => [],
        worktrees: async () => [],
        tmpdirs: () => [],
        agentDirs: () => 0,
        remote: async () => null,
        allProcs: () => [],
        kill: (pid) => { killed.push(pid); return true; },
        ...over,
    };
}

function logOf(dir) {
    try {
        return fs.readFileSync(path.join(dir, 'reaped.log'), 'utf8').split('\n').filter(Boolean);
    } catch (e) {
        if (e.code === 'ENOENT') return [];
        throw e;
    }
}

test('an orphan find past the limit is killed, with exactly one log line', async () => {
    const dir = tmp('fankeel-stall-orphan-');
    const killed = [];
    const { rec } = await stall.snap({ dir, repo: dir, now: AT, probe: probe(ROWS, killed) });
    assert.deepEqual(killed, [33972]);
    const log = logOf(dir);
    assert.equal(log.length, 1);
    assert.match(log[0], /^2026-11-25T14:23:00\.000Z reaped 33972 find\.exe, 160 min old, parent 999 gone: .*find\.exe" \/ -name x$/);
    assert.ok(!rec.errors.some((e) => e.startsWith('reaped')), rec.errors.join('; '));
    assert.ok(!('reaped' in rec), 'the record keeps its keys');
});

test('the next snap, with the search gone, adds no line', async () => {
    const dir = tmp('fankeel-stall-orphan-');
    const killed = [];
    await stall.snap({ dir, repo: dir, now: AT, probe: probe(ROWS, killed) });
    await stall.snap({ dir, repo: dir, now: AT, probe: probe(ROWS.filter((x) => x !== FIND), killed) });
    assert.deepEqual(killed, [33972]);
    assert.equal(logOf(dir).length, 1);
});

test('grep, rg and du orphans past the limit are killed too; a parented or young one is not', async () => {
    const dir = tmp('fankeel-stall-orphan-');
    const killed = [];
    const rows = [
        proc(51, 999, 'grep', 30, 'grep -r x /'),
        proc(52, 999, 'rg.exe', 30, 'rg foo C:\\'),
        proc(53, 999, 'du.exe', 30, 'du -sh /c'),
        proc(54, 7, 'du.exe', 30, 'du -sh .'),
        proc(55, 999, 'rg.exe', 9, 'rg foo .'),
        proc(7, 1, 'bash.exe', 60, 'bash'),
    ];
    await stall.snap({ dir, repo: dir, now: AT, probe: probe(rows, killed) });
    assert.deepEqual(killed.sort((a, b) => a - b), [51, 52, 53]);
    assert.equal(logOf(dir).length, 3);
});

test('a kill that fails writes no line', async () => {
    const dir = tmp('fankeel-stall-orphan-');
    const killed = [];
    await stall.snap({ dir, repo: dir, now: AT, probe: probe(ROWS, killed, { kill: (pid) => { killed.push(pid); return false; } }) });
    assert.deepEqual(killed, [33972]);
    assert.deepEqual(logOf(dir), []);
});

test("when the sample fails, the processes('*') listing is read instead", async () => {
    const dir = tmp('fankeel-stall-orphan-');
    const killed = [];
    const over = { sample: async () => { throw new Error('no ps'); }, allProcs: () => ROWS };
    const { rec } = await stall.snap({ dir, repo: dir, now: AT, probe: probe([], killed, over) });
    assert.deepEqual(killed, [33972]);
    assert.equal(logOf(dir).length, 1);
    assert.ok(rec.suspects.some((s) => s.pid === 33972));
});
```

2. Run it and watch it fail:

```
node --test tests/stall-orphan-search.test.js
```

Expected: every test fails — `snap()` never calls `kill` and writes no `reaped.log`.

3. Write the implementation.

In `lib/stall.js`, after the `COM` line (`:182`), add:

```js
// guard-21 (docs/90-agent/todo/guard-21.md): a Bash timeout on win32 leaves
// its MSYS child running with no parent; on 2026-11-25 one find.exe (pid 33972)
// ran on for hours. snap() kills a search of these images whose parent is gone
// and that has lived ORPHAN_MS, and logs each kill as one line of REAPED_LOG
// beside the snapshots. The record itself keeps its keys.
const SEARCH_IMAGES = new Set(['find', 'grep', 'rg', 'du']);
const REAPED_LOG = 'reaped.log';
```

In `lib/stall.js`, directly after `suspectsOf` (ending `:224`), add:

```js
// The searches snap() kills: rows carry `parent` (parentOf), a ppid that is
// set and not the pid itself, and a known start ORPHAN_MS or more before now.
// This process is never one of them.
function orphanSearches(rows, now) {
    return (rows || []).filter((x) => {
        const exe = String(x.name || '').toLowerCase().replace(/\.exe$/, '');
        return SEARCH_IMAGES.has(exe) && x.pid > 0 && x.pid !== process.pid && x.ppid > 0 && x.ppid !== x.pid
            && x.parent === null && Number.isFinite(x.started) && now - x.started >= ORPHAN_MS;
    });
}

// Kills each orphan search through p.kill and appends one line per kill that
// landed to <dir>/REAPED_LOG; a kill that failed (already gone) writes nothing.
// Resolves the number killed.
function reapSearches(p, rows, at, dir) {
    const lines = [];
    for (const x of orphanSearches(rows, at)) {
        if (!p.kill(x.pid)) continue;
        lines.push(new Date(at).toISOString() + ' reaped ' + x.pid + ' ' + x.name + ', ' + Math.round((at - x.started) / 60000)
            + ' min old, parent ' + x.ppid + ' gone: ' + String(x.cmd || '').slice(0, 200).replace(/\s+/g, ' ').trim());
    }
    if (lines.length) {
        fs.mkdirSync(dir, { recursive: true });
        fs.appendFileSync(path.join(dir, REAPED_LOG), lines.join('\n') + '\n');
    }
    return lines.length;
}
```

In `lib/stall.js`, replace `suspectsFrom` and the comment above it (`:226-235`) with:

```js
// The listing suspectsOf() and reapSearches() read, each row with its parent:
// the sample's own second listing, every image; when the sample failed,
// lib/reap.js processes('*') (group G), so a record whose top is empty still
// names its suspects. That listing has no cpu seconds.
async function listingFrom(p, sample) {
    let failed = null;
    const rows = sample ? sample.second : await p.allProcs(p, (w) => { failed = w; });
    if (failed) throw new Error(failed);
    const byPid = new Map(rows.map((x) => [x.pid, x]));
    return rows.map((x) => ({ ...x, parent: parentOf(byPid, x) }));
}
```

In `lib/stall.js`, in `defaults()`, after the `allProcs:` line (`:482`), add:

```js
        kill: (pid) => reap.kill([{ pid }]) === 1,
```

In `lib/stall.js`, in `snap()`, replace the `const suspects = …` line (`:535`) with:

```js
    const listed = await guard('suspects', () => listingFrom(p, sample));
    const suspects = listed ? suspectsOf(listed, { now: at, uptimeS }) : null;
    // guard-21: an orphaned search past ORPHAN_MS is killed, one line each in reaped.log.
    if (listed) await guard('reaped', () => reapSearches(p, listed, at, dir));
```

4. Run it and watch it pass, with the stall tests whose probes have no `kill`:

```
node --test tests/stall-orphan-search.test.js
node --test tests/stall-snap.test.js tests/stall-parent.test.js tests/stall-report.test.js
```

Expected: all pass. The second line proves the default `kill` is never reached by the older fakes (their search rows are under ten minutes old) and that the record's keys and its `suspects` field are as before.

5. Commit:

```
git add lib/stall.js tests/stall-orphan-search.test.js
git commit -m "fix: stall watchdog reaps an orphaned search past ten minutes (guard-21)"
```

## Task 3: The reader, implementer and verifier carry the no-root-find sentence

**Files:**
- Modify: `agents/fankeel-reader.md` — a paragraph at the end of `## Searching`, after `:46`
- Modify: `agents/fankeel-implementer.md` — a paragraph after `:28`, the end of the `context.md` paragraph under `## Where you start`
- Modify: `agents/fankeel-verifier.md` — a paragraph at the end of `## Tools`, after `:35`
- Read: `tests/agents.test.js` — `:137-141` the reader's `## Searching`, `:145-153` the reader's `## Tools`
- Read: `docs/90-agent/todo/guard-20.md` — `:28` the sentence it asks for

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, haiku — three fixed paragraphs placed by line; no judgement.

1. Write the check, run it and watch it fail:

```
node -e "const fs=require('fs');const bad=['reader','implementer','verifier'].filter((n)=>!/guard-20[^]*Glob/.test(fs.readFileSync('agents/fankeel-'+n+'.md','utf8')));if(bad.length){console.error('no root-find sentence: '+bad.join(', '));process.exit(1)}"
```

Expected: exit 1, `no root-find sentence: reader, implementer, verifier` — no agent file names guard-20 today.

2. Write the sentences.

In `agents/fankeel-reader.md`, after `:46` (`own.`, the end of the `Grep` paragraph in `## Searching`), add a blank line and:

```md
Never look for a file by walking from a root — `find /`, a drive root such as
`/c` or `C:\`, `~`, the repository's top or `.claude/worktrees`.
`hooks/guard.js` refuses that walk with no time limit (guard-20, guard-21):
an orphaned `find /` once held the machine for 2 h 40 min. Use the `Glob`
tool, `git ls-files | grep <name>`, or the path you already know; a walk that
has to go wide runs as `timeout 120 <the command>`.
```

In `agents/fankeel-implementer.md`, after `:28` (`and never search for them.`), add a blank line and:

```md
Never look for a file by walking from a root — `find /`, a drive root such as
`/c` or `C:\`, `~`, the repository's top or `.claude/worktrees`.
`hooks/guard.js` refuses that walk with no time limit (guard-20, guard-21):
an orphaned `find /` once held the machine for 2 h 40 min. A file your Files
block names is opened by its path; anything else is `blocked: <the file>`.
`Glob` or `git ls-files | grep <name>` is for a file the plan names by a glob.
```

In `agents/fankeel-verifier.md`, after `:35` (`the list and cannot be called.`), add a blank line and:

```md
Never look for a file by walking from a root — `find /`, a drive root such as
`/c` or `C:\`, `~`, the repository's top or `.claude/worktrees`.
`hooks/guard.js` refuses that walk with no time limit (guard-20, guard-21):
an orphaned `find /` once held the machine for 2 h 40 min. Use the `Glob`
tool, `git ls-files | grep <name>`, or the path the task names.
```

3. Run the check and the agent tests, and watch them pass:

```
node -e "const fs=require('fs');const bad=['reader','implementer','verifier'].filter((n)=>!/guard-20[^]*Glob/.test(fs.readFileSync('agents/fankeel-'+n+'.md','utf8')));if(bad.length){console.error('no root-find sentence: '+bad.join(', '));process.exit(1)}"
node --test tests/agents.test.js tests/agentfile.test.js tests/agentfile-start.test.js
```

Expected: the check exits 0 with no output; the three test files all pass — `## Searching` still says `same response` in the reader. The render reviewer's sentence is Task 1's (FILE_CAP 3 per task).

4. Commit:

```
git add agents/fankeel-reader.md agents/fankeel-implementer.md agents/fankeel-verifier.md
git commit -m "docs: searching agents never find a file from a root (guard-20)"
```

## Coverage

| promise | task |
|---|---|
| guard-21 「全樹搜尋指令｜沒有時限」, the user's pick 擋下加回收: — `lib/guard.js` PreToolUse refuses a whole-tree walk … unless it is wrapped in `timeout <n>` (Bash) or carries a PowerShell equivalent … The refusal names `timeout`. | Task 1 (subagents only, by the user's pick — Risks) |
| guard-21 — A watchdog reaps an orphaned search: a `find.exe`/`grep.exe`/`rg.exe`/`du.exe` process whose parent is gone and that has run past the limit is killed, with one log line. | Task 2 |
| guard-21 — Done when (`docs/90-agent/todo/guard-21.md` 完成條件): tests prove `find . -maxdepth 8` at the repo root and `grep -r x .claude/worktrees` are refused … wrapped in `timeout` pass, and an over-limit orphan search is reaped with exactly one log line. | Task 1 (refused, wrapped), Task 2 (reaped, one line) |
| guard-20 「guard｜find -name 放行全碟」: the drive-root refusal landed (2ba06157b, `lib/guard.js:1443`); confirm the agent-file sentence and the main-session coverage the entry names, and close. | Task 1 keeps and re-tests the drive-root refusal (its seventh test, and `tests/guard-search-scope.test.js:125-157`); the agent-file sentence is Task 3 (reader, implementer, verifier) and Task 1 (render reviewer); main-session coverage stays out by the user's pick (Risks), so it closes as considered and declined |
| untimed whole-tree searches are refused, timed ones pass | Task 1 |
| an orphan search is reaped once | Task 2 |
