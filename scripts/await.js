#!/usr/bin/env node
'use strict';

// Waits, in the background, on the stage agent a controller has just
// dispatched or messaged, and prints one line saying what to do next — on a
// gate handoff, `gate page:` and `phone:` under it if a station answers. The
// controller runs it with Bash `run_in_background` after every dispatch and
// every SendMessage and ends its turn: this script exiting is what hands the
// turn back, so a hand-back that never arrives — twice on 2026-09-23 — no
// longer strands the stage. docs/plans/2026-09-23-controller-await-design.md §1.
//
//   node await.js --session <id> [--root <dir>] [--since <file>] [--idle <s>] [--timeout <s>] [--park <s>]
//
// Everything else is read off the session's record: the stage, its handoff and
// commit files, and the stage agent's id (`inflight`, written by
// hooks/brief.js). A handoff or commit file counts only when it is newer than
// `--since`, which defaults to the stage's answer file, so a report the user
// has already answered is not news.

const fs = require('node:fs');
const path = require('node:path');
const util = require('node:util');
const { stageGate } = require('../lib/stagegate.js');
const { readObject } = require('../lib/json.js');
const registry = require('../lib/registry.js');
const { answerPath, awaitHandoff, newestCommit, launched, waiterOf, handedBack, wokenAndStopped, workflowOf, fanoutOf, readGate, withCheckout, markFiles, scratchDir, tailEntries } = require('../lib/handoff.js');
const { newestPlan, gateLinks } = require('../lib/render.js');
const { transcriptOf } = require('../lib/detail.js');
const { sessionDirOf, agentFiles } = require('../lib/usage.js');
const { configDirOf } = require('../lib/profile.js');
const { readServeRecord, probe } = require('../lib/serve.js');
const { readEnds } = require('../lib/agentends.js');
const { outstanding } = require('../lib/children.js');
const { allShellsOf, tasksDirOf } = require('../lib/shells.js');

const USAGE = 'await.js: usage: await.js --session <id> [--root <dir>] [--since <file>] [--idle <seconds>] [--timeout <seconds>] [--park <seconds>] [--agent <id>] | await.js --resume <agent id> --session <id> [--root <dir>]';
const COMMIT_SCRIPT = path.join(__dirname, 'commit.js').replace(/\\/g, '/');
const AWAIT_SCRIPT = path.join(__dirname, 'await.js').replace(/\\/g, '/');
const STATION_SCRIPT = path.join(__dirname, 'station.js').replace(/\\/g, '/');
// cache-1 (survey 2026-11-18): the prompt cache lives five minutes. A
// SendMessage to an agent idle longer writes its whole context into the
// cache again — bae6cf91 had ten agents do it, up to 2.7 times over — so past
// this a fresh dispatch with the handoff path is the cheaper resume.
const FRESH_AFTER_MS = 5 * 60 * 1000;

// cache-3 (task-20261118T155556 design): a report carrying `fanout: <file>`
// hands its controller the agents it would otherwise wait on itself, each
// woken past the cache. Every item's agent writes its result to
// `fanout-result-<stage>-<n>-<k>.md` (k from 1, in item order) in the task's
// scratch — the one directory lib/guard.js lets a read-only agent's Bash
// write into — so both ways of resuming carry paths and nothing else.
function fanoutItems(file) {
    try {
        const items = JSON.parse(fs.readFileSync(file, 'utf8'));
        return Array.isArray(items) ? items : [];
    } catch (e) {
        return [];
    }
}

function fanoutResults(scratch, file, count) {
    const stem = path.basename(file).replace(/^fanout-/, '').replace(/\.json$/, '');
    const dir = scratch || path.dirname(file);
    return Array.from({ length: count }, (_, i) => path.join(dir, 'fanout-result-' + stem + '-' + (i + 1) + '.md').replace(/\\/g, '/'));
}

const RESULT_SAID = (file) => '\n\nWrite your whole result to ' + file + ' (Write, or a Bash heredoc if you have no Write tool) and return only that path.';

// One ready Agent call per item, its prompt ending in where the result goes,
// so the controller reads no file and types nothing of its own to send them.
function fanoutSaid(fan, o) {
    const items = fanoutItems(fan);
    if (!items.length) return 'fanout ' + fan + ' — it holds no items that parse: SendMessage agent ' + (o.agentId || '?') + ' that its fanout file could not be read, so it sends them itself.';
    const results = fanoutResults(o.scratch, fan, items.length);
    return 'fanout ' + fan + ' — send the ' + items.length + ' `agent` lines below as ' + items.length + ' Agent calls in one response, each line\'s JSON as that call\'s input exactly;'
        + ' each agent writes its result to the file its prompt names and returns only that path.'
        + items.map((it, i) => '\nagent ' + (i + 1) + '/' + items.length + ': ' + JSON.stringify({
            description: String(it.label), subagent_type: it.agentType, model: it.model, prompt: String(it.prompt) + RESULT_SAID(results[i]),
        })).join('');
}

