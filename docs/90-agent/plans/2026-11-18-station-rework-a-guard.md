---
status: design-intent
last_verified: 2026-11-18
---

# Guard: search scope, `--resume` and the mockup situation check — Implementation Plan

**Goal:** a subagent's recursive grep from the repository's top, a walk of `.claude`/`.claude/worktrees`/`.fankeel/tmp`, and a grep pattern whose interval bound is over 1000 are refused; `--resume` excuses a second await only inside the await.js command; and a `fankeel:fankeel-mockup` dispatch is refused until the task's design.md has a confirmed `## Situation`.
**Architecture:** The search-scope rules go where the judgement puts them, in `lib/guard.js`: `searchOf` also returns each grep/rg pattern, `walledOf` takes the repository top and walls `.fankeel/tmp` and `.claude/worktrees`, and `recursiveSearchReason` refuses a long interval bound and a grep walk of the top. `hooks/guard.js` already asks `recursiveSearchReason` for every subagent through `brainGitReason` (`hooks/guard.js:149`, `lib/guard.js:1404`), so Task 1 leaves the hook alone. Task 2 is the only task that writes `hooks/guard.js`: `awaitResumes` replaces the whole-line `/--resume\b/` test at `hooks/guard.js:202`, and `mockupSituationReason` sits at the top of the `Agent|Task` branch (`hooks/guard.js:329`) and asks group I's `situationProblem`.
**Tech Stack:** Node >=22.13 (`package.json:8`), CommonJS, `node:test`; no dependencies.
**Spec:** [../../../.fankeel/build/task-20261118T051205/design.md](../../../.fankeel/build/task-20261118T051205/design.md) — §6 擋點; with `docs/90-agent/judgements/2026-11-18-search-scope.md` `pick:` (1) and (2), and `docs/90-agent/todo/guard-19.md`
**Planned at:** d33c7abd4

## Global Constraints

- There is no `CLAUDE.md` (`CONTRIBUTING.md:8`); `CONTRIBUTING.md` is where the conventions are written.
- Logic lives in `lib/`, hooks stay thin (`CONTRIBUTING.md:20`): the search rules go into `lib/guard.js`, not the hook.
- Every hook exits `0` on every path, including its own errors (`CONTRIBUTING.md:22`); `hooks/guard.js` ends in `run(main)` (`lib/hook.js`), and every new read in it sits in a `try` whose `catch` lets the call through.
- No new file under `hooks/`, no new dependency (`CONTRIBUTING.md:40-41`).
- Every exported name needs an importer; a new test file is `git add`ed before `tests/source.test.js` can see it (`CONTRIBUTING.md:24`). Task 1 adds no export: `spanOf`, `SPAN_CAP` and `GREPS` are module-local.
- A refusal goes through `refuse(reason)` from `lib/hook.js:114`, which writes `{ hookSpecificOutput: deny(reason) }`; every reason starts `fankeel: `, as the existing ones do.
- `lib/guard.js` and `hooks/guard.js` are 4-space indented, `'use strict'`, CommonJS `require`. `tests/guard-recursive.test.js` is 2-space indented; the new test files are 4-space and follow `tests/guard-await.test.js`: `execFileSync(process.execPath, [HOOK], { input, env: { CLAUDE_PROJECT_DIR, CLAUDE_CONFIG_DIR: tmp(...) } })` and scratch from `tests/tmp.js` (under `os.tmpdir()`, `tests/tmp.js:28`).
- Tests run with `node --test <file>`; the suite is `npm test` (`package.json:11`, `--test-timeout=300000`). An implementer runs only its own test files.
- The search rules bind a subagent only: the user kept the main thread free (judgement `2026-11-18-search-scope.md:251`, 維持現狀，只限制幫手). `hooks/guard.js:149` asks `brainGitReason` only when `payload.agent_id` is present; that stays as it is.
- Version numbers move only through `scripts/version.js` (`CONTRIBUTING.md:29`), at land, not in these tasks.
- Map: `hooks/guard.js` is "PreToolUse on writes, shells and subagent dispatches" and `lib/guard.js` "the scope guard's answer" (`.fankeel/map.md:56,67`); the `Agent|Task` matcher is declared in `.claude-plugin/plugin.json:171`.

## Risks

