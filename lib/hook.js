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

function refuse(reason) {
    process.stdout.write(JSON.stringify({ hookSpecificOutput: deny(reason) }));
}

module.exports = { run, parse, deny, refuse };
