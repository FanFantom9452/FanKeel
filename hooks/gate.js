#!/usr/bin/env node
'use strict';

// PreToolUse on AskUserQuestion. It marks the moment a gate opened, so the time
// the user spent at it can be told apart from the time the session spent
// working. `hooks/resume.js` is already the other end of the pair, because an
// answer arrives as a tool result rather than as a prompt.
//
// Stop was the obvious hook for this and is the wrong one. It fires when Claude
// finishes responding, and a session pausing on a tool call has not finished
// responding — this pipeline's gate is a tool call, so Stop never fires at one.
//
// Same two rules as guard.js: exit 0 on every path, and cost nothing for a
// session that is not in the mode. It writes a permission decision in three
// cases only: a stage agent's gate that AskUserQuestion would reject is
// denied, naming the field; a stage gate whose report is not at its handoff
// path with a `json gate` block is denied, so the station's gate page is never
// blank; and a question that looks like an attempted copy
// of that gate (headed with the stage's name or the file gate's own first header) but does not match it word for
// word is denied too, pointing the controller back at the file. Otherwise
// `updatedInput` alone is not a decision — the probe behind this found that a
// PreToolUse hook returning only `updatedInput` still lets the user pick — and
// the only one this file writes is gate.away's extra 離開 question (and the
// station's or this task's pre-answered answers), never a substitution of the gate: on a controlled stage, the controller
// itself reads the handoff file's own gate and types the real AskUserQuestion
// call, word for word, so there is nothing left to substitute. This file's
// job is validation, not substitution.
//
// With `stage.agents` naming the task's own stage, a valid gate on disk is
// compared against what the controller actually asked (`gateMatches` in
// lib/handoff.js). A match reaching the user is the real gate, correctly
// typed: the in-flight mark clears and nothing more is written. A mismatch
// whose first question is headed with the stage's name or the file gate's own first header is a candidate for a
// botched copy attempt — a paraphrase, a typo, a stale draft — but the header
// alone is not enough to convict it: every question the controller asks
// during a controlled stage carries that same header by convention, gate or
// not, so a genuinely different question sharing only the header would be
// denied by mistake. It is denied only when its content — the question text
// and its option labels — is also substantially similar to the gate's own
// first question; a header match with low content overlap is the
// controller's own question and goes out as written, with a message saying
// so when there is something worth saying; every other session gets none of
// this, and only the time is noted.
//
// With `gate.station` set to a number of seconds, every question this hook
// lets through first waits that long for the station's answer
// (`stationAnswers` below); one that arrives goes out already answered, and
// one that does not leaves the question to the terminal.

const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');
const { isDeepStrictEqual } = require('node:util');
const registry = require('../lib/registry.js');
const profileLib = require('../lib/profile.js');
const askhuman = require('../lib/askhuman.js');
const { inspect, awayLine, AWAY_QUESTION } = require('../lib/context.js');
const { controlling, nextStage, normaliseRoute, FULL_ROUTE } = require('../lib/stages.js');
const { stageGate, gateErrors } = require('../lib/stagegate.js');
const { handoffPath, answerPath, pendingPath, answersSince, answeredOf, handedOffSince, writeAnswer, readGate, patrolEntries, reportProblem, formatProblem, PAUSE, skipReason, gateMatches, withCheckout, tailEntries } = require('../lib/handoff.js');
const { run, parse, refuse, intercept } = require('../lib/hook.js');
const { plainProblem, plainLines, plainPrinted, PLAIN_SHAPE, todoIds } = require('../lib/plain.js');
const { askSlip } = require('../lib/cjk.js');
const { awayInForce } = require('../lib/guard.js');

// `stage.agents` as the profile holds it, for a sentence.
const agentsText = (values) => {
    const raw = values ? values['stage.agents'] : undefined;
    if (Array.isArray(raw)) return raw.length ? raw.join(',') : 'none';
    return raw === undefined ? 'unset' : String(raw);
};

// Normalized character-overlap ratio, for telling a botched copy of the gate
// (typo, paraphrase, stale draft — high overlap) from a different question
// that only happens to share the stage-name header (low overlap). Character
// overlap rather than word overlap because whitespace-splitting into words is
// unreliable for mixed Chinese/English text.
function charOverlap(a, b) {
    const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, '');
    a = norm(a); b = norm(b);
    const counts = new Map();
    for (const ch of a) counts.set(ch, (counts.get(ch) || 0) + 1);
    let shared = 0;
    for (const ch of b) {
        const n = counts.get(ch) || 0;
        if (n > 0) { shared++; counts.set(ch, n - 1); }
    }
    return shared / Math.max(a.length, b.length, 1);
}
// One question as a string — its text and option labels — for charOverlap.
const textOf = (q) => (q && q.question || '') + '|' + (Array.isArray(q && q.options) ? q.options.map((o) => o && o.label).join('|') : '');
// A paraphrase of the same gate question, keeping the same options, still
// overlaps heavily; a genuinely different question sharing only the header
// does not. Picked against tests/gate.test.js's own cases.
const ATTEMPT_THRESHOLD = 0.5;

