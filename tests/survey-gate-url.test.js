'use strict';

// gate-report §1: the survey-only links rule is gone — await.js prints both
// gate page: and phone: for every stage (lib/render.js gateLinks), and the
// path rule tells the controller to print just those. The survey stage
// template also carries the `scale:` line right after `users:`.

const test = require('node:test');
const assert = require('node:assert/strict');
const { controlFor, templateFor } = require('../lib/stages.js');
const { render, renderResume, gateLinks, sizeAtReference } = require('../lib/render.js');

const ALL = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
const SUBS = { task: 't.js', await: 'a.js', handoff: '/r/h.md', answer: '/r/a.md', session: 'sid-1' };
const rulesOf = (stage, values) => controlFor(stage, Object.assign({ 'stage.agents': ALL }, values), SUBS).rules;
const linksOf = (stage, values) => rulesOf(stage, values).find((r) => r.startsWith('Survey gate links:'));

test('a controlled survey names await\'s gate lines in its path rule, with no survey-only links rule', () => {
    const rules = rulesOf('survey', {});
    assert.equal(linksOf('survey', {}), undefined, rules.join('\n'));
    assert.ok(rules.some((r) => r.startsWith('Print the `gate page:`/`phone:` lines, await\'s else the injected, or `station 沒開`, then read /r/h.md')), rules.join('\n'));
});

test('no stage carries a survey links rule, on station.link or off it', () => {
    for (const stage of ALL) assert.equal(linksOf(stage, {}), undefined, stage);
    assert.equal(linksOf('survey', { 'station.link': ['design', 'plan'] }), undefined);
    assert.equal(linksOf('survey', { 'station.link': [] }), undefined);
});

test('the urls the rule builds are the ones gateLinks prints', () => {
    const SERVE = { url: 'http://127.0.0.1:28888/', remote: { url: 'https://box.tail1.ts.net/' } };
    const [desk, phone] = gateLinks(SERVE, 'sid-1');
    assert.equal(desk, 'gate page: ' + 'http://127.0.0.1:28888/' + 'f/sid-1/gate');
    assert.equal(phone, 'phone: ' + 'https://box.tail1.ts.net/m' + '#/s/sid-1/gate');
});

test('the rendered controlled survey block carries no links rule and no path rule, starts no line with gate page:, and stays under 2400 from render and renderResume', () => {
    const NOW = Date.parse('2026-08-21T12:00:00.000Z');
    const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
    const mine = { sessionId: MINE, data: { task: 'rework the colour ramp', claims: ['statusline.ps1', 'statusline.sh'], stage: 'survey', class: 'architectural', route: ALL.slice(),
        active: true, started: '2026-09-19T09:30:12.345Z', updated: new Date(NOW - 60e3).toISOString() } };
    const profile = { values: { 'stage.agents': ALL.slice() }, sources: {}, unreadable: [] };
    const outs = { render: render({ mine, others: [], now: NOW, root: '/r', profile }), renderResume: renderResume({ mine, profile, root: '/r' }) };
    for (const from of Object.keys(outs)) {
        const out = outs[from];
        assert.ok(!out.includes('Survey gate links:'), from);
        assert.ok(!out.includes('Print a returned path'), from);
        assert.ok(out.includes('Print the `gate page:`'), from);
        assert.doesNotMatch(out, /^gate page:/m, from);
        assert.ok(sizeAtReference(out) < 2400, 'a controlled survey block from ' + from + ' is ' + sizeAtReference(out) + ' chars');
    }
});

test('the survey template carries scale: right after users:, the same words as the skill\'s ## Output', () => {
    const lines = templateFor('survey').split('\n');
    const at = lines.indexOf('users: <path, or "none — <why>">');
    assert.ok(at >= 0, lines.join('\n'));
    assert.equal(lines[at + 1], 'scale: <the screen\'s ## Scale row, or "none — no screen">');
});
