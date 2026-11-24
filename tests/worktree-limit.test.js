'use strict';
// docs/90-agent/plans/2026-11-24-worktree-gc-design.md §4: worktree.limit,
// orient's worktrees: line, land's line and kept list, and the land gate.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const profile = require('../lib/profile.js');
const residue = require('../scripts/residue.js');
const tmp = require('./tmp.js');

const ROOT = path.join(__dirname, '..');
const ORIENT = path.join(ROOT, 'scripts', 'orient.js');
const RESIDUE = path.join(ROOT, 'scripts', 'residue.js');
const HOURS3 = 3 * 3600e3;

function repo() {
    const dir = tmp('fankeel-wtlimit-');
    const git = (args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...args], { cwd: dir, encoding: 'utf8' }).trim();
    git(['init', '-q', '-b', 'main']);
    git(['commit', '-q', '--allow-empty', '-m', 'm1']);
    return { dir, git };
}

// A preload that replaces residue.js sweep in the child process, so the line
// orient and land print is tested apart from what sweep finds.
function stub(dir, result) {
    const file = path.join(dir, 'stub-sweep.js');
    fs.writeFileSync(file, 'const r = require(' + JSON.stringify(RESIDUE) + ');\n'
        + 'r.sweep = () => (' + JSON.stringify(result) + ');\n');
    return file;
}

// Every file and directory under `dir`, then `dir` itself, set back by `ms`.
function age(dir, ms) {
    const at = new Date(Date.now() - ms);
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) age(full, ms);
        else fs.utimesSync(full, at, at);
    }
    fs.utimesSync(dir, at, at);
}

function orient(dir, pre) {
    const cfg = path.join(dir, 'cfg');
    const args = (pre ? ['--require', pre] : []).concat([ORIENT, '--root', dir]);
    return execFileSync(process.execPath, args, { encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: cfg } });
}

const IDLE12 = { removed: ['worktree-agent-x'], kept: [{ name: 'mainck', why: '手建，不合任何樣式' }], orphans: [], confirm: [], idle: 12 };

test('worktree.limit is a whole number of at least 1, builtin 10, free text off the wizard', () => {
    assert.deepEqual(profile.parseValue('worktree.limit', ' 12 '), { value: 12 });
    for (const bad of ['0', '-1', '1.5', 'ten', '']) assert.equal(typeof profile.parseValue('worktree.limit', bad).error, 'string', bad);
    const got = profile.read(tmp('fankeel-wtlimit-'), null);
    assert.equal(got.values['worktree.limit'], 10);
    assert.equal(got.sources['worktree.limit'], 'builtin');
    const spec = profile.KEYS['worktree.limit'];
    assert.deepEqual(spec.values, []);
    assert.equal(spec.desc, '閒置的 worktree 超過幾個就在 orient 與 land 提醒；不擋建立');
    assert.equal(Object.keys(profile.WIZARD_KEYS).includes('worktree.limit'), false);
    assert.equal(profile.worktreeLimit({ 'worktree.limit': 3 }), 3);
    assert.equal(profile.worktreeLimit({ 'worktree.limit': 'x' }), 10);
    assert.equal(profile.worktreeLimit({}), 10);
});

test('orient prints sweep\'s worktrees: line, with the worktree.limit tail past the limit', () => {
    const { dir } = repo();
    const pre = stub(dir, IDLE12);
    const over = orient(dir, pre);
    assert.ok(over.split(/\r?\n/).includes(residue.worktreeLine(IDLE12, 10)), over);
    assert.match(over, /— 超過 worktree\.limit 10$/m);
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'profile.json'), JSON.stringify({ 'worktree.limit': 20 }));
    const under = orient(dir, pre);
    assert.ok(under.split(/\r?\n/).includes(residue.worktreeLine(IDLE12, 20)), under);
    assert.doesNotMatch(under, /超過 worktree\.limit/);
});

test('orient prints no worktrees: line when sweep has nothing to say', () => {
    const { dir } = repo();
    const out = orient(dir, stub(dir, { removed: [], kept: [], orphans: [], confirm: [], idle: 0 }));
    assert.doesNotMatch(out, /^worktrees: /m);
});

test('orient says the worktrees: line could not be read when sweep throws', () => {
    const { dir } = repo();
    const pre = path.join(dir, 'stub-throw.js');
    fs.writeFileSync(pre, 'const r = require(' + JSON.stringify(RESIDUE) + ');\n'
        + 'r.sweep = () => { throw new Error("git worktree list exited 128\\nsecond line"); };\n');
    const out = orient(dir, pre);
    assert.ok(out.split(/\r?\n/).includes('worktrees: not read — git worktree list exited 128'), out);
});