// How close a question has to be to one already answered to count as asking
// it again. Higher than ATTEMPT_THRESHOLD: a re-ask is a copy of a settled
// question, while two gates written in one house style share most of their
// characters. Measured 2026-10-01 over the 278 gates in .fankeel/build: past
// 0.5, 65 first questions read as repeats of an earlier answer; with each
// gate's own opening question left out (`lead`) and 0.8, none did.
const REPEAT_THRESHOLD = 0.8;

// The answered question (lib/handoff.js answeredOf) that a question in `asked`
// repeats, judged by charOverlap past REPEAT_THRESHOLD, or null. Question text only: option labels are what a re-ask changes.
function repeatOf(asked, answered) {
    for (const q of Array.isArray(asked) ? asked : []) {
        const text = q && q.question;
        if (typeof text !== 'string') continue;
        const hit = answered.find((a) => charOverlap(text, a.question) > REPEAT_THRESHOLD);
        if (hit) return hit;
    }
    return null;
}

// The single mark `skipReason` reads: whatever `mine.inflight` holds — none,
// one mark, or (a build's groups, docs/90-agent/plans/2026-09-28-agent-lifetime-design.md
// §1) several — narrowed to the one matching `stage`, since that is the
// only field `skipReason`'s message ever names. Every mark for one stage
// carries the same `stage`, so which one is picked among several does not
// change what it says. A local equivalent of `lib/registry.js`'s
// `inflights`, not a call to it: this file reaches into `lib/handoff.js`
// and `lib/stages.js` already, and the array-vs-bare-object shape is
// `lib/registry.js`'s to read, not a second copy's.
function runningMark(mine, stage) {
    const raw = mine && mine.inflight;
    const marks = Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? [raw] : [];
    return marks.find((m) => m && m.stage === stage) || null;
}

// How often the wait reads the answer file.
const POLL_MS = 200;

// The station's answers to `questions`, or null. Holds the question for
// `gate.station` seconds: writes the pending file the station shows, reads the
// answer file every POLL_MS, and removes the pending file however it ends.
// Synchronous on purpose — `run(main)` calls main once and does not await it.
function stationAnswers(root, mine, values, questions) {
    const wait = values ? values['gate.station'] : 'off';
    if (!Number.isInteger(wait) || wait <= 0 || !Array.isArray(questions) || !questions.length) return null;
    const pending = pendingPath(root, mine, mine.stage);
    const answer = answerPath(root, mine, mine.stage);
    if (!pending || !answer) return null;
    const since = Date.now();
    const nap = new Int32Array(new SharedArrayBuffer(4));
    try {
        writeAnswer(pending, JSON.stringify({ questions, at: since, until: since + wait * 1000 }) + '\n');
        for (;;) {
            const got = answersSince(answer, since);
            if (got) return got;
            if (handedOffSince(answer, since)) return null;
            if (Date.now() - since >= wait * 1000) return null;
            Atomics.wait(nap, 0, 0, POLL_MS);
        }
    } finally {
        try { fs.unlinkSync(pending); } catch (e) { /* already gone */ }
    }
}

// gate.away: the user answered 要離開 at an earlier gate (hooks/resume.js set
// leavingAt) and the work went on. This is the next question that needs them,
// so it is held rather than left waiting for an hour: awayAt makes
// hooks/compact.ts compact when this turn ends — an engine module compacts
// only between turns, and a waiting AskUserQuestion keeps the turn open — and
// hooks/inject.js has it asked again on the user's next message. With
// gate.station on, the station is where an away user answers, so the question
// goes out as it always did. Not held when awayAt cannot be written: nothing
// would then compact, and nothing would ask it again.
const HOLD = 'fankeel: the user answered 要離開 at an earlier gate, so this question is held, not asked.'
    + ' End your turn now with the question and its options written out as text, and start no new work.'
    + ' The session compacts when the turn ends; on the user\'s next message, ask it again with AskUserQuestion.';

function holdsForAway(mine, values) {
    if (!mine || typeof mine.leavingAt !== 'number') return false;
    const wait = values ? values['gate.station'] : 'off';
    return !(Number.isInteger(wait) && wait > 0);
}

