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
