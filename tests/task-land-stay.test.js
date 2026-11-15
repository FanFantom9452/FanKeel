'use strict';
// docs/90-agent/plans/2026-11-16-branch-gap-design.md §3: task.js land on a
// branch that is not base, with no worktree, no longer records a merge that
// never happened; `stay` and `merge --from` say what did happen, and every
// land prints the distance line it writes into d.land.gap, from one gap().
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';

// --claude-dir and CLAUDE_CONFIG_DIR both point into the scratch root, as tests/land-baseline.test.js does.
function run(dir, args) {
    const cfg = path.join(dir, 'cfg');
    try {
        return { out: execFileSync(process.execPath, [SCRIPT, ...args, '--root', dir, '--claude-dir', cfg], { encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: cfg } }), code: 0 };
    } catch (e) {
        return { out: String(e.stdout || ''), code: e.status };
    }
}

// main: m1 m2; feat/x branches off: f1 f2 f3; main again: m3; HEAD back on
// feat/x. No remote, so every one of the six commits is unpushed.
function onFeature() {
    const dir = tmp('fankeel-land-stay-');
    const git = (args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();
    git(['init', '-q', '-b', 'main']);
    git(['commit', '-q', '--allow-empty', '-m', 'm1']);
    git(['commit', '-q', '--allow-empty', '-m', 'm2']);
    git(['checkout', '-q', '-b', 'feat/x']);
    for (const m of ['f1', 'f2', 'f3']) git(['commit', '-q', '--allow-empty', '-m', m]);
    git(['checkout', '-q', 'main']);
    git(['commit', '-q', '--allow-empty', '-m', 'm3']);
    git(['checkout', '-q', 'feat/x']);
    assert.equal(run(dir, ['start', '--session', A, '--task', 'ship it']).code, 0);
    return { dir, git };
}

const LINE = /^branch: feat\/x → main  領先 (\d+)、落後 (\d+)、離開 (\d+) 天、沒推 (\d+)$/m;

test('land merge on feat/x with no worktree is refused, names both ways out, and records nothing', () => {
    const { dir } = onFeature();
    const out = run(dir, ['land', 'merge', '--session', A]);
    assert.equal(out.code, 1, out.out);
    const lines = out.out.trim().split('\n');
    assert.equal(lines.length, 3, out.out);
    assert.equal(lines[0], 'land: feat/x is not main — nothing was merged');
    assert.match(lines[1], LINE);
    assert.equal(lines[2], 'land: run land.js merge --branch feat/x then task.js land merge --from feat/x, or task.js land stay');
    assert.equal(registry.readSession(dir, A).land, undefined);
    assert.equal(registry.readSession(dir, A).active, true);
});

test('land merge --from feat/x records merge and from', () => {
    const { dir } = onFeature();
    const out = run(dir, ['land', 'merge', '--from', 'feat/x', '--session', A]);
    assert.equal(out.code, 0, out.out);
    assert.match(out.out, /^fankeel — land: merge from feat\/x$/m);
    const land = registry.readSession(dir, A).land;
    assert.equal(land.integration, 'merge');
    assert.equal(land.from, 'feat/x');
});

test('--from on a verb other than merge is refused', () => {
    const { dir } = onFeature();
    const out = run(dir, ['land', 'keep', '--from', 'feat/x', '--session', A]);
    assert.equal(out.code, 1, out.out);
    assert.equal(out.out.trim(), '--from goes with merge only: task.js land merge --from <branch>');
    assert.equal(registry.readSession(dir, A).land, undefined);
});

test('--from with an empty or blank value is refused, not treated as absent', () => {
    for (const v of ['', '  ']) {
        const { dir } = onFeature();
        const out = run(dir, ['land', 'merge', '--from', v, '--session', A]);
        assert.equal(out.code, 1, out.out);
        assert.equal(out.out.trim(), '--from needs a branch name: task.js land merge --from <branch>');
        assert.equal(registry.readSession(dir, A).land, undefined);
    }
});

test('land stay records stay and the branch it stayed on', () => {
    const { dir } = onFeature();
    const out = run(dir, ['land', 'stay', '--session', A]);
    assert.equal(out.code, 0, out.out);
    assert.match(out.out, /^fankeel — land: stay on feat\/x$/m);
    const land = registry.readSession(dir, A).land;
    assert.equal(land.integration, 'stay');
    assert.equal(land.branch, 'feat/x');
    assert.ok(Date.parse(land.at));
});

test('the distance line land prints and d.land.gap come from the same gap()', () => {
    const { dir } = onFeature();
    const out = run(dir, ['land', 'stay', '--session', A]);
    assert.equal(out.code, 0, out.out);
    const m = out.out.match(LINE);
    assert.ok(m, out.out);
    const written = registry.readSession(dir, A).land.gap;
    assert.deepEqual(written, { ahead: Number(m[1]), behind: Number(m[2]), days: Number(m[3]), unpushed: Number(m[4]) });
    assert.deepEqual(written, { ahead: 3, behind: 1, days: 0, unpushed: 6 });
    assert.doesNotMatch(out.out, /^push: ask/m, 'under the built-in 3d,100 nothing is over');
});

test('over branch.limit with unpushed commits, land adds the push: ask line', () => {
    const { dir } = onFeature();
    assert.equal(run(dir, ['profile', 'set', 'branch.limit', '1d,2']).code, 0);
    const out = run(dir, ['land', 'stay', '--session', A]);
    assert.equal(out.code, 0, out.out);
    assert.match(out.out, /^push: ask — 領先 3 筆，已達 branch.limit 的 2 筆，沒推 6$/m);
});

test('land merge back on main is still direct, and prints the on-base distance line', () => {
    const { dir, git } = onFeature();
    git(['checkout', '-q', 'main']);
    const out = run(dir, ['land', 'merge', '--session', A]);
    assert.equal(out.code, 0, out.out);
    assert.match(out.out, /^fankeel — land: direct \(already on main, nothing to merge\)$/m);
    assert.match(out.out, /^branch: main  沒推 6$/m);
    const land = registry.readSession(dir, A).land;
    assert.equal(land.integration, 'direct');
    assert.deepEqual(land.gap, { ahead: 0, behind: 0, days: 0, unpushed: 6 });
});

test('outside a git repo land merge is recorded as before, with no gap field', () => {
    const dir = tmp('fankeel-land-stay-');
    assert.equal(run(dir, ['start', '--session', A, '--task', 'ship it']).code, 0);
    const out = run(dir, ['land', 'merge', '--session', A]);
    assert.equal(out.code, 0, out.out);
    const land = registry.readSession(dir, A).land;
    assert.equal(land.integration, 'merge');
    assert.equal('gap' in land, false);
    assert.doesNotMatch(out.out, /^branch: /m);
});
