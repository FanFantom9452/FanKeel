---
status: design-intent
last_verified: 2026-11-16
---

# agent 分支清乾淨 Implementation Plan

**Goal:** a worktree block whose implementer detached HEAD no longer leaves its `worktree-agent-<x>` branch behind once the block has landed, and a branch still holding unlanded commits is kept and said.
**Architecture:** `landWorktree` in `scripts/commit.js` keeps deleting the branch `symbolic-ref` names; when there is none, a new helper `agentBranch` derives `worktree-agent-<x>` from the worktree directory's basename `agent-<x>` (the path survives the worktree removal), and deletes it with `branch -D` only when the ref exists and `git cherry HEAD <branch>` run in `top` prints no `+` line — the same test as `sweep` in `scripts/residue.js`. A kept branch comes back as `branchKept`, and `main` prints it as one more `kept ` line.
**Tech Stack:** Node >=22.13 (`package.json` `engines`), git CLI through the `run(dir, args) → { status, stdout, stderr }` runner `landWorktree` already takes; tests on `node:test`.
**Spec:** [2026-11-16-branch-gap-design.md](2026-11-16-branch-gap-design.md)
**Planned at:** 3b6a5ec12

Index: [2026-11-16-branch-gap-index.md](2026-11-16-branch-gap-index.md), group D. Consumes no name from `## 共用介面`, exposes none.

## Global Constraints

- `package.json`: `"engines": { "node": ">=22.13" }`, no `dependencies` block — CONTRIBUTING.md:41 "no new dependency, no new file under `hooks/`, no new generated name".
- Test command for this group: `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/commit-agent-branch.test.js` (the `test` script of `package.json` with one file). Run only this file; the parent runs `suite.js --fast`.
- Style as in `scripts/commit.js` and `tests/commit-worktree.test.js`: `'use strict';`, four-space indent, single quotes, semicolons, `require('node:…')` built-ins, temp dirs from `tests/tmp.js` (`tmp(prefix)`), git configured per fixture with `user.email test@example.invalid`, `user.name test`, `commit.gpgsign false`.
- Commit subjects follow the log: `fix: …`, `test: …` (`git log --oneline`, e.g. 2890fa3ab `test: phone fixture rows…`, ef60f18fb `fix: inject flattens…`).
- The "already landed" test is `git cherry HEAD <branch>` in `top`, never `git cherry <base> <branch>` — index last paragraph: commit.js cherry-picks onto the task's checkout before that reaches base, so comparing with base calls every freshly landed branch unlanded (`scripts/residue.js` `sweep`, `git(root, ['cherry', 'HEAD', name])`).
- No `.fankeel/map.md` row says anything about `scripts/commit.js` beyond its filing; nothing design-intent in this group's path set.

## Risks

- away-stuck (task-20261115T080608) lands before this group and edits `scripts/commit.js` (adds `--unlock`, stale-lock changes): every line number in this plan (`landWorktree` at :156-220, the `symbolic-ref` call at :165, `branch -D` at :217, `if (r.kept)` in `main` at :455) will have moved — hits Task 1 — the implementer locates edits by the function name `landWorktree`, the `branch -D` statement after the `fs.rmSync(wt, …)` block, and the `if (r.kept) out.push('kept ' + r.kept);` line in `main`, and re-reads `landWorktree`'s signature: if away-stuck changed its parameters or the `run`/`oneLine` names, `agentBranch` takes whatever runner and one-line formatter `landWorktree` then has.
- `.claude/worktrees/agent-<x>` mapping to branch `worktree-agent-<x>` is observed (residue.js lists `worktree-agent-*`), not promised by Claude Code — hits Task 1 — the ref-exists check plus the cherry check are the guard; a missing branch deletes nothing and says nothing, so a wrong guess cannot destroy work.
- Under an `into <path>` header `top` is the task checkout, not the main checkout — hits Task 1 — that is the tree the block was just cherry-picked onto, which is exactly the HEAD `git cherry` must compare with; the implementer checks that `agentBranch` receives the same `top` the `cherry-pick` ran in.

## Task 1: delete a detached agent's `worktree-agent-<x>` branch once it has landed

**Files:**
- Modify: `scripts/commit.js` — new `agentBranch(top, wt, run, oneLine)` above `landWorktree`; `landWorktree`'s branch deletion falls back to it and returns `branchKept`; `main` prints `kept <branchKept>`
- Read: `scripts/residue.js` — `sweep`'s `git cherry HEAD <name>` + `+`-line test, copied in spirit
- Read: `tests/commit-worktree.test.js` — `worktreeRepo`, `setLine`, `requestFile` fixture style copied
- Read: `tests/tmp.js` — `tmp(prefix)` temp directory helper
- Test: `tests/commit-agent-branch.test.js`

