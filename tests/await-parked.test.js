'use strict';

// 2026-11-04 (task-20261104T042157): a build close brain ended its turn on the
// fast suite it ran in the background, the suite ended, and no wake reached
// it; await.js sat out two 30-minute timeouts before asking the user. Once the
// brain's own stop is recorded, every shell it launched has ended and nothing
// has moved for --park seconds, await.js says `parked` and to dispatch a fresh
// brain with the last handoff path.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');

// lib/shells.js reads background shell output under os.tmpdir().
const TMP = tmp('fankeel-await-parked-tmp-');
process.env.TEMP = TMP;
process.env.TMP = TMP;
process.env.TMPDIR = TMP;

const { main: awaitMain } = require('../scripts/await.js');
const { markEnded } = require('../lib/agentends.js');
const registry = require('../lib/registry.js');

const SID = 'aaaaaaaa-0000-4000-8000-0000000000f1';
const AGENT = 'a3f9c2';
const line = (o) => JSON.stringify(o) + '\n';
const OLD = Date.now() - 10 * 60 * 1000;

let n = 0;
function brain({ shellEnded = true, stopped = true } = {}) {
    const slug = 'F--x' + (++n);
    const root = tmp('fankeel-await-parked-root-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({ active: true, stage: 'build', started: '2026-11-04T04:21:57.000Z',
        moves: [['build', 1]], inflight: { stage: 'build', at: OLD - 60000, agentId: AGENT, kind: 'close' } }));
    const config = tmp('fankeel-await-parked-config-');
    const project = path.join(config, 'projects', slug);
    fs.mkdirSync(path.join(project, SID, 'subagents'), { recursive: true });
    fs.writeFileSync(path.join(project, SID + '.jsonl'), 'x\n');
    const own = path.join(project, SID, 'subagents', 'agent-' + AGENT + '.jsonl');
    fs.writeFileSync(own, line({ type: 'user', message: { content: 'build close' } })
        + line({ type: 'assistant', message: { id: 'm1', content: [{ type: 'tool_use', id: 'toolu_s', name: 'Bash', input: { command: 'node scripts/suite.js --fast', description: 'fast suite', run_in_background: true } }] } })
        + line({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'toolu_s', content: 'Command running in background with ID: bsh1' }] }, toolUseResult: { backgroundTaskId: 'bsh1' } })
        + line({ type: 'assistant', message: { id: 'm2', content: [{ type: 'text', text: 'waiting' }] } }));
    fs.utimesSync(own, OLD / 1000, OLD / 1000);
    const tasks = path.join(TMP, 'claude', slug, SID, 'tasks');
    fs.mkdirSync(tasks, { recursive: true });
    const out = path.join(tasks, 'bsh1.output');
    fs.writeFileSync(out, 'suite: 900 pass, 0 fail @ 1234abcd\n' + (shellEnded ? '[exited with code 0]\n' : ''));
    fs.utimesSync(out, OLD / 1000, OLD / 1000);
    if (stopped) markEnded(root, SID, AGENT, OLD);
    return { root, env: { CLAUDE_CONFIG_DIR: config }, task: path.join(root, '.fankeel', 'build', 'task-20261104T042157').replace(/\\/g, '/') };
}

test('await.js says parked for a brain that stopped on a background shell which ended with nothing moving since, and clears its mark', async () => {
    const g = brain();
    const out = await awaitMain(['--session', SID, '--root', g.root, '--idle', '999', '--park', '1', '--timeout', '20'], g.env);
    assert.match(out.text, /^parked a3f9c2 — it ended its turn on its background shell `fast suite`, which has ended, and nothing has moved for 0 minutes: the wake it was owed never came\. Dispatch a fresh stage agent with the same line, naming the last handoff path: none written yet\./, out.text);
    assert.match(out.text, /Failure handoff: /);
    const body = fs.readFileSync(g.task + '/build-failed.md', 'utf8');
    assert.match(body, /^mode: parked$/m);
    assert.match(body, /^next: dispatch a fresh stage agent with the same line and the last handoff path$/m);
    assert.deepEqual(registry.inflights(registry.readSession(g.root, SID)), [], 'the parked brain\'s mark is cleared like a lost one');
});

test('await.js does not say parked while the shell still runs, nor for a brain whose stop was never recorded', async () => {
    for (const g of [brain({ shellEnded: false }), brain({ stopped: false })]) {
        const out = await awaitMain(['--session', SID, '--root', g.root, '--idle', '999', '--park', '1', '--timeout', '1.5'], g.env);
        assert.match(out.text, /^timeout — /, out.text);
    }
});

test('--park must be a positive number', async () => {
    const out = await awaitMain(['--session', SID, '--park', '0']);
    assert.equal(out.code, 2);
    assert.match(out.text, /--park <seconds>/);
});
