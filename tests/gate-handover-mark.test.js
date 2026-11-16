'use strict';

// answered-by-1: an answer hooks/gate.js takes itself is marked beside the
// stage's answer file, and one a person gives is not.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');
const { answerPath } = require('../lib/handoff.js');
const { preanswerRule } = require('../lib/stages.js');

const SID = 'aaaaaaaa-0000-4000-8000-000000000002';
function seed(over) {
    const root = tmp('fankeel-gate-mark-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'build', route: ['plan', 'build', 'verify', 'land'], active: true,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
        handoverAt: '2026-11-11T03:00:00.000Z', preanswer: { answers: { build: 'Recommended' }, stops: ['push'], at: 1 },
    }, over)) + '\n');
    return root;
}
const q = (labels) => [{ question: '用哪個 port？', header: 'port', multiSelect: false, options: labels.map((label) => ({ label, description: 'd' })) }];
function ask(root, questions) {
    const out = execFileSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'gate.js')], {
        input: JSON.stringify({ session_id: SID, cwd: root, tool_name: 'AskUserQuestion', tool_input: { questions } }),
        encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    }).trim();
    return out ? JSON.parse(out) : {};
}
const markOf = (root) => {
    const file = answerPath(root, registry.readSession(root, SID), 'build').replace(/-answer\.md$/, '-answer.by.json');
    return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
};

test('after the handover, an in-stage question the gate answers is marked handover', () => {
    const root = seed({});
    const out = ask(root, q(['3000 (Recommended)', '8080'])).hookSpecificOutput;
    assert.equal(out.permissionDecision, 'allow');
    const mark = markOf(root);
    assert.equal(mark.answers.length, 1);
    assert.deepEqual([mark.answers[0].question, mark.answers[0].answer, mark.answers[0].answeredBy], ['用哪個 port？', '3000 (Recommended)', 'handover']);
    assert.ok(Number.isFinite(mark.answers[0].at));
});

test('away, the same answer is marked away', () => {
    const root = seed({ handoverAt: undefined, leavingAt: Date.now() });
    ask(root, q(['3000 (Recommended)', '8080']));
    assert.equal(markOf(root).answers[0].answeredBy, 'away');
});

test('a question that goes to the person takes its entry out, and leaves no file behind', () => {
    const root = seed({ handoverAt: undefined, preanswer: undefined });
    const file = answerPath(root, registry.readSession(root, SID), 'build').replace(/-answer\.md$/, '-answer.by.json');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ answers: [{ question: '用哪個 port？', answer: '3000 (Recommended)', answeredBy: 'handover', at: 1 }] }) + '\n');
    const out = ask(root, q(['3000', '8080'])).hookSpecificOutput;
    assert.ok(!out || !out.updatedInput || !out.updatedInput.answers, 'asked, not answered');
    assert.equal(fs.existsSync(file), false);
});

test('a refused ask of the same question leaves the gate\'s earlier answer marked', () => {
    const root = seed({});
    ask(root, q(['3000 (Recommended)', '8080']));
    const out = ask(root, q(['3000', '8080'])).hookSpecificOutput;
    assert.equal(out.permissionDecision, 'deny', 'no (Recommended) under the handover: refused');
    const mark = markOf(root);
    assert.ok(mark, 'the first answer\'s entry stays');
    assert.deepEqual([mark.answers.length, mark.answers[0].answer, mark.answers[0].answeredBy], [1, '3000 (Recommended)', 'handover']);
});

test('with no handover and no away, a person\'s answer is never marked', () => {
    const root = seed({ handoverAt: undefined, preanswer: undefined });
    ask(root, q(['3000 (Recommended)', '8080']));
    assert.equal(markOf(root), null);
});

test('the pre-answer and handover rules word an answer by its mark', () => {
    const FULL = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
    const hold = preanswerRule({ stage: 'verify', route: FULL, preanswer: { answers: { verify: 'Recommended' }, stops: [], at: 1 } });
    const hand = preanswerRule({ stage: 'plan', route: FULL });
    for (const rule of [hold, hand]) {
        assert.ok(rule.includes('`<stage>-answer.by.json`'), rule);
        assert.ok(rule.includes('交棒代答'), rule);
        assert.ok(rule.includes('你選了'), rule);
    }
    assert.ok(hold.endsWith('Under a stage agent, put this paragraph in its prompt.'), 'the stage-agent sentence stays last');
});
