'use strict';

// The two things all seven hooks then did identically: read stdin to the end, and turn
// what arrived into a payload or give up on it.
//
// They were copied rather than shared for a long time, and the argument for that
// was self-containment — a hook that can wedge a terminal should have as little
// between it and `process.stdin` as possible. It had already been spent: every
// one of them requires `lib/registry.js` before it does anything, so the file was
// never standing on its own. What the copies bought was seven chances for one of
// them to drift.
//
// The reason each hook stays silent is *not* shared, because it is not the same
// reason. A `PreToolUse` hook is silent so the edit reaches the user's own
// permission rules; a `SessionStart` one is silent so an error is not the first
// thing a session shows. Those sentences stay at the call site, which is where
// somebody changing one would look.

// What this run was handed and which hook it is, for intercept() below.
let current = null;

// Every hook exits 0 on every path, including every error path. A
// `UserPromptSubmit` hook that throws blocks the prompt it was called for and a
// `PreToolUse` hook that throws blocks the edit, and a plugin that can wedge a
// terminal is worse than no plugin. Nothing here calls `process.exit`: node
// leaves with 0 on its own once stdin ends and no exception escapes.
function run(main) {
    let input = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => { input += chunk; });
    process.stdin.on('end', () => {
        const t0 = Date.now();
        current = { input, hook: require('node:path').basename(process.argv[1] || '', '.js') };
        try {
            main(input);
        } catch (e) {
            // The reason is at the call site. What is here is that there is one.
        } finally {
            stamp(input, t0);
        }
    });
    process.stdin.on('error', () => {});
}

// One row per hook run in `.fankeel/build/timing/<date>.jsonl` (lib/timing.js),
// written after `main` has returned so its own cost is not in `ms`. Every
// failure here is swallowed: a hook that cannot say how long it took still ran.
function stamp(input, t0) {
    const ms = Date.now() - t0;
    try {
        const payload = parse(input);
        if (!payload) return;
        const registry = require('./registry.js');
        const root = registry.rootFor(payload);
        const entries = registry.readAll(root).entries;
        require('./timing.js').record(root, {
            at: t0,
            session: typeof payload.session_id === 'string' ? payload.session_id : null,
            hook: require('node:path').basename(process.argv[1] || '', '.js'),
            ms,
            activeSessions: entries.filter((e) => e.data.active === true).length,
            registryEntries: entries.length,
        });
    } catch (e) { /* the hook's own work is already done */ }
}

// Null for anything that is not a JSON object, which every caller treats the
// same way: return. An array is not a payload either — `typeof [] === 'object'`
// is the check that would let one through.
function parse(raw) {
    let payload;
    try {
        payload = JSON.parse(raw);
    } catch (e) {
        return null;
    }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
    return payload;
}

// The PreToolUse refusal, which thirteen call sites wrote out by hand and which
// differed only in the reason. `deny` is the object, for a caller that hands it
// back (`lib/sensitive.js`); `refuse` prints it, for a hook about to return.
function deny(reason) {
    return { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason };
}

// docs/99-archive/2026-11-11-plan-handover-design.md §1: one row in
// `.fankeel/build/intercepts/<day>.jsonl` (lib/intercepts.js) per stopped
// tool call, written after the hook printed its decision. Never throws and
// never prints: rootFor would print, so the root is found without it.
function intercept(rule, decision, extra) {
    try {
        if (!current) return false;
        const payload = parse(current.input);
        if (!payload) return false;
        const registry = require('./registry.js');
        const launch = registry.launchRoot(payload);
        const root = registry.findStateRoot(launch) || launch;
        let data = null;
        try { data = registry.readSession(root, payload.session_id); } catch (e) { /* no record: task '' */ }
        const lib = require('./intercepts.js');
        const more = extra || {};
        return lib.record(root, lib.rowOf({
            at: new Date().toISOString(), payload, data, hook: current.hook,
            rule: rule || lib.ruleOf(more.reason), decision, digest: more.digest, fixed: more.fixed, fields: more.fields,
        }));
    } catch (e) {
        return false;
    }
}

// `fields`: the gate fields the refusal names, for the intercept row.
function refuse(reason, rule, fields) {
    process.stdout.write(JSON.stringify({ hookSpecificOutput: deny(reason) }));
    intercept(rule || null, 'deny', { reason, fields });
}

module.exports = { run, parse, deny, refuse, intercept };
