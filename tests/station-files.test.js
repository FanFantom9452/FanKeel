'use strict';
// lib/files.js — the 檔案 page's rules (docs/90-agent/plans/2026-11-19-station-redesign-design.md §4):
// only files the tracked list names, no `..`, FILE_MAX on what is read or written, a live session's
// claim warned before a save. And the write route is LOCAL, so a paired phone gets 403.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const files = require('../lib/files.js');
const remote = require('../lib/remote.js');
const tmp = require('./tmp.js');

function repo() {
    const dir = tmp('fankeel-files-');
    const g = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false', ...a], { cwd: dir, stdio: 'ignore' });
    g('init', '-q');
    fs.mkdirSync(path.join(dir, 'src', 'deep'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'src', 'a.js'), 'one\ntwo\nthree\n');
    fs.writeFileSync(path.join(dir, 'src', 'deep', 'b.md'), '# b\n');
    fs.writeFileSync(path.join(dir, 'bin.dat'), Buffer.from([0, 1, 2, 3]));
    fs.writeFileSync(path.join(dir, 'README.md'), 'hello\n');
    fs.writeFileSync(path.join(dir, '.gitignore'), 'secret.txt\n');
    g('add', '-A');
    g('commit', '-q', '-m', 'first');
    const sha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim();
    fs.writeFileSync(path.join(dir, 'src', 'a.js'), 'one\nTWO\nthree\n');
    fs.writeFileSync(path.join(dir, 'new.txt'), 'fresh\n');
    fs.writeFileSync(path.join(dir, 'secret.txt'), 'x\n');
    return { dir, sha };
}
const W = { kind: 'worktree' };
const paths = (out) => out.entries.map((e) => e.path);

test('changes against HEAD: modified with +/-, untracked as A, ignored left out', () => {
    const { dir } = repo();
    const out = files.tree(dir, { mode: 'changes', scope: W, path: '', claims: [] });
    assert.deepEqual(paths(out), ['new.txt', 'src/a.js']);
    const a = out.entries.find((e) => e.path === 'src/a.js');
    assert.deepEqual(a, { path: 'src/a.js', kind: 'file', status: 'M', add: 1, del: 1, claimedBy: null });
    assert.equal(out.entries.find((e) => e.path === 'new.txt').status, 'A');
});

test('changes of one commit, the root commit included', () => {
    const { dir, sha } = repo();
    const out = files.tree(dir, { mode: 'changes', scope: { kind: 'commit', sha }, path: '', claims: [] });
    const a = out.entries.find((e) => e.path === 'src/a.js');
    assert.equal(a.status, 'A');
    assert.equal(a.add, 3);
    assert.equal(a.del, 0);
    assert.ok(!paths(out).includes('new.txt'));
});

test('flat lists every tracked file; tree lists one folder, folders first; path walks up from a file', () => {
    const { dir } = repo();
    const flat = files.tree(dir, { mode: 'flat', scope: W, path: '', claims: [] });
    for (const p of ['README.md', 'src/a.js', 'src/deep/b.md', 'new.txt']) assert.ok(paths(flat).includes(p), p);
    assert.ok(!paths(flat).includes('secret.txt'));
    assert.ok(flat.entries.every((e) => e.kind === 'file'));
    const top = files.tree(dir, { mode: 'tree', scope: W, path: '', claims: [] });
    assert.deepEqual(top.entries[0], { path: 'src', kind: 'dir', status: null, add: null, del: null, claimedBy: null });
    const src = files.tree(dir, { mode: 'tree', scope: W, path: 'src', claims: [] });
    assert.deepEqual(paths(src), ['src/deep', 'src/a.js']);
    assert.equal(src.entries[1].status, 'M');
    const up = files.tree(dir, { mode: 'path', scope: W, path: 'src/deep/b.md', claims: [] });
    assert.deepEqual(paths(up), ['src', 'src/deep', 'src/deep/b.md']);
});

test('a bad mode or a path with .. is null', () => {
    const { dir } = repo();
    assert.equal(files.tree(dir, { mode: 'all', scope: W, path: '', claims: [] }), null);
    assert.equal(files.tree(dir, { mode: 'tree', scope: W, path: '../x', claims: [] }), null);
});

