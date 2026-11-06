'use strict';

// gate-27: a researcher that wrote its source table into survey.md erased the
// survey report and its gate. Only a stage brain writes the stage's handoff file.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const mkTmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'guard.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000027';
const STARTED = '2026-09-29T13:50:57.123Z';
const OWN = 'task-20260929T135057';

function seed(root, stage) {
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify({ task: 't', stage, active: true, started: STARTED, updated: STARTED }) + '\n');
}

function run(root, payload) {
    return execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify(payload),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: mkTmp('fankeel-handoff-cfg-') }),
    });
}

const write = (root, name, agentType, agentId, tool = 'Write') => {
    const payload = { session_id: MINE, cwd: root, agent_type: agentType, tool_name: tool, tool_input: { file_path: path.join(root, '.fankeel', 'build', OWN, name), content: 'x' } };
    if (agentId) payload.agent_id = agentId;
    return payload;
};
const decisionOf = (out) => JSON.parse(out).hookSpecificOutput.permissionDecision;
const reasonOf = (out) => JSON.parse(out).hookSpecificOutput.permissionDecisionReason;

test('a researcher, reader or fixer writing the current stage handoff file is denied', () => {
    const root = mkTmp('fankeel-handoff-');
    seed(root, 'survey');
    for (const [type, tool] of [['fankeel:fankeel-researcher', 'Write'], ['fankeel:fankeel-reader', 'Write'], ['fankeel:fankeel-fixer', 'Edit']])
        for (const name of ['survey.md', 'survey-2.md', 'survey-g2.md', 'survey-2-g2.md'])
            assert.equal(decisionOf(run(root, write(root, name, type, 'a1', tool))), 'deny', type + ' ' + name);
});

test('the denial names the file and the stage', () => {
    const root = mkTmp('fankeel-handoff-');
    seed(root, 'build');
    const out = run(root, write(root, 'build-g1.md', 'fankeel:fankeel-fixer', 'a1'));
    assert.match(reasonOf(out), /build-g1\.md/);
    assert.match(reasonOf(out), /build stage/);
});

test('a brain, the main thread, another stage\'s file and a non-handoff file are let through', () => {
    const root = mkTmp('fankeel-handoff-');
    seed(root, 'survey');
    assert.equal(run(root, write(root, 'survey.md', 'fankeel:fankeel-brain', 'b1')), '');
    assert.equal(run(root, write(root, 'survey.md', 'fankeel:fankeel-researcher', null)), '');
    assert.equal(run(root, write(root, 'plan.md', 'fankeel:fankeel-researcher', 'a1')), '');
    assert.equal(run(root, write(root, 'survey-sources.md', 'fankeel:fankeel-researcher', 'a1')), '');
    assert.equal(run(root, write(root, 'context.md', 'fankeel:fankeel-reader', 'a1')), '');
});
