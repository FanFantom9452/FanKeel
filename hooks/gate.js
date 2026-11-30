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
// session that is not in the mode. It refuses a stage gate when
// AskUserQuestion would reject a stage agent's filed gate (naming the
// field), when the report is not at its handoff path with a `json gate`
// block (so the station's gate page is never blank), when a gate this
// session typed is out of the gate-19 format once lib/handoff.js fixGate has
// set its header and option one's case right, and when the report's `plain`
// part is broken — every one of these named in a single refusal.
//
// It substitutes, too, through `updatedInput` with no permission decision:
// measured on 2026-11-13 in the desktop app under auto mode
// (docs/99-archive/2026-11-13-gate-first-try-design.md §0), the user
// sees the rewritten questions, answers them keyed by the rewritten text,
// and PostToolUse receives the rewritten input. A stage gate goes out with
// its report's four plain lines under the first question (lib/plain.js
// withPlain): the desktop app shows no systemMessage before the card, so
// the card is where they go, and nobody has to print them first.
// Pre-answers, the station's answers and gate.away's 離開 question all work
// on that final list, so an answer is keyed by the question as the user saw
// it. Every stage gate let out — controlled or not, the plain lines added
// or not — writes one `gate-pass` intercept row, which
// `sessions.js --intercepts` counts toward the first-try rate.
//
// With `stage.agents` naming the task's own stage, a valid gate on disk is
// compared against what the controller asked (`gateMatches` in
// lib/handoff.js). A match is the real gate: the in-flight mark clears and
// the file's questions go out with the plain lines. A mismatch whose first
// question is headed with the stage's name or the file gate's own first
// header, and whose content — question text and option labels — overlaps
// the gate's first question past ATTEMPT_THRESHOLD, is a botched copy: the
// file's own `questions` go out in its place, as a match's do, and its pass
// row says `fixed`. A header match with
// low overlap is the controller's own question and goes out as written,
// with a message saying so when there is something worth saying; every
// other session gets none of this, and only the time is noted.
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
const { controlling, nextStage, normaliseRoute, FULL_ROUTE, handoverLabels, handoverDeletes } = require('../lib/stages.js');
const { stageGate, gateErrors, roomyFor, designReviewLine, DESIGN_REVIEW_OWED, handoverMissing, handoverMissingText } = require('../lib/stagegate.js');
const { handoffPath, answerPath, pendingPath, answersSince, answeredOf, handedOffSince, writeAnswer, readGate, patrolEntries, reportProblem, formatProblems, fixGate, PAUSE, skipReason, gateMatches, withCheckout } = require('../lib/handoff.js');
const { run, parse, refuse, intercept } = require('../lib/hook.js');
const { plainProblem, PLAIN_SHAPE, todoIds, withPlain, stripPlain } = require('../lib/plain.js');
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

