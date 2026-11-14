#!/usr/bin/env node
'use strict';

// SessionStart, matcher `startup|clear|fork|resume`. On `resume` it only re-asks
// a gate left open (see below); the rest of this comment is about the other
// three. It exists because `/clear` is the one
// continuation that certainly changes the session id; whether `fork` does is
// unmeasured.
//
// A resumed or compacted session is the same session, and `docs/registry.md`
// says so — which for two releases was the whole list. `/clear` is the third
// case and behaves the other way: it keeps the process and takes a new id, so
// Claude Code rewrites `<config>/sessions/<pid>.json` and the old id leaves the
// running set. The entry it owned is judged dead by every reader at once while
// staying `active: true`, because nothing but the user closes a task. Nothing is
// corrupted and no collision appears — the task simply stops being read, and
// nothing said so.
//
// The matcher and `source` together are the cost control. Claude Code matches
// the matcher against `source`, whose five values are `startup`, `resume`,
// `clear`, `compact` and `fork`. On `startup` only a hand-off is offered
// (`task.js next --handoff`, lib/registry.js handoffOf): the user asked for
// the task to move to a new window, and this is that window. An orphan is a
// clear's or a fork's business and is never offered at startup.
// `tests/carry.test.js` asserts the manifest rather than believing this
// comment. `fork` needed no new guard: keeping the session
// id is caught by the check below that skips a session's own entry, changing it
// while the predecessor is still running is caught by `isLive` treating an
// unreadable state as live rather than gone, and changing it once the
// predecessor is truly dead is answered correctly — that offer is the whole
// point of this hook.
//
// It writes nothing. Not the registry, not a badge, not the entry it names.
// Adopting is a decision and standing an entry down is the user's, so a hook
// that did either would be the one thing this registry is built not to do.

const registry = require('../lib/registry.js');
const live = require('../lib/live.js');
const { renderCarry, renderHandoff } = require('../lib/render.js');
const { run, parse } = require('../lib/hook.js');

// At most three, though in practice there is one: the session cleared a second
// ago. More than that is a workspace carrying several abandoned records, and
// listing all of them here would be doing `/fankeel`'s job badly on the one
// prompt where nobody asked for it.
const MOST = 3;

function main(raw) {
    const payload = parse(raw);
    if (!payload) return;

    // A subagent owns no task and must never be offered one. `agent_id` is the
    // field Claude Code names for exactly this, and it is not `agent_type`: the
    // main thread of an `--agent` session carries a type without an id, and that
    // is a real session which does get the offer.
    if (payload.agent_id) return;

    const sessionId = payload.session_id;
    if (typeof sessionId !== 'string' || !sessionId) return;

    const root = registry.rootFor(payload);

    // A resumed session is the same session: no orphan or hand-off offer, only
    // the gate an app restart left open is asked again.
    if (payload.source === 'resume') {
        if (!registry.gateLeftOpen(registry.readSession(root, sessionId))) return;
        process.stdout.write(JSON.stringify({
            hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: registry.GATE_REOPENED },
        }));
        return;
    }
    const now = Date.now();
    const state = live.readLive(live.liveConfigDir(), sessionId);

    const source = typeof payload.source === 'string' ? payload.source : '';
    const handed = [];
    const orphans = [];
    for (const entry of registry.readActive(root)) {
        // Reading its own entry back would produce an adopt line naming the
        // reader. A clear certainly gives a new id, so this branch never fires
        // there; a fork that keeps its old id is exactly what this check
        // answers, which is why it is not dead code.
        if (entry.sessionId === sessionId) continue;
        // A hand-off is offered on every source and whether or not its session
        // still runs: the window it came from may well still be open.
        if (registry.handoffOf(entry.data)) { handed.push(entry); continue; }
        if (source === 'startup') continue;
        if (live.isLive(state, entry.sessionId, entry.data.configDir)) continue;
        // Twelve hours is `registry.STALE_MS`, and it is what separates this
        // clear's casualty from a record abandoned last week. The second one is
        // `/fankeel` → Clear out's business and not this hook's.
        if (registry.isStale(entry.data, now)) continue;
        orphans.push(entry);
    }
    if (!orphans.length && !handed.length) return;

    // `readActive` returns the directory sorted by session id, which is stable
    // and says nothing about which task was just put down. Recency does.
    orphans.sort((a, b) => (registry.updatedAt(b.data) || 0) - (registry.updatedAt(a.data) || 0));

    handed.sort((a, b) => Date.parse(b.data.handoff) - Date.parse(a.data.handoff));

    const context = [
        renderHandoff({ entries: handed.slice(0, MOST), sessionId, now }),
        renderCarry({ orphans: orphans.slice(0, MOST), sessionId, now }),
    ].filter(Boolean).join('\n\n');
    if (!context) return;

    process.stdout.write(JSON.stringify({
        hookSpecificOutput: {
            hookEventName: 'SessionStart',
            additionalContext: context,
        },
    }));
}

// Deliberately silent. This runs before the first prompt of a session, so an
// error here would be the first thing that session showed — and the task it
// is about is not lost by staying unmentioned, only by being forgotten.
run(main);
