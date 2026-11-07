'use strict';
// land-14: suite.js --baseline runs the suite in a clean worktree at the base,
// keeps its red names in suite.json, removes the worktree, and --check then
// lets a run that is red only where the base was red stand.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

// main() takes the machine lock; a scratch one keeps this file off the real one.
process.env.FANKEEL_SUITE_LOCK = path.join(tmp('fankeel-suitelock-'), 'suite.lock');
delete process.env.FANKEEL_SUITE_HELD;
const { main } = require('../scripts/suite.js');

const ID = 'abcdef0141';
const DATA = { task: 't', stage: 'build', active: true, started: '2026-11-07T03:26:23.000Z' };
const git = (dir, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();
const red = (name) => "require('node:test')(" + JSON.stringify(name) + ", () => { throw new Error('no'); });\n";

// Base: a.test.js red A, b.test.js red B; head adds a .js file. One worker, so A comes before B.
function repo() {
    const dir = tmp('fankeel-suite-base-run-');
    git(dir, ['init', '-q']);
    fs.mkdirSync(path.join(dir, '.fankeel'));
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'build/\n');
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'node --test --test-concurrency=1' } }));
    fs.writeFileSync(path.join(dir, 'a.test.js'), red('A'));
    fs.writeFileSync(path.join(dir, 'b.test.js'), red('B'));
    git(dir, ['add', '.']);
    git(dir, ['commit', '-qm', 'base']);
    const base = git(dir, ['rev-parse', 'HEAD']);
    fs.writeFileSync(path.join(dir, 'c.js'), 'module.exports = 1;\n');
    git(dir, ['add', '.']);
    git(dir, ['commit', '-qm', 'head']);
    registry.writeSession(dir, ID, DATA);
    return { dir, base };
}

test('--baseline records the base red names, leaves no worktree behind, and --check stands on a run red only as the base was @slow', () => {
    const { dir, base } = repo();
    const b = main(['--session', ID, '--root', dir, '--baseline', base.slice(0, 10)]);
    assert.equal(b.ok, true, b.text);
    assert.match(b.text, new RegExp('^suite: baseline 0 pass, 2 fail @ ' + base.slice(0, 8) + ' — red at base: A; B — in '));
    const trees = git(dir, ['worktree', 'list', '--porcelain']).split('\n').filter((l) => l.startsWith('worktree '));
    assert.equal(trees.length, 1, trees.join('\n'));

    const r = main(['--session', ID, '--root', dir]);
    assert.equal(r.ok, false, r.text);
    const check = main(['--session', ID, '--root', dir, '--check']);
    assert.equal(check.ok, true, check.text);
    assert.equal(check.text, 'suite: record stands @ ' + git(dir, ['rev-parse', 'HEAD']).slice(0, 8) + ' — red as at base ' + base.slice(0, 8) + ': A; B');
});

test('--baseline refuses --fast, and a name that is not a commit', () => {
    const { dir } = repo();
    assert.equal(main(['--session', ID, '--root', dir, '--baseline', 'HEAD~1', '--fast']).text, 'suite: --baseline runs the whole suite, as land does — drop --fast.');
    assert.match(main(['--session', ID, '--root', dir, '--baseline', 'nope']).text, /^suite: --baseline nope is not a commit in /);
});
