'use strict';

// await-28: an agent woken by a SendMessage after it had already handed back
// answered in its transcript and stopped; with no newer hand-back, report or
// commit file the wait ran its 30 minutes and wrote a failure handoff that
// was none (docs/90-agent/judgements/2026-11-17-six-fixes-design.md, item 5a).
// agent-3: a controller woken by an interim "waiting on its own background
// work" notice runs await and reads `already awaiting`; that line now names
// who is still out and how long since each last wrote (item 2a).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const awaitCli = require('../scripts/await.js');
const { agentTranscript, wokenAndStopped } = require('../lib/handoff.js');
const { markEnded } = require('../lib/agentends.js');
const registry = require('../lib/registry.js');

const SID = 'aaaaaaaa-0000-4000-8000-000000000281';
const AGENT = 'a93390c247a0ef130';
const CHILD = 'c5d6e7f8a9b0c1d2e';
const line = (o) => JSON.stringify(o) + '\n';
const iso = (ms) => new Date(ms).toISOString();

const prompt = (ms) => line({ type: 'user', timestamp: iso(ms), message: { role: 'user', content: 'survey' } });
const handBack = (ms) => line({ type: 'assistant', timestamp: iso(ms - 1), message: { id: 'mh', role: 'assistant', content: [{ type: 'tool_use', id: 'hb', name: 'SubagentHandback', input: { message: 'done' } }] } })
    + line({ type: 'user', timestamp: iso(ms), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'hb', content: [{ type: 'text', text: '{"success":true,"message":"Report delivered to your caller."}' }] }] } });
const woke = (ms) => line({ type: 'user', timestamp: iso(ms), message: { role: 'user', content: 'commit.js: committed 1a2b3c4' } });
const reply = (ms) => line({ type: 'assistant', timestamp: iso(ms), message: { id: 'mr', role: 'assistant', content: [{ type: 'text', text: 'noted' }] } });
const toolOut = (ms) => line({ type: 'assistant', timestamp: iso(ms), message: { id: 'mt', role: 'assistant', content: [{ type: 'tool_use', id: 'tu', name: 'Bash', input: { command: 'git log -1' } }] } });

// A survey brain marked a minute ago (the SendMessage that woke it re-set the mark).
function fixture() {
    const now = Date.now();
    const markAt = now - 60000;
    const root = tmp('fankeel-await-woken-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({
        task: 'x', claims: [], active: true, stage: 'survey', started: '2026-11-16T16:34:17.000Z', updated: iso(now), moves: [['survey', 1]],
        inflight: { stage: 'survey', agentId: AGENT, at: markAt },
    }));
    const config = tmp('fankeel-await-woken-config-');
    const main = path.join(config, 'projects', 'F--x', SID + '.jsonl');
    fs.mkdirSync(path.join(config, 'projects', 'F--x', SID, 'subagents'), { recursive: true });
    fs.writeFileSync(main, '{}\n');
    const task = path.join(root, '.fankeel', 'build', 'task-20261116T163417').replace(/\\/g, '/');
    fs.mkdirSync(task, { recursive: true });
    return { now, markAt, root, main, own: agentTranscript(main, AGENT), task, env: { CLAUDE_CONFIG_DIR: config } };
}

test('woken after its hand-back and stopped again with nothing out: returned at once, no failure handoff, mark cleared', async () => {
    const f = fixture();
    fs.writeFileSync(f.own, prompt(f.now - 600000) + handBack(f.now - 120000) + woke(f.now - 50000) + reply(f.now - 40000));
    markEnded(f.root, SID, AGENT, f.now - 30000);
    const t0 = Date.now();
    const out = await awaitCli.main(['--session', SID, '--root', f.root, '--timeout', '5'], f.env);
    assert.ok(out.text.startsWith('returned ' + AGENT + ' — '), out.text);
    assert.ok(Date.now() - t0 < 3000, 'took ' + (Date.now() - t0) + ' ms');
    assert.equal(fs.existsSync(f.task + '/survey-failed.md'), false);
    assert.deepEqual(registry.inflights(registry.readSession(f.root, SID)), []);
});

