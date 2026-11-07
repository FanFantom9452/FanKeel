'use strict';
// test-19: scripts/commit.js's worktree and `into <path>` blocks, split out of tests/commit.test.js.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const commit = require('../scripts/commit.js');
const tmp = require('./tmp.js');

function git(dir, ...args) {
    return execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
}

// One commit holding a.txt and b.txt, both then modified and neither staged.
function repo() {
    const dir = tmp('fankeel-commit-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'a1\n');
    fs.writeFileSync(path.join(dir, 'b.txt'), 'b1\n');
    git(dir, 'add', '.');
    git(dir, 'commit', '-qm', 'base');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'a2\n');
    fs.writeFileSync(path.join(dir, 'b.txt'), 'b2\n');
    return dir;
}

// The commit file lives outside the repository, as a stage agent's does under .fankeel/build/.
function requestFile(body) {
    const file = path.join(tmp('fankeel-commit-req-'), 'build-commit.md');
    fs.writeFileSync(file, body);
    return file;
}

test('a worktree block listing both sides of a staged rename lands one rename', () => {
    const { dir, wt } = worktreeRepo();
    execFileSync('git', ['mv', 'b.txt', 'b2.txt'], { cwd: wt });
    const res = commit.main([requestFile('worktree ' + wt + '\nb.txt\nb2.txt\n\nfeat: rename b\n')], dir);
    assert.ok(!res.code, res.text);
    assert.equal(git(dir, 'show', '--name-status', '-M', '--format=', 'HEAD'), 'R100\tb.txt\tb2.txt');
    assert.equal(git(dir, 'status', '--porcelain'), '');
});

test('a worktree block listing a path whose deletion was staged and which was then recreated lands the new content', () => {
    const { dir, wt } = worktreeRepo();
    execFileSync('git', ['rm', '-qf', 'b.txt'], { cwd: wt });
    fs.writeFileSync(path.join(wt, 'b.txt'), 'b3\n');
    const res = commit.main([requestFile('worktree ' + wt + '\nb.txt\n\nfeat: rewrite b\n')], dir);
    assert.ok(!res.code, res.text);
    assert.equal(git(dir, 'show', '--name-status', '--format=', 'HEAD'), 'M\tb.txt');
});

test('a worktree block listing a non-ASCII old path of a staged rename lands one rename', () => {
    const { dir, wt } = worktreeRepo();
    // Both trees must already have 舊名.txt, or the cherry-pick has no old file to rename.
    execFileSync('git', ['mv', 'b.txt', '舊名.txt'], { cwd: dir });
    execFileSync('git', ['commit', '-qm', 'first move'], { cwd: dir });
    execFileSync('git', ['reset', '-q', '--hard', git(dir, 'rev-parse', 'HEAD')], { cwd: wt });
    execFileSync('git', ['mv', '舊名.txt', '新名.txt'], { cwd: wt });
    const res = commit.main([requestFile('worktree ' + wt + '\n舊名.txt\n新名.txt\n\nfeat: rename again\n')], dir);
    assert.ok(!res.code, res.text);
    assert.equal(git(dir, '-c', 'core.quotePath=false', 'show', '--name-status', '-M', '--format=', 'HEAD'), 'R100\t舊名.txt\t新名.txt');
});