test('read: text, binary, too big, refused, and who claims it', () => {
    const { dir } = repo();
    const claims = [{ id: 's1', abs: path.join(dir, 'src') }];
    assert.deepEqual(files.readFile(dir, 'src/a.js', claims), { path: 'src/a.js', size: 14, binary: false, tooBig: false, text: 'one\nTWO\nthree\n', claimedBy: 's1' });
    const bin = files.readFile(dir, 'bin.dat', []);
    assert.equal(bin.binary, true);
    assert.equal(bin.text, null);
    fs.writeFileSync(path.join(dir, 'big.txt'), 'a'.repeat(files.FILE_MAX + 1));
    const big = files.readFile(dir, 'big.txt', []);
    assert.equal(big.tooBig, true);
    assert.equal(big.text, null);
    for (const bad of ['../x', 'secret.txt', '/etc/passwd', 'src\\a.js', 'C:/x', 'src/./a.js', 'nope.js']) assert.equal(files.readFile(dir, bad, []), null, bad);
    assert.deepEqual(files.readRaw(dir, 'bin.dat'), Buffer.from([0, 1, 2, 3]));
    assert.equal(files.readRaw(dir, 'big.txt'), null);
});

test('diff: worktree hunks, an untracked file as all-added, one commit', () => {
    const { dir, sha } = repo();
    const d = files.diffOf(dir, 'src/a.js', W);
    assert.equal(d.path, 'src/a.js');
    assert.equal(d.hunks.length, 1);
    assert.equal(d.hunks[0].oldStart, 1);
    assert.deepEqual(d.hunks[0].lines, [' one', '-two', '+TWO', ' three']);
    assert.deepEqual(files.diffOf(dir, 'new.txt', W).hunks, [{ oldStart: 0, newStart: 1, lines: ['+fresh'] }]);
    assert.deepEqual(files.diffOf(dir, 'README.md', { kind: 'commit', sha }).hunks, [{ oldStart: 0, newStart: 1, lines: ['+hello'] }]);
    assert.deepEqual(files.diffOf(dir, 'README.md', W).hunks, []);
    assert.equal(files.diffOf(dir, '../x', W), null);
});

test('search by name and by text, untracked files included', () => {
    const { dir } = repo();
    assert.deepEqual(files.search(dir, 'DEEP', 'name').hits, [{ path: 'src/deep/b.md', line: null, text: null }]);
    assert.deepEqual(files.search(dir, 'two', 'text').hits, [{ path: 'src/a.js', line: 2, text: 'TWO' }]);
    assert.deepEqual(files.search(dir, 'fresh', 'text').hits, [{ path: 'new.txt', line: 1, text: 'fresh' }]);
    assert.deepEqual(files.search(dir, '   ', 'text').hits, []);
});

test('save: a claim stops it unless forced; binary, ignored, missing and .. are refused', () => {
    const { dir } = repo();
    const claims = [{ id: 's1', abs: path.join(dir, 'src', 'a.js') }];
    assert.deepEqual(files.saveFile(dir, 'src/a.js', 'x\n', { claims, now: 5 }), { ok: false, reason: 'claimed', by: 's1' });
    assert.equal(fs.readFileSync(path.join(dir, 'src', 'a.js'), 'utf8'), 'one\nTWO\nthree\n');
    assert.deepEqual(files.saveFile(dir, 'src/a.js', 'x\n', { claims, force: true, now: 5 }), { ok: true, savedAt: 5 });
    assert.equal(fs.readFileSync(path.join(dir, 'src', 'a.js'), 'utf8'), 'x\n');
    for (const bad of ['bin.dat', 'secret.txt', 'nope.js', '../x']) assert.deepEqual(files.saveFile(dir, bad, 'x', { claims: [] }), { ok: false, reason: 'refused' }, bad);
    assert.deepEqual(files.saveFile(dir, 'README.md', 'a'.repeat(files.FILE_MAX + 1), { claims: [] }), { ok: false, reason: 'refused' });
});