test('a brain given its gate answer and still working is not ended early', async () => {
    const f = fixture();
    fs.writeFileSync(f.own, prompt(f.now - 600000) + handBack(f.now - 120000) + woke(f.now - 50000) + reply(f.now - 40000));
    // No stop since the mark: the SendMessage started it again (hooks/agent-end.js clears the stop on SubagentStart).
    const out = await awaitCli.main(['--session', SID, '--root', f.root, '--timeout', '1'], f.env);
    assert.doesNotMatch(out.text, /^returned /, out.text);
});

test('wokenAndStopped holds only with a hand-back before the mark, a stop after it, and nothing out', () => {
    const f = fixture();
    const body = prompt(f.now - 600000) + handBack(f.now - 120000) + woke(f.now - 50000);
    fs.writeFileSync(f.own, body + reply(f.now - 40000));
    assert.equal(wokenAndStopped(f.own, f.markAt, f.now - 30000, []), true);
    assert.equal(wokenAndStopped(f.own, f.markAt, f.markAt - 1000, []), false, 'the stop is the one before the wake');
    assert.equal(wokenAndStopped(f.own, f.markAt, undefined, []), false, 'no stop recorded');
    assert.equal(wokenAndStopped(f.own, f.markAt, f.now - 30000, [{ agentId: CHILD }]), false, 'a dispatched agent has not come back');
    fs.writeFileSync(f.own, body + toolOut(f.now - 40000));
    assert.equal(wokenAndStopped(f.own, f.markAt, f.now - 30000, []), false, 'a tool call is out');
    fs.writeFileSync(f.own, prompt(f.now - 600000) + woke(f.now - 50000) + reply(f.now - 40000));
    assert.equal(wokenAndStopped(f.own, f.markAt, f.now - 30000, []), false, 'never handed back');
    fs.writeFileSync(f.own, prompt(f.now - 600000) + handBack(f.now - 10000));
    assert.equal(wokenAndStopped(f.own, f.markAt, f.now - 5000, []), false, 'a hand-back after the mark is the ordinary returned');
});

test('already awaiting names the agents still out with seconds since each last wrote, and says an interim notice is no report', async () => {
    const f = fixture();
    fs.writeFileSync(f.own, prompt(f.now - 600000));
    fs.utimesSync(f.own, (f.now - 12000) / 1000, (f.now - 12000) / 1000);
    const spawn = path.join(f.root, '.fankeel', 'build', 'spawn');
    fs.mkdirSync(spawn, { recursive: true });
    fs.writeFileSync(path.join(spawn, CHILD + '.json'), JSON.stringify({ parentAgentId: AGENT, subagentType: 'fankeel:fankeel-reader', at: iso(f.now - 20000) }));
    const child = agentTranscript(f.main, CHILD);
    fs.writeFileSync(child, prompt(f.now - 20000));
    fs.utimesSync(child, (f.now - 3000) / 1000, (f.now - 3000) / 1000);
    const marker = f.task + '/survey.md.await';
    fs.writeFileSync(marker, JSON.stringify({ pid: process.pid, agentId: AGENT }));
    fs.utimesSync(marker, (f.now - 60000) / 1000, (f.now - 60000) / 1000);
    const out = await awaitCli.main(['--session', SID, '--root', f.root, '--timeout', '1'], f.env);
    assert.ok(out.text.startsWith('already awaiting ' + AGENT + ' — another await is waiting on this agent already: end your turn; its line will come.'), out.text);
    const m = new RegExp(' Still out: ' + AGENT + ' \\(last write (\\d+)s ago\\), ' + CHILD + ' \\(last write (\\d+)s ago\\)\\. ').exec(out.text);
    assert.ok(m, out.text);
    assert.ok(Number(m[1]) >= 11 && Number(m[1]) <= 20, 'own: ' + m[1]);
    assert.ok(Number(m[2]) >= 2 && Number(m[2]) <= 10, 'child: ' + m[2]);
    assert.match(out.text, /"waiting on its own background work" is interim, not a report\.$/);
});