// docs/03-decisions/2026-11-03-preanswered-gate.md: this task's own answer to
// the gate in hand (`task.js preanswer`), as the `answers` AskUserQuestion
// takes, or null. Only this stage's gate (`isGate`) and only a one-question
// gate. A stored pause label takes the pause option — stopping is always
// safe. Anything else takes the one option the stage's report marks
// `(Recommended)`: the gate asked must carry the same labels as the last
// `json gate` block in `file`, and exactly one of them must end in
// `(Recommended)` (2026-11-04: option one is not always the recommended one).
// No mark, two marks, or a gate that is not the report's is asked as usual:
// what the stage recommends is unclear, and that is the gate a person sees.
const RECOMMENDED = /\s*\(Recommended\)\s*$/i;
function preanswerFor(mine, questions, file) {
    const pre = registry.preanswerOf(mine);
    const raw = pre ? pre.answers[mine.stage] : null;
    const want = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
    if (!want || !Array.isArray(questions) || questions.length !== 1) return null;
    const options = isGate(mine, questions) || backGate(mine, questions);
    if (!options) return null;
    const answer = (label) => ({ label, answers: { [questions[0].question]: label } });
    if (PAUSE.test(want)) {
        const hit = options.find((o) => PAUSE.test(String((o && o.label) || '')) && String(o.label).toLowerCase().includes(want));
        return hit ? answer(hit.label) : null;
    }
    const filed = file ? readGate(file) : null;
    const filedOptions = filed && Array.isArray(filed.questions) && filed.questions.length === 1 && filed.questions[0] && Array.isArray(filed.questions[0].options) ? filed.questions[0].options : null;
    const labels = (list) => list.map((o) => String((o && o.label) || ''));
    if (!filedOptions || !isDeepStrictEqual(labels(filedOptions), labels(options))) return null;
    const marked = labels(filedOptions).filter((l) => RECOMMENDED.test(l));
    if (marked.length !== 1) return null;
    const done = mine.preanswered && mine.preanswered[mine.stage];
    if (BACK.test(marked[0]) && done && done.backs >= 1) return null;
    return answer(marked[0]);
}

// docs/99-archive/2026-11-11-plan-handover-design.md §3: after the plan
// gate's handover, an in-stage question — one question, one choice, exactly
// one option marked (Recommended), not a stage gate — takes that option.
// Zero or several marks, several questions, or a judgement's question: asked.
// away-12: `task.js away` with its pre-answers takes these questions too.
function handoverFor(mine, questions) {
    if (!(registry.handedOver(mine) || awayInForce(mine)) || !Array.isArray(questions) || questions.length !== 1) return null;
    const q = questions[0];
    if (!q || q.multiSelect === true || !Array.isArray(q.options)) return null;
    if (isGate(mine, questions) || backGate(mine, questions)) return null;
    const marked = q.options.map((o) => String((o && o.label) || '')).filter((l) => RECOMMENDED.test(l));
    if (marked.length !== 1) return null;
    return { label: marked[0], answers: { [q.question]: marked[0] } };
}

// away-12: while the user is away on purpose (lib/guard.js awayInForce) a
// question nobody answers is a run stopped for nothing. One the pre-answer
// and the handover could not take is refused with what would let it
// through, never left waiting. A judgement's question (`ask human:`) is not
// refused: emit skips this for it, and tests/gate-handover.test.js pins it.
const TASK_SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js').replace(/\\/g, '/');
function awayMiss(mine, questions, file, sessionId) {
    if (!awayInForce(mine)) return null;
    const why = registry.handedOver(mine) ? 'the plan-gate handover' : '`task.js away`';
    const head = 'fankeel: the user is away (' + why + '), so this question is not asked — nobody would answer it. ';
    if (isGate(mine, questions) || backGate(mine, questions)) {
        return head + 'A stage gate passes only as the last `json gate` block in ' + file
            + ', asked word for word, one question, exactly one option ending in `(Recommended)`; a second Back to at one stage is not taken.'
            + ' Fix that block — mark the Stay or pause option `(Recommended)` if the work cannot go on — and ask again.';
    }
    return head + 'Ask one single-choice question with exactly one option ending in `(Recommended)` and it is answered with that option;'
        + ' or take the option you would recommend yourself, run `node ' + TASK_SCRIPT + ' note "later: <the question> → <the option taken>" --session ' + sessionId
        + '` so it is on the 收工清單, and carry on.';
}