test('claims: every session not down, or one session by id; scope parses three ways', () => {
    const root = path.resolve('/w');
    const model = { registries: [{ root, sessions: [
        { sessionId: 's1', state: 'live', project: 'p', claims: ['src/a.js'] },
        { sessionId: 's2', state: 'down', project: '', claims: ['README.md'] },
    ] }, { root: path.resolve('/gone'), gone: true, sessions: [{ sessionId: 's3', state: 'live', claims: ['x'] }] }] };
    assert.deepEqual(files.claimList(model), [
        { id: 's1', abs: path.resolve(root, 'src/a.js') },
        { id: 's1', abs: path.resolve(root, 'p', 'src/a.js') },
    ]);
    assert.deepEqual(files.claimList(model, 's2'), [{ id: 's2', abs: path.resolve(root, 'README.md') }]);
    assert.deepEqual(files.parseScope('worktree', model), { kind: 'worktree' });
    assert.deepEqual(files.parseScope('commit:ABCD1234', model), { kind: 'commit', sha: 'ABCD1234' });
    assert.deepEqual(files.parseScope('session:s2', model), { kind: 'session', claims: files.claimList(model, 's2') });
    for (const bad of ['commit:zz', 'session:', 'head', 'commit:abc']) assert.equal(files.parseScope(bad, model), null, bad);
});

test('a session scope keeps only the changes that session claims', () => {
    const { dir } = repo();
    const scope = { kind: 'session', claims: [{ id: 's1', abs: path.join(dir, 'src') }] };
    assert.deepEqual(paths(files.tree(dir, { mode: 'changes', scope, path: '', claims: [] })), ['src/a.js']);
});

test('the write route is this machine only; the read routes and the deferred bundles need a paired device', () => {
    assert.equal(remote.policy('POST', '/station/files/write'), 'local');
    for (const p of ['/station-v2/editor.js', '/station-v2/review.js', '/station-v2/editor.css', '/station-v2/review.css', '/station/files/tree', '/station/files/read', '/station/files/diff', '/station/files/download', '/station/files/search', '/station/review.json']) {
        assert.equal(remote.policy('GET', p), 'device', p);
    }
});

test('a path is a literal name, never a git pathspec', () => {
    const { dir, sha } = repo();
    assert.deepEqual(files.diffOf(dir, '*', { kind: 'commit', sha }).hunks, []);
    assert.deepEqual(files.diffOf(dir, ':(glob)**', { kind: 'commit', sha }).hunks, []);
});

// A tracked symlink can point anywhere on the disk, so it is neither read nor saved. Windows makes
// a symlink only with a privilege, so lstat is told the file is one.
test('a tracked symlink is neither read nor written', (t) => {
    const { dir } = repo();
    const link = path.join(dir, 'README.md');
    const real = fs.lstatSync;
    t.mock.method(fs, 'lstatSync', (p, ...rest) => {
        const st = real(p, ...rest);
        if (path.resolve(String(p)) !== link) return st;
        return Object.assign(Object.create(Object.getPrototypeOf(st)), st, { isFile: () => false, isSymbolicLink: () => true });
    });
    assert.equal(files.readFile(dir, 'README.md', []), null);
    assert.equal(files.readRaw(dir, 'README.md'), null);
    assert.deepEqual(files.saveFile(dir, 'README.md', 'x\n', { claims: [] }), { ok: false, reason: 'refused' });
    t.mock.restoreAll();
    assert.equal(fs.readFileSync(link, 'utf8'), 'hello\n');
});

test('a file of exactly FILE_MAX bytes is read, downloaded and saved; one byte more is too big', () => {
    const { dir } = repo();
    fs.writeFileSync(path.join(dir, 'edge.txt'), 'a'.repeat(files.FILE_MAX));
    fs.writeFileSync(path.join(dir, 'over.txt'), 'a'.repeat(files.FILE_MAX + 1));
    const edge = files.readFile(dir, 'edge.txt', []);
    assert.equal(edge.tooBig, false);
    assert.equal(edge.text.length, files.FILE_MAX);
    assert.equal(files.readRaw(dir, 'edge.txt').length, files.FILE_MAX);
    assert.equal(files.readFile(dir, 'over.txt', []).tooBig, true);
    assert.deepEqual(files.saveFile(dir, 'README.md', 'b'.repeat(files.FILE_MAX), { claims: [], now: 1 }), { ok: true, savedAt: 1 });
});