// The answered question (lib/handoff.js answeredOf, its plain lines already
// cut off) that a question in `asked` repeats, judged by charOverlap past
// REPEAT_THRESHOLD on the question with its own plain lines cut off
// (lib/plain.js stripPlain) — four lines under a question would otherwise
// drag the ratio below the threshold — or null. Question text only: option
// labels are what a re-ask changes.
function repeatOf(asked, answered) {
    for (const q of Array.isArray(asked) ? asked : []) {
        const text = q && typeof q.question === 'string' ? stripPlain(q.question) : '';
        if (!text) continue;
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
// `questions` is the final list emit sends — the four plain lines under the
// first question — so the answer's key is the question the user sees and
// the station's pending file holds (scripts/station.js:1324 wants them equal).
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

// docs/99-archive/2026-11-16-away-stuck-design.md §2. Every option, of
// any question, carrying the handover label word for word while this stage is
// handoverLabels' — hooks/resume.js hands over on that label whichever
// option or question it sits on — or [].
function handoverOptions(mine, questions) {
    const labels = handoverLabels(mine && mine.route);
    if (!mine || mine.stage !== labels.stage || !Array.isArray(questions)) return [];
    return questions.flatMap((q) => (q && Array.isArray(q.options) ? q.options : [])).filter((o) => o && o.label === labels.handover);
}

// A path is listed when it stands in the text whole: at the start or after
// whitespace, a quote, a backtick, `*` or list punctuation, and followed by
// no path character — sentence punctuation or emphasis (`.`, `!`, `…`, `**`)
// may close it, but `src/old.js` is not listed by `src/old.js.bak`, nor
// `src` by `src/old.js`.
const PATH_EDGE = '[\\s`\'"，、,;；:：。()（）「」[\\]*]';
const PATH_CLOSE = '[.!?…—*-]*(?![.!?…—*-]|[A-Za-z0-9_~/])';
function listedIn(text, p) {
    const esc = String(p).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp('(?:^|' + PATH_EDGE + ')' + esc + '(?=' + PATH_CLOSE + ')').test(String(text || '').replace(/\\/g, '/'));
}

// The refusal for a handover gate an option of which, carrying the handover
// label, leaves out a `Delete:` path of the plan (lib/stages.js
// handoverDeletes), or null. hooks/resume.js stores the same list when that
// option is taken, so the deletions the guard lets through are the ones the
// user saw.
function handoverGap(root, mine, questions) {
    const options = handoverOptions(mine, questions);
    if (!options.length) return null;
    const missing = handoverDeletes(root, mine).filter((p) => options.some((o) => !listedIn(o.description, p)));
    if (!missing.length) return null;
    return 'fankeel: this handover gate cannot go out — the handover option\'s description does not list '
        + missing.map((p) => '`' + p + '`').join(', ') + ', a `Delete:` path in the plan.'
        + ' The handover option is where the user approves the deletions the handover lets run: list every `Delete:` path there,'
        + ' in the report\'s `json gate` block too, and ask again.';
}

// design 2026-11-16 §5: why the gate paused an away run. `backs` is
// markPreanswered's count of Back to answers at this stage (lib/registry.js),
// so one already taken makes this the pause a second Back to ends in.
function pauseWhy(mine) {
    const done = mine && mine.preanswered && mine.preanswered[mine.stage];
    const second = Boolean(done && Number.isInteger(done.backs) && done.backs >= 1);
    return String(mine && mine.stage) + (second ? ' 第二次退回，照規定暫停' : ' 照預答暫停');
}

// away-12: while the user is away on purpose (lib/guard.js awayInForce) a
// question nobody answers is a run stopped for nothing. One the pre-answer
// and the handover could not take is refused with what would let it
// through, never left waiting. A judgement's question (`ask human:`) is not
// refused: emit skips this for it, and tests/gate-handover.test.js pins it.
const TASK_SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js').replace(/\\/g, '/');
// handover-profile-priority §5 item 8: after the handover a user who has
// spoken (spokeAt, hooks/inject.js) is not away, yet handoverAt still holds —
// only a new task or `task.js down` clears it — so the words change and the
// rule does not.
function spokeSinceHandover(mine) {
    const at = Date.parse(mine && mine.handoverAt);
    return Number.isFinite(at) && Number.isFinite(mine.spokeAt) && mine.spokeAt > at;
}
function awayMiss(mine, questions, file, sessionId) {
    if (!awayInForce(mine)) return null;
    const handed = registry.handedOver(mine);
    const why = handed ? 'the plan-gate handover' : '`task.js away`';
    const head = handed && spokeSinceHandover(mine)
        ? 'fankeel: the plan-gate handover is in force — the user has spoken since, and only a new task or `task.js down` lifts it — so this question is not asked. '
        : 'fankeel: the user is away (' + why + '), so this question is not asked — nobody would answer it. ';
    if (isGate(mine, questions) || backGate(mine, questions)) {
        return head + 'A stage gate passes only as the last `json gate` block in ' + file
            + ', asked word for word, one question, exactly one option ending in `(Recommended)`; a second Back to at one stage is not taken.'
            + ' Fix that block — mark the Stay or pause option `(Recommended)` if the work cannot go on — and ask again.';
    }
    return head + 'Ask one single-choice question with exactly one option ending in `(Recommended)` and it is answered with that option;'
        + ' or take the option you would recommend yourself, run `node ' + TASK_SCRIPT + ' note "later: <the question> → <the option taken>" --session ' + sessionId
        + '` so it is on the 收工清單, and carry on.';
}

// The questions that go out: `base` with the report's four plain lines under
// the first question's text (lib/plain.js withPlain), or `base` itself when
// there is no plain to add. A copy: `base` is not changed. withPlain hands
// the question back as it was when the lines are already in it, so a
// controller that pasted them gets them once.
function finalOf(base, plain) {
    if (!plain || !Array.isArray(base) || !base.length || !base[0] || typeof base[0].question !== 'string') return base;
    const out = base.slice();
    out[0] = Object.assign({}, base[0], { question: withPlain(base[0].question, plain) });
    return out;
}

// answered-by-1: beside the stage's answer file, one entry per question this
// hook answered itself — hooks/resume.js writes the answer file after this
// hook and from the tool's response, so the mark cannot live inside it. A
// question that goes to a person takes its entry out: an answer with no
// entry is the user's.
function answeredByPath(root, mine) {
    const file = answerPath(root, mine, mine.stage);
    return file ? file.replace(/-answer\.md$/, '-answer.by.json') : null;
}
function answeredBy(mine) {
    return registry.handedOver(mine) ? 'handover' : awayInForce(mine) ? 'away' : 'preanswer';
}
function markAnswered(root, mine, questions, by, label) {
    const file = answeredByPath(root, mine);
    if (!file) return;
    const asked = (Array.isArray(questions) ? questions : []).map((q) => stripPlain(String((q && q.question) || '')));
    let list = [];
    try {
        const got = JSON.parse(fs.readFileSync(file, 'utf8'));
        if (got && Array.isArray(got.answers)) list = got.answers;
    } catch (e) { /* none yet */ }
    const kept = list.filter((a) => a && !asked.includes(a.question));
    if (by) kept.push(...asked.map((question) => ({ question, answer: String(label), answeredBy: by, at: Date.now() })));
    if (!kept.length) {
        try { fs.unlinkSync(file); } catch (e) { /* none there */ }
        return;
    }
    writeAnswer(file, JSON.stringify({ answers: kept }, null, 2) + '\n');
}

// What this hook has to say, once the station has had its chance. `opts`:
// `judged`, a judgement's own questions; `base`, the questions to send before
// the plain lines (the file's own on a controlled stage; `asked` when
// absent); `plain`, the report's four parts for under the first question;
// `pass`, a stage gate, so one `gate-pass` row is written once it is let
// out; `fixed`, set when `base` is not what was asked. Every output comes
// from one list, `final` — the questions as the user will see them: with no
// answer it goes out as `updatedInput` alone, no permission decision
// (design §0), and only when it differs from what was asked; an answer is
// keyed by `final`'s text; gate.away's 離開 question goes after it.
//
// The gate opens here and nowhere earlier: every `refuse()` in `main` returns
// before `emit`, and a refused question never reaches PostToolUse's
// `gateClose` (hooks/resume.js), so a stamp left by a refusal would read as a
// gate still waiting on the station's gate tab and waiting cards. It is
// stamped before `stationAnswers` waits, so the page sees the gate for that
// wait too, and with `hashOf(base)` — the list gate-2 compares in `main`.
function emit(out, payload, root, mine, values, opts) {
    const o = opts || {};
    const asked = payload.tool_input && payload.tool_input.questions;
    const base = Array.isArray(o.base) ? o.base : asked;
    let final = base;
    try { final = finalOf(base, o.plain); } catch (e) { /* housekeeping: the questions go out without the plain lines */ }
    // design 2026-11-16 §2: before any answer — a pre-answer included — a
    // handover gate whose option one leaves out a Delete: path is sent back.
    if (!o.judged) {
        let gap = null;
        try { gap = handoverGap(root, mine, final); } catch (e) { /* housekeeping: asked as usual */ }
        if (gap) {
            refuse(gap, 'handover-deletes');
            return;
        }
    }
    // A pre-answer is read first, so a gate this task already answered is
    // neither held for an away user nor left waiting on the station.
    let pre = null;
    try { pre = preanswerFor(mine, final, handoffPath(root, mine, mine.stage)); } catch (e) { /* housekeeping: asked as usual */ }
    let handed = null;
    if (!pre && !o.judged) {
        try { handed = handoverFor(mine, final); } catch (e) { /* housekeeping: asked as usual */ }
    }
    if (!pre && !handed && !o.judged) {
        let miss = null;
        try { miss = awayMiss(mine, final, handoffPath(root, mine, mine.stage), payload.session_id); } catch (e) { /* housekeeping: asked as usual */ }
        if (miss) {
            // answered-by-1: no entry is touched — the refused ask is never
            // answered, so an earlier answer the gate gave this same question
            // text still stands, and still reads 交棒代答.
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
        // A mid-stage question is not a gate: it stamps gateAt, never gateAsked
        // (what gate-2 compares against the stage's own gate).
        const gate = isGate(mine, base) || backGate(mine, base);
        registry.gateOpen(root, payload.session_id, gate ? { stage: mine.stage, hash: hashOf(base) } : undefined);
    } catch (e) { /* housekeeping */ }
    let answers = pre ? pre.answers : handed ? handed.answers : null;
    if (pre) {
        try { registry.markPreanswered(root, payload.session_id, mine.stage, pre.label); } catch (e) { /* housekeeping */ }
        // design 2026-11-16 §5: away, a pause taken for the user is a stop
        // nobody sees — written down as stuck, by the gate, so the stop hook
        // lets the turn end and the user meets it on return.
        try {
            if (PAUSE.test(String(pre.label)) && awayInForce(mine)) registry.addStuck(root, payload.session_id, { why: pauseWhy(mine), by: 'gate' });
        } catch (e) { /* housekeeping: the answer still goes out */ }
    } else if (!handed) {
        try {
            answers = stationAnswers(root, mine, values, final);
        } catch (e) { /* housekeeping: the question goes to the terminal */ }
    }
    // answered-by-1: the pre-answer or the handover took it — marked; the
    // station or the terminal is a person — any old entry for it goes.
    try {
        const took = pre || handed;
        markAnswered(root, mine, final, took ? answeredBy(mine) : null, took ? took.label : null);
    } catch (e) { /* housekeeping: the answer still goes out */ }
    // `gate.away`: past AWAY tokens in play, a hint line, and with `ask` one
    // more question after `final`. Not on a question already answered.
    let sent = final;
    try {
        const mode = values ? values['gate.away'] : 'off';
        const line = mode === 'hint' || mode === 'ask' ? awayLine(inspect(payload.transcript_path)) : null;
        if (line) {
            out.systemMessage = out.systemMessage ? out.systemMessage + ' ' + line : line;
            if (mode === 'ask' && !answers && Array.isArray(final) && final.length < 4 && isGate(mine, final)) sent = [...final, AWAY_QUESTION];
        }
    } catch (e) { /* housekeeping: the question goes out as it was */ }
    if (answers) {
        out.hookSpecificOutput = {
            hookEventName: 'PreToolUse',
            permissionDecision: 'allow',
            permissionDecisionReason: pre ? 'fankeel: pre-answered for this task (task.js preanswer): ' + pre.label
                : handed ? (registry.handedOver(mine) ? 'fankeel: answered after the plan-gate handover: ' : 'fankeel: answered while the user is away (task.js away): ') + handed.label
                    : 'fankeel: answered on the station',
            updatedInput: Object.assign({}, payload.tool_input, { questions: final, answers }),
        };
    } else if (!isDeepStrictEqual(sent, asked)) {
        out.hookSpecificOutput = {
            hookEventName: 'PreToolUse',
            updatedInput: Object.assign({}, payload.tool_input, { questions: sent }),
        };
    }
    if (Object.keys(out).length) process.stdout.write(JSON.stringify(out));
    const lead = Array.isArray(base) && base[0] ? String(base[0].question || '') : '';
    if (pre || handed) intercept(pre ? 'preanswer' : 'handover', 'answered', { digest: (pre || handed).label + ' ← ' + lead });
    const mended = Array.isArray(o.fixed) ? o.fixed : [];
    if (o.pass) intercept('gate-pass', 'pass', { digest: lead, fixed: o.fixed === true || mended.length > 0, fields: mended });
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

const GATE_BLOCK = /`{3}json gate\r?\n[\s\S]*?\r?\n`{3}/g;
const branchgap = require('../lib/branchgap.js');
// The `push: ask` line `task.js land stay` printed, rebuilt from the record
// as scripts/task.js cmdLand built it, or null where it printed none. The
// record keeps no base, and a theme line's reason names it, so a theme
// branch is matched by the line's opening only.
function askLine(land, values) {
    if (land.integration !== 'stay' || typeof land.branch !== 'string' || !land.gap) return null;
    const v = values || {};
    const limit = profileLib.parseBranchLimit(String(v['branch.limit'] || '')) || { days: 3, commits: 100 };
    const themes = profileLib.parseBranchTheme(v['branch.theme'] == null ? null : String(v['branch.theme'])) || [];
    const past = branchgap.over(Object.assign({ branch: land.branch, base: null }, land.gap), limit, themes);
    if (!past || !(land.gap.unpushed > 0)) return null;
    const theme = themes.some((t) => t.branch === land.branch);
    return { text: theme ? 'push: ask — 主題線 ' + land.branch + ' ' : 'push: ask — ' + past + '，沒推 ' + land.gap.unpushed, exact: !theme };
}
// land-stay-1: why a stage agent's land gate cannot go out yet, or null. The
// session must hold the land record `task.js land` writes (scripts/task.js
// cmdLand); where that record measured a distance (`land.gap`), the report
// must carry the `branch:` and `push:` lines the command printed.
function landGap(mine, file, sessionId, values, gate) {
    if (!mine || mine.stage !== 'land') return null;
    const land = mine.land && typeof mine.land === 'object' ? mine.land : null;
    const tail = ' SendMessage the stage agent to run it — `task.js land stay --session ' + sessionId + '` off the base with no worktree, else the verb the profile or the menu settled —'
        + ' copy the `branch:` and `push:` lines it prints into ' + file + ' above the gate block, and ask again when it returns the path.';
    if (!land) return 'fankeel: this land gate cannot go out — the session has no land record, so `task.js land` never ran.' + tail;
    // worktree-gc design §4: past worktree.limit `task.js land` recorded the
    // `worktrees:` line it printed, and the report carries it word for word,
    // as the push: ask line past branch.limit does below.
    const wt = land.worktrees && typeof land.worktrees.line === 'string' ? land.worktrees.line.trim() : '';
    if (wt) {
        let body = '';
        try { body = fs.readFileSync(file, 'utf8').replace(GATE_BLOCK, ''); } catch (e) { /* no report: reportMissing says so */ }
        if (!body.split(/\r?\n/).some((l) => l.trim() === wt)) {
            return 'fankeel: this land gate cannot go out — past worktree.limit ' + land.worktrees.limit + ', `task.js land` printed `' + wt + '` and the report does not carry it.'
                + ' SendMessage the stage agent to copy that line and the `kept` lines under it into ' + file + ' above the gate block, and ask again when it returns the path.';
        }
    }
    if (!land.gap) return null;
    let text = '';
    try { text = fs.readFileSync(file, 'utf8').replace(GATE_BLOCK, ''); } catch (e) { /* no report: reportMissing says so */ }
    const missing = ['branch', 'push'].filter((k) => !new RegExp('^' + k + ': \\S', 'm').test(text));
    if (missing.length) return 'fankeel: this land gate cannot go out — the report has no ' + missing.map((k) => '`' + k + ':`').join(' or ') + ' line from `task.js land`.' + tail;
    // Option (b): past branch.limit the push question is on the gate, so
    // the line is in the report and in plain.risk, word for word.
    const want = askLine(land, values);
    if (!want) return null;
    const has = text.split(/\r?\n/).some((l) => (want.exact ? l.trim() === want.text : l.trim().startsWith(want.text)));
    if (!has) return 'fankeel: this land gate cannot go out — past branch.limit with unpushed commits, `task.js land` printed `' + want.text.trim() + '`, and the report has a different `push:` line.' + tail;
    const risk = gate && gate.plain && typeof gate.plain.risk === 'string' ? gate.plain.risk : '';
    return risk.includes(want.text) ? null : 'fankeel: this land gate cannot go out — `plain.risk` in ' + file + ' does not carry `' + want.text.trim() + '` word for word, so the user would not see 「推所有遠端？」 at this gate.'
        + ' SendMessage the stage agent to copy it into `plain.risk` in backticks, and ask again when it returns the path.';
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

// survey-8 (docs/90-agent/plans/2026-11-25-todo-patrol-design.md §1): a patrol
// survey gate — the survey's gate over a report listing this round's TODO, a
// `- do now：` line above its gate block, the line the station's gate page
// draws — always hands the user the gate page url. It is sent back once with
// the lines for the session to print just above the question, in session and
// on a controlled survey (whose rule, lib/stages.js LINK_RULE, asks the
// same and was not checked). The lines are lib/render.js gateLinks from
// serve.json, never a probe; with none, the desk line at the station's default
// url (scripts/station.js:186), which answers once a station starts, and the
// command that starts one. Once per question (hashOf), kept in the task
// directory's survey-links.json: asked again, it goes out. Not while the user
// is away: nobody would read the lines. Null: go.
const DO_NOW_LINE = /^- do now[：:]\s*\S/m;
const STATION_SCRIPT = path.join(__dirname, '..', 'scripts', 'station.js').replace(/\\/g, '/');
const STATION_DEFAULT_URL = 'http://127.0.0.1:28888/';
function serveRecord() {
    if (process.env.FANKEEL_SERVE === 'off') return null;
    const dir = profileLib.configDirOf();
    return dir ? require('../lib/serve.js').readServeRecord(dir) : null;
}
function surveyLinks(mine, questions, file, sessionId) {
    if (!mine || mine.stage !== 'survey' || !file || !sessionId || awayInForce(mine) || !isGate(mine, questions)) return null;
    let text = '';
    try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return null; }
    const at = text.search(/`{3}json gate/);
    if (!DO_NOW_LINE.test(at < 0 ? text : text.slice(0, at))) return null;
    const mark = path.join(path.dirname(file), 'survey-links.json');
    const key = hashOf(questions);
    let asked = {};
    try {
        const got = JSON.parse(fs.readFileSync(mark, 'utf8'));
        if (got && got.asked && typeof got.asked === 'object') asked = got.asked;
    } catch (e) { /* none refused yet */ }
    if (asked[key]) return null;
    const { gateLinks } = require('../lib/render.js');
    const only = (list) => list.filter((l) => /^(gate page|phone): /.test(l));
    const served = only(gateLinks(serveRecord(), sessionId));
    const lines = served.length ? served : only(gateLinks({ url: STATION_DEFAULT_URL }, sessionId));
    if (!lines.length) return null;
    try {
        writeAnswer(mark, JSON.stringify({ asked: Object.assign({}, asked, { [key]: true }) }) + '\n');
    } catch (e) {
        return null;
    }
    return 'fankeel: this survey lists this round\'s TODO, and the user opens each one on the station gate page before answering.'
        + (served.length ? '' : ' No station is serving on this machine yet: start one with `node ' + STATION_SCRIPT + ' serve` (Bash run_in_background); the page answers at this url once it starts, and the phone: line comes with a station on the tailnet.')
        + ' Print these lines in your reply, each on its own line, just before AskUserQuestion — never inside an option — then ask again unchanged:\n'
        + lines.join('\n');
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

    const before = mine.gateAsked && typeof mine.gateAsked === 'object' ? mine.gateAsked : null;

    // `stage.agents`: the controller typed this AskUserQuestion call, so what
    // reaches this hook copies the handoff's gate word for word, is a botched
    // copy the file's own questions replace, or is a question of its own.
    // docs/archive/2026-09-19-survey-brain-design.md §6;
    // docs/99-archive/2026-11-13-gate-first-try-design.md §2.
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
        // stage agent's, in a report it wrote itself at the handoff path; on
        // a patrol route that also carries design, the do-now line alone.
        let owed = null;
        let wide = false;
        try {
            const entries = values && !controlled && isGate(mine, payload.tool_input && payload.tool_input.questions) ? patrolEntries(root, mine) : null;
            wide = !!(entries && entries.doNowOnly);
            if (entries && entries.length) owed = reportProblem(file, entries);
        } catch (e) { /* housekeeping */ }
        if (owed) {
            refuse('fankeel: this patrol\'s survey gate cannot go out — ' + owed.detail
                + (wide ? '. Write the do-now line into ' + file + ', then ask again.' : '. Write ' + file + ' so every open entry has its line, then ask again.'));
            return;
        }
        // §6, gate-19 and the plain parts, in one refusal (design §3). A gate
        // this session typed is first set right where the difference is
        // mechanical — the header, option one's case (lib/handoff.js fixGate)
        // — and that corrected copy is what goes out. Then every problem left
        // is named at once: the report missing at the handoff path
        // (controlled or not, so the station's gate page has what the user
        // is about to be asked), each gate-19 format problem, a broken plain
        // part. The refusal's intercept rule is the first problem's. Only on
        // the stage's gate (`isGate`): a question mid-stage owes no report. A
        // Back-to gate (backGate) is mended and takes the plain lines but is
        // not refused.
        // Every stage gate let out writes its pass row (`staged`).
        const typed = payload.tool_input && payload.tool_input.questions;
        let base = typed;
        let fixed = [];
        let plain = null;
        let staged = false;
        try {
            const gated = Boolean(isGate(mine, typed));
            const own = Boolean(values && !controlled);
            staged = gated || Boolean(backGate(mine, typed));
            const next = nextStage(mine.stage, mine.route);
            const route = normaliseRoute(mine.route) || FULL_ROUTE;
            if (own && staged) {
                const mended = fixGate(typed, next, route);
                base = mended.questions;
                fixed = mended.fixed;
            }
            const problems = [];
            const why = values && gated && file ? reportMissing(file) : null;
            if (why) {
                problems.push({ rule: 'no-report', text: 'fankeel: this gate cannot go out — ' + why + '. ' + (controlled
                    ? 'Wait for the stage agent to return that path, then copy its `json gate` block word for word.'
                    : 'Write this stage\'s report there, ending in a `json gate` block holding these questions (the station\'s gate page reads it), then ask again.') });
            }
            if (own && gated) {
                // Judged with the four plain lines cut off the first question:
                // they are the hook's to add (finalOf), and a question carrying
                // them no longer ends in the ？ the format wants.
                const bare = [Object.assign({}, base[0], { question: stripPlain(String(base[0].question || '')) })].concat(base.slice(1));
                // design 2026-11-16 §2: a handover's option one may carry the
                // plan's whole Delete: list past MAX_DESCRIPTION — the label
                // lib/stagegate.js roomyFor names, as stageGate hands readGate.
                let roomy = null;
                try { roomy = roomyFor(root, mine); } catch (e) { /* housekeeping: the cap stands */ }
                for (const bad of formatProblems({ questions: bare }, next, route, { roomy })) {
                    problems.push({ rule: 'gate19-format', at: bad.at, text: 'fankeel: this gate cannot go out — `' + bad.at + '`: ' + bad.detail + '. Rewrite it in the gate-19 format and ask again.' });
                }
                // The handover's four labels, refused by name here so a
                // controller that lost the entry line gets them back.
                const missing = handoverMissing(mine, base);
                if (missing) {
                    problems.push({ rule: 'handover-labels', at: 'questions[0].options', text: 'fankeel: this gate cannot go out — ' + handoverMissingText(mine, missing) + '. Rewrite the gate (and the report\'s `json gate` block) with those four options and ask again.' });
                }
            }
            if (own && gated && mine.stage === 'design' && file && !why && !designReviewLine(file)) {
                problems.push({ rule: 'design-review', at: 'design-review', text: 'fankeel: this gate cannot go out — ' + DESIGN_REVIEW_OWED + '. Then ask again.' });
            }
            const filed = own && staged && file && !why ? readGate(file) : null;
            if (filed && !filed.invalid) {
                const bad = plainProblem(filed.plain, todoIds(root).ids);
                if (bad && gated) {
                    problems.push({ rule: 'plain-shape', at: bad.at, text: 'fankeel: this gate cannot go out — `' + bad.at + '`: ' + bad.detail + '. The block in ' + file + ' needs ' + PLAIN_SHAPE + '. Fix it and ask again.' });
                }
                if (!bad) plain = filed.plain;
            }
            if (problems.length) {
                refuse(problems.map((p) => p.text).join('\n'), problems[0].rule, problems.filter((p) => p.at).map((p) => p.at));
                return;
            }
        } catch (e) { /* housekeeping */ }
        // survey-8: the gate page lines, once, before a survey gate listing this round's TODO.
        let links = null;
        try { links = surveyLinks(mine, typed, file, payload.session_id); } catch (e) { /* housekeeping: asked as usual */ }
        if (links) {
            refuse(links, 'survey-links');
            return;
        }
        const said = skip ? ['fankeel: gate not confirmed — ' + skip + '.'] : [];
        // `values` is null when the profile could not be read: nothing then
        // says whether the stage is controlled, so nothing is said about it.
        try {
            const thin = values && !controlled ? thinGate(mine, payload.tool_input && payload.tool_input.questions) : null;
            if (thin) said.push(thin);
        } catch (e) { /* housekeeping */ }
        return emit(withNote(said.length ? { systemMessage: said.join(' ') } : {}), payload, root, mine, values, { base, plain, pass: staged, fixed });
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
            + ' the next stage, or a stage on this route to send the work back to), then ask again when it returns the path. Do not write the question yourself.', null, errors.map((p) => p.at));
        return;
    }

    const asked = (payload.tool_input && payload.tool_input.questions) || null;
    // A copy with the four plain lines pasted under its first question is the
    // file's gate too: finalOf adds them once. Left in, they drag the overlap
    // below ATTEMPT_THRESHOLD and the copy went out as the controller's own.
    const bare = Array.isArray(asked) && asked[0] && typeof asked[0].question === 'string'
        ? [Object.assign({}, asked[0], { question: stripPlain(asked[0].question) })].concat(asked.slice(1)) : asked;
    const matches = gateMatches(asked, gate.questions) || gateMatches(bare, gate.questions);
    let fixed = false;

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
        if (!looksLikeAttempt) {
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
            // The controller's own question goes out as typed; a stage gate
            // among them still writes its pass row, with no plain lines (the
            // file's `plain` belongs to the file's gate).
            skip = skipReason({ stage: mine.stage, controlled, matches: false, agents, inflight: runningMark(mine, mine.stage), handoff: file });
            let own = false;
            try { own = Boolean(isGate(mine, asked) || backGate(mine, asked)); } catch (e) { /* housekeeping: no pass row */ }
            return emit(withNote(skip ? { systemMessage: 'fankeel: gate not confirmed — ' + skip + '.' } : {}), payload, root, mine, values, { pass: own });
        }
        // design §2: a botched copy — a paraphrase, a dropped option, a stale
        // draft — is not sent back to be typed again. The file's own
        // `questions` go out in its place, as a match does below: the same
        // gate-2 check, the in-flight mark cleared, the plain lines added.
        fixed = ['questions'];
    }

    // gate-2: the same stage, the same questions, and an answer written since
    // they were first asked — the stage agent rewrote its report and not its
    // gate. Refused, so it takes out what the answer settled rather than the
    // user answering it twice. Compared on the file's own questions before
    // the plain lines go under them: the list emit stamps on gateOpen.
    const base = gate.questions;
    const answer = answerPath(root, mine, mine.stage);
    let answeredAt = null;
    try { answeredAt = fs.statSync(answer).mtimeMs; } catch (e) { /* no answer yet */ }
    if (before && before.stage === mine.stage && before.hash === hashOf(base) && Number.isFinite(before.at)
        && answeredAt !== null && answeredAt > before.at) {
        refuse('fankeel: this gate is unchanged since the user answered it (' + answer + '). SendMessage the stage agent to'
            + ' rewrite the gate in ' + file + ', taking out the options that answer settled, then ask again when it returns the path.');
        return;
    }

    // land-stay-1: the stage agent's land gate waits on `task.js land`,
    // pre-answered or not.
    let unlanded = null;
    try { unlanded = landGap(mine, file, payload.session_id, values, gate); } catch (e) { /* housekeeping: asked as usual */ }
    if (unlanded) {
        refuse(unlanded, 'land-unrecorded');
        return;
    }

    // survey-8: a controlled survey's gate earns the same lines once, judged
    // on the file's own questions, so the copy asked again goes out.
    let links = null;
    try { links = surveyLinks(mine, base, file, payload.session_id); } catch (e) { /* housekeeping: asked as usual */ }
    if (links) {
        refuse(links, 'survey-links');
        return;
    }

    // The file's own questions go out, with its four plain lines under the
    // first. The stage agent has handed its gate back, so it is no longer in
    // flight. There is no SubagentStop hook in .claude-plugin/plugin.json;
    // this is the one place the mark is cleared. No `agentId`: every mark on
    // this record clears, not only the one that reported. Correct
    // specifically because a real, matched gate only ever comes from this
    // stage's closing brain (design §1, bullet 6) — by the time it is asked,
    // every group this stage ran has already returned, so nothing is left
    // standing to spare.
    try {
        registry.clearInflight(root, payload.session_id);
    } catch (e) { /* housekeeping */ }
    return emit(withNote(idsWarning ? { systemMessage: 'fankeel: ' + idsWarning + '.' } : {}), payload, root, mine, values, { base, plain: gate.plain, pass: true, fixed });
}

// Deliberately silent. Whatever went wrong, the question still has to reach
// the user.
run(main);
