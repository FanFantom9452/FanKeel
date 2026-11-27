'use strict';
// suite-11: a test red here that the base checkout skipped — its packages were not
// there — is named "not run at base" by --baseline and by a refused --check, rather
// than read as a test this branch turned red.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const suite = require('../lib/suite.js');
const tmp = require('./tmp.js');

// main() takes the machine lock; a scratch one keeps this file off the real one.
process.env.FANKEEL_SUITE_LOCK = path.join(tmp('fankeel-suitelock-'), 'suite.lock');
delete process.env.FANKEEL_SUITE_HELD;
const { main, skippedNames } = require('../scripts/suite.js');

const ID = 'abcdef0112';
const DATA = { task: 't', stage: 'build', active: true, started: '2026-11-07T03:26:23.000Z' };
const git = (dir, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();
// Skips without vendor/marker.js — ignored, untracked, and not a node_modules, so no link carries it.
const VENDOR_TEST = "const fs = require('node:fs');\nconst path = require('node:path');\n"
    + "require('node:test')('ui', { skip: !fs.existsSync(path.join(__dirname, 'vendor', 'marker.js')) && 'vendor is not installed' }, () => { throw new Error('red at main too'); });\n";

function repo() {
    const dir = tmp('fankeel-suite-not-run-');
    git(dir, ['init', '-q']);
    fs.mkdirSync(path.join(dir, '.fankeel'));
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'build/\n');
    fs.writeFileSync(path.join(dir, '.gitignore'), 'vendor/\n');
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'node --test --test-concurrency=1' } }));
    fs.writeFileSync(path.join(dir, 'ui.test.js'), VENDOR_TEST);
    git(dir, ['add', '.']);
    git(dir, ['commit', '-qm', 'base']);
    const base = git(dir, ['rev-parse', 'HEAD']);
    fs.mkdirSync(path.join(dir, 'vendor'));
    fs.writeFileSync(path.join(dir, 'vendor', 'marker.js'), 'module.exports = 1;\n');
    fs.writeFileSync(path.join(dir, 'c.js'), 'module.exports = 1;\n');
    git(dir, ['add', '.']);
    git(dir, ['commit', '-qm', 'head']);
    registry.writeSession(dir, ID, DATA);
    return { dir, base };
}

test('skippedNames reads the SKIP leaves of a TAP run, once each, in order', () => {
    const tap = 'ok 1 - a # SKIP no packages\nnot ok 2 - b\nok 3 - c\n    ok 1 - d # skip x\nok 4 - a # SKIP again\n';
    assert.deepEqual(skippedNames(tap), ['a', 'd']);
    assert.deepEqual(skippedNames(''), []);
    assert.deepEqual(skippedNames(undefined), []);
});

test('a test red in the shared folder and skipped at the base is named not run at base by --baseline and by a refused --check @slow', () => {
    const { dir, base } = repo();
    const r = main(['--session', ID, '--root', dir, '--tree', dir]);
    assert.equal(r.ok, false, r.text);
    const b = main(['--session', ID, '--root', dir, '--baseline', base]);
    assert.equal(b.ok, true, b.text);
    assert.match(b.text, / — not run at base: ui — in /);
    const kept = JSON.parse(fs.readFileSync(path.join(path.dirname(suite.recordPath(dir, DATA)), 'suite-base-skipped.json'), 'utf8'));
    assert.deepEqual(kept, { sha: base, skipped: ['ui'] });
    const check = main(['--session', ID, '--root', dir, '--check']);
    assert.equal(check.ok, false, check.text);
    assert.match(check.text, new RegExp(' — not run at base ' + base.slice(0, 8) + " \\(skipped there, so not this branch's\\): ui — "));
});

test('with no red run here yet, the base still keeps what it skipped but names nothing not run @slow', () => {
    const { dir, base } = repo();
    const b = main(['--session', ID, '--root', dir, '--baseline', base]);
    assert.equal(b.ok, true, b.text);
    assert.doesNotMatch(b.text, /not run at base/);
    const kept = JSON.parse(fs.readFileSync(path.join(path.dirname(suite.recordPath(dir, DATA)), 'suite-base-skipped.json'), 'utf8'));
    assert.deepEqual(kept, { sha: base, skipped: ['ui'] });
});