- `tests/guard-recursive.test.js` calls `recursiveSearchReason(c, REPO)` with `REPO` the real checkout, which holds `.git`, so a `grep -r` from its top would now be refused — Task 1 — every existing case greps a subdirectory (`lib/`, `tests/`), a file, `~/.claude` or a tmp dir; none greps `.` from `REPO` expecting `null`. Run the whole file after the change.
- `tests/guard-scratch-writes.test.js:142` has a reader run `grep -rn x F:/ymlab` — Task 1 — `top` comes from the hook's `cwd`, a tmp root with no `.git` above it, so `top` is `null`, pick 1 does not fire and the case stays `null`; run that file too.
- The walled message still cites guard-17's 224,756-file grep, also for the two new walls — Task 1 — the `what` text names `.claude/worktrees` or `.fankeel/tmp`, which is what the tests match; the figure is guard-17's evidence for the class, left as it is to keep one message.
- `top` is found from the command's starting directory, not from where a `cd` moved it, as the outside-repository check already does — Task 1 — a reader that starts outside every repository and `cd`s into one before `grep -r .` is not caught by pick 1; the Grep-tool advice in the subagent prompt still applies.
- `lib/situation.js` does not exist at d33c7abd4; group I writes it — Task 2 — the task waits for I (index `depends on`) and requires the module lazily inside a `try`, so the hook still loads if it is missing.
- `situationProblem`'s wording is group I's; the hook prefixes its own sentence — Task 2 — its tests match the hook's sentence (`fankeel-mockup`, `situation`), never I's text.

## Task 1: Search scope for a subagent's grep (judgement pick 1 and 2)

**Files:**
- Modify: `lib/guard.js` — `searchOf` (:1204-1246) also returns `patterns`; `walledOf` (:1258-1271) takes `top` and walls `.fankeel/tmp` and `.claude/worktrees`; `SPAN_CAP`, `GREPS` and `spanOf` before `SEARCH_CD` (:1341); the loop of `recursiveSearchReason` (:1372-1389)
- Read: `lib/hook.js` — `refuse`
- Read: `tests/tmp.js` — scratch directories
- Read: `tests/guard-scratch-writes.test.js` — :142, a subagent grep that must stay `null`
- Test: `tests/guard-recursive.test.js` — two tests on `recursiveSearchReason` directly, appended
- Test: `tests/guard-search-scope.test.js` — the same rules fed through the hook

**Interfaces:**
- Consumes: none from another group; the hook already asks `brainGitReason` (and through it `recursiveSearchReason`) for every subagent at `hooks/guard.js:149`, which Task 2 writes and this task does not open
- Produces: none new; `recursiveSearchReason(command: string, cwd?: string) → string | null` and `brainGitReason(agentType, command, cwd) → string | null` keep their signatures and refuse more; `searchOf` (module-local) returns `{ tool, walks, scoped, patterns: string[], paths }`; `walledOf(t, top)` (module-local) gains its second argument

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. Write the failing tests.

In `tests/guard-search-scope.test.js`, write:

