'use strict';
// commit-5: a 0-byte .git/index.lock older than a few minutes, named by git's own failure, gets
// the one PowerShell line that removes it; commit.js never removes it itself.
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

function repo() {
    const dir = tmp('fankeel-commit-lock-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'a1\n');
    git(dir, 'add', '.');
    git(dir, 'commit', '-qm', 'base');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'a2\n');
    return dir;
}

function request(body) {
    const file = path.join(tmp('fankeel-commit-lock-req-'), 'build-commit.md');
    fs.writeFileSync(file, body);
    return file;
}

function lockOf(dir, ageMs) {
    const lock = path.join(dir, '.git', 'index.lock');
    fs.writeFileSync(lock, '');
    const at = new Date(Date.now() - ageMs);
    fs.utimesSync(lock, at, at);
    return lock;
}

const runner = (dir) => (args) => require('node:child_process').spawnSync('git', args, { cwd: dir, encoding: 'utf8' });

test('staleLockHint prints the Remove-Item line for an old empty lock and leaves it in place @slow', () => {
    const dir = repo();
    const lock = lockOf(dir, 20 * 60 * 1000);
    const hint = commit.staleLockHint(runner(dir), dir, "fatal: Unable to create '" + lock + "': File exists.");
    assert.match(hint, /index\.lock is 0 bytes and 20 min old/);
    assert.ok(hint.includes("Remove-Item -Force '" + lock + "'"), hint);
    assert.ok(fs.existsSync(lock), 'commit.js must never delete the lock');
});

test('staleLockHint says nothing for a fresh lock, a non-empty lock, or an error that is not about the lock @slow', () => {
    const dir = repo();
    const lock = lockOf(dir, 10 * 1000);
    assert.equal(commit.staleLockHint(runner(dir), dir, 'Unable to create index.lock: File exists.'), null);
    fs.writeFileSync(lock, 'x');
    const at = new Date(Date.now() - 20 * 60 * 1000);
    fs.utimesSync(lock, at, at);
    assert.equal(commit.staleLockHint(runner(dir), dir, 'Unable to create index.lock: File exists.'), null);
    assert.equal(commit.staleLockHint(runner(dir), dir, 'fatal: pathspec did not match'), null);
});

test('a commit blocked by a stale lock fails with the Remove-Item line and the lock stays @slow', () => {
    const dir = repo();
    const lock = lockOf(dir, 20 * 60 * 1000);
    const file = request('a.txt\n\nfix: a\n');
    const r = commit.main([file], dir);
    assert.equal(r.code, 1);
    assert.match(r.text, /git add failed/);
    assert.ok(r.text.includes("Remove-Item -Force '" + lock + "'"), r.text);
    assert.ok(fs.existsSync(lock));
    assert.ok(fs.existsSync(file), 'the request file stays for the retry');
});