test('orient\'s 可清 count is the same dryRun\'s list length, and orient deletes nothing', () => {
    const { dir } = repo();
    const orphan = path.join(dir, '.fankeel', 'worktrees', 'deadbeef');
    fs.mkdirSync(orphan, { recursive: true });
    fs.writeFileSync(path.join(orphan, 'left.txt'), 'x\n');
    age(orphan, HOURS3);
    const out = orient(dir);
    const m = /^worktrees: (\d+) 閒置 \((\d+) 可清 — residue\.js --sweep\)/m.exec(out);
    assert.ok(m, out);
    const dry = residue.sweep(dir, { dryRun: true });
    assert.equal(Number(m[2]), dry.removed.length + dry.orphans.length);
    assert.ok(dry.orphans.length >= 1, JSON.stringify(dry));
    assert.ok(fs.existsSync(path.join(orphan, 'left.txt')), 'orient deleted the orphan');
});

const registry = require('../lib/registry.js');
const { handoffPath } = require('../lib/handoff.js');
const PLAIN = require('./plain-fixture.js');
const TASK = path.join(ROOT, 'scripts', 'task.js');
const GATE = path.join(ROOT, 'hooks', 'gate.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';

function task(dir, args, pre) {
    const cfg = path.join(dir, 'cfg');
    const argv = (pre ? ['--require', pre] : []).concat([TASK, ...args, '--root', dir, '--claude-dir', cfg]);
    try {
        return { out: execFileSync(process.execPath, argv, { encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: cfg } }), code: 0 };
    } catch (e) {
        return { out: String(e.stdout || ''), code: e.status };
    }
}

test('past worktree.limit, land prints the worktrees: line and every kept, and records them', () => {
    const { dir } = repo();
    assert.equal(task(dir, ['profile', 'set', 'worktree.limit', '1']).code, 0);
    assert.equal(task(dir, ['start', '--session', A, '--task', 'ship it']).code, 0);
    const result = { ...IDLE12, idle: 2 };
    const out = task(dir, ['land', 'merge', '--session', A], stub(dir, result));
    assert.equal(out.code, 0, out.out);
    const line = residue.worktreeLine(result, 1);
    const lines = out.out.split(/\r?\n/);
    assert.ok(lines.includes(line), out.out);
    assert.ok(lines.includes('  kept mainck — 手建，不合任何樣式'), out.out);
    assert.deepEqual(registry.readSession(dir, A).land.worktrees, { idle: 2, limit: 1, line });
});

test('under worktree.limit, land prints the line alone and records no worktrees field', () => {
    const { dir } = repo();
    assert.equal(task(dir, ['start', '--session', A, '--task', 'ship it']).code, 0);
    const result = { ...IDLE12, idle: 2 };
    const out = task(dir, ['land', 'merge', '--session', A], stub(dir, result));
    assert.equal(out.code, 0, out.out);
    assert.ok(out.out.split(/\r?\n/).includes(residue.worktreeLine(result, 10)), out.out);
    assert.doesNotMatch(out.out, /^  kept /m);
    assert.equal(registry.readSession(dir, A).land.worktrees, undefined);
});

const LAND_GATE = [{ question: 'Land -> 收工 | fankeel : t，收工？', header: 'Land→收工', multiSelect: false,
    options: [{ label: 'Wrap up — 收工 (Recommended)', description: 'a' }, { label: 'Stay in Land', description: 'b' }, { label: '暫停', description: 'c' }] }];
function landSession(land, lines) {
    const root = tmp('fankeel-wtlimit-');
    const data = { task: 't', stage: 'land', route: ['survey', 'build', 'land'], active: true,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(), land };
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', A + '.json'), JSON.stringify(data) + '\n');
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'land' }));
    const file = handoffPath(root, data, 'land');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const TICKS = '`'.repeat(3);
    fs.writeFileSync(file, '# land\n\n' + lines.join('\n') + '\n\n' + TICKS + 'json gate\n' + JSON.stringify({ plain: PLAIN, questions: LAND_GATE, next: 'n' }) + '\n' + TICKS + '\n');
    return root;
}
function askLand(root) {
    const out = execFileSync(process.execPath, [GATE], {
        input: JSON.stringify({ session_id: A, cwd: root, tool_name: 'AskUserQuestion', tool_input: { questions: JSON.parse(JSON.stringify(LAND_GATE)) } }),
        encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    }).trim();
    return out ? JSON.parse(out).hookSpecificOutput || {} : {};
}

test('past worktree.limit, the land gate wants the worktrees: line in the report', () => {
    const line = residue.worktreeLine({ ...IDLE12, idle: 2 }, 1);
    const land = { integration: 'merge', at: '2026-11-24T00:00:00.000Z', worktrees: { idle: 2, limit: 1, line } };
    const bare = askLand(landSession(land, []));
    assert.equal(bare.permissionDecision, 'deny');
    assert.match(bare.permissionDecisionReason, /past worktree\.limit 1/);
    assert.ok(bare.permissionDecisionReason.includes(line), bare.permissionDecisionReason);
    const ok = askLand(landSession(land, [line, '  kept mainck — 手建，不合任何樣式']));
    assert.notEqual(ok.permissionDecision, 'deny', ok.permissionDecisionReason);
    const none = askLand(landSession({ integration: 'merge', at: '2026-11-24T00:00:00.000Z' }, []));
    assert.notEqual(none.permissionDecision, 'deny', none.permissionDecisionReason);
});
