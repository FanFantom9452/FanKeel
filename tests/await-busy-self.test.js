'use strict';

// await-29: the hard timer said busy whenever any activity file moved, the
// stage agent's own transcript among them, so an agent writing in a loop of
// its own was never timed out and no failure handoff was written. The busy
// line says "its subagents are still writing": now only they count.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const awaitCli = require('../scripts/await.js');
const { awaitHandoff } = require('../lib/handoff.js');
const tmp = require('./tmp.js');

const SID = 'aaaaaaaa-0000-4000-8000-000000000291';

function at(file, ms) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, 'x\n');
    fs.utimesSync(file, ms / 1000, ms / 1000);
}

// A build group-2 brain with its mark; its own transcript moved a second ago.
function fixture() {
    const root = tmp('fankeel-await-busy-self-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({
        active: true, stage: 'build', started: '2026-09-23T10:00:00.000Z', moves: [['build', 1]],
        inflight: { stage: 'build', at: 1, agentId: 'a2', group: 2 },
    }));
    const config = tmp('fankeel-await-busy-self-config-');
    const sub = path.join(config, 'projects', 'F--x', SID, 'subagents');
    at(path.join(config, 'projects', 'F--x', SID + '.jsonl'), Date.now());
    at(path.join(sub, 'agent-a2.jsonl'), Date.now() - 1000);
    const task = path.join(root, '.fankeel', 'build', 'task-20260923T100000').replace(/\\/g, '/');
    return { root, sub, task, env: { CLAUDE_CONFIG_DIR: config } };
}

test('awaitHandoff leaves o.own out of the busy snapshot', async () => {
    const dir = tmp('fankeel-await-busy-self-unit-');
    const own = path.join(dir, 'subagents', 'agent-a1.jsonl');
    const child = path.join(dir, 'subagents', 'agent-c1.jsonl');
    at(own, Date.now());
    at(child, Date.now());
    const o = { handoff: path.join(dir, 'task', 'build.md'), commit: [], since: 0, idleMs: 180000, timeoutMs: 400, own, activity: () => [own, child] };
    setTimeout(() => at(own, Date.now() + 5000), 100);
    assert.equal(await awaitHandoff(o), 'timeout', 'only its own transcript moved');
    setTimeout(() => at(child, Date.now() + 5000), 100);
    assert.equal(await awaitHandoff(o), 'busy', 'a subagent of its own moved');
});

test('await.js: only the stage agent\'s own transcript moving is a timeout with a failure handoff', async () => {
    const f = fixture();
    const pending = awaitCli.main(['--session', SID, '--root', f.root, '--timeout', '0.5'], f.env);
    setTimeout(() => at(path.join(f.sub, 'agent-a2.jsonl'), Date.now() + 5000), 100);
    const out = await pending;
    assert.match(out.text, /^group 2, agent a2: timeout — /, out.text);
    assert.ok(out.text.endsWith(' Failure handoff: ' + f.task + '/build-g2-failed.md.'), out.text);
    assert.match(fs.readFileSync(f.task + '/build-g2-failed.md', 'utf8'), /^mode: timeout$/m);
});

test('await.js: a subagent moving is busy, its last move read off that file and not the agent\'s own', async () => {
    const f = fixture();
    const pending = awaitCli.main(['--session', SID, '--root', f.root, '--timeout', '0.5'], f.env);
    // Its own transcript is a second old; the child it dispatched wrote 30 seconds back, during the wait.
    setTimeout(() => at(path.join(f.sub, 'agent-c7.jsonl'), Date.now() - 30000), 100);
    const out = await pending;
    assert.match(out.text, /^group 2, agent a2: busy a2 — its subagents are still writing \(last move (29|30|31)s ago\)/, out.text);
    assert.equal(fs.existsSync(f.task + '/build-g2-failed.md'), false, 'busy is not a failure');
});
