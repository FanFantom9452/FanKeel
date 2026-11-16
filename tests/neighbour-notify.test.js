'use strict';
// docs/90-agent/plans/2026-11-16-neighbour-notify-design.md 證明做完 A+B:
// A pauses on B and `task.js next` prints the wait line; the wait.js that
// line names marks A's waitingFor; B's land prints a notify line for A's host.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const ROOT = path.join(__dirname, '..');
const TASK = path.join(ROOT, 'scripts', 'task.js');
const WAIT = path.join(ROOT, 'scripts', 'wait.js');
const A = 'aaaaaaaa-0000-4000-8000-0000000000a1';
const B = 'bbbbbbbb-0000-4000-8000-0000000000b2';
const C = 'cccccccc-0000-4000-8000-0000000000c3';
const HOST = 'local_aaaa1111-2222-4333-8444-555566667777';
const NEXT = '等 bbbbbbbb：B land';
const WAIT_LINE = /^wait: run in background, then end the turn — node (.+)\/scripts\/wait\.js --for (\S+) --why "(.*)" --session (\S+)$/m;

const ago = (ms) => new Date(Date.now() - ms).toISOString();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function seed(dir, id, over) {
    const sessions = path.join(dir, '.fankeel', 'sessions');
    fs.mkdirSync(sessions, { recursive: true });
    const data = Object.assign({
        task: 'task of ' + id.slice(0, 8),
        claims: [],
        stage: 'build',
        active: true,
        started: ago(2 * 3600e3),
        updated: ago(60e3),
    }, over);
    fs.writeFileSync(path.join(sessions, id + '.json'), JSON.stringify(data, null, 2) + '\n');
}

// An empty config dir: liveness cannot be measured, so every fresh active
// entry is live (tests/task-waiters.test.js does the same).
const cfgOf = (dir) => path.join(dir, 'cfg');
const envOf = (dir) => Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfgOf(dir) });

function task(dir, args) {
    return execFileSync(process.execPath, [TASK, ...args, '--root', dir, '--claude-dir', cfgOf(dir)],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: envOf(dir) });
}
const entry = (dir, id) => JSON.parse(fs.readFileSync(path.join(dir, '.fankeel', 'sessions', id + '.json'), 'utf8'));

test('A pauses on B: next prints the wait line, its wait.js marks waitingFor, B land notifies A\'s host', async () => {
    const dir = tmp('fankeel-nn-');
    seed(dir, A, { task: 'A waits on the red', host: HOST });
    seed(dir, B, { task: 'B fixes the red', stage: 'land' });
    const said = task(dir, ['next', NEXT, '--session', A]);
    const m = WAIT_LINE.exec(said);
    assert.ok(m, said);
    assert.equal(m[2], B);
    assert.equal(m[3], NEXT);
    assert.equal(m[4], A);
    const child = spawn(process.execPath,
        [WAIT, '--for', m[2], '--why', m[3], '--session', m[4], '--root', dir, '--poll', '200', '--max', '30'],
        { env: envOf(dir) });
    const exited = new Promise((resolve) => child.on('exit', resolve));
    try {
        let seen = null;
        for (let i = 0; i < 50 && !seen; i++) {
            await sleep(100);
            seen = entry(dir, A).waitingFor || null;
        }
        assert.ok(seen, 'waitingFor never appeared on A');
        assert.equal(seen.session, B);
        const out = task(dir, ['land', 'keep', '--session', B]);
        assert.match(out, /^fankeel — land: keep/);
        assert.ok(out.includes('notify: SendMessage to=' + HOST
            + ' — "bbbbbbbb（B fixes the red）已 land，你等的「' + NEXT + '」可以重跑了"'), out);
    } finally {
        child.kill();
        await exited;
    }
});

test('next names no wait line when the id8 is not a live neighbour', () => {
    const dir = tmp('fankeel-nn-');
    seed(dir, A, {});
    seed(dir, B, { active: false });
    assert.doesNotMatch(task(dir, ['next', NEXT, '--session', A]), /^wait:/m);
    assert.doesNotMatch(task(dir, ['next', '等 cccccccc：nobody', '--session', A]), /^wait:/m);
    assert.doesNotMatch(task(dir, ['next', 'B land 之後再跑', '--session', A]), /^wait:/m);
});

test('down --force says who waited and prints one notify line per waiter, host or not', () => {
    const dir = tmp('fankeel-nn-');
    seed(dir, B, { task: 'B fixes the red' });
    seed(dir, A, { task: 'A waits', host: HOST, waitingFor: { session: B, why: 'B land', since: ago(30e3), pid: process.pid } });
    seed(dir, C, { task: 'C waits', waitingFor: { session: B, why: 'red', since: ago(30e3), pid: process.pid } });
    const out = task(dir, ['down', '--session', B, '--force']);
    assert.match(out, /^fankeel — stood down: B fixes the red$/m);
    assert.match(out, /^有 2 個 session 在等你：aaaaaaaa B land、cccccccc red$/m);
    assert.ok(out.includes('notify: SendMessage to=' + HOST + ' — "bbbbbbbb（B fixes the red）已 stand down，你等的「B land」可以重跑了"'), out);
    assert.ok(out.includes('notify: cccccccc 沒有 host — 它的 wait.js 會自己醒'), out);
    assert.equal(entry(dir, B).active, false);
});
