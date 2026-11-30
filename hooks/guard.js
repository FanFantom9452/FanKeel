#!/usr/bin/env node
'use strict';

// PreToolUse. Fires before every file-writing tool call in every session on the
// machine, so the same two rules that shape inject.js shape this one: exit 0 on
// every path, and cost nothing for a session that is not in the mode.
//
// It is stricter about staying quiet than inject.js is. A PreToolUse hook that
// answers on edits it has no opinion about would be overriding the user's own
// permission rules for tools this plugin knows nothing about, so silence is the
// answer everywhere except a live collision on a session that asked to be
// guarded.

const path = require('node:path');
const fs = require('node:fs');
const registry = require('../lib/registry.js');
const live = require('../lib/live.js');
const { decide, guardMode, targetOf, readOnlyAgentType, writesFiles, writesOnlyUnder, preanswerStop, preanswerFileStop, preanswerHit, headAt, brainWriteReason, brainGitReason, relPath, awayVerdict } = require('../lib/guard.js');
const profileLib = require('../lib/profile.js');
const { controlling } = require('../lib/stages.js');
const { baseAgent } = require('../lib/agentfile.js');
const { caseOfPrompt, withCheckout, liveAwait, agentTranscript, dirFor, scratchDir, handoffPath, NOT_REPORT } = require('../lib/handoff.js');
const { run, parse, refuse, intercept } = require('../lib/hook.js');
const { isCommit, commitVerdict } = require('../lib/sensitive.js');

// The tool names the controlled-stage matcher below cares about. A module
// constant rather than a literal in the condition, for the same reason
// `lib/guard.js`'s `READ_ONLY_AGENTS` is a set: seven names compared once
// each read better than seven `===`s repeated at every call site.
const WRITE_TOOLS = new Set(['Edit', 'Write', 'NotebookEdit']);

// The tools whose `tool_input.command` is a shell command. Monitor is here
// since Claude Code 2.1.314 runs a hook matching Bash on its commands too
// (await-18); it can only block or ask there, which is all the two refusals
// below do.
const SHELL_TOOLS = new Set(['Bash', 'PowerShell', 'Monitor']);

// docs/90-agent/plans/2026-11-19-dispatch-measures-design.md §4: the subagent
// types that run on the main session's model when the call names none — opus,
// in a session on opus. `fork` ignores `model` and fankeel's agent files pin
// their own. The built-ins `Plan` and `Explore` have no agent file and inherit
// too (lib/title.js readAgent); they pass by the spec's choice, so only these
// are asked. Read after `baseAgent`; '' is a missing type.
const MODEL_LESS = new Set(['', 'general-purpose', 'claude']);

// gate-27: a stage's handoff file (`<stage>[-<lap>][-g<N>[-<plan stem>]].md` in this session's
// task directory) belongs to the stage brain. A researcher once wrote its source
// table into survey.md and erased the report and gate there. `agentId` is set only
// inside a subagent; the main thread (no agent_id) writes it freely.
function handoffWriteReason({ agentType, agentId, root, file, mine }) {
    if (!agentId || baseAgent(agentType) === 'fankeel-brain') return null;
    const stage = mine && typeof mine.stage === 'string' ? mine.stage : '';
    if (!/^[a-z]+$/.test(stage)) return null;
    const rel = relPath(root, file);
    const own = dirFor(root, mine);
    const ownRel = own ? relPath(root, own) : null;
    if (!rel || !ownRel || !rel.startsWith(ownRel + '/')) return null;
    const name = rel.slice(ownRel.length + 1);
    // build-20: a group report carries its plan's stem (`build-g1-<stem>.md`); the
    // commit, failure and answer files beside it are not the stage's report.
    const named = new RegExp('^' + stage + '(?:-\\d+)?(?:-g\\d+(?:-(.+))?)?\\.md$').exec(name);
    if (!named || (named[1] && NOT_REPORT.test(named[1]))) return null;
    return 'fankeel: ' + name + ' is the ' + stage + ' stage\'s handoff file, and only the stage\'s fankeel-brain writes it. '
        + 'A ' + baseAgent(agentType) + ' returns its findings to whoever dispatched it, or writes them to a file of its own name.';
}

