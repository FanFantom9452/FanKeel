'use strict';

// A TODO patrol's survey gate names the station gate page on the desk and on
// the phone, one line each, before the question. A controlled survey gets only
// await.js's desk `page:` line, so its controller block carries one more rule
// that completes the `station:` line's urls to the routes lib/render.js
// gateLinks prints; with no `page:` line it still names both. The survey stage
// template also carries the `scale:` line right after `users:`.

const test = require('node:test');
const assert = require('node:assert/strict');
const { controlFor, templateFor } = require('../lib/stages.js');
const { render, renderResume, gateLinks, sizeAtReference } = require('../lib/render.js');

const ALL = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
const SUBS = { task: 't.js', await: 'a.js', handoff: '/r/h.md', answer: '/r/a.md', session: 'sid-1' };
const rulesOf = (stage, values) => controlFor(stage, Object.assign({ 'stage.agents': ALL }, values), SUBS).rules;
const linksOf = (stage, values) => rulesOf(stage, values).find((r) => r.startsWith('Survey gate links:'));
const PHONE = '`phone: <station: line\'s phone url>#/s/sid-1/gate`';
const DESK = '`gate page: <station: url>f/sid-1/gate`';

test('under a page: line a controlled survey prints the phone gate page, in the rule right after the path rule', () => {
    const rules = rulesOf('survey', {});
    const rule = linksOf('survey', {});
    assert.ok(rule, rules.join('\n'));
    assert.ok(rule.startsWith('Survey gate links: under `page:`, ' + PHONE + '; '), rule);
    assert.match(rule, /Both before AskUserQuestion, never in an option\.$/);
    assert.equal(rule.includes('{{'), false, rule);
    const path = rules.findIndex((r) => r.startsWith('Print a returned path and its `page:` line as written, else the report, then read /r/h.md'));
    assert.ok(path >= 0 && rules.indexOf(rule) === path + 1, rules.join('\n'));
});

test('with no page: line it prints both lines: the desk gate page:, then the phone: one', () => {
    const rule = linksOf('survey', {});
    const at = rule.indexOf('no `page:` line: ');
    assert.ok(at > 0, rule);
    assert.ok(rule.slice(at).startsWith('no `page:` line: ' + DESK + ', then that phone: line. '), rule.slice(at));
    assert.ok(rule.indexOf(PHONE) < at, 'the phone line the fallback points back to is named before it');
});

test('no other stage carries it, nor a survey taken off station.link', () => {
    for (const stage of ALL.filter((s) => s !== 'survey')) assert.equal(linksOf(stage, {}), undefined, stage);
    assert.equal(linksOf('survey', { 'station.link': ['design', 'plan'] }), undefined);
    assert.equal(linksOf('survey', { 'station.link': [] }), undefined);
});

test('the urls the rule builds are the ones gateLinks prints', () => {
    const SERVE = { url: 'http://127.0.0.1:28888/', remote: { url: 'https://box.tail1.ts.net/' } };
    const [desk, phone] = gateLinks(SERVE, 'sid-1');
    assert.equal(desk, 'gate page: ' + 'http://127.0.0.1:28888/' + 'f/sid-1/gate');
    assert.equal(phone, 'phone: ' + 'https://box.tail1.ts.net/m' + '#/s/sid-1/gate');
});

test('the rendered controlled survey block carries the rule, starts no line with gate page:, and stays under 2400 from render and renderResume', () => {
    const NOW = Date.parse('2026-08-21T12:00:00.000Z');
    const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
    const mine = { sessionId: MINE, data: { task: 'rework the colour ramp', claims: ['statusline.ps1', 'statusline.sh'], stage: 'survey', class: 'architectural', route: ALL.slice(),
        active: true, started: '2026-09-19T09:30:12.345Z', updated: new Date(NOW - 60e3).toISOString() } };
    const profile = { values: { 'stage.agents': ALL.slice() }, sources: {}, unreadable: [] };
    const outs = { render: render({ mine, others: [], now: NOW, root: '/r', profile }), renderResume: renderResume({ mine, profile, root: '/r' }) };
    for (const from of Object.keys(outs)) {
        const out = outs[from];
        assert.ok(out.includes('Survey gate links:'), from);
        assert.ok(out.includes('#/s/' + MINE + '/gate') && out.includes('f/' + MINE + '/gate'), from);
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