**Interfaces:**
- Consumes: none from other tasks or groups. Inside the file: `run(dir: string, args: string[]) → { status: number, stdout: string, stderr: string }` and `oneLine(s: string) → string`, both as `landWorktree` already receives them.
- Produces: `agentBranch(top: string, wt: string, run, oneLine) → string | null` (file-local, not exported) — `null` when nothing is to be said (deleted, or no `agent-<x>` directory, or no such branch), else `'<branch> — <why>'`. `landWorktree` return gains an optional `branchKept: string`; `main` prints it as a line `kept <branchKept>` right after the existing `kept <kept>` line. stdout example: `kept worktree-agent-abc — holds commits HEAD lacks`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Create `tests/commit-agent-branch.test.js`:

In `tests/commit-agent-branch.test.js`, write the whole file:

```js
'use strict';
// docs/90-agent/plans/2026-11-16-branch-gap-design.md §5: an implementer that detached HEAD
// leaves symbolic-ref nothing to name; commit.js derives worktree-agent-<x> from the
// directory agent-<x> and deletes it only when `git cherry HEAD` finds nothing unlanded.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const commit = require('../scripts/commit.js');
const tmp = require('./tmp.js');

function git(dir, ...args) {
    return execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
}

function requestFile(body) {
    const file = path.join(tmp('fankeel-agentbr-req-'), 'build-commit.md');
    fs.writeFileSync(file, body);
    return file;
}

const TEN = Array.from({ length: 10 }, (_, i) => 'line ' + (i + 1)).join('\n') + '\n';
const setLine = (file, n, text) => {
    const lines = fs.readFileSync(file, 'utf8').split('\n');
    lines[n - 1] = text;
    fs.writeFileSync(file, lines.join('\n'));
};

// A clean repository and a worktree of it in a directory named `name`, the way Agent
// isolation leaves `.claude/worktrees/agent-<x>`. `branch` null adds it detached from the start.
function agentRepo(name, branch) {
    const dir = tmp('fankeel-agentbr-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    git(dir, 'config', 'core.autocrlf', 'false');
    fs.writeFileSync(path.join(dir, 'a.txt'), TEN);
    fs.writeFileSync(path.join(dir, 'b.txt'), 'b1\n');
    git(dir, 'add', '.');
    git(dir, 'commit', '-qm', 'base');
    const wt = path.join(tmp('fankeel-agentbr-wt-'), name);
    if (branch) git(dir, 'worktree', 'add', '-q', '-b', branch, wt);
    else git(dir, 'worktree', 'add', '-q', '--detach', wt);
    return { dir, wt };
}

test('a detached agent-<x> worktree whose block landed loses its worktree-agent-<x> branch', () => {
    const { dir, wt } = agentRepo('agent-abc', 'worktree-agent-abc');
    git(wt, 'checkout', '-q', '--detach');
    setLine(path.join(wt, 'a.txt'), 9, 'worktree 9');
    const res = commit.main([requestFile('worktree ' + wt + '\na.txt\n\nfeat: line 9\n')], dir);
    assert.ok(!res.code, res.text);
    assert.equal(git(dir, 'log', '-1', '--format=%s'), 'feat: line 9');
    assert.equal(fs.existsSync(wt), false, 'the worktree is removed');
    assert.equal(git(dir, 'branch', '--list', 'worktree-agent-abc'), '', 'its derived branch is deleted');
    assert.doesNotMatch(res.text, /^kept /m);
});

test('a detached agent-<x> worktree whose branch holds an unlanded commit keeps the branch and says so', () => {
    const { dir, wt } = agentRepo('agent-abc', 'worktree-agent-abc');
    fs.writeFileSync(path.join(wt, 'b.txt'), 'agent only\n');
    git(wt, 'commit', '-qam', 'agent extra');
    git(wt, 'checkout', '-q', '--detach');
    setLine(path.join(wt, 'a.txt'), 9, 'worktree 9');
    const res = commit.main([requestFile('worktree ' + wt + '\na.txt\n\nfeat: line 9\n')], dir);
    assert.ok(!res.code, res.text);
    assert.equal(fs.existsSync(wt), false, 'the worktree is still removed');
    assert.equal(git(dir, 'branch', '--list', 'worktree-agent-abc', '--format=%(refname:short)'), 'worktree-agent-abc', 'the branch is kept');
    assert.match(res.text, /^kept worktree-agent-abc — holds commits HEAD lacks$/m);
});

test('an agent-<x> worktree added detached, with no worktree-agent-<x> branch, lands and says nothing', () => {
    const { dir, wt } = agentRepo('agent-abc', null);
    setLine(path.join(wt, 'a.txt'), 9, 'worktree 9');
    const res = commit.main([requestFile('worktree ' + wt + '\na.txt\n\nfeat: line 9\n')], dir);
    assert.ok(!res.code, res.text);
    assert.doesNotMatch(res.text, /^kept /m);
    assert.equal(fs.existsSync(wt), false, 'the worktree is removed');
});

test('a detached worktree whose directory is not agent-<x> leaves other branches alone', () => {
    const { dir, wt } = agentRepo('wt', 'worktree-agent-wt');
    git(wt, 'checkout', '-q', '--detach');
    setLine(path.join(wt, 'a.txt'), 9, 'worktree 9');
    const res = commit.main([requestFile('worktree ' + wt + '\na.txt\n\nfeat: line 9\n')], dir);
    assert.ok(!res.code, res.text);
    assert.equal(git(dir, 'branch', '--list', 'worktree-agent-wt', '--format=%(refname:short)'), 'worktree-agent-wt', 'no name is derived from a directory not called agent-<x>');
});
```