// What this hook has to say, once the station has had its chance: an answer
// that arrived in time goes out as an allowed call carrying `answers`.
//
// The gate opens here and nowhere earlier: every `refuse()` in `main` returns
// before `emit`, and a refused question never reaches PostToolUse's
// `gateClose` (hooks/resume.js), so a stamp left by a refusal would read as a
// gate still waiting on the station's gate tab and waiting cards. It is stamped
// before `stationAnswers` waits, so the page sees the gate for that wait too.
function emit(out, payload, root, mine, values, opts) {
    const asked = payload.tool_input && payload.tool_input.questions;
    // A pre-answer is read first, so a gate this task already answered is
    // neither held for an away user nor left waiting on the station.
    let pre = null;
    try { pre = preanswerFor(mine, asked, handoffPath(root, mine, mine.stage)); } catch (e) { /* housekeeping: asked as usual */ }
    let handed = null;
    if (!pre && !(opts && opts.judged)) {
        try { handed = handoverFor(mine, asked); } catch (e) { /* housekeeping: asked as usual */ }
    }
    if (!pre && !handed && !(opts && opts.judged)) {
        let miss = null;
        try { miss = awayMiss(mine, asked, handoffPath(root, mine, mine.stage), payload.session_id); } catch (e) { /* housekeeping: asked as usual */ }
        if (miss) {
            refuse(miss, 'away-unanswered');
            return;
        }
    }
    try {
        if (!pre && !handed && holdsForAway(mine, values) && registry.setAway(root, payload.session_id)) {
            refuse(HOLD, 'away-hold');
            return;
        }
    } catch (e) { /* housekeeping: the question goes out as it was */ }
    try {
        registry.gateOpen(root, payload.session_id, { stage: mine.stage, hash: hashOf(asked) });
    } catch (e) { /* housekeeping */ }
    let answers = pre ? pre.answers : handed ? handed.answers : null;
    if (pre) {
        try { registry.markPreanswered(root, payload.session_id, mine.stage, pre.label); } catch (e) { /* housekeeping */ }
    } else if (!handed) {
        try {
            answers = stationAnswers(root, mine, values, asked);
        } catch (e) { /* housekeeping: the question goes to the terminal */ }
    }
    if (answers) {
        out.hookSpecificOutput = {
            hookEventName: 'PreToolUse',
            permissionDecision: 'allow',
            permissionDecisionReason: pre ? 'fankeel: pre-answered for this task (task.js preanswer): ' + pre.label
                : handed ? (registry.handedOver(mine) ? 'fankeel: answered after the plan-gate handover: ' : 'fankeel: answered while the user is away (task.js away): ') + handed.label
                    : 'fankeel: answered on the station',
            updatedInput: Object.assign({}, payload.tool_input, { answers }),
        };
    }
    // `gate.away`: past AWAY tokens in play, a hint line, and with `ask` one
    // more question. Not on a question the station already answered.
    try {
        const mode = values ? values['gate.away'] : 'off';
        const line = mode === 'hint' || mode === 'ask' ? awayLine(inspect(payload.transcript_path)) : null;
        if (line) {
            out.systemMessage = out.systemMessage ? out.systemMessage + ' ' + line : line;
            if (mode === 'ask' && !answers && Array.isArray(asked) && asked.length < 4 && isGate(mine, asked)) {
                out.hookSpecificOutput = {
                    hookEventName: 'PreToolUse',
                    updatedInput: Object.assign({}, payload.tool_input, { questions: [...asked, AWAY_QUESTION] }),
                };
            }
        }
    } catch (e) { /* housekeeping: the question goes out as it was */ }
    if (Object.keys(out).length) process.stdout.write(JSON.stringify(out));
    if (pre || handed) intercept(pre ? 'preanswer' : 'handover', 'answered', { digest: (pre || handed).label + ' ← ' + (Array.isArray(asked) && asked[0] ? asked[0].question : '') });
}

// The questions as a user sees them, as a short hash: stored on the record
// when the gate opens and compared with the next ask. docs/90-agent/plans/
// 2026-09-30-init-design.md §6.
function hashOf(questions) {
    const seen = (Array.isArray(questions) ? questions : []).map((q) => [
        q && q.header, q && q.question, Boolean(q && q.multiSelect === true),
        (q && Array.isArray(q.options) ? q.options : []).map((o) => [o && o.label, o && o.description]),
    ]);
    return crypto.createHash('sha1').update(JSON.stringify(seen)).digest('hex').slice(0, 16);
}

// docs/90-agent/plans/2026-10-10-workflow-gaps-design.md §11. The sentence a
// gate under three options earns on a stage `stage.agents` does not name, or
// null. A gate is told from a question asked mid-stage by its first option:
// it names the next stage on the route as a whole word, or, at the route's
// last stage, says `down` or 收工.
function thinGate(mine, questions) {
    const options = isGate(mine, questions);
    return options && options.length < 3 ? 'fankeel: this gate has ' + options.length + ' options — three at least, never dropping the pause.' : null;
}