```js
'use strict';

// docs/90-agent/judgements/2026-11-18-search-scope.md pick (1) and (2), in
// lib/guard.js recursiveSearchReason, which hooks/guard.js asks for every
// subagent through brainGitReason: a recursive grep, egrep or fgrep from the
// repository's top or above it (with --include too), a grep, rg or find walk
// of the repository's .claude, any .claude/worktrees or .fankeel/tmp, and a
// grep pattern whose interval bound is over 1000, after a pipe as well, are
// refused. The main thread is not touched.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'guard.js');
const SID = 'aaaaaaaa-0000-4000-8000-0000000000f5';

function repo() {
    const root = tmp('fankeel-guard-scope-');
    for (const d of ['.git', 'lib', '.claude/worktrees/agent-1/lib', '.fankeel/tmp/abcd1234']) {
        fs.mkdirSync(path.join(root, d), { recursive: true });
    }
    fs.writeFileSync(path.join(root, 'lib', 'a.js'), 'x\n');
    return root;
}

function guard(root, command, sub = true) {
    const out = execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify(Object.assign({ session_id: SID, cwd: root, tool_name: 'Bash', tool_input: { command } },
            sub ? { agent_id: 'agt_05', agent_type: 'fankeel:fankeel-implementer' } : {})),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-guard-scope-cfg-') }),
    });
    return out ? JSON.parse(out).hookSpecificOutput : null;
}

const denied = (h) => Boolean(h) && h.permissionDecision === 'deny';

test('pick 1: a recursive grep from the repository top or above is refused, --include or not', () => {
    const root = repo();
    for (const c of [
        'grep -rn foo .',
        'grep -rn --include=*.js foo .',
        'egrep -R foo',
        'grep -r foo ' + root,
        'grep -r foo ' + path.dirname(root),
        'cd lib && grep -r foo ..',
        'git log | grep -rl foo .',
    ]) {
        const h = guard(root, c);
        assert.ok(denied(h), c);
        assert.match(h.permissionDecisionReason, /^fankeel: .*Grep tool/, c);
    }
});

test('pick 1: a subdirectory, a file, git grep, a piped grep, rg and find from the top all run', () => {
    const root = repo();
    for (const c of [
        'grep -rn foo lib',
        'grep -rn foo lib/ .claude/worktrees/agent-1/lib',
        'cd lib && grep -rn foo .',
        'grep foo lib/a.js',
        'git grep -n foo',
        'git log | grep -i fix',
        'rg foo .',
        'find . -name "*.js"',
        'echo "grep -rn foo ."',
    ]) {
        assert.equal(guard(root, c), null, c);
    }
});

test('pick 1: a walk of .claude, .claude/worktrees or .fankeel/tmp is refused; one worktree inside runs', () => {
    const root = repo();
    for (const c of [
        'grep -r foo .claude/worktrees',
        'rg foo .claude',
        'find .claude/worktrees -name "*.md"',
        'find .fankeel/tmp -name x',
        'grep -rn foo .fankeel/tmp/abcd1234',
        'cd .claude && rg foo worktrees',
    ]) {
        const h = guard(root, c);
        assert.ok(denied(h), c);
        assert.match(h.permissionDecisionReason, /\.claude\/worktrees|\.fankeel\/tmp/, c);
    }
    assert.equal(guard(root, 'rg foo .claude/worktrees/agent-1'), null);
    assert.equal(guard(root, 'grep -rn foo .claude/worktrees/agent-1/lib'), null);
});

test('pick 2: a grep pattern whose interval bound is over 1000 is refused, after a pipe too', () => {
    const root = repo();
    for (const c of [
        "grep -o 'class=\"mk-focus-main\".\\{0,2600\\}'",
        'cat lib/a.js | grep -oE "x.{0,5000}"',
        'grep -e "a\\{2000\\}" lib/a.js',
        "rg -o 'x.{0,1001}' lib",
    ]) {
        const h = guard(root, c);
        assert.ok(denied(h), c);
        assert.match(h.permissionDecisionReason, /cut -c1-/, c);
    }
    for (const c of [
        "grep -o 'x.\\{0,1000\\}' lib/a.js",
        'cat lib/a.js | grep -o "x.*" | cut -c1-2600',
        'grep -E "a{2,5}" lib/a.js',
    ]) {
        assert.equal(guard(root, c), null, c);
    }
});

test('the main thread is not touched by either rule', () => {
    const root = repo();
    assert.equal(guard(root, 'grep -rn foo .', false), null);
    assert.equal(guard(root, "grep -o 'x.\\{0,2600\\}'", false), null);
    assert.equal(guard(root, 'grep -r foo .claude/worktrees', false), null);
});
```

In `tests/guard-recursive.test.js`, after the last test (the quoted-pattern one ending :150), add:

```js
// docs/90-agent/judgements/2026-11-18-search-scope.md pick (1) and (2), read
// on recursiveSearchReason itself; tests/guard-search-scope.test.js feeds the
// same rules through the hook.
test('search-scope pick 1: a grep from the repository top is refused; rg, find and a subdirectory still run', () => {
  for (const c of [
    'grep -rn foo .',
    'grep -rn --include=*.js foo .',
    'cd lib && grep -r foo ..',
    'grep -r foo .claude/worktrees',
    'find .fankeel/tmp -name x',
  ]) {
    assert.match(recursiveSearchReason(c, REPO) || '', /^fankeel: /, c);
  }
  for (const c of ['rg foo .', 'find . -name "*.js"', 'grep -rn foo lib', 'git grep -n foo']) {
    assert.equal(recursiveSearchReason(c, REPO), null, c);
  }
});

test('search-scope pick 2: an interval bound over 1000 is refused, after a pipe too; 1000 runs', () => {
  assert.match(recursiveSearchReason("grep -o 'x.\\{0,2600\\}'", REPO) || '', /cut -c1-2600/);
  assert.match(recursiveSearchReason('cat lib/guard.js | rg -o "x.{0,1001}"', REPO) || '', /cut -c1-1001/);
  assert.match(recursiveSearchReason('grep -e "a\\{2000\\}" lib/guard.js', REPO) || '', /cut -c1-2000/);
  assert.equal(recursiveSearchReason("grep -o 'x.\\{0,1000\\}' lib/guard.js", REPO), null);
  assert.equal(recursiveSearchReason('grep -E "a{2,5}" lib/guard.js', REPO), null);
});
```

