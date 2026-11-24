'use strict';
// docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md §5 (land-19): land's
// 全部刪 sends each confirm line's claude/* tree through residue.js --remove,
// which calls the removeWorktree sweep uses, so a junction inside does not
// leave the directory on disk.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const { removeTrees } = require('../scripts/residue.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'residue.js');

function repo() {
    const root = tmp('fankeel-rm-');
    const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
    git('init', '-q');
    git('config', 'user.email', 't@example.com');
    git('config', 'user.name', 'T');
    // No trailing slash: Git for Windows may see a junction as a symlink.
    fs.writeFileSync(path.join(root, '.gitignore'), '.claude/worktrees/\nnode_modules\n');
    fs.writeFileSync(path.join(root, 'base.txt'), 'base\n');
    git('add', '-A');
    git('commit', '-qm', 'first');
    return { root, git };
}

function junction(target, link) {
    if (process.platform === 'win32') execFileSync('cmd', ['/c', 'mklink', '/J', link, target], { stdio: 'ignore' });
    else fs.symlinkSync(target, link, 'dir');
}

// A desktop session's tree, .claude/worktrees/<name> on claude/<name>, with a
// junctioned node_modules pointing outside the repository.
function claudeTree(r, name) {
    const where = path.join(r.root, '.claude', 'worktrees', name);
    r.git('worktree', 'add', '-q', '-b', 'claude/' + name, where);
    const outside = tmp('fankeel-rm-outside-');
    fs.writeFileSync(path.join(outside, 'keep.txt'), 'keep');
    junction(outside, path.join(where, 'node_modules'));
    return { where, outside };
}

const listed = (r, name) => r.git('worktree', 'list', '--porcelain').includes('/' + name);
const remove = (root, ...paths) => spawnSync(process.execPath,
    [SCRIPT, ...paths.flatMap((p) => ['--remove', p]), '--root', root], { encoding: 'utf8' });

test('--remove takes a claude/* tree with a junction inside: directory gone, unregistered, target kept, branch left @slow', () => {
    const r = repo();
    const t = claudeTree(r, 'x');
    const run = remove(r.root, t.where);
    assert.equal(run.status, 0, run.stdout + run.stderr);
    assert.equal(run.stdout.trim(), 'removed ' + path.normalize(t.where));
    assert.equal(fs.existsSync(t.where), false, 'the directory is gone');
    assert.equal(listed(r, 'x'), false, 'git worktree list no longer names it');
    assert.equal(fs.readFileSync(path.join(t.outside, 'keep.txt'), 'utf8'), 'keep', 'the junction target survives');
    assert.match(r.git('branch', '--list', 'claude/x'), /claude\/x/, 'the branch is git branch -D\'s, not --remove\'s');
});

test('--remove repeats, and refuses a directory git does not list without touching it @slow', () => {
    const r = repo();
    const a = claudeTree(r, 'a');
    const b = claudeTree(r, 'b');
    const plain = path.join(r.root, 'plain');
    fs.mkdirSync(plain);
    fs.writeFileSync(path.join(plain, 'mine.txt'), 'mine');
    const run = remove(r.root, a.where, plain, b.where);
    assert.equal(run.status, 1, 'a refused line exits 1');
    assert.deepEqual(run.stdout.trim().split(/\r?\n/), [
        'removed ' + path.normalize(a.where),
        'refused ' + path.normalize(plain) + ' — not a linked worktree of this repository',
        'removed ' + path.normalize(b.where),
    ]);
    assert.equal(fs.readFileSync(path.join(plain, 'mine.txt'), 'utf8'), 'mine', 'a plain directory is never deleted');
    assert.equal(fs.existsSync(a.where) || fs.existsSync(b.where), false);
});

test('removeTrees refuses the main checkout and leaves it whole @slow', () => {
    const r = repo();
    assert.deepEqual(removeTrees(r.root, [r.root]), ['refused ' + path.normalize(r.root) + ' — not a linked worktree of this repository']);
    assert.equal(fs.existsSync(path.join(r.root, 'base.txt')), true);
});

test('--remove with no path says so and exits 2', () => {
    const run = spawnSync(process.execPath, [SCRIPT, '--remove'], { encoding: 'utf8' });
    assert.equal(run.status, 2);
    assert.match(run.stderr, /residue\.js: --remove needs a path/);
});
