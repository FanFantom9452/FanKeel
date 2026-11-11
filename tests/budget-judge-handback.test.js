'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'budget.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000012';

function seed() {
    const root = tmp('fankeel-budget-jh-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify({ task: 'x', stage: 'design', active: true,
        started: new Date(Date.now() - 3600e3).toISOString(), updated: new Date().toISOString() }) + '\n');
    return root;
}

function run(root, over) {
    const payload = Object.assign({ hook_event_name: 'PreToolUse', session_id: MINE, agent_id: 'agentj1', cwd: root,
        transcript_path: path.join(root, 'transcript.jsonl') }, over);
    const out = execFileSync(process.execPath, [HOOK], { input: JSON.stringify(payload), encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-') }) });
    return out ? JSON.parse(out) : null;
}
const denied = (o) => !!(o && o.hookSpecificOutput && o.hookSpecificOutput.permissionDecision === 'deny');

test('a judge reading a whole file is denied; its brief and a limited Read are not', () => {
    const root = seed();
    const judge = { tool_name: 'Read', agent_type: 'fankeel:fankeel-judge' };
    assert.ok(denied(run(root, Object.assign({ tool_input: { file_path: path.join(root, 'lib', 'x.js') } }, judge))));
    assert.ok(!denied(run(root, Object.assign({ tool_input: { file_path: path.join(root, '.fankeel', 'build', 'ask', '1-x-brief.md') } }, judge))));
    assert.ok(!denied(run(root, Object.assign({ tool_input: { file_path: path.join(root, 'lib', 'x.js'), offset: 10, limit: 20 } }, judge))));
    assert.ok(!denied(run(root, { tool_name: 'Read', agent_type: 'fankeel:fankeel-reader', tool_input: { file_path: path.join(root, 'lib', 'x.js') } })));
});

test('a reader hand-back over the cap is denied once, then let through', () => {
    const root = seed();
    const back = { tool_name: 'SubagentHandback', agent_type: 'fankeel:fankeel-reader', tool_input: { message: 'x'.repeat(4000) } };
    const first = run(root, back);
    assert.ok(denied(first));
    assert.match(first.hookSpecificOutput.permissionDecisionReason, /4000 characters/);
    assert.ok(!denied(run(root, back)));
});

test('a judge or a brain hands back at any length; a short reader hand-back passes', () => {
    const root = seed();
    const long = { message: 'x'.repeat(9000) };
    assert.ok(!denied(run(root, { tool_name: 'SubagentHandback', agent_type: 'fankeel:fankeel-judge', tool_input: long })));
    assert.ok(!denied(run(root, { tool_name: 'SubagentHandback', agent_type: 'fankeel-brain', agent_id: 'agentb1', tool_input: long })));
    assert.ok(!denied(run(root, { tool_name: 'SubagentHandback', agent_type: 'fankeel:fankeel-reader', agent_id: 'agentr2', tool_input: { message: 'short' } })));
});
