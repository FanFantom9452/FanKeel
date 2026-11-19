'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const usage = require('../lib/usage.js');
const { costOf } = require('../lib/prices.js');
const tmp = require('./tmp.js');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const { stageSpend } = require('../hooks/leave.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'leave.js');
const SID = 'bbbbbbbb-2222-4222-8222-222222222222';

function runLeave(payload, claudeDir) {
    return execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify(payload),
        env: { ...process.env, CLAUDE_CONFIG_DIR: claudeDir },
        encoding: 'utf8',
    });
}

// spend-types (design 2026-11-19 §6): what each agent type and each
// dispatch cost, per stage window, so the figure outlives the transcript.
const WINDOWS = [
    { stage: 'survey', from: -Infinity, to: 3000 },
    { stage: 'build', from: 3000, to: Infinity },
];

const line = (requestId, at, model, u) => JSON.stringify({
    type: 'assistant', isSidechain: true, requestId, timestamp: new Date(at).toISOString(), message: { model, usage: u },
}) + '\n';

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-12, a + ' != ' + b);

// One session directory: an implementer (Agent tool, meta says
// `fankeel:fankeel-implementer`) in survey; in build another implementer
// (meta says bare `implementer`), an agent with no meta at all, and a
// Workflow reviewer whose type is only in the run file.
function session() {
    const base = tmp('fankeel-spend-types-');
    const transcript = path.join(base, 't.jsonl');
    fs.writeFileSync(transcript, JSON.stringify({
        type: 'assistant', requestId: 'p1', timestamp: new Date(1000).toISOString(),
        message: { model: 'claude-sonnet-5', usage: { input_tokens: 1, output_tokens: 1 } },
    }) + '\n');
    const sub = path.join(base, 't', 'subagents');
    fs.mkdirSync(path.join(sub, 'workflows', 'run1'), { recursive: true });
    fs.mkdirSync(path.join(base, 't', 'workflows'), { recursive: true });
    fs.writeFileSync(path.join(sub, 'agent-aaaa.jsonl'), [
        line('a1', 1500, 'claude-opus-5', { input_tokens: 100, output_tokens: 200,
            cache_creation: { ephemeral_5m_input_tokens: 10, ephemeral_1h_input_tokens: 5 } }),
        line('a2', 1600, 'claude-opus-5', { input_tokens: 1, output_tokens: 1 }),
    ].join(''));
    fs.writeFileSync(path.join(sub, 'agent-aaaa.meta.json'), JSON.stringify({ agentType: 'fankeel:fankeel-implementer' }));
    fs.writeFileSync(path.join(sub, 'agent-bbbb.jsonl'), line('b1', 3500, 'claude-opus-5', { input_tokens: 10, output_tokens: 10 }));
    fs.writeFileSync(path.join(sub, 'agent-bbbb.meta.json'), JSON.stringify({ agentType: 'implementer' }));
    fs.writeFileSync(path.join(sub, 'agent-cccc.jsonl'), line('c1', 3600, 'claude-opus-5', { input_tokens: 1, output_tokens: 1 }));
    fs.writeFileSync(path.join(sub, 'workflows', 'run1', 'agent-dddd.jsonl'),
        line('d1', 3700, 'claude-sonnet-5', { input_tokens: 1000, output_tokens: 1000 }));
    fs.writeFileSync(path.join(base, 't', 'workflows', 'run1.json'), JSON.stringify({
        runId: 'run1', workflowName: 'w',
        workflowProgress: [{ type: 'workflow_agent', agentId: 'dddd', agentType: 'fankeel-reviewer', model: 'sonnet' }],
    }));
    return { base, transcript };
}

test('each stage bucket carries the cost of every agent type that ran in it', () => {
    const { transcript } = session();
    const out = usage.agentsOf(transcript, { stages: WINDOWS });
    const survey = out.stages.survey;
    assert.deepEqual(Object.keys(survey.types), ['implementer'], 'fankeel:fankeel-implementer is normalised by agentTypeKey');
    assert.equal(survey.types.implementer.n, 1);
    assert.deepEqual(survey.types.implementer.models,
        { 'claude-opus-5': { input: 101, output: 201, cacheRead: 0, cacheWrite: 15 } },
        'cacheWrite is the 5m and 1h writes summed');
    close(survey.types.implementer.usd, costOf(survey.models).usd);

    const build = out.stages.build;
    assert.deepEqual(Object.keys(build.types).sort(), ['implementer', 'reviewer', 'unknown'],
        'a workflow agent reads its type off the run file; no meta at all is unknown');
    assert.equal(build.types.implementer.n, 1);
    const sum = Object.values(build.types).reduce((n, t) => n + t.usd, 0);
    close(sum, costOf(build.models).usd);
});

test('each stage bucket lists its dispatches dearest first', () => {
    const { transcript } = session();
    const out = usage.agentsOf(transcript, { stages: WINDOWS });
    assert.deepEqual(out.stages.build.dispatches.map((d) => d.type), ['reviewer', 'implementer', 'unknown']);
    const [first] = out.stages.build.dispatches;
    assert.equal(first.model, 'claude-sonnet-5');
    assert.equal(first.ms, 0, 'a one-line agent spans no time');
    const [only] = out.stages.survey.dispatches;
    assert.deepEqual(Object.keys(only).sort(), ['model', 'ms', 'type', 'usd']);
    assert.equal(only.type, 'implementer');
    assert.equal(only.ms, 100);
    close(only.usd, out.stages.survey.types.implementer.usd);
});

