'use strict';

// await-26: an agent that handed back with nothing new written left its await
// to the 30-minute timeout, which woke the session with a failure handoff that
// was none. await-25: that waiter still counted as live, so every await the
// controller opened after the hand-back was refused as `already awaiting`.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { awaitState, awaitHandoff, liveAwait, waiterOf, agentTranscript } = require('../lib/handoff.js');
const awaitCli = require('../scripts/await.js');
const registry = require('../lib/registry.js');

const SID = 'aaaaaaaa-0000-4000-8000-000000000044';
const AGENT = 'a1b2c3d4e5f6a7b8c';
const HOOK = path.join(__dirname, '..', 'hooks', 'guard.js');

const promptLine = (text) => JSON.stringify({ type: 'user', timestamp: new Date(Date.now() - 600000).toISOString(), message: { role: 'user', content: text } }) + '\n';
const handBack = (ms) => JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: 'hb', name: 'SubagentHandback', input: { message: 'done' } }] } }) + '\n'
    + JSON.stringify({ type: 'user', timestamp: new Date(ms).toISOString(), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'hb', content: [{ type: 'text', text: '{"success":true,"message":"Report delivered to your caller."}' }] }] } }) + '\n';

function fixture(record) {
    const root = tmp('fankeel-await-handed-back-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey,build,verify' }));
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify(Object.assign({
        task: 'x', claims: [], active: true, stage: 'survey', started: '2026-09-23T10:00:00.000Z', updated: '2026-09-23T10:00:00.000Z', moves: [['survey', 1]],
    }, record)));
    const config = tmp('fankeel-await-handed-back-config-');
    const main = path.join(config, 'projects', 'F--x', SID + '.jsonl');
    fs.mkdirSync(path.join(config, 'projects', 'F--x', SID, 'subagents'), { recursive: true });
    fs.writeFileSync(main, '{}\n');
    const own = agentTranscript(main, AGENT);
    fs.writeFileSync(own, promptLine('survey'));
    const task = path.join(root, '.fankeel', 'build', 'task-20260923T100000').replace(/\\/g, '/');
    fs.mkdirSync(task, { recursive: true });
    return { root, config, main, own, task, env: { CLAUDE_CONFIG_DIR: config } };
}

// A live waiter on AGENT (this test process's own pid), written a minute ago.
function waiter(f) {
    const marker = f.task + '/survey.md.await';
    fs.writeFileSync(marker, JSON.stringify({ pid: process.pid, agentId: AGENT }));
    const was = (Date.now() - 60000) / 1000;
    fs.utimesSync(marker, was, was);
    return marker;
}

test('agentTranscript sits beside the session transcript, under subagents/', () => {
    assert.equal(agentTranscript('/c/projects/F--x/s.jsonl', 'a1'), path.join('/c/projects/F--x/s', 'subagents', 'agent-a1.jsonl'));
    assert.equal(agentTranscript(undefined, 'a1'), null);
    assert.equal(agentTranscript('/c/s.jsonl', null), null);
});

test('awaitState: a hand-back with nothing new written is returned; a report written after since still comes first', () => {
    const dir = tmp('fankeel-await-handed-back-state-');
    const base = { handoff: path.join(dir, 'survey.md'), commit: [path.join(dir, 'survey-commit.md')], since: 1000, activity: [], idleMs: 180000, started: 1000, now: 2000 };
    assert.equal(awaitState(base), null);
    assert.equal(awaitState({ ...base, returned: false }), null);
    assert.equal(awaitState({ ...base, returned: true }), 'returned');
    fs.writeFileSync(base.handoff, 'report\n');
    assert.equal(awaitState({ ...base, returned: true, handedBack: true }), 'handoff');
});

test('awaitHandoff ends returned, well before its timeout, once the agent hands back during the wait', async () => {
    const dir = tmp('fankeel-await-handed-back-wait-');
    let back = false;
    const asked = [];
    setTimeout(() => { back = true; }, 100);
    const t0 = Date.now();
    const state = await awaitHandoff({
        handoff: path.join(dir, 'task', 'survey.md'), commit: [], since: 0, idleMs: 180000, timeoutMs: 5000, returnPollMs: 50,
        returned: (after) => { asked.push(after); return back; },
    });
    assert.equal(state, 'returned');
    assert.ok(Date.now() - t0 < 2000, 'took ' + (Date.now() - t0) + ' ms');
    assert.ok(asked.length && asked.every((a) => a >= t0), 'only a hand-back after the wait began counts');
});

test('await.js prints returned for an agent that hands back mid-wait: no timeout, no failure handoff, mark cleared', async () => {
    const f = fixture({ inflight: { stage: 'survey', agentId: AGENT, at: Date.now() - 1000 } });
    setTimeout(() => fs.appendFileSync(f.own, handBack(Date.now())), 200);
    const out = await awaitCli.main(['--session', SID, '--root', f.root, '--timeout', '1.5'], f.env);
    assert.ok(out.text.startsWith('returned ' + AGENT + ' — '), out.text);
    assert.doesNotMatch(out.text, /timeout|Failure handoff/);
    assert.equal(fs.existsSync(f.task + '/survey-failed.md'), false);
    assert.deepEqual(registry.inflights(registry.readSession(f.root, SID)), []);
});

test('a waiter whose agent has handed back is no live waiter, and await.js does not say already awaiting', async () => {
    const f = fixture({ inflight: { stage: 'survey', agentId: AGENT, at: Date.now() - 120000 } });
    const marker = waiter(f);
    assert.ok(waiterOf(marker, AGENT, f.own), 'no hand-back yet: a waiter');
    assert.ok(waiterOf(marker, AGENT, null), 'no transcript to read: a waiter, as before');
    fs.appendFileSync(f.own, handBack(Date.now() - 1000));
    assert.equal(waiterOf(marker, AGENT, f.own), null);
    assert.equal(liveAwait(f.root, registry.readSession(f.root, SID), AGENT, f.own), null);
    const out = await awaitCli.main(['--session', SID, '--root', f.root, '--timeout', '0.3'], f.env);
    assert.doesNotMatch(out.text, /^already awaiting/, out.text);
});

function guard(f) {
    return execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify({ session_id: SID, cwd: f.root, transcript_path: f.main, tool_name: 'Bash',
            tool_input: { command: 'node F:/ymlab/fankeel-dist/scripts/await.js --session ' + SID, run_in_background: true } }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: f.root, CLAUDE_CONFIG_DIR: f.config }),
    });
}
const decisionOf = (out) => (out ? JSON.parse(out).hookSpecificOutput.permissionDecision : null);

test('the guard refuses a second await once while the agent works, and lets the next through after it has handed back', () => {
    const f = fixture({ inflight: { stage: 'survey', agentId: AGENT, at: Date.now() - 120000 } });
    waiter(f);
    const refused = guard(f);
    assert.equal(decisionOf(refused), 'deny');
    assert.match(JSON.parse(refused).hookSpecificOutput.permissionDecisionReason, /already awaiting a1b2c3d4e5f6a7b8c/);
    fs.appendFileSync(f.own, handBack(Date.now() - 1000));
    assert.equal(decisionOf(guard(f)), null, 'the waiter outlived the hand-back: the next await is not refused');
});