2. Run it and watch it fail:

```
node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/commit-agent-branch.test.js
```

Expected before the change: the first test fails on `its derived branch is deleted` (the branch is still listed), the second on the `kept worktree-agent-abc` match (nothing is said); the third and fourth pass already and pin what must not change.

3. Write the minimal implementation. In `scripts/commit.js`, directly above the comment block that opens `// A \`worktree <path>\` block: commit its paths…` before `function landWorktree`, add:

In `scripts/commit.js`, above `landWorktree`, add:

```js
// design 2026-11-16-branch-gap §5: an implementer that detached HEAD leaves symbolic-ref no
// name, and its `worktree-agent-<x>` branch stayed behind every landed block. Agent isolation
// puts that branch in `.claude/worktrees/agent-<x>` — observed, not promised — so the branch
// is deleted only when it exists and `git cherry HEAD` in `top` (the tree the block was just
// picked onto; scripts/residue.js sweep's test) prints no `+` line. Null: nothing to say.
function agentBranch(top, wt, run, oneLine) {
    const m = /^agent-(.+)$/.exec(path.basename(wt));
    if (!m) return null;
    const name = 'worktree-agent-' + m[1];
    if (run(top, ['rev-parse', '--verify', '--quiet', 'refs/heads/' + name]).status !== 0) return null;
    const cherry = run(top, ['cherry', 'HEAD', name]);
    if (cherry.status !== 0 || cherry.stdout.split(/\r?\n/).some((l) => l.startsWith('+'))) {
        return name + ' — holds commits HEAD lacks';
    }
    const gone = run(top, ['branch', '-D', name]);
    if (gone.status !== 0) return name + ' — git branch -D failed: ' + oneLine(gone.stderr);
    return null;
}
```

4. In `scripts/commit.js`, inside `landWorktree`, replace the last three statements — the `branch -D` line after the `fs.rmSync(wt, …)` block, the `unregistered, but its directory is still on disk` return, and `return {};`:

```
    if (branch.status === 0 && branch.stdout.trim()) run(top, ['branch', '-D', branch.stdout.trim()]);
    if (fs.existsSync(wt)) return { kept: block.worktree + ' — unregistered, but its directory is still on disk' };
    return {};
```

In `scripts/commit.js`, at the end of `landWorktree`, with:

```js
    const named = branch.status === 0 ? branch.stdout.trim() : '';
    if (named) run(top, ['branch', '-D', named]);
    const branchKept = named ? null : agentBranch(top, wt, run, oneLine);
    const res = branchKept ? { branchKept } : {};
    if (fs.existsSync(wt)) return Object.assign(res, { kept: block.worktree + ' — unregistered, but its directory is still on disk' });
    return res;
```

`branch` is the `symbolic-ref --quiet --short HEAD` result taken near the top of `landWorktree`, before the commit; `wt` is `path.resolve(top, block.worktree)`, whose basename is still readable after the worktree is gone. Then in `scripts/commit.js`, in `main`, after the line `if (r.kept) out.push('kept ' + r.kept);`, add:

In `scripts/commit.js`, in `main`'s worktree branch, add:

```js
            if (r.branchKept) out.push('kept ' + r.branchKept);
```

Also extend the comment above `landWorktree` — the sentence `On success the worktree and its branch go;` — to read `On success the worktree and its branch go (a detached one's branch through agentBranch);`.

5. Run it and watch it pass:

```
node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/commit-agent-branch.test.js
```

All four pass.

6. Commit `scripts/commit.js` and `tests/commit-agent-branch.test.js` with the subject `fix: commit.js deletes a detached agent's worktree-agent branch once landed`.

## Coverage

| promise | task |
|---|---|
| `scripts/commit.js:217`：`symbolic-ref` 取不到分支名（implementer 先 detach 了）時，從 worktree 目錄名 `agent-<x>` 推出 `worktree-agent-<x>`；那條分支存在、且 `git cherry <base> <分支>` 沒有 `+` 行，才 `branch -D`，否則留下並說出來。 | Task 1 — cherry run as `git cherry HEAD <分支>` in `top`, per the index's last paragraph |
| Trovara 那 66 條的一次性清理不在這個任務裡，是之後的 Trovara 實戰任務。 | struck — out of scope by the design itself; a later Trovara task |
| `commit.js`：detached 的 `agent-<x>` worktree，現在留下 `worktree-agent-<x>`，改後被刪；有未落地 commit 時仍留下。 | Task 1 |
