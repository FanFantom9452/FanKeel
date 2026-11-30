#!/usr/bin/env node
'use strict';

// SessionEnd. It records that this session ended, what it spent, and
// regenerates the station page; then it reaps leftover render browsers and
// removes this session's `.fankeel/tmp/<id8>/`, and starts a detached auto pack
// of the conversation (`lib/autopack.js`) — and does nothing else.
//
// A session ending is not the user standing a task down. `active` is never
// written here: an entry left `active: true` with `ended` on it is exactly what
// the station shows as `stale`, and what `clear` exists to put down on the
// user's say-so. Invariant 2, and the reason a session that dies at a gate is
// still a session somebody has to decide about.
//
// The transcript is read whole, once. `lib/context.js` reads a tail because it
// runs before every prompt; this runs once, when nothing is waiting on it. What
// it costs is the one thing this plan could not measure under `node --test`:
// whether an `async` hook gets to finish a thirteen-megabyte read before the
// process is gone. `verify` measures it by ending a real session.
//
// Same two rules as every hook here: exit 0 on every path, and no stdout —
// a SessionEnd hook that speaks has nobody to speak to.

const path = require('node:path');
const registry = require('../lib/registry.js');
const usage = require('../lib/usage.js');
const station = require('../lib/station.js');
const live = require('../lib/live.js');
const gates = require('../lib/gates.js');
const replay = require('../lib/replay.js');
const reap = require('../lib/reap.js');
const { removeSessionTmp } = require('../lib/scratch.js');
const { run, parse } = require('../lib/hook.js');
const { autoPack } = require('../lib/autopack.js');

// `spend[stage]` carries the parent's own `{requests, models}` — and its
// `effort` where the transcript said one (spend-7) — and, when agents
// ran in that stage, a `subagents` sub-object of that same pair plus
// `types` and `dispatches` (spend-types) — not the `agents` count or the
// `wallMs` that `usage.subagents` also carries for the whole session. The two are kept apart rather
// than summed because the station's row prints them apart, as `$X + $Y (N
// agents)`; `lib/station.js` prices both for the curve, so the curve totals
// what that cell totals.
//
// A stage where only agents ran still gets an entry, with a zero parent, so
// that `registry.spendOf` — which asks for `models` — finds it rather than
// dropping the stage's whole cost.
function stageSpend(usage, efforts) {
    // Both sides are read for keys rather than for presence. `summarise`
    // allocates its `stages` object before the per-request loop, so
    // `usage.stages` is `{}` — present, and truthy — when windows were given
    // and no request could be placed in one, and `main()`'s `if (spend)` would
    // write that straight into the entry as `spend: {}`.
    //
    // The agents' side cannot be `{}` today: `agentsOf` attaches `stages` only
    // once it has a key, so `usage.subagents.stages` is either absent or has
    // one. It is read the same way regardless, because which of the two
    // `lib/usage.js` does is `lib/usage.js`'s business and this hook should not
    // hold an opinion that breaks quietly when it changes. The consequence is
    // worth writing down: no mutation of the agents' half reddens a test, and
    // that is the expected result rather than a gap somebody should go and fill.
    const keyed = (o) => (o && Object.keys(o).length ? o : null);
    const own = keyed(usage.stages);
    const theirs = keyed(usage.subagents && usage.subagents.stages);
    if (!own && !theirs) return null;
    const spend = {};
    for (const [stage, bucket] of Object.entries(own || {})) {
        spend[stage] = { requests: bucket.requests, models: bucket.models };
    }
    for (const [stage, bucket] of Object.entries(theirs || {})) {
        const at = spend[stage] || (spend[stage] = { requests: 0, models: {} });
        at.subagents = { requests: bucket.requests, models: bucket.models };
        // spend-types (design 2026-11-19 §6): what each agent type and each
        // dispatch cost in this window, priced by lib/usage.js `agentsOf`.
        // The transcript is gone after a while; these are what the
        // station's review compares across versions and tasks.
        if (bucket.types) at.subagents.types = bucket.types;
        if (bucket.dispatches) at.subagents.dispatches = bucket.dispatches;
    }
    // spend-7: the main session's effort in that stage, beside its models,
    // so scripts/spend.js --main can group ended tasks by model and effort.
    // Only where the transcript said one: an entry that never did keeps
    // the shape every reader already expects.
    for (const stage of Object.keys(spend)) {
        const said = efforts && efforts[stage];
        if (typeof said === 'string' && said) spend[stage].effort = said;
    }
    return spend;
}

