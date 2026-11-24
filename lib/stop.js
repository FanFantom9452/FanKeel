'use strict';

// The main-thread Stop check behind hooks/stop.js. A controller that ends its
// turn on a status line while its stage is open, with nothing in the background
// that will notify the session, leaves it idle until the user types — the top
// cause in docs/90-agent/judgements/2026-10-22-stage-agent-pause.md. The rules
// schedule a wake-up for three cases only (lib/stages.js AWAIT_RULE); this is
// the catch for the rest.

const fs = require('node:fs');
const path = require('node:path');
const { awayInForce } = require('./guard.js');
const { unseenStuck, neighbourIn, waitLine, nextOf } = require('./registry.js');

// docs/99-archive/2026-11-16-away-stuck-design.md §6: while handed over,
// a stop with no stuck record is pushed on — at most NUDGE_LIMIT times at one
// stage and one HEAD; the last push writes a stuck itself and lets it through.
// Claude Code's own cap of 8 consecutive blocks sits outside this.
const NUDGE_LIMIT = 3;
const NUDGE_WHY = '交棒中推了 3 次沒有進展';
const TASK_JS = path.join(__dirname, '..', 'scripts', 'task.js').replace(/\\/g, '/');

const ASYNC_AGENT = /Async agent launched|Workflow launched in background/;
// scripts/judge.js record's first line: the ask-only entry's one step is done.
const FILED = /judgement filed: /;
const NOTIFIED = /<tool-use-id>([^<]+)<\/tool-use-id>/g;

// A background job the harness never reported on — killed, or lost — would
// otherwise hold this check open for the rest of the session (stop-1). Past
// this long since its launch it no longer counts; a launch with no readable
// timestamp keeps counting, as before.
const STALE_MS = 60 * 60 * 1000;

// Every line of the session transcript, or null when it cannot be read — a
// payload with no transcript is a stop let through, never one refused blind.
function entries(transcriptPath) {
    let raw;
    try {
        raw = fs.readFileSync(transcriptPath, 'utf8');
    } catch (e) {
        return null;
    }
    const out = [];
    for (const line of raw.split('\n')) {
        if (!line) continue;
        try {
            out.push(JSON.parse(line));
        } catch (e) {
            // a half-written last line
        }
    }
    return out;
}

function blocks(entry) {
    const c = entry && entry.message && entry.message.content;
    if (typeof c === 'string') return [{ type: 'text', text: c }];
    return Array.isArray(c) ? c : [];
}

function textOf(content) {
    if (typeof content === 'string') return content;
    if (Array.isArray(content)) return content.map((b) => (b && typeof b.text === 'string' ? b.text : '')).join('\n');
    return '';
}

// Work the harness will report on: a Bash or PowerShell call run in the
// background, or an Agent whose result says it launched async — each pending
// until a <task-notification> names its tool-use-id — and a SendMessage, which
// restarts an agent, pending until any notification follows it.
function pendingWork(list, now) {
    const clock = typeof now === 'number' ? now : Date.now();
    const launched = new Map();
    const agents = new Set();
    let sentAt = -1;
    let notifiedAt = -1;
    list.forEach((entry, i) => {
        if (!entry || entry.isSidechain) return;
        const when = Date.parse(entry.timestamp);
        const queued = entry.attachment && entry.attachment.prompt;
        if (typeof queued === 'string' && queued.includes('<task-notification>')) {
            for (const m of queued.matchAll(NOTIFIED)) launched.delete(m[1].trim());
            notifiedAt = i;
        }
        for (const b of blocks(entry)) {
            if (!b || typeof b !== 'object') continue;
            if (entry.type === 'assistant' && b.type === 'tool_use') {
                const input = b.input || {};
                if ((b.name === 'Bash' || b.name === 'PowerShell') && input.run_in_background === true) launched.set(b.id, when);
                else if (b.name === 'Agent' || b.name === 'Workflow') agents.add(b.id);
                else if (b.name === 'SendMessage') sentAt = i;
            } else if (entry.type === 'user' && b.type === 'tool_result') {
                if (b.is_error === true) launched.delete(b.tool_use_id);
                else if (agents.has(b.tool_use_id) && ASYNC_AGENT.test(textOf(b.content))) launched.set(b.tool_use_id, when);
            } else if (entry.type === 'user' && b.type === 'text' && b.text.includes('<task-notification>')) {
                for (const m of b.text.matchAll(NOTIFIED)) launched.delete(m[1].trim());
                notifiedAt = i;
            }
        }
    });
    for (const [id, when] of launched) if (Number.isFinite(when) && clock - when > STALE_MS) launched.delete(id);
    return launched.size > 0 || sentAt > notifiedAt;
}