test('save counts UTF-8 bytes, not characters', () => {
    const { dir } = repo();
    const text = 'é'.repeat(files.FILE_MAX / 2 + 1);
    assert.ok(text.length < files.FILE_MAX);
    assert.deepEqual(files.saveFile(dir, 'README.md', text, { claims: [] }), { ok: false, reason: 'refused' });
    assert.equal(fs.readFileSync(path.join(dir, 'README.md'), 'utf8'), 'hello\n');
});

test('save refuses a file already over the cap, even with short text', () => {
    const { dir } = repo();
    const huge = path.join(dir, 'huge.txt');
    fs.writeFileSync(huge, 'a'.repeat(3 * 1024 * 1024));
    assert.deepEqual(files.saveFile(dir, 'huge.txt', 'x\n', { claims: [] }), { ok: false, reason: 'refused' });
    assert.equal(fs.statSync(huge).size, 3 * 1024 * 1024);
});

// tree and a commit's diff take the path rule alone, with no tracked list behind it.
test('the path rule alone refuses .., NUL, a leading /, a drive and an empty segment', () => {
    const { dir, sha } = repo();
    const C = { kind: 'commit', sha };
    for (const bad of ['a/../b', 'a\0b', '/abs', 'C:/x', 'a//b', 'src/']) {
        assert.equal(files.tree(dir, { mode: 'tree', scope: W, path: bad, claims: [] }), null, JSON.stringify(bad));
        assert.equal(files.diffOf(dir, bad, C), null, JSON.stringify(bad));
    }
    // A path is never URL-decoded here, so `%2e%2e` is a name no file has, not a step up.
    assert.deepEqual(files.tree(dir, { mode: 'tree', scope: W, path: '%2e%2e', claims: [] }), { entries: [] });
    assert.deepEqual(files.diffOf(dir, '%2e%2e', C), { path: '%2e%2e', hunks: [] });
});

test('a claim matches the file whatever its case on Windows', { skip: process.platform !== 'win32' }, () => {
    const { dir } = repo();
    const claims = [{ id: 's1', abs: path.join(dir.toUpperCase(), 'SRC') }];
    assert.equal(files.readFile(dir, 'src/a.js', claims).claimedBy, 's1');
});

test('two live sessions claim one file: the first claim wins', () => {
    const { dir } = repo();
    const model = { registries: [{ root: dir, sessions: [
        { sessionId: 's1', state: 'live', claims: ['src/a.js'] },
        { sessionId: 's2', state: 'live', claims: ['src'] },
    ] }] };
    assert.equal(files.readFile(dir, 'src/a.js', files.claimList(model)).claimedBy, 's1');
});

test('binary is a NUL within the first 8000 bytes', () => {
    const { dir } = repo();
    fs.writeFileSync(path.join(dir, 'early.dat'), Buffer.concat([Buffer.alloc(7999, 'a'), Buffer.from([0])]));
    fs.writeFileSync(path.join(dir, 'late.txt'), Buffer.concat([Buffer.alloc(8000, 'a'), Buffer.from([0])]));
    assert.equal(files.readFile(dir, 'early.dat', []).binary, true);
    assert.equal(files.readFile(dir, 'late.txt', []).binary, false);
});

test('an empty untracked file has no hunks', () => {
    const { dir } = repo();
    fs.writeFileSync(path.join(dir, 'empty.txt'), '');
    assert.deepEqual(files.diffOf(dir, 'empty.txt', W), { path: 'empty.txt', hunks: [] });
});

test('an unknown commit is null from tree and diff, not an empty commit', () => {
    const { dir } = repo();
    const C = { kind: 'commit', sha: 'deadbeefdeadbeefdeadbeefdeadbeefdeadbeef' };
    assert.equal(files.tree(dir, { mode: 'changes', scope: C, path: '', claims: [] }), null);
    assert.equal(files.diffOf(dir, 'README.md', C), null);
});
