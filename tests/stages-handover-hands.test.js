'use strict';

// handover-hands-1 (survey 2026-11-18, 只改說法): after the plan-gate
// handover a `Dispatch: user` task's question takes 晚點做, so build never
// stops before it. The handover rule says so, so the plan report and the
// handover option stop promising that build waits for the user.
//
// todo-10 (survey 2026-11-18, index 共用介面): every stage's rules say a
// problem met on the way goes in the report's `found:` block — said once at
// stage entry (gateReportRule) beside the report path for a stage the
// session runs; a controlled stage's brain does not carry it; never in the
// per-prompt block, which sits at tests/render.test.js's cap.

const test = require('node:test');
const assert = require('node:assert/strict');
const { preanswerRule, gateReportRule, rulesFor } = require('../lib/stages.js');

const FULL = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
const NO_PLAN = ['survey', 'design', 'build', 'verify', 'land'];

test('the handover rule says a hands task is deferred and the task still lands', () => {
    for (const data of [{ stage: 'plan', route: FULL }, { stage: 'design', route: NO_PLAN }]) {
        const rule = preanswerRule(data);
        assert.ok(rule.includes('A `Dispatch: user` task is never waited for'), rule);
        assert.ok(rule.includes('its question takes `晚點做，記到收工清單 (Recommended)`'), rule);
        assert.ok(rule.includes('a 收工清單 item and a TODO entry, and the task still lands'), rule);
        assert.ok(rule.includes('never, in the report or an option, that build stops or waits for the user before it'), rule);
    }
});

test('the hands sentence sits after the queue sentence and before the Delete: one', () => {
    const rule = preanswerRule({ stage: 'plan', route: FULL });
    const queued = rule.indexOf('are queued for the 收工清單.');
    const hands = rule.indexOf('A `Dispatch: user` task');
    const deletes = rule.indexOf('Option one\'s description lists every `Delete:` path');
    assert.ok(queued > 0 && hands > queued && deletes > hands, rule);
});

// Matched by the pieces both FOUND_RULE and its short fallback carry, so the
// fallback (Risks) needs no edit here.
function saysFound(text, label) {
    assert.match(text, /`found:`/, label);
    assert.match(text, /one `- ` item each/, label);
    assert.match(text, /TODO id/, label);
    assert.match(text, /`task\.js stage` refuses/, label);
}

test('every stage the session runs itself hears the found: rule at entry, after the report path', () => {
    for (const stage of FULL) {
        const rule = gateReportRule(stage, { 'stage.agents': [] }, '.fankeel/build/task-x/' + stage + '.md');
        assert.match(rule, /^Before the gate, Write this stage's report to `\.fankeel\/build\/task-x\//, stage);
        saysFound(rule, stage);
        assert.ok(rule.indexOf('`found:`') > rule.indexOf('refuses a gate with no report there.'), stage);
    }
});

test('the per-prompt rules of a stage the session runs carry no found: rule — that block sits at its cap', () => {
    for (const stage of FULL) {
        for (const values of [{}, { 'stage.agents': [] }]) {
            assert.doesNotMatch(rulesFor(stage, null, values).join('\n'), /`found:`/, stage);
        }
    }
});
