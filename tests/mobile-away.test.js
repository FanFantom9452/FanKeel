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
    for (const key of ['st.away', 'sc.away', 'sc.stop']) assert.equal((src.match(new RegExp("'" + key.replace('.', '\\.') + "':", 'g')) || []).length, 2, key);
    const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.css'), 'utf8');
    assert.match(css, /\.st\.away\{/);
    assert.match(css, /\.sm-away\{/);
});
