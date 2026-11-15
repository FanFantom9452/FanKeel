'use strict';
// docs/90-agent/plans/2026-11-16-branch-gap-design.md §7: `profile show` run
// inside a repo under the registry root read the root's profile, never the
// repo's. With no --project it now reads the cwd's repo when that repo has a
// .fankeel/profile.json, and falls back to the root otherwise.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync, execFileSync } = require('node:child_process');
const profile = require('../lib/profile.js');
const tmp = require('./tmp.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const run = (d, cwd, args) => {
    const cfg = path.join(d, 'cfg');
    return spawnSync(process.execPath, [TASK, 'profile', ...args, '--root', d, '--claude-dir', cfg], { cwd, encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
};
const git = (cwd, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd, encoding: 'utf8' }).trim();
const first = (r) => r.stdout.split(/\r?\n/)[0];
const real = (p) => fs.realpathSync.native(p);

// A registry root that is not a repo, with the repo `app` under it — the
// Trovara layout (a workspace holding the .fankeel, the repo one level down).
function workspace(withProfile) {
    const d = tmp('fankeel-profile-root-');
    const sub = path.join(d, 'app');
    fs.mkdirSync(sub);
    git(sub, ['init', '-q', '-b', 'main']);
    if (withProfile) {
        fs.mkdirSync(path.dirname(profile.projectFile(sub)), { recursive: true });
        fs.writeFileSync(profile.projectFile(sub), JSON.stringify({ guard: 'deny' }) + '\n');
    }
    git(sub, ['add', '-A']);
    git(sub, ['commit', '-q', '--allow-empty', '-m', 'base']);
    return { d, sub };
}

test('profile show from a repo under the root that has a profile.json reads that repo', () => {
    const { d, sub } = workspace(true);
    const r = run(d, sub, ['show']);
    assert.equal(r.status, 0, r.stdout);
    assert.equal(first(r), 'fankeel — profile for ' + real(sub));
});

test('profile show from a subdirectory of that repo reads the repo too', () => {
    const { d, sub } = workspace(true);
    const deep = path.join(sub, 'src', 'lib');
    fs.mkdirSync(deep, { recursive: true });
    const r = run(d, deep, ['show']);
    assert.equal(r.status, 0, r.stdout);
    assert.equal(first(r), 'fankeel — profile for ' + real(sub));
});

test('a linked worktree of that repo reads the main checkout\'s profile, not its own copy', () => {
    const { d, sub } = workspace(true);
    git(sub, ['worktree', 'add', '-q', '-b', 'w', path.join(d, 'wt')]);
    const r = run(d, path.join(d, 'wt'), ['show']);
    assert.equal(r.status, 0, r.stdout);
    assert.equal(first(r), 'fankeel — profile for ' + real(sub));
});

test('a repo under the root with no profile.json falls back to the registry root', () => {
    const { d, sub } = workspace(false);
    const r = run(d, sub, ['show']);
    assert.equal(r.status, 0, r.stdout);
    assert.match(first(r), /^fankeel — profile for /);
    assert.notEqual(first(r), 'fankeel — profile for ' + real(sub));
    assert.equal(first(r).endsWith(path.sep + 'app'), false, first(r));
});

test('a repo outside the registry root is never used', () => {
    const { d } = workspace(false);
    const elsewhere = workspace(true).sub;
    const r = run(d, elsewhere, ['show']);
    assert.equal(r.status, 0, r.stdout);
    assert.notEqual(first(r), 'fankeel — profile for ' + real(elsewhere));
});

test('--project still wins over the cwd repo', () => {
    const { d, sub } = workspace(true);
    fs.mkdirSync(path.join(d, 'other'));
    const r = run(d, sub, ['show', '--project', 'other']);
    assert.equal(r.status, 0, r.stdout);
    assert.ok(first(r).endsWith('other'), first(r));
});