2. Run them and watch them fail.

```
node --test tests/guard-search-scope.test.js tests/guard-recursive.test.js
```

The three refusal tests in `tests/guard-search-scope.test.js` fail (`denied(h)` false) and the two new tests in `tests/guard-recursive.test.js` fail on their first `assert.match`; the pass-through, main-thread and older guard-17/18 tests pass already.

3. Write the minimal implementation.

In `lib/guard.js`, replace `searchOf` with its comment (:1204-1246) by:

```js
// One segment read as a search: { tool, walks, scoped, patterns, paths }, or null when it is none.
// `patterns` (2026-11-18 search-scope pick 2) is every regex a grep or rg was
// handed: each -e / --regexp value, or the first positional when none was.
function searchOf(segment) {
    const raw = segment.trim().match(/"[^"]*"|'[^']*'|\S+/g) || [];
    const words = raw.map((w) => w.replace(/^(["'])([^]*)\1$/, '$2'));
    const tool = (words[0] || '').replace(/^.*[\\/]/, '').replace(/\.exe$/i, '').toLowerCase();
    if (!SEARCHERS.test(tool)) return null;
    const kind = tool === 'rg' || tool === 'find' ? tool : 'grep';
    // A redirection and its target are not search paths (`grep -rn x dir > out.txt`).
    const rest = [];
    // The test runs on the raw word: a quoted pattern `"<div"` is not a redirection.
    for (let i = 1; i < words.length; i++) {
        if (/^\d*[<>]/.test(raw[i])) { if (/^\d*[<>]+&?$/.test(raw[i])) i++; continue; }
        rest.push(words[i]);
    }
    if (kind === 'find') {
        const at = rest.findIndex((w) => /^[-(!]/.test(w));
        const paths = at < 0 ? rest : rest.slice(0, at);
        return { tool, walks: true, scoped: rest.some((w) => SCOPED.find.test(w)), patterns: [], paths: paths.length ? paths : ['.'] };
    }
    const opts = VALUE_OPTS[kind];
    const positional = [];
    const patterns = [];
    let walks = kind === 'rg';
    let patternGiven = false;
    let scoped = false;
    for (let i = 0; i < rest.length; i++) {
        const w = rest[i];
        if (w === '--') { positional.push(...rest.slice(i + 1)); break; }
        if (!w.startsWith('-') || w === '-') { positional.push(w); continue; }
        const long = w.startsWith('--');
        if (SCOPED[kind].test(w)) scoped = true;
        if (kind === 'grep' && ((!long && /^-[A-Za-z]*[rR]/.test(w)) || /^--(?:recursive|dereference-recursive|directories=recurse)$/.test(w))) walks = true;
        if (/^-[A-Za-z]*[ef]$|^-e\S|^--(?:regexp|file)(?:=|$)/.test(w)) patternGiven = true;
        const joined = /^-e(.+)$|^--regexp=(.+)$/.exec(w);
        if (joined) patterns.push(joined[1] || joined[2]);
        // guard-18: rg --files (and --type-list) takes no pattern, so its first word is a path.
        if (kind === 'rg' && /^--(?:files|type-list)$/.test(w)) patternGiven = true;
        const takes = long ? !w.includes('=') && opts.long.test(w) : /^-[A-Za-z]+$/.test(w) && opts.letters.includes(w[w.length - 1]);
        if (takes) {
            if (/^-[A-Za-z]*e$|^--regexp$/.test(w) && i + 1 < rest.length) patterns.push(rest[i + 1]);
            if (kind === 'grep' && /^-[A-Za-z]*d$|^--directories$/.test(w) && rest[i + 1] === 'recurse') walks = true;
            i++;
        }
    }
    if (!patternGiven && positional.length) patterns.push(positional[0]);
    const paths = patternGiven ? positional : positional.slice(1);
    return { tool, walks, scoped, patterns, paths: paths.length ? paths : ['.'] };
}
```

