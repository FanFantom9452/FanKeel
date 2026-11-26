// tests/gate-batch.test.js
'use strict';
const PLAIN = require('./plain-fixture.js');

// gate-batch: hooks/gate.js vetoed a controlled stage's gate on the first
// problem only (gate.invalid), though gate-check and gate-write list them all.
// The verify report's adversary line was checked by gate-check alone.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { handoffPath } = require('../lib/handoff.js');
const { withPlain } = require('../lib/plain.js');

const ROOT = path.join(__dirname, '..');
const GATE = path.join(ROOT, 'hooks', 'gate.js');
const WRITE = path.join(ROOT, 'hooks', 'gate-write.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const AGENT = 'a3f9c2';
const TICKS = '`'.repeat(3);

function seed(stage, extra) {
    const root = tmp('fankeel-gate-batch-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    const data = Object.assign({
        task: 't', stage, active: true, started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
    }, extra);
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify(data) + '\n');
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey,design,plan,build,verify' }));
    const file = handoffPath(root, data, stage);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    return { root, file };
}

const questionsFor = (head, next, one, two, text) => [{
    question: text || (head + ' -> ' + next + ' | fankeel : t，可以進 ' + next.toLowerCase() + ' 嗎？'),
    header: head + '→' + next, multiSelect: false,
    options: [{ label: one, description: 'a' }, { label: two, description: 'b' }, { label: '暫停', description: 'c' }],
}];

const report = (questions, next, lines) => '# report\n\n' + (lines || '') + '\n' + TICKS + 'json gate\n'
    + JSON.stringify({ plain: PLAIN, questions, next }) + '\n' + TICKS + '\n';

function ask(root, questions) {
    const out = execFileSync(process.execPath, [GATE], {
        input: JSON.stringify({ session_id: MINE, cwd: root, tool_name: 'AskUserQuestion', tool_input: { questions } }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    }).trim();
    return out ? JSON.parse(out) : {};
}

test('a controlled gate wrong in three places is vetoed with all three listed', () => {
    const { root, file } = seed('design');
    const bad = questionsFor('Design', 'Plan', 'Go to PLAN', 'Stay in DESIGN');
    bad[0].header = 'wrong';
    fs.writeFileSync(file, report(bad, 'plan', '- design-review: clean'));
    const out = ask(root, bad);
    assert.equal(out.hookSpecificOutput.permissionDecision, 'deny');
    const why = out.hookSpecificOutput.permissionDecisionReason;
    assert.match(why, /questions\[0\]\.header/);
    assert.match(why, /questions\[0\]\.options\[0\]\.label/);
    assert.match(why, /questions\[0\]\.options\[1\]\.label/);
});

test('a controlled gate with one problem still reads as before', () => {
    const { root, file } = seed('design');
    const bad = questionsFor('Design', 'Plan', 'Go to PLAN', 'Stay in Design');
    fs.writeFileSync(file, report(bad, 'plan', '- design-review: clean'));
    const why = ask(root, bad).hookSpecificOutput.permissionDecisionReason;
    assert.match(why, /cannot be asked — `questions\[0\]\.options\[0\]\.label`: /);
    assert.doesNotMatch(why, /Also `/);
});

test('a verify report with a sound gate but no adversary line is vetoed at the controller', () => {
    const { root, file } = seed('verify');
    const q = questionsFor('Verify', 'Audit', 'Go to Audit', 'Stay in Verify');
    fs.writeFileSync(file, report(q, 'audit', '- claim one — held'));
    const out = ask(root, q);
    assert.equal(out.hookSpecificOutput.permissionDecision, 'deny');
    assert.match(out.hookSpecificOutput.permissionDecisionReason, /`adversary`: .*no `- adversary: \.\.\.` line/);
});

test('a verify report with an adversary line and a sound gate goes out', () => {
    const { root, file } = seed('verify');
    const q = questionsFor('Verify', 'Audit', 'Go to Audit', 'Stay in Verify');
    fs.writeFileSync(file, report(q, 'audit', '- adversary: nothing — one reviewer re-ran the suite'));
    const out = ask(root, q).hookSpecificOutput;
    assert.equal(out.permissionDecision, undefined);
    assert.deepEqual(out.updatedInput.questions, [Object.assign({}, q[0], { question: withPlain(q[0].question, PLAIN) })]);
});

test('gate-write flags a missing adversary line together with a gate problem', () => {
    const mark = { stage: 'verify', at: 1758000000000, agentId: AGENT };
    const { root, file } = seed('verify', { inflight: mark });
    const q = questionsFor('Verify', 'Audit', 'Go to AUDIT', 'Stay in Verify');
    fs.writeFileSync(file, report(q, 'audit', '- claim one — held'));
    const out = JSON.parse(execFileSync(process.execPath, [WRITE], {
        input: JSON.stringify({ session_id: MINE, cwd: root, hook_event_name: 'PostToolUse', tool_name: 'Write', agent_id: AGENT, tool_input: { file_path: file } }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    }));
    const ctx = out.hookSpecificOutput.additionalContext;
    assert.match(ctx, /invalid at questions\[0\]\.options\[0\]\.label/);
    assert.match(ctx, /also invalid at adversary: /);
});
