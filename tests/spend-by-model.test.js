'use strict';
// spend-7: the main session's spend by model and effort. Task 1's half: what
// hooks/leave.js records — the main session's effort on each stage's spend
// bucket. Every fixture lives under a scratch root from tests/tmp.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'leave.js');
const SID = 'cccccccc-1111-4111-8111-111111111111';

// An entry with this clock, a transcript of these lines, and the hook run over them; the entry as it reads after.
function ended(clock, lines) {
    const base = tmp('fankeel-spend-model-');
    const cfg = path.join(base, 'cfg');
    const root = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(root);
    const now = new Date().toISOString();
    registry.writeSession(root, SID, { task: 'the ramp', stage: 'build', route: ['plan', 'build'], active: true,
        started: now, updated: now, configDir: cfg, clock });
    const transcript = path.join(base, 't.jsonl');
    fs.writeFileSync(transcript, lines.map((l) => JSON.stringify(l) + '\n').join(''));
    execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify({ session_id: SID, transcript_path: transcript, cwd: root, reason: 'clear', hook_event_name: 'SessionEnd' }),
        env: { ...process.env, CLAUDE_CONFIG_DIR: cfg },
        encoding: 'utf8',
    });
    return registry.readSession(root, SID);
}

const said = (requestId, at, effort, extra) => Object.assign({
    type: 'assistant', requestId, timestamp: new Date(at).toISOString(),
    message: { model: 'claude-opus-5-5', usage: { input_tokens: 10, output_tokens: 20 } },
}, effort ? { effort } : {}, extra || {});

test('leave records the main session\'s effort on each stage\'s spend, the last one said in that window', () => {
    const d = ended({ plan: [1000, 2000], build: [3000, 4000] }, [
        said('r1', 1500, 'high'),
        said('r2', 3200, 'medium'),
        said('r3', 3500, 'low'),
    ]);
    assert.equal(d.spend.plan.effort, 'high');
    assert.equal(d.spend.build.effort, 'low');
    assert.equal(d.spend.build.requests, 2);
});

test('an agent\'s sidechain line does not set the main effort, and a transcript that never says one leaves the field off', () => {
    const d = ended({ build: [1000, 4000] }, [
        said('r1', 1500, 'medium'),
        said('r2', 1600, 'xhigh', { isSidechain: true }),
    ]);
    assert.equal(d.spend.build.effort, 'medium');
    const none = ended({ build: [1000, 4000] }, [said('r1', 1500, null)]);
    assert.equal('effort' in none.spend.build, false);
});

test('a line exactly on a window boundary belongs to the later stage', () => {
    const d = ended({ plan: [1000, 3000], build: [3000, 4000] }, [
        said('r1', 1500, 'low'),
        said('r2', 3000, 'high'),
    ]);
    assert.equal(d.spend.plan.effort, 'low');
    assert.equal(d.spend.build.effort, 'high');
});

test('a line that is not an assistant\'s sets no effort, even one that comes after it in the window', () => {
    const d = ended({ build: [1000, 4000] }, [
        said('r1', 1500, 'medium'),
        said('r2', 1600, 'xhigh', { type: 'user' }),
    ]);
    assert.equal(d.spend.build.effort, 'medium');
});

// Task 2's half: scripts/spend.js --main reads those buckets back, the parent's
// half only, and groups ended tasks by the model that wrote most and its effort.
const { mainOf, mainRowsOf, groupsOf, main: spendMain } = require('../scripts/spend.js');

const mtok = (output) => ({ input: 0, output, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 });

test('mainOf prices only the parent half of each stage and keys it by the model that wrote most and its effort', () => {
    const m = mainOf({ ended: { at: '2026-11-14T01:00:00.000Z' }, spend: {
        plan: { requests: 2, effort: 'medium', models: { 'claude-fable-5-2': mtok(1_000_000) } },
        build: { requests: 1, effort: 'medium', models: { 'claude-opus-5-5': mtok(100_000) },
            subagents: { requests: 9, models: { 'claude-sonnet-5-5': mtok(9_000_000) } } },
    } });
    assert.equal(m.key, 'claude-fable-5-2 · medium');
    assert.deepEqual(m.also, ['claude-opus-5-5 · medium']);
    assert.equal(m.requests, 3);
    // fable 5.2 output $40 per million, opus 5.5 $20: 40 + 2; the agents' $90 is not the main session's.
    assert.equal(Math.round(m.usd * 100) / 100, 42);
    assert.deepEqual(m.unpriced, []);
});

test('an entry not ended is skipped; one written before effort was recorded is keyed ?', () => {
    const spend = { build: { requests: 1, models: { 'claude-opus-5-5-20261001': mtok(1) } } };
    assert.equal(mainOf({ spend }), null);
    assert.equal(mainOf({ ended: { at: 'x' }, spend }).key, 'claude-opus-5-5 · ?');
    assert.equal(mainOf({ ended: { at: 'x' }, spend: { build: { requests: 0, models: {}, subagents: { requests: 3, models: { 'claude-opus-5-5': mtok(1) } } } } }), null);
});

