'use strict';

// docs/90-agent/plans/2026-11-11-plan-handover-design.md §3: a forward stage
// move needs the current stage's gate answered; Back to and down are free.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { answerGate } = require('./gate-answered.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const SID = 'aaaaaaaa-0000-4000-8000-000000000001';
function project() {
    const root = tmp('fankeel-stage-order-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({
        task: 't', stage: 'plan', route: ['plan', 'build', 'verify', 'land'], active: true,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
    }) + '\n');
    return root;
}
// CLAUDE_CONFIG_DIR and --claude-dir in the project: liveness is measured
// against the running sessions there (none), and the badge lands there too.
const task = (root, ...args) => spawnSync(process.execPath, [TASK, ...args, '--session', SID, '--claude-dir', path.join(root, 'cfg')], {
    cwd: root, encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: path.join(root, 'cfg') }),
});
const stageOf = (root) => JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), 'utf8')).stage;

test('stage build with plan\'s gate unanswered is refused and the stage stays', () => {
    const root = project();
    const r = task(root, 'stage', 'build');
    assert.notEqual(r.status, 0);
    assert.match(r.stderr + r.stdout, /`plan` gate has no answer on record/);
    assert.equal(stageOf(root), 'plan');
});

test('once the gate is answered the move goes, and the next stage needs its own', () => {
    const root = project();
    answerGate(root, ['stage'], SID);
    assert.equal(task(root, 'stage', 'build').status, 0);
    assert.equal(stageOf(root), 'build');
    assert.notEqual(task(root, 'stage', 'verify').status, 0);
});

test('going back and standing down are not held', () => {
    const root = project();
    answerGate(root, ['stage'], SID);
    task(root, 'stage', 'build');
    assert.equal(task(root, 'stage', 'plan').status, 0);
    assert.equal(stageOf(root), 'plan');
    assert.equal(task(root, 'down').status, 0);
});

test('resume.js records gateAnswered when the stage gate is answered', () => {
    const root = project();
    const q = [{ question: 'Plan -> Build | p : t，進 build？', header: 'Plan→Build', multiSelect: false, options: [
        { label: 'Go to Build — 每站照問', description: 'a' }, { label: 'Stay in Plan', description: 'b' }, { label: '暫停 Plan', description: 'c' }] }];
    spawnSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'resume.js')], {
        cwd: root, encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
        input: JSON.stringify({ session_id: SID, cwd: root, hook_event_name: 'PostToolUse', tool_name: 'AskUserQuestion', tool_input: { questions: q }, tool_response: { answers: { [q[0].question]: q[0].options[0].label } } }),
    });
    const e = JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), 'utf8'));
    assert.equal(e.gateAnswered.stage, 'plan');
    assert.equal(task(root, 'stage', 'build').status, 0);
});

test('a gate answer the registry cannot write says so on stderr and still exits 0 @slow', () => {
    const root = project();
    // Pinned live with a future mtime, so gateClose gives up rather than break it as stale.
    const lock = path.join(root, '.fankeel', 'sessions', SID + '.lock');
    fs.mkdirSync(lock);
    const future = new Date(Date.now() + 60 * 60 * 1000);
    fs.utimesSync(lock, future, future);
    const q = [{ question: 'Plan -> Build | p : t，進 build？', header: 'Plan→Build', multiSelect: false, options: [
        { label: 'Go to Build — 每站照問', description: 'a' }, { label: 'Stay in Plan', description: 'b' }, { label: '暫停 Plan', description: 'c' }] }];
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'resume.js')], {
        cwd: root, encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
        input: JSON.stringify({ session_id: SID, cwd: root, hook_event_name: 'PostToolUse', tool_name: 'AskUserQuestion', tool_input: { questions: q }, tool_response: { answers: { [q[0].question]: q[0].options[0].label } } }),
    });
    assert.equal(r.status, 0);
    assert.match(r.stderr, /fankeel resume: gate answer not recorded/);
    assert.equal(JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), 'utf8')).gateAnswered, undefined);
});
