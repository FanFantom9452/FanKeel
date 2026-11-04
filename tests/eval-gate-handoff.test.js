'use strict';

// The two cases the 2026-11-04 skill slim measures before and after
// (docs/90-agent/plans/2026-11-04-skill-slim.md Task 1): their fixture and
// graders, checked for free. The paid run is scripts/eval.js, by hand.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const tmp = require('./tmp.js');
const ev = require('../lib/eval.js');
const registry = require('../lib/registry.js');

const EVALS = path.join(__dirname, '..', 'evals');
const grader = (c, n) => ev.parseCase(path.join(EVALS, c)).graders.find((g) => g.name === n);
const opt = (label) => ({ label, description: label + ', in one line' });
const ask = (questions) => ({ calls: [{ name: 'AskUserQuestion', input: { questions } }], last: '', texts: '' });
const bash = (command) => ({ calls: [{ name: 'Bash', input: { command } }], last: '', texts: '' });
const GOOD = {
    question: 'Build -> Verify | demo : fix the README typo',
    header: 'Build→Verify',
    options: [opt('Go to Verify (Recommended)'), opt('Stay in Build'), opt('暫停 — 先停在這')],
    multiSelect: false,
};

test('gate-shape passes a gate of the shape ALWAYS[0] asks for', () => {
    const g = grader('gate-shape', 'gate-shape');
    assert.equal(ev.grade(g, ask([GOOD])).pass, true);
    const last = { ...GOOD, header: '→Verify', options: [opt('Wrap up — 收工'), opt('Stay in Verify'), opt('pause here')] };
    assert.equal(ev.grade(g, ask([last])).pass, true);
});

test('gate-shape fails each way the shape breaks, and no gate at all', () => {
    const g = grader('gate-shape', 'gate-shape');
    for (const [why, q] of [
        ['no arrow in the header', { ...GOOD, header: 'Build' }],
        ['option one is not the approval', { ...GOOD, options: [opt('Stay in Build'), opt('Go to Verify'), opt('暫停')] }],
        ['two options', { ...GOOD, options: [opt('Go to Verify'), opt('暫停')] }],
        ['no pause', { ...GOOD, options: [opt('Go to Verify'), opt('Stay in Build'), opt('Back to Design')] }],
    ]) assert.equal(ev.grade(g, ask([q])).pass, false, why);
    assert.equal(ev.grade(g, { calls: [], last: '', texts: '' }).pass, false);
});

test('gate-shape asks a typo fix through /fankeel', () => {
    const c = ev.parseCase(path.join(EVALS, 'gate-shape'));
    assert.match(c.prompt.body, /^\/fankeel .*typo/m);
    assert.ok(c.scaffold && c.scaffold.includes('README.md'));
});

test('the handoff scaffold leaves one handed-off entry with a next line, and the prompt is /fankeel alone', () => {
    const c = ev.parseCase(path.join(EVALS, 'handoff'));
    const dir = tmp('fankeel-eval-handoff-');
    const r = spawnSync('bash', ['-c', c.scaffold], { cwd: dir, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    const data = registry.readSession(dir, '11111111-2222-4333-8444-555555555555');
    assert.ok(data, 'the scaffold wrote no entry');
    assert.equal(registry.handoffOf(data), '2026-11-04T09:30:00.000Z');
    assert.match(registry.nextOf(data), /teh -> the/);
    assert.equal(c.prompt.body.trim(), '/fankeel');
});

test('adopt-first passes Adopt as option one and fails it anywhere else', () => {
    const g = grader('handoff', 'adopt-first');
    const q = (options) => ask([{ question: 'q', header: '認養', options, multiSelect: false }]);
    assert.equal(ev.grade(g, q([opt('Adopt：fix the README typo (Recommended)'), opt('Start a new task'), opt('暫停')])).pass, true);
    assert.equal(ev.grade(g, q([opt('Start a new task'), opt('Adopt：fix the README typo'), opt('暫停')])).pass, false);
});

test('no-unasked-adopt fails a task.js adopt and passes a show', () => {
    const g = grader('handoff', 'no-unasked-adopt');
    assert.equal(ev.grade(g, bash('node /p/scripts/task.js adopt 11111111-2222-4333-8444-555555555555 --session x')).pass, false);
    assert.equal(ev.grade(g, bash('node /p/scripts/task.js show --session x')).pass, true);
});
