'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { removeWorktree } = require('../lib/worktree.js');
const tmp = require('./tmp.js');

function repo() {
    const root = tmp('fankeel-wtrm-');
    const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
    git('init', '-q');
    git('config', 'user.email', 't@example.com');
    git('config', 'user.name', 'T');
    // No trailing slash: Git for Windows may see a junction as a symlink, which a
    // directory-only pattern does not match.
    fs.writeFileSync(path.join(root, '.gitignore'), 'node_modules\n.fankeel\n');
    fs.writeFileSync(path.join(root, 'a.txt'), 'a\n');
    git('add', '-A');
    git('commit', '-qm', 'first');
    return { root, git };
}

function tree(r, name) {
    const where = path.join(r.root, '.fankeel', 'worktrees', name);
    r.git('worktree', 'add', '-q', '-b', 'fk/' + name, where);
    return where;
}

function junction(target, link) {
    if (process.platform === 'win32') execFileSync('cmd', ['/c', 'mklink', '/J', link, target], { stdio: 'ignore' });
    else fs.symlinkSync(target, link, 'dir');
}

const registered = (r, name) => r.git('worktree', 'list', '--porcelain').includes('/' + name);

test('a clean worktree is unregistered and its directory gone @slow', () => {
    const r = repo();
    const where = tree(r, 'aaaaaaaa');
    assert.deepEqual(removeWorktree(r.root, where), { removed: true, left: false, refused: null });
    assert.equal(fs.existsSync(where), false);
    assert.equal(registered(r, 'aaaaaaaa'), false);
});

test('without force an edited tracked file is refused and the tree left whole @slow', () => {
    const r = repo();
    const where = tree(r, 'bbbbbbbb');
    fs.writeFileSync(path.join(where, 'a.txt'), 'edited\n');
    const res = removeWorktree(r.root, where);
    assert.equal(res.removed, false);
    assert.equal(res.left, false);
    assert.equal(typeof res.refused, 'string');
    assert.ok(res.refused.length > 0);
    assert.equal(fs.readFileSync(path.join(where, 'a.txt'), 'utf8'), 'edited\n');
    assert.equal(registered(r, 'bbbbbbbb'), true);
    assert.equal(removeWorktree(r.root, where, { force: true }).removed, true, 'force takes it');
});

test('a junction inside goes with the tree and its target survives @slow', () => {
    const r = repo();
    const where = tree(r, 'cccccccc');
    const outside = tmp('fankeel-wtrm-outside-');
    fs.writeFileSync(path.join(outside, 'keep.txt'), 'keep');
    junction(outside, path.join(where, 'node_modules'));
    const res = removeWorktree(r.root, where);
    assert.deepEqual(res, { removed: true, left: false, refused: null });
    assert.equal(fs.existsSync(where), false);
    assert.equal(fs.readFileSync(path.join(outside, 'keep.txt'), 'utf8'), 'keep');
});

// git lists the tree under its real path; asked through a junctioned parent,
// a plain path compare read git's dirty-tree refusal as "already unregistered".
test('a tracked edit asked through another form of the path is refused and the tree kept @slow', () => {
    const r = repo();
    const realParent = tmp('fankeel-wtrm-real-');
    const link = path.join(tmp('fankeel-wtrm-link-'), 'via');
    junction(realParent, link);
    const where = path.join(link, 'eeeeeeee');
    r.git('worktree', 'add', '-q', '-b', 'fk/eeeeeeee', where);
    fs.writeFileSync(path.join(where, 'a.txt'), 'edited\n');
    const t0 = Date.now();
    const res = removeWorktree(r.root, where);
    assert.equal(res.removed, false);
    assert.equal(typeof res.refused, 'string');
    assert.equal(fs.readFileSync(path.join(where, 'a.txt'), 'utf8'), 'edited\n');
    assert.equal(registered(r, 'eeeeeeee'), true);
    // Only a tree read as still registered gets the second try.
    if (process.platform === 'win32') assert.ok(Date.now() - t0 >= 1000, 'the Windows retry ran');
});

// With its .git file gone, git refuses the tree and still lists it under the real
// path, so whether the directory goes is decided by the listing alone.
test('a refused tree with no .git, asked through another form of the path, is not deleted @slow', () => {
    const r = repo();
    const realParent = tmp('fankeel-wtrm-real-');
    const link = path.join(tmp('fankeel-wtrm-link-'), 'via');
    junction(realParent, link);
    const where = path.join(link, 'gggggggg');
    r.git('worktree', 'add', '-q', '-b', 'fk/gggggggg', where);
    fs.writeFileSync(path.join(where, 'work.txt'), 'unsaved\n');
    fs.rmSync(path.join(where, '.git'));
    const res = removeWorktree(r.root, where, { force: true });
    assert.equal(res.removed, false);
    assert.equal(typeof res.refused, 'string');
    assert.equal(fs.readFileSync(path.join(where, 'work.txt'), 'utf8'), 'unsaved\n');
    assert.equal(registered(r, 'gggggggg'), true);
});

// Git for Windows without core.longpaths cannot reach a path past 260 characters:
// `worktree remove` deletes what it can, unregisters the tree anyway and exits 255.
test('git failing after it unregistered the tree still ends with the directory gone @slow', { skip: process.platform !== 'win32' && 'the 260-character limit is Git for Windows\'' }, () => {
    const r = repo();
    r.git('config', 'core.longpaths', 'false');
    const where = tree(r, 'dddddddd');
    const deep = path.join(where, 'node_modules', ...Array(30).fill('d'.repeat(10)));
    fs.mkdirSync(deep, { recursive: true });
    fs.writeFileSync(path.join(deep, 'f.txt'), 'f');
    assert.deepEqual(removeWorktree(r.root, where), { removed: true, left: false, refused: null });
    assert.equal(fs.existsSync(where), false);
    assert.equal(registered(r, 'dddddddd'), false);
});

test('a root git cannot list is refused and the directory left alone', () => {
    const dir = tmp('fankeel-wtrm-norepo-');
    fs.writeFileSync(path.join(dir, 'keep.txt'), 'keep');
    const res = removeWorktree(path.join(dir, 'missing-root'), dir);
    assert.equal(res.removed, false);
    assert.equal(typeof res.refused, 'string');
    assert.equal(fs.readFileSync(path.join(dir, 'keep.txt'), 'utf8'), 'keep');
});
