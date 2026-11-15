'use strict';
// commit-5: a 0-byte .git/index.lock older than a few minutes, named by git's own failure, gets
// the one PowerShell line that removes it. Only while a handover is in force and the injected
// process query says no git is running does commit.js remove it itself (away-stuck design §4).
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

const registry = require('../lib/registry.js');
const { repoRoot } = require('../lib/tracked.js');
const SID = '0123abcd-0000-4000-8000-00000000e10c';
const SIX_MIN = 6 * 60 * 1000;
const HINT_END = '— commit.js removes it itself only during a handover with no git running';

// A session record under the repository with a handover in force (lib/guard.js awayInForce).
function handedOver(dir) {
    const ok = registry.writeSession(repoRoot(dir), SID, {
        active: true,
        handoverAt: new Date().toISOString(),
        preanswer: { answers: {}, stops: [], at: Date.now(), rules: null },
    });
    assert.equal(ok, true);
}

test('gitRunning reads tasklist or pgrep, and says yes whenever it cannot look', () => {
    const fake = (out) => () => out;
    assert.equal(commit.gitRunning(fake({ status: 0, stdout: 'git.exe                      4812 Console    1     12,345 K\r\n' }), 'win32'), true);
    assert.equal(commit.gitRunning(fake({ status: 0, stdout: 'INFO: No tasks are running which match the specified criteria.\r\n' }), 'win32'), false);
    assert.equal(commit.gitRunning(fake({ status: 0, stdout: '資訊: 沒有執行中的工作符合指定的準則。\r\n' }), 'win32'), false);
    assert.equal(commit.gitRunning(fake({ status: 1, stdout: '' }), 'win32'), true);
    assert.equal(commit.gitRunning(fake({ status: null, error: new Error('ENOENT') }), 'win32'), true);
    assert.equal(commit.gitRunning(() => { throw new Error('boom'); }, 'linux'), true);
    assert.equal(commit.gitRunning(fake(null), 'linux'), true);
    assert.equal(commit.gitRunning(fake({ status: 0, stdout: '4812\n' }), 'linux'), true);
    assert.equal(commit.gitRunning(fake({ status: 1, stdout: '' }), 'linux'), false);
    assert.equal(commit.gitRunning(fake({ status: 2, stdout: '' }), 'linux'), true);
    const seen = [];
    commit.gitRunning((cmd, args) => { seen.push([cmd].concat(args).join(' ')); return { status: 1 }; }, 'darwin');
    commit.gitRunning((cmd, args) => { seen.push([cmd].concat(args).join(' ')); return { status: 0, stdout: '' }; }, 'win32');
    assert.deepEqual(seen, ['pgrep -x git', 'tasklist /FI IMAGENAME eq git.exe /NH']);
});

test('unlockStale removes an old empty lock only when away and no git runs @slow', () => {
    const dir = repo();
    let lock = lockOf(dir, SIX_MIN);
    const kept = commit.unlockStale(runner(dir), dir, { away: true, running: () => true });
    assert.equal(kept.removed, false);
    assert.ok(kept.text.includes("Remove-Item -Force '" + lock + "'"), kept.text);
    assert.ok(kept.text.endsWith(HINT_END), kept.text);
    assert.ok(fs.existsSync(lock), 'a running git keeps the lock');
    const here = commit.unlockStale(runner(dir), dir, { away: false, running: () => false });
    assert.equal(here.removed, false);
    assert.match(here.text, /index\.lock is 0 bytes and 6 min old/);
    assert.ok(fs.existsSync(lock), 'a user who is here deletes it themselves');
    const gone = commit.unlockStale(runner(dir), dir, { away: true, running: () => false });
    assert.equal(gone.removed, true);
    assert.equal(gone.text, 'commit.js: removed stale ' + lock + ' (0 bytes, 6 min, no git running)');
    assert.ok(!fs.existsSync(lock));
    assert.deepEqual(commit.unlockStale(runner(dir), dir, { away: true, running: () => false }), { removed: false, text: null });
    lock = lockOf(dir, 10 * 1000);
    assert.deepEqual(commit.unlockStale(runner(dir), dir, { away: true, running: () => false }), { removed: false, text: null });
    assert.ok(fs.existsSync(lock), 'a young lock is nobody\'s to remove');
});

test('commit.js --unlock removes the lock during a handover and only hints otherwise, exit 0 in a repo and 1 outside @slow', () => {
    const dir = repo();
    const lock = lockOf(dir, SIX_MIN);
    const here = commit.main(['--unlock'], dir, { sessionId: null, gitRunning: () => false });
    assert.equal(here.code, undefined);
    assert.ok(here.text.includes("Remove-Item -Force '" + lock + "'"), here.text);
    assert.ok(here.text.endsWith(HINT_END), here.text);
    assert.ok(fs.existsSync(lock));
    handedOver(dir);
    const busy = commit.main(['--unlock'], dir, { sessionId: SID, gitRunning: () => true });
    assert.equal(busy.code, undefined);
    assert.ok(fs.existsSync(lock), 'a running git keeps it even during a handover');
    const away = commit.main(['--unlock'], dir, { sessionId: SID, gitRunning: () => false });
    assert.equal(away.code, undefined);
    assert.equal(away.text, 'commit.js: removed stale ' + lock + ' (0 bytes, 6 min, no git running)');
    assert.ok(!fs.existsSync(lock));
    assert.deepEqual(commit.main(['--unlock'], dir, { sessionId: SID, gitRunning: () => false }), { text: 'commit.js: no stale index.lock' });
    const outside = commit.main(['--unlock'], tmp('fankeel-commit-lock-out-'), { sessionId: null, gitRunning: () => false });
    assert.equal(outside.code, 1);
    assert.match(outside.text, /^commit\.js: not inside a git repository/);
});

test('staleLockHint prints the Remove-Item line for an old empty lock and leaves it in place @slow', () => {
    const dir = repo();
    const lock = lockOf(dir, 20 * 60 * 1000);
    const hint = commit.staleLockHint(runner(dir), dir, "fatal: Unable to create '" + lock + "': File exists.");
    assert.match(hint, /index\.lock is 0 bytes and 20 min old/);
    assert.ok(hint.includes("Remove-Item -Force '" + lock + "'"), hint);
    assert.ok(hint.endsWith('— commit.js removes it itself only during a handover with no git running'), hint);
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