// TODO 已有 await 時別再開一個: the controller's await.js, the only command
// whose second copy is refused. `--agent <id>` names the agent; without it
// the await waits on the newest mark at this stage, as scripts/await.js picks.
const AWAIT_CMD = /\bnode(?:\.exe)?["']?(?:[ \t]+-[^\s"']*)*[ \t]+(?:"[^"\n]*|'[^'\n]*|[^\s"']*)await\.js["']?(?:[^\n\\]|\\\r?\n|\\(?!\r?\n))*--session\b/;
function awaitAgent(data, command) {
    const named = /--agent[=\s]+([0-9a-z]+)/.exec(command);
    if (named) return named[1];
    const marks = registry.inflights(data).filter((m) => m.stage === data.stage);
    const newest = marks.reduce((best, m) => (!best || (m.at || 0) >= (best.at || 0) ? m : best), null);
    return newest && newest.agentId ? newest.agentId : null;
}

// guard-19: `--resume` excuses an await only inside the await.js command itself —
// from `node` up to the first `&&`, `||`, `;`, `|`, `&` or unescaped newline after
// it, quoted spans masked — so another command on the line that mentions it does not.
function awaitResumes(command) {
    const m = AWAIT_CMD.exec(command);
    if (!m) return false;
    const rest = command.slice(m.index);
    const bare = rest.replace(/"[^"\n]*"|'[^'\n]*'/g, (q) => ' '.repeat(q.length));
    const cut = /&&|\|\||[;|]|&(?!\d)|(?<!\\)\r?\n/.exec(bare.replace(/\d?>&\d/g, (r) => ' '.repeat(r.length)));
    return /--resume\b/.test(cut ? rest.slice(0, cut.index) : rest);
}

// /fankeel-ask's first step is the controller writing its brief, and a judge
// is asked from whatever stage the user is in — controlled ones included. So
// the one directory the brief goes to is let through, and nothing outside it:
// a `..` is resolved away before the prefix test, so ask/../survey.md
// is refused like any other controller write.
const ASK_DIR = '.fankeel/build/ask/';
function asksBrief(root, file) {
    if (typeof file !== 'string' || !file) return false;
    const rel = path.relative(root, path.resolve(root, file)).replace(/\\/g, '/');
    return rel.startsWith(ASK_DIR);
}

// Judgement 76: the controller's own scratch directory, the one every brief
// names on its `scratch:` line, is let through the same way — a probe or a
// commit message draft has somewhere to go that is not ask/. Resolved like
// asksBrief, so scratch/../survey.md is still refused.
function inScratch(root, dir, file) {
    if (!dir || typeof file !== 'string' || !file) return false;
    const rel = path.relative(dir, path.resolve(root, file)).replace(/\\/g, '/');
    return rel !== '' && rel !== '..' && !rel.startsWith('../') && !path.isAbsolute(rel);
}

// away-13: the away entrance (registry.leave) writes leavingAt and a pre-answer
// carrying a `deletes` list in one write; the user's next prompt (hooks/inject.js,
// registry.clearAway) deletes leavingAt and keeps the pre-answer. After that every
// subagent hard stop asked — task-20261119T031644 had three wait 42 to 78 minutes on
// a permission window under a background stage agent that nobody saw. So for a
// subagent (agent_id set) under that pre-answer, the session reads as still away: a
// copy with leavingAt put back, for stopReason and awayVerdict. `task.js preanswer`
// writes no `deletes` (registry.setPreanswer) and is not this. The main thread,
// where the user who spoke is, gets null and still asks. Null when away already.
function childAway(mine, payload) {
    if (!mine || !payload || !payload.agent_id) return null;
    if (Number.isFinite(mine.leavingAt) || registry.handedOver(mine)) return null;
    const pre = registry.preanswerOf(mine);
    if (!pre || !Array.isArray(pre.deletes)) return null;
    return Object.assign({}, mine, { leavingAt: Number.isFinite(pre.at) ? pre.at : Date.now() });
}

// docs/90-agent/plans/2026-09-30-init-design.md §2c: every `git commit` that
// passes through Claude Code, in a task or not. A regex on the command is all
// any other shell call pays; git runs only for a commit.
function emitCommit(root, mine, payload, stop, decision = 'ask', hit = null) {
    if (payload.tool_name === 'Monitor') return;
    const command = (payload.tool_input && payload.tool_input.command) || '';
    if (!isCommit(command)) return;
    let mode = 'warn';
    try {
        const values = mine ? profileLib.profileFor(root, mine).values : profileLib.read(root, profileLib.configDirOf()).values;
        if (values['sensitive.mode']) mode = values['sensitive.mode'];
    } catch (e) { /* the builtin, warn */ }
    let verdict = null;
    try {
        verdict = commitVerdict({ cwd: payload.cwd || root, command, mode });
    } catch (e) { /* housekeeping: the commit goes ahead unscanned */ }
    if (!verdict) return false;
    // A warn-mode verdict carries no decision and must not swallow the pre-answer ask: one output holds both.
    if (stop && !verdict.permissionDecision) verdict = Object.assign({}, verdict, { permissionDecision: decision, permissionDecisionReason: stop });
    process.stdout.write(JSON.stringify({ hookSpecificOutput: verdict }));
    if (verdict.permissionDecision === 'ask' || verdict.permissionDecision === 'deny') {
        const ours = stop && verdict.permissionDecisionReason === stop;
        intercept(ours ? hit : 'sensitive', ours && verdict.permissionDecision === 'deny' ? 'queued' : verdict.permissionDecision, { reason: verdict.permissionDecisionReason });
    }
    // 'ask' when the pre-answer stop is the output, ask or queued deny; true when the scan's own verdict is.
    return stop && verdict.permissionDecisionReason === stop ? 'ask' : true;
}

function main(raw) {
    const payload = parse(raw);
    if (!payload) return;

    const root = registry.rootFor(payload);
    const mine = registry.readSession(root, payload.session_id);
    const shell = SHELL_TOOLS.has(payload.tool_name);
    const command = (payload.tool_input && payload.tool_input.command) || '';
    let ownScratch = null;
    try {
        ownScratch = shell && mine ? scratchDir(root, withCheckout(root, mine, registry.launchRoot(payload)), payload.session_id) : null;
    } catch (e) { /* no scratch: nothing is exempt */ }
    const scratchOnly = (cmd) => Boolean(ownScratch) && writesOnlyUnder(cmd, ownScratch, payload.cwd || root);
    // A second matcher, `Bash|PowerShell`, checked before the collision guard
    // below: seven named read-only agent types (READ_ONLY_AGENTS) are denied a command that writes,
    // regardless of `guard` mode — this is about a read-only contract, not
    // about two sessions overlapping a file.
    if (shell) {
        // `agent_type` is set inside a subagent AND on the main thread of a
        // session started with `--agent` — and that second one is a real
        // session that owns tasks and must be able to write. `agent_id` is
        // present only inside a subagent, so both are needed: the id says
        // whether this is a subagent at all, the type says whether it is a
        // read-only one. docs/subagents.md quotes Claude Code's own wording
        // on the field to use — search it for "offered one".
        if (payload.agent_id && readOnlyAgentType(payload.agent_type) && writesFiles(command) && !scratchOnly(command)) {
            refuse('fankeel: this is a subagent call (agent_id is set) with the '
                + 'read-only agent_type ' + payload.agent_type + ', and this command writes to disk. '
                + 'Redirect to /dev/null (or $null), or ask for a fankeel-verifier if the result needs '
                + 'to be written.');
            return;
        }
        const gitReason = payload.agent_id ? brainGitReason(payload.agent_type, command, payload.cwd) : null;
        if (gitReason) {
            refuse(gitReason);
            return;
        }
    }

    if (!mine || mine.active !== true) {
        if (shell) emitCommit(root, mine, payload);
        return;
    }

    // Asked here rather than left to `decide`, because everything below this line
    // reads a directory. It used to be the gate that mattered: the guard was off
    // unless a session opted in, so almost every edit stopped on this line. Since
    // 2026-08-30 it stops only the sessions that opted out, and the line above is
    // what keeps this off the machine's other terminals. `decide` asks again so
    // the module stays answerable on its own; two comparisons is not a price
    // worth a second entry point.
    //
    // What the default cost, measured 2026-08-30 against a three-entry registry:
    // the reads below run 1.7ms for a session on its own and 6ms where there is
    // a neighbour to check liveness for. Both are inside the noise of spawning
    // the node process this hook already is, which is why the gate moved rather
    // than grew.
    if (shell) {
        // docs/03-decisions/2026-11-03-preanswered-gate.md: a pre-answered
        // task's hard stops ask, whichever agent runs them — a subagent's
        // payload carries its parent's session_id, so `mine` is that task.
        // The ask is written last: a controlled-stage deny and the sensitive
        // scan's verdict both beat it.
        let stop = null;
        let hit = null;
        let rules = null;
        let values = null;
        try {
            // Only a pre-answered task reads the profile here: the hook stays free for every other shell command.
            // Its own try: a profile that cannot be read leaves the built-in hard stops standing, and the
            // frozen preanswer.rules (registry.preanswerRules) stand whether or not it reads.
            if (registry.preanswerOf(mine)) {
                const frozen = registry.preanswerRules(mine);
                try { values = profileLib.profileFor(root, mine).values || null; } catch (e) { values = null; }
                rules = frozen || (values && values['preanswer.rules']) || null;
            }
        } catch (e) { rules = null; values = null; }
        // docs/90-agent/judgements/2026-11-16-handover-profile-priority.md §2: land.integration answers land's
        // merge; cleanup-lookback §3: the session id names whose land.js clean is this task's own.
        const extra = { values, sessionId: typeof payload.session_id === 'string' ? payload.session_id : null };
        // away-13: a subagent under the away entrance's pre-answer reads as away; the hit is the same either way.
        let view = null;
        try { view = childAway(mine, payload); } catch (e) { view = null; }
        try {
            hit = preanswerHit(mine, command, payload.cwd, rules, extra);
            stop = hit ? preanswerStop(view || mine, command, payload.cwd, rules, extra) : null;
        } catch (e) { /* housekeeping: the command goes to the user's own rules */ }
        // `await.js --resume` is the lookup run before a new await, not a second one (guard-19: in that command only).
        if (!payload.agent_id && AWAIT_CMD.test(command) && !awaitResumes(command)) {
            let live = null;
            try {
                const data = withCheckout(root, mine, registry.launchRoot(payload));
                const agent = awaitAgent(data, command);
                // await-25: with the agent's own transcript, a waiter that outlived its hand-back refuses nothing.
                live = liveAwait(root, data, agent, agentTranscript(payload.transcript_path, agent));
            } catch (e) { /* housekeeping: the await runs and checks for itself */ }
            if (live) {
                refuse('fankeel: already awaiting ' + (live.agentId || '?') + ' — another await is '
                    + 'waiting on this agent and its line will come: end your turn, start no second one.');
                return;
            }
        }
        // docs/90-agent/plans/2026-10-10-workflow-gaps-design.md §12: the shell
        // half of the controlled-stage rule below. The controller's Edit and
        // Write are refused there; a `sed -i` or a redirect is the same write
        // by another tool. `agent_id` absent is the main thread. A profile
        // that cannot be read lets the command through.
        if (!payload.agent_id && writesFiles(command) && !scratchOnly(command)) {
            let controlled = false;
            try {
                controlled = controlling(mine.stage, profileLib.profileFor(root, mine).values);
            } catch (e) { /* housekeeping */ }
            if (controlled) {
                refuse('fankeel: ' + mine.stage + ' is a controlled stage — this command '
                    + 'writes to disk, and its stage agent does the writing here, not the controller. '
                    + 'Dispatch it, relay a path, ask.');
                return;
            }
        }
        // docs/03-decisions/2026-11-05-away-entrance.md: what this task waits
        // for, read by the band, the Pane and the phone. Written after the ask
        // is out; a write that fails costs the summary, never the ask.
        // A denying scan verdict replaces the ask, so nothing is waiting then.
        // docs/03-decisions/2026-11-06-away-queue.md: while the user is away, or
        // after the plan gate's handover, the stop is a deny, and the entry is
        // queued for the list they are shown (hooks/inject.js); the scan's own deny still wins.
        const input = payload.tool_input || {};
        // away-13: and for a subagent whose leavingAt a prompt cleared (childAway).
        const away = Boolean(stop) && (Boolean(view) || Number.isFinite(mine.leavingAt) || registry.handedOver(mine));
        const decision = away ? 'deny' : 'ask';
        const emitted = emitCommit(root, mine, payload, stop, decision, hit);
        if (!emitted && stop) {
            process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: decision, permissionDecisionReason: stop } }));
            intercept(hit, away ? 'queued' : 'ask', { digest: command });
        }
        if (hit && (!emitted || emitted === 'ask')) {
            const extra = away
                ? { why: input.description, cwd: payload.cwd, head: payload.cwd ? headAt(payload.cwd) : null, queued: true }
                : { why: input.description, cwd: payload.cwd };
            try { registry.setStopped(root, payload.session_id, hit, command, extra); } catch (e) { /* housekeeping */ }
        }
        return;
    }

    // Independent of `guard` mode like the two rules around it: a
    // fankeel-brain's Write lands only in its own session's
    // `.fankeel/build/task-*/`; that rule checks `Write` only. gate-27: a
    // Write or Edit by any other subagent onto the stage's handoff file is
    // refused too. `NotebookEdit` is not checked. Anything else is untouched.
    if (payload.tool_name === 'Write' || payload.tool_name === 'Edit') {
        const scope = { agentType: payload.agent_type, root, file: targetOf(payload), mine: withCheckout(root, mine, registry.launchRoot(payload)) };
        const reason = (payload.tool_name === 'Write' ? brainWriteReason(scope) : null)
            || handoffWriteReason(Object.assign({ agentId: payload.agent_id }, scope));
        if (reason) {
            refuse(reason);
            return;
        }
    }

    // A third matcher, `Edit|Write|NotebookEdit`, checked before the collision
    // guard below and independent of `guard` mode entirely: during a stage
    // handed to a stage agent, the controller's own write is refused outright
    // rather than asked about, because the whole point of a controlled stage
    // is that the controller dispatches, relays a path and asks — it does not
    // edit. `agent_id` absent is the main thread, read the same way the
    // Bash|PowerShell matcher above reads it. The profile is read through
    // `profileFor` in lib/profile.js, the way every other hook reads it.
    const scratch = mine ? scratchDir(root, withCheckout(root, mine, registry.launchRoot(payload)), payload.session_id) : null;
    if (!payload.agent_id && WRITE_TOOLS.has(payload.tool_name) && !asksBrief(root, targetOf(payload)) && !inScratch(root, scratch, targetOf(payload))) {
        let controlled = false;
        try {
            const values = profileLib.profileFor(root, mine).values;
            controlled = controlling(mine.stage, values);
        } catch (e) { /* housekeeping */ }
        if (controlled) {
            refuse('fankeel: ' + mine.stage + ' is a controlled stage — its stage '
                + 'agent does the writing here, not the controller. Dispatch it, relay a path, ask.'
                + (scratch ? ' A file nobody asked to keep goes in ' + scratch + '/, which Write and Edit reach.' : ''));
            return;
        }
    }

    // guard-14: the shell branch's `rules` stop by another tool. An Edit or
    // Write onto a profile file — the project's .fankeel/profile.json or the
    // machine's <configDir>/fankeel/profile.json — while this task is
    // pre-answered asks, or is refused and queued while the user is away or
    // after the plan gate's handover.
    // Below the controlled-stage deny, which beats it as it does for a shell
    // command. Only the queued deny is recorded: hooks/budget.js clears an
    // approved ask's entry for a shell command only, so a recorded Edit ask
    // would keep saying 停在… after it ran.
    if (payload.tool_name === 'Write' || payload.tool_name === 'Edit') {
        let stop = null;
        let view = null;
        try {
            view = childAway(mine, payload);
            stop = preanswerFileStop(view || mine, targetOf(payload));
        } catch (e) { /* housekeeping: the edit goes to the user's own rules */ }
        if (stop) {
            const away = Boolean(view) || Number.isFinite(mine.leavingAt) || registry.handedOver(mine);
            process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: away ? 'deny' : 'ask', permissionDecisionReason: stop } }));
            intercept('rules', away ? 'queued' : 'ask', { digest: payload.tool_name + ' ' + targetOf(payload) });
            if (away) {
                try {
                    const extra = { cwd: payload.cwd, head: payload.cwd ? headAt(payload.cwd) : null, queued: true };
                    registry.setStopped(root, payload.session_id, 'rules', payload.tool_name + ' ' + targetOf(payload), extra);
                } catch (e) { /* housekeeping */ }
            }
            return;
        }
    }

    // Design §9 (task-20261127T011637): a front-end file inside a task waits
    // on design.md — frontendSituationReason below. After the controlled-stage
    // deny and the pre-answer ask, which beat it as they beat the collision guard.
    if (payload.tool_name === 'Write' || payload.tool_name === 'Edit') {
        const reason = frontendSituationReason(root, mine, payload);
        if (reason) {
            refuse(reason);
            return;
        }
    }

    // A fourth matcher, `Agent|Task` — both names, because which one the host
    // sends for the subagent tool was not verified when this was added. It
    // denies two dispatches before they start. A model-less MODEL_LESS one
    // while a task is in progress (design §4). And a `fankeel-brain` dispatched
    // for a stage `stage.agents` does not name: it has no gate hooks/gate.js
    // will substitute, so the user would be asked the controller's placeholder
    // (2026-09-23, design). A profile that cannot be read lets that one through.
    if (payload.tool_name === 'Agent' || payload.tool_name === 'Task') {
        const type = baseAgent((payload.tool_input && payload.tool_input.subagent_type) || '');
        // The `mine.active` return above is not enough: /fankeel-ask and
        // /fankeel init write an active placeholder with no task (hooks/inject.js).
        // '' and 'inherit' name no model, as lib/title.js prefixFor reads them.
        // Denied, never rewritten: auto mode denies a call whose input a hook
        // rewrote (hooks/title.js:22), so a rewrite would not take there.
        const model = (payload.tool_input || {}).model;
        const named = typeof model === 'string' && model !== '' && model !== 'inherit';
        if (MODEL_LESS.has(type) && typeof mine.task === 'string' && mine.task && !named) {
            refuse(modelReason(root, mine));
            return;
        }
        if (type === 'fankeel-mockup') {
            const reason = mockupSituationReason(root, mine, payload);
            if (reason) refuse(reason);
            return;
        }
        if (type !== 'fankeel-brain') return;
        let values;
        try {
            values = profileLib.profileFor(root, mine).values;
        } catch (e) { return; }
        if (controlling(mine.stage, values)) return noteDispatch(root, payload, mine);
        const listed = Array.isArray(values['stage.agents']) && values['stage.agents'].length ? values['stage.agents'].join(',') : 'none';
        refuse('fankeel: `' + (mine.stage || 'no stage') + '` is not on stage.agents (' + listed
            + '), so no fankeel-brain runs it and its gate would never be substituted. Do the stage here, in this session.');
        return;
    }

    if (!guardMode(mine)) return;

    const file = targetOf(payload);
    if (!file) return;

    const others = registry.readActive(root).filter((e) => e.sessionId !== payload.session_id);
    if (!others.length) return;

    // The official session directory, read once and only after every cheap gate
    // above has answered: no entry, no guard, no path, nobody else in this
    // registry. A session that never asked to be guarded never opens it, and a
    // session with no entry at all pays one failed `readSession` and exits.
    const liveState = live.readLive(live.liveConfigDir(), payload.session_id);

    // The session id goes in so the refusal can print a command that runs as
    // printed. Nothing reaches here without one: `readSession` returns null for a
    // missing id and the entry check above has already returned.
    // away-12: while the user is away on purpose a collision ask would wait on
    // nobody — awayVerdict makes it a deny, queued for the 收工清單 like a hard stop.
    // away-13: a subagent whose leavingAt a prompt cleared is still away (childAway).
    let view = null;
    try { view = childAway(mine, payload); } catch (e) { view = null; }
    const verdict = awayVerdict(view || mine, decide({ mine, sessionId: payload.session_id, others, root, file, liveState }));
    if (!verdict) return;

    process.stdout.write(JSON.stringify({
        hookSpecificOutput: {
            hookEventName: 'PreToolUse',
            permissionDecision: verdict.decision,
            permissionDecisionReason: verdict.reason,
        },
    }));
    if (verdict.decision === 'ask' || verdict.decision === 'deny') intercept('claim', verdict.queued ? 'queued' : verdict.decision, { digest: payload.tool_name + ' ' + file });
    if (verdict.queued) {
        try {
            registry.setStopped(root, payload.session_id, 'claim', payload.tool_name + ' ' + file, { cwd: payload.cwd, head: payload.cwd ? headAt(payload.cwd) : null, queued: true });
        } catch (e) { /* housekeeping */ }
    }
}

