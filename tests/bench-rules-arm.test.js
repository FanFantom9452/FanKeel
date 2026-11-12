'use strict';
// ponytail-1 and model-3: the rules/bare pair and the brain-opus/brain-sonnet
// pair, a batch that spans projects under one cap, and the figures each pair
// is read by — all without a claude call.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const bench = require('../lib/bench.js');
const prices = require('../lib/prices.js');
const tmp = require('./tmp.js');

const ROOT = path.join(__dirname, '..');
const SCRIPT = path.join(ROOT, 'scripts', 'bench.js');
const U = '22222222-3333-4444-5555-666666666666';
const jsonl = (rows) => rows.map((r) => JSON.stringify(r)).join('\n') + '\n';

test('the four arms: rules and bare differ only in the plugin, the brain pair only in the brain model', () => {
    const { rules, bare } = bench.ARMS;
    assert.deepEqual(rules.profile, {});
    assert.deepEqual(bare.profile, {});
    assert.equal(bare.plugin, false);
    assert.notEqual(rules.plugin, false);
    assert.equal(rules.any && bare.any, true);
    assert.deepEqual(bench.ARMS['brain-opus'].profile, { 'agent.fankeel-brain.model': 'opus' });
    assert.deepEqual(bench.ARMS['brain-sonnet'].profile, { 'agent.fankeel-brain.model': 'sonnet' });
    assert.deepEqual(bench.ARMS['brain-opus'].pin, { 'fankeel-brain': 'opus' });
    assert.deepEqual(bench.ARMS['brain-sonnet'].pin, { 'fankeel-brain': 'sonnet' });
});

test('claudeArgs leaves --plugin-dir out only when the plugin is false', () => {
    assert.equal(bench.claudeArgs('/plug', 'sonnet', false).includes('--plugin-dir'), false);
    assert.deepEqual(bench.claudeArgs('/plug').slice(2, 4), ['--plugin-dir', '/plug']);
});

test('batchOrder interleaves the projects inside a round and alternates the arms by round', () => {
    assert.deepEqual(bench.batchOrder(['a', 'b'], ['rules', 'bare'], 2).map((x) => x.round + x.project + x.arm + x.seed),
        ['1arules1', '1abare1', '1brules1', '1bbare1', '2abare2', '2arules2', '2bbare2', '2brules2']);
    assert.equal(bench.runTag({ round: 1, project: 'a', arm: 'bare' }, false), 'r1-bare');
    assert.equal(bench.runTag({ round: 1, project: 'a', arm: 'bare' }, true), 'r1-a-bare');
});

test('capStop lets a run start while $0.50 or more of the batch cap is left, and names the round it stopped at', () => {
    const item = { round: 3, project: 'fix-bug', arm: 'bare' };
    assert.equal(bench.capStop(14.5, 15, item, 8, 12), null);
    assert.equal(bench.capStop(14.51, 15, item, 8, 12),
        'capped: $14.51 of $15 spent — stopped before round 3 (fix-bug bare), 8 of 12 runs done');
});

test('locOf sums a numstat, a binary line counting as a file with no lines', () => {
    assert.deepEqual(bench.locOf('3\t1\tlib/slug.js\n-\t-\tlogo.png\n10\t0\tspec/x.spec.js\n'), { added: 13, removed: 1, files: 3 });
    assert.deepEqual(bench.locOf(''), { added: 0, removed: 0, files: 0 });
});

// Three projects: a on build,verify, b seeded on plan,build,verify, c requiring the reviewer.
function projects() {
    const root = tmp('fankeel-bench-pair-');
    const write = (rel, text) => {
        const f = path.join(root, rel);
        fs.mkdirSync(path.dirname(f), { recursive: true });
        fs.writeFileSync(f, text);
    };
    write('a/bench.json', JSON.stringify({ title: 'A', route: 'build,verify', seeded: false, arms: ['base'], requires: [] }));
    write('a/task.md', 'x\n');
    write('b/bench.json', JSON.stringify({ title: 'B', route: 'plan,build,verify', seeded: true, arms: ['base'], requires: [] }));
    write('b/task.md', 'y\n');
    write('c/bench.json', JSON.stringify({ title: 'C', route: null, seeded: false, arms: ['base'], requires: ['fankeel-reviewer'] }));
    write('c/task.md', 'z\n');
    return root;
}

const dry = (root, ...args) => spawnSync(process.execPath, [SCRIPT, 'run', ...args, '--dry', '--projects', root], { encoding: 'utf8' });