// The flags in USAGE only. Null for anything else, which prints the usage line.
function parseArgs(argv) {
    // idle was 120 (two minutes) until 2026-09-23, the same number as the
    // Claude Code harness's own default foreground-Bash timeout — so one
    // ordinary foreground Bash call from the stage agent itself (not a child
    // it dispatched) that ran close to that ceiling was fatally coincident
    // with this threshold: the harness's tool_result can land ~121-125 wall-
    // clock seconds after the tool_use, past await.js's old 120s idle mark,
    // so the idle check fired and read `lost` before the real result arrived.
    // 180 (three minutes) clears the observed 121.5s gap with 58+ seconds of
    // margin. docs/reports/2026-09-23-brain-wakeup.md.
    let values;
    try {
        ({ values } = util.parseArgs({
            args: argv,
            strict: true,
            options: { session: { type: 'string' }, root: { type: 'string' }, since: { type: 'string' }, agent: { type: 'string' }, idle: { type: 'string' }, timeout: { type: 'string' }, park: { type: 'string' }, resume: { type: 'string' } },
        }));
    } catch {
        return null;
    }
    const opts = { idle: 180, timeout: 1800, park: 300, ...values };
    for (const key of ['idle', 'timeout', 'park']) {
        if (values[key] === undefined) continue;
        const n = Number(values[key]);
        if (!(n > 0)) return null;
        opts[key] = n;
    }
    return opts.session ? opts : null;
}

// What `awaitHandoff` is given, from the record. The agent counts as lost
// only when its own transcript exists: an agent nobody can find is never
// judged. `inflights(data)` may hold more than one mark once a build runs
// several brains at once (docs/90-agent/plans/2026-09-28-agent-lifetime-design.md
// §1); `--agent` says which one this call watches, and without it the newest
// mark by `at` is the one watched (the later entry on a tie): the controller
// that just dispatched a brain is waiting on that one.
function waitFor(opts, env) {
    const root = opts.root ? registry.resolveRoot(opts.root) : registry.rootFor({ cwd: process.cwd() });
    const data = withCheckout(root, registry.readSession(root, opts.session), registry.launchRoot());
    if (!data) return { error: 'no session ' + opts.session + ' under ' + root };
    const running = registry.inflights(data).filter((m) => m.stage === data.stage);
    if (opts.agent && !running.some((m) => m.agentId === opts.agent)) return { error: 'no in-flight mark for agent ' + opts.agent + ' at stage ' + data.stage };
    const newest = running.reduce((best, m) => (!best || (Number.isFinite(m.at) ? m.at : 0) >= (Number.isFinite(best.at) ? best.at : 0) ? m : best), null);
    const mark = opts.agent ? running.find((m) => m.agentId === opts.agent) : newest;
    const agentId = mark && typeof mark.agentId === 'string' && mark.agentId ? mark.agentId : null;
    const dir = agentId ? sessionDirOf(transcriptOf(data.configDir || configDirOf(env), opts.session)) : null;
    const own = dir ? path.join(dir, 'subagents', 'agent-' + agentId + '.jsonl') : null;
    // build-19: markFiles takes the plan the brain's own prompt names over
    // newestPlan; that transcript may not be on disk yet, so the commit
    // candidates are read again on every check rather than once here.
    const fallback = newestPlan(root, data.started);
    const { lap, kind, group, handoff, commit } = markFiles(root, data, mark, own, fallback);
    if (!handoff) return { error: 'session ' + opts.session + ' has no stage or no started time, so no handoff path' };
    let since = 0;
    try {
        since = fs.statSync(opts.since || answerPath(root, data, data.stage, lap)).mtimeMs;
    } catch (e) {
        // Nothing answered yet — or the answer file was never written, which
        // hooks/resume.js now says with `<stage>-answer.miss.json`. Either way a
        // report older than the dispatch is not the reply to it.
        if (mark && Number.isFinite(mark.at)) since = mark.at;
    }
    // A group mark is re-set when its report hands a workflow over and on every
    // SendMessage delivery, and neither writes an answer file: a report no newer
    // than the mark is the one already handed over.
    // dispatch.workflow: a survey, verify or audit report carrying `workflow:`
    // is the same case. The SendMessage that brings `Workflow returned:` back
    // re-marks the brain (hooks/brief.js), and an earlier gate's answer file
    // is older than both, so without the mark the same script went out twice.
    // cache-3: a `fanout:` report is the same case — the brain is waiting on its items' results.
    if ((group !== undefined || workflowOf(handoff) || fanoutOf(handoff)) && mark && Number.isFinite(mark.at)) since = Math.max(since, mark.at);
    const activity = own ? () => (fs.existsSync(own) ? agentFiles(dir) : []) : () => [];
    // `parked`: the agent's own stop (hooks/agent-end.js) came after its mark,
    // it launched background shells and every one has ended. Its last sign of
    // life is the later of that stop and the shells' output files; a shell
    // still running is a wake still to come, so it is never parked.
    const tasksDir = dir ? tasksDirOf(dir + '.jsonl', opts.session) : null;
    const parked = () => {
        if (!own || !fs.existsSync(own)) return null;
        const endedAt = readEnds(root, opts.session)[agentId];
        if (!Number.isFinite(endedAt) || !(mark && Number.isFinite(mark.at) && endedAt >= mark.at)) return null;
        const shells = allShellsOf(own, tasksDir);
        if (!shells.length || shells.some((s) => s.state === 'running')) return null;
        return { last: Math.max(endedAt, ...shells.map((s) => s.mtimeMs || 0)), shells: shells.map((s) => s.label) };
    };
    // await-28: woken by a SendMessage after it had already handed back,
    // then stopped again with nothing still out (lib/handoff.js wokenAndStopped).
    const woken = () => Boolean(own && mark && fs.existsSync(own))
        && wokenAndStopped(own, mark.at, readEnds(root, opts.session)[agentId], outstanding(root, opts.session, agentId, dir + '.jsonl'));
    // await-30: set by `returned` below the moment a refused hand-back has
    // sat quiet past --idle with nothing out, so main can tell that
    // `returned` from a hand-back that went through.
    let unsentHit = null;
    const unsentNow = (now = Date.now()) => {
        if (!own || !fs.existsSync(own) || handedBack(own, since)) return null;
        let quiet;
        try { quiet = now - fs.statSync(own).mtimeMs; } catch (e) { return null; }
        if (quiet < opts.idle * 1000) return null;
        if (launched(own).length || outstanding(root, opts.session, agentId, dir + '.jsonl', now).length) return null;
        const text = refusedText(own, since);
        return text ? { text, quiet } : null;
    };
    return {
        root, handoff, commit: own ? () => markFiles(root, data, mark, own, fallback).commit : commit, since, agentId, group, lap, kind, activity,
        idleMs: opts.idle * 1000, timeoutMs: opts.timeout * 1000, parkMs: opts.park * 1000, parked,
        stage: data.stage, session: opts.session, configDir: data.configDir || configDirOf(env),
        // cache-3: where a fanout item's agent writes its result.
        scratch: scratchDir(root, data, opts.session),
        waiting: () => (own ? launched(own) : []),
        // A hand-back counts only after the report was last written: an earlier turn's is not this one.
        handedBack: own ? () => {
            let wrote = 0;
            try { wrote = fs.statSync(handoff).mtimeMs; } catch (e) { /* no report yet */ }
            return handedBack(own, Math.max(since, wrote));
        } : null,
        own,
        // await-26: a hand-back after `after` (the wait's own start) with nothing newer written ends the wait as `returned`.
        // await-30: so does a refused hand-back left quiet past --idle; main prints that one as `stalled`.
        returned: own ? (after) => handedBack(own, Math.max(since, after || 0)) || woken() || Boolean(unsentHit || (unsentHit = unsentNow())) : null,
        unsentOf: () => unsentHit,
        dir, marks: running,
        workflow: () => Boolean(workflowOf(handoff) || fanoutOf(handoff)),
        worktrees: () => (own ? launched(own) : []).map((id) => path.join(root, '.claude', 'worktrees', 'agent-' + id)).filter((p) => fs.existsSync(p)),
        // cache-2: the background shells the agent launched, for the `wake:` line.
        shells: () => (own && tasksDir && fs.existsSync(own) ? allShellsOf(own, tasksDir) : []),
    };
}

