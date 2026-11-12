'use strict';

// away-12: the controller's wrap_up was told to use AskUserQuestion after the
// plan-gate handover. While the user is away on purpose — the handover, or
// `task.js away` with its pre-answers — hooks/wrap-up.js still refuses the
// next-step box's decision, but says take the (Recommended) option and put
// it on the 收工清單 instead of asking. 要離開 alone, and a user who is
// here, still get AskUserQuestion (tests/wrap-up.test.js).

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const intercepts = require('../lib/intercepts.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'wrap-up.js');
const SESSION = 'aaaaaaaa-0000-4000-8000-0000000000e6';
const TOOL = 'mcp__ccd_turn__wrap_up';
const AT = '2026-11-13T03:00:00.000Z';
const PRE = { answers: { build: 'Recommended', verify: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 };
const DECISION = { recap: 'done', ask: 'Which fix first?', actions: [{ label: 'Fix 1' }] };

function project(over) {
  const root = tmp('fankeel-wrap-up-away-');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SESSION + '.json'), JSON.stringify(Object.assign({
    task: 't', claims: [], stage: 'build', route: ['plan', 'build', 'verify', 'land'], active: true,
    started: '2026-10-23T00:00:00.000Z', updated: new Date().toISOString(),
  }, over)));
  return root;
}

function call(root, input) {
  const out = execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: SESSION, cwd: root, hook_event_name: 'PreToolUse', tool_name: TOOL, tool_input: input }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-') }),
  }).trim();
  return out ? JSON.parse(out).hookSpecificOutput : null;
}

test('after the handover the refusal takes the recommended option and defers it to the 收工清單', () => {
  const root = project({ handoverAt: AT, preanswer: PRE });
  const out = call(root, DECISION);
  assert.equal(out.permissionDecision, 'deny');
  const reason = out.permissionDecisionReason;
  assert.match(reason, /^fankeel: the next-step box/);
  assert.match(reason, /The user is away \(the plan-gate handover\), so do not ask them/);
  assert.match(reason, /\(Recommended\)/);
  assert.match(reason, /note "later: <the question> → <the option taken>" --session aaaaaaaa-0000-4000-8000-0000000000e6/);
  assert.match(reason, /收工清單/);
  assert.doesNotMatch(reason, /Put the question to the user/);
  const rows = intercepts.read(root, new Date().toISOString().slice(0, 10));
  assert.deepEqual([rows[0].rule, rows[0].decision], ['away-wrap-up', 'deny']);
});

test('under task.js away with pre-answers the refusal names it and does not ask either', () => {
  const out = call(project({ leavingAt: Date.now() - 1000, preanswer: PRE }), { recap: 'done', actions: [{ action: 'commit' }] });
  assert.equal(out.permissionDecision, 'deny');
  assert.match(out.permissionDecisionReason, /The user is away \(`task\.js away`\)/);
  assert.doesNotMatch(out.permissionDecisionReason, /Put the question to the user/);
});

test('要離開 alone, with no pre-answer, still sends the question to AskUserQuestion', () => {
  const out = call(project({ leavingAt: Date.now() - 1000 }), DECISION);
  assert.equal(out.permissionDecision, 'deny');
  assert.match(out.permissionDecisionReason, /Put the question to the user with AskUserQuestion/);
});

test('a recap alone still passes after the handover', () => {
  assert.equal(call(project({ handoverAt: AT, preanswer: PRE }), { recap: 'done, nothing pending' }), null);
});
