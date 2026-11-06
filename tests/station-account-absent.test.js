'use strict';
// station-76: a row with no accountId key was never recorded (an old rc-seen row, an older peer);
// null is "could not read". Only the second is the red 帳號不明.
const test = require('node:test');
const assert = require('node:assert/strict');
const mobile = require('../lib/mobile.js');
const P = require('../assets/station/mobile.js');
const { page } = require('./station-module.js');

const NOW = Date.UTC(2026, 10, 6, 12, 0);
const A = '904971ae-67f6-40eb-839b-7a71c3008edd';
const APP = { mode: 'app', open: {} };
const task = (id, accountId) => ({ id, root: '/r', task: 'T ' + id, project: 'app', stage: 'build', route: ['build'], gate: false, updated: NOW - 6e4,
    state: 'running', attached: false, background: [], last: null, holdUntil: null, machine: 'office', accountId });
const M = (o) => Object.assign({ host: 'office', at: NOW, device: null, gates: [], stopped: [], done: [], others: [], tasks: [], unregistered: [], rc: { live: [], ended: [] },
    machines: [{ name: 'office', url: null, state: 'on', me: true, seen: NOW, paired: null, refused: false, n: 0 }], accounts: {} }, o);
const home = (m) => P.screen(m, P.parseRoute('#/'), NOW, APP);

test('an ended rc row from an old rc-seen file keeps no accountId key; an explicit null stays null', () => {
    const ended = (x) => JSON.parse(JSON.stringify(mobile.mobileModel({ registries: [] }, NOW, 'h', new Set(), null, null, [], { rcEnded: [x] }))).rc.ended[0];
    const base = { id: 'e', kind: 'unreg', task: '', name: 'gone', cwd: '/w', entrypoint: 'cli', last: NOW - 7200e3 };
    assert.equal('accountId' in ended(base), false);
    assert.equal(ended(Object.assign({ accountId: null }, base)).accountId, null);
});

test('the phone draws no badge for a row without the key, and the red one for null', () => {
    const h = home(M({ tasks: [task('t1', A), task('t2', undefined), task('t3', null)] }));
    assert.equal((h.match(/data-block="m-account-badge"/g) || []).length, 2);
    assert.equal((h.match(/class="acct err"/g) || []).length, 1);
});

test('a phone whose only unreadable rows lack the key draws no filter group for them', () => {
    const h = home(M({ tasks: [task('t1', A), task('t2', undefined)] }));
    assert.doesNotMatch(h, /class="acct err"/);
    assert.doesNotMatch(h, /data-acct="unknown"/);
});

test('the 進行中 page treats the missing key the same way', () => {
    const live = page(['live-page.js'], {}).M['live-page.js'];
    assert.equal(live.idOf({ id: 'x' }), 'none');
    assert.equal(live.idOf({ id: 'x', accountId: null }), 'unknown');
    assert.equal(live.idOf({ id: 'x', accountId: A }), '904971ae');
});
