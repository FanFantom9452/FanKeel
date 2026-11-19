'use strict';

// Design §4 (docs/90-agent/plans/2026-11-19-dispatch-measures-design.md):
// while this session has an active fankeel task, hooks/guard.js denies an
// Agent or Task call whose subagent_type is missing, general-purpose or
// claude and whose model is not a string. Denied, never rewritten: auto mode
// denies a call whose input a hook rewrote (hooks/title.js:22). fork and any
// agent file that pins its own model go through.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'guard.js');
const SID = 'aaaaaaaa-0000-4000-8000-0000000000f7';
const STARTED = '2026-11-19T07:10:43.000Z';

function project({ task = true, active = true, floor = null, entry = {} } = {}) {
    const root = tmp('fankeel-guard-model-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    if (task) {
        fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({
            task: 'x', claims: [], stage: 'build', active, started: STARTED, updated: STARTED, ...entry,
        }));
    }
    if (floor) fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'dispatch.floor': floor }));
    return root;
}

function dispatch(root, input, extra) {
    const out = execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify(Object.assign({
            session_id: SID, cwd: root, tool_name: 'Agent',
            tool_input: Object.assign({ description: 'look', prompt: 'read the files' }, input),
        }, extra)),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-guard-model-cfg-') }),
    });
    return out ? JSON.parse(out).hookSpecificOutput : null;
}

const reasonFor = (floor) => 'fankeel: 帶 model 重派 — 批次與讀檔用 sonnet，要下判斷的用 opus（dispatch.floor ' + floor + '）';

test('during a task, a model-less general-purpose, claude or untyped dispatch is denied with the exact message', () => {
    for (const input of [{}, { subagent_type: '' }, { subagent_type: 'general-purpose' }, { subagent_type: 'claude' }, { subagent_type: 'general-purpose', model: null }]) {
        const h = dispatch(project(), input);
        assert.ok(h, JSON.stringify(input));
        assert.equal(h.permissionDecision, 'deny', JSON.stringify(input));
        assert.equal(h.permissionDecisionReason, reasonFor('sonnet'), JSON.stringify(input));
        assert.equal(h.updatedInput, undefined, 'denied, never rewritten');
    }
});

test('an empty or inherit model is no model: denied mid-task', () => {
    for (const model of ['', 'inherit']) {
        const h = dispatch(project(), { subagent_type: 'general-purpose', model });
        assert.ok(h, model);
        assert.equal(h.permissionDecision, 'deny', model);
    }
});

test('an active placeholder with no task (/fankeel-ask, /fankeel init) lets a model-less dispatch through', () => {
    assert.equal(dispatch(project({ entry: { task: '', stage: 'ask', class: 'ask' } }), { subagent_type: 'general-purpose' }), null);
});

test('the Task tool name and a dispatch from inside a subagent are denied the same way', () => {
    assert.equal(dispatch(project(), { subagent_type: 'general-purpose' }, { tool_name: 'Task' }).permissionDecision, 'deny');
    const inner = dispatch(project(), { subagent_type: 'general-purpose' }, { agent_id: 'agt_01', agent_type: 'fankeel:fankeel-brain' });
    assert.equal(inner.permissionDecision, 'deny');
});

test('the message names the profile\'s dispatch.floor', () => {
    assert.equal(dispatch(project({ floor: 'opus' }), { subagent_type: 'general-purpose' }).permissionDecisionReason, reasonFor('opus'));
});

test('a dispatch that carries a model goes through', () => {
    for (const type of [undefined, 'general-purpose', 'claude']) {
        assert.equal(dispatch(project(), { subagent_type: type, model: 'sonnet' }), null, String(type));
        assert.equal(dispatch(project(), { subagent_type: type, model: 'opus' }), null, String(type));
    }
});

test('with no task, or a task that is not active, nothing is denied', () => {
    assert.equal(dispatch(project({ task: false }), { subagent_type: 'general-purpose' }), null);
    assert.equal(dispatch(project({ active: false }), { subagent_type: 'general-purpose' }), null);
});

test('fork and agents that pin their own model go through without one', () => {
    for (const type of ['fork', 'fankeel:fankeel-reader', 'fankeel:fankeel-implementer', 'Explore', 'Plan']) {
        assert.equal(dispatch(project(), { subagent_type: type }), null, type);
    }
});
