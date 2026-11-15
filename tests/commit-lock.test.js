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
function handedOver(dir, active = true) {
    const ok = registry.writeSession(repoRoot(dir), SID, {
        active,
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

test('unlockStale keeps a lock a git touched, wrote or removed between the process check and the unlink @slow', () => {
    const dir = repo();
    const touch = (lock) => { const at = new Date(); fs.utimesSync(lock, at, at); };
    // Keeps the old mtime so only the size gives the write away.
    const write = (lock) => { const was = fs.statSync(lock); fs.writeFileSync(lock, 'x'); fs.utimesSync(lock, was.atime, was.mtime); };
    for (const change of [touch, write]) {
        const lock = lockOf(dir, SIX_MIN);
        const r = commit.unlockStale(runner(dir), dir, { away: true, running: () => { change(lock); return false; } });
        assert.equal(r.removed, false);
        assert.ok(r.text.includes("Remove-Item -Force '" + lock + "'"), r.text);
        assert.ok(r.text.endsWith(HINT_END), r.text);
        assert.ok(fs.existsSync(lock), 'a lock taken since the first look stays');
        fs.rmSync(lock);
    }
    const lock = lockOf(dir, SIX_MIN);
    const r = commit.unlockStale(runner(dir), dir, { away: true, running: () => { fs.rmSync(lock); return false; } });
    assert.deepEqual(r, { removed: false, text: null });
});

test('commit.js --unlock only hints for a session record that is no longer active, even with a handover on it @slow', () => {
    const dir = repo();
    const lock = lockOf(dir, SIX_MIN);
    handedOver(dir, false);
    const r = commit.main(['--unlock'], dir, { sessionId: SID, gitRunning: () => false });
    assert.equal(r.code, undefined);
    assert.ok(r.text.includes("Remove-Item -Force '" + lock + "'"), r.text);
    assert.ok(r.text.endsWith(HINT_END), r.text);
    assert.ok(fs.existsSync(lock), 'an inactive record is nobody away');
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

test('during a handover with no git running, a commit blocked by a stale lock removes it, retries and lands @slow', () => {
    const dir = repo();
    const lock = lockOf(dir, SIX_MIN);
    handedOver(dir);
    const file = request('a.txt\n\nfix: a\n');
    const r = commit.main([file], dir, { sessionId: SID, gitRunning: () => false });
    assert.equal(r.code, undefined, r.text);
    const lines = r.text.split('\n');
    assert.match(lines[0], /^[0-9a-f]{40}\.\.[0-9a-f]{40}$/);
    assert.equal(lines[1], 'commit.js: removed stale ' + lock + ' (0 bytes, 6 min, no git running)');
    assert.ok(!fs.existsSync(lock));
    assert.equal(git(dir, 'log', '-1', '--format=%s'), 'fix: a');
    assert.ok(!fs.existsSync(file), 'a landed request file is renamed to .done.md');
});

test('a lock removed before a later step fails is still said after the failure @slow', () => {
    const dir = repo();
    fs.writeFileSync(path.join(dir, 'a.txt'), 'a1\n');
    const lock = lockOf(dir, SIX_MIN);
    handedOver(dir);
    const file = request('a.txt\n\nfix: a\n');
    const r = commit.main([file], dir, { sessionId: SID, gitRunning: () => false });
    assert.equal(r.code, 1);
    const lines = r.text.split('\n');
    assert.equal(lines[0], 'commit.js: nothing to commit in a.txt');
    assert.equal(lines[1], 'commit.js: removed stale ' + lock + ' (0 bytes, 6 min, no git running)');
    assert.ok(!fs.existsSync(lock));
    assert.ok(fs.existsSync(file), 'the request file stays for the retry');
});

test('a running git, or nobody handed over, keeps the lock and the old failure @slow', () => {
    for (const opts of [{ sessionId: SID, gitRunning: () => true }, { sessionId: null, gitRunning: () => false }]) {
        const dir = repo();
        const lock = lockOf(dir, SIX_MIN);
        handedOver(dir);
        const file = request('a.txt\n\nfix: a\n');
        const r = commit.main([file], dir, opts);
        assert.equal(r.code, 1);
        assert.match(r.text, /git add failed/);
        assert.ok(r.text.includes("Remove-Item -Force '" + lock + "'"), r.text);
        assert.ok(r.text.endsWith(HINT_END), r.text);
        assert.ok(!r.text.includes('removed stale'), r.text);
        assert.ok(fs.existsSync(lock));
        assert.ok(fs.existsSync(file), 'the request file stays for the retry');
    }
});

// A worktree of repo() on branch wt1 with a.txt changed there, and a lock at the worktree's own index.
function worktreeOf(dir) {
    git(dir, 'commit', '-qam', 'a2');
    const wt = path.join(tmp('fankeel-commit-lock-wt-'), 'wt');
    git(dir, 'worktree', 'add', '-q', '-b', 'wt1', wt);
    fs.writeFileSync(path.join(wt, 'a.txt'), 'a3\n');
    return wt;
}

function lockIn(wt, ageMs) {
    const lock = path.resolve(wt, git(wt, 'rev-parse', '--git-path', 'index.lock'));
    fs.writeFileSync(lock, '');
    const at = new Date(Date.now() - ageMs);
    fs.utimesSync(lock, at, at);
    return lock;
}

test('a worktree block blocked by its own stale lock during a handover removes it, retries and lands @slow', () => {
    const dir = repo();
    const wt = worktreeOf(dir);
    const lock = lockIn(wt, SIX_MIN);
    handedOver(dir);
    const file = request('worktree ' + wt + '\na.txt\n\nfix: a3\n');
    const r = commit.main([file], dir, { sessionId: SID, gitRunning: () => false });
    assert.equal(r.code, undefined, r.text);
    const lines = r.text.split('\n');
    assert.match(lines[0], /^[0-9a-f]{40}\.\.[0-9a-f]{40}$/);
    assert.equal(lines[1], 'commit.js: removed stale ' + lock + ' (0 bytes, 6 min, no git running)');
    assert.equal(git(dir, 'log', '-1', '--format=%s'), 'fix: a3');
    assert.equal(fs.readFileSync(path.join(dir, 'a.txt'), 'utf8'), 'a3\n');
});

test('a worktree block whose stale lock was removed and whose cherry-pick then conflicts says the conflict, then the removal @slow', () => {
    for (const stale of [true, false]) {
        const dir = repo();
        const wt = worktreeOf(dir);
        fs.writeFileSync(path.join(dir, 'a.txt'), 'a4\n');
        git(dir, 'commit', '-qam', 'a4');
        const lock = stale ? lockIn(wt, SIX_MIN) : null;
        handedOver(dir);
        const file = request('worktree ' + wt + '\na.txt\n\nfix: a3\n');
        const r = commit.main([file], dir, { sessionId: SID, gitRunning: () => false });
        assert.equal(r.code, 1);
        const want = stale ? ['conflict a.txt', 'commit.js: removed stale ' + lock + ' (0 bytes, 6 min, no git running)'] : ['conflict a.txt'];
        assert.deepEqual(r.text.split('\n'), want);
    }
});

test('a lock removed in block 1 is said once, after block 1, and block 2 does not repeat it @slow', () => {
    const dir = repo();
    fs.writeFileSync(path.join(dir, 'b.txt'), 'b1\n');
    const lock = lockOf(dir, SIX_MIN);
    handedOver(dir);
    const file = request('a.txt\n\nfix: a\n\n---\n\nb.txt\n\nfix: b\n');
    const r = commit.main([file], dir, { sessionId: SID, gitRunning: () => false });
    assert.equal(r.code, undefined, r.text);
    const lines = r.text.split('\n');
    assert.equal(lines.length, 3, r.text);
    assert.match(lines[0], /^a\.txt: [0-9a-f]{40}\.\.[0-9a-f]{40}$/);
    assert.equal(lines[1], 'commit.js: removed stale ' + lock + ' (0 bytes, 6 min, no git running)');
    assert.match(lines[2], /^b\.txt: [0-9a-f]{40}\.\.[0-9a-f]{40}$/);
});

test('a worktree block with a running git keeps its lock and its failure ends with the hint @slow', () => {
    const dir = repo();
    const wt = worktreeOf(dir);
    const lock = lockIn(wt, SIX_MIN);
    handedOver(dir);
    const file = request('worktree ' + wt + '\na.txt\n\nfix: a3\n');
    const r = commit.main([file], dir, { sessionId: SID, gitRunning: () => true });
    assert.equal(r.code, 1);
    assert.match(r.text, /git add failed/);
    assert.ok(r.text.includes("Remove-Item -Force '" + lock.replace(/'/g, "''") + "'"), r.text);
    assert.ok(r.text.endsWith(HINT_END), r.text);
    assert.ok(fs.existsSync(lock));
    assert.ok(fs.existsSync(wt), 'the worktree is kept for the resend');
});
