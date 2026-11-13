'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { formatProblem, stageWord, gateHeader } = require('../lib/handoff.js');

const ROUTE = ['survey', 'plan', 'build', 'verify', 'land'];
const gate = (header, question, one, two) => ({
    questions: [{ header, question, multiSelect: false, options: [
        { label: one, description: 'd' }, { label: two, description: 'd' }, { label: '暫停', description: 'd' }] }],
    next: 'n',
});

test('a gate in the gate-19 format passes', () => {
    assert.equal(formatProblem(gate('Plan→Build', 'Plan -> Build | fankeel : TODO 盤點，照這份計畫做？', 'Go to Build (Recommended)', 'Stay in Plan'), 'build', ROUTE), null);
    assert.equal(formatProblem(gate('Verify→Build', 'Verify -> Build | fankeel : x，退回？', 'Back to Build', 'Stay in Verify'), 'land', ROUTE), null);
    assert.equal(formatProblem(gate('Land→收工', 'Land -> 收工 | fankeel : x，收工？', 'Wrap up — 收工 (Recommended)', 'Stay in Land'), null, ROUTE), null);
});

test('a header that is not the stage with a capital first letter is refused', () => {
    const bad = formatProblem(gate('盤點', 'Survey -> Plan | fankeel : x，做嗎？', 'Go to Plan', 'Stay in Survey'), 'plan', ROUTE);
    assert.equal(bad.at, 'questions[0].header');
    assert.equal(formatProblem(gate('plan', 'Plan -> Build | fankeel : x，做嗎？', 'Go to Build', 'Stay in Plan'), 'build', ROUTE).at, 'questions[0].header');
});

test('the old all-capitals form is refused at every field, so there is one format', () => {
    assert.equal(formatProblem(gate('PLAN', 'PLAN -> BUILD | fankeel : x，做嗎？', 'Go to BUILD', 'Stay in PLAN'), 'build', ROUTE).at, 'questions[0].question');
    assert.equal(formatProblem(gate('Plan', 'PLAN -> BUILD | fankeel : x，做嗎？', 'Go to Build', 'Stay in Plan'), 'build', ROUTE).at, 'questions[0].question');
    assert.equal(formatProblem(gate('Plan→Build', 'Plan -> Build | fankeel : x，做嗎？', 'Go to BUILD', 'Stay in Plan'), 'build', ROUTE).at, 'questions[0].options[0].label');
    assert.equal(formatProblem(gate('Plan→Build', 'Plan -> Build | fankeel : x，做嗎？', 'Go to Build', 'Stay in PLAN'), 'build', ROUTE).at, 'questions[0].options[1].label');
});

test('a question that does not open with the move is refused', () => {
    assert.equal(formatProblem(gate('Plan', '要進 build 嗎？', 'Go to Build', 'Stay in Plan'), 'build', ROUTE).at, 'questions[0].question');
    assert.equal(formatProblem(gate('Plan', 'Survey -> Build | fankeel : x，做嗎？', 'Go to Build', 'Stay in Plan'), 'build', ROUTE).at, 'questions[0].header');
});

test('option one and option two carry their verbs', () => {
    assert.equal(formatProblem(gate('Plan→Build', 'Plan -> Build | fankeel : x，做嗎？', 'build (Recommended)', 'Stay in Plan'), 'build', ROUTE).at, 'questions[0].options[0].label');
    assert.equal(formatProblem(gate('Land→收工', 'Land -> 收工 | fankeel : x，做嗎？', 'Go to 收工', 'Stay in Land'), null, ROUTE).at, 'questions[0].options[0].label');
    assert.equal(formatProblem(gate('Plan→Build', 'Plan -> Build | fankeel : x，做嗎？', 'Go to Build', '再想想'), 'build', ROUTE).at, 'questions[0].options[1].label');
});

test('only the first question is held to it: a patrol side question keeps its own header', () => {
    const g = gate('Survey→Plan', 'Survey -> Plan | fankeel : x，做嗎？', 'Go to Plan', 'Stay in Survey');
    g.questions.push({ header: '拆殼範圍', question: '本輪要跑嗎？', multiSelect: false, options: [
        { label: '本輪不做', description: 'd' }, { label: '本輪跑', description: 'd' }] });
    assert.equal(formatProblem(g, 'plan', ROUTE), null);
});

// A gate the main session typed reaches formatProblem unchecked for shape
// (hooks/gate.js): a missing option is a refusal, never a throw the hook's
// catch would let out.
test('a gate with one option, or none, is refused at the option it lacks', () => {
    const one = gate('Plan→Build', 'Plan -> Build | fankeel : x，做嗎？', 'Go to Build', 'Stay in Plan');
    one.questions[0].options.splice(1);
    assert.equal(formatProblem(one, 'build', ROUTE).at, 'questions[0].options[1].label');
    one.questions[0].options = [];
    assert.equal(formatProblem(one, 'build', ROUTE).at, 'questions[0].options[0].label');
    delete one.questions[0].options;
    assert.equal(formatProblem(one, 'build', ROUTE).at, 'questions[0].options[0].label');
});

test('option one goes to the next stage or back to an earlier one only', () => {
    const at = (h, one, next) => (formatProblem(gate(gateHeader(h, 'Build'), h + ' -> Build | fankeel : x，做嗎？', one, 'Stay in ' + h), next, ROUTE) || {}).at;
    assert.equal(at('Plan', 'Go to Land', 'build'), 'questions[0].options[0].label');
    assert.equal(at('Plan', 'Back to Land', 'build'), 'questions[0].options[0].label');
    assert.equal(at('Plan', 'Back to Plan', 'build'), 'questions[0].options[0].label');
    assert.equal(at('Verify', 'Back to Build', 'land'), undefined);
    assert.equal(at('Verify', 'Back to Verify', 'land'), 'questions[0].options[0].label');
});

