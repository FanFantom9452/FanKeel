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
