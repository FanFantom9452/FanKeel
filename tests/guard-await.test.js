'use strict';

// TODO 已有 await 時別再開一個: a second await.js for an agent that already
// has a live waiter is refused before it starts, so no background shell ends
// and wakes the controller for nothing.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'guard.js');
const SID = 'aaaaaaaa-0000-4000-8000-000000000020';
const STARTED = '2026-11-06T04:36:43.000Z';
const AGENT = 'a1b2c3d4e5f6a7b8c';

function project(marker) {
    const root = tmp('fankeel-guard-await-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({
        task: 'x', claims: [], stage: 'survey', active: true, started: STARTED, updated: STARTED,
        inflight: { stage: 'survey', agentId: AGENT, at: Date.now() },
    }));
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey,build,verify' }));
    const dir = path.join(root, '.fankeel', 'build', 'task-20261106T043643');
    fs.mkdirSync(dir, { recursive: true });
    if (marker) fs.writeFileSync(path.join(dir, 'survey.md.await'), JSON.stringify(marker));
    return root;
}

function run(root, command, extra) {
    return execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify(Object.assign({ session_id: SID, cwd: root, tool_name: 'Bash', tool_input: { command, run_in_background: true } }, extra)),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-guard-await-config-') }),
    });
}

const AWAIT = 'node F:/ymlab/fankeel-dist/scripts/await.js --session ' + SID;
const decisionOf = (out) => (out ? JSON.parse(out).hookSpecificOutput.permissionDecision : null);

test('a second await for an agent with a live waiter is denied', () => {
    const root = project({ pid: process.pid, agentId: AGENT });
    const out = run(root, AWAIT);
    assert.equal(decisionOf(out), 'deny');
    assert.match(JSON.parse(out).hookSpecificOutput.permissionDecisionReason, /already awaiting a1b2c3d4e5f6a7b8c/);
});

test('an await is let through when the waiter is gone, for another agent, or absent', () => {
    assert.equal(decisionOf(run(project({ pid: 999999999, agentId: AGENT }), AWAIT)), null);
    assert.equal(decisionOf(run(project({ pid: process.pid, agentId: 'zzzzzzzzzzzzzzzzz' }), AWAIT)), null);
    assert.equal(decisionOf(run(project(null), AWAIT)), null);
});

test('--agent names the agent the waiter is checked for', () => {
    const root = project({ pid: process.pid, agentId: 'zzzzzzzzzzzzzzzzz' });
    assert.equal(decisionOf(run(root, AWAIT + ' --agent zzzzzzzzzzzzzzzzz')), 'deny');
});

test('a subagent running await.js is not the controller and is left alone', () => {
    const root = project({ pid: process.pid, agentId: AGENT });
    assert.equal(decisionOf(run(root, AWAIT, { agent_id: 'b'.repeat(17), agent_type: 'fankeel:fankeel-brain' })), null);
});

test('only a node invocation of await.js with --session is an await: grep and commit messages are not, a continued line and a quoted path are', () => {
    const root = project({ pid: process.pid, agentId: AGENT });
    assert.equal(decisionOf(run(root, 'grep await.js --session ' + SID)), null);
    assert.doesNotMatch(run(root, 'git commit -m "fix await.js --session"'), /already awaiting/, "git commit is refused on its own rules, not as a second await");
    assert.equal(decisionOf(run(root, 'node F:/ymlab/fankeel-dist/scripts/await.js \\\n  --session ' + SID)), 'deny');
    assert.equal(decisionOf(run(root, 'node "F:/ymlab/fankeel-dist/scripts/await.js" --session ' + SID)), 'deny');
});

test('an await whose quoted path has spaces, or with a node flag before the script, is still an await', () => {
    const root = project({ pid: process.pid, agentId: AGENT });
    assert.equal(decisionOf(run(root, 'node "C:\\Users\\John Smith\\x\\await.js" --session ' + SID)), 'deny');
    assert.equal(decisionOf(run(root, 'node --no-warnings F:/x/await.js --session ' + SID)), 'deny');
    assert.equal(decisionOf(run(root, '& node.exe "C:/a b/await.js" --session ' + SID)), 'deny');
});

test('await.js --resume is a lookup before a new await and is let through; the plain await is still denied', () => {
    const root = project({ pid: process.pid, agentId: AGENT });
    assert.equal(decisionOf(run(root, 'node F:/ymlab/fankeel-dist/scripts/await.js --resume zzzzzzzzzzzzzzzzz --session ' + SID)), null);
    assert.equal(decisionOf(run(root, AWAIT)), 'deny');
});

// guard-19: --resume counts only inside the await.js command itself, so a
// second command on the line that mentions it lets no second await through.
test('guard-19: --resume in another command on the line does not let a second await through', () => {
    const root = project({ pid: process.pid, agentId: AGENT });
    assert.equal(decisionOf(run(root, AWAIT + '; echo --resume')), 'deny');
    assert.equal(decisionOf(run(root, 'echo --resume && ' + AWAIT)), 'deny');
    assert.equal(decisionOf(run(root, AWAIT + ' | grep -- --resume')), 'deny');
    assert.equal(decisionOf(run(root, AWAIT + ' && node x.js --resume')), 'deny');
    assert.equal(decisionOf(run(root, 'node F:/ymlab/fankeel-dist/scripts/await.js --resume zzzzzzzzzzzzzzzzz --session ' + SID + ' 2>&1')), null);
    assert.equal(decisionOf(run(root, 'node F:/ymlab/fankeel-dist/scripts/await.js \\\n  --resume zzzzzzzzzzzzzzzzz --session ' + SID)), null);
    assert.equal(decisionOf(run(root, 'node "F:/a b/await.js" --session ' + SID + ' --resume zzzzzzzzzzzzzzzzz')), null);
});
