'use strict';
// build-20: two plans' group 1 run at once. Each waiter finds its own
// stem-bearing report (lib/handoff.js fileFor), and neither reads the other's.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const awaitCli = require('../scripts/await.js');
const tmp = require('./tmp.js');

const SID = 'aaaaaaaa-0000-4000-8000-000000000120';

function at(file, text, ms) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
    fs.utimesSync(file, ms / 1000, ms / 1000);
    return file;
}

function fixture() {
    const now = Date.now();
    const root = tmp('fankeel-await-report-name-');
    const A = path.join(root, 'docs', 'plans', '2026-11-21-patrol-a-pane.md').replace(/\\/g, '/');
    const B = path.join(root, 'docs', 'plans', '2026-11-21-patrol-b-guard.md').replace(/\\/g, '/');
    at(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({
        active: true, stage: 'build', started: '2026-11-21T01:00:00.000Z', moves: [['build', 1]],
        inflight: [
            { stage: 'build', at: now - 60000, agentId: 'ga', group: 1, kind: 'group' },
            { stage: 'build', at: now - 60000, agentId: 'gb', group: 1, kind: 'group' },
        ],
    }), now);
    const config = tmp('fankeel-await-report-name-config-');
    const subs = path.join(config, 'projects', 'F--x', SID, 'subagents');
    at(path.join(config, 'projects', 'F--x', SID + '.jsonl'), '', now);
    const prompt = (plan) => JSON.stringify({ type: 'user', message: { role: 'user', content: 'build group 1 --plan ' + plan } }) + '\n';
    at(path.join(subs, 'agent-ga.jsonl'), prompt(A), now - 50000);
    at(path.join(subs, 'agent-gb.jsonl'), prompt(B), now - 50000);
    const task = path.join(root, '.fankeel', 'build', 'task-20261121T010000');
    return { root, task, now, env: { CLAUDE_CONFIG_DIR: config } };
}

test('two plans\' group 1: each waiter reads its own report', async () => {
    const f = fixture();
    at(path.join(f.task, 'build-g1-2026-11-21-patrol-a-pane.md'), 'a\n', f.now);
    at(path.join(f.task, 'build-g1-2026-11-21-patrol-b-guard.md'), 'b\n', f.now);
    const a = await awaitCli.main(['--session', SID, '--root', f.root, '--agent', 'ga', '--timeout', '5'], f.env);
    assert.match(a.text, /^group 1, agent ga: handoff \S*build-g1-2026-11-21-patrol-a-pane\.md — /);
    const b = await awaitCli.main(['--session', SID, '--root', f.root, '--agent', 'gb', '--timeout', '5'], f.env);
    assert.match(b.text, /^group 1, agent gb: handoff \S*build-g1-2026-11-21-patrol-b-guard\.md — /);
});

test('a waiter whose plan has no report yet times out on its own file, not the other plan\'s', async () => {
    const f = fixture();
    at(path.join(f.task, 'build-g1-2026-11-21-patrol-a-pane.md'), 'a\n', f.now);
    const b = await awaitCli.main(['--session', SID, '--root', f.root, '--agent', 'gb', '--timeout', '0.5'], f.env);
    assert.match(b.text, /^group 1, agent gb: timeout — /);
    assert.ok(fs.existsSync(path.join(f.task, 'build-g1-2026-11-21-patrol-b-guard-failed.md')), b.text);
    assert.equal(fs.readFileSync(path.join(f.task, 'build-g1-2026-11-21-patrol-a-pane.md'), 'utf8'), 'a\n');
});
