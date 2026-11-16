'use strict';

// dispatch.workflow: on, the survey, verify and audit stage agents and the
// judge pipe their fan-out to scripts/fanout.js; off or unset, every brief is
// the one it was before the key existed.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { renderBrief } = require('../lib/render.js');
const profile = require('../lib/profile.js');
const tmp = require('./tmp.js');

const NOW = Date.parse('2026-11-16T12:00:00.000Z');
const BUILTIN = Object.fromEntries(Object.entries(profile.KEYS).map(([k, v]) => [k, v.builtin]));
const ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
const SID = 'aaaaaaaa-0000-4000-8000-000000000041';
const ROOT = tmp('fankeel-render-fanout-');
fs.mkdirSync(path.join(ROOT, '.fankeel', 'sessions'), { recursive: true });

const mine = (stage) => ({
    sessionId: SID,
    data: { task: 't', claims: [], stage, class: 'bounded', route: ROUTE, active: true,
        started: new Date(NOW - 3600e3).toISOString(), updated: new Date(NOW - 60e3).toISOString() },
});
// `over` may set a key to undefined, which deletes it: the unset case.
const brief = (stage, agentType, over) => {
    const values = Object.assign({}, BUILTIN, { 'stage.agents': [stage] }, over);
    for (const k of Object.keys(values)) if (values[k] === undefined) delete values[k];
    return renderBrief({ mine: mine(stage), agentType, root: ROOT, profile: { values } });
};
const BRAIN = 'fankeel:fankeel-brain';
const JUDGE = 'fankeel:fankeel-judge';
const AGENT_TAIL = 'with the Agent tool, at most 8 in one response (profile `dispatch.inflight`), a `description` being its title only (hooks/title.js adds the prefix), and open every path:line one cites before you keep it: this replaces "one workflow" below.';
const JUDGE_INFLIGHT = '  - inflight: 8 — the most fankeel:fankeel-reader you send in one response (profile dispatch.inflight); unlimited means no cap.';
const command = (stage, cap) => 'scripts/fanout.js write --session ' + SID + ' --stage ' + stage + ' --inflight ' + cap + ' --items -';

test('dispatch.workflow is a boolean key, builtin false, read back as a boolean', () => {
    assert.deepEqual(profile.KEYS['dispatch.workflow'].values, ['true', 'false']);
    assert.equal(profile.KEYS['dispatch.workflow'].builtin, 'false');
    assert.equal(profile.parseValue('dispatch.workflow', 'true').value, true);
    const { values } = profile.read(tmp('fankeel-render-fanout-p-'), tmp('fankeel-render-fanout-cfg-'));
    assert.equal(values['dispatch.workflow'], false);
    assert.ok('dispatch.workflow' in profile.WIZARD_KEYS);
});

test('off or unset, the survey, verify, audit and build briefs and the judge brief are the same and carry the Agent line', () => {
    for (const stage of ['survey', 'verify', 'audit', 'build']) {
        const unset = brief(stage, BRAIN, { 'dispatch.workflow': undefined });
        assert.equal(brief(stage, BRAIN, { 'dispatch.workflow': false }), unset, stage);
        assert.equal(brief(stage, BRAIN, {}), unset, stage + ': the builtin string false');
        assert.ok(unset.includes('  - You cannot run Workflow. Dispatch '), stage);
        assert.ok(unset.includes(AGENT_TAIL), stage);
        assert.ok(!unset.includes('scripts/fanout.js'), stage);
    }
    const judge = brief('design', JUDGE, { 'dispatch.workflow': undefined });
    assert.equal(brief('design', JUDGE, { 'dispatch.workflow': false }), judge);
    assert.ok(judge.includes(JUDGE_INFLIGHT));
    assert.ok(!judge.includes('workflow: on'));
});

test('on, survey, verify and audit stage agents pipe their fan-out to fanout.js at the profile\'s cap; build does not', () => {
    for (const stage of ['survey', 'verify', 'audit']) {
        const on = brief(stage, BRAIN, { 'dispatch.workflow': true });
        assert.ok(on.includes(command(stage, 8)), stage);
        assert.ok(!on.includes('  - You cannot run Workflow. Dispatch '), stage);
        assert.ok(on.includes('`Workflow returned:`'), stage);
        assert.ok(on.includes(AGENT_TAIL), stage + ': a fixer or a single dispatch still goes by Agent');
    }
    assert.ok(brief('survey', BRAIN, { 'dispatch.workflow': true, 'dispatch.inflight': 'unlimited' }).includes(command('survey', 'unlimited')));
    const build = brief('build', BRAIN, { 'dispatch.workflow': true });
    assert.ok(!build.includes('scripts/fanout.js'));
    assert.ok(build.includes('  - You cannot run Workflow. Dispatch '));
});

test('on, the judge brief carries workflow: on with the ask command', () => {
    const judge = brief('design', JUDGE, { 'dispatch.workflow': true });
    assert.ok(judge.includes(JUDGE_INFLIGHT));
    assert.ok(judge.includes('  - workflow: on — '));
    assert.ok(judge.includes(command('ask', 8)));
    assert.ok(judge.includes('not a second question'));
});
