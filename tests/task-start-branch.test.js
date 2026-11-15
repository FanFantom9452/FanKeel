'use strict';
// docs/90-agent/plans/2026-11-16-branch-gap-design.md §4: task.js start with
// no worktree of its own measures the project root's branch, writes it on the
// entry, prints the distance line, and asks once when the branch is neither
// the base nor a declared theme line.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';

function run(dir, args) {
    const cfg = path.join(dir, 'cfg');
    try {
        return { out: execFileSync(process.execPath, [SCRIPT, ...args, '--root', dir, '--claude-dir', cfg], { encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: cfg } }), code: 0 };
    } catch (e) {
        return { out: String(e.stdout || ''), code: e.status };
    }
}

// main: m1; with `feature`, feat/x branches off with f1 f2 and HEAD stays there.
function repo(feature) {
    const dir = tmp('fankeel-start-branch-');
    const git = (args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();
    git(['init', '-q', '-b', 'main']);
    git(['commit', '-q', '--allow-empty', '-m', 'm1']);
    if (feature) {
        git(['checkout', '-q', '-b', 'feat/x']);
        git(['commit', '-q', '--allow-empty', '-m', 'f1']);
        git(['commit', '-q', '--allow-empty', '-m', 'f2']);
    }
    return dir;
}

test('start on feat/x writes branch, prints the distance line and the ask line', () => {
    const dir = repo(true);
    const out = run(dir, ['start', '--session', A, '--task', 'x']);
    assert.equal(out.code, 0, out.out);
    assert.deepEqual(registry.readSession(dir, A).branch, { name: 'feat/x', base: 'main', ahead: 2, behind: 0 });
    assert.match(out.out, /^branch: feat\/x → main  領先 2、落後 0、離開 0 天、沒推 3$/m);
    assert.match(out.out, /^ask: 切回 main 或疊在 feat\/x 上$/m);
});

test('a branch declared in branch.theme prints the distance line and no ask line', () => {
    const dir = repo(true);
    assert.equal(run(dir, ['profile', 'set', 'branch.theme', 'feat/x@2099-12-31']).code, 0);
    const out = run(dir, ['start', '--session', A, '--task', 'x']);
    assert.equal(out.code, 0, out.out);
    assert.match(out.out, /^branch: feat\/x → main  /m);
    assert.doesNotMatch(out.out, /^ask: /m);
    assert.equal(registry.readSession(dir, A).branch.name, 'feat/x');
});

test('start on main writes branch with nothing ahead and no ask line', () => {
    const dir = repo(false);
    const out = run(dir, ['start', '--session', A, '--task', 'x']);
    assert.equal(out.code, 0, out.out);
    assert.deepEqual(registry.readSession(dir, A).branch, { name: 'main', base: 'main', ahead: 0, behind: 0 });
    assert.match(out.out, /^branch: main  沒推 1$/m);
    assert.doesNotMatch(out.out, /^ask: /m);
});

test('start outside a git repo writes no branch field and prints no distance line', () => {
    const dir = tmp('fankeel-start-branch-');
    const out = run(dir, ['start', '--session', A, '--task', 'x']);
    assert.equal(out.code, 0, out.out);
    assert.equal('branch' in registry.readSession(dir, A), false);
    assert.doesNotMatch(out.out, /^branch: /m);
});

test('start that opens its own worktree writes no branch field', () => {
    const dir = repo(true);
    assert.equal(run(dir, ['profile', 'set', 'worktree', 'architectural']).code, 0);
    const out = run(dir, ['start', '--session', A, '--task', 'x', '--class', 'architectural']);
    assert.equal(out.code, 0, out.out);
    const data = registry.readSession(dir, A);
    assert.ok(data.worktree, out.out);
    assert.equal('branch' in data, false);
    assert.doesNotMatch(out.out, /^ask: /m);
});
