'use strict';

// scripts/eval.js's --all, --summary and compare, checked without spending
// money: every test here either runs compare, which spawns nothing, or stops
// at a refusal that returns before ev.listCases and runOnce. A mutation that
// moves one of --all's refusals below the case loop makes these tests run
// the real claude; mutate compareSummaries' MAX_DROP use instead.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const tmp = require('./tmp.js');
const { parseArgs, verdict, render } = require('../scripts/eval.js');

const ROOT = path.join(__dirname, '..');
const SCRIPT = path.join(ROOT, 'scripts', 'eval.js');
const node = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', cwd: ROOT });
const row = (name, passed) => ({ case: name, runs: 3, passed, errors: 0, denials: 0, costUsd: 0.3, failed: {} });
const write = (dir, file, cases, over) => {
    const p = path.join(dir, file);
    fs.writeFileSync(p, JSON.stringify({ kind: 'fankeel-eval-summary', date: '2026-11-07', sha: 'abc', model: 'sonnet', runs: 3, maxBudgetUsd: '1', totalCostUsd: 0, excluded: [], cases, ...over }));
    return p;
};

test('parseArgs reads --all and --summary, both off by default, and keeps every positional', () => {
    assert.equal(parseArgs(['x']).all, false);
    assert.equal(parseArgs(['x']).summary, null);
    const a = parseArgs(['--all', '--summary', 'out.json', '--runs', '3']);
    assert.equal(a.all, true);
    assert.equal(a.summary, 'out.json');
    assert.equal(a.runs, 3);
    assert.deepEqual(parseArgs(['compare', 'b.json', 'c.json']).rest, ['compare', 'b.json', 'c.json']);
});

test('compare exits 0 and prints the same-or-better line when no case drops more than one', () => {
    const dir = tmp('fankeel-eval-cmp-');
    const r = node(['compare', write(dir, 'b.json', [row('a', 3)]), write(dir, 'c.json', [row('a', 2)])]);
    assert.equal(r.status, 0);
    assert.match(r.stdout, /^a 3\/3 → 2\/3 \(-1\)$/m);
    assert.match(r.stdout, /^compare: same-or-better — 1 cases, none dropped more than 1 of 3$/m);
});

test('compare exits 1 and marks the case when it drops two', () => {
    const dir = tmp('fankeel-eval-cmp-');
    const r = node(['compare', write(dir, 'b.json', [row('a', 3)]), write(dir, 'c.json', [row('a', 1)])]);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /a 3\/3 → 1\/3 \(-2\)  REGRESSION/);
    assert.match(r.stdout, /^compare: regression — a — /m);
});

test('compare exits 2 on a missing file, unreadable JSON, a model mismatch or the wrong argument count', () => {
    const dir = tmp('fankeel-eval-cmp-');
    const b = write(dir, 'b.json', [row('a', 3)]);
    const junk = path.join(dir, 'junk.json');
    fs.writeFileSync(junk, '{ not json');
    const opus = write(dir, 'o.json', [row('a', 3)], { model: 'opus' });
    for (const args of [[b, path.join(dir, 'gone.json')], [b, junk], [b, opus], [b]]) {
        const r = node(['compare', ...args]);
        assert.equal(r.status, 2, args.join(' '));
        assert.match(r.stdout, /^compare: refused — /m);
    }
});

test('--all refuses without --runs, with --json, and without --model, before any case is run', () => {
    const noRuns = node(['--all', '--model', 'sonnet']);
    assert.equal(noRuns.status, 1);
    assert.match(noRuns.stderr, /--all needs --runs/);
    const withJson = node(['--all', '--runs', '3', '--model', 'sonnet', '--json', 'x.json']);
    assert.equal(withJson.status, 1);
    assert.match(withJson.stderr, /with --all write --summary/);
    const noModel = node(['--all', '--runs', '3']);
    assert.equal(noModel.status, 1);
    assert.match(noModel.stderr, /--model is required/);
    for (const r of [noRuns, withJson, noModel]) assert.equal(/ run 1 /.test(r.stdout), false, 'nothing ran');
});

test('verdict is every run passing, and still no runs is no evidence', () => {
    const ok = { graders: [{ name: 'a', pass: true }], error: null };
    const skipped = { graders: [{ name: 'a', pass: null }], error: null };
    assert.equal(verdict([ok, skipped]), 0);
    assert.equal(verdict([ok, { ...ok, error: 'x' }]), 1);
    assert.equal(verdict([]), 1);
});

test('render prints a denied line for a run with permission denials, and none without', () => {
    const c = { name: 'gate-shape' };
    assert.match(render(c, [{ graders: [], error: null, cost: null, denials: 2 }]), /gate-shape run 1 denied 2 tool calls/);
    assert.match(render(c, [{ graders: [], error: null, cost: null, denials: 1 }]), /gate-shape run 1 denied 1 tool call$/m);
    assert.equal(/denied/.test(render(c, [{ graders: [], error: null, cost: null, denials: 0 }])), false);
});