In `lib/guard.js`, replace `walledOf` with its comment (:1258-1271) by:

```js
// What a walk of `t` (normPath form) would read that it must not, or null.
// A walk of an ancestor reads it too: ~/.claude holds both of its walls.
// 2026-11-18 search-scope pick 1: .fankeel/tmp holds every session's scratch
// and .claude/worktrees every agent worktree, about 148,000 files between them;
// `top` (normPath form, or null) is the repository's, so a walk of its .claude
// reaches the worktrees. One worktree inside .claude/worktrees is not walled.
function walledOf(t, top) {
    const dirs = [path.join(os.homedir(), '.claude')];
    if (process.env.CLAUDE_CONFIG_DIR) dirs.push(process.env.CLAUDE_CONFIG_DIR);
    for (const d of dirs.map((x) => normPath(path.resolve(x)))) {
        for (const [sub, what] of [['plugins/cache', 'every plugin version ever installed'], ['projects', 'every session transcript']]) {
            const w = d + '/' + sub;
            if (within(t, w) || within(w, t)) return what;
        }
    }
    if (/(?:^|\/)\.fankeel(?:\/build(?:\/|$)|$)/.test(t)) return 'every task\'s build files';
    if (/(?:^|\/)\.fankeel\/tmp(?:\/|$)/.test(t)) return 'every session\'s scratch under .fankeel/tmp';
    if (/(?:^|\/)\.claude\/worktrees$/.test(t) || (top && t === top + '/.claude')) return 'every agent worktree under .claude/worktrees';
    return null;
}
```

In `lib/guard.js`, just above the `// guard-18: a cd earlier on the line moves where the later words resolve.` comment (:1337), add:

```js
// 2026-11-18 search-scope pick 2: a grep or rg pattern whose interval bound is
// over SPAN_CAP is refused wherever it sits, after a pipe too — `.\{0,2600\}`
// cost GNU grep 3.0 about 4.5 s on a 24-byte input. Pick 1: a grep-class walk
// from the repository's top or above reads every ignored tree, --include or not.
const SPAN_CAP = 1000;
const GREPS = /^(?:grep|egrep|fgrep)$/;

// The largest interval bound in a pattern — `\{0,2600\}` basic, `{0,2600}` -E, -P or rg — or 0.
function spanOf(pattern) {
    let most = 0;
    for (const m of String(pattern).matchAll(/\\?\{\s*(\d*)\s*(?:,\s*(\d*)\s*)?\\?\}/g)) {
        most = Math.max(most, Number(m[1] || 0), Number(m[2] || 0));
    }
    return most;
}
```

In `lib/guard.js`, in `recursiveSearchReason`, replace the lines from `const s = searchOf(seg);` (:1372) through the end of the `for (const p of s.paths)` loop (:1389) by:

```js
        const s = searchOf(seg);
        if (!s) continue;
        const span = Math.max(0, ...s.patterns.map(spanOf));
        if (span > SPAN_CAP) {
            return 'fankeel: this ' + s.tool + ' pattern repeats up to ' + span + ' characters, more than ' + SPAN_CAP
                + ' (judgement 2026-11-18-search-scope: `.\\{0,2600\\}` took 4.5 s on 24 bytes). '
                + 'Match `X.*` and cut the line instead: grep -o "X.*" | cut -c1-' + span + '.';
        }
        if (!s.walks) continue;
        if (top === undefined) top = repoTop(start);
        for (const p of s.paths) {
            const abs = path.resolve(here, expandHome(p));
            try { if (fs.statSync(abs).isFile()) continue; } catch (e) { /* not there: read as a directory */ }
            const t = normPath(abs);
            const what = walledOf(t, top);
            if (what) {
                return 'fankeel: this ' + s.tool + ' walks ' + p + ', which holds ' + what + ' (guard-17: one grep there read 224,756 files in 58.7 s). '
                    + 'Search the one file or directory you need, by its full path.';
            }
            if (GREPS.test(s.tool) && top && within(top, t)) {
                return 'fankeel: this ' + s.tool + ' walks ' + p + ', the top of this repository or above it: about 180,000 files '
                    + 'on disk against 6,211 tracked (judgement 2026-11-18-search-scope). Use the Grep tool, which skips ignored '
                    + 'files; or git grep -n, which reads tracked files only; or name the subdirectory you need.';
            }
            if (s.scoped) continue;
            if (top && !within(t, top)) {
                return 'fankeel: this ' + s.tool + ' walks ' + p + ', outside this repository, with no file glob or depth. '
                    + 'Add one — --include=*.js for grep, -g "*.md" for rg, -name "*.json" or -maxdepth 2 for find — or name the directory nearer the files.';
            }
        }
```

