'use strict';
const PLAIN = require('./plain-fixture.js');

// docs/03-decisions/2026-11-03-preanswered-gate.md: a gate this task
// pre-answered goes out carrying the option its report marks
// `(Recommended)` — wherever that option sits — and is marked
// `preanswered`; without a pre-answer, with no option or two marked, or
// when the gate asked is not the report's, it is asked as before. The guard half is
// tests/guard-preanswer.test.js.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');

const ROOT = path.join(__dirname, '..');
const GATE = path.join(ROOT, 'hooks', 'gate.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const TICKS = '`'.repeat(3);

const gateQ = (first, two, three = '暫停') => [{ question: 'Verify -> Land | fankeel : t　驗過了，進 land？', header: 'Verify→Land', multiSelect: false, options: [
    { label: first, description: 'a' }, { label: two, description: 'b' }, { label: three, description: 'c' }] }];
const LAND = gateQ('Go to Land (Recommended)', 'Stay in Verify');

function seed(over) {
    const root = tmp('fankeel-gate-preanswer-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'verify', route: ['plan', 'build', 'verify', 'land'], active: true,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
    }, over)) + '\n');
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey' }));
    return root;
}

function report(root, questions) {
    const file = path.join(root, '.fankeel', 'build', 'task-20260919T093012', 'verify.md');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, '# verify\n\n' + TICKS + 'json gate\n' + JSON.stringify({ plain: PLAIN, questions, next: 'n' }) + '\n' + TICKS + '\n');
}

function ask(root, questions) {
    const out = execFileSync(process.execPath, [GATE], {
        input: JSON.stringify({ session_id: MINE, cwd: root, tool_name: 'AskUserQuestion', tool_input: { questions } }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    }).trim();
    return out ? JSON.parse(out) : {};
}
const entry = (root) => JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), 'utf8'));
const { withPlain } = require('../lib/plain.js');
// The question as the hook sends it, with the report's four plain lines under
// it: the key the answer carries, so the station and the answer file agree.
const keyOf = (questions) => withPlain(questions[0].question, PLAIN);
// The answers a gate went out carrying, or undefined when it is asked.
const answersOf = (out) => (out.hookSpecificOutput && out.hookSpecificOutput.updatedInput ? out.hookSpecificOutput.updatedInput.answers : undefined);
const PRE = { preanswer: { answers: { verify: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 } };

test('a pre-answered verify gate goes out answered and is marked preanswered', () => {
    const root = seed(PRE);
    report(root, LAND);
    const out = ask(root, LAND).hookSpecificOutput;
    assert.equal(out.permissionDecision, 'allow');
    assert.match(out.permissionDecisionReason, /pre-answered for this task/);
    assert.deepEqual(out.updatedInput.answers, { [keyOf(LAND)]: 'Go to Land (Recommended)' });
    assert.deepEqual(out.updatedInput.questions, [Object.assign({}, LAND[0], { question: keyOf(LAND) })]);
    assert.equal(entry(root).preanswered.verify.label, 'Go to Land (Recommended)');
    assert.ok(Number.isFinite(entry(root).gateAt), 'the gate still opens, so the wait is timed');
});

test('with no pre-answer the verify gate is asked as before', () => {
    const root = seed({});
    report(root, LAND);
    assert.equal(answersOf(ask(root, LAND)), undefined);
    assert.equal(entry(root).preanswered, undefined);
});

test('the (Recommended) option is taken even when it is not option one', () => {
    const root = seed(PRE);
    const back = gateQ('Go to Land', 'Back to Build (Recommended)');
    report(root, back);
    const out = ask(root, back).hookSpecificOutput;
    assert.equal(out.permissionDecision, 'allow');
    assert.deepEqual(out.updatedInput.answers, { [keyOf(back)]: 'Back to Build (Recommended)' });
    assert.equal(entry(root).preanswered.verify.label, 'Back to Build (Recommended)');
});

test('a gate with no option marked (Recommended) is asked, never option one by default', () => {
    const root = seed(PRE);
    const none = gateQ('Go to Land', 'Stay in Verify');
    report(root, none);
    assert.equal(answersOf(ask(root, none)), undefined);
    assert.equal(entry(root).preanswered, undefined);
});

test('a gate with two options marked (Recommended) is asked', () => {
    const root = seed(PRE);
    const two = gateQ('Go to Land (Recommended)', 'Stay in Verify (Recommended)');
    report(root, two);
    assert.equal(answersOf(ask(root, two)), undefined);
    assert.equal(entry(root).preanswered, undefined);
});

test('the mark is read off the report: a gate asked with other labels is asked', () => {
    const root = seed(PRE);
    report(root, gateQ('Go to Land', 'Stay in Verify'));
    assert.equal(answersOf(ask(root, LAND)), undefined, 'the asked gate added a mark the report does not have');
    assert.equal(entry(root).preanswered, undefined);
});

test('a record written before 2026-11-04 (verify=Land) takes the (Recommended) option too', () => {
    const root = seed({ preanswer: { answers: { verify: 'Land' }, stops: [], at: 1 } });
    const back = gateQ('Go to Land', 'Back to Build (Recommended)');
    report(root, back);
    assert.deepEqual(ask(root, back).hookSpecificOutput.updatedInput.answers, { [keyOf(back)]: 'Back to Build (Recommended)' });
});

test('a pre-answer naming the pause option passes: stopping is always safe', () => {
    const root = seed({ preanswer: { answers: { verify: '暫停' }, stops: [], at: 1 } });
    report(root, LAND);
    assert.deepEqual(ask(root, LAND).hookSpecificOutput.updatedInput.answers, { [keyOf(LAND)]: '暫停' });
});

test('a two-question gate is asked even with a pre-answer stored', () => {
    const root = seed(PRE);
    const two = LAND.concat(LAND);
    report(root, two);
    assert.equal(answersOf(ask(root, two)), undefined);
    assert.equal(entry(root).preanswered, undefined);
});

test('a pre-answered gate after the handover logs gate/preanswer/answered in handover mode', () => {
    const root = seed(Object.assign({ handoverAt: '2026-11-11T03:00:00.000Z' }, PRE));
    report(root, LAND);
    assert.equal(ask(root, LAND).hookSpecificOutput.permissionDecision, 'allow');
    const rows = require('../lib/intercepts.js').read(root, new Date().toISOString().slice(0, 10));
    assert.deepEqual(rows.map((r) => [r.hook, r.rule, r.decision, r.mode]), [['gate', 'preanswer', 'answered', 'handover'], ['gate', 'gate-pass', 'pass', 'handover']]);
});

test('a pre-answered gate goes out answered for an away user instead of held', () => {
    const root = seed(Object.assign({ leavingAt: Date.now() - 1000 }, PRE));
    report(root, LAND);
    const out = ask(root, LAND).hookSpecificOutput;
    assert.equal(out.permissionDecision, 'allow');
    assert.equal(entry(root).awayAt, undefined);
});

const BQ = [Object.assign({}, gateQ('Back to Build (Recommended)', 'Stay in Verify')[0], { question: 'Verify -> Build | fankeel : t　退回 build？' })];
const R5 = ['survey', 'plan', 'build', 'verify', 'land'];

test('first option Back to Build (Recommended) is pre-answered', () => {
    const root = seed(Object.assign({ route: R5 }, PRE));
    report(root, BQ);
    const out = ask(root, BQ).hookSpecificOutput;
    assert.equal(out.permissionDecision, 'allow');
    assert.deepEqual(out.updatedInput.answers, { [keyOf(BQ)]: 'Back to Build (Recommended)' });
    assert.equal(entry(root).preanswered.verify.backs, 1);
});

test('a Back to Build with no (Recommended) mark is asked', () => {
    const q = [Object.assign({}, BQ[0], { options: gateQ('Back to Build', 'Stay in Verify')[0].options })];
    const root = seed(Object.assign({ route: R5 }, PRE));
    report(root, q);
    assert.equal(answersOf(ask(root, q)), undefined);
});

test('a marked Back to naming a stage off the route is asked', () => {
    const q = [Object.assign({}, BQ[0], { options: gateQ('Back to Foo (Recommended)', 'Stay in Verify')[0].options })];
    const root = seed(Object.assign({ route: R5 }, PRE));
    report(root, q);
    assert.equal(answersOf(ask(root, q)), undefined);
});

test('the Back-to cap is per stage: backs at build do not stop verify', () => {
    const root = seed(Object.assign({ route: R5, preanswered: { build: { label: 'Back to Plan (Recommended)', at: 1, backs: 1 } } }, PRE));
    report(root, BQ);
    assert.equal(ask(root, BQ).hookSpecificOutput.permissionDecision, 'allow');
});

test('second Back-to at the same stage is asked', () => {
    const root = seed(Object.assign({ route: R5, preanswered: { verify: { label: 'Back to Build (Recommended)', at: 1, backs: 1 } } }, PRE));
    report(root, BQ);
    assert.equal(answersOf(ask(root, BQ)), undefined);
});

const { formatProblem } = require('../lib/handoff.js');

test('a plan gate with the handover options passes the format check', () => {
    const q = [{ question: 'Plan -> Build | fankeel : t，交棒嗎？', header: 'Plan→Build', multiSelect: false, options: [
        { label: 'Go to Build — 交棒，之後全部走 Recommended (Recommended)', description: 'a' },
        { label: 'Go to Build — 每站照問', description: 'b' },
        { label: 'Stay in Plan', description: 'c' }, { label: '暫停 Plan', description: 'd' }] }];
    assert.equal(formatProblem({ questions: q }, 'build', ['plan', 'build', 'verify', 'land']), null);
    const bad = JSON.parse(JSON.stringify(q));
    bad[0].options[0].label = 'Go to Build (Recommended)';
    assert.notEqual(formatProblem({ questions: bad }, 'build', ['plan', 'build', 'verify', 'land']), null);
});

test('option two may be another Go to label only when option one is the handover', () => {
    const q = [{ question: 'Plan -> Build | fankeel : t，交棒嗎？', header: 'Plan→Build', multiSelect: false, options: [
        { label: 'Go to Build — 其他', description: 'a' },
        { label: 'Go to Build — 每站照問', description: 'b' },
        { label: 'Stay in Plan', description: 'c' }, { label: '暫停 Plan', description: 'd' }] }];
    const p = formatProblem({ questions: q }, 'build', ['plan', 'build', 'verify', 'land']);
    assert.equal(p && p.at, 'questions[0].options[1].label');
});

const RESUME = path.join(ROOT, 'hooks', 'resume.js');
const { handedOver } = require('../lib/registry.js');
const HAND = [{ question: 'Plan -> Build | fankeel : t，交棒嗎？', header: 'Plan→Build', multiSelect: false, options: [
    { label: 'Go to Build — 交棒，之後全部走 Recommended (Recommended)', description: 'a' }, { label: 'Go to Build — 每站照問', description: 'b' },
    { label: 'Stay in Plan', description: 'c' }, { label: '暫停 Plan', description: 'd' }] }];
function answer(root, label) {
    execFileSync(process.execPath, [RESUME], {
        input: JSON.stringify({ session_id: MINE, cwd: root, hook_event_name: 'PostToolUse', tool_name: 'AskUserQuestion',
            tool_input: { questions: HAND }, tool_response: { answers: { [HAND[0].question]: label } } }),
        encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    });
}

test('answering the handover writes preanswer for every stage and handoverAt', () => {
    const root = seed({ stage: 'plan' });
    answer(root, HAND[0].options[0].label);
    const e = entry(root);
    assert.equal(typeof e.handoverAt, 'string');
    assert.ok(Number.isFinite(Date.parse(e.handoverAt)));
    assert.deepEqual(Object.keys(e.preanswer.answers).sort(), ['build', 'land', 'plan', 'verify']);
    assert.equal(handedOver(e), true);
});

test('answering 每站照問 writes neither', () => {
    const root = seed({ stage: 'plan' });
    answer(root, HAND[0].options[1].label);
    const e = entry(root);
    assert.equal(e.handoverAt, undefined);
    assert.equal(e.preanswer, undefined);
    assert.equal(handedOver(e), false);
});

test('a handover label answered at a stage other than the label\'s writes nothing', () => {
    const root = seed({ stage: 'build' });
    answer(root, HAND[0].options[0].label);
    const e = entry(root);
    assert.equal(e.handoverAt, undefined);
    assert.equal(e.preanswer, undefined);
});

test('a route without plan hands over at design', () => {
    const root = seed({ stage: 'design', route: ['design', 'build', 'verify', 'land'] });
    answer(root, 'Go to Build — 交棒，之後全部走 Recommended (Recommended)');
    const e = entry(root);
    assert.equal(handedOver(e), true);
    assert.deepEqual(Object.keys(e.preanswer.answers).sort(), ['build', 'design', 'land', 'verify']);
});

test('the handover carries the project\'s preanswer.rules', () => {
    const root = seed({ stage: 'plan' });
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey', 'preanswer.rules': ['allow push origin'] }));
    answer(root, HAND[0].options[0].label);
    assert.deepEqual(entry(root).preanswer.rules, ['allow push origin']);
});

test('a handover the registry cannot write says so on stderr and still exits 0 @slow', () => {
    const root = seed({ stage: 'plan' });
    // A lock the hook cannot take: registry.handover gives up and returns false. The lock is pinned
    // live with a future mtime so it never counts as stale; the later registry.touch pays the remaining wait.
    const lock = path.join(root, '.fankeel', 'sessions', MINE + '.lock');
    fs.mkdirSync(lock);
    const future = new Date(Date.now() + 60 * 60 * 1000);
    fs.utimesSync(lock, future, future);
    const r = spawnSync(process.execPath, [RESUME], {
        input: JSON.stringify({ session_id: MINE, cwd: root, hook_event_name: 'PostToolUse', tool_name: 'AskUserQuestion',
            tool_input: { questions: HAND }, tool_response: { answers: { [HAND[0].question]: HAND[0].options[0].label } } }),
        encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    });
    assert.equal(r.status, 0);
    assert.match(r.stderr, /fankeel resume: handover not recorded/);
    assert.equal(entry(root).handoverAt, undefined);
});