// An ask-only entry (judge.js open: stage `ask`, no task) whose judgement
// record already printed its filed line has no next step to push — what
// follows is the user's. A task that took the entry over is pushed as before.
function askFiled(data, list) {
    if (data.stage !== 'ask' || data.task) return false;
    return list.some((entry) => entry && !entry.isSidechain && entry.type === 'user'
        && blocks(entry).some((b) => b && b.type === 'tool_result' && FILED.test(textOf(b.content))));
}

// The later of handoverAt (an ISO string) and leavingAt (ms), or null.
function awaySince(data) {
    const marks = [];
    if (typeof data.handoverAt === 'string') marks.push(Date.parse(data.handoverAt));
    if (Number.isFinite(data.leavingAt)) marks.push(data.leavingAt);
    const ok = marks.filter(Number.isFinite);
    return ok.length ? Math.max(...ok) : null;
}

// Handed over (lib/guard.js awayInForce) with an open stage, and the user has
// not spoken since: data.spokeAt (hooks/inject.js) earlier than the later of
// handoverAt and leavingAt, or never written.
function inHandover(data) {
    if (!data || data.active !== true || !data.stage) return false;
    // handoff-6 §4: handed off (task.js next --handoff) is waiting for a new
    // session's Adopt, not running on — the stop gets refusal's one block.
    if (typeof data.handoff === 'string') return false;
    if (!awayInForce(data)) return false;
    const since = awaySince(data);
    if (since === null) return true;
    return !(Number.isFinite(data.spokeAt) && data.spokeAt >= since);
}

// What hooks/stop.js does with a handover refusal, given the record's nudge:
// block with the next nudge, or — the NUDGE_LIMIT-th push at one stage and one
// HEAD — release with the count back at 0. A new stage or HEAD is progress.
function nudgeStep(prev, stage, head) {
    const same = !!prev && typeof prev === 'object' && prev.stage === stage && prev.head === head
        && Number.isInteger(prev.count) && prev.count > 0;
    const count = same ? prev.count + 1 : 1;
    if (count >= NUDGE_LIMIT) return { release: true, nudge: { count: 0, stage, head } };
    return { release: false, nudge: { count, stage, head } };
}

function handoverText(sessionId) {
    return 'fankeel: 交棒中，路線還沒走完：做下一步。真的沒有能做的，跑 `node "' + TASK_JS
        + '" stuck "<卡在哪>" --run "<要人打的那一行>" --session ' + (sessionId || '<id>') + '` 再結束。';
}

// handoff-6 §4: the stop text for an entry marked handed off. A plain
// `task.js next "<line>"` takes the mark back (registry.setNext).
function handedOffText(data) {
    return 'fankeel: 這個 session 已交棒（' + data.handoff + '），等新 session Adopt：不派工作、不問 gate。'
        + '要在這裡接著做，先跑 `node "' + TASK_JS + '" next "<line>"` 取消交棒；否則再結束一次這一輪。';
}

// The reason to refuse this stop, or null. No active task, no stage, a user
// marked away (hooks/gate.js held the question and this turn is meant to end),
// an unreadable transcript or work still pending all let it through. Handed
// over, an unseen stuck lets it through too, and the text has no "end the
// turn again" line: nobody is there to be waited on.
function refusal(data, transcriptPath, sessionId) {
    if (!data || data.active !== true || !data.stage) return null;
    if (typeof data.awayAt === 'number') return null;
    if (typeof data.handoff === 'string') return handedOffText(data);
    const handover = inHandover(data);
    if (handover && unseenStuck(data).length > 0) return null;
    const list = entries(transcriptPath);
    if (!list || pendingWork(list)) return null;
    if (askFiled(data, list)) return null;
    if (handover) return handoverText(sessionId);
    return 'fankeel: ' + data.stage + ' is open and nothing in the background will wake this session.'
        + ' Do the next step now: dispatch it (then run await.js in the background), or ask the stage\'s gate with AskUserQuestion.'
        + ' If you are answering the user or waiting on them, end the turn again; this is asked once.';
}

// docs/90-agent/plans/2026-11-16-neighbour-notify-design.md §A: a pause whose
// `next` waits on a live neighbour (`等 <id8>`) with no wait.js --for marking
// it (`waitingFor`) has nothing that will wake it. The wait line to run, or
// null.
function neighbourWait(root, sessionId, data, liveState) {
    if (!data || data.active !== true || data.waitingFor) return null;
    const next = nextOf(data);
    if (!next) return null;
    const full = neighbourIn(root, sessionId, next, liveState);
    return full ? waitLine(full, next, sessionId) : null;
}

module.exports = { STALE_MS, NUDGE_LIMIT, NUDGE_WHY, pendingWork, refusal, inHandover, nudgeStep, neighbourWait };