4. Run them and watch them pass, then the neighbour that feeds the hook a subagent grep.

```
node --test tests/guard-search-scope.test.js tests/guard-recursive.test.js tests/guard-scratch-writes.test.js
```

5. Commit.

```
git add lib/guard.js tests/guard-search-scope.test.js tests/guard-recursive.test.js
git commit -m "guard: refuse a subagent's grep from the repo top, walls for .claude/worktrees and .fankeel/tmp, interval bounds over 1000"
```

## Task 2: `--resume` inside the await command only (guard-19), and the mockup situation check (§6)

**Files:**
- Modify: `hooks/guard.js` — the `node:fs` require; `awaitResumes` beside `AWAIT_CMD`, used at :202; `handoffPath` added to the `lib/handoff.js` require; `mockupSituationReason` and its call at the top of the `Agent|Task` branch (:329)
- Read: `lib/situation.js` — `situationProblem`, written by group I
- Read: `lib/handoff.js` — `handoffPath(root, data, stage)` (:158), `withCheckout` (:33)
- Read: `lib/agentfile.js` — `baseAgent`
- Read: `lib/hook.js` — `refuse`
- Read: `tests/tmp.js` — scratch directories
- Test: `tests/guard-await.test.js`
- Test: `tests/guard-situation.test.js`

**Interfaces:**
- Consumes: `situationProblem(designText: string) → string | null` from `lib/situation.js` (group I, `## 共用介面`); `handoffPath(root, data, stage) → string | null` and `withCheckout(root, data, launch)` from `lib/handoff.js`
- Produces: none (`awaitResumes(command: string) → boolean` and `mockupSituationReason(root, mine, payload) → string | null` are module-local)

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. Write the failing tests.

In `tests/guard-await.test.js`, after the last test (the `--resume` one ending :85), add:

```js
// guard-19: --resume counts only inside the await.js command itself, so a
// second command on the line that mentions it lets no second await through.
test('guard-19: --resume in another command on the line does not let a second await through', () => {
    const root = project({ pid: process.pid, agentId: AGENT });
    assert.equal(decisionOf(run(root, AWAIT + '; echo --resume')), 'deny');
    assert.equal(decisionOf(run(root, 'echo --resume && ' + AWAIT)), 'deny');
    assert.equal(decisionOf(run(root, AWAIT + ' | grep -- --resume')), 'deny');
    assert.equal(decisionOf(run(root, AWAIT + ' && node x.js --resume')), 'deny');
    assert.equal(decisionOf(run(root, 'node F:/ymlab/fankeel-dist/scripts/await.js --resume zzzzzzzzzzzzzzzzz --session ' + SID + ' 2>&1')), null);
    assert.equal(decisionOf(run(root, 'node F:/ymlab/fankeel-dist/scripts/await.js \\\n  --resume zzzzzzzzzzzzzzzzz --session ' + SID)), null);
    assert.equal(decisionOf(run(root, 'node "F:/a b/await.js" --session ' + SID + ' --resume zzzzzzzzzzzzzzzzz')), null);
});
```

In `tests/guard-situation.test.js`, write:

```js
'use strict';

// Design §6 (task-20261118T051205): hooks/guard.js refuses a
// fankeel:fankeel-mockup dispatch while this task's design.md has no
// `## Situation` with a `confirmed:` line, as lib/situation.js
// situationProblem judges it. Every other agent type is untouched.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'guard.js');
const SID = 'aaaaaaaa-0000-4000-8000-0000000000f6';
const STARTED = '2026-11-18T05:12:05.000Z';

