'use strict';
// docs/90-agent/reference/enforcement.md, section 換站順序: the order from one
// stage's last message to the next stage's first, and how handover, preanswer
// and away differ (docs/03-decisions/2026-11-11-plan-handover.md).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { checkFile } = require('../scripts/docs-check.js');

const ROOT = path.join(__dirname, '..');
const REL = 'docs/90-agent/reference/enforcement.md';
const read = () => fs.readFileSync(path.join(ROOT, REL), 'utf8').replace(/\r\n/g, '\n');

function section() {
    const text = read();
    const at = text.indexOf('\n## 換站順序\n');
    assert.ok(at >= 0, 'no ## 換站順序 section');
    const rest = text.slice(at + 1);
    const next = rest.indexOf('\n## ', 1);
    return next < 0 ? rest : rest.slice(0, next);
}

const row = (s, name) => s.split('\n').find((l) => l.startsWith('| ' + name + ' |'));

// hands comes after stage: `task.js stage build` prints the hands question (scripts/task.js openingLines).
test('the section lists plain, gate, handover, stage and hands, in that order', () => {
    const s = section();
    const steps = ['| plain |', '| gate |', '| handover |', '| stage |', '| hands |'];
    const at = steps.map((w) => s.indexOf(w));
    steps.forEach((w, i) => assert.ok(at[i] >= 0, w + ' missing'));
    for (let i = 1; i < at.length; i++) assert.ok(at[i] > at[i - 1], steps[i] + ' out of order');
    for (const w of [
        '做了什麼', '結果', '要你決定', '還沒驗過或有風險', 'gateAnswered: {stage, at}', 'registry.gateClose',
        'Go to Build — 交棒，之後全部走 Recommended (Recommended)', 'Go to Build — 每站照問', 'Stay in Plan', '暫停 Plan',
        '晚點做，記到收工清單 (Recommended)', 'task.js stage <next>',
    ]) assert.ok(s.includes(w), w);
});

test('the scope table has one column each for handover, preanswer and away', () => {
    const s = section();
    assert.ok(s.includes('\n### Handover, preanswer and away\n'));
    assert.ok(s.split('\n').some((l) => /^\|\s*\|\s*handover\s*\|\s*preanswer\s*\|\s*away\s*\|$/.test(l)), 'scope table header');
    for (const name of ['set by', 'writes', 'stage gates', 'in-stage and hands questions', 'push, delete, merge, launch, rules', 'cleared by', '`queued.sh`']) {
        const line = row(s, name);
        assert.ok(line, name + ' row');
        assert.equal(line.split('|').slice(1, -1).length, 4, name + ' has 4 cells');
    }
    for (const w of ['handoverAt', 'leavingAt', 'fankeel: queued', 'task.js preanswer', 'task.js away']) assert.ok(s.includes(w), w);
});

// What group A built where it differs from the design text: in-stage questions
// are answered after a handover or under away (hooks/gate.js handoverFor), one
// away cannot answer is refused (away-unanswered) and only a bare 要離開 holds
// (holdsForAway, away-12); the away reason wins when both are set (lib/guard.js
// stopReason); the 收工清單 is written by `task.js stage land`.
test('the scope cells say what the code does', () => {
    const s = section();
    const cells = (name) => row(s, name).split('|').slice(2, -1).map((c) => c.trim());
    const [, , awayAsk] = cells('in-stage and hands questions');
    assert.match(awayAsk, /answered like handover/);
    assert.match(awayAsk, /refused \(`away-unanswered`\)/);
    assert.match(awayAsk, /held \(`away-hold`/);
    const [, , awayStop] = cells('push, delete, merge, launch, rules');
    assert.match(awayStop, /fankeel: queued while you are away/);
    assert.match(awayStop, /both/);
    const [handQueued, , awayQueued] = cells('`queued.sh`');
    assert.match(handQueued, /`task\.js stage land`/);
    assert.match(awayQueued, /`task\.js stage land`/);
    assert.doesNotMatch(s, /before the land gate/);
});

test('the section links the decision, names only paths on disk, and the page passes docs-check', () => {
    const s = section();
    assert.ok(s.includes('](../../03-decisions/2026-11-11-plan-handover.md)'));
    for (const m of s.matchAll(/`((?:lib|hooks|scripts)\/[^`\s]+\.js)`/g)) assert.ok(fs.existsSync(path.join(ROOT, m[1])), m[1]);
    assert.match(read(), /^---\nstatus: current\nlast_verified: \d{4}-\d{2}-\d{2}\n/);
    assert.deepEqual(checkFile(ROOT, REL, 'reference'), []);
});
