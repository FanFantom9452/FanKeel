'use strict';

// cache-3 (task-20261118T155556 design): a stage agent that would wait on its
// own subagents hands the batch to the controller as an items file instead;
// fanoutOf reads the `fanout:` line back the way workflowOf reads `workflow:`.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { main } = require('../scripts/fanout.js');
const { dirFor, fanoutOf, workflowOf } = require('../lib/handoff.js');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const READER = 'fankeel:fankeel-reader';
const SID = 'aaaaaaaa-0000-4000-8000-0000000000c3';
const items = (n) => Array.from({ length: n }, (_, i) => ({ label: 'r' + (i + 1), prompt: 'read ' + (i + 1), agentType: READER, model: 'sonnet' }));

function registryRoot() {
    const root = tmp('fankeel-fanout-agents-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    const data = { task: 't', stage: 'survey', active: true, started: '2026-11-16T04:57:31.000Z', updated: new Date().toISOString() };
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify(data));
    return { root, dir: dirFor(registry.resolveRoot(root), data) };
}

test('write --agents puts the items beside the task\'s handoffs as JSON, numbers them, and prints the fanout line', () => {
    const { root, dir } = registryRoot();
    const args = ['write', '--agents', '--session', SID, '--stage', 'survey', '--items', '-', '--root', root];
    const one = main(args, () => JSON.stringify(items(2)));
    const two = main(args, () => JSON.stringify(items(3)));
    assert.deepEqual([one.code, two.code], [0, 0]);
    assert.equal(one.text, 'fanout: ' + dir + '/fanout-survey-1.json');
    assert.equal(two.text, 'fanout: ' + dir + '/fanout-survey-2.json');
    assert.deepEqual(JSON.parse(fs.readFileSync(dir + '/fanout-survey-1.json', 'utf8')), items(2));
    assert.equal(fs.existsSync(dir + '/workflow-survey-1.js'), false, 'no Workflow script is written');
});

test('write --agents refuses bad JSON, no items and an item with no model, writing nothing', () => {
    const { root, dir } = registryRoot();
    const base = ['write', '--agents', '--session', SID, '--stage', 'survey', '--items', '-', '--root', root];
    assert.equal(main(base, () => 'not json').code, 2);
    assert.equal(main(base, () => '[]').code, 2);
    const noModel = main(base, () => JSON.stringify([{ label: 'a', prompt: 'p', agentType: READER }]));
    assert.equal(noModel.code, 2);
    assert.match(noModel.text, /no model/);
    assert.equal(fs.existsSync(dir), false);
});

test('without --agents, --inflight is still required', () => {
    const { root } = registryRoot();
    const out = main(['write', '--session', SID, '--stage', 'survey', '--items', '-', '--root', root], () => JSON.stringify(items(1)));
    assert.equal(out.code, 2);
    assert.match(out.text, /--inflight is required/);
});

test('fanoutOf reads the last fanout line outside a fence, and workflowOf does not take it', () => {
    const file = path.join(tmp('fankeel-fanout-of-'), 'survey.md');
    fs.writeFileSync(file, 'report\n\nfanout: /r/a.json\n\n```\nfanout: /r/quoted.json\n```\n\nfanout: /r/b.json\n');
    assert.equal(fanoutOf(file), '/r/b.json');
    assert.equal(workflowOf(file), null);
    fs.writeFileSync(file, 'report\n\n```\nfanout: /r/quoted.json\n```\n');
    assert.equal(fanoutOf(file), null);
    assert.equal(fanoutOf(file + '.missing'), null);
});