test('two tasks run on two different main sessions sit side by side, one group each, in --main', () => {
    const r = tmp('fankeel-spend-model-');
    const entry = (task, model, effort, out, at) => ({ task, stage: 'land', route: ['land'], active: false,
        started: at, updated: at, ended: { at, reason: 'clear' },
        spend: { build: { requests: 4, effort, models: { [model]: mtok(out) } } } });
    registry.writeSession(r, 'dddddddd-1111-4111-8111-111111111111', entry('fable task', 'claude-fable-5-2', 'medium', 1_000_000, '2026-11-13T10:00:00.000Z'));
    registry.writeSession(r, 'dddddddd-2222-4222-8222-222222222222', entry('opus task', 'claude-opus-5-5', 'medium', 1_000_000, '2026-11-13T11:00:00.000Z'));
    const now = new Date().toISOString();
    registry.writeSession(r, 'dddddddd-3333-4333-8333-333333333333', { task: 'still running', stage: 'build', route: ['build'], active: true, started: now, updated: now });
    const { rows, skipped } = mainRowsOf([r]);
    assert.equal(skipped, 0);
    assert.deepEqual(rows.map((x) => [x.key, x.task]), [['claude-fable-5-2 · medium', 'fable task'], ['claude-opus-5-5 · medium', 'opus task']]);
    assert.deepEqual(groupsOf(rows).map((g) => [g.key, g.tasks, g.total, g.median, g.mean]),
        [['claude-fable-5-2 · medium', 1, 40, 40, 40], ['claude-opus-5-5 · medium', 1, 20, 20, 20]]);
    const { text } = spendMain(['--main', '--root', r]);
    assert.match(text, /^roots \(override\): /);
    assert.match(text, /^2 ended tasks priced, 0 ended with no main-session spend$/m);
    assert.match(text, /^claude-fable-5-2 · medium\t1\t\$40\.00\t\$40\.00\t\$40\.00\t0$/m);
    assert.match(text, /^claude-opus-5-5 · medium\topus task\tdddddddd\t2026-11-13\t4\t\$20\.00\t—\t—\t—$/m);
    assert.ok(!text.includes('still running'), text);
});

// A finished task at `at` on one model, written under root `r`.
const endedOn = (r, sid, task, model, at) => registry.writeSession(r, sid, { task, stage: 'land', route: ['land'], active: false,
    started: at, updated: at, ended: { at, reason: 'clear' },
    spend: { build: { requests: 2, effort: 'high', models: { [model]: mtok(1_000_000) } } } });

test('an entry that does not parse is counted as unreadable on the --main header, summed across roots', () => {
    const a = tmp('fankeel-spend-model-');
    const b = tmp('fankeel-spend-model-');
    endedOn(a, 'eeeeeeee-1111-4111-8111-111111111111', 'fine', 'claude-opus-5-5', '2026-11-13T10:00:00.000Z');
    registry.ensureLayout(b);
    for (const [r, sid] of [[a, 'eeeeeeee-2222-4222-8222-222222222222'], [b, 'eeeeeeee-3333-4333-8333-333333333333']]) {
        fs.writeFileSync(registry.sessionPath(r, sid), '{"ended": {"at": "2026-11-13');
    }
    assert.equal(mainRowsOf([a, b]).unreadable, 2);
    const { text } = spendMain(['--main', '--root', a]);
    assert.match(text, /^1 ended tasks priced, 0 ended with no main-session spend, 1 unreadable$/m);
});

test('a task on a model with no price row flags its group, and the per-task row names the model', () => {
    const r = tmp('fankeel-spend-model-');
    endedOn(r, 'ffffffff-1111-4111-8111-111111111111', 'priced', 'claude-opus-5-5', '2026-11-13T10:00:00.000Z');
    endedOn(r, 'ffffffff-2222-4222-8222-222222222222', 'unknown', 'mystery-model', '2026-11-13T11:00:00.000Z');
    const { rows } = mainRowsOf([r]);
    assert.deepEqual(groupsOf(rows).map((g) => [g.key, g.flagged]), [['claude-opus-5-5 · high', 0], ['mystery-model · high', 1]]);
    const { text } = spendMain(['--main', '--root', r]);
    assert.match(text, /^model · effort\ttasks\ttotal\tmedian\tmean\tflagged$/m);
    assert.match(text, /^mystery-model · high\t1\t\$0\.00\t\$0\.00\t\$0\.00\t1$/m);
    assert.match(text, /^claude-opus-5-5 · high\t1\t\$20\.00\t\$20\.00\t\$20\.00\t0$/m);
    assert.match(text, /^mystery-model · high\tunknown\tffffffff\t2026-11-13\t2\t\$0\.00\t—\tmystery-model\t—$/m);
});

test('a model priced at its family\'s nearest rate shows in the per-task estimated column and flags its group', () => {
    const m = mainOf({ ended: { at: 'x' }, spend: {
        plan: { requests: 1, models: { 'claude-opus-9-9': mtok(1) } },
        build: { requests: 1, models: { 'claude-opus-9-9': mtok(1), 'claude-sonnet-9-9': mtok(1) } },
    } });
    assert.deepEqual(m.estimated, ['claude-opus-9-9', 'claude-sonnet-9-9']);
    const r = tmp('fankeel-spend-model-');
    endedOn(r, 'abababab-1111-4111-8111-111111111111', 'newer opus', 'claude-opus-9-9', '2026-11-13T10:00:00.000Z');
    const { text } = spendMain(['--main', '--root', r]);
    assert.match(text, /^model · effort\ttask\tsession\tended\trequests\tmain\talso\tunpriced\testimated$/m);
    assert.match(text, /^claude-opus-9-9 · high\tnewer opus\tabababab\t2026-11-13\t2\t\$20\.00\t—\t—\tclaude-opus-9-9$/m);
    assert.match(text, /^claude-opus-9-9 · high\t1\t\$20\.00\t\$20\.00\t\$20\.00\t1$/m);
});

test('without --main the script prints the old session and bucket tables', () => {
    const r = tmp('fankeel-spend-model-');
    const { text } = spendMain(['--root', r]);
    assert.match(text, /buckets by request count/);
    assert.ok(!text.includes('main session by model · effort'), text);
});
