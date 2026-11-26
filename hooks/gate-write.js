#!/usr/bin/env node
'use strict';

// PostToolUse on Write. hooks/gate.js already validates a stage agent's
// `json gate` block — but only once, on the PreToolUse for AskUserQuestion
// that follows the controller finishing the stage and typing the question
// out. By then the stage agent that wrote a malformed block is long gone: its
// own context is over, and a bad gate only surfaces once the controller has
// to bounce the handoff file back to a fresh agent. This hook is the earlier
// half: the moment a stage agent's own Write lands the handoff file, the same
// `readGate` check runs against it, and `additionalContext` reaches that
// agent's own model this same turn, before it hands the path back to
// whoever dispatched it — measured for PostToolUse in
// docs/90-agent/reports/2026-09-28-subagent-hook-probe.md. It was a
// `systemMessage` until 2026-10-03, which only the user is shown: three bad
// gates still reached the controller on 2026-10-02/03.
//
// Same two rules as every other hook here: exit 0 on every path, and cost
// nothing for a session, or a write, this is not about. Silent unless the
// file just written is THIS session's own current-stage handoff path, and
// what is in it is an invalid `json gate` block. On that same path match it
// also redraws or removes the stage's gate.board through `drawBoard`, before
// the in-flight mark check, and writes no output for that.

const registry = require('../lib/registry.js');
const { targetOf } = require('../lib/guard.js');
const { nextStage, normaliseRoute, FULL_ROUTE } = require('../lib/stages.js');
const { handoffPath, readGate, patrolEntries, withCheckout } = require('../lib/handoff.js');
const { gateErrors, roomyFor } = require('../lib/stagegate.js');
const { run, parse } = require('../lib/hook.js');
const { todoIds } = require('../lib/plain.js');
const path = require('node:path');
const fs = require('node:fs');

// Absolute, forward-slash, for comparing a tool call's own `file_path`
// against `handoffPath`'s. `handoffPath` already returns forward slashes; a
// tool call's `file_path` is not guaranteed to.
function normalize(file) {
    return path.resolve(String(file)).replace(/\\/g, '/');
}

// The in-flight mark this write belongs to: the one, if any, whose
// `agentId` is the subagent that just wrote the file, narrowed to marks for
// this session's own current stage — the same pair `scripts/await.js`'s
// `waitFor` reads to find one brain's file among a build's several. No
// `agentId` on the payload (a Write outside any subagent) and no matching
// mark both read the same way: nothing here is this write's business.
function ownMark(mine, agentId) {
    if (!agentId) return null;
    const running = registry.inflights(mine).filter((m) => m && m.stage === mine.stage);
    return running.find((m) => m.agentId === agentId) || null;
}

// design 2026-11-27-gate-diagram-fix §4: the gate page's board is drawn from
// this stage's own report every time it is written — by a stage agent or by
// the session itself (plan writes plan.md in session), so this runs before
// the mark check below. lib/gateboard.js is required only once the path
// matches: every other write costs one path comparison. Whatever fails here,
// the report already landed and a board is not worth a word.
function drawBoard(root, mine, written) {
    try {
        const file = handoffPath(root, mine, mine.stage);
        if (!file || normalize(written) !== normalize(file)) return;
        const route = normaliseRoute(mine.route) || FULL_ROUTE;
        const at = route.indexOf(mine.stage);
        const dir = path.dirname(file);
        require('../lib/gateboard.js').write(dir, mine.stage, fs.readFileSync(file, 'utf8'), {
            prev: at > 0 ? route[at - 1] : null,
            root: path.resolve(dir, '..', '..', '..'),
        });
    } catch (e) { /* housekeeping */ }
}

function main(raw) {
    const payload = parse(raw);
    if (!payload) return;

    const root = registry.rootFor(payload);
    const mine = withCheckout(root, registry.readSession(root, payload.session_id), registry.launchRoot(payload));
    if (!mine || mine.active !== true) return;

    const written = targetOf(payload);
    if (!written) return;

    drawBoard(root, mine, written);

    const mark = ownMark(mine, payload.agent_id);
    if (!mark) return;

    const lap = Number.isInteger(mark.lap) && mark.lap > 0 ? mark.lap : undefined;
    const group = mine.stage === 'build' && Number.isInteger(mark.group) ? mark.group : undefined;
    const file = handoffPath(root, mine, mine.stage, lap, group);
    if (!file || normalize(written) !== normalize(file)) return;

    let result = null;
    try {
        const rules = { pause: true, floor: mine.floor, ids: todoIds(root).ids, patrol: patrolEntries(root, mine) };
        // design 2026-11-16 §2: a handover's option one may carry the plan's
        // whole Delete: list past MAX_DESCRIPTION — the label lib/stagegate.js
        // roomyFor names, as stageGate hands readGate.
        try { rules.roomy = roomyFor(root, mine); } catch (e) { /* housekeeping: the cap stands */ }
        result = readGate(file, nextStage(mine.stage, mine.route), normaliseRoute(mine.route) || FULL_ROUTE, rules);
    } catch (e) { /* housekeeping */ }
    if (!result) return;
    const errors = gateErrors(result, mine, file);
    if (!errors.length) return;

    process.stdout.write(JSON.stringify({
        hookSpecificOutput: {
            hookEventName: 'PostToolUse',
            additionalContext: 'fankeel: the json gate block just written to ' + file + ' is invalid at '
                + errors[0].at + ': ' + errors[0].detail
                + errors.slice(1).map((p) => '; also invalid at ' + p.at + ': ' + p.detail).join('')
                + ' — rewrite the block before returning this path.',
        },
    }));
}

// Deliberately silent. Whatever went wrong, the write already landed, and
// there is nothing left to protect — only something worth saying.
run(main);
