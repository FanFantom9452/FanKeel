#!/usr/bin/env node
'use strict';

// SubagentStop and SubagentStart, for the Pane's agent tree only: a stop
// records when that agent stopped, a start takes the record away again — a
// SendMessage to a stopped agent starts it once more. It never reads or
// writes the registry's `inflight` marks; docs/90-agent/reference/subagents.md
// says why no SubagentStop clears those.
//
// Same rules as every hook here: exit 0 on every path, and nothing at all for
// a session that owns no active task. Two things go to stdout, both SubagentStop
// refusals below: a stage agent stopping on a background shell it still owes a
// result for, and a final message past RETURN_CAP.

const fs = require('node:fs');
const path = require('node:path');
const registry = require('../lib/registry.js');
const { handoffPath, withCheckout, markFiles, newestCommit } = require('../lib/handoff.js');
const { markEnded, clearEnded } = require('../lib/agentends.js');
const { RETURN_CAP, newestPlan } = require('../lib/render.js');
const { run, parse } = require('../lib/hook.js');
const { allShellsOf, tasksDirOf } = require('../lib/shells.js');
const { sessionDirOf } = require('../lib/usage.js');

const SUITE = path.join(__dirname, '..', 'scripts', 'suite.js').replace(/\\/g, '/');

// 2026-11-04 (task-20261104T042157): three times a build close brain started
// the fast suite with run_in_background and ended its turn on it; the harness
// did not always wake it when the shell ended, and the controller's await sat
// out two 30-minute timeouts. A brain that has written neither its handoff nor
// a commit file since its dispatch mark, and has a background shell of its own
// still running, is refused the stop once (stop_hook_active lets the next one
// through: re-measured on CLI 2.1.332 (2026-11-30), the SubagentStop after a
// block arrived with stop_hook_active true) and told which shell to block on.
function ownTranscript(payload) {
    if (typeof payload.agent_transcript_path === 'string' && payload.agent_transcript_path) return payload.agent_transcript_path;
    const dir = sessionDirOf(payload.transcript_path);
    return dir ? path.join(dir, 'subagents', 'agent-' + payload.agent_id + '.jsonl') : null;
}

function mtimeOf(file) {
    try { return fs.statSync(file).mtimeMs; } catch (e) { return null; }
}

function pendingShell(payload, root, mine) {
    if (payload.hook_event_name !== 'SubagentStop' || payload.stop_hook_active === true) return null;
    if (!/fankeel-brain$/.test(String(payload.agent_type || ''))) return null;
    if (typeof payload.transcript_path !== 'string' || !payload.transcript_path) return null;
    const mark = registry.inflights(mine).find((m) => m.agentId === payload.agent_id);
    if (!mark || !Number.isFinite(mark.at)) return null;
    const own = ownTranscript(payload);
    if (!own || !fs.existsSync(own)) return null;
    const files = markFiles(root, withCheckout(root, mine, registry.launchRoot(payload)) || mine, mark, own, newestPlan(root, mine.started));
    const handoffAt = files.handoff ? mtimeOf(files.handoff) : null;
    if ((handoffAt !== null && handoffAt > mark.at) || newestCommit(files.commit, mark.at)) return null;
    const running = allShellsOf(own, tasksDirOf(payload.transcript_path, payload.session_id)).filter((s) => s.state === 'running');
    if (!running.length) return null;
    const named = running.map((s) => '`' + s.label + '` (' + s.id + ', output ' + s.output.replace(/\\/g, '/') + ')').join(', ');
    return 'fankeel: you are ending your turn while ' + (running.length === 1 ? 'a background shell you started still runs: ' : 'background shells you started still run: ') + named
        + ' — and you have written neither ' + String(files.handoff || 'your handoff').replace(/\\/g, '/') + ' nor a commit file since you were dispatched. A shell ending does not reliably wake you, and the controller waits on your files.'
        + ' Block on it now in the foreground: for the suite, `node ' + SUITE + ' --session ' + payload.session_id + ' --wait <sha>` (run it again while it prints `still running`);'
        + ' for any other shell, read its output file until it ends, or run the command again in the foreground. Then finish the stage and write your handoff.';
}

