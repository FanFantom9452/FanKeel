'use strict';

// docs/99-archive/2026-11-14-land-log-design.md §1-2.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');
const landlog = require('../lib/landlog.js');

const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const B = 'bbbbbbbb-1111-2222-3333-444444444444';
const { execFileSync } = require('node:child_process');
const CFG = tmp('fankeel-landlog-cfg-');
process.env.CLAUDE_CONFIG_DIR = CFG;
const land = require('../scripts/land.js');
const version = require('../scripts/version.js');
const record = require('../scripts/record.js');
const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const RECORD = path.join(__dirname, '..', 'scripts', 'record.js');
const ENV = Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: CFG });
const FIELDS = ['要求: 把這個改動落地。', '做了什麼:', '  - 合併了任務分支', '為什麼這樣做: 照計畫走。',
    '驗過・沒驗過: 測試跑過；沒有真的推上去。', '還剩什麼: 沒有。', ''].join('\n');

function git(dir, ...args) {
    return execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
}

// A repository with a version to bump, its profile opening a worktree, and a task started in it.
function started() {
    const dir = tmp('fankeel-landlog-e2e-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'one\ntwo\n');
    fs.writeFileSync(path.join(dir, 'package.json'), '{\n  "name": "x",\n  "version": "0.1.0"\n}\n');
    fs.mkdirSync(path.join(dir, '.claude-plugin'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.claude-plugin', 'plugin.json'), '{\n  "name": "x",\n  "version": "0.1.0"\n}\n');
    fs.mkdirSync(path.join(dir, 'docs', '90-agent'), { recursive: true });
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'sessions/\nworktrees/\nstation.bat\nstation.sh\nbuild/\n');
    fs.writeFileSync(path.join(dir, '.fankeel', 'profile.json'), JSON.stringify({ worktree: 'true' }) + '\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'base');
    execFileSync(process.execPath, [TASK, 'start', '--session', A, '--task', 'ship it', '--class', 'bounded', '--root', dir, '--claude-dir', CFG],
        { encoding: 'utf8', env: ENV });
    return { dir, wt: path.join(dir, '.fankeel', 'worktrees', 'aaaaaaaa') };
}

const recordWrite = (dir) => execFileSync(process.execPath, [RECORD, 'write', '--session', A, '--root', dir, '--config-dir', CFG],
    { encoding: 'utf8', input: FIELDS, env: ENV });

test('begin and done append one line each; state keeps the done and its data', () => {
    const file = path.join(tmp('fankeel-landlog-'), 'task-x', 'land-log.jsonl');
    assert.equal(landlog.begin(file, 'merge', { base: 'b1' }), true);
    landlog.done(file, 'merge', { base: 'b1', sha: 's1' });
    landlog.begin(file, 'version', { from: '0.1.0', to: '0.2.0' });
    const lines = fs.readFileSync(file, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    assert.deepEqual(lines.map((l) => l.step + ' ' + l.phase), ['merge begin', 'merge done', 'version begin']);
    assert.ok(lines.every((l) => Number.isFinite(Date.parse(l.at))));
    assert.deepEqual(landlog.state(file), {
        merge: { phase: 'done', data: { base: 'b1', sha: 's1' } },
        version: { phase: 'begin', data: { from: '0.1.0', to: '0.2.0' } },
    });
});

test('a begin after a done does not reopen the step', () => {
    const file = path.join(tmp('fankeel-landlog-'), 'land-log.jsonl');
    landlog.begin(file, 'merge', { base: 'b1' });
    landlog.done(file, 'merge', { sha: 's1' });
    landlog.begin(file, 'merge', { base: 'b2' });
    assert.deepEqual(landlog.state(file).merge, { phase: 'done', data: { sha: 's1' } });
});

test('a torn last line is skipped, and a missing file has no steps', () => {
    const file = path.join(tmp('fankeel-landlog-'), 'land-log.jsonl');
    assert.deepEqual(landlog.state(file), {});
    landlog.done(file, 'record', { anchor: 'r-1' });
    fs.appendFileSync(file, '{"step":"card","pha');
    assert.deepEqual(landlog.state(file), { record: { phase: 'done', data: { anchor: 'r-1' } } });
});

test('a null file is a task with no directory: nothing written, no steps', () => {
    assert.equal(landlog.begin(null, 'merge', {}), false);
    assert.equal(landlog.done(null, 'merge', {}), false);
    assert.deepEqual(landlog.state(null), {});
    assert.equal(landlog.fileFor('/x', { started: 'not a date' }), null);
});

// profile-priority §3: the merged main's test run is a land-log step of its own.
test('a test line is kept, and the latest test run stands where the first done of any other step does', () => {
    const file = path.join(tmp('fankeel-landlog-'), 'land-log.jsonl');
    assert.ok(landlog.STEPS.includes('test'));
    landlog.done(file, 'test', { sha: 's1', tree: '/m', ok: false, pass: 1, fail: 1 });
    landlog.done(file, 'test', { sha: 's2', tree: '/m', ok: true, pass: 2, fail: 0 });
    assert.deepEqual(landlog.entries(file).map((r) => r.step + ' ' + r.data.sha), ['test s1', 'test s2']);
    assert.deepEqual(landlog.state(file).test, { phase: 'done', data: { sha: 's2', tree: '/m', ok: true, pass: 2, fail: 0 } });
});

test('the land lock: taken when free, kept by its holder, refused to another while the holder lives', () => {
    const root = tmp('fankeel-landlock-');
    registry.ensureLayout(root);
    registry.writeSession(root, A, { task: 'ship it', stage: 'land', active: true, claims: [],
        started: new Date().toISOString(), updated: new Date().toISOString() });
    assert.deepEqual(landlog.takeLock(root, A), { ok: true });
    assert.equal(landlog.readLock(root).session, A);
    assert.deepEqual(landlog.takeLock(root, A), { ok: true });
    assert.deepEqual(landlog.takeLock(root, B), { ok: false, holder: { session: A, task: 'ship it', stage: 'land' } });
    assert.match(fs.readFileSync(path.join(root, '.fankeel', '.gitignore'), 'utf8'), /^land\.lock$/m);
});

test('an ended holder, or one older than an hour, is taken over; only the holder drops it', () => {
    const root = tmp('fankeel-landlock-');
    registry.ensureLayout(root);
    registry.writeSession(root, A, { task: 'ship it', stage: 'land', active: false, claims: [],
        started: new Date().toISOString(), updated: new Date().toISOString() });
    assert.deepEqual(landlog.takeLock(root, A), { ok: true });
    assert.deepEqual(landlog.takeLock(root, B), { ok: true });
    assert.equal(landlog.readLock(root).session, B);
    registry.writeSession(root, B, { task: 'other', stage: 'land', active: true, claims: [],
        started: new Date().toISOString(), updated: new Date().toISOString() });
    fs.writeFileSync(landlog.lockPath(root), JSON.stringify({ session: B, pid: 1, at: new Date(Date.now() - 2 * 3600e3).toISOString() }) + '\n');
    assert.deepEqual(landlog.takeLock(root, A), { ok: true });
    assert.equal(landlog.dropLock(root, B), false);
    assert.equal(landlog.dropLock(root, A), true);
    assert.equal(landlog.readLock(root), null);
});

// The design's 成功條件, first bullet: stopped after merge and version, run again from the top.
test('interrupted after merge and version, a rerun bumps once, files one record and logs one done per step @slow', () => {
    const { dir, wt } = started();
    fs.writeFileSync(path.join(wt, 'a.txt'), 'one\nTWO\n');
    git(wt, 'commit', '-qam', 'feat: in the worktree');
    const merged = land.main(['merge', '--session', A, '--root', dir]);
    assert.equal(merged.code, 0, merged.text);
    const bumped = version.main(['0.2.0', '--session', A], dir);
    assert.equal(bumped.code, 0, bumped.text);
    // profile-priority §3: the bump no longer drops the land lock; land.js release does.
    assert.equal(landlog.readLock(dir).session, A);
    // the session stops here; the rerun walks the whole order again
    const head = git(dir, 'rev-parse', 'HEAD');
    assert.deepEqual(land.main(['merge', '--session', A, '--root', dir]), { text: 'already done: merge ' + head, code: 0 });
    const again = version.main(['0.2.0', '--session', A], dir);
    assert.equal(again.code, 0, again.text);
    assert.match(again.text, /\(already\)/);
    const other = version.main(['0.3.0', '--session', A], dir);
    assert.equal(other.code, 1);
    assert.equal(other.text, 'fankeel version — the land-log has version done at 0.1.0 -> 0.2.0; 0.3.0 not set.');
    assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).version, '0.2.0');
    const first = recordWrite(dir);
    const filed = /^filed: (\S+)#(\S+)$/m.exec(first);
    assert.ok(filed, first);
    assert.equal(recordWrite(dir), 'already done: record ' + filed[2] + '\n');
    const month = fs.readFileSync(path.join(dir, ...filed[1].split('/')), 'utf8');
    assert.equal((month.match(/<a id="r-/g) || []).length, 1);
    const data = registry.readSession(dir, A);
    const closing = record.fileClosing({ root: dir, projectRoot: dir, sessionId: A, data });
    record.fileClosing({ root: dir, projectRoot: dir, sessionId: A, data });
    const dones = fs.readFileSync(landlog.fileFor(dir, data), 'utf8').trim().split('\n')
        .map((l) => JSON.parse(l)).filter((r) => r.phase === 'done').map((r) => r.step).sort();
    assert.deepEqual(dones, ['card', 'merge', 'record', 'version'], closing.join('\n'));
    assert.match(land.main(['resume', '--session', A, '--root', dir]).text.split('\n').pop(),
        /^next: node \S+\/land\.js release --session aaaaaaaa-1111-2222-3333-444444444444$/);
    assert.equal(land.main(['release', '--session', A, '--root', dir, '--command', 'node -e 0']).code, 0);
    assert.equal(landlog.readLock(dir), null);
    assert.equal(land.main(['resume', '--session', A, '--root', dir]).text.split('\n').pop(), 'next: none');
});

test('version.js with no --session finds the landing session by its lock, and a task with no land-log bumps as before @slow', () => {
    const { dir, wt } = started();
    fs.writeFileSync(path.join(wt, 'a.txt'), 'one\nTWO\n');
    git(wt, 'commit', '-qam', 'feat: in the worktree');
    assert.equal(land.main(['merge', '--session', A, '--root', dir]).code, 0);
    assert.equal(version.main(['0.2.0'], dir).code, 0);
    assert.equal(landlog.readLock(dir).session, A);
    assert.deepEqual(landlog.state(landlog.fileFor(dir, registry.readSession(dir, A))).version,
        { phase: 'done', data: { from: '0.1.0', to: '0.2.0' } });
    // The lock still names A until release, so a second bump is A's and is refused.
    const held = version.main(['0.3.0'], dir);
    assert.equal(held.code, 1);
    assert.equal(held.text, 'fankeel version — the land-log has version done at 0.1.0 -> 0.2.0; 0.3.0 not set.');
    assert.equal(land.main(['release', '--session', A, '--root', dir, '--command', 'node -e 0']).code, 0);
    assert.equal(landlog.readLock(dir), null);
    assert.equal(version.main(['0.3.0'], dir).code, 0);
});

test('a merge begun and never logged done, whose branch HEAD does not have, is made again @slow', () => {
    const { dir, wt } = started();
    fs.writeFileSync(path.join(wt, 'a.txt'), 'one\ntwo\nTHREE\n');
    git(wt, 'commit', '-qam', 'feat: in the worktree');
    const base = git(dir, 'rev-parse', 'HEAD');
    const file = landlog.fileFor(dir, registry.readSession(dir, A));
    landlog.begin(file, 'merge', { base });
    const res = land.main(['merge', '--session', A, '--root', dir]);
    assert.equal(res.code, 0, res.text);
    const head = git(dir, 'rev-parse', 'HEAD');
    assert.notEqual(head, base);
    assert.equal(git(dir, 'rev-list', '--parents', '-n', '1', 'HEAD').split(' ').length, 3, 'a merge commit was made');
    assert.deepEqual(landlog.state(file).merge, { phase: 'done', data: { base, sha: head } });
});

test('a log that cannot be read for a reason other than ENOENT throws with its code; a missing one is empty', () => {
    const file = path.join(tmp('fankeel-landlog-'), 'land-log.jsonl');
    assert.deepEqual(landlog.state(file), {});
    fs.mkdirSync(file);
    assert.throws(() => landlog.state(file), { code: 'EISDIR' });
});

test('version.js with an unreadable land-log names the file and code, returns non-zero, and never bumps, however often it runs @slow', () => {
    const { dir } = started();
    const file = landlog.fileFor(dir, registry.readSession(dir, A));
    fs.mkdirSync(file, { recursive: true });
    const pkg = path.join(dir, 'package.json');
    const before = fs.readFileSync(pkg, 'utf8');
    for (let i = 0; i < 2; i++) {
        const r = version.main(['0.2.0', '--session', A], dir);
        assert.equal(r.code, 1);
        assert.match(r.text, /land-log\.jsonl/);
        assert.match(r.text, /EISDIR/);
        assert.equal(fs.readFileSync(pkg, 'utf8'), before);
    }
});