// build-4: a controlled build's brain dispatch is noted with what its prompt
// sends it for, so hooks/brief.js can number the mark from the prompt though
// the brain's transcript is not on disk when that hook runs. Prints nothing:
// the dispatch goes ahead.
function noteDispatch(root, payload, mine) {
    if (mine.stage !== 'build') return;
    try {
        registry.queueDispatch(root, payload.session_id, caseOfPrompt(payload.tool_input && payload.tool_input.prompt));
    } catch (e) { /* housekeeping */ }
}

// Design §4: the refusal names the floor this task's profile sets, as
// lib/profile.js resolves it; a profile that cannot be read names the builtin.
function modelReason(root, mine) {
    let floor = profileLib.KEYS['dispatch.floor'].builtin;
    try {
        floor = profileLib.profileFor(root, mine).values['dispatch.floor'] || floor;
    } catch (e) { /* the builtin floor */ }
    return 'fankeel: 帶 model 重派 — 批次與讀檔用 sonnet，要下判斷的用 opus（dispatch.floor ' + floor + '）';
}

// Design §6 (task-20261118T051205): a fankeel:fankeel-mockup is dispatched only once
// this task's design.md has a `## Situation` with its `confirmed:` line, as
// hooks/gate.js holds a stage gate to its report. Design §5 (task-20261119T094337):
// then the entry gate's `mockup:` / `direction:` lines in the last Situation
// decide it — lib/situation.js entryProblem. A design.md that cannot be read is
// one with no section. The module is required here, not at the top, so a
// missing one lets the dispatch through.
function mockupSituationReason(root, mine, payload) {
    let file = null;
    let text = '';
    try {
        file = handoffPath(root, withCheckout(root, mine, registry.launchRoot(payload)), 'design');
        text = file ? fs.readFileSync(file, 'utf8') : '';
    } catch (e) { text = ''; }
    const where = file || 'design.md';
    let problem = null;
    try {
        const situation = require('../lib/situation.js');
        problem = situation.situationProblem(text);
        if (problem) {
            return 'fankeel: no fankeel-mockup before the situation is confirmed in ' + where + '. '
                + problem.replace(/^fankeel: /, '');
        }
        problem = situation.entryProblem(text, (payload.tool_input || {}).prompt);
    } catch (e) { return null; }
    if (!problem) return mockupGuideReason(payload);
    return 'fankeel: no fankeel-mockup past the entry gate in ' + where + '. '
        + problem.replace(/^fankeel: /, '');
}

