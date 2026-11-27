#!/usr/bin/env node
'use strict';

// PermissionRequest. away-16, judgement
// docs/90-agent/judgements/2026-11-26-away-deny-instead-of-prompting.md (pick D):
// a permission prompt Claude Code itself would show — a call outside the allow
// list, which no fankeel PreToolUse hook answers (hooks/guard.js prints only on
// a hard stop) — waits for nobody while this session is away. Then it is denied
// without interrupting, so the turn carries on, and queued for the 收工清單.
//
// The same two rules as hooks/guard.js: exit 0 on every path, and print nothing
// for a session that is not away. A record that cannot be read prints nothing
// too: the prompt is shown, never a call denied to a user who is here. Only this
// session's own record is read, so a neighbour session with its user present is
// never touched. permissions.denyInsteadOfPrompting is not used: it is machine
// wide and takes AskUserQuestion away (the judgement's why).

const registry = require('../lib/registry.js');
const { awayInForce, headAt, QUEUE_PREFIX, HANDOVER_PREFIX } = require('../lib/guard.js');
const { run, parse, intercept } = require('../lib/hook.js');

const RULE = 'permission';
const SUBJECT_MAX = 200;

// hooks/gate.js spokeSinceHandover: handoverAt is not cleared by a prompt
// (lib/registry.js handover), so a user who has spoken since is compared here.
function spokeSinceHandover(mine) {
    const at = Date.parse(mine && mine.handoverAt);
    return Number.isFinite(at) && Number.isFinite(mine.spokeAt) && mine.spokeAt > at;
}

// hooks/guard.js childAway, as a yes or no: the away entrance's pre-answer (it
// carries a `deletes` list; task.js preanswer's does not) after a prompt cleared
// leavingAt. The user who spoke is on the main thread and cannot see a
// background subagent's prompt; it lasts until task.js down or a new task.
function childAway(mine) {
    if (Number.isFinite(mine.leavingAt) || registry.handedOver(mine)) return false;
    const pre = registry.preanswerOf(mine);
    return Boolean(pre && Array.isArray(pre.deletes));
}

// 'away' (task.js away), 'handover' (the plan gate's), or null: ask as usual.
function awayMode(mine, payload) {
    if (!mine || mine.active !== true) return null;
    const sub = Boolean(payload.agent_id);
    if (awayInForce(mine)) {
        if (Number.isFinite(mine.leavingAt)) return 'away';
        if (sub || !spokeSinceHandover(mine)) return 'handover';
        return null;
    }
    return sub && childAway(mine) ? 'away' : null;
}

// What the prompt was for, one line: the tool and its main argument.
function subjectOf(payload) {
    const input = payload.tool_input && typeof payload.tool_input === 'object' ? payload.tool_input : {};
    const what = input.command || input.url || input.file_path || input.path || input.pattern || '';
    const line = String(payload.tool_name || '?') + (what ? ' ' + String(what) : '');
    return line.replace(/\s+/g, ' ').trim().slice(0, SUBJECT_MAX);
}

// lib/guard.js stopReason's queue wording, for a prompt rather than a hard stop.
function messageFor(mode, subject) {
    const prefix = mode === 'away' ? QUEUE_PREFIX : HANDOVER_PREFIX;
    const where = mode === 'away' ? 'the list the user is shown when they are back' : 'the 收工清單 written before land\'s gate';
    return prefix + ' — the permission prompt for `' + subject + '` was not shown: nobody is here to answer it, '
        + 'so the call did not run and it is on ' + where + '. Skip this step, carry on with the work that does '
        + 'not need it, and name it under 還剩什麼 in your handoff.';
}

function main(raw) {
    const payload = parse(raw);
    if (!payload) return;
    let root = null;
    let mode = null;
    try {
        root = registry.rootFor(payload);
        mode = awayMode(registry.readSession(root, payload.session_id), payload);
    } catch (e) {
        process.stderr.write('fankeel away-deny: session record not read, the prompt is shown: ' + ((e && e.message) || e) + '\n');
        return;
    }
    if (!mode) return;
    const subject = subjectOf(payload);
    const message = messageFor(mode, subject);
    process.stdout.write(JSON.stringify({ hookSpecificOutput: {
        hookEventName: 'PermissionRequest',
        decision: { behavior: 'deny', message, interrupt: false },
    } }));
    // hooks/guard.js:291-297: an intercept row, then the queued entry for the 收工清單.
    intercept(RULE, 'queued', { digest: subject, reason: message });
    const input = payload.tool_input && typeof payload.tool_input === 'object' ? payload.tool_input : {};
    // The deny is already out; only the 收工清單 entry can be lost, so say so.
    // setStopped returns false rather than throwing when the record cannot be written.
    let why = 'the record was not written';
    try {
        if (registry.setStopped(root, payload.session_id, RULE, subject, {
            why: input.description, cwd: payload.cwd, head: payload.cwd ? headAt(payload.cwd) : null, queued: true,
        })) return;
    } catch (e) { why = (e && e.message) || String(e); }
    process.stderr.write('fankeel away-deny: denied, but not queued for the 收工清單: ' + why + '\n');
}

run(main);