// A stage agent that dies leaves nothing behind but the await line, and the
// line is gone with the turn. This writes what happened beside the handoff it
// never wrote, so the next dispatch — or the user — reads the mode and what to
// try, and a second failure in a row says to stop retrying rather than loop.
function failedPath(handoff) {
    return handoff.replace(/\.md$/, '-failed.md');
}

function writeFailure(state, o) {
    const file = failedPath(o.handoff);
    let count = 1;
    try {
        const prior = /^count: (\d+)$/m.exec(fs.readFileSync(file, 'utf8'));
        if (prior) count = Number(prior[1]) + 1;
    } catch (e) {
        // Anything but a missing file means the count is unknown: say so rather than restart it.
        if (e.code !== 'ENOENT') return null;
    }
    const next = state === 'stalled' && o.unsent ? 'read ' + (o.unsent.file || 'its transcript\'s last text') + ' as its report; stalled again, stop it and dispatch a fresh one naming that file'
        : state === 'stalled' ? (count >= 2 ? 'stop it and dispatch a fresh one listing the commits since the stage began and its worktrees'
            : 'SendMessage the agent once; stalled again, stop it and dispatch a fresh one')
        : count >= 2 ? 'stop retrying and ask the user — two failures in a row'
        : state === 'lost' ? 'dispatch a fresh stage agent with the same line'
        : state === 'parked' ? 'dispatch a fresh stage agent with the same line and the last handoff path'
        : 'run await again';
    try {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, ['mode: ' + state, 'agent: ' + (o.agentId || '?'), 'at: ' + new Date().toISOString(),
            'count: ' + count, 'next: ' + next, ''].join('\n'));
    } catch (e) { return null; }
    return file;
}

// away-13: the asks that held the 11-19 build for 3.25 hours came from
// hooks/guard.js itself — its `delete` hard stop asked (intercepts
// 2026-11-19T17:59:30Z, 20:01:21Z, 2026-11-20T03:34:24Z, decision `ask`),
// and every such ask is in the record's `stopped` list (registry.setStopped)
// until hooks/budget.js clears it on approval. A child whose transcript ends
// on that very call is the one hanging; a queued entry was denied, not asked.
const HUNG_MIN_MS = 60 * 1000;
const TAIL_BYTES = 65536;
const TAIL_MAX_BYTES = 8 * 1024 * 1024;

// Reads progressively larger tails until the last line is whole (a newline
// precedes it), so one huge tool_use row (a long Write) is still parsed.
function lastRow(file) {
    let buf;
    try {
        const fd = fs.openSync(file, 'r');
        try {
            const size = fs.fstatSync(fd).size;
            let len = Math.min(size, TAIL_BYTES);
            for (;;) {
                buf = Buffer.alloc(len);
                fs.readSync(fd, buf, 0, len, size - len);
                const body = buf.toString('latin1').replace(/\s+$/, '');
                if (len >= size || len >= TAIL_MAX_BYTES || body.includes('\n')) break;
                len = Math.min(size, len * 4, TAIL_MAX_BYTES);
            }
        } finally {
            fs.closeSync(fd);
        }
    } catch (e) { return null; }
    const lines = buf.toString('utf8').split(/\r?\n/).filter((l) => l.trim());
    try { return JSON.parse(lines[lines.length - 1]); } catch (e) { return null; }
}