// R1 (task-20261129T142248, docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §1):
// past the entry gate — so `mockup:` is `one` or `sketches`, never `none` —
// the mockup is dispatched only after this session Read the drawing rules.
// Both transcripts are asked: a subagent's payload carries its parent's
// transcript_path plus its own agent_id (lib/handoff.js agentTranscript).
// No transcript that can be read is no evidence either way, and lets it go.
const MOCKUP_GUIDE = 'skills/fankeel-design/mockup.md';

// true: a Read of MOCKUP_GUIDE is in the file; false: the file read and has
// none; null: the file could not be read.
function readsMockupGuide(file) {
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return null; }
    if (!text.includes('mockup.md')) return false;
    for (const line of text.split('\n')) {
        if (!line.includes('mockup.md') || !line.includes('"Read"')) continue;
        let entry;
        try { entry = JSON.parse(line); } catch (e) { continue; }
        const content = entry && entry.message && Array.isArray(entry.message.content) ? entry.message.content : [];
        for (const b of content) {
            if (!b || b.type !== 'tool_use' || b.name !== 'Read') continue;
            const p = String((b.input && b.input.file_path) || '').replace(/\\/g, '/');
            if (p === MOCKUP_GUIDE || p.endsWith('/' + MOCKUP_GUIDE)) return true;
        }
    }
    return false;
}

