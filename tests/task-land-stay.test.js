'use strict';
// docs/99-archive/2026-11-16-branch-gap-design.md §3: task.js land on a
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

// land-stay-1: a push line always follows the branch line, so a report
// always has one to copy; under the limit it says land.push decides.
test('under branch.limit, land prints push: land.push with the profile\'s value', () => {
    const { dir } = onFeature();
    const out = run(dir, ['land', 'stay', '--session', A]);
    assert.match(out.out, /^push: land\.push — unset$/m);
    const set = onFeature();
    assert.equal(run(set.dir, ['profile', 'set', 'land.push', 'false']).code, 0);
    assert.match(run(set.dir, ['land', 'stay', '--session', A]).out, /^push: land\.push — false$/m);
});

// land-stay-1: under a stage agent the land gate goes out only once
// `task.js land` recorded the integration and its lines are in the report.
const fs = require('node:fs');
const { handoffPath } = require('../lib/handoff.js');
const PLAIN = require('./plain-fixture.js');
const GATE = path.join(__dirname, '..', 'hooks', 'gate.js');
const LAND_GATE = [{ question: 'Land -> 收工 | fankeel : t，收工？', header: 'Land→收工', multiSelect: false,
    options: [{ label: 'Wrap up — 收工 (Recommended)', description: 'a' }, { label: 'Stay in Land', description: 'b' }, { label: '暫停', description: 'c' }] }];
function landSession(land, lines, extra = {}) {
    const root = tmp('fankeel-land-gate-');
    const data = { task: 't', stage: 'land', route: ['survey', 'build', 'land'], active: true,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString() };
    if (land) data.land = land;
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', A + '.json'), JSON.stringify(data) + '\n');
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify(extra.profile || { 'stage.agents': 'land' }));
    const file = handoffPath(root, data, 'land');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const TICKS = '`'.repeat(3);
    fs.writeFileSync(file, '# land\n\n' + lines.join('\n') + '\n\n' + TICKS + 'json gate\n' + JSON.stringify({ plain: extra.plain || PLAIN, questions: LAND_GATE, next: 'n' }) + '\n' + TICKS + '\n');
    return root;
}
function askLand(root) {
    const out = execFileSync(process.execPath, [GATE], {
        input: JSON.stringify({ session_id: A, cwd: root, tool_name: 'AskUserQuestion', tool_input: { questions: JSON.parse(JSON.stringify(LAND_GATE)) } }),
        encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    }).trim();
    return out ? JSON.parse(out).hookSpecificOutput || {} : {};
}
const GAP = { ahead: 3, behind: 1, days: 0, unpushed: 6 };
const BRANCH = 'branch: feat/x → main  領先 3、落後 1、離開 0 天、沒推 6';

test('a controlled land gate with no land record is refused, naming task.js land stay', () => {
    const out = askLand(landSession(null, [BRANCH, 'push: land.push — unset']));
    assert.equal(out.permissionDecision, 'deny');
    assert.match(out.permissionDecisionReason, /no land record/);
    assert.match(out.permissionDecisionReason, /task\.js land stay --session /);
});

test('a land record with a distance and a report missing branch: or push: is refused, naming the missing line', () => {
    const land = { integration: 'stay', branch: 'feat/x', at: '2026-11-17T00:00:00.000Z', gap: GAP };
    const noPush = askLand(landSession(land, [BRANCH]));
    assert.equal(noPush.permissionDecision, 'deny');
    assert.match(noPush.permissionDecisionReason, /no `push:` line/);
    const neither = askLand(landSession(land, []));
    assert.match(neither.permissionDecisionReason, /no `branch:` or `push:` line/);
});

test('a land record with both lines in the report, or one with no distance, lets the gate out', () => {
    const land = { integration: 'stay', branch: 'feat/x', at: '2026-11-17T00:00:00.000Z', gap: GAP };
    for (const out of [askLand(landSession(land, [BRANCH, 'push: land.push — unset'])),
        askLand(landSession({ integration: 'merge', at: '2026-11-17T00:00:00.000Z' }, []))]) {
        assert.notEqual(out.permissionDecision, 'deny', out.permissionDecisionReason);
        assert.ok(out.updatedInput && Array.isArray(out.updatedInput.questions), JSON.stringify(out));
    }
});

// land-stay-1 option (b): past branch.limit with unpushed commits, the
// push: ask line land stay printed goes into the report and plain.risk.
test('past branch.limit, the land gate wants land stay\'s push: ask line in the report and in plain.risk, word for word', () => {
    const { dir } = onFeature();
    assert.equal(run(dir, ['profile', 'set', 'branch.limit', '1d,2']).code, 0);
    const out = run(dir, ['land', 'stay', '--session', A]).out;
    const ask = (out.match(/^push: ask — .+$/m) || [])[0];
    assert.equal(ask, 'push: ask — 領先 3 筆，已達 branch.limit 的 2 筆，沒推 6');
    const branch = out.match(LINE)[0];
    const land = registry.readSession(dir, A).land;
    const profile = { 'stage.agents': 'land', 'branch.limit': '1d,2' };
    const risky = Object.assign({}, PLAIN, { risk: '分支沒有備份，要問推所有遠端：`' + ask + '`' });
    const other = askLand(landSession(land, [branch, 'push: land.push — unset'], { profile, plain: risky }));
    assert.equal(other.permissionDecision, 'deny');
    assert.ok(other.permissionDecisionReason.includes(ask), other.permissionDecisionReason);
    const bare = askLand(landSession(land, [branch, ask], { profile }));
    assert.equal(bare.permissionDecision, 'deny');
    assert.match(bare.permissionDecisionReason, /plain\.risk/);
    const ok = askLand(landSession(land, [branch, ask], { profile, plain: risky }));
    assert.notEqual(ok.permissionDecision, 'deny', ok.permissionDecisionReason);
    assert.ok(ok.updatedInput && Array.isArray(ok.updatedInput.questions), JSON.stringify(ok));
});