function pendingCommands(row) {
    const content = row && row.message && Array.isArray(row.message.content) ? row.message.content : [];
    return content.filter((p) => p && p.type === 'tool_use' && p.input && typeof p.input.command === 'string').map((p) => p.input.command);
}

function hungAsks(o, now = Date.now()) {
    if (!o || !o.root || !o.session || !o.dir) return [];
    let data = null;
    try { data = registry.readSession(o.root, o.session); } catch (e) { return []; }
    const asked = registry.stoppedOf(data).filter((e) => e.queued !== true && Number.isFinite(e.at) && now - e.at >= HUNG_MIN_MS);
    if (!asked.length) return [];
    const sub = path.join(o.dir, 'subagents');
    let names = [];
    try { names = fs.readdirSync(sub).filter((n) => /^agent-.+\.jsonl$/.test(n)).sort(); } catch (e) { return []; }
    const out = [];
    for (const name of names) {
        const cmds = pendingCommands(lastRow(path.join(sub, name)));
        const hit = asked.find((e) => cmds.some((c) => c.slice(0, e.command.length) === e.command));
        if (hit) out.push({ agentId: name.slice('agent-'.length, -'.jsonl'.length), command: hit.command, minutes: Math.round((now - hit.at) / 60000) });
    }
    return out;
}

function hungSaid(o) {
    const list = hungAsks(o);
    if (!list.length) return '';
    return ' Hung: ' + list.map((h) => 'agent ' + h.agentId + '\'s tool call `' + h.command.split(/\r?\n/)[0].slice(0, 120)
        + '` has waited ' + h.minutes + ' minutes at a permission ask').join('; ')
        + ' — nobody is there to answer it: answer it if you are back, else stop that agent and redo its step another way.';
}

// await-30 (build 第 3 輪, task-20261127T011637): a brain whose
// SubagentHandback was refused ("one report per result", the harness
// reading it as waiting on its own background work) ended its turn on a
// final text that never reached the controller. Its children had long
// returned, but another transcript in the session kept moving, so each wait
// ended `busy` and the next one waited again, printing nothing, for twenty
// minutes. Read off its own transcript alone: the last message is text with
// no tool call, a SubagentHandback result stamped after `since` came back
// refused (an error, or no `"success": true`). A hand-back that went through
// is ruled out by the caller (handedBack) before this is read.
function resultText(b) {
    return Array.isArray(b.content) ? b.content.map((c) => (c && c.text) || '').join('\n') : String(b.content || '');
}

function refusedText(own, since) {
    const blocks = (e) => (e && e.message && Array.isArray(e.message.content) ? e.message.content : []);
    const rows = (tailEntries(own) || []).filter((e) => e && (e.type === 'assistant' || e.type === 'user'));
    const last = rows[rows.length - 1];
    if (!last || last.type !== 'assistant' || blocks(last).some((b) => b && b.type === 'tool_use')) return null;
    const text = blocks(last).filter((b) => b && b.type === 'text' && typeof b.text === 'string').map((b) => b.text).join('\n').trim();
    if (!text) return null;
    const ids = new Set(rows.filter((e) => e.type === 'assistant').flatMap(blocks)
        .filter((b) => b && b.type === 'tool_use' && b.name === 'SubagentHandback').map((b) => b.id));
    const results = rows.filter((e) => e.type === 'user' && Date.parse(e.timestamp) > (since || 0))
        .flatMap(blocks).filter((b) => b && b.type === 'tool_result' && ids.has(b.tool_use_id));
    return results.length ? text : null;
}

function unsentPath(handoff) {
    return handoff.replace(/\.md$/, '-unsent.md');
}

// The text goes beside the handoff, so the line names a path rather than
// carrying the report into the controller's context.
function writeUnsent(o, text) {
    const file = unsentPath(o.handoff);
    try {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, text + '\n');
    } catch (e) { return null; }
    return file.replace(/\\/g, '/');
}