function project(design) {
    const root = tmp('fankeel-guard-situation-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({
        task: 'x', claims: [], stage: 'design', active: true, started: STARTED, updated: STARTED,
    }));
    const dir = path.join(root, '.fankeel', 'build', 'task-20261118T051205');
    fs.mkdirSync(dir, { recursive: true });
    if (design !== null) fs.writeFileSync(path.join(dir, 'design.md'), design);
    return root;
}

function dispatch(root, type, extra) {
    const out = execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify(Object.assign({
            session_id: SID, cwd: root, tool_name: 'Agent',
            tool_input: { subagent_type: type, description: 'mockup', prompt: 'draw the now page' },
        }, extra)),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-guard-situation-cfg-') }),
    });
    return out ? JSON.parse(out).hookSpecificOutput : null;
}

const MOCKUP = 'fankeel:fankeel-mockup';
const NO_SECTION = '# design\n\n## Use\n\n- When a gate waits, guest wants to answer it.\n';
const UNCONFIRMED = '# design\n\n## Situation\n\n誰：PM，任務之間抽空看 30 秒。\n首頁要回答：有沒有事卡在我身上。\n\n## Use\n';
const CONFIRMED = '# design\n\n## Situation\n\n誰：PM，任務之間抽空看 30 秒。\n首頁要回答：有沒有事卡在我身上。\nconfirmed: 有沒有事卡在我身上\n\n## Use\n';

test('a mockup dispatch with no design.md, no ## Situation or no confirmed: line is refused', () => {
    for (const design of [null, NO_SECTION, UNCONFIRMED]) {
        const h = dispatch(project(design), MOCKUP);
        assert.ok(h && h.permissionDecision === 'deny', String(design));
        assert.match(h.permissionDecisionReason, /^fankeel: .*fankeel-mockup/);
        assert.match(h.permissionDecisionReason, /situation/i);
    }
});

test('a confirmed ## Situation lets the mockup go', () => {
    assert.equal(dispatch(project(CONFIRMED), MOCKUP), null);
});

test('the Task tool name and a dispatch from inside a subagent are checked the same way', () => {
    assert.equal(dispatch(project(UNCONFIRMED), MOCKUP, { tool_name: 'Task' }).permissionDecision, 'deny');
    const fromBrain = dispatch(project(UNCONFIRMED), MOCKUP, { agent_id: 'agt_07', agent_type: 'fankeel:fankeel-brain' });
    assert.equal(fromBrain.permissionDecision, 'deny');
});

