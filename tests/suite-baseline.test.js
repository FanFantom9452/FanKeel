'use strict';
// land-14: a red run whose every failing test was red at the base too lets
// land through; one red name the base did not have still stops it, by name.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const suite = require('../lib/suite.js');
const tmp = require('./tmp.js');

const DATA = { task: 't', stage: 'land', active: true, started: '2026-11-07T03:26:23.000Z' };
const git = (dir, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();

// Two commits, base then head; package.json runs node --test.
function repo() {
    const dir = tmp('fankeel-suite-base-');
    git(dir, ['init', '-q']);
    fs.mkdirSync(path.join(dir, '.fankeel'));
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'build/\n');
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'node --test' } }));
    git(dir, ['add', '.']);
    git(dir, ['commit', '-qm', 'base']);
    const base = git(dir, ['rev-parse', 'HEAD']);
    fs.writeFileSync(path.join(dir, 'a.js'), 'module.exports = 1;\n');
    git(dir, ['add', '.']);
    git(dir, ['commit', '-qm', 'head']);
    return { dir, base, head: git(dir, ['rev-parse', 'HEAD']) };
}

const run = (sha, failed, extra = {}) => ({ sha, at: 'now', command: 'node --test', pass: 10, fail: failed.length, failed, ok: failed.length === 0, ms: 1, ...extra });

test('red A, B here and A, B at the base: blocker lets land through, and againstBase names both as inherited', () => {
    const { dir, base, head } = repo();
    suite.record(dir, DATA, run(head, ['A', 'B']));
    suite.recordBaseline(dir, DATA, run(base, ['A', 'B']));
    assert.equal(suite.blocker(dir, DATA, dir), null);
    assert.deepEqual(suite.againstBase(suite.readRecord(dir, DATA), dir), { base, inherited: ['A', 'B'], fresh: [] });
});

test('red A, C here against A, B at the base: land stops and names C', () => {
    const { dir, base, head } = repo();
    suite.record(dir, DATA, run(head, ['A', 'C']));
    suite.recordBaseline(dir, DATA, run(base, ['A', 'B']));
    assert.equal(suite.blocker(dir, DATA, dir), 'suite is red at ' + head.slice(0, 8) + ' (2 fail) — land stops — not red at base ' + base.slice(0, 8) + ': C');
});

test('with no baseline a red record stops land with the line it always had', () => {
    const { dir, head } = repo();
    suite.record(dir, DATA, run(head, ['A', 'B']));
    assert.equal(suite.blocker(dir, DATA, dir), 'suite is red at ' + head.slice(0, 8) + ' (2 fail) — land stops');
});

test('a baseline is not used where the command differs, the base is not an ancestor, the run is a tier, or the names do not add up to fail', () => {
    const { dir, base, head } = repo();
    const cases = [
        [run(head, ['A']), { ...run(base, ['A']), command: 'node --test x' }],
        [run(base, ['A']), run(head, ['A'])],
        [run(head, ['A'], { tier: 'daily' }), run(base, ['A'])],
        [run(head, ['A'], { fail: 2 }), run(base, ['A'])],
    ];
    for (const [r, b] of cases) {
        const rec = { ...r, baseline: b };
        assert.equal(suite.againstBase(rec, dir), null, JSON.stringify(rec));
    }
});

test('a later run keeps the baseline out of runs, and a baseline with no run yet reads as no record', () => {
    const { dir, base, head } = repo();
    suite.recordBaseline(dir, DATA, { ...run(base, ['A']), stdout: 'tap' });
    assert.equal(suite.blocker(dir, DATA, dir), 'no suite record — run `node scripts/suite.js --session <id>` first');
    suite.record(dir, DATA, run(head, ['A']));
    suite.record(dir, DATA, { ...run(head, ['A']), baseline: { sha: 'leak' } });
    const rec = suite.readRecord(dir, DATA);
    assert.deepEqual(rec.baseline, { sha: base, at: 'now', command: 'node --test', pass: 10, fail: 1, failed: ['A'], ok: false, ms: 1 });
    assert.equal(rec.runs.length, 2);
    assert.equal(rec.runs[1].baseline, undefined);
});

test('a base run that went green only on its retry keeps no names to inherit', () => {
    const { dir, base } = repo();
    suite.recordBaseline(dir, DATA, { ...run(base, ['flaky']), ok: true, retried: ['flaky'], retriedFile: 'a.test.js' });
    assert.deepEqual(suite.readRecord(dir, DATA).baseline.failed, []);
});
