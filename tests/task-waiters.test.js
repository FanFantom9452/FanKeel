'use strict';
// docs/90-agent/plans/2026-11-13-neighbour-waiter-design.md §3-4: the session
// a waiter waits on sees it — on every prompt, at land, and at down, which
// refuses while one waits — and a neighbour presumed gone drops out of the
// display readers.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { answerGate } = require('./gate-answered.js');

const ROOT = path.join(__dirname, '..');
const TASK = path.join(ROOT, 'scripts', 'task.js');
const HOOK = path.join(ROOT, 'hooks', 'inject.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const WAITER = 'bbbbbbbb-0000-4000-8000-000000000002';
const GHOST = 'cccccccc-0000-4000-8000-000000000003';

const ago = (ms) => new Date(Date.now() - ms).toISOString();

function seed(dir, sessionId, over) {
    const sessions = path.join(dir, '.fankeel', 'sessions');
    fs.mkdirSync(sessions, { recursive: true });
    const data = Object.assign({
        task: 'owns the red test',
        claims: [],
        stage: 'build',
        active: true,
        started: ago(2 * 3600e3),
        updated: ago(60e3),
    }, over);
    fs.writeFileSync(path.join(sessions, sessionId + '.json'), JSON.stringify(data, null, 2) + '\n');
}

// An empty config dir: liveness cannot be measured, so every fresh entry is
// live; the waiter's `pid` is this test process, which is running.
const waitingOnMine = () => ({
    task: 'waits on the red',
    stage: 'land',
    waitingFor: { session: MINE, why: 'red on main', since: ago(30e3), pid: process.pid },
});

function task(dir, args) {
    answerGate(dir, args);
    const cfg = path.join(dir, 'cfg');
    return execFileSync(process.execPath, [TASK, ...args, '--root', dir, '--claude-dir', cfg],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
}
const entry = (dir, id) => JSON.parse(fs.readFileSync(path.join(dir, '.fankeel', 'sessions', id + '.json'), 'utf8'));
const refused = (fn, re) => assert.throws(fn, (e) => re.test(String(e.stdout)));

test('down refuses while a live session waits on this one, and --force stands down anyway', () => {
    const dir = tmp('fankeel-waiters-');
    seed(dir, MINE, {});
    seed(dir, WAITER, waitingOnMine());
    refused(() => task(dir, ['down', '--session', MINE]), /fankeel — not stood down\. 有 1 個 session 在等你：bbbbbbbb red on main/);
    assert.equal(entry(dir, MINE).active, true);
    assert.match(task(dir, ['down', '--session', MINE, '--force']), /fankeel — stood down: owns the red test/);
    assert.equal(entry(dir, MINE).active, false);
});

test('down with nobody waiting stands down as before', () => {
    const dir = tmp('fankeel-waiters-');
    seed(dir, MINE, {});
    seed(dir, WAITER, { task: 'waits on someone else' });
    assert.match(task(dir, ['down', '--session', MINE]), /fankeel — stood down: owns the red test/);
});

test('every prompt of the holder says who waits on it', () => {
    const dir = tmp('fankeel-waiters-');
    seed(dir, MINE, {});
    seed(dir, WAITER, waitingOnMine());
    const out = execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify({ session_id: MINE, cwd: dir }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-'), FANKEEL_SERVE: 'off' }),
    });
    assert.match(out, /有 1 個 session 在等你：bbbbbbbb red on main/);
});

test('show drops a neighbour presumed gone from other live sessions, and keeps a fresh one', () => {
    const dir = tmp('fankeel-waiters-');
    seed(dir, MINE, {});
    seed(dir, WAITER, { task: 'fresh neighbour' });
    seed(dir, GHOST, { task: 'silent neighbour', updated: ago(13 * 3600e3) });
    const out = task(dir, ['show', '--session', MINE]);
    const section = (out.split('other live sessions:')[1] || '').split('\n\n')[0];
    assert.match(section, /fresh neighbour/);
    assert.doesNotMatch(section, /silent neighbour/);
});

test('land ends with who waits on it', () => {
    const dir = tmp('fankeel-waiters-');
    seed(dir, MINE, { stage: 'land' });
    seed(dir, WAITER, waitingOnMine());
    const out = task(dir, ['land', 'keep', '--session', MINE]);
    assert.match(out, /^fankeel — land: keep/);
    assert.match(out, /\n有 1 個 session 在等你：bbbbbbbb red on main\nnotify: bbbbbbbb 沒有 host — 它的 wait\.js 會自己醒\s*$/);
});

// A pid no JSON value converts to a number makes waitersOn throw: the one way
// a fixture reaches the read failing.
test('land says it could not read its waiters, and lands anyway', () => {
    const dir = tmp('fankeel-waiters-');
    seed(dir, MINE, { stage: 'land' });
    const bad = waitingOnMine();
    bad.waitingFor.pid = { toString: 0, valueOf: 0 };
    seed(dir, WAITER, bad);
    const out = task(dir, ['land', 'keep', '--session', MINE]);
    assert.match(out, /^waiters: not read — \S/m);
    assert.ok(entry(dir, MINE).land, 'the land is still recorded');
});

// Both claim the same file and nobody can measure either; only a neighbour
// heard from inside 12 h counts. A 13 h silence is presumed gone.
function clashing(dir, ghostUpdated) {
    seed(dir, MINE, { claims: ['src/a.js'] });
    seed(dir, GHOST, { task: 'silent neighbour', claims: ['src/a.js'], updated: ghostUpdated });
    task(dir, ['guard', 'ask', '--session', MINE]);
    return fs.readFileSync(path.join(dir, 'cfg', 'modes', MINE, 'fankeel'), 'utf8').trim();
}

test('collisions leaves a presumed-gone neighbour out of the badge', () => {
    assert.equal(clashing(tmp('fankeel-waiters-'), ago(60e3)), 'clash');
    assert.equal(clashing(tmp('fankeel-waiters-'), ago(13 * 3600e3)), 'build');
});

function intending(dir, ghostUpdated) {
    seed(dir, MINE, {});
    seed(dir, GHOST, { task: 'silent neighbour', claims: ['src/a.js'], intends: ['src/a.js'], updated: ghostUpdated });
    const plan = path.join(dir, 'plan.md');
    fs.writeFileSync(plan, '# Plan\n\n## Task 1: x\n\n**Files:**\n- Modify: `src/a.js`\n');
    return task(dir, ['intends', plan, '--session', MINE]);
}

test('intends leaves a presumed-gone neighbour out', () => {
    assert.match(intending(tmp('fankeel-waiters-'), ago(60e3)), /^warn: silent neighbour @ build — src\/a\.js$/m);
    assert.doesNotMatch(intending(tmp('fankeel-waiters-'), ago(13 * 3600e3)), /silent neighbour/);
});

function prompted(dir, ghostUpdated) {
    seed(dir, MINE, { claims: ['src/a.js'] });
    seed(dir, GHOST, { task: 'silent neighbour', claims: ['src/a.js'], updated: ghostUpdated });
    return execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify({ session_id: MINE, cwd: dir }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-'), FANKEEL_SERVE: 'off' }),
    });
}

test('every prompt leaves a presumed-gone neighbour out', () => {
    assert.match(prompted(tmp('fankeel-waiters-'), ago(60e3)), /silent neighbour/);
    assert.doesNotMatch(prompted(tmp('fankeel-waiters-'), ago(13 * 3600e3)), /silent neighbour/);
});
