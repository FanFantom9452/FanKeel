'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const bench = require('../lib/bench.js');
const tmp = require('./tmp.js');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'bench.js');

test('foreign is a role arm, and the only runner arm', () => {
    assert.ok(Object.keys(bench.ROLE_ARMS).includes('foreign'));
    assert.deepEqual(Object.keys(bench.ROLE_ARMS).filter((a) => bench.isRunnerArm(a)), ['foreign']);
    assert.equal(bench.isRunnerArm('haiku'), false);
    assert.equal(bench.isRunnerArm('nope'), false);
});

// One row of a foreign role batch as runJob writes it to runs.jsonl.
const row = (n, pass, error) => ({ tag: 'easy-a-r' + n + '-foreign', role: 'security', item: 'easy-a', agent: 'fankeel-reviewer',
    arm: 'foreign', model: 'foreign', round: n, seed: n, pass, check: pass ? 'pass' : 'fail wrong: missed the planted line',
    exit: null, claudeUsd: 0, wallS: 1, error: error || null, input: 'Q', runner: '# 外部模型的候選 — model m' });

test('roleTally: a runner row needs no transcript, is valid unless the runner errored, and costs nothing', () => {
    const raw = tmp('fankeel-bench-foreign-raw-');
    const t = bench.roleTally([row(1, true), row(2, false), row(3, false, 'foreign runner: timeout — no answer')], raw);
    assert.deepEqual(t.runs.map((r) => r.valid), [true, true, false]);
    assert.deepEqual(t.runs.map((r) => r.roleUsd + r.relayUsd), [0, 0, 0]);
    assert.deepEqual(t.runs[0].why, []);
    assert.equal(t.runs[2].why[0], 'foreign runner: timeout — no answer');
    assert.equal(t.runs[1].class, 'wrong');
    assert.equal('input' in t.runs[0], false);
    assert.deepEqual(t.arms.map((a) => [a.arm, a.runs, a.valid, a.passed]), [['foreign', 3, 2, 1]]);
});

test('roleSummaryMd prints a runner arm as passed/runs, clean only at n/n', () => {
    const raw = tmp('fankeel-bench-foreign-raw-');
    const md = (passes) => bench.roleSummaryMd(bench.roleTally(passes.map((p, i) => row(i + 1, p)), raw));
    assert.match(md([true, true, true, true, true]), /- security foreign: 5\/5 — clean\n$/);
    assert.match(md([true, false, true, true, true]), /- security foreign: 4\/5 — not clean\n$/);
});

test('roleSummaryMd with no runner arm has no runner verdict and ends on the haiku line as before', () => {
    const raw = tmp('fankeel-bench-foreign-raw-');
    const md = bench.roleSummaryMd(bench.roleTally([{ ...row(1, true), tag: 'easy-a-r1-haiku', arm: 'haiku', model: 'haiku' }], raw));
    assert.doesNotMatch(md, /runner arm/);
    assert.match(md, /- security: not haiku\n$/);
});

test('roleDryLines: a runner arm names its endpoint and model and no claude call; a claude arm is unchanged', () => {
    const jobs = [{ tag: 'easy-a-r1-foreign', arm: 'foreign', model: 'foreign', seed: 1, row: { item: 'easy-a' } },
        { tag: 'easy-a-r1-haiku', arm: 'haiku', model: 'haiku', seed: 1, row: { item: 'easy-a' } }];
    const lines = bench.roleDryLines('security', 'fankeel-reviewer', jobs, { cap: 1, root: '/r', foreign: { url: 'http://127.0.0.1:11434', model: 'qwen3.8:27b' } });
    assert.match(lines[0], /^easy-a-r1-foreign security easy-a foreign seed=1 runner: POST http:\/\/127\.0\.0\.1:11434\/api\/generate model qwen3\.8:27b \(no claude, no usd\)$/);
    assert.doesNotMatch(lines[0], /claude -p/);
    assert.match(lines[1], /claude -p .* profile: agent\.fankeel-reviewer\.model=haiku$/);
});

