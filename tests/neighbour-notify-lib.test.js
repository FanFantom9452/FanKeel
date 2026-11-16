'use strict';
// docs/90-agent/plans/2026-11-16-neighbour-notify-design.md §A-B: the
// registry half — which live neighbour a `next` line waits on, the wait.js
// line to run for it, and the notify lines a holder prints for its waiters.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');

const A = 'aaaaaaaa-0000-4000-8000-0000000000a1';
const B = 'bbbbbbbb-0000-4000-8000-0000000000b2';
const C = 'cccccccc-0000-4000-8000-0000000000c3';
const PLUGIN = path.resolve(__dirname, '..').replace(/\\/g, '/');

const ago = (ms) => new Date(Date.now() - ms).toISOString();

function seed(root, id, over) {
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    const data = Object.assign({
        task: 'task of ' + id.slice(0, 8),
        claims: [],
        stage: 'build',
        active: true,
        started: ago(2 * 3600e3),
        updated: ago(60e3),
    }, over);
    fs.writeFileSync(path.join(dir, id + '.json'), JSON.stringify(data, null, 2) + '\n');
}

const waiting = (session, why) => ({ waitingFor: { session, why, since: ago(30e3), pid: process.pid } });

test('neighbourIn names the live other session the id8 after 等 points at', () => {
    const root = tmp('fankeel-nn-lib-');
    seed(root, A, {});
    seed(root, B, {});
    assert.equal(registry.neighbourIn(root, A, '等 bbbbbbbb：B land', undefined), B);
    assert.equal(registry.neighbourIn(root, A, '先等bbbbbbbb land 再跑 suite', undefined), B);
    assert.equal(registry.neighbourIn(root, A, '等 aaaaaaaa：myself', undefined), null);
    assert.equal(registry.neighbourIn(root, A, '等 cccccccc：nobody there', undefined), null);
    assert.equal(registry.neighbourIn(root, A, 'B land 之後再跑', undefined), null);
    assert.equal(registry.neighbourIn(root, A, null, undefined), null);
});

test('neighbourIn skips a neighbour that is stood down or not live', () => {
    const down = tmp('fankeel-nn-lib-');
    seed(down, A, {});
    seed(down, B, { active: false });
    assert.equal(registry.neighbourIn(down, A, '等 bbbbbbbb：B land', undefined), null);
    const gone = tmp('fankeel-nn-lib-');
    seed(gone, A, {});
    seed(gone, B, {});
    const state = { known: true, ids: new Set([A]), configDir: '', others: new Map() };
    assert.equal(registry.neighbourIn(gone, A, '等 bbbbbbbb：B land', state), null);
});

test('waitersOn carries each waiter\'s host, null when the entry has none', () => {
    const root = tmp('fankeel-nn-lib-');
    seed(root, A, {});
    seed(root, B, Object.assign({ host: 'local_bbbb-host' }, waiting(A, 'A land')));
    seed(root, C, waiting(A, 'red on main'));
    const got = registry.waitersOn(root, A, undefined, Date.now());
    assert.deepEqual(got.map((w) => [w.sessionId, w.host]), [[B, 'local_bbbb-host'], [C, null]]);
    assert.equal(got[0].why, 'A land');
});

test('notifyLines writes one line per waiter, SendMessage where there is a host', () => {
    const waiters = [
        { sessionId: B, task: 'B waits', why: 'A land', since: '', host: 'local_bbbb-host' },
        { sessionId: C, task: 'C waits', why: '', since: '', host: null },
    ];
    assert.deepEqual(registry.notifyLines(waiters, { sessionId: A, task: 'A fixes the red' }, 'land'), [
        'notify: SendMessage to=local_bbbb-host — "aaaaaaaa（A fixes the red）已 land，你等的「A land」可以重跑了"',
        'notify: cccccccc 沒有 host — 它的 wait.js 會自己醒',
    ]);
    assert.deepEqual(registry.notifyLines(waiters.slice(0, 1), { sessionId: A, task: '' }, 'stand down'), [
        'notify: SendMessage to=local_bbbb-host — "aaaaaaaa（untitled）已 stand down，你等的「A land」可以重跑了"',
    ]);
    assert.deepEqual(registry.notifyLines([], { sessionId: A, task: 'x' }, 'land'), []);
});

test('waitLine is the wait.js --for command, with the why quoted for a shell', () => {
    assert.equal(registry.waitLine(B, '等 bbbbbbbb：B land', A),
        'wait: run in background, then end the turn — node ' + PLUGIN + '/scripts/wait.js --for ' + B
        + ' --why "等 bbbbbbbb：B land" --session ' + A);
    assert.ok(registry.waitLine(B, 'say "hi" $HOME `x`', A).includes('--why "say \\"hi\\" \\$HOME \\`x\\`"'));
});
