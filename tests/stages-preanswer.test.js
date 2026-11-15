'use strict';

// docs/03-decisions/2026-11-03-preanswered-gate.md: the stage that asks the
// pre-answer is told so on entry, and a pre-answered stage is told how its
// gate passes and what still stops. Said once by task.js, never in `rules`,
// which sit at the 2400 cap.

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { answerGate } = require('./gate-answered.js');
const { preanswerRule, handoverLabels } = require('../lib/stages.js');

const ROOT = path.join(__dirname, '..');
const TASK = path.join(ROOT, 'scripts', 'task.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const FULL = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];

test('plan is told its gate is the handover, with the four labels in order', () => {
    const rule = preanswerRule({ stage: 'plan', route: FULL });
    assert.match(rule, /^This gate is the handover/);
    assert.ok(rule.includes('`Go to Build — 交棒，之後全部走 Recommended (Recommended)`, `Go to Build — 每站照問`, `Stay in Plan`, `暫停 Plan`'));
    assert.ok(!rule.includes('不預答，每站照問'));
});

test('design asks only on a route with no plan', () => {
    assert.match(preanswerRule({ stage: 'design', route: ['survey', 'design', 'build', 'verify', 'land'] }), /^This gate is the handover/);
    assert.equal(preanswerRule({ stage: 'design', route: FULL }), null);
    assert.equal(preanswerRule({ stage: 'survey', route: FULL }), null);
});

test('a pre-answered stage is told its label and the stops; others say nothing', () => {
    const data = (stage, verify = 'Recommended') => ({ stage, route: FULL, preanswer: { answers: { verify }, stops: [], at: 1 } });
    const hold = preanswerRule(data('verify'));
    assert.match(hold, /^Pre-answered: this gate takes the option whose label ends in `\(Recommended\)`/);
    assert.match(preanswerRule(data('verify', '暫停')), /^Pre-answered: this gate takes `暫停`/);
    assert.match(hold, /git push/i);
    assert.match(hold, /AskUserQuestion/);
    assert.equal(preanswerRule(data('build')), null);
    assert.equal(preanswerRule(data('plan')), null, 'already answered');
});

function task(dir, args) {
    answerGate(dir, args);
    const cfg = path.join(dir, 'cfg');
    return execFileSync(process.execPath, [TASK, ...args, '--root', dir, '--claude-dir', cfg],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
}

test('task.js stage prints the preanswer line on entering plan and a pre-answered verify', () => {
    const dir = tmp('fankeel-stages-preanswer-');
    task(dir, ['start', '--session', MINE, '--task', 'x']);
    assert.match(task(dir, ['stage', 'plan', '--session', MINE]), /^preanswer: This gate is the handover/m);
    task(dir, ['preanswer', 'verify', '--session', MINE]);
    assert.doesNotMatch(task(dir, ['stage', 'build', '--session', MINE]), /^preanswer:/m);
    assert.match(task(dir, ['stage', 'verify', '--session', MINE]), /^preanswer: Pre-answered: this gate takes the option whose label ends in `\(Recommended\)`/m);
});

test('the handover gate has four fixed labels, plan or design on a route with no plan', () => {
    assert.deepEqual(handoverLabels(['survey', 'design', 'plan', 'build', 'verify', 'land']), {
        stage: 'plan', next: 'build',
        handover: 'Go to Build — 交棒，之後全部走 Recommended (Recommended)', each: 'Go to Build — 每站照問',
        stay: 'Stay in Plan', pause: '暫停 Plan',
    });
    assert.equal(handoverLabels(['design', 'build', 'verify']).stage, 'design');
    assert.equal(handoverLabels(['design', 'build', 'verify']).stay, 'Stay in Design');
});

test('entering plan no longer asks a 預答 question', () => {
    const text = preanswerRule({ stage: 'plan', route: ['plan', 'build', 'verify', 'land'] });
    assert.ok(!text.includes('header `預答`'));
    assert.ok(text.includes('Go to Build — 交棒，之後全部走 Recommended (Recommended)'));
    assert.ok(text.includes('Go to Build — 每站照問'));
});

test('the pre-answer and away rules say hard stops are queued after the handover; land lists the 收工清單', () => {
    const { awayRule, byName } = require('../lib/stages.js');
    const away = awayRule('task.js', 's1');
    assert.ok(!away.includes('still stop for a person'));
    assert.match(away, /denied and queued/);
    const hold = preanswerRule({ stage: 'build', route: ['plan', 'build', 'verify', 'land'], preanswer: { answers: { build: 'Recommended' } } });
    assert.ok(!hold.includes('never pre-answered'));
    assert.match(hold, /after the plan-gate handover or `task\.js away` they are denied and queued for the 收工清單/);
    assert.match(hold, /exactly one `\(Recommended\)` option is answered with it/);
    const land = byName('land').rules;
    assert.ok(land.some((r) => r.startsWith('還剩什麼:') && r.includes('收工清單')));
    assert.match(land[land.length - 1], /^Output:/);
});

test('the pre-answer and away rules let a delete the handover question listed run', () => {
    const { awayRule } = require('../lib/stages.js');
    const listed = /a path the handover question listed under `Delete:` runs; any other delete is still queued/;
    assert.match(awayRule('task.js', 's1'), listed);
    const hold = preanswerRule({ stage: 'build', route: ['plan', 'build', 'verify', 'land'], preanswer: { answers: { build: 'Recommended' } } });
    assert.match(hold, listed);
});