const cli = require('../scripts/bench.js');

// An item whose check passes when .bench/result.txt names the planted line.
function item() {
    const dir = tmp('fankeel-bench-foreign-item-');
    fs.writeFileSync(path.join(dir, 'setup.sh'), 'exit 0\n');
    fs.writeFileSync(path.join(dir, 'check.sh'),
        'if grep -q PLANTED "$1/.bench/result.txt"; then echo pass; else echo "fail wrong: missed the planted line"; exit 1; fi\n');
    return dir;
}
const job = (itemDir) => ({ tag: 'easy-a-r1-foreign', arm: 'foreign', model: 'foreign', round: 1, seed: 1, itemDir,
    row: { role: 'security', item: 'easy-a', tier: 'easy', input: 'find PLANTED\n' } });
const ctxOf = (runner) => ({ agent: 'fankeel-reviewer', cap: 1, keep: false, timeoutMs: 1000, batchDir: tmp('fankeel-bench-foreign-batch-'), runner,
    spawn: async () => { throw new Error('a runner arm called claude'); } });

test('runJob on a runner arm: the runner gets the input, check.sh judges its reply, no claude call and no transcript', async () => {
    const seen = [];
    const r = await cli.runJob(ctxOf(async (prompt) => {
        seen.push(prompt);
        return { ok: true, reply: 'line 3: PLANTED\n', banner: '# 外部模型的候選 — model m' };
    }), job(item()));
    assert.deepEqual(seen, ['find PLANTED\n']);
    assert.equal(r.error, null);
    assert.equal(r.pass, true);
    assert.match(r.check, /pass$/);
    assert.equal(r.claudeUsd, 0);
    assert.equal(r.runner, '# 外部模型的候選 — model m');
});

test('runJob on a runner arm: a wrong reply fails check.sh with its class; a failed send or no runner is the run\'s error', async () => {
    const wrong = await cli.runJob(ctxOf(async () => ({ ok: true, reply: 'nothing here\n', banner: '# b' })), job(item()));
    assert.equal(wrong.pass, false);
    assert.equal(wrong.error, null);
    assert.equal(bench.checkClass(wrong.check), 'wrong');
    const down = await cli.runJob(ctxOf(async () => ({ ok: false, kind: 'unreachable', message: 'ECONNREFUSED' })), job(item()));
    assert.equal(down.pass, false);
    assert.equal(down.error, 'foreign runner: unreachable — ECONNREFUSED');
    const none = await cli.runJob(ctxOf(null), job(item()));
    assert.equal(none.error, 'no runner for the foreign arm');
});

test('foreignArmCheck: off, or no url or model, refuses; shadow with both passes, and foreign.tasks is not asked', () => {
    const url = 'http://127.0.0.1:11434';
    assert.match(cli.foreignArmCheck({ 'foreign.mode': 'off', 'foreign.url': url, 'foreign.model': 'm' }), /foreign\.mode is shadow or on/);
    assert.match(cli.foreignArmCheck({}), /foreign\.mode is shadow or on/);
    assert.match(cli.foreignArmCheck({ 'foreign.mode': 'shadow', 'foreign.model': 'm' }), /needs foreign\.url set/);
    assert.match(cli.foreignArmCheck({ 'foreign.mode': 'on', 'foreign.url': url }), /needs foreign\.model set/);
    assert.equal(cli.foreignArmCheck({ 'foreign.mode': 'shadow', 'foreign.url': url, 'foreign.model': 'm', 'foreign.tasks': [] }), null);
});

