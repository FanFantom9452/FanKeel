#!/usr/bin/env node
'use strict';

// PreToolUse on the desktop app's next-step box, mcp__ccd_turn__wrap_up.
// Its `ask` and `actions` put a decision to the user inside the app's own
// card, which the station gate never sees and which does not mark the session
// as waiting (docs/90-agent/todo/station-48.md). While a fankeel task is
// active a call that carries either is refused, and AskUserQuestion — the tool
// hooks/gate.js watches — is asked for instead. A recap alone passes: the box
// keeps its job of closing a turn. After the plan-gate handover or `task.js away`
// the refusal says take the (Recommended) option and note it for the 收工清單 instead (away-12).
//
// "ask" as a permissionDecision would raise the host's tool-permission prompt,
// which is neither the station gate nor a question; a refusal is what sends
// the session to the right tool.
//
// Same rules as every hook here: exit 0 on every path, and nothing at all for
// a session that owns no active task.

const path = require('node:path');
const registry = require('../lib/registry.js');
const { run, parse, refuse } = require('../lib/hook.js');
const { awayInForce } = require('../lib/guard.js');

const HEAD = 'fankeel: the next-step box is for a recap, not a decision — its ask and buttons never reach the station gate, and the sidebar does not show the session as waiting. ';

// away-12: after the plan-gate handover, or `task.js away` with this task's
// pre-answers, nobody is there to answer AskUserQuestion either — sending
// the controller there was a stop that waits on nobody. Then the refusal
// says take the recommended option and put it on the 收工清單. 要離開 alone
// (leavingAt, no pre-answer) is not it: hooks/gate.js holds that question.
const TASK_SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js').replace(/\\/g, '/');
function awayWhy(mine) {
    if (registry.handedOver(mine)) return 'the plan-gate handover';
    if (awayInForce(mine)) return '`task.js away`';
    return null;
}

// handover-profile-priority §5 item 8: a user who spoke after the handover
// (spokeAt, hooks/inject.js) is not away, yet handoverAt still holds — only a
// new task or `task.js down` clears it (docs/03-decisions/2026-11-11-plan-handover.md)
// — so the words change and the rule does not.
function spokeSinceHandover(mine) {
    const at = Date.parse(mine && mine.handoverAt);
    return Number.isFinite(at) && Number.isFinite(mine.spokeAt) && mine.spokeAt > at;
}

function asksDecision(input) {
    if (!input || typeof input !== 'object') return false;
    if (typeof input.ask === 'string' && input.ask.trim() !== '') return true;
    return Array.isArray(input.actions) && input.actions.length > 0;
}

function main(raw) {
    const payload = parse(raw);
    if (!payload) return;
    const root = registry.rootFor(payload);
    const mine = registry.readSession(root, payload.session_id);
    if (!mine || mine.active !== true) return;
    if (!asksDecision(payload.tool_input)) return;
    let why = null;
    try { why = awayWhy(mine); } catch (e) { /* housekeeping: refused as when the user is here */ }
    if (why) {
        const lead = why === 'the plan-gate handover' && spokeSinceHandover(mine)
            ? 'The plan-gate handover is in force — the user has spoken since, and only a new task or `task.js down` lifts it — so do not ask with AskUserQuestion or anywhere else: '
            : 'The user is away (' + why + '), so do not ask them, with AskUserQuestion or anywhere else: ';
        refuse(HEAD + lead + 'take the option you would recommend — the one you would mark (Recommended) — run `node ' + TASK_SCRIPT
            + ' note "later: <the question> → <the option taken>" --session ' + payload.session_id
            + '` so it is on the 收工清單, carry on, and call wrap_up again with the recap alone.', 'away-wrap-up');
        return;
    }
    refuse(HEAD + 'Put the question to the user with AskUserQuestion, and call wrap_up again with the recap alone.');
}

run(main);