test('--dry over two projects: one line per run, bare with no --plugin-dir and no route, rules on the project route', () => {
    const r = dry(projects(), 'a,b', '--arms', 'rules,bare', '--runs', '2', '--cap', '15');
    assert.equal(r.status, 0, r.stderr);
    const lines = r.stdout.trim().split(/\r?\n/);
    assert.equal(lines.length, 8);
    assert.match(lines[0], /^r1 a rules seed=- impl=sonnet route=build,verify cap=\$15 claude -p .*--plugin-dir /);
    assert.match(lines[1], /^r1 a bare seed=- impl=sonnet route=single cap=\$15 claude -p /);
    assert.doesNotMatch(lines[1], /--plugin-dir/);
    assert.match(lines[2], /^r1 b rules seed=1 .*route=plan,build,verify /);
    assert.match(lines[4], /^r2 a bare seed=- /);
});

test('--dry for the brain pair prints the one profile key that differs', () => {
    const r = dry(projects(), 'a', '--arms', 'brain-opus,brain-sonnet', '--runs', '1', '--cap', '15');
    assert.equal(r.status, 0, r.stderr);
    const lines = r.stdout.trim().split(/\r?\n/);
    assert.equal(lines.length, 2);
    assert.match(lines[0], /^r1 a brain-opus .*profile: agent\.fankeel-brain\.model=opus$/);
    assert.match(lines[1], /^r1 a brain-sonnet .*profile: agent\.fankeel-brain\.model=sonnet$/);
});

test('run refuses bare on a project that requires a fankeel role, before anything runs', () => {
    const r = dry(projects(), 'c', '--arms', 'rules,bare', '--runs', '1', '--cap', '15');
    assert.equal(r.status, 1);
    assert.match(r.stderr, /bare cannot run c: it requires fankeel-reviewer/);
});

test('pinCheck passes once task.js profile set has pinned the brain, both arms on one base tree, in a real add-feature setup', () => {
    const trees = [];
    for (const model of ['opus', 'sonnet']) {
        const dir = tmp('fankeel-bench-pin-');
        const env = { ...process.env, BENCH_SEED: '1', BENCH_IMPL: 'sonnet', BENCH_PLUGIN: bench.posix(ROOT) };
        const s = spawnSync('bash', [bench.posix(path.join(ROOT, 'bench', 'add-feature', 'setup.sh'))], { cwd: dir, env, encoding: 'utf8' });
        assert.equal(s.status, 0, s.stderr);
        trees.push(bench.baseTree(dir));
        assert.match(bench.pinCheck(dir, { 'fankeel-brain': model }), /does not pin /);
        const p = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'task.js'), 'profile', 'set', 'agent.fankeel-brain.model', model], { cwd: dir, encoding: 'utf8' });
        assert.equal(p.status, 0, p.stderr);
        assert.equal(bench.pinCheck(dir, { 'fankeel-brain': model }), null);
    }
    // setup.sh runs git init each time, so the commit differs; the tree it committed does not.
    assert.match(trees[0], /^[0-9a-f]{40}$/);
    assert.equal(trees[1], trees[0]);
});

// One brain run as runOne leaves it: the controller dispatching a brain and a
// reviewer, a SendMessage, a commit.js and one move back to build; the
// brain's sidechain on `brainModel`, an implementer the brain dispatched
// (meta parentAgentId a0) and the reviewer the controller dispatched.
function brainRun(raw, tag, brainModel) {
    const dir = path.join(raw, tag);
    const sub = path.join(dir, U, 'subagents');
    fs.mkdirSync(sub, { recursive: true });
    const use = (id, name, input) => ({ type: 'assistant', requestId: 'q' + id,
        message: { model: 'claude-sonnet-5-5', usage: { input_tokens: 100, output_tokens: 10 }, content: [{ type: 'tool_use', id, name, input }] } });
    const back = (id, text) => ({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: id, content: text }] } });
    fs.writeFileSync(path.join(dir, U + '.jsonl'), jsonl([
        use('t1', 'Agent', { subagent_type: 'fankeel:fankeel-brain', prompt: 'build' }),
        back('t1', 'done'),
        use('t2', 'Agent', { subagent_type: 'fankeel:fankeel-reviewer', prompt: 'review' }),
        back('t2', 'lib/slug.js:4: `x`\nlib/slug.js:9: `y`'),
        use('t3', 'SendMessage', { to: 'a0' }),
        use('t4', 'Bash', { command: 'node scripts/commit.js --session ' + U }),
        use('t5', 'Bash', { command: 'node scripts/task.js stage build --session ' + U }),
    ]));
    fs.writeFileSync(path.join(sub, 'agent-a0.jsonl'), jsonl([{ type: 'assistant', isSidechain: true, requestId: 'b0',
        message: { model: brainModel, usage: { input_tokens: 10, output_tokens: 20 } } }]));
    fs.writeFileSync(path.join(sub, 'agent-a0.meta.json'), JSON.stringify({ agentType: 'fankeel:fankeel-brain' }));
    fs.writeFileSync(path.join(sub, 'agent-a1.jsonl'), jsonl([{ type: 'assistant', isSidechain: true, requestId: 'b1',
        message: { model: 'claude-sonnet-5-5', usage: { input_tokens: 1000, output_tokens: 100 } } }]));
    fs.writeFileSync(path.join(sub, 'agent-a1.meta.json'), JSON.stringify({ agentType: 'fankeel:fankeel-implementer', parentAgentId: 'a0' }));
    fs.writeFileSync(path.join(sub, 'agent-a2.jsonl'), jsonl([{ type: 'assistant', isSidechain: true, requestId: 'b2',
        message: { model: 'claude-sonnet-5-5', usage: { input_tokens: 50, output_tokens: 5 } } }]));
    fs.writeFileSync(path.join(sub, 'agent-a2.meta.json'), JSON.stringify({ agentType: 'fankeel:fankeel-reviewer' }));
}