test('stageWord keeps the first letter capital and the rest lower', () => {
    assert.equal(stageWord('survey'), 'Survey');
    assert.equal(stageWord('SURVEY'), 'Survey');
    assert.equal(stageWord('init'), 'Init');
    assert.equal(stageWord(''), '');
    assert.equal(stageWord(null), '');
});

// Hook level (design §2, §3): hooks/gate.js sets the mechanical differences
// right and names every problem left in one refusal. Spawned as
// tests/gate-plain.test.js's ask() does.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const PLAIN = require('./plain-fixture.js');
const intercepts = require('../lib/intercepts.js');

const SESSION = 'aaaaaaaa-0000-4000-8000-000000000001';
const TICKS = '`'.repeat(3);
const SURVEY = [{ header: 'Survey→Plan', question: 'Survey -> Plan | fankeel : t，要進 plan 嗎？', multiSelect: false, options: [
    { label: 'Go to Plan (Recommended)', description: 'd' }, { label: 'Stay in Survey', description: 'd' }, { label: '暫停', description: 'd' }] }];
const today = () => new Date().toISOString().slice(0, 10);

// A survey-stage session typing its own gate (no stage.agents), with the
// report at its handoff path: `body` replaces the report when given.
function project(body) {
    const root = tmp('fankeel-gate-format-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SESSION + '.json'), JSON.stringify({
        task: 't', claims: [], stage: 'survey', active: true, route: ROUTE,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
    }));
    const file = path.join(root, '.fankeel', 'build', 'task-20260919T093012', 'survey.md');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, body !== undefined ? body
        : '# report\n\n' + TICKS + 'json gate\n' + JSON.stringify({ plain: PLAIN, questions: SURVEY, next: 'n' }) + '\n' + TICKS + '\n');
    return root;
}
function askHook(root, questions) {
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'gate.js')], {
        cwd: root, encoding: 'utf8',
        input: JSON.stringify({ session_id: SESSION, cwd: root, hook_event_name: 'PreToolUse', tool_name: 'AskUserQuestion', tool_input: { questions } }),
    });
    return r.stdout ? JSON.parse(r.stdout) : {};
}
const typedWith = (change) => { const q = JSON.parse(JSON.stringify(SURVEY)); change(q[0]); return q; };

test('hook: `Go to plan` goes out as `Go to Plan…`, with no decision, and its pass row says fixed', () => {
    const root = project();
    const out = askHook(root, typedWith((q) => { q.options[0].label = 'Go to plan (Recommended)'; })).hookSpecificOutput;
    assert.equal(out.permissionDecision, undefined);
    assert.equal(out.updatedInput.questions[0].options[0].label, 'Go to Plan (Recommended)');
    assert.match(out.updatedInput.questions[0].question, /^Survey -> Plan \| fankeel : t，要進 plan 嗎？\n\n/);
    const rows = intercepts.read(root, today()).filter((r) => r.rule === 'gate-pass');
    assert.equal(rows.length, 1);
    assert.equal(rows[0].decision, 'pass');
    assert.equal(rows[0].fixed, true);
});

test('hook: a wrong header is set right rather than refused', () => {
    const root = project();
    const out = askHook(root, typedWith((q) => { q.header = 'Survey'; })).hookSpecificOutput;
    assert.equal(out.permissionDecision, undefined);
    assert.equal(out.updatedInput.questions[0].header, 'Survey→Plan');
});

test('hook: a report with no json gate block and a wrong option two are named in one refusal', () => {
    const root = project('# report\n\nno block here\n');
    const out = askHook(root, typedWith((q) => { q.options[1].label = '再想想'; })).hookSpecificOutput;
    assert.equal(out.permissionDecision, 'deny');
    assert.match(out.permissionDecisionReason, /holds no `json gate` block/);
    assert.match(out.permissionDecisionReason, /`questions\[0\]\.options\[1\]\.label`/);
    const denies = intercepts.read(root, today()).filter((r) => r.decision === 'deny');
    assert.equal(denies.length, 1, 'one refusal, not one per problem');
    assert.equal(denies[0].rule, 'no-report', 'the first problem names the rule');
});

test('hook: two format problems are named in one refusal under gate19-format', () => {
    const root = project();
    const out = askHook(root, typedWith((q) => { q.options[0].label = 'Plan (Recommended)'; q.options[1].label = '再想想'; })).hookSpecificOutput;
    assert.equal(out.permissionDecision, 'deny');
    assert.match(out.permissionDecisionReason, /`questions\[0\]\.options\[0\]\.label`/);
    assert.match(out.permissionDecisionReason, /`questions\[0\]\.options\[1\]\.label`/);
    assert.equal(intercepts.read(root, today()).filter((r) => r.decision === 'deny')[0].rule, 'gate19-format');
});

test('hook: the old all-capitals form is still refused — fixGate cannot read its move', () => {
    const root = project();
    const out = askHook(root, typedWith((q) => { q.question = 'SURVEY -> PLAN | fankeel : t，要進 plan 嗎？'; q.header = 'SURVEY'; q.options[0].label = 'Go to PLAN'; })).hookSpecificOutput;
    assert.equal(out.permissionDecision, 'deny');
    assert.match(out.permissionDecisionReason, /questions\[0\]\.question/);
});