test('dispatches stop at DISPATCH_CAP while types still count every agent', () => {
    const base = tmp('fankeel-spend-types-');
    const transcript = path.join(base, 't.jsonl');
    fs.writeFileSync(transcript, '');
    const sub = path.join(base, 't', 'subagents');
    fs.mkdirSync(sub, { recursive: true });
    const many = usage.DISPATCH_CAP + 1;
    for (let i = 0; i < many; i++) {
        const id = (0x100 + i).toString(16);
        fs.writeFileSync(path.join(sub, 'agent-' + id + '.jsonl'),
            line('r' + id, 3500 + i, 'claude-opus-5', { input_tokens: 10 + i, output_tokens: 1 }));
        fs.writeFileSync(path.join(sub, 'agent-' + id + '.meta.json'), JSON.stringify({ agentType: 'fankeel-implementer' }));
    }
    const build = usage.agentsOf(transcript, { stages: WINDOWS }).stages.build;
    assert.equal(usage.DISPATCH_CAP, 40);
    assert.equal(build.dispatches.length, 40);
    assert.equal(build.types.implementer.n, many);
    for (let i = 1; i < build.dispatches.length; i++) {
        assert.ok(build.dispatches[i - 1].usd >= build.dispatches[i].usd, 'sorted by usd, largest first');
    }
});

test('without stage windows agentsOf keeps the shape it always had', () => {
    const { transcript } = session();
    const out = usage.agentsOf(transcript);
    assert.deepEqual(Object.keys(out).sort(), ['agents', 'models', 'requests', 'wallMs']);
});

test('an agent spanning two stage windows is a row in each, priced by its own share', () => {
    const base = tmp('fankeel-spend-types-');
    const transcript = path.join(base, 't.jsonl');
    fs.writeFileSync(transcript, '');
    const sub = path.join(base, 't', 'subagents');
    fs.mkdirSync(sub, { recursive: true });
    fs.writeFileSync(path.join(sub, 'agent-eeee.jsonl'), [
        line('e1', 2000, 'claude-opus-5', { input_tokens: 100, output_tokens: 10 }),
        line('e2', 4000, 'claude-opus-5', { input_tokens: 5000, output_tokens: 3000 }),
    ].join(''));
    fs.writeFileSync(path.join(sub, 'agent-eeee.meta.json'), JSON.stringify({ agentType: 'fankeel-implementer' }));
    const { stages } = usage.agentsOf(transcript, { stages: WINDOWS });
    for (const name of ['survey', 'build']) {
        const s = stages[name];
        assert.equal(s.dispatches.length, 1, name + ' has its own row');
        assert.equal(s.types.implementer.n, 1);
        close(s.dispatches[0].usd, costOf(s.models).usd);
        const types = Object.values(s.types).reduce((n, t) => n + t.usd, 0);
        const dispatches = s.dispatches.reduce((n, d) => n + d.usd, 0);
        close(dispatches, types);
    }
    assert.ok(stages.survey.dispatches[0].usd < stages.build.dispatches[0].usd, 'the two shares differ');
});

test('leave writes types and dispatches into spend and keeps every older field', () => {
    const { base, transcript } = session();
    const cfg = path.join(base, 'cfg');
    const root = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(root);
    registry.writeSession(root, SID, { task: 'types', stage: 'build', route: ['survey', 'build'], active: true,
        claims: [], started: new Date().toISOString(), updated: new Date().toISOString(), configDir: cfg,
        clock: { survey: [1000, 2000], build: [3000, 4000] } });
    const out = runLeave({ session_id: SID, transcript_path: transcript, cwd: root, reason: 'clear', hook_event_name: 'SessionEnd' }, cfg);
    assert.equal(out, '', 'a SessionEnd hook says nothing');
    const d = registry.readSession(root, SID);

    const build = d.spend.build.subagents;
    assert.deepEqual(Object.keys(build.types).sort(), ['implementer', 'reviewer', 'unknown']);
    assert.deepEqual(build.dispatches.map((x) => x.type), ['reviewer', 'implementer', 'unknown']);
    assert.equal(build.requests, 3, 'requests and models are what they were');
    assert.deepEqual(d.spend.survey.subagents.models,
        { 'claude-opus-5': { input: 101, output: 201, cacheRead: 0, cacheWrite5m: 10, cacheWrite1h: 5 } });
    const sum = Object.values(build.types).reduce((n, t) => n + t.usd, 0);
    close(sum, costOf(build.models).usd);
    const survey = d.spend.survey.subagents;
    assert.deepEqual(Object.keys(survey.types), ['implementer'], 'survey keeps its own types, not those of build');
    assert.equal(survey.types.implementer.n, 1);
    assert.equal(survey.dispatches.length, 1);

    assert.ok(registry.spendOf(d, 'build'), 'spendOf still finds the stage');
    assert.equal(d.usage.subagents.stages, undefined, 'the buckets are still cleared from usage');
});

// Called directly rather than through the hook: JSON.stringify drops a key set
// to undefined, so the file text cannot tell an absent `types` from a guard
// that wrote `types: undefined`.
test('stageSpend gives a parent-only stage no subagents and an old-shape bucket no types or dispatches', () => {
    const models = { 'claude-opus-5': { input: 1, output: 1, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 } };
    const spend = stageSpend({
        stages: { plan: { requests: 2, models }, build: { requests: 1, models } },
        subagents: { stages: { build: { requests: 4, models } } },
    }, {});
    assert.equal('subagents' in spend.plan, false, 'no agents ran in plan');
    assert.deepEqual(Object.keys(spend.build.subagents).sort(), ['models', 'requests'],
        'a bucket written before spend-types carries neither key');
    assert.equal(spend.build.subagents.requests, 4);
    assert.equal(spend.build.subagents.models, models);
});