// The first question's options when it is this stage's gate, else null.
function isGate(mine, questions) {
    const first = Array.isArray(questions) ? questions[0] : null;
    const options = first && Array.isArray(first.options) ? first.options : null;
    if (!options) return null;
    const label = String((options[0] && options[0].label) || '');
    const steps = normaliseRoute(mine.route) || FULL_ROUTE;
    const stage = String(mine.stage || '').toLowerCase();
    const next = nextStage(stage, mine.route);
    const named = next
        ? new RegExp('\\b' + next + '\\b', 'i').test(label)
        : steps[steps.length - 1] === stage && (/\bdown\b/i.test(label) || label.includes('收工'));
    return named ? options : null;
}

// preanswer-1: a red verify's gate puts `Back to Build` first, which isGate does not
// take for a gate. A pre-answer takes it, once per stage (preanswerFor checks backs).
const BACK = /^\s*Back to\b/i;
function backGate(mine, questions) {
    const first = Array.isArray(questions) ? questions[0] : null;
    const options = first && Array.isArray(first.options) ? first.options : null;
    if (!options) return null;
    const m = /^\s*Back to\s+(\w+)/i.exec(String((options[0] && options[0].label) || ''));
    const steps = normaliseRoute(mine.route) || FULL_ROUTE;
    return m && steps.includes(m[1].toLowerCase()) ? options : null;
}