// docs/90-agent/plans/2026-09-28-spawndepth-worktree-design.md §2: a block
// whose first line is `worktree <path>` was built in a worktree of this
// repository. A clean repository whose a.txt has ten lines, b.txt one, and a
// worktree of it on branch `wt1` outside it, the way Agent isolation leaves one.
const TEN = Array.from({ length: 10 }, (_, i) => 'line ' + (i + 1)).join('\n') + '\n';
function worktreeRepo() {
    const dir = tmp('fankeel-commit-wt-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'a.txt'), TEN);
    fs.writeFileSync(path.join(dir, 'b.txt'), 'b1\n');
    git(dir, 'add', '.');
    git(dir, 'commit', '-qm', 'base');
    const wt = path.join(tmp('fankeel-commit-wtdir-'), 'wt');
    git(dir, 'worktree', 'add', '-q', '-b', 'wt1', wt);
    return { dir, wt };
}
const setLine = (file, n, text) => {
    const lines = fs.readFileSync(file, 'utf8').split('\n');
    lines[n - 1] = text;
    fs.writeFileSync(file, lines.join('\n'));
};

test('a worktree block commits there, cherry-picks onto HEAD, and removes the worktree and its branch', () => {
    const { dir, wt } = worktreeRepo();
    setLine(path.join(dir, 'a.txt'), 1, 'main 1');
    git(dir, 'commit', '-qam', 'main edits line 1');
    setLine(path.join(wt, 'a.txt'), 9, 'worktree 9');
    const res = commit.main([requestFile('worktree ' + wt + '\na.txt\n\nfeat: line 9\n')], dir);
    assert.ok(!res.code, res.text);
    const [after, before] = git(dir, 'log', '--format=%H', '-n', '2').split('\n');
    assert.equal(res.text, before + '..' + after);
    assert.equal(git(dir, 'log', '-1', '--format=%s'), 'feat: line 9');
    const a = fs.readFileSync(path.join(dir, 'a.txt'), 'utf8').split('\n');
    assert.deepEqual([a[0], a[8]], ['main 1', 'worktree 9']);
    assert.equal(fs.existsSync(wt), false, 'the worktree is removed');
    assert.equal(git(dir, 'branch', '--list', 'wt1'), '', 'its branch is deleted');
    assert.equal(git(dir, 'status', '--porcelain'), '');
});

test('a worktree holding untracked scratch is cleaned and removed after its block lands', () => {
    const { dir, wt } = worktreeRepo();
    setLine(path.join(wt, 'a.txt'), 9, 'worktree 9');
    fs.writeFileSync(path.join(wt, 'scratch.txt'), 'left by an agent\n');
    fs.mkdirSync(path.join(wt, 'out'));
    fs.writeFileSync(path.join(wt, 'out', 'run.log'), 'x\n');
    const res = commit.main([requestFile('worktree ' + wt + '\na.txt\n\nfeat: line 9\n')], dir);
    assert.ok(!res.code, res.text);
    assert.doesNotMatch(res.text, /^kept /m);
    assert.equal(fs.existsSync(wt), false, 'the worktree is removed');
    assert.equal(git(dir, 'branch', '--list', 'wt1'), '', 'its branch is deleted');
});

test('a worktree with a tracked edit outside its block is kept and said', () => {
    const { dir, wt } = worktreeRepo();
    setLine(path.join(wt, 'a.txt'), 9, 'worktree 9');
    fs.writeFileSync(path.join(wt, 'b.txt'), 'someone else\n');
    fs.writeFileSync(path.join(wt, 'scratch.txt'), 'scratch\n');
    const res = commit.main([requestFile('worktree ' + wt + '\na.txt\n\nfeat: line 9\n')], dir);
    assert.ok(!res.code, res.text);
    assert.match(res.text, /^kept /m);
    assert.equal(fs.existsSync(path.join(wt, 'scratch.txt')), true, 'nothing is cleaned beside a tracked edit');
});

test('a worktree block that conflicts is aborted: HEAD, the tree and the worktree stay as they were', () => {
    const { dir, wt } = worktreeRepo();
    setLine(path.join(dir, 'a.txt'), 5, 'main 5');
    git(dir, 'commit', '-qam', 'main edits line 5');
    setLine(path.join(wt, 'a.txt'), 5, 'worktree 5');
    const before = git(dir, 'rev-parse', 'HEAD');
    const file = requestFile('worktree ' + wt + '\na.txt\n\nfeat: line 5\n');
    const res = commit.main([file], dir);
    assert.equal(res.code, 1);
    assert.equal(res.text, 'conflict a.txt');
    assert.equal(git(dir, 'rev-parse', 'HEAD'), before);
    assert.equal(git(dir, 'status', '--porcelain'), '');
    assert.equal(fs.existsSync(path.join(dir, '.git', 'CHERRY_PICK_HEAD')), false);
    assert.equal(fs.existsSync(wt), true, 'the worktree is kept');
    assert.equal(fs.existsSync(file), true, 'the commit file is kept');
});

test('a conflict in a later block keeps the blocks that landed and names its own paths', () => {
    const { dir, wt } = worktreeRepo();
    setLine(path.join(dir, 'a.txt'), 5, 'main 5');
    git(dir, 'commit', '-qam', 'main edits line 5');
    setLine(path.join(wt, 'a.txt'), 5, 'worktree 5');
    fs.writeFileSync(path.join(dir, 'b.txt'), 'b2\n');
    const base = git(dir, 'rev-parse', 'HEAD');
    const res = commit.main([requestFile('b.txt\n\nfeat: change b\n---\nworktree ' + wt + '\na.txt\n\nfeat: line 5\n')], dir);
    assert.equal(res.code, 1);
    assert.deepEqual(res.text.split('\n'), ['b.txt: ' + base + '..' + git(dir, 'rev-parse', 'HEAD'), 'a.txt: conflict a.txt']);
    assert.equal(git(dir, 'show', '--name-only', '--format=', 'HEAD'), 'b.txt');
});

test('a worktree block resending a change already on HEAD reports conflict, not a generic error', () => {
    const { dir, wt } = worktreeRepo();
    const wt2 = path.join(tmp('fankeel-commit-wtdir2-'), 'wt2');
    git(dir, 'worktree', 'add', '-q', '-b', 'wt2', wt2);
    setLine(path.join(wt, 'a.txt'), 9, 'worktree 9');
    setLine(path.join(wt2, 'a.txt'), 9, 'worktree 9');
    const landed = commit.main([requestFile('worktree ' + wt + '\na.txt\n\nfeat: line 9\n')], dir);
    assert.ok(!landed.code, landed.text);
    const before = git(dir, 'rev-parse', 'HEAD');
    const file = requestFile('worktree ' + wt2 + '\na.txt\n\nfeat: line 9 again\n');
    const res = commit.main([file], dir);
    assert.equal(res.code, 1);
    assert.equal(res.text, 'conflict a.txt');
    assert.equal(git(dir, 'rev-parse', 'HEAD'), before);
    assert.equal(git(dir, 'status', '--porcelain'), '');
    assert.equal(fs.existsSync(path.join(dir, '.git', 'CHERRY_PICK_HEAD')), false);
    assert.equal(fs.existsSync(wt2), true, 'the worktree is kept');
    assert.equal(fs.existsSync(file), true, 'the commit file is kept');
});

test('a worktree line naming something that is not a worktree of this repository commits nothing', () => {
    const { dir } = worktreeRepo();
    const other = repo();
    const before = git(dir, 'rev-parse', 'HEAD');
    for (const where of [tmp('fankeel-commit-none-'), other, dir]) {
        const res = commit.main([requestFile('worktree ' + where + '\na.txt\n\nfeat: x\n')], dir);
        assert.equal(res.code, 1, where);
        assert.equal(res.text, 'commit.js: not a worktree of this repository: ' + where);
    }
    assert.equal(commit.main([requestFile('worktree ' + dir + '\n\nfeat: x\n')], dir).text, 'commit.js: no paths after the worktree line');
    assert.equal(git(dir, 'rev-parse', 'HEAD'), before);
});

// docs/99-archive/2026-10-02-worktree-habit-design.md §1: a commit file
// opening `into <path>` lands in that worktree, wherever commit.js runs.
function taskTree(dir) {
    const fk = path.join(tmp('fankeel-commit-fk-'), 'fk');
    // A global core.autocrlf=true would check fk out as CRLF, which the
    // cherry-pick's own autocrlf=false then reads as local changes.
    git(dir, 'config', 'core.autocrlf', 'false');
    git(dir, 'worktree', 'add', '-q', '-b', 'fk/xxxxxxxx', fk);
    return fk;
}

test('into <path>: a worktree block is cherry-picked onto that worktree, and main\'s HEAD stays', () => {
    const { dir, wt } = worktreeRepo();
    const fk = taskTree(dir);
    const mainBefore = git(dir, 'rev-parse', 'HEAD');
    const fkBefore = git(fk, 'rev-parse', 'HEAD');
    // wt was checked out before autocrlf went off: redo its files as LF, so it is clean once committed.
    for (const f of ['a.txt', 'b.txt']) fs.rmSync(path.join(wt, f));
    git(wt, 'checkout', '--', 'a.txt', 'b.txt');
    setLine(path.join(wt, 'a.txt'), 9, 'worktree 9');
    const res = commit.main([requestFile('into ' + fk + '\nworktree ' + wt + '\na.txt\n\nfeat: line 9\n')], dir);
    assert.ok(!res.code, res.text);
    assert.equal(res.text, fkBefore + '..' + git(fk, 'rev-parse', 'HEAD'));
    assert.equal(git(dir, 'rev-parse', 'HEAD'), mainBefore, 'main did not move');
    assert.equal(git(fk, 'log', '-1', '--format=%s'), 'feat: line 9');
    assert.equal(fs.readFileSync(path.join(fk, 'a.txt'), 'utf8').split('\n')[8], 'worktree 9');
    assert.equal(fs.existsSync(wt), false, 'the agent worktree is removed');
});

test('into <path>: a plain block commits in that worktree', () => {
    const { dir } = worktreeRepo();
    const fk = taskTree(dir);
    const mainBefore = git(dir, 'rev-parse', 'HEAD');
    fs.writeFileSync(path.join(fk, 'b.txt'), 'b2\n');
    const res = commit.main([requestFile('into ' + fk + '\n\nb.txt\n\nfeat: change b\n')], dir);
    assert.ok(!res.code, res.text);
    assert.equal(git(fk, 'show', '--name-only', '--format=', 'HEAD'), 'b.txt');
    assert.equal(git(dir, 'rev-parse', 'HEAD'), mainBefore);
});

test('into naming no worktree of this repository commits nothing', () => {
    const { dir } = worktreeRepo();
    const other = repo();
    const before = git(dir, 'rev-parse', 'HEAD');
    for (const where of [tmp('fankeel-commit-none-'), other]) {
        const res = commit.main([requestFile('into ' + where + '\nb.txt\n\nfeat: x\n')], dir);
        assert.equal(res.code, 1, where);
        assert.equal(res.text, 'commit.js: into names no worktree of this repository: ' + where);
    }
    assert.equal(git(dir, 'rev-parse', 'HEAD'), before);
});