// spend-7: the effort the main session ran at in each stage window — the
// last one an assistant line of its own carried there. Claude Code stamps
// `effort` at the top level of every assistant line (lib/usage.js
// `summarise` reads the same field), but `summariseTree` hands back only
// `{ model, usage }`, so it is read here off the entries this hook already
// has. An agent's sidechain line is not the main session's, and a line
// with no timestamp cannot be placed in a window.
function effortsOf(entries, windows) {
    const out = {};
    if (!Array.isArray(entries) || !Array.isArray(windows) || !windows.length) return out;
    for (const e of entries) {
        if (!e || e.type !== 'assistant' || e.isSidechain === true) continue;
        if (typeof e.effort !== 'string' || !e.effort) continue;
        const at = typeof e.timestamp === 'string' ? Date.parse(e.timestamp) : NaN;
        if (!Number.isFinite(at)) continue;
        const w = windows.find((x) => at >= x.from && at < x.to);
        if (w) out[w.stage] = e.effort;
    }
    return out;
}

// leave-1 (docs/90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md):
// a session released while its task is still active used to leave `ended` and
// nothing else, so nobody could tell where the work stopped. One line, on the
// entry the station already reads.
function leftLine(d) {
    const gates = Array.isArray(d.gates) ? d.gates : [];
    const last = gates[gates.length - 1];
    const gate = last ? (last.header || last.question || '?') + ' → ' + (last.picked == null ? 'unanswered' : last.picked) : 'none';
    return 'released while active — stage ' + (d.stage || '?') + '; last gate: ' + gate + '; stopped: ' + registry.stoppedOf(d).length;
}

function main(raw) {
    const payload = parse(raw);
    if (!payload || typeof payload.session_id !== 'string') return;

    const sessionId = payload.session_id;
    const root = registry.rootFor(payload);
    const mine = registry.readSession(root, sessionId);
    if (mine) {
        const windows = registry.windowsFrom(mine.clock);
        const seen = typeof payload.transcript_path === 'string'
            ? usage.summariseTree(payload.transcript_path, windows.length ? { stages: windows } : undefined)
            : null;
        // The same transcript, read a second time: `summariseTree` reads it
        // for token usage alone and hands back no entries to reuse.
        const entries = typeof payload.transcript_path === 'string' ? usage.entriesOf(payload.transcript_path) : null;
        const reason = typeof payload.reason === 'string' && payload.reason ? payload.reason.slice(0, 32) : 'other';
        try {
            registry.update(root, sessionId, (d) => {
                d.ended = { at: new Date().toISOString(), reason };
                if (seen) {
                    if (seen.model) d.model = seen.model;
                    d.usage = seen.usage;
                    const spend = stageSpend(seen.usage, effortsOf(entries, windows));
                    if (spend) d.spend = spend;
                    // `d.usage` and `seen.usage` are the same object, so these
                    // deletes remove `stages` from both — but `d.spend` is an
                    // object `stageSpend` built, holding each bucket's `models`
                    // by its own reference and not by a path through `usage`,
                    // so the deletes cannot reach it. Both sides are cleared,
                    // the parent's and the agents', so `usage` keeps exactly
                    // the shape every reader of it already expects.
                    delete d.usage.stages;
                    if (d.usage.subagents) delete d.usage.subagents.stages;
                }
                // N04/N06: one row per question the transcript's own
                // `AskUserQuestion` calls carry, the stage read off this
                // same entry's `moves`. Absent entirely on a session that
                // asked nothing — a session that died at a gate already
                // has no `gates` for a different reason, and this is the
                // one that covers the ordinary case of never having asked.
                if (entries) {
                    const found = gates.gatesFrom(entries, d.moves, replay.answerOf);
                    if (found.length) d.gates = found;
                }
                if (d.active === true) d.ended.line = leftLine(d);
            });
        } catch (e) { /* housekeeping */ }
    }

    // A session closed without `down` still leaves a bundle; ifNewer keeps an
    // unchanged conversation from being packed again. This session only.
    if (mine) {
        try {
            autoPack(root, sessionId, { ifNewer: true });
        } catch (e) { /* housekeeping */ }
    }

    try {
        station.write({ configDir: live.liveConfigDir(), cwd: registry.launchRoot(payload), root, plugin: path.resolve(__dirname, '..') });
    } catch (e) { /* housekeeping */ }

    // Browsers render.js left behind (docs/90-agent/judgements/2026-11-10-agent-shell-residue.md),
    // found by the fankeel-render- marker. The age floor keeps a render another
    // session is running right now out of reach.
    try {
        const min = process.env.FANKEEL_REAP_MIN === undefined ? 15 : Number(process.env.FANKEEL_REAP_MIN);
        reap.sweep({ minAgeMs: (Number.isFinite(min) ? min : 15) * 60000 });
    } catch (e) { /* housekeeping */ }

    // This session's own `.fankeel/tmp/<id8>/`, the scratch a session with no
    // task is given (lib/handoff.js scratchDir; judgement
    // 2026-11-10-agent-write-path-rules, step C). Nobody else writes there.
    try {
        removeSessionTmp(root, sessionId);
    } catch (e) { /* housekeeping */ }
}

// Deliberately silent: whatever went wrong, the session is already over.
if (require.main === module) run(main);

module.exports = { stageSpend };