test('other agent types are not asked about the situation', () => {
    assert.equal(dispatch(project(null), 'fankeel:fankeel-reviewer'), null);
    assert.equal(dispatch(project(null), 'fankeel:fankeel-render-reviewer'), null);
});
```

2. Run them and watch them fail.

```
node --test tests/guard-await.test.js tests/guard-situation.test.js
```

The guard-19 test fails on its first four asserts (`null` where `deny` is expected); the three refusal checks in `tests/guard-situation.test.js` fail (`h` is `null`).

3. Write the minimal implementation.

In `hooks/guard.js`, after `awaitAgent` (ends :65), add:

```js
// guard-19: `--resume` excuses an await only inside the await.js command itself —
// from `node` up to the first `&&`, `||`, `;`, `|`, `&` or unescaped newline after
// it, quoted spans masked — so another command on the line that mentions it does not.
function awaitResumes(command) {
    const m = AWAIT_CMD.exec(command);
    if (!m) return false;
    const rest = command.slice(m.index);
    const bare = rest.replace(/"[^"\n]*"|'[^'\n]*'/g, (q) => ' '.repeat(q.length));
    const cut = /&&|\|\||[;|]|&(?!\d)|(?<!\\)\r?\n/.exec(bare.replace(/\d?>&\d/g, (r) => ' '.repeat(r.length)));
    return /--resume\b/.test(cut ? rest.slice(0, cut.index) : rest);
}
```

In `hooks/guard.js`, replace the two lines at :201-202:

```js
        // `await.js --resume` is the lookup run before a new await, not a second one (guard-19: in that command only).
        if (!payload.agent_id && AWAIT_CMD.test(command) && !awaitResumes(command)) {
```

In `hooks/guard.js`, change the `lib/handoff.js` require on :21 to also take `handoffPath`:

```js
const { caseOfPrompt, withCheckout, liveAwait, agentTranscript, dirFor, scratchDir, handoffPath } = require('../lib/handoff.js');
```

In `hooks/guard.js`, after `noteDispatch` (ends :389) and before `run(main);`, add:

```js
// Design §6 (task-20261118T051205): a fankeel:fankeel-mockup is dispatched only once
// this task's design.md has a `## Situation` with its `confirmed:` line, as
// hooks/gate.js holds a stage gate to its report. lib/situation.js says what is
// missing; a design.md that cannot be read is one with no section. The module is
// required here, not at the top, so a missing one lets the dispatch through.
function mockupSituationReason(root, mine, payload) {
    let file = null;
    let text = '';
    try {
        file = handoffPath(root, withCheckout(root, mine, registry.launchRoot(payload)), 'design');
        text = file ? fs.readFileSync(file, 'utf8') : '';
    } catch (e) { text = ''; }
    let problem = null;
    try {
        problem = require('../lib/situation.js').situationProblem(text);
    } catch (e) { return null; }
    if (!problem) return null;
    return 'fankeel: no fankeel-mockup before the situation is confirmed in ' + (file || 'design.md')
        + ' — ask who opens it and in what situation, write `## Situation` ending in `confirmed: <their answer>`, then dispatch again. '
        + problem;
}
```

In `hooks/guard.js`, in the `Agent|Task` branch, replace the line `if (type !== 'fankeel-brain') return;` (:331) with:

```js
        if (type === 'fankeel-mockup') {
            const reason = mockupSituationReason(root, mine, payload);
            if (reason) refuse(reason);
            return;
        }
        if (type !== 'fankeel-brain') return;
```

In `hooks/guard.js`, below `const path = require('node:path');` (:14), add — the hook reads no file through `fs` today, and `mockupSituationReason` reads design.md:

```js
const fs = require('node:fs');
```

4. Run them and watch them pass.

```
node --test tests/guard-await.test.js tests/guard-situation.test.js
```

5. Commit.

```
git add tests/guard-situation.test.js tests/guard-await.test.js hooks/guard.js
git commit -m "guard: --resume only inside the await command (guard-19); refuse fankeel-mockup until ## Situation is confirmed"
```

## Coverage

| promise | task |
|---|---|
| guard-19：要做成：--resume 只在 await.js 的同一段命令內才放行，補一個「別段帶 --resume」仍被擋的測試。 | Task 2 |
| guard-19 完成條件：tests/guard-await.test.js 有一個別段帶 --resume 的 await 仍被拒絕的測試，且通過。 | Task 2 |
| judgement pick (1)：同一函式多擋「子代理的 Bash `grep -r` 以 repo 根或其上層為起點」 | Task 1 (`recursiveSearchReason` in `lib/guard.js`, `GREPS` and `within(top, t)`) |
| judgement pick (1)：並把 `.claude/worktrees`、`.fankeel/tmp` 加進 `walledOf` | Task 1 (`walledOf(t, top)` in `lib/guard.js`) |
| judgement pick (2)：`searchOf` 擋樣式裡區間上限超過 1000 的 grep（pipe 後面的也算） | Task 1 (`searchOf` `patterns`, `spanOf`, `SPAN_CAP` in `lib/guard.js`) |
| judgement ask human 2：維持現狀，只限制幫手 | Task 1 (asked only through `hooks/guard.js:149`'s subagent branch; main-thread test) |
| 派 `fankeel:fankeel-mockup` 時，design.md 沒有 `## Situation` 或沒有 `confirmed:` 就拒絕（hook 擋 Agent 呼叫，比照 `hooks/gate.js` 的 gate 檢查），訊息教先問情境。 | Task 2 |
| design.md 在派 mockup 前必須有 `## Situation`：誰、在什麼情境、首頁與每頁要回答的問題 | Task 2 enforces it through `situationProblem`; the rule's text is group I's |
| 起因：這輪 design 跳過 skill 第 1 步「先問誰、在什麼情境打開」 | struck — background, no deliverable |
| render 審查與模組審查逐題走：每題回 `answer Q<n>: <在哪個 data-block 第一眼看到>` 或 `missing Q<n>`；`missing` 等同 `stuck:`。 | struck — group I (agents and skill text) |
| 與 ## 5 同批改：`skills/fankeel-design/SKILL.md` 第 1、3 步 | struck — group I |
