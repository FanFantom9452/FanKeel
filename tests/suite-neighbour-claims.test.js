'use strict';
// suite-10: a claimed file whose uncommitted change a live neighbour also claims,
// or a shared index (TODO.md, docs/README.md), does not refuse the clean run;
// this session's own uncommitted file still does, named alone.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

process.env.FANKEEL_SUITE_LOCK = path.join(tmp('fankeel-suitelock-'), 'suite.lock');
delete process.env.FANKEEL_SUITE_HELD;
const { main, uncommittedClaims } = require('../scripts/suite.js');

const ID = 'abcdef0151';
const OTHER = 'abcdef99-3456-7890';
const git = (dir, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();
const green = (name) => "require('node:test')(" + JSON.stringify(name) + ", () => {});\n";
const worktrees = (dir) => git(dir, ['worktree', 'list', '--porcelain']).split('\n').filter((l) => l.startsWith('worktree ')).length;

// Both sessions live: one config dir whose sessions list both ids under this pid.
const cfg = tmp('fankeel-cfg-');
fs.mkdirSync(path.join(cfg, 'sessions'));
[ID, OTHER].forEach((id, i) => fs.writeFileSync(path.join(cfg, 'sessions', i + '.json'), JSON.stringify({ sessionId: id, pid: process.pid })));
process.env.CLAUDE_CONFIG_DIR = cfg;

function repo(claims, otherClaims) {
    const dir = tmp('fankeel-suite-nb-');
    git(dir, ['init', '-q']);
    fs.mkdirSync(path.join(dir, '.fankeel'));
    fs.mkdirSync(path.join(dir, 'docs'));
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'build/\n');
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'node --test' } }));
    fs.writeFileSync(path.join(dir, 'ok.test.js'), green('ok'));
    fs.writeFileSync(path.join(dir, 'docs', 'README.md'), '# docs\n');
    fs.writeFileSync(path.join(dir, 'shared.md'), 'one\n');
    git(dir, ['add', '.']);
    git(dir, ['commit', '-qm', 'base']);
    const now = new Date().toISOString();
    registry.writeSession(dir, ID, { task: 't', stage: 'build', active: true, started: '2026-01-01T00:00:00.000Z', updated: now, claims });
    if (otherClaims) registry.writeSession(dir, OTHER, { task: 'theirs', stage: 'build', active: true, started: now, updated: now, claims: otherClaims });
    return dir;
}

test('a claimed file whose uncommitted change a live neighbour also claims does not refuse the clean run @slow', () => {
    const dir = repo(['shared.md'], ['shared.md']);
    fs.appendFileSync(path.join(dir, 'shared.md'), 'their line\n');
    const r = main(['--session', ID, '--root', dir]);
    assert.equal(r.ok, true, r.text);
    assert.doesNotMatch(r.text, /先 commit/);
    assert.equal(worktrees(dir), 1);
});

test('an uncommitted line in docs/README.md, a shared index, does not refuse the clean run @slow', () => {
    const dir = repo(['docs/README.md']);
    fs.appendFileSync(path.join(dir, 'docs', 'README.md'), '- a neighbour\'s judgement\n');
    const r = main(['--session', ID, '--root', dir]);
    assert.equal(r.ok, true, r.text);
    assert.equal(worktrees(dir), 1);
});

test('this session\'s own uncommitted file still refuses, named alone beside the neighbour\'s @slow', () => {
    const dir = repo(['shared.md', 'wip.js'], ['shared.md']);
    fs.appendFileSync(path.join(dir, 'shared.md'), 'their line\n');
    fs.writeFileSync(path.join(dir, 'wip.js'), 'module.exports = 1;\n');
    const r = main(['--session', ID, '--root', dir]);
    assert.equal(r.ok, false);
    assert.match(r.text, /^suite: 先 commit .*: wip\.js$/);
    assert.doesNotMatch(r.text, /shared\.md/);
});

test('a neighbour claiming a directory covers the files under it; an unclaimed file stays mine', () => {
    const dir = repo(['notes/a.md', 'b.md']);
    fs.mkdirSync(path.join(dir, 'notes'));
    fs.writeFileSync(path.join(dir, 'notes', 'a.md'), 'x\n');
    fs.writeFileSync(path.join(dir, 'b.md'), 'y\n');
    const alive = [{ sessionId: OTHER, data: { task: 'theirs', claims: ['notes/'] } }];
    const got = uncommittedClaims(dir, registry.readSession(dir, ID), alive);
    assert.deepEqual(got, { mine: ['b.md'], shared: [{ path: 'notes/a.md', by: 'abcdef99 (theirs)' }] });
});
