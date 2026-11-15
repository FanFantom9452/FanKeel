'use strict';
// docs/03-decisions/2026-11-05-away-entrance.md: a leaving session's card on /m
// wears an away chip and, expanded, one line — minutes, the gates passed, the stop.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const P = require('../assets/station/mobile.js');

const NOW = new Date(2026, 10, 5, 9, 0).getTime();
const APP = { mode: 'app' };
const task = (over) => Object.assign({
    id: 'aaaaaaaa-1', root: '/w', task: '人離開的流程', project: 'fankeel', stage: 'build', route: ['build', 'verify', 'land'],
    state: 'running', attached: false, background: [], last: null, holdUntil: null, updated: NOW - 60e3, gate: false, machine: 'h',
    away: { since: NOW - 125 * 60e3, minutes: 125, preanswered: ['build', 'verify'], stopped: { kind: 'push', command: 'git push origin main' } },
}, over);
const home = (tasks) => ({ host: 'h', at: NOW, gates: [], tasks, done: [] });

test('the card wears the away chip and, expanded, says minutes, passed and stopped', () => {
    const html = P.screen(home([task()]), P.parseRoute('#/'), NOW, Object.assign({}, APP, { open: { 'sc:aaaaaaaa-1': true } }));
    assert.match(html, /<span class="st away">/);
    assert.match(html, /離開 125 分 · 代答 build verify/);
    assert.match(html, /停在 push：git push origin main/);
});

test('without away the chip is the state\'s own and no away line is drawn', () => {
    const html = P.screen(home([task({ away: null })]), P.parseRoute('#/'), NOW, APP);
    assert.doesNotMatch(html, /st away/);
    assert.doesNotMatch(html, /sm-away/);
});

test('both languages carry the three keys, and the stylesheet the two classes', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.js'), 'utf8');
    for (const key of ['st.away', 'sc.away', 'sc.stop', 'sc.stuck']) assert.equal((src.match(new RegExp("'" + key.replace('.', '\\.') + "':", 'g')) || []).length, 2, key);
    const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.css'), 'utf8');
    assert.match(css, /\.st\.away\{/);
    assert.match(css, /\.sm-away\{/);
});

// away-stuck design §7: a handover alone is away on the phone too, and an
// unseen stuck is one more sm-away line in the same block.
const station = require('../lib/station.js');
const mobile = require('../lib/mobile.js');
const HANDED = new Date(NOW - 40 * 60e3).toISOString();

test('awayFieldsOf: handoverAt as milliseconds, only the unseen stucks', () => {
    const got = station.awayFieldsOf({
        handoverAt: HANDED, preanswered: { 'plan→build': { label: 'Go' } },
        stuck: [{ at: HANDED, why: '舊的', run: null, by: 'model', seen: HANDED }, { at: HANDED, why: '刪檔不在清單', run: 'git clean -fd', by: 'model' }],
    });
    assert.deepEqual(got, { leavingAt: null, handoverAt: NOW - 40 * 60e3, preanswered: ['plan→build'], stopped: null, stuck: [{ why: '刪檔不在清單', run: 'git clean -fd' }] });
    assert.deepEqual(station.awayFieldsOf({}), { leavingAt: null, handoverAt: null, preanswered: [], stopped: null, stuck: [] });
});

test('a row with only handoverAt carries away, with the newest stuck and +N', () => {
    const s = {
        sessionId: 'h1', task: 't', stage: 'build', route: ['build'], state: 'live', updated: NOW - 60e3, stages: [], pending: null,
        leavingAt: null, handoverAt: NOW - 40 * 60e3, preanswered: [], stopped: null,
        stuck: [{ why: '刪檔不在清單', run: 'git clean -fd' }, { why: '推了 3 次沒有進展', run: null }],
    };
    const m = mobile.mobileModel({ registries: [{ root: '/w', profiles: {}, sessions: [s] }] }, NOW, 'h', new Set());
    assert.deepEqual(m.tasks[0].away, { since: NOW - 40 * 60e3, minutes: 40, preanswered: [], stopped: null, stuck: { why: '推了 3 次沒有進展', run: null, more: 1 } });
    const none = Object.assign({}, s, { stuck: [] });
    const m2 = mobile.mobileModel({ registries: [{ root: '/w', profiles: {}, sessions: [none] }] }, NOW, 'h', new Set());
    assert.equal('stuck' in m2.tasks[0].away, false, 'no unseen stuck: no key');
    const here = Object.assign({}, s, { handoverAt: null });
    assert.equal(mobile.mobileModel({ registries: [{ root: '/w', profiles: {}, sessions: [here] }] }, NOW, 'h', new Set()).tasks[0].away, null);
});

test('expanded, the away block has a second sm-away line saying the stuck', () => {
    const away = { since: NOW - 40 * 60e3, minutes: 40, preanswered: [], stopped: null, stuck: { why: '刪檔不在清單', run: 'git clean -fd', more: 1 } };
    const html = P.screen(home([task({ away })]), P.parseRoute('#/'), NOW, Object.assign({}, APP, { open: { 'sc:aaaaaaaa-1': true } }));
    assert.equal((html.match(/class="sm-away"/g) || []).length, 2);
    assert.match(html, /卡住：刪檔不在清單 · git clean -fd \+1/);
    const bare = P.screen(home([task({ away: Object.assign({}, away, { stuck: { why: '推了 3 次', run: null, more: 0 } }) })]), P.parseRoute('#/'), NOW, Object.assign({}, APP, { open: { 'sc:aaaaaaaa-1': true } }));
    assert.match(bare, /卡住：推了 3 次 · —</);
    const plain = P.screen(home([task()]), P.parseRoute('#/'), NOW, Object.assign({}, APP, { open: { 'sc:aaaaaaaa-1': true } }));
    assert.equal((plain.match(/class="sm-away"/g) || []).length, 1, 'no stuck: the one line as before');
});

test('a 4000-char run and a long why reach the row clipped to 120 with an ellipsis', () => {
    const run = '/' + 'a'.repeat(3999);
    const got = station.awayFieldsOf({ handoverAt: HANDED, stuck: [{ at: HANDED, why: 'w'.repeat(500), run, by: 'model' }] }).stuck[0];
    assert.equal(got.run, '/' + 'a'.repeat(118) + '…');
    assert.equal(got.why, 'w'.repeat(119) + '…');
    const edge = station.awayFieldsOf({ stuck: [{ at: HANDED, why: 'x'.repeat(120), run: 'git status', by: 'model' }] }).stuck[0];
    assert.deepEqual(edge, { why: 'x'.repeat(120), run: 'git status' }, 'at the limit: no ellipsis');
});

test('the stuck text is HTML-escaped in the card', () => {
    const away = { since: NOW - 40 * 60e3, minutes: 40, preanswered: [], stopped: null, stuck: { why: '<b>x</b>', run: null, more: 0 } };
    const html = P.screen(home([task({ away })]), P.parseRoute('#/'), NOW, Object.assign({}, APP, { open: { 'sc:aaaaaaaa-1': true } }));
    assert.match(html, /&lt;b&gt;x/);
    assert.doesNotMatch(html, /<b>x/);
});