// The word first, so the controller's rule can name it; then what to do, so
// the rule does not have to carry every case under the injection's cap.
// `commitFile` is the candidate that actually matched — `o.commit` may be
// several paths, and only one of them was written. `o.group` tags the line
// with which brain it is about once a build runs more than one at a time;
// a call with nothing to tag (every other stage, and build with just one
// running) prints exactly the line it always did.
function lineFor(state, o, commitFile) {
    const tag = Number.isInteger(o.group) ? 'group ' + o.group + ', agent ' + (o.agentId || '?') + ': ' : '';
    if (state === 'handoff') {
        const script = workflowOf(o.handoff);
        if (script) return tag + 'workflow ' + script + ' — open it with `Workflow({ scriptPath: "' + script + '" })`, then SendMessage agent ' + (o.agentId || '?') + ' `Workflow returned:` and the result, exactly.';
        const fan = fanoutOf(o.handoff);
        if (fan) return tag + fanoutSaid(fan, o);
        return tag + 'handoff ' + o.handoff + ' — ask its gate as your rules say, unless you already asked it and the file has not changed since.';
    }
    if (state === 'commit') return tag + 'commit ' + commitFile + ' — run `node ' + COMMIT_SCRIPT + ' "' + commitFile + '"` from inside the repository its paths belong to and SendMessage the agent what it printed, exactly. After a `commit.js:` line, run await again with `--since "' + commitFile + '"` added.';
    if (state === 'parked') {
        const p = o.parked ? o.parked() : null;
        const last = fs.existsSync(o.handoff) ? o.handoff.replace(/\\/g, '/') : 'none written yet';
        return tag + 'parked ' + (o.agentId || '?') + ' — it ended its turn on its background shell ' + ((p && p.shells.map((l) => '`' + l + '`').join(', ')) || '?')
            + ', which has ended, and nothing has moved for ' + Math.round(o.parkMs / 60000) + ' minutes: the wake it was owed never came.'
            + ' Dispatch a fresh stage agent with the same line, naming the last handoff path: ' + last + '. Do not wait out the timeout.';
    }
    if (state === 'returned') return tag + 'returned ' + (o.agentId || '?') + ' — it handed back with no newer report or commit file: its Agent result is the reply, so act on that; no failure handoff, and no further await for it.';
    if (state === 'lost') return tag + 'lost ' + o.agentId + ' — the stage agent stopped with neither file written: dispatch a fresh one with the same line.' + hungSaid(o);
    if (state === 'stalled' && o.unsent) return tag + 'stalled ' + (o.agentId || '?') + ' — its SubagentHandback was refused and it ended its turn on a final text that never reached you;'
        + ' nothing it dispatched is still out and its transcript has been quiet ' + Math.round(o.unsent.quiet / 60000) + ' minutes. Its last text: ' + (o.unsent.file || 'not written')
        + '. Read that file as its report and act on it as you would its Agent result; if it is not the whole report, run `node ' + AWAIT_SCRIPT + ' --resume ' + (o.agentId || '?')
        + ' --session ' + o.session + '` and do what its line says.';
    if (state === 'stalled') return tag + 'stalled ' + (o.agentId || '?') + ' — it launched ' + (o.waiting || []).join(', ')
        + ' and says it waits, but nothing was written for ' + Math.round(o.idleMs / 60000) + ' minutes.'
        // cache-1: the agent has been quiet for minutes, so the same cache question as a gate's answer.
        + ' Run `node ' + AWAIT_SCRIPT + ' --resume ' + (o.agentId || '?') + ' --session ' + o.session + '` first: on `send`, SendMessage it once to resume and run await again;'
        + ' on `fresh`, stop it and dispatch the fresh one it names, its prompt also listing the commits since this stage began and the uncommitted worktrees below;'
        + ' stalled a second time: stop it and dispatch a fresh one whose prompt lists the commits since this stage began and the uncommitted worktrees: '
        + ((o.worktrees || []).join(', ') || 'none') + '.' + hungSaid(o);
    if (state === 'busy') {
        const mine = o.own ? path.resolve(o.own) : null;
        const last = Math.max(0, ...(o.activity ? o.activity() : []).filter((f) => path.resolve(f) !== mine)
            .map((f) => { try { return fs.statSync(f).mtimeMs; } catch (e) { return 0; } }));
        return tag + 'busy ' + (o.agentId || '?') + ' — its subagents are still writing (last move ' + Math.max(0, Math.round((Date.now() - last) / 1000)) + 's ago); nothing is wrong: run await again.';
    }
    return tag + 'timeout — nothing moved in ' + Math.round(o.timeoutMs / 60000) + ' minutes: run await again.' + hungSaid(o);
}

// gate tab §1 (docs/90-agent/plans/2026-10-18-gate-tab-design.md) and
// gate-report §1 (docs/90-agent/plans/2026-11-28-gate-report-design.md): a
// stage that stops at a gate the station draws gets its gate page on the desk
// and on the phone, the two lines lib/render.js gateLinks builds, with a
// station answering (the record in `<configDir>/fankeel/serve.json`, probed
// for half a second). No answer: one line naming the command that starts it,
// so the controller prints that instead of the path or the report. A group
// brain's report, or a workflow or fan-out hand-over, prints nothing with a
// station up (lib/render.js injects the links at every stage) and the same
// one line with none, since nothing is injected then.
const PAGE_TAB = { survey: 'gate', design: 'gate', plan: 'gate', build: 'gate', verify: 'gate', audit: 'gate', land: 'gate' };
const PAGE_OPEN = ' Open its `gate page:` line below in a browser pane first, if you have one.';
const STATION_DOWN = 'station 沒開，啟動：`node ' + STATION_SCRIPT + ' serve`';
function pageLine(o) {
    const tab = PAGE_TAB[o.stage];
    if (!tab) return Promise.resolve('');
    const quiet = Number.isInteger(o.group) || Boolean(workflowOf(o.handoff)) || Boolean(fanoutOf(o.handoff));
    const record = readServeRecord(o.configDir);
    // probe resolves false for no record or a url that is not a string, and
    // never rejects; gateLinks' last line is its own rule, which the stage
    // rules already carry, so only the two url lines are kept.
    return probe(record).then((up) => {
        const links = (up ? gateLinks(record, o.session) : []).filter((l) => /^(gate page|phone): /.test(l));
        if (!links.length) return '\n' + STATION_DOWN;
        return quiet ? '' : '\n' + links.join('\n');
    });
}

