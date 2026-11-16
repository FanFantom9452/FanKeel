'use strict';

// dispatch.workflow: a survey, verify or audit brain's report carrying
// `workflow:` is handed to the controller once. The SendMessage that brings
// the run's result back re-marks the brain (hooks/brief.js), so a report no
// newer than that mark is the one already handed over, even when an earlier
// gate's answer file is older than both.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const awaitCli = require('../scripts/await.js');
const { handoffPath, answerPath } = require('../lib/handoff.js');
const tmp = require('./tmp.js');

const SID = 'aaaaaaaa-0000-4000-8000-000000000032';
const SCRIPT = '/x/workflow-survey-1.js';

function at(file, ms, text) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text || 'x\n');
    fs.utimesSync(file, ms / 1000, ms / 1000);
}

function fixture(markAt, reportAt) {
    const root = tmp('fankeel-await-fanout-');
    const data = { active: true, stage: 'survey', started: '2026-11-16T04:57:31.000Z', moves: [['survey', 1]],
        inflight: { stage: 'survey', at: markAt, agentId: 's1', group: 1 } };
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify(data));
    const config = tmp('fankeel-await-fanout-config-');
    at(path.join(config, 'projects', 'F--x', SID + '.jsonl'), Date.now());
    at(path.join(config, 'projects', 'F--x', SID, 'subagents', 'agent-s1.jsonl'), Date.now());
    at(answerPath(root, data, 'survey'), markAt - 60e3);
    at(handoffPath(root, data, 'survey'), reportAt, 'reading out\n\nworkflow: ' + SCRIPT + '\n');
    return { root, env: { CLAUDE_CONFIG_DIR: config } };
}

test('a workflow report newer than the brain\'s mark is handed over as the workflow line', async () => {
    const now = Date.now();
    const f = fixture(now - 120e3, now - 60e3);
    const out = await awaitCli.main(['--session', SID, '--root', f.root, '--timeout', '0.5'], f.env);
    assert.ok(out.text.includes('workflow ' + SCRIPT + ' — open it with'), out.text);
});

test('the same report, older than the mark the result\'s SendMessage set, is not handed over twice', async () => {
    const now = Date.now();
    const f = fixture(now - 30e3, now - 60e3);
    const out = await awaitCli.main(['--session', SID, '--root', f.root, '--timeout', '0.5'], f.env);
    assert.ok(!out.text.includes('workflow ' + SCRIPT), out.text);
    assert.match(out.text, /timeout/);
});