function mockupGuideReason(payload) {
    const files = [payload.transcript_path, agentTranscript(payload.transcript_path, payload.agent_id)]
        .filter((f) => typeof f === 'string' && f);
    let readable = false;
    for (const f of files) {
        const r = readsMockupGuide(f);
        if (r === true) return null;
        if (r === false) readable = true;
    }
    if (!readable) return null;
    return 'fankeel: no fankeel-mockup before ' + MOCKUP_GUIDE + ' is read in this session. '
        + 'design.md\'s `mockup:` line asks for a drawing, and the rules for drawing it are in that file: '
        + 'Read `' + MOCKUP_GUIDE + '` (the copy under the plugin root), then dispatch again.';
}

// Design §9 (task-20261127T011637), the user's 11-27 choice 分大小: an Edit or
// Write of a front-end file — `station-ui/**`, or a render.json page's `src`
// that `untraced` does not name — inside a task is held to this task's
// design.md, as lib/situation.js frontendProblem judges it. An edit that adds
// a `data-block` the file did not have is a new page or block and needs a
// confirmed `## Situation` and a block table; any other needs only a
// `fix: <page>#<block> · Q<n> — <what>` line. The path is tried against the launch
// directory first, so a worktree session's file reads as its checkout's.
// A session with no task, or a module that will not load, lets the edit through.
function frontendSituationReason(root, mine, payload) {
    if (!mine || typeof mine.task !== 'string' || !mine.task) return null;
    const file = targetOf(payload);
    if (!file) return null;
    let situation;
    try { situation = require('../lib/situation.js'); } catch (e) { return null; }
    const launch = registry.launchRoot(payload);
    let base = null;
    let rel = null;
    for (const dir of [launch, root]) {
        rel = relPath(dir, file);
        if (rel) { base = dir; break; }
    }
    if (!rel) return null;
    let targets = null;
    try {
        targets = situation.targetsOf(fs.readFileSync(path.join(base, '.fankeel', 'render.json'), 'utf8'));
    } catch (e) { targets = null; }
    if (!situation.frontendFile(rel, targets)) return null;
    const input = payload.tool_input || {};
    let before = '';
    try { before = fs.readFileSync(path.resolve(base, file), 'utf8'); } catch (e) { before = ''; }
    const after = payload.tool_name === 'Write' ? input.content : input.new_string;
    let design = null;
    let text = '';
    try {
        design = handoffPath(root, withCheckout(root, mine, launch), 'design');
        text = design ? fs.readFileSync(design, 'utf8') : '';
    } catch (e) { text = ''; }
    try {
        return situation.frontendProblem(text, { rel, added: situation.newBlocks(rel, before, after), design: design || 'design.md' });
    } catch (e) { return null; }
}

// Deliberately silent. Whatever went wrong, the edit still has to be allowed
// to reach the user's own permission rules.
run(main);
