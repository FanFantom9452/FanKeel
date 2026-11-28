'use strict';

// cache-3 (task-20261118T155556 design): a stage agent that would wait on its
// own subagents hands them over as a `fanout:` items file instead. await.js
// prints one ready Agent call per item, and `--resume` brings every result
// file back — by SendMessage inside the cache, by a fresh brain past it.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { main: awaitMain } = require('../scripts/await.js');
const registry = require('../lib/registry.js');

const SID = 'aaaaaaaa-0000-4000-8000-0000000000c3';
const AGENT = 'a7c3e0';
const STARTED = '2026-11-18T10:00:00.000Z';
const READER = 'fankeel:fankeel-reader';
const PLAN_MARK = { stage: 'plan', at: 1, agentId: AGENT };
const GROUP_MARK = { stage: 'build', at: 1, agentId: AGENT, group: 7 };
const ITEMS = [
    { label: 'r1', prompt: 'read one', agentType: READER, model: 'sonnet' },
    { label: 'r2', prompt: 'read two', agentType: READER, model: 'haiku' },
];

let n = 0;
// As tests/await-idle-return.test.js builds one: `prompt` is line 1 of the
// agent's transcript, and `idleMs` how long ago that transcript last moved.
function session({ stage = 'plan', prompt = stage, mark = PLAN_MARK, idleMs = 1000 } = {}) {
    const slug = 'F--f' + (++n);
    const root = tmp('fankeel-await-fanout-root-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({ active: true, stage, started: STARTED, moves: [[stage, 1]], inflight: mark }));
    const config = tmp('fankeel-await-fanout-config-');
    const project = path.join(config, 'projects', slug);
    fs.mkdirSync(path.join(project, SID, 'subagents'), { recursive: true });
    fs.writeFileSync(path.join(project, SID + '.jsonl'), 'x\n');
    const own = path.join(project, SID, 'subagents', 'agent-' + AGENT + '.jsonl');
    fs.writeFileSync(own, JSON.stringify({ type: 'user', message: { content: prompt } }) + '\n');
    const t = (Date.now() - idleMs) / 1000;
    fs.utimesSync(own, t, t);
    const task = path.join(root, '.fankeel', 'build', 'task-20261118T100000').replace(/\\/g, '/');
    fs.mkdirSync(task, { recursive: true });
    return { root, env: { CLAUDE_CONFIG_DIR: config }, task };
}
const marked = (g) => registry.inflights(registry.readSession(g.root, SID)).some((m) => m.agentId === AGENT);

// The items file and a report whose last line hands it over, as
// `fanout.js write --agents` and the brain leave them.
function handOver(g, report, stage) {
    const file = g.task + '/fanout-' + stage + '-1.json';
    fs.writeFileSync(file, JSON.stringify(ITEMS, null, 2) + '\n');
    fs.writeFileSync(path.join(g.task, report), 'reading out\n\nfanout: ' + file + '\n');
    return file;
}
const resultsOf = (g, stage) => [1, 2].map((k) => g.task + '/scratch/fanout-result-' + stage + '-1-' + k + '.md');
function writeResults(files) {
    fs.mkdirSync(path.dirname(files[0]), { recursive: true });
    for (const f of files) fs.writeFileSync(f, 'result\n');
}
const said = (file) => '\n\nWrite your whole result to ' + file + ' (Write, or a Bash heredoc if you have no Write tool) and return only that path.';

test('a fanout hand-over prints one ready Agent call per item, the station-down line and a resume line, and asks no gate', async () => {
    const g = session();
    const file = handOver(g, 'plan.md', 'plan');
    const out = await awaitMain(['--session', SID, '--root', g.root, '--timeout', '2'], g.env);
    const lines = out.text.split('\n');
    assert.equal(lines.length, 5, out.text);
    assert.equal(lines[0], 'fanout ' + file + ' — send the 2 `agent` lines below as 2 Agent calls in one response, each line\'s JSON as that call\'s input exactly; each agent writes its result to the file its prompt names and returns only that path.');
    const [one, two] = resultsOf(g, 'plan');
    assert.ok(lines[1].startsWith('agent 1/2: '), out.text);
    assert.deepEqual(JSON.parse(lines[1].slice('agent 1/2: '.length)), { description: 'r1', subagent_type: READER, model: 'sonnet', prompt: 'read one' + said(one) });
    assert.ok(lines[2].startsWith('agent 2/2: '), out.text);
    assert.deepEqual(JSON.parse(lines[2].slice('agent 2/2: '.length)), { description: 'r2', subagent_type: READER, model: 'haiku', prompt: 'read two' + said(two) });
    // No serve.json in the test's config dir, so no station answers.
    assert.equal(lines[3], 'station 沒開，啟動：`node ' + path.join(__dirname, '..', 'scripts', 'station.js').replace(/\\/g, '/') + ' serve`', out.text);
    assert.match(lines[4], /^resume: when every agent above has returned, run `node .*\/scripts\/await\.js --resume a7c3e0 --session aaaaaaaa-0000-4000-8000-0000000000c3` before any SendMessage to a7c3e0 and do what its line says\.$/, out.text);
    assert.doesNotMatch(out.text, /\n(no )?questions: /);
    assert.ok(marked(g), 'the brain stays marked until --resume says fresh');
});

test('inside five minutes, --resume says to SendMessage `Fanout returned:` and the result paths, and keeps the mark', async () => {
    const g = session({ idleMs: 60 * 1000 });
    handOver(g, 'plan.md', 'plan');
    const results = resultsOf(g, 'plan');
    writeResults(results);
    const out = await awaitMain(['--resume', AGENT, '--session', SID, '--root', g.root], g.env);
    assert.equal(out.text.replace(/idle \d+s/, 'idle Ns'), 'send a7c3e0 — idle Ns, inside the 5-minute cache: SendMessage it `Fanout returned:` and these paths, one per line, exactly: ' + results.join(', ') + '.');
    assert.ok(marked(g));
});

test('past five minutes, --resume prints fresh with the result paths in the new brain\'s prompt and clears the mark', async () => {
    const g = session({ idleMs: 10 * 60 * 1000 });
    handOver(g, 'plan.md', 'plan');
    const results = resultsOf(g, 'plan');
    writeResults(results);
    const out = await awaitMain(['--resume', AGENT, '--session', SID, '--root', g.root], g.env);
    assert.match(out.text, /^fresh a7c3e0 — idle \d+s, past the 5-minute cache: a SendMessage would write its whole context into the cache again\. /, out.text);
    assert.ok(out.text.endsWith(' Do not SendMessage it; dispatch a fresh `fankeel:fankeel-brain`, prompt `plan` plus `Your last report: ' + g.task + '/plan.md. Fanout returned: '
        + results.join(', ') + '.`, then run await as your rules say.'), out.text);
    assert.ok(!marked(g), 'the idle brain\'s mark is gone, so the controller may dispatch another');
});

test('a result file an agent did not write is named, so its returned text goes in its place', async () => {
    const g = session({ idleMs: 60 * 1000 });
    handOver(g, 'plan.md', 'plan');
    const results = resultsOf(g, 'plan');
    writeResults(results.slice(0, 1));
    const out = await awaitMain(['--resume', AGENT, '--session', SID, '--root', g.root], g.env);
    assert.ok(out.text.endsWith(results.join(', ') + '. Not written: ' + results[1] + ' — its agent returned without writing it: add that agent\'s returned text after its path.'), out.text);
});

test('a group brain\'s fanout hand-over keeps its mark, tagged with its group', async () => {
    const g = session({ stage: 'build', prompt: 'build group 7', mark: GROUP_MARK });
    const file = handOver(g, 'build-g7.md', 'build');
    const out = await awaitMain(['--session', SID, '--root', g.root, '--agent', AGENT, '--timeout', '2'], g.env);
    assert.ok(out.text.startsWith('group 7, agent a7c3e0: fanout ' + file + ' — '), out.text);
    assert.ok(out.text.includes(said(g.task + '/scratch/fanout-result-build-1-1.md').replace(/\n/g, '\\n')), out.text);
    assert.ok(marked(g), 'a group brain waiting on its fan-out is re-marked, not cleared');
});