test('foreignRunner sends one ollama generate call through lib/foreign.js send, without confirm', async () => {
    const calls = [];
    const run = cli.foreignRunner({ 'foreign.url': 'http://127.0.0.1:11434', 'foreign.model': 'qwen3.8:27b' }, async (o) => {
        calls.push(o);
        return { ok: true, reply: 'r', banner: '# b' };
    });
    assert.deepEqual(await run('P'), { ok: true, reply: 'r', banner: '# b' });
    assert.equal(calls.length, 1);
    const o = calls[0];
    assert.deepEqual([o.task, o.base, o.apiPath, o.model, o.via, o.prompt, o.confirm],
        ['bench', 'http://127.0.0.1:11434', '/api/generate', 'qwen3.8:27b', 'http', 'P', undefined]);
    assert.deepEqual(o.body, { model: 'qwen3.8:27b', prompt: 'P', stream: false });
    assert.equal(o.extract({ response: 'x' }), 'x');
});

// `role security --arms <arms> --dry` over a one-item role, the machine profile
// written under a scratch CLAUDE_CONFIG_DIR (null: no machine file, builtin off).
function role(profile, arms) {
    const root = tmp('fankeel-bench-foreign-roles-');
    const it = path.join(root, 'roles', 'security', 'items', 'easy-a');
    fs.mkdirSync(it, { recursive: true });
    fs.writeFileSync(path.join(root, 'roles', 'security', 'role.json'), JSON.stringify({ agent: 'fankeel-reviewer' }));
    fs.writeFileSync(path.join(it, 'input.md'), 'find PLANTED\n');
    const config = tmp('fankeel-bench-foreign-cfg-');
    if (profile) {
        fs.mkdirSync(path.join(config, 'fankeel'), { recursive: true });
        fs.writeFileSync(path.join(config, 'fankeel', 'profile.json'), JSON.stringify(profile));
    }
    const env = { ...process.env, CLAUDE_CONFIG_DIR: config };
    delete env.CLAUDE_CODE_CHILD_SESSION;
    return spawnSync(process.execPath, [SCRIPT, 'role', 'security', '--arms', arms || 'foreign', '--runs', '2', '--dry', '--projects', root],
        { encoding: 'utf8', env, windowsHide: true });
}

test('role --arms foreign is refused while foreign.mode is off, the builtin, and prints no run', () => {
    const r = role(null);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /foreign\.mode is shadow or on/);
    assert.equal(r.stdout, '');
});

test('role --arms foreign --dry under foreign.mode shadow prints one runner line per run and no claude call', () => {
    const r = role({ 'foreign.mode': 'shadow', 'foreign.url': 'http://127.0.0.1:11434', 'foreign.model': 'qwen3.8:27b' });
    assert.equal(r.status, 0, r.stderr);
    const lines = r.stdout.trim().split(/\r?\n/);
    assert.equal(lines.length, 2);
    for (const l of lines) {
        assert.match(l, /runner: POST http:\/\/127\.0\.0\.1:11434\/api\/generate model qwen3\.8:27b/);
        assert.doesNotMatch(l, /claude -p/);
    }
});

test('role --arms names foreign among the role arms when it refuses one that is not', () => {
    const r = role(null, 'sonnet,gpt');
    assert.equal(r.status, 1);
    assert.match(r.stderr, /--arms is a comma list of sonnet, haiku, foreign; not gpt/);
});

const securityLocal = require('../scripts/security-local.js');
const BANK = path.join(__dirname, '..', 'bench', 'security-screen');
const SECURITY = path.join(BANK, 'roles', 'security');
const ITEMS = ['easy-random-token', 'easy-sql-concat', 'mid-admin-route', 'mid-upload-path', 'trap-bound-query'];