// 2026-10-21 await-gate-crlf judgement: the controller copies a gate's
// `questions` and nothing else — hooks/gate.js compares only those — so they
// are printed here, parsed by the readGate the hook uses: one line, CRLF
// gone. A group brain's report or a workflow hand-over: nothing.
// await-13: fs.watch can fire while the handoff is still being written, so a
// gate that is missing or fails readGate is read once more after
// GATE_SETTLE_MS; still not, and the line says so instead of saying nothing.
// It never opens with `questions: `, so nobody parses it as the gate.
// docs/99-archive/2026-11-13-gate-first-try-design.md §1: the gate's four
// plain lines are not handed over — hooks/gate.js puts them under the first
// question in the card (lib/plain.js withPlain), so the controller is told
// only not to print them.
const QUESTIONS_SAID = ' Its `questions:` line below is the gate in that file now, as AskUserQuestion takes them.';
const PLAIN_SAID = '\nplain: hooks/gate.js puts this gate\'s four plain lines under its first question in the card — do not print them above the gate.';
const GATE_SETTLE_MS = 300;
function questionsSaid(gate) {
    if (gate && !gate.invalid) return '\nquestions: ' + JSON.stringify(gate.questions) + (gate.plain ? PLAIN_SAID : '');
    const why = gate ? 'its gate fails `' + gate.invalid + '`: ' + gate.detail : 'it holds no `json gate` block that parses yet';
    return '\nno questions: ' + why + ' — read the last `json gate` block in that file yourself and ask its questions exactly as written.';
}
// await-22 / TODO 照檔案最後的 gate 問而非副本: with a session to read, the
// gate is read by the rules hooks/gate.js applies, so `questions:` is never a
// gate the hook then refuses. No session (an older caller): the plain read.
function gateOf(o) {
    const mine = o.root && o.session ? registry.readSession(o.root, o.session) : null;
    return mine && mine.stage ? stageGate(o.root, mine, o.handoff).gate : readGate(o.handoff);
}
function questionsLine(o, settleMs = GATE_SETTLE_MS) {
    if (Number.isInteger(o.group) || workflowOf(o.handoff) || fanoutOf(o.handoff)) return Promise.resolve('');
    const first = gateOf(o);
    if (first && !first.invalid) return Promise.resolve(questionsSaid(first));
    return new Promise((resolve) => setTimeout(() => resolve(questionsSaid(gateOf(o))), settleMs));
}

// A handoff whose gate went out after the file last changed has been asked
// already: an older await finishing on it has nothing left to say, and its
// `handoff` line would only wake the session to say so (TODO 舊 await 通知別叫醒主對話).
function already(root, sessionId, handoff) {
    try {
        const rec = registry.readSession(root, sessionId);
        const at = rec && rec.gateAsked && rec.gateAsked.at;
        return Number.isFinite(at) && at >= fs.statSync(handoff).mtimeMs;
    } catch (e) {
        return false;
    }
}

// await-11: whether the agent this waiter watched has come back. Its mark goes
// when the await that read its handoff clears it (main, below) or when
// hooks/gate.js confirms the gate. A waiter with no agent cannot tell.
function reported(root, sessionId, agentId) {
    if (!agentId) return false;
    const rec = registry.readSession(root, sessionId);
    return Boolean(rec) && !registry.inflights(rec).some((m) => m.agentId === agentId);
}

// agent-3: a controller woken by an interim "waiting on its own background
// work" notification runs await as AWAIT_RULE says and lands here. The line
// names who is still out — every in-flight mark of this stage, and each one's
// dispatched agents not back (lib/children.js outstanding()) — with the
// seconds since its transcript last moved. One whose transcript is not on
// disk is left off, so with nobody to name the line is as it always was.
function stillOut(o, now = Date.now()) {
    if (!o.dir) return [];
    const out = [];
    const seen = new Set();
    const add = (id) => {
        if (typeof id !== 'string' || !id || seen.has(id)) return;
        seen.add(id);
        let at;
        try { at = fs.statSync(path.join(o.dir, 'subagents', 'agent-' + id + '.jsonl')).mtimeMs; } catch (e) { return; }
        out.push({ agentId: id, ago: Math.max(0, Math.round((now - at) / 1000)) });
    };
    for (const m of o.marks || []) {
        add(m.agentId);
        for (const c of outstanding(o.root, o.session, m.agentId, o.dir + '.jsonl', now)) add(c.agentId);
    }
    return out;
}

function outLine(list) {
    if (!list.length) return '';
    return ' Still out: ' + list.map((a) => a.agentId + ' (last write ' + a.ago + 's ago)').join(', ')
        + '. A notification that an agent is "waiting on its own background work" is interim, not a report.';
}

