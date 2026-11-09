'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { render, renderMachine, sizeAtReference } = require('../lib/render.js');

const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const NOW = Date.parse('2026-11-06T12:00:00.000Z');
const ON = { values: { 'stage.agents': ['survey', 'build', 'verify'] }, sources: {}, unreadable: [] };
const entry = (over) => ({ sessionId: MINE, data: Object.assign({
    task: 'rework the colour ramp', claims: ['a.js', 'b.js'], stage: 'build',
    route: ['survey', 'design', 'plan', 'build', 'verify', 'land'], active: true,
    started: '2026-11-06T09:30:12.345Z', updated: new Date(NOW - 60e3).toISOString(),
    notes: ['a note the machine turn does not need'],
}, over) });
const OTHER = { sessionId: 'bbbbbbbb-0000-4000-8000-000000000002', data: {
    task: 'a neighbour', stage: 'build', active: true, claims: ['c.js'],
    started: '2026-11-06T08:00:00.000Z', updated: new Date(NOW - 60e3).toISOString(),
} };

test('the machine block keeps the rules a hand-back or a notification can use', () => {
    const out = renderMachine({ mine: entry(), profile: ON, root: '/r' });
    assert.match(out, /^FANKEEL ACTIVE — rework the colour ramp @ build {2}\(4 of 6\)\nroute: /);
    for (const kept of ['You are the controller for build.', 'One Agent per ready', 'On `commit <file>`', 'After the dispatch, each SendMessage', 'Print a returned path']) {
        assert.ok(out.includes(kept), 'missing: ' + kept + '\n' + out);
    }
    assert.match(out, /output shape:\n {2}<the path the agent returned>\n {2}<the plain lines>\n {2}then AskUserQuestion$/);
});

test('the machine block leaves out what only a typed prompt or an answered gate needs', () => {
    const out = renderMachine({ mine: entry(), profile: ON, root: '/r' });
    for (const gone of ['TODO wanted', 'Dispatch one Agent:', ' stage <word> ', 'Any other answer:', 'touched:', 'so far:', 'class:']) {
        assert.equal(out.includes(gone), false, 'still there: ' + gone + '\n' + out);
    }
});

test('the machine block is under 1400 at the reference root and well under the full block', () => {
    const mine = entry();
    const full = render({ mine, others: [OTHER], now: NOW, root: '/r', profile: ON });
    const out = renderMachine({ mine, profile: ON, root: '/r' });
    assert.ok(full.includes('also in progress:'), full);
    assert.ok(sizeAtReference(out) < 1400, 'machine block is ' + sizeAtReference(out));
    assert.ok(sizeAtReference(out) * 10 < sizeAtReference(full) * 7, sizeAtReference(out) + ' vs ' + sizeAtReference(full));
});

test('a stage no stage agent runs has no machine block', () => {
    assert.equal(renderMachine({ mine: entry({ stage: 'design' }), profile: ON, root: '/r' }), null);
    assert.equal(renderMachine({ mine: entry(), profile: { values: {}, sources: {}, unreadable: [] }, root: '/r' }), null);
    assert.equal(renderMachine({ mine: { sessionId: MINE, data: null }, profile: ON, root: '/r' }), null);
});
