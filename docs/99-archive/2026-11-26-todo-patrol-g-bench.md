---
status: current
task: task-20261126T085711
date: 2026-11-26
---

# TODO 全表盤點 11-26 — G bench: foreign runner arm Implementation Plan

**Goal:** give the role bench a `foreign` arm that calls a self-hosted model through a runner instead of `claude -p`, writes its reply to `.bench/result.txt`, judges it with the item's `check.sh` and prints n/n — off unless the machine profile's `foreign.mode` is not `off`, proven with a fake runner.
**Architecture:** `lib/bench.js` learns a runner arm (`ROLE_ARMS.foreign`, `isRunnerArm`) and tallies its rows without a transcript, printing `passed/runs` in the verdict; `scripts/bench.js` `runJob` branches to `ctx.runner` for that arm, `cmdRole` checks `--arms foreign` against `foreign.mode`/`foreign.url`/`foreign.model` read through `profileFor`, and the runner is one `lib/foreign.js` `send` to ollama's `/api/generate`, the way `scripts/security-local.js:97-101` sends it.
**Tech Stack:** Node >= 22.13 (`package.json:8`), `node:test` + `node:assert/strict`, no dependencies (`package.json` has none); bash for `setup.sh`/`check.sh` as the bench already uses.
**Spec:** [2026-11-26-todo-patrol-design.md](2026-11-26-todo-patrol-design.md)
**Planned at:** eb7009bb5

## Global Constraints

- `'use strict';` first line, 4-space indent, single quotes, CommonJS `require` — as `lib/bench.js` and `scripts/bench.js` are written.
- No new dependency: `package.json` declares none; HTTP goes through `lib/foreign.js` `send` (`lib/foreign.js:148`), which masks the prompt first and writes one `foreign.jsonl` row per call.
- `foreign.*` keys are machine-only (`lib/profile.js:624`); `foreign.mode` is `off|shadow|on`, builtin `off` (`lib/profile.js:1006`). Group E leaves every `foreign.*` key unchanged (index `## 共用介面`); read them through `profileFor(root, mine)` (`lib/profile.js:743`) as it is today, `mine` `{}`.
- Do not pass `confirm` to `send`: a host that is not this machine stays refused (`lib/foreign.js:164`). Nothing installs ollama or a model, writes `settings.json`, or sets `ANTHROPIC_BASE_URL` (`docs/90-agent/todo/foreign-model-3.md:14`). A foreign result closes no gate and writes nothing into the work tree.
- Existing assertions that must still hold: `tests/bench.test.js:366` and `:375` — a role summary with only a haiku arm still ends `- reader: not haiku\n`; `tests/drift.test.js:314` — `runJob` on a claude arm still hands `ctx.spawn` its args unchanged; `tests/bench.test.js:546` — `runAll` rows unchanged.
- Scratch directories in tests come from `tests/tmp.js` (`tmp(prefix)`), never a bare `mkdtemp`.
- An implementer runs only its own test file, `node --test tests/bench-foreign-runner.test.js`; the parent runs `suite.js --fast` before committing.
- `lib/foreign.js` `PASSED` stays `[]`: a task joins it only after a live n/n run, which this group does not do (`lib/foreign.js:72-77`).

## Risks

- `ROLE_ARMS[arm].test(m)` in `roleFigures` (`lib/bench.js:679`) would throw on the runner sentinel — Task 1 — `roleTally` must branch on `isRunnerArm` before calling `roleFigures`; the Task 1 test tallies runner rows against an empty raw dir.
- `startBatch` always runs the haiku probe (`scripts/bench.js:286`), a paid claude call an all-foreign batch does not need — Task 2 — the probe is skipped only when no arm in the batch is a claude arm.
- `profileFor` reads the project file too (`lib/profile.js:744`); `foreign.*` there is ignored by `machineOnly` — Task 2 — the spawn test sets `CLAUDE_CONFIG_DIR` to a scratch dir so the machine file is the test's own.
- The live run is not done this round — no task — the entry stays open on it (design §7); the plan says so in Coverage.