const priced = (model, input, output) => prices.costOf({ [model]: { input, output, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 } }).usd;

test('tally: a brain-sonnet run whose brain ran on opus is not valid, and the controller figures come off the transcript', () => {
    const raw = tmp('fankeel-bench-brain-');
    brainRun(raw, 'r1-brain-opus', 'claude-opus-5-5');
    brainRun(raw, 'r1-brain-sonnet', 'claude-opus-5-5');
    const t = bench.tally([
        { tag: 'r1-brain-opus', project: 'add-feature', arm: 'brain-opus', route: 'build,verify', pass: true, requires: [] },
        { tag: 'r1-brain-sonnet', project: 'add-feature', arm: 'brain-sonnet', route: 'build,verify', pass: true, requires: [] },
    ], raw);
    assert.equal(t.runs[0].valid, true);
    assert.equal(t.runs[1].valid, false);
    assert.match(t.runs[1].mismatched.join('; '), /fankeel-brain ran claude-opus-5-5, not sonnet/);
    assert.deepEqual(t.runs[0].controller, { brainDispatches: 1, sendMessages: 1, commitRuns: 1, backToBuild: 1, reviewerFindings: 2 });
    assert.equal(t.runs[0].tokens, 5 * 110 + 30 + 1100 + 55);
    // The brain and the implementer it dispatched; not the controller, not the controller's reviewer.
    assert.ok(Math.abs(t.runs[0].brainUsd - (priced('claude-opus-5-5', 10, 20) + priced('claude-sonnet-5-5', 1000, 100))) < 1e-12);
    assert.ok(t.runs[0].brainUsd > 0 && t.runs[0].brainUsd < t.runs[0].usd);
});

test('tally: a brain arm in which no brain ran is not valid', () => {
    const raw = tmp('fankeel-bench-brain-');
    brainRun(raw, 'r1-brain-opus', 'claude-opus-5-5');
    fs.writeFileSync(path.join(raw, 'r1-brain-opus', U, 'subagents', 'agent-a0.meta.json'), JSON.stringify({ agentType: 'fankeel:fankeel-reviewer' }));
    const t = bench.tally([{ tag: 'r1-brain-opus', project: 'add-feature', arm: 'brain-opus', route: 'build,verify', pass: true, requires: [] }], raw);
    assert.equal(t.runs[0].valid, false);
    assert.match(t.runs[0].mismatched.join('; '), /no fankeel-brain ran/);
    assert.equal(t.runs[0].brainUsd, 0);
});

test('pairMd: a median row per pair arm, a controller row per brain run and one line per base tree, nothing for the older arms', () => {
    const raw = tmp('fankeel-bench-brain-');
    brainRun(raw, 'r1-brain-opus', 'claude-opus-5-5');
    brainRun(raw, 'r2-brain-opus', 'claude-opus-5-5');
    const row = (tag, round) => ({ tag, round, project: 'add-feature', arm: 'brain-opus', route: 'build,verify', pass: true, requires: [],
        loc: { added: 5, removed: 2, files: 1 }, wallS: 60, baseTree: 'abc123' });
    const t = bench.tally([row('r1-brain-opus', 1), row('r2-brain-opus', 2)], raw);
    const md = bench.pairMd(t);
    assert.match(md, /\| add-feature \| brain-opus \| 2 \| 2 \| 7 \| 1735 \| \d+\.\d{4} \| \d+\.\d{4} \| 60 \|/);
    assert.match(md, /\| r1-brain-opus \| brain-opus \| \d+\.\d{4} \| 1 \| 1 \| 1 \| 1 \| 2 \| 0 \|/);
    assert.match(md, /^- base tree add-feature: abc123 \(r1, r2\)$/m);
    assert.equal(bench.pairMd({ arms: [{ project: 'p', arm: 'base' }], runs: [] }), '');
});
