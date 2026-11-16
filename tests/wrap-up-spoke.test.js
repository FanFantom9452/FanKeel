'use strict';
// docs/90-agent/judgements/2026-11-16-handover-profile-priority.md §5 item 8:
// after the plan-gate handover a user who has spoken since (spokeAt, written
// by hooks/inject.js:414) is not "away" — but handoverAt still holds, so the
// refusal says the handover is in force and the (Recommended) option is
// taken. With no later spokeAt the wording stays the one
// tests/wrap-up-away.test.js and tests/away-stops.test.js pin. The injected
// pre-answer and away rules say land's merge follows land.integration.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const SID = 'aaaaaaaa-0000-4000-8000-0000000000f8';
const AT = '2026-11-13T03:00:00.000Z';
const PRE = { answers: { build: 'Recommended', verify: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 };
const LATER = Date.parse(AT) + 60 * 1000;
const EARLIER = Date.parse(AT) - 60 * 1000;
const DECISION = { recap: 'done', ask: 'Which fix first?', actions: [{ label: 'Fix 1' }] };
const ROUTE = ['plan', 'build', 'verify', 'land'];

function seed(over) {
    const root = tmp('fankeel-wrap-up-spoke-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify(Object.assign({
        task: 't', claims: [], stage: 'build', route: ROUTE, active: true,
        started: '2026-10-23T00:00:00.000Z', updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
    }, over)) + '\n');
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey' }));
    return root;
}

function hook(file, root, tool, input) {
    const out = execFileSync(process.execPath, [path.join(__dirname, '..', 'hooks', file)], {
        input: JSON.stringify({ session_id: SID, cwd: root, hook_event_name: 'PreToolUse', tool_name: tool, tool_input: input }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-') }),
    }).trim();
    return out ? JSON.parse(out).hookSpecificOutput : null;
}
const wrapUp = (root) => hook('wrap-up.js', root, 'mcp__ccd_turn__wrap_up', DECISION);
const ask = (root) => hook('gate.js', root, 'AskUserQuestion', {
    questions: [{ question: '用哪個 port？', header: 'port', multiSelect: false, options: [{ label: '3000', description: 'd' }, { label: '8080', description: 'd' }] }],
});

test('wrap-up: a user who spoke after the handover is not called away; the handover is in force', () => {
    const out = wrapUp(seed({ handoverAt: AT, preanswer: PRE, spokeAt: LATER }));
    assert.equal(out.permissionDecision, 'deny');
    const reason = out.permissionDecisionReason;
    assert.doesNotMatch(reason, /The user is away/);
    assert.match(reason, /The plan-gate handover is in force — the user has spoken since, and only a new task or `task\.js down` lifts it/);
    assert.match(reason, /\(Recommended\)/);
    assert.match(reason, /note "later: <the question> → <the option taken>" --session aaaaaaaa-0000-4000-8000-0000000000f8/);
    assert.doesNotMatch(reason, /Put the question to the user/);
});

test('wrap-up: a spokeAt from before the handover keeps the away wording', () => {
    const out = wrapUp(seed({ handoverAt: AT, preanswer: PRE, spokeAt: EARLIER }));
    assert.match(out.permissionDecisionReason, /The user is away \(the plan-gate handover\), so do not ask them/);
});

test('gate: a question refused after the user spoke says the handover is in force, not that they are away', () => {
    const out = ask(seed({ handoverAt: AT, preanswer: PRE, spokeAt: LATER }));
    assert.equal(out.permissionDecision, 'deny');
    const reason = out.permissionDecisionReason;
    assert.doesNotMatch(reason, /the user is away/);
    assert.match(reason, /^fankeel: the plan-gate handover is in force — the user has spoken since, and only a new task or `task\.js down` lifts it — so this question is not asked\. /);
    assert.match(reason, /note "later: /);
});

test('gate: with no later spokeAt the refusal is the away one', () => {
    const out = ask(seed({ handoverAt: AT, preanswer: PRE, spokeAt: EARLIER }));
    assert.match(out.permissionDecisionReason, /the user is away \(the plan-gate handover\), so this question is not asked/);
});

test('the pre-answer and away rules say land\'s merge follows land.integration', () => {
    const { preanswerRule, awayRule } = require('../lib/stages.js');
    const hold = preanswerRule({ stage: 'build', route: ROUTE, preanswer: { answers: { build: 'Recommended' } } });
    assert.doesNotMatch(hold, /Git push, deletions, land's merge/);
    assert.match(hold, /Land's merge follows the profile's `land\.integration`: `merge` lets `land\.js merge` and `git merge main` into the branch run at land/);
    assert.match(hold, /this task's own `land\.js clean --session <id>` once it proves the merge is in main/);
    assert.match(hold, /after the plan-gate handover or `task\.js away` they are denied and queued for the 收工清單/);
    const away = awayRule('task.js', 's1');
    assert.match(away, /merge \(except `land\.js merge` and `git merge main` at land under `land\.integration: merge`\)/);
    assert.match(away, /denied and queued/);
});
