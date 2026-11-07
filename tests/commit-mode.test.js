'use strict';
// test-19: scripts/commit.js's formatMiss and file-mode cases, split out of tests/commit.test.js.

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

test('formatMiss: null when commit.format is unset or matches, the refusal otherwise', () => {
    assert.equal(commit.formatMiss({}, 'anything'), null);
    assert.equal(commit.formatMiss({ 'commit.format': '^feat: ' }, 'feat: x'), null);
    assert.equal(commit.formatMiss({ 'commit.format': '^feat: ' }, 'wip'), 'the subject "wip" does not match commit.format ^feat: ');
});

// commit-3: with core.fileMode=false, `git commit -o` read no executable bit off
// the working tree and dropped a mode staged by `update-index --chmod=+x`; a
// block that changed only that mode committed nothing (2026-10-02, station.sh,
// landed by hand as commit f3867143).
test('a mode staged with update-index --chmod=+x is committed under core.fileMode=false', () => {
    const dir = repo();
    git(dir, 'config', 'core.fileMode', 'false');
    fs.writeFileSync(path.join(dir, 'run.sh'), 'echo hi\n');
    git(dir, 'add', 'run.sh');
    git(dir, 'commit', '-qm', 'add run.sh');
    git(dir, 'update-index', '--chmod=+x', 'run.sh');
    git(dir, 'add', 'b.txt');
    const res = commit.main([requestFile('run.sh\n\nchore: make run.sh executable\n')], dir);
    assert.ok(!res.code, res.text);
    assert.match(git(dir, 'ls-tree', 'HEAD', 'run.sh'), /^100755 /);
    assert.equal(git(dir, 'show', '--name-only', '--format=', 'HEAD'), 'run.sh');
    assert.equal(git(dir, 'diff', '--cached', '--name-only'), 'b.txt', 'what else was staged stays staged');
});

test('a new file staged executable keeps its mode beside a content change, under core.fileMode=false', () => {
    const dir = repo();
    git(dir, 'config', 'core.fileMode', 'false');
    fs.writeFileSync(path.join(dir, 'new.sh'), 'echo new\n');
    git(dir, 'add', 'new.sh');
    git(dir, 'update-index', '--chmod=+x', 'new.sh');
    const res = commit.main([requestFile('new.sh\na.txt\n\nfeat: add new.sh\n')], dir);
    assert.ok(!res.code, res.text);
    assert.match(git(dir, 'ls-tree', 'HEAD', 'new.sh'), /^100755 /);
    assert.equal(git(dir, 'show', 'HEAD:a.txt'), 'a2');
});

test('a worktree block keeps a mode staged in the worktree, under core.fileMode=false', () => {
    const { dir, wt } = worktreeRepo();
    git(dir, 'config', 'core.fileMode', 'false');
    fs.writeFileSync(path.join(dir, 'run.sh'), 'echo hi\n');
    git(dir, 'add', 'run.sh');
    git(dir, 'commit', '-qm', 'add run.sh');
    git(wt, 'merge', '-q', '--ff-only', git(dir, 'rev-parse', 'HEAD'));
    git(wt, 'update-index', '--chmod=+x', 'run.sh');
    const res = commit.main([requestFile('worktree ' + wt + '\nrun.sh\n\nchore: make run.sh executable\n')], dir);
    assert.ok(!res.code, res.text);
    assert.match(git(dir, 'ls-tree', 'HEAD', 'run.sh'), /^100755 /);
});

test('a mode staged 100755 => 100644 stays 100644 after the commit', () => {
    const dir = repo();
    git(dir, 'config', 'core.fileMode', 'false');
    fs.writeFileSync(path.join(dir, 'run.sh'), 'echo hi\n');
    git(dir, 'add', 'run.sh');
    git(dir, 'update-index', '--chmod=+x', 'run.sh');
    git(dir, 'commit', '-qm', 'add run.sh');
    git(dir, 'update-index', '--chmod=-x', 'run.sh');
    const res = commit.main([requestFile('run.sh\n\nchore: run.sh not executable\n')], dir);
    assert.ok(!res.code, res.text);
    assert.match(git(dir, 'ls-tree', 'HEAD', 'run.sh'), /^100644 /);
});

// The scratch-index branch of commitPaths, with a staged-gone path in the block.
test('a staged rename with a staged executable mode commits one rename and keeps the mode', () => {
    const dir = repo();
    git(dir, 'config', 'core.fileMode', 'false');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'a1\n');
    git(dir, 'mv', 'a.txt', 'a2.txt');
    git(dir, 'update-index', '--chmod=+x', 'a2.txt');
    const res = commit.main([requestFile('a.txt\na2.txt\n\nfeat: rename a, executable\n')], dir);
    assert.ok(!res.code, res.text);
    assert.match(git(dir, 'show', '--name-status', '-M', '--format=', 'HEAD'), /^R\d+\ta\.txt\ta2\.txt$/);
    assert.match(git(dir, 'ls-tree', 'HEAD', 'a2.txt'), /^100755 /);
    assert.doesNotMatch(git(dir, 'ls-tree', '--name-only', 'HEAD'), /^a\.txt$/m);
});

test('a git rm beside a staged executable mode in one block commits both', () => {
    const dir = repo();
    git(dir, 'config', 'core.fileMode', 'false');
    git(dir, 'rm', '-qf', 'b.txt');
    git(dir, 'update-index', '--chmod=+x', 'a.txt');
    const res = commit.main([requestFile('a.txt\nb.txt\n\nfeat: drop b, a executable\n')], dir);
    assert.ok(!res.code, res.text);
    assert.doesNotMatch(git(dir, 'ls-tree', '--name-only', 'HEAD'), /^b\.txt$/m);
    assert.match(git(dir, 'ls-tree', 'HEAD', 'a.txt'), /^100755 /);
});

// todo-check-1, third item: neither clause had a test that failed without it.
test('stagedModes hands back a failed git diff --cached --summary as it came', () => {
    const failed = { status: 128, stdout: '', stderr: 'fatal: bad revision' };
    assert.equal(commit.stagedModes(() => failed, ['a.txt']), failed);
});

test('a non-ASCII path staged executable keeps its mode, even where core.quotePath is on', () => {
    const dir = repo();
    git(dir, 'config', 'core.fileMode', 'false');
    git(dir, 'config', 'core.quotePath', 'true');
    const name = '腳本.sh';
    fs.writeFileSync(path.join(dir, name), 'echo hi\n');
    git(dir, 'add', name);
    git(dir, 'update-index', '--chmod=+x', name);
    const res = commit.main([requestFile(name + '\n\nfeat: add a script with a non-ASCII name\n')], dir);
    assert.ok(!res.code, res.text);
    assert.match(git(dir, 'ls-tree', 'HEAD', name), /^100755 /);
});