// docs/90-agent/plans/2026-11-01-professor-ci-tiers-design.md §6: why a stage
// gate has no report for the station's gate page, or null. lib/gatereport.js
// draws that page from the handoff file and its last `json gate` block, so a
// file with no block is as blank there as no file.
function reportMissing(file) {
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return file + ' does not exist'; }
    return /`{3}json gate/.test(text) ? null : file + ' holds no `json gate` block';
}

// What the session said to the user since the last prompt typed to it, or null
// when there is no transcript to read. An answer or tool result is a user
// entry too, and a turn runs across them.
function saidThisTurn(transcript) {
    const entries = tailEntries(transcript);
    if (!entries || !entries.length) return null;
    const out = [];
    for (let i = entries.length - 1; i >= 0; i--) {
        const e = entries[i];
        const content = e && e.message && e.message.content;
        if (e && e.type === 'user' && !(Array.isArray(content) && content.some((b) => b && b.type === 'tool_result'))) break;
        if (e && e.type === 'assistant' && Array.isArray(content)) out.unshift(...content.filter((b) => b && b.type === 'text').map((b) => b.text));
    }
    return out.join('\n');
}

// The host may write the message holding the plain lines a moment after it
// calls the tool. Called only once a read transcript lacks them and this text
// is about to be refused for the first time: read again every `step` ms, up to
// `ms`, stopping as soon as they show or the transcript cannot be read.
const PLAIN_WAIT_MS = 300;
const PLAIN_STEP_MS = 100;
function waitForPlain(read, plain, ms = PLAIN_WAIT_MS, step = PLAIN_STEP_MS) {
    let said = '';
    const pause = new Int32Array(new SharedArrayBuffer(4));
    for (let waited = 0; waited < ms && said !== null && !plainPrinted(said, plain); waited += step) {
        Atomics.wait(pause, 0, 0, step);
        said = read();
    }
    return said;
}

// A refusal when this gate's plain text is not on the page yet. Refused once
// per text, as askSlip is: the host may not have written the message holding
// it yet, and a question must never be stuck on a check of the transcript. A
// state that cannot be written lets the question go.
function plainUnprinted(root, payload, plain) {
    const read = () => saidThisTurn(payload.transcript_path);
    const said = read();
    if (said === null || plainPrinted(said, plain) || !/^[\w-]+$/.test(String(payload.session_id))) return null;
    const hash = crypto.createHash('sha256').update(JSON.stringify(plain)).digest('hex').slice(0, 16);
    const file = path.join(root, '.fankeel', 'build', 'plain-' + payload.session_id + '.json');
    let seen = [];
    try { seen = JSON.parse(fs.readFileSync(file, 'utf8')).refused || []; } catch (e) { /* nothing refused yet */ }
    if (seen.includes(hash)) return null;
    const later = waitForPlain(read, plain);
    if (later === null || plainPrinted(later, plain)) return null;
    try {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, JSON.stringify({ refused: seen.concat([hash]).slice(-50) }) + '\n');
    } catch (e) { return null; }
    return 'fankeel: the user has not seen this gate\'s plain explanation. Print these lines in your reply, word for word, then ask again:\n' + plainLines(plain);
}

// handoff-3: a task with a `.fankeel/worktrees/<id8>` checkout (`mine.worktree`)
// has its stage agent working there, and it writes its report to the same
// `.fankeel/build/task-*/` path inside that checkout; the controller, `await.js`
// and this hook read the main tree. When the worktree's copy is newer than the
// main tree's (or the main tree has none), it is copied over, so the gate is
// judged on the report the agent actually wrote. True when a copy was made.
function adoptWorktreeReport(root, mine, file) {
    const wt = mine && mine.worktree && typeof mine.worktree.path === 'string' ? mine.worktree.path : '';
    if (!wt || !file) return false;
    const rel = path.relative(path.resolve(root), path.resolve(file));
    if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return false;
    const twin = path.join(root, wt, rel);
    let from;
    try { from = fs.statSync(twin); } catch (e) { return false; }
    let to = null;
    try { to = fs.statSync(file); } catch (e) { /* the main tree has none yet */ }
    if (to && to.mtimeMs >= from.mtimeMs) return false;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.copyFileSync(twin, file);
    return true;
}

function main(raw) {
    const payload = parse(raw);
    if (!payload) return;

    const root = registry.rootFor(payload);
    const mine = withCheckout(root, registry.readSession(root, payload.session_id), registry.launchRoot(payload));
    if (!mine || mine.active !== true) return;

    // escape-1: a question carrying a character an escape slip lands on is sent
    // back once, naming it (`askSlip` in lib/cjk.js); the same text asked again
    // goes out. First, so a refused question stamps no gate time.
    try {
        const slip = askSlip(root, payload.session_id, payload.tool_input);
        if (slip) {
            refuse(slip);
            return;
        }
    } catch (e) { /* housekeeping */ }

    const hash = hashOf(payload.tool_input && payload.tool_input.questions);
    const before = mine.gateAsked && typeof mine.gateAsked === 'object' ? mine.gateAsked : null;

    // `stage.agents`: validate rather than substitute. The controller is the
    // one that typed the AskUserQuestion call now, so what reaches this hook
    // either copies the handoff's gate word for word or it does not.
    // docs/archive/2026-09-19-survey-brain-design.md §6.
    let gate = null;
    let skip = null;
    let file = null;
    let controlled = false;
    let agents = 'unset';
    let values = null; let idsWarning = null;
    try {
        values = profileLib.profileFor(root, mine).values;
        controlled = controlling(mine.stage, values);
        agents = agentsText(values);
        file = handoffPath(root, mine, mine.stage);
        try { adoptWorktreeReport(root, mine, file); } catch (e) { /* housekeeping: the gate is judged on what is there */ }
        if (controlled) { const read = stageGate(root, mine, file); idsWarning = read.warning; gate = read.gate; }
        if (!gate) skip = skipReason({ stage: mine.stage, controlled, agents, inflight: runningMark(mine, mine.stage), handoff: file });
    } catch (e) { /* housekeeping */ }

    // A judgement waiting on a person (`ask human:`, lib/askhuman.js): its
    // questions go out verbatim or not at all. Checked before the gate, since a
    // judgement question is not the stage gate and would be judged against it.
    let judged = null;
    let judgeNote = null;
    try { judged = askhuman.pendingFor(root, payload.session_id); } catch (e) { judgeNote = 'fankeel: judgement check skipped — ' + (e && e.message) + '.'; }
    const withNote = (out) => {
        if (judgeNote) out.systemMessage = [judgeNote, out.systemMessage].filter(Boolean).join(' ');
        return out;
    };
    if (judged) {
        const asked = Array.isArray(payload.tool_input && payload.tool_input.questions) ? payload.tool_input.questions : [];
        const same = asked.length === judged.questions.length && asked.every((q, i) => {
            const want = judged.questions[i];
            return q && q.question === want.question && q.header === want.header && Array.isArray(q.options) && q.options.length === want.options.length
                && q.options.every((o, j) => o && o.label === want.options[j].label && o.description === want.options[j].description);
        });
        if (same) return emit({}, payload, root, mine, values, { judged: true });
        const dropped = asked.some((q) => q && judged.questions.some((w) => w.question === q.question));
        if (dropped || charOverlap(asked.map(textOf).join(''), judged.questions.map(textOf).join('')) > ATTEMPT_THRESHOLD) {
            refuse('fankeel: this question is not the judgement waiting on a person in ' + judged.file
                + '. Ask its `questions` JSON verbatim — copy it word for word, do not retype or summarize it — then ask again.');
            return;
        }
    }

    // No file gate to check against at all — missing file, unreadable, or the
    // stage is not controlled. Silent before 2026-09-24, so a question that was
    // never checked left no trace of which condition failed. A message, not a
    // decision: the question still goes out.
    if (!gate) {
        // A patrol survey run in session owes the same line per entry as a
        // stage agent's, in a report it wrote itself at the handoff path.
        let owed = null;
        try {
            const entries = values && !controlled && isGate(mine, payload.tool_input && payload.tool_input.questions) ? patrolEntries(root, mine) : null;
            if (entries && entries.length) owed = reportProblem(file, entries);
        } catch (e) { /* housekeeping */ }
        if (owed) {
            refuse('fankeel: this patrol\'s survey gate cannot go out — ' + owed.detail
                + '. Write ' + file + ' so every open entry has its line, then ask again.');
            return;
        }
        // §6: the report first, so the station's gate page has what the user
        // is about to be asked — controlled or not. Only on the stage's gate
        // (`isGate`): a question mid-stage owes no report.
        try {
            const why = values && file && isGate(mine, payload.tool_input && payload.tool_input.questions) ? reportMissing(file) : null;
            if (why) {
                refuse('fankeel: this gate cannot go out — ' + why + '. ' + (controlled
                    ? 'Wait for the stage agent to return that path, then copy its `json gate` block word for word.'
                    : 'Write this stage\'s report there, ending in a `json gate` block holding these questions (the station\'s gate page reads it), then ask again.'));
                return;
            }
        } catch (e) { /* housekeeping */ }
        // gate-19: a gate this session typed itself is held to the same format
        // a stage agent's filed gate is (formatProblem, lib/handoff.js).
        try {
            const questions = payload.tool_input && payload.tool_input.questions;
            if (values && !controlled && isGate(mine, questions)) {
                const bad = formatProblem({ questions }, nextStage(mine.stage, mine.route), normaliseRoute(mine.route) || FULL_ROUTE);
                if (bad) {
                    refuse('fankeel: this gate cannot go out — `' + bad.at + '`: ' + bad.detail + '. Rewrite it in the gate-19 format and ask again.');
                    return;
                }
            }
        } catch (e) { /* housekeeping */ }
        // The four plain parts, from the same report the station reads.
        try {
            const questions = payload.tool_input && payload.tool_input.questions;
            if (values && !controlled && isGate(mine, questions)) {
                const filed = readGate(file);
                if (filed && !filed.invalid) {
                    const bad = plainProblem(filed.plain, todoIds(root).ids);
                    if (bad) {
                        refuse('fankeel: this gate cannot go out — `' + bad.at + '`: ' + bad.detail + '. The block in ' + file + ' needs ' + PLAIN_SHAPE + '. Fix it and ask again.');
                        return;
                    }
                    const unprinted = plainUnprinted(root, payload, filed.plain);
                    if (unprinted) {
                        refuse(unprinted);
                        return;
                    }
                }
            }
        } catch (e) { /* housekeeping */ }
        const said = skip ? ['fankeel: gate not confirmed — ' + skip + '.'] : [];
        // `values` is null when the profile could not be read: nothing then
        // says whether the stage is controlled, so nothing is said about it.
        try {
            const thin = values && !controlled ? thinGate(mine, payload.tool_input && payload.tool_input.questions) : null;
            if (thin) said.push(thin);
        } catch (e) { /* housekeeping */ }
        return emit(withNote(said.length ? { systemMessage: said.join(' ') } : {}), payload, root, mine, values);
    }

    // A gate AskUserQuestion would reject: the file's own gate must be
    // well-formed and, on a verify report, carry its adversary line, even
    // though the controller is the one typing it now. Deny instead, naming
    // the field, so the controller can send it back.
    const errors = gateErrors(gate, mine, handoffPath(root, mine, mine.stage));
    if (errors.length) {
        const rest = errors.slice(1).map((p) => ' Also `' + p.at + '`: ' + p.detail + '.').join('');
        refuse('fankeel: the gate in ' + handoffPath(root, mine, mine.stage)
            + ' cannot be asked — `' + errors[0].at + '`: ' + errors[0].detail + '.' + rest + ' SendMessage the stage agent to'
            + ' rewrite the gate block at the end of that file (and the report above it) so each of these holds (option one names'
            + ' the next stage, or a stage on this route to send the work back to), then ask again when it returns the path. Do not write the question yourself.');
        return;
    }

    const asked = (payload.tool_input && payload.tool_input.questions) || null;
    const matches = gateMatches(asked, gate.questions);

    if (!matches) {
        // Does the question in hand look like an attempt at this gate at all?
        // Header equality alone used to decide this, and every question the
        // controller asks during a controlled stage carries the stage's own
        // header by convention — so a legitimate, different question sharing
        // only the header was denied as if it were a botched copy. Header
        // match is now necessary but not sufficient: the asked question's
        // content — its `question` text plus its option labels — must also
        // be substantially similar to the gate's own first question, using a
        // normalized character-overlap ratio (works across mixed
        // Chinese/English text, where splitting into words is unreliable).
        const first = Array.isArray(asked) && asked[0];
        const gateFirst = Array.isArray(gate.questions) && gate.questions[0];
        // gate-17: the file gate's own first header counts too. A controller
        // copying a gate headed `build 完成` and dropping an option was let
        // through on 2026-10-21 because only the stage's name counted. Not
        // the header alone: two gates in one house style overlap past 0.5
        // (REPEAT_THRESHOLD's note), so the overlap test below still decides.
        const headerOf = (q) => (q && typeof q.header === 'string' ? q.header.toLowerCase() : null);
        // A move header (`survey→plan`) is the stage's own too: lib/handoff.js
        // gateHeader, 2026-10-31.
        const stageHead = String(mine.stage || '').toLowerCase();
        const askedHeader = headerOf(first);
        const headerMatches = askedHeader !== null
            && (askedHeader === stageHead || askedHeader.startsWith(stageHead + '→') || askedHeader === headerOf(gateFirst));
        const looksLikeAttempt = headerMatches
            && charOverlap(textOf(first), textOf(gateFirst)) > ATTEMPT_THRESHOLD;
        if (looksLikeAttempt) {
            refuse('fankeel: this question does not match ' + file
                + '\'s `json gate` block word for word. Re-read the file and copy its `questions` array exactly'
                + ' — do not retype or summarize it — then ask again.');
            return;
        }
        // A question the user already answered at an earlier stage's gate is
        // the user's to settle once. Answers whose stage report was rewritten
        // after them (`stale`) are exempt: the gate may be a new question. So
        // are the earlier laps of the stage being worked (gate-3): a stage
        // entered again asks its gate about new work, and its last visit's
        // question reads like this one — verify-5 overlapped verify-4's
        // answer 0.70 on 2026-10-01. `answeredOf` still returns them, for the
        // brief.
        let answered = [];
        // Nor is a multi-question gate's opening routing question (`lead`): it
        // was about that gate's moment. A single-question gate has none.
        try { answered = answeredOf(root, mine).filter((a) => !a.stale && !a.lead && a.stage !== mine.stage); } catch (e) { /* housekeeping */ }
        const again = repeatOf(asked, answered);
        if (again) {
            refuse('fankeel: already answered (' + again.stage + '): ' + again.question + ' -> ' + again.answer
                + '. The user settled this at the ' + again.stage + ' gate; act on that answer instead of asking again.');
            return;
        }
        skip = skipReason({ stage: mine.stage, controlled, matches: false, agents, inflight: runningMark(mine, mine.stage), handoff: file });
        return emit(withNote(skip ? { systemMessage: 'fankeel: gate not confirmed — ' + skip + '.' } : {}), payload, root, mine, values);
    }

    // gate-2: the same stage, the same questions, and an answer written since
    // they were first asked — the stage agent rewrote its report and not its
    // gate. Refused, so it takes out what the answer settled rather than the
    // user answering it twice.
    const answer = answerPath(root, mine, mine.stage);
    let answeredAt = null;
    try { answeredAt = fs.statSync(answer).mtimeMs; } catch (e) { /* no answer yet */ }
    if (before && before.stage === mine.stage && before.hash === hash && Number.isFinite(before.at)
        && answeredAt !== null && answeredAt > before.at) {
        refuse('fankeel: this gate is unchanged since the user answered it (' + answer + '). SendMessage the stage agent to'
            + ' rewrite the gate in ' + file + ', taking out the options that answer settled, then ask again when it returns the path.');
        return;
    }

    try {
        const unprinted = plainUnprinted(root, payload, gate.plain);
        if (unprinted) {
            refuse(unprinted);
            return;
        }
    } catch (e) { /* housekeeping */ }

    // The controller's own AskUserQuestion call already copies the file's gate
    // word for word, so there is nothing to substitute. The stage agent has
    // handed its gate back, so it is no longer in flight. There is no
    // SubagentStop hook in .claude-plugin/plugin.json; this is the one place
    // the mark is cleared. No `agentId`: every mark on this record clears,
    // not only the one that reported. Correct specifically because a real,
    // matched gate only ever comes from this stage's closing brain (design
    // §1, bullet 6) — by the time it is asked, every group this stage ran
    // has already returned, so nothing is left standing to spare.
    try {
        registry.clearInflight(root, payload.session_id);
    } catch (e) { /* housekeeping */ }
    return emit(withNote(idsWarning ? { systemMessage: 'fankeel: ' + idsWarning + '.' } : {}), payload, root, mine, values);
}

// Deliberately silent. Whatever went wrong, the question still has to reach
// the user.
run(main);