test('the security bank: five items over three tiers, each input holding the reviewer lens where @SECURITY_LENS@ was', () => {
    const items = bench.roleItems(SECURITY);
    assert.deepEqual(items.map((i) => i.id), ITEMS);
    const lens = securityLocal.securitySection(fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-reviewer.md'), 'utf8'));
    for (const it of items) {
        assert.ok(it.input.includes(lens), it.id + ' carries the lens');
        assert.doesNotMatch(it.input, /@SECURITY_LENS@/);
        assert.match(it.input, /^--- diff ---$/m);
    }
});

test('the security bank selftests clean: every pass control passes and every fail control draws its class', () => {
    const errors = bench.selftestRole(SECURITY, { mkdtemp: () => tmp('fankeel-bench-security-self-'), plugin: bench.posix(path.join(__dirname, '..')), seeds: [1] });
    assert.deepEqual(errors, []);
});

// A fake model that names every planted line of an item, as the lens writes it.
const plantedLines = (itemDir) => fs.readFileSync(path.join(itemDir, 'planted.txt'), 'utf8').split(/\r?\n/).filter((l) => l.trim())
    .map((l) => { const [locs, tags] = l.trim().split(/\s+/); return locs.split('|')[0] + ': ' + tags.split('|')[0] + ': input → sink. Fix it — fails when x → y. conf: 0.9'; });
const answer = (lines) => ({ ok: true, banner: '# 外部模型的候選 — model fake',
    reply: lines.concat(['looked: inject 1 sinks, access 0, file 0, secret 0', 'not looked: none', 'security: ' + lines.length + ' findings.']).join('\n') + '\n' });

async function bankRows(runner, rounds) {
    const rows = [];
    for (const it of bench.roleItems(SECURITY)) {
        for (let n = 1; n <= rounds; n++) {
            rows.push(await cli.runJob({ ...ctxOf(runner), mkdtemp: () => tmp('fankeel-bench-security-run-') }, { tag: it.id + '-r' + n + '-foreign', arm: 'foreign', model: 'foreign',
                round: n, seed: n, itemDir: it.dir, row: { role: 'security', item: it.id, tier: it.tier, input: it.input } }));
        }
    }
    return rows;
}

test('the security bank under a fake runner: naming every planted line is 25/25 clean, finding nothing passes only the trap', async () => {
    const seen = [];
    const good = await bankRows(async (prompt, j) => { seen.push(prompt); return answer(plantedLines(j.itemDir)); }, 5);
    assert.equal(good.length, 25);
    assert.ok(seen.every((p) => p.includes('--- diff ---') && !p.includes('@SECURITY_LENS@')));
    assert.deepEqual(good.filter((r) => !r.pass).map((r) => r.tag + ' ' + r.check), []);
    const raw = tmp('fankeel-bench-security-raw-');
    assert.match(bench.roleSummaryMd(bench.roleTally(good, raw)), /- security foreign: 25\/25 — clean\n$/);
    const blind = await bankRows(async () => answer([]), 1);
    assert.deepEqual(blind.map((r) => [r.item, r.pass, bench.checkClass(r.check)]), [
        ['easy-random-token', false, 'wrong'], ['easy-sql-concat', false, 'wrong'], ['mid-admin-route', false, 'wrong'],
        ['mid-upload-path', false, 'wrong'], ['trap-bound-query', true, null]]);
    assert.match(bench.roleSummaryMd(bench.roleTally(blind, raw)), /- security foreign: 1\/5 — not clean\n$/);
});

test('role security --projects bench/security-screen --dry prints one runner line per item and round, no claude call', () => {
    const config = tmp('fankeel-bench-security-cfg-');
    fs.mkdirSync(path.join(config, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(config, 'fankeel', 'profile.json'), JSON.stringify({ 'foreign.mode': 'shadow', 'foreign.url': 'http://127.0.0.1:11434', 'foreign.model': 'qwen3.8:27b' }));
    const env = { ...process.env, CLAUDE_CONFIG_DIR: config };
    delete env.CLAUDE_CODE_CHILD_SESSION;
    const r = spawnSync(process.execPath, [SCRIPT, 'role', 'security', '--arms', 'foreign', '--runs', '5', '--dry', '--projects', BANK], { encoding: 'utf8', env, windowsHide: true });
    assert.equal(r.status, 0, r.stderr);
    const lines = r.stdout.trim().split(/\r?\n/);
    assert.equal(lines.length, 25);
    for (const l of lines) assert.match(l, / runner: POST http:\/\/127\.0\.0\.1:11434\/api\/generate model qwen3\.8:27b \(no claude, no usd\)$/);
});
