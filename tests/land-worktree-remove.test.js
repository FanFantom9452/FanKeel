'use strict';

// docs/90-agent/plans/2026-11-24-worktree-gc-design.md §1: land.js clean and
// commit.js remove their worktree through lib/worktree.js removeWorktree, with
// no force — a worktree holding an ignored junction goes whole and the
// junction's target stays; a worktree with a tracked edit is refused and kept.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const CFG = tmp('fankeel-wtrm-cfg-');
process.env.CLAUDE_CONFIG_DIR = CFG;
const land = require('../scripts/land.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';

function git(dir, ...args) {
    return execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
}

// A directory outside every repository, holding one file a junction points at.
function outside() {
    const dir = tmp('fankeel-wtrm-target-');
    fs.writeFileSync(path.join(dir, 'keep.txt'), 'keep\n');
    return dir;
}

// node_modules in `wt` as a junction (a dir symlink off Windows) to `target`;
// node_modules is ignored, so it does not make the worktree dirty.
function junction(wt, target) {
    fs.symlinkSync(target, path.join(wt, 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir');
}

// tests/land.test.js started(), plus a root .gitignore naming node_modules.
function started() {
    const dir = tmp('fankeel-wtrm-land-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'one\ntwo\nthree\n');
    fs.writeFileSync(path.join(dir, '.gitignore'), 'node_modules\n');
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'sessions/\nworktrees/\nstation.bat\nstation.sh\n');
    fs.writeFileSync(path.join(dir, '.fankeel', 'profile.json'), JSON.stringify({ worktree: 'true' }) + '\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'base');
    execFileSync(process.execPath, [TASK, 'start', '--session', A, '--task', 'ship it', '--class', 'bounded', '--root', dir, '--claude-dir', CFG],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: CFG }) });
    return { dir, wt: path.join(dir, '.fankeel', 'worktrees', 'aaaaaaaa') };
}

function edit(wt, text) {
    fs.writeFileSync(path.join(wt, 'a.txt'), text);
    git(wt, 'commit', '-qam', 'feat: in the worktree');
}

const merge = (dir) => land.main(['merge', '--session', A, '--root', dir]);
const clean = (dir) => land.main(['clean', '--session', A, '--root', dir]);
// tests/land.test.js own(): drop `left <pid> ...` lines from processes this test did not start.
const own = (text) => text.split('\n').filter((l) => !/^left \d+ /.test(l)).join('\n');

test('land.js clean removes a worktree holding a junction whole, and the junction target stays @slow', () => {
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    assert.equal(merge(dir).code, 0);
    const target = outside();
    junction(wt, target);
    const res = clean(dir);
    assert.equal(res.code, 0, res.text);
    assert.equal(own(res.text).split('\n')[0], 'removed .fankeel/worktrees/aaaaaaaa, deleted fk/aaaaaaaa');
    assert.equal(fs.existsSync(wt), false, 'no shell is left behind');
    assert.equal(fs.readFileSync(path.join(target, 'keep.txt'), 'utf8'), 'keep\n', 'the junction target is untouched');
    assert.equal(git(dir, 'branch', '--list', 'fk/aaaaaaaa'), '');
});

test('land.js clean on a worktree with a tracked edit is refused by git, and the worktree and branch stay @slow', () => {
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    assert.equal(merge(dir).code, 0);
    fs.writeFileSync(path.join(wt, 'a.txt'), 'one\ntwo\nunsaved\n');
    const res = clean(dir);
    assert.equal(res.code, 1);
    assert.match(res.text, /^land\.js: /);
    assert.equal(fs.readFileSync(path.join(wt, 'a.txt'), 'utf8'), 'one\ntwo\nunsaved\n', 'the edit is kept');
    assert.match(git(dir, 'branch', '--list', 'fk/aaaaaaaa'), /fk\/aaaaaaaa/);
});

const commit = require('../scripts/commit.js');

// tests/commit-worktree.test.js worktreeRepo(): a clean repository and a worktree
// of it on branch wt1 outside it, the way Agent isolation leaves one — plus node_modules ignored.
function worktreeRepo() {
    const dir = tmp('fankeel-wtrm-commit-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'a1\n');
    fs.writeFileSync(path.join(dir, 'b.txt'), 'b1\n');
    fs.writeFileSync(path.join(dir, '.gitignore'), 'node_modules\n');
    git(dir, 'add', '.');
    git(dir, 'commit', '-qm', 'base');
    const wt = path.join(tmp('fankeel-wtrm-commit-wt-'), 'wt');
    git(dir, 'worktree', 'add', '-q', '-b', 'wt1', wt);
    return { dir, wt };
}

function requestFile(body) {
    const file = path.join(tmp('fankeel-wtrm-req-'), 'build-commit.md');
    fs.writeFileSync(file, body);
    return file;
}

test('a landed worktree block holding a junction is removed whole, and the junction target stays', () => {
    const { dir, wt } = worktreeRepo();
    fs.writeFileSync(path.join(wt, 'a.txt'), 'a2\n');
    const target = outside();
    junction(wt, target);
    const res = commit.main([requestFile('worktree ' + wt + '\na.txt\n\nfeat: a2\n')], dir);
    assert.ok(!res.code, res.text);
    assert.doesNotMatch(res.text, /^kept /m);
    assert.equal(fs.existsSync(wt), false, 'no shell is left behind');
    assert.equal(fs.readFileSync(path.join(target, 'keep.txt'), 'utf8'), 'keep\n', 'the junction target is untouched');
    assert.equal(git(dir, 'branch', '--list', 'wt1'), '', 'its branch is deleted');
});

test('a landed worktree block beside a tracked edit is kept whole: no force reaches git', () => {
    const { dir, wt } = worktreeRepo();
    fs.writeFileSync(path.join(wt, 'a.txt'), 'a2\n');
    fs.writeFileSync(path.join(wt, 'b.txt'), 'someone else\n');
    const res = commit.main([requestFile('worktree ' + wt + '\na.txt\n\nfeat: a2\n')], dir);
    assert.ok(!res.code, res.text);
    assert.match(res.text, /^kept /m);
    assert.equal(fs.readFileSync(path.join(wt, 'b.txt'), 'utf8'), 'someone else\n', 'the tracked edit is kept');
    assert.match(git(dir, 'branch', '--list', 'wt1'), /wt1/);
});