// spend-6: a return stays in the parent's context for the rest of its session.
// Past RETURN_CAP the stop is refused once — stop_hook_active says this stop
// already followed a refusal, so it passes. The judge is left alone: its long
// answer is the record judge.js files (agents/fankeel-judge.md), and
// lib/render.js already leaves RETURN_RULES[0] out of its brief.
function overCap(payload) {
    if (payload.hook_event_name !== 'SubagentStop' || payload.stop_hook_active === true) return null;
    if (/fankeel-judge$/.test(String(payload.agent_type || ''))) return null;
    const text = typeof payload.last_assistant_message === 'string' ? payload.last_assistant_message : '';
    if (text.length <= RETURN_CAP) return null;
    return 'fankeel: your final message is ' + text.length + ' characters, over the ' + RETURN_CAP
        + ' a return may hold, and it stays in the parent\'s context for the rest of the session. Send it again under '
        + RETURN_CAP + ': conclusions and their path:line evidence, no narration. If you can write files, put the detail in one and name its path.';
}

// leave-1 (docs/90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md):
// a stage agent that stops without writing its hand-off ended the task with no
// trace. The line is only for an agent the session marked in flight at its
// current stage, whose hand-off file is not newer than that mark.
function strandedLine(root, mine, agentId) {
    const mark = registry.inflights(mine).find((m) => m && m.stage === mine.stage && m.agentId === agentId);
    if (!mark) return null;
    const lap = Number.isInteger(mark.lap) && mark.lap > 0 ? mark.lap : undefined;
    const group = mine.stage === 'build' && Number.isInteger(mark.group) ? mark.group : undefined;
    const file = handoffPath(root, mine, mine.stage, lap, group);
    if (!file) return null;
    try {
        if (fs.statSync(file).mtimeMs > (Number.isFinite(mark.at) ? mark.at : 0)) return null;
    } catch (e) { /* no hand-off written yet */ }
    const gates = Array.isArray(mine.gates) ? mine.gates : [];
    const last = gates[gates.length - 1];
    const gate = last ? (last.header || last.question || '?') + ' → ' + (last.picked == null ? 'unanswered' : last.picked) : 'none';
    return 'brain returned with no hand-off — stage ' + mine.stage + '; last gate: ' + gate + '; stopped: ' + registry.stoppedOf(mine).length;
}

function main(raw) {
    const payload = parse(raw);
    if (!payload || typeof payload.agent_id !== 'string' || !payload.agent_id) return;
    const root = registry.rootFor(payload);
    const mine = registry.readSession(root, payload.session_id);
    if (!mine || mine.active !== true) return;
    let refused = null;
    try {
        refused = pendingShell(payload, root, mine);
    } catch (e) {
        process.stderr.write('fankeel agent-end: ' + e.message + '\n');
    }
    refused = refused || overCap(payload);
    if (refused) {
        process.stdout.write(JSON.stringify({ decision: 'block', reason: refused }));
        return;
    }
    try {
        if (payload.hook_event_name === 'SubagentStop') {
            markEnded(root, payload.session_id, payload.agent_id, Date.now());
            const line = strandedLine(root, withCheckout(root, mine, registry.launchRoot(payload)) || mine, payload.agent_id);
            if (line) registry.update(root, payload.session_id, (d) => { d.brainEnded = { at: Date.now(), agent: payload.agent_id, line }; return true; });
        } else if (payload.hook_event_name === 'SubagentStart') {
            clearEnded(root, payload.session_id, payload.agent_id);
            registry.update(root, payload.session_id, (d) => {
                if (!d.brainEnded || d.brainEnded.agent !== payload.agent_id) return false;
                delete d.brainEnded;
                return true;
            });
        }
    } catch (e) {
        process.stderr.write('fankeel agent-end: ' + e.message + '\n');
    }
}

run(main);
