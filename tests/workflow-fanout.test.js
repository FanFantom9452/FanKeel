'use strict';

// dispatch.workflow: a stage agent or a judge has no Workflow tool, so its
// fan-out is written as a script the controller opens. The script is run here
// the way the host runs it (top-level await and return, `agent` and `log` in
// scope) minus the meta line, which the host reads as a literal.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const { fanoutScript, fanRun } = require('../lib/workflow-fanout.js');
const { main } = require('../scripts/fanout.js');
const { dirFor, workflowOf } = require('../lib/handoff.js');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const READER = 'fankeel:fankeel-reader';
const SID = 'aaaaaaaa-0000-4000-8000-000000000031';
const items = (n) => Array.from({ length: n }, (_, i) => ({ label: 'r' + (i + 1), prompt: 'read ' + (i + 1), agentType: READER, model: 'sonnet' }));

async function run(script, fail) {
    let live = 0;
    let max = 0;
    let batches = 0;
    const logged = [];
    const agent = async (prompt, opts) => {
        if (live === 0) batches++;
        live++;
        max = Math.max(max, live);
        await new Promise((r) => setTimeout(r, 5));
        live--;
        if (fail && fail.includes(opts.label)) throw new Error('agent died');
        return 'done ' + prompt + ' on ' + opts.model;
    };
    const body = script.split('\n').slice(1).join('\n');
    const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
    const result = await new AsyncFunction('agent', 'log', body)(agent, (s) => logged.push(s));
    return { result, max, batches, logged };
}

test('seven readers at inflight 3 go in three batches, never more than three at once, in order', async () => {
    const r = await run(fanoutScript(items(7), { name: 'n', description: 'd', inflight: 3 }));
    assert.equal(r.max, 3);
    assert.equal(r.batches, 3);
    assert.deepEqual(r.result.map((x) => x.label), ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7']);
    assert.equal(r.result[6].result, 'done read 7 on sonnet');
});

test('unlimited sends every reader in one batch', async () => {
    const r = await run(fanoutScript(items(7), { inflight: 'unlimited' }));
    assert.equal(r.batches, 1);
    assert.equal(r.max, 7);
});

test('a reader that dies is a null result, and the script says which', async () => {
    const r = await run(fanoutScript(items(4), { inflight: 2 }), ['r3']);
    assert.equal(r.result.length, 4);
    assert.equal(r.result[2].result, null);
    assert.deepEqual(r.logged, ['no result from: r3']);
});

test('an item with no model is refused: a Workflow agent that names none inherits the session\'s', () => {
    const list = items(2);
    delete list[1].model;
    assert.throws(() => fanoutScript(list, { inflight: 3 }), /no model[^\n]*r2/);
    assert.throws(() => fanoutScript(items(2), { inflight: 0 }), /inflight/);
    assert.throws(() => fanoutScript([], { inflight: 3 }), /no items/);
});

test('the meta line is a JSON literal and the rest parses as an async function body', () => {
    const script = fanoutScript(items(2), { name: 'fankeel-survey-fanout-1', description: 'survey fan-out: 2 agents', inflight: 8 });
    const first = script.split('\n')[0];
    assert.match(first, /^export const meta = \{.*\};$/);
    const meta = JSON.parse(first.slice('export const meta = '.length, -1));
    assert.equal(meta.name, 'fankeel-survey-fanout-1');
    assert.deepEqual(meta.phases, [{ title: 'Read' }]);
    assert.ok(script.includes(fanRun.toString()));
    const file = path.join(tmp('fankeel-fanout-check-'), 'body.js');
    fs.writeFileSync(file, '(async function (agent, log) {\n' + script.split('\n').slice(1).join('\n') + '\n});\n');
    execFileSync(process.execPath, ['--check', file]);
});

function registryRoot() {
    const root = tmp('fankeel-fanout-cli-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    const data = { task: 't', stage: 'survey', active: true, started: '2026-11-16T04:57:31.000Z', updated: new Date().toISOString() };
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify(data));
    return { root, dir: dirFor(registry.resolveRoot(root), data) };
}

test('write puts the script beside the task\'s handoffs, numbers it, and prints the line a report carries', () => {
    const { root, dir } = registryRoot();
    const args = ['write', '--session', SID, '--stage', 'survey', '--inflight', '2', '--items', '-', '--root', root];
    const one = main(args, () => JSON.stringify(items(3)));
    const two = main(args, () => JSON.stringify(items(3)));
    assert.deepEqual([one.code, two.code], [0, 0]);
    assert.equal(one.text, 'workflow: ' + dir + '/workflow-survey-1.js');
    assert.equal(two.text, 'workflow: ' + dir + '/workflow-survey-2.js');
    assert.match(fs.readFileSync(dir + '/workflow-survey-1.js', 'utf8'), /^export const meta = /);
    const report = path.join(dir, 'survey.md');
    fs.writeFileSync(report, 'reading out\n\n' + one.text + '\n');
    assert.equal(workflowOf(report), dir + '/workflow-survey-1.js');
});

test('write refuses a missing flag, bad JSON and an item with no model, writing nothing', () => {
    const { root, dir } = registryRoot();
    const base = ['write', '--session', SID, '--stage', 'survey', '--items', '-', '--root', root];
    assert.equal(main(base, () => '[]').code, 2);
    const capped = base.concat(['--inflight', '3']);
    assert.equal(main(capped, () => 'not json').code, 2);
    const noModel = main(capped, () => JSON.stringify([{ label: 'a', prompt: 'p', agentType: READER }]));
    assert.equal(noModel.code, 2);
    assert.match(noModel.text, /no model/);
    assert.equal(fs.existsSync(dir), false);
});
