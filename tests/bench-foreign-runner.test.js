'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const bench = require('../lib/bench.js');
const tmp = require('./tmp.js');

test('foreign is a role arm, and the only runner arm', () => {
    assert.ok(Object.keys(bench.ROLE_ARMS).includes('foreign'));
    assert.deepEqual(Object.keys(bench.ROLE_ARMS).filter((a) => bench.isRunnerArm(a)), ['foreign']);
    assert.equal(bench.isRunnerArm('haiku'), false);
    assert.equal(bench.isRunnerArm('nope'), false);
});

// One row of a foreign role batch as runJob writes it to runs.jsonl.
const row = (n, pass, error) => ({ tag: 'easy-a-r' + n + '-foreign', role: 'security', item: 'easy-a', agent: 'fankeel-reviewer',
    arm: 'foreign', model: 'foreign', round: n, seed: n, pass, check: pass ? 'pass' : 'fail wrong: missed the planted line',
    exit: null, claudeUsd: 0, wallS: 1, error: error || null, input: 'Q', runner: '# 外部模型的候選 — model m' });

test('roleTally: a runner row needs no transcript, is valid unless the runner errored, and costs nothing', () => {
    const raw = tmp('fankeel-bench-foreign-raw-');
    const t = bench.roleTally([row(1, true), row(2, false), row(3, false, 'foreign runner: timeout — no answer')], raw);
    assert.deepEqual(t.runs.map((r) => r.valid), [true, true, false]);
    assert.deepEqual(t.runs.map((r) => r.roleUsd + r.relayUsd), [0, 0, 0]);
    assert.deepEqual(t.runs[0].why, []);
    assert.equal(t.runs[2].why[0], 'foreign runner: timeout — no answer');
    assert.equal(t.runs[1].class, 'wrong');
    assert.equal('input' in t.runs[0], false);
    assert.deepEqual(t.arms.map((a) => [a.arm, a.runs, a.valid, a.passed]), [['foreign', 3, 2, 1]]);
});

test('roleSummaryMd prints a runner arm as passed/runs, clean only at n/n', () => {
    const raw = tmp('fankeel-bench-foreign-raw-');
    const md = (passes) => bench.roleSummaryMd(bench.roleTally(passes.map((p, i) => row(i + 1, p)), raw));
    assert.match(md([true, true, true, true, true]), /- security foreign: 5\/5 — clean\n$/);
    assert.match(md([true, false, true, true, true]), /- security foreign: 4\/5 — not clean\n$/);
});

test('roleSummaryMd with no runner arm has no runner verdict and ends on the haiku line as before', () => {
    const raw = tmp('fankeel-bench-foreign-raw-');
    const md = bench.roleSummaryMd(bench.roleTally([{ ...row(1, true), tag: 'easy-a-r1-haiku', arm: 'haiku', model: 'haiku' }], raw));
    assert.doesNotMatch(md, /runner arm/);
    assert.match(md, /- security: not haiku\n$/);
});

test('roleDryLines: a runner arm names its endpoint and model and no claude call; a claude arm is unchanged', () => {
    const jobs = [{ tag: 'easy-a-r1-foreign', arm: 'foreign', model: 'foreign', seed: 1, row: { item: 'easy-a' } },
        { tag: 'easy-a-r1-haiku', arm: 'haiku', model: 'haiku', seed: 1, row: { item: 'easy-a' } }];
    const lines = bench.roleDryLines('security', 'fankeel-reviewer', jobs, { cap: 1, root: '/r', foreign: { url: 'http://127.0.0.1:11434', model: 'qwen3.8:27b' } });
    assert.match(lines[0], /^easy-a-r1-foreign security easy-a foreign seed=1 runner: POST http:\/\/127\.0\.0\.1:11434\/api\/generate model qwen3\.8:27b \(no claude, no usd\)$/);
    assert.doesNotMatch(lines[0], /claude -p/);
    assert.match(lines[1], /claude -p .* profile: agent\.fankeel-reviewer\.model=haiku$/);
});