// cache-1: `--resume <id>`, run by the controller before it SendMessages an
// agent a gate's answer. The agent's own transcript is its last sign of life,
// not the mark, because hooks/gate.js clears that once the gate is asked; the
// mark, when there is one, says only which group or close it was. Inside FRESH_AFTER_MS: `send`. Past it: `fresh`, the mark cleared so
// the controller's rules let it dispatch another, and the line names the
// last report and the answer file the fresh brain is to read.
function resumeVerdict(opts, env, now = Date.now()) {
    const root = opts.root ? registry.resolveRoot(opts.root) : registry.rootFor({ cwd: process.cwd() });
    const data = withCheckout(root, registry.readSession(root, opts.session), registry.launchRoot());
    if (!data) return { text: 'await.js: no session ' + opts.session + ' under ' + root, code: 1 };
    const id = opts.resume;
    const dir = sessionDirOf(transcriptOf(data.configDir || configDirOf(env), opts.session));
    let last = null;
    if (dir) {
        try { last = fs.statSync(path.join(dir, 'subagents', 'agent-' + id + '.jsonl')).mtimeMs; } catch (e) { /* not on disk */ }
    }
    if (last === null) return { text: 'send ' + id + ' — its transcript is not on disk, so how long it has idled is unknown: SendMessage it as your rules say.' };
    const idle = Math.max(0, Math.round((now - last) / 1000));
    // cache-2: the mark is read before it is cleared, as waitFor reads it: a
    // group brain's report and prompt are its group's, and a close mark that
    // carries a group is not one. markFiles only reads.
    const mark = registry.inflights(data).find((m) => m.agentId === id) || null;
    const { kind, group, handoff: report } = markFiles(root, data, mark, path.join(dir, 'subagents', 'agent-' + id + '.jsonl'));
    const posix = (p) => String(p).replace(/\\/g, '/');
    const scratch = scratchDir(root, data, opts.session);
    // cache-3: a fanout hand-over — every item's agent wrote its result to a
    // file, so either way of resuming carries the paths and nothing else. A
    // workflow line in the same report wins, as it does in lineFor.
    const fan = fs.existsSync(report) && !workflowOf(report) ? fanoutOf(report) : null;
    const results = fan ? fanoutResults(scratch, fan, fanoutItems(fan).length) : [];
    const missing = results.filter((f) => !fs.existsSync(f));
    const gap = missing.length ? ' Not written: ' + missing.join(', ') + ' — its agent returned without writing it: add that agent\'s returned text after its path.' : '';
    if (now - last < FRESH_AFTER_MS) {
        if (fan) return { text: 'send ' + id + ' — idle ' + idle + 's, inside the 5-minute cache: SendMessage it `Fanout returned:` and these paths, one per line, exactly: ' + results.join(', ') + '.' + gap };
        return { text: 'send ' + id + ' — idle ' + idle + 's, inside the 5-minute cache: SendMessage it as your rules say.' };
    }
    const prompt = kind === 'close' ? data.stage + ' close' : group !== undefined ? data.stage + ' group ' + group : data.stage;
    registry.clearInflight(root, opts.session, id);
    // A stalled agent (lineFor) has no gate answer and may have no report yet.
    const answer = answerPath(root, data, data.stage);
    const head = 'fresh ' + id + ' — idle ' + idle + 's, past the 5-minute cache: a SendMessage would write its whole context into the cache again.';
    if (fan) {
        return {
            text: head + ' Do not SendMessage it; dispatch a fresh `fankeel:fankeel-brain`, prompt `' + prompt + '` plus `Your last report: ' + posix(report)
                + '. Fanout returned: ' + results.join(', ') + '.`, then run await as your rules say.' + gap,
        };
    }
    // cache-2: a workflow hand-over — the run's result goes into a file the
    // controller may write, and the fresh brain reads it as that message.
    if (fs.existsSync(report) && workflowOf(report)) {
        const result = posix(scratch ? path.join(scratch, 'workflow-result-' + id + '.md') : report.replace(/\.md$/, '-workflow-result.md'));
        return {
            text: head + ' Do not SendMessage it; Write `Workflow returned:` and the run\'s result, exactly, to ' + result
                + ', then dispatch a fresh `fankeel:fankeel-brain`, prompt `' + prompt + '` plus `Your last report: ' + posix(report)
                + '. Workflow returned: read ' + result + '.`, then run await as your rules say.',
        };
    }
    return {
        text: head + ' Do not SendMessage it; dispatch a fresh `fankeel:fankeel-brain`, prompt `' + prompt + '` plus `Your last report: '
            + (fs.existsSync(report) ? posix(report) : 'none written yet') + '.'
            + (fs.existsSync(answer) ? ' The user\'s answer is in ' + posix(answer) + '.' : '') + '`, then run await as your rules say.',
    };
}

// cache-1: the gate's answer may come long after this line, so the line says
// now how that agent is to be resumed then. A group brain's report asks no
// gate; an agent nobody can name gets nothing.
function resumeLine(o) {
    if (!o.agentId) return '';
    // cache-2: a workflow run can outlast the cache too, so the SendMessage
    // that carries `Workflow returned:` asks the same question first.
    // cache-3: the items go out from the controller and come back together;
    // the brain is asked the cache question once, after the last one.
    if (fanoutOf(o.handoff)) return '\nresume: when every agent above has returned, run `node ' + AWAIT_SCRIPT + ' --resume ' + o.agentId + ' --session ' + o.session + '` before any SendMessage to ' + o.agentId + ' and do what its line says.';
    if (workflowOf(o.handoff)) return '\nresume: when the run returns, run `node ' + AWAIT_SCRIPT + ' --resume ' + o.agentId + ' --session ' + o.session + '` before that SendMessage and do what its line says.';
    if (Number.isInteger(o.group)) return '';
    return '\nresume: before any SendMessage to ' + o.agentId + ' after this gate, run `node ' + AWAIT_SCRIPT + ' --resume ' + o.agentId + ' --session ' + o.session + '` and do what its line says.';
}