## Task 1: runner arm in lib/bench.js — tally, dry line, n/n verdict

**Files:**
- Modify: `lib/bench.js` — `ROLE_ARMS` gains `foreign` and `isRunnerArm` (`:537`), `roleDryLines` (`:548-552`) prints a runner line, `roleTally` (`:689`) skips `roleFigures` for a runner row, `roleSummaryMd` (`:742-745`) adds the runner verdict as `passed/runs`, export `isRunnerArm`
- Read: `tests/tmp.js` — `tmp(prefix)`
- Read: `tests/bench.test.js` — the role-tally row shape (`:342-376`), which must keep passing
- Test: `tests/bench-foreign-runner.test.js`

**Interfaces:**
- Consumes: none
- Produces: `bench.ROLE_ARMS.foreign` (truthy, so the role command's existing `!bench.ROLE_ARMS[x]` refusal accepts it); `bench.isRunnerArm(arm: string) → boolean`, true only for `foreign`; `bench.roleDryLines(name, agent, jobs, opts)` with `opts.foreign: { url, model } | undefined`; a runner row in `roleTally` is valid when `row.error` is null, `roleUsd`/`relayUsd` 0, `models` `[row.runner || row.arm]`; `roleSummaryMd` ends, when a runner arm is present, with `- <role> <arm>: <passed>/<runs> — clean|not clean`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `tests/bench-foreign-runner.test.js`, create the file:

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const bench = require('../lib/bench.js');
const tmp = require('./tmp.js');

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
```

2. Run it and watch it fail.

```
node --test tests/bench-foreign-runner.test.js
```

Expected: `bench.isRunnerArm is not a function`, and `roleTally` throwing from `roleFigures`.

3. Write the implementation. In `lib/bench.js`, replace line 537 (`const ROLE_ARMS = { sonnet: /^claude-sonnet-/, haiku: HAIKU_55 };`) with:

```js
// A runner arm has no relay and no transcript: scripts/bench.js runJob hands
// the item's input to ctx.runner, writes its reply to .bench/result.txt and
// runs check.sh. foreign is the one there is — a self-hosted model reached
// through lib/foreign.js (foreign-model-3). It costs no Claude money.
const RUNNER = Object.freeze({ runner: true });
const ROLE_ARMS = { sonnet: /^claude-sonnet-/, haiku: HAIKU_55, foreign: RUNNER };
const isRunnerArm = (arm) => ROLE_ARMS[arm] === RUNNER;
```

4. In `lib/bench.js`, replace the whole `roleDryLines` function (`:548-552`) with:

```js
function roleDryLines(name, agent, jobs, opts) {
    const f = opts.foreign || {};
    return jobs.map((j) => (isRunnerArm(j.arm)
        ? j.tag + ' ' + name + ' ' + j.row.item + ' ' + j.arm + ' seed=' + j.seed
            + ' runner: POST ' + f.url + '/api/generate model ' + f.model + ' (no claude, no usd)'
        : j.tag + ' ' + name + ' ' + j.row.item + ' ' + j.arm + ' seed=' + j.seed + ' cap=$' + opts.cap
            + ' claude -p ' + claudeArgs(opts.root, 'haiku').join(' ')
            + ' profile: ' + (j.model === 'haiku' ? 'agent.' + agent + '.model=haiku' : '(none)')));
}
```

5. In `lib/bench.js`, in `roleTally`, replace line 689 (`const { result, ...f } = roleFigures(path.join(rawRoot, row.tag), row.agent, row.arm, input);`) with:

```js
        // A runner row was judged by check.sh in runJob and left no transcript:
        // valid unless the run itself errored, which `why` below carries.
        const { result, ...f } = isRunnerArm(row.arm)
            ? { valid: true, why: [], roleUsd: 0, relayUsd: 0, models: [row.runner || row.arm], result: '' }
            : roleFigures(path.join(rawRoot, row.tag), row.agent, row.arm, input);
```

6. In `lib/bench.js`, in `roleSummaryMd`, after the haiku verdict loop (the `for` at `:743-745`) and before `return lines.join('\n') + '\n';`, add:

```js
    // foreign-model-3: a runner arm prints its n/n, clean only when every run was valid and passed.
    const runners = t.arms.filter((x) => isRunnerArm(x.arm));
    if (runners.length) {
        lines.push('', 'verdict, a runner arm: passed/runs, clean only at n/n on valid runs:');
        for (const a of runners) {
            const clean = a.runs > 0 && a.valid === a.runs && a.passed === a.runs;
            lines.push('- ' + a.role + ' ' + a.arm + ': ' + a.passed + '/' + a.runs + ' — ' + (clean ? 'clean' : 'not clean'));
        }
    }
```

7. In `lib/bench.js`, in `module.exports` (`:761`), add `isRunnerArm` after `ROLE_ARMS`:

```js
module.exports = { cleanup, ARMS, ROLE_ARMS, isRunnerArm, TIERS, CLASSES, tierOf, roleItems, checkClass, controlClass, selftestRole, posix, order, batchOrder, runTag, capStop, locOf, pinCheck, baseTree, pairMd, claudeArgs, dryLines, roleDryLines, stagePrompts, takeGate, relayPrompt, callError, aliasVerdict, selftest, layControl, pool, tally, roleFigures, roleTally, verdict, summaryMd, roleSummaryMd };
```

8. Run it and watch it pass, then the old bench tests the change touches.

```
node --test tests/bench-foreign-runner.test.js
node --test tests/bench.test.js
```

9. Commit.

```
git add lib/bench.js tests/bench-foreign-runner.test.js
git commit -m "feat(bench): foreign runner arm in the role tally and verdict (foreign-model-3)"
```

## Task 2: runner branch in scripts/bench.js — runJob, --arms gated on foreign.mode

**Files:**
- Modify: `scripts/bench.js` — `runJob` (`:240-274`) branches to a new `runnerJob` for a runner arm; new `foreignArmCheck` and `foreignRunner`; `startBatch` (`:279-293`) skips the probe when no arm runs claude; `cmdRole` (`:402-446`) checks a runner arm against the machine profile, passes `opts.foreign` to the dry lines and `ctx.runner` to `runAll`; exports
- Read: `lib/bench.js` — `isRunnerArm`, `ROLE_ARMS`, `roleDryLines` from Task 1
- Read: `lib/profile.js` — `profileFor(root, mine)` (`:743`), the `foreign.*` keys (`:1006-1010`); group E's file, read as the index's `## 共用介面` row says
- Read: `lib/foreign.js` — `send(opts)` (`:148`), its `{ ok, reply, banner } | { ok: false, kind, message }` return
- Read: `scripts/security-local.js` — the `/api/generate` body and `extract` (`:97-101`) the runner copies
- Read: `tests/drift.test.js` — the fake `ctx.spawn` pattern (`:314-332`)
- Read: `tests/tmp.js` — `tmp(prefix)`
- Test: `tests/bench-foreign-runner.test.js`

**Interfaces:**
- Consumes: `bench.isRunnerArm(arm: string) → boolean`, `bench.ROLE_ARMS.foreign`, `bench.roleDryLines(name, agent, jobs, opts)` with `opts.foreign: { url, model }` (Task 1); `profileFor(root, mine) → { values, sources, unreadable }` (`lib/profile.js`, unchanged by group E); `foreign.send(opts) → Promise<{ ok: true, reply: string, banner: string } | { ok: false, kind: string, message: string }>`
- Produces: `module.exports` of `scripts/bench.js` adds `foreignArmCheck(values) → string | null` and `foreignRunner(values, send?) → (prompt: string) => Promise<send's return>`; `runJob(ctx, job)` with `ctx.runner` set and `bench.isRunnerArm(job.arm)` calls no claude, sets `row.runner` to the reply's banner, `row.claudeUsd` 0, `row.error` `'foreign runner: <kind> — <message>'` on a failed send, `'no runner for the foreign arm'` with none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `tests/bench-foreign-runner.test.js`, append:

```js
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
```

2. Run it and watch it fail.

```
node --test tests/bench-foreign-runner.test.js
```

Expected: the Task 1 tests pass; `cli.foreignArmCheck is not a function`, and the runJob tests fail with `a runner arm called claude`.

3. Write the implementation. In `scripts/bench.js`, after `const { readObject } = require('../lib/json.js');` (`:29`), add:

```js
const profileLib = require('../lib/profile.js');
const foreign = require('../lib/foreign.js');
```

4. In `scripts/bench.js`, in `runJob`, replace the line `if (row.error) return row;` (`:243`) with:

```js
        if (row.error) return row;
        if (bench.isRunnerArm(job.arm)) return await runnerJob(ctx, job, row, dir, env);
```

5. In `scripts/bench.js`, directly above `async function runJob(ctx, job) {` (`:240`, after its comment block), add:

```js
// A runner arm (lib/bench.js isRunnerArm): no claude call and no transcript
// (other-cli-subscription.md:209). ctx.runner gets the item's input as it
// stands and answers lib/foreign.js send's shape; its reply is
// .bench/result.txt and check.sh judges it as it judges a relayed agent's.
// No Claude money, so claudeUsd stays 0. runJob's finally cleans `dir`.
async function runnerJob(ctx, job, row, dir, env) {
    if (!ctx.runner) {
        row.error = 'no runner for the ' + job.arm + ' arm';
        return row;
    }
    const t0 = Date.now();
    const r = await ctx.runner(row.input, job);
    row.wallS = Math.round((Date.now() - t0) / 1000);
    if (!r || !r.ok) {
        row.error = job.arm + ' runner: ' + ((r && r.kind) || 'failed') + ' — ' + ((r && r.message) || 'no answer');
        return row;
    }
    row.runner = r.banner || '';
    fs.mkdirSync(path.join(dir, '.bench'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.bench', 'result.txt'), r.reply);
    const c = spawnSync('bash', [bench.posix(path.join(job.itemDir, 'check.sh')), bench.posix(dir)], { windowsHide: true, env, encoding: 'utf8' });
    row.pass = c.status === 0;
    row.check = ((c.stderr || '') + (c.stdout || '')).trim().slice(-500);
    return row;
}

// The foreign arm runs only with the machine profile's switch on
// (foreign-model-3: 「反正 PROFILE 關閉就好」): foreign.mode shadow or on, and
// foreign.url and foreign.model set. Why not, or null. foreign.tasks is not
// asked: a bench n/n is how a task gets onto that list (lib/foreign.js PASSED).
function foreignArmCheck(values) {
    const v = values || {};
    if ((v['foreign.mode'] || 'off') === 'off') {
        return 'the foreign arm runs only when foreign.mode is shadow or on: node scripts/task.js profile set foreign.mode shadow --default';
    }
    const missing = ['foreign.url', 'foreign.model'].filter((k) => !v[k]);
    if (missing.length) return 'the foreign arm needs ' + missing.join(' and ') + ' set in the machine profile (task.js profile set <key> <value> --default)';
    return null;
}

// The foreign arm's runner: one lib/foreign.js send per run, to ollama's
// /api/generate as scripts/security-local.js sends it. No confirm: a host
// that is not this machine stays refused, and send masks the prompt first.
function foreignRunner(values, send = foreign.send) {
    const model = values['foreign.model'];
    return (prompt) => send({ task: 'bench', base: values['foreign.url'], apiPath: '/api/generate', model, via: values['foreign.via'] || 'http',
        prompt, body: { model, prompt, stream: false }, extract: (j) => j.response, root: ROOT });
}
```

6. In `scripts/bench.js`, replace the `startBatch` signature and its probe line (`:279` and `:286`):

```js
function startBatch(name, a, extra, needsProbe = true) {
```

and, in `scripts/bench.js` `startBatch`, replace `const v = probe();` with:

```js
    // A batch of runner arms only makes no claude call, so nothing needs probing.
    const v = needsProbe ? probe() : { ok: true, why: 'skipped — no arm in this batch runs claude' };
```

7. In `scripts/bench.js`, in `cmdRole`, after the `--arms` refusal block (the `if (!arms.length || bad.length) { … }` at `:417-420`), add:

```js
    const runners = arms.filter((x) => bench.isRunnerArm(x));
    const values = runners.length ? profileLib.profileFor(ROOT, {}).values : {};
    if (runners.length) {
        const why = foreignArmCheck(values);
        if (why) {
            console.error('bench.js: ' + why);
            return 1;
        }
    }
    const foreignAt = runners.length ? { url: values['foreign.url'], model: values['foreign.model'] } : undefined;
```

8. In `scripts/bench.js`, in `cmdRole`, replace the dry-run line (`:430`) with:

```js
        console.log(bench.roleDryLines(name, role.conf.agent, jobs, { cap, root: ROOT, foreign: foreignAt }).join('\n'));
```

9. In `scripts/bench.js`, in `cmdRole`, replace the `startBatch` call and the `runAll` call (`:441-444`) with:

```js
    const batchDir = startBatch('role-' + name, a, ['role: ' + name + ' (' + role.conf.agent + ')  items: ' + role.items.length
        + '  arms: ' + arms.join(',') + '  runs: ' + runs + '  jobs: ' + width + '  cap: $' + cap
        + (foreignAt ? '  foreign: ' + foreignAt.url + ' ' + foreignAt.model : '')], arms.some((x) => !bench.isRunnerArm(x)));
    if (!batchDir) return 1;
    await runAll({ agent: role.conf.agent, cap, keep: Boolean(a.values.keep), batchDir, timeoutMs: 20 * 60e3,
        runner: runners.length ? foreignRunner(values) : null }, jobs, width);
```

10. In `scripts/bench.js`, replace `module.exports = { prepareRun, runJob, runAll };` (`:621`) with:

```js
module.exports = { prepareRun, runJob, runAll, foreignArmCheck, foreignRunner };
```

11. Run it and watch it pass, then the two files whose `runJob` and `runAll` assertions must still hold.

```
node --test tests/bench-foreign-runner.test.js
node --test tests/bench.test.js tests/drift.test.js
```

12. Commit.

```
git add scripts/bench.js tests/bench-foreign-runner.test.js
git commit -m "feat(bench): role --arms foreign runs a self-hosted model through a runner, gated on foreign.mode (foreign-model-3)"
```

## Coverage

| promise | task |
|---|---|
| foreign-model-3 「外部模型量測｜只認 Claude」: a runner branch in `scripts/bench.js` for a non-Claude model | Task 2 (`runnerJob`, `foreignRunner`) |
| `ROLE_ARMS` (`lib/bench.js:537`) and `:743` accepting it | Task 1 (`ROLE_ARMS.foreign`, `isRunnerArm`, the runner verdict as `passed/runs`) |
| `--arms` (`scripts/bench.js:416`) checking it | Task 2 (`foreignArmCheck` after the `:416` refusal; Task 1's truthy `ROLE_ARMS.foreign` lets `:416` accept it) |
| all tested with a fake runner | Task 1 and Task 2, `tests/bench-foreign-runner.test.js` |
| Off unless `foreign.mode` is not `off` | Task 2 (`foreignArmCheck`, the spawn test with no machine file) |
| Installing ollama or a model is out of scope: the entry stays open on the live run, timing waiting on a local model | struck — no task by design; foreign-model-3 stays open at land, `lib/foreign.js` `PASSED` stays `[]` |
