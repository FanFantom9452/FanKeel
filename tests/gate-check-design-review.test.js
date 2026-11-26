'use strict';

// fankeel-design step 8: the design report owes one `- design-review: ...`
// line (what the non-author reviewer returned, or `clean`). Held at
// gate-check.js, at gateErrors (hooks/gate-write.js, hooks/gate.js) and at
// hooks/gate.js's own path for a design the main session runs itself.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const PLAIN = require('./plain-fixture.js');
const tmp = require('./tmp.js');
const { main } = require('../scripts/gate-check.js');
const { gateErrors, designReviewLine } = require('../lib/stagegate.js');

const SESSION = 'aaaaaaaa-0000-4000-8000-000000000001';
const TICKS = '`'.repeat(3);
const ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'land'];
const QUESTIONS = [{ header: 'Design→Plan', question: 'Design -> Plan | fankeel : t，要進 plan 嗎？', multiSelect: false, options: [
    { label: 'Go to Plan (Recommended)', description: 'd' }, { label: 'Stay in Design', description: 'd' }, { label: '暫停', description: 'd' }] }];

function project(stage, line) {
    const root = tmp('fankeel-design-review-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SESSION + '.json'), JSON.stringify({
        task: 't', claims: [], stage, active: true, route: ROUTE,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
    }));
    const file = path.join(root, '.fankeel', 'build', 'task-20260919T093012', stage + '.md');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, '# report\n\n- an approach\n' + (line === undefined ? '' : line + '\n') + '\n' + TICKS + 'json gate\n'
        + JSON.stringify({ plain: PLAIN, questions: QUESTIONS, next: 'n' }) + '\n' + TICKS + '\n');
    return { root, file };
}
const check = ({ root, file }) => main(['--session', SESSION, '--root', root, file]);

test('gate-check refuses a design report with no design-review line', () => {
    const r = check(project('design'));
    assert.equal(r.code, 1);
    assert.match(r.text, /design-review/);
});

test('gate-check refuses a design-review line with nothing after the colon', () => {
    assert.equal(check(project('design', '- design-review:   ')).code, 1);
    assert.equal(check(project('design', '- design-review：')).code, 1);
});

test('gate-check lets a design report with its design-review line go', () => {
    assert.equal(check(project('design', '- design-review: clean')).code, 0);
    assert.equal(check(project('design', '- design-review: 3 items, 3 fixed')).code, 0);
});

test('a verify gate does not need a design-review line', () => {
    assert.doesNotMatch(check(project('verify', '- adversary: nothing')).text, /design-review/);
});

test('gateErrors names design-review for a design report without the line, and only then', () => {
    const missing = gateErrors({ next: 'plan' }, { stage: 'design' }, project('design').file);
    assert.equal(missing.length, 1);
    assert.equal(missing[0].at, 'design-review');
    assert.match(missing[0].detail, /design-review/);
    assert.deepEqual(gateErrors({ next: 'plan' }, { stage: 'design' }, project('design', '- design-review: clean').file), []);
    assert.deepEqual(gateErrors({ next: 'land' }, { stage: 'verify' }, project('verify', '- adversary: nothing').file), []);
    assert.equal(designReviewLine(project('design', '- design-review: clean').file), 'clean');
});

test('hook: a design gate the main session types is refused without the line, asked with it', () => {
    const ask = (p) => {
        const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'gate.js')], {
            cwd: p.root, encoding: 'utf8',
            input: JSON.stringify({ session_id: SESSION, cwd: p.root, hook_event_name: 'PreToolUse', tool_name: 'AskUserQuestion', tool_input: { questions: QUESTIONS } }),
        });
        return (r.stdout ? JSON.parse(r.stdout) : {}).hookSpecificOutput || {};
    };
    const without = ask(project('design'));
    assert.equal(without.permissionDecision, 'deny');
    assert.match(without.permissionDecisionReason, /design-review/);
    assert.notEqual(ask(project('design', '- design-review: clean')).permissionDecision, 'deny');
});

// hooks/gate.js's in-session path (`own`): stage.agents names build and verify
// but not design, so the main session types the design gate itself and the
// check beside the gate-19 format problems is the only one that can refuse it.
test('hook: with stage.agents lacking design, the in-session design gate is refused without the line and asked with it', () => {
    const ask = (p) => {
        fs.writeFileSync(path.join(p.root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'build,verify' }));
        const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'gate.js')], {
            cwd: p.root, encoding: 'utf8',
            input: JSON.stringify({ session_id: SESSION, cwd: p.root, hook_event_name: 'PreToolUse', tool_name: 'AskUserQuestion', tool_input: { questions: QUESTIONS } }),
        });
        return (r.stdout ? JSON.parse(r.stdout) : {}).hookSpecificOutput || {};
    };
    const without = ask(project('design'));
    assert.equal(without.permissionDecision, 'deny');
    assert.match(without.permissionDecisionReason, /design-review/);
    assert.notEqual(ask(project('design', '- design-review: clean')).permissionDecision, 'deny');
});