// cache-2: a background shell an agent leaves running after its report wakes
// it when it ends, and that request writes its whole context into the cache
// again (eba3464c agent-a6ae and others: 等背景指令 after SubagentHandback).
function wakeLine(o) {
    const running = (o.shells ? o.shells() : []).filter((s) => s.state === 'running');
    if (!o.agentId || !running.length) return '';
    const one = running.length === 1;
    return '\nwake: ' + o.agentId + ' left ' + running.map((s) => '`' + s.label + '`').join(', ') + ' running in the background; when '
        + (one ? 'it ends' : 'they end') + ' the agent wakes and writes its whole context into the cache again. Stop it now unless its report says it waits on '
        + (one ? 'that shell' : 'them') + '; a later SendMessage still goes through `--resume`.';
}

function main(argv, env) {
    const opts = parseArgs(argv);
    if (!opts) return Promise.resolve({ text: USAGE, code: 2 });
    if (opts.resume) return Promise.resolve(resumeVerdict(opts, env || process.env));
    const o = waitFor(opts, env || process.env);
    if (o.error) return Promise.resolve({ text: 'await.js: ' + o.error, code: 1 });
    const marker = o.handoff + '.await';
    // await-25: a waiter whose agent already handed back is leaving, not waiting.
    const live = waiterOf(marker, o.agentId, o.own);
    if (live) return Promise.resolve({ text: 'already awaiting ' + (live.agentId || o.agentId || '?') + ' — another await is waiting on this agent already: end your turn; its line will come.' + outLine(stillOut(o)) });
    try {
        fs.mkdirSync(path.dirname(marker), { recursive: true });
        fs.writeFileSync(marker, JSON.stringify({ pid: process.pid, agentId: o.agentId }));
    } catch (e) { /* unmarked: this wait still runs, only unguarded */ }
    const release = () => {
        const m = readObject(marker);
        if (!m || m.pid !== process.pid) return;
        try { fs.unlinkSync(marker); } catch (e) { /* gone already */ }
    };
    return awaitHandoff(o).then((got) => {
        // await-30: a `returned` that came from a refused hand-back is the stall it is.
        const hit = got === 'returned' && o.unsentOf ? o.unsentOf() : null;
        const state = hit ? 'stalled' : got;
        if (hit) o.unsent = { ...hit, file: writeUnsent(o, hit.text) };
        if (state === 'stalled') { o.waiting = o.waiting(); o.worktrees = o.worktrees(); }
        release();
        // A group brain returns with no gate, so hooks/gate.js never clears its
        // mark; its own handoff arriving is the only signal there is. A close mark
        // is left standing for hooks/gate.js, once the gate is confirmed.
        // A group report carrying `workflow:` is a brain still alive, waiting for
        // the run's result: its mark stays, so the await after the SendMessage
        // still reads its group report (`build-g<N>-<plan stem>.md`, build-20)
        // rather than build.md, and it is re-marked now, so that await waits
        // for a report newer than this one instead of handing the same script
        // over twice. A SendMessage writes no answer file.
        const handedOver = state === 'handoff' && Number.isInteger(o.group) && Boolean(workflowOf(o.handoff) || fanoutOf(o.handoff));
        if (handedOver) registry.markInflight(o.root, opts.session, 'build', o.agentId, o.lap, o.group, o.kind);
        else if (state === 'lost' || state === 'parked' || state === 'returned' || (state === 'handoff' && o.kind !== 'close' && Number.isInteger(o.group))) registry.clearInflight(o.root, opts.session, o.agentId);
        if (state === 'returned') return { text: lineFor(state, o) + wakeLine(o) };
        // An old waiter outliving an agent that already reported: nothing is
        // stuck, so no failure handoff is written and none is pointed at.
        if (state === 'timeout' && reported(o.root, opts.session, o.agentId)) {
            return { text: 'stale ' + o.agentId + ' — that agent already reported: nothing to do, end the turn without a reply.' };
        }
        const failing = state === 'lost' || state === 'timeout' || state === 'stalled' || state === 'parked';
        const failed = failing ? writeFailure(state, o) : null;
        // Only a handoff state on this stage and group deletes the file; a commit
        // between two failures does not reset the count.
        let stale = '';
        if (state === 'handoff') {
            try { fs.unlinkSync(failedPath(o.handoff)); } catch (e) { if (e.code !== 'ENOENT') stale = ' (stale failure handoff not removed)'; }
        }
        const line = lineFor(state, o, state === 'commit' ? newestCommit(o.commit, o.since) : null)
            + (failed ? ' Failure handoff: ' + failed.replace(/\\/g, '/') + '.' : failing ? ' (failure handoff not written)' : '')
            + stale;
        if (state === 'handoff' && already(o.root, opts.session, o.handoff)) return { text: 'stale ' + o.handoff + ' — already asked; nothing to do, end the turn without a reply.' };
        if (state !== 'handoff') return { text: line };
        return Promise.all([questionsLine(o), pageLine(o)]).then(([questions, page]) => ({
            text: line + (questions.startsWith('\nquestions: ') ? QUESTIONS_SAID : '') + (page.startsWith('\ngate page: ') ? PAGE_OPEN : '') + page + questions + resumeLine(o) + wakeLine(o),
        }));
    }, (e) => {
        release();
        throw e;
    });
}

if (require.main === module) {
    main(process.argv.slice(2)).then(({ text, code }) => {
        process.stdout.write(text + '\n');
        if (code) process.exitCode = code;
    });
}

module.exports = { main, already, questionsLine, pageLine, lineFor, hungAsks };
