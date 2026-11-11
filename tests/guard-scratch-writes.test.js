'use strict';

// docs/90-agent/plans/2026-11-11-plan-handover-design.md §2: a read-only
// agent and a controlled stage's controller may write their own task's
// scratch; anywhere else is still refused.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');

const SID = 'aaaaaaaa-0000-4000-8000-000000000001';
function project(over, profile) {
    const root = tmp('fankeel-guard-scratch-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'build', route: ['plan', 'build', 'verify', 'land'], active: true,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
    }, over)) + '\n');
    if (profile) fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify(profile));
    return root;
}
const scratch = (root) => path.join(root, '.fankeel', 'build', 'task-20260919T093012', 'scratch').replace(/\\/g, '/');
function guard(root, command, extra) {
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'guard.js')], {
        cwd: root, encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
        input: JSON.stringify(Object.assign({ session_id: SID, cwd: root, tool_name: 'Bash', tool_input: { command } }, extra)),
    });
    return r.stdout ? JSON.parse(r.stdout).hookSpecificOutput : null;
}
const READER = { agent_id: 'a1', agent_type: 'fankeel-reader' };

test('a read-only agent writes its own task scratch; elsewhere is refused', () => {
    const root = project({});
    assert.equal(guard(root, 'echo x > ' + scratch(root) + '/probe.txt', READER), null);
    assert.equal(guard(root, 'echo x > a.txt', READER).permissionDecision, 'deny');
});

// A regression test, not a red-first one: CONTEXT_RUN (lib/guard.js:399)
// already lets `context.js add` through. It pins that pair down.
test('a judge running context.js add is let through; another context.js verb is still refused', () => {
    const root = project({});
    const judge = { agent_id: 'a1', agent_type: 'fankeel-judge' };
    assert.equal(guard(root, 'node "F:/ymlab/fankeel-dist/scripts/context.js" add "a > b" --at lib/a.js:1 --session ' + SID, judge), null);
    assert.equal(guard(root, 'node "F:/ymlab/fankeel-dist/scripts/context.js" clear --session ' + SID, judge).permissionDecision, 'deny');
});

test('a controlled stage controller logs commit.js into its scratch; a write elsewhere is refused', () => {
    const root = project({}, { 'stage.agents': ['build'] });
    assert.equal(guard(root, 'node F:/ymlab/fankeel/scripts/commit.js -m m > ' + scratch(root) + '/commit.log 2>&1'), null);
    assert.equal(guard(root, 'echo x > lib/a.js').permissionDecision, 'deny');
});
