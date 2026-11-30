'use strict';

// What this session has already lost.
//
// Compaction is not free and it is not reversible. The transcript records
// exactly what each one cost, so there is no need to guess at a percentage — and
// no need to know the window size, which the hook payload does not carry and the
// transcript does not either.
//
//   "compactMetadata": { "trigger": "manual", "preTokens": 479852,
//                        "postTokens": 24905, "cumulativeDroppedTokens": 1120198 }
//
// `cumulativeDroppedTokens` is the running total for the session, so the most
// recent entry is the whole answer and there is no counting to do.
//
// There are two triggers. A compaction having happened at all is one: compaction
// only happens when the window filled, so one is already proof this session
// reached its limit.
//
// The other is how much is in play now, because waiting for the first compaction
// means the warning always arrives after the loss rather than before it. 400k is
// the line, set from a session that sat around 300k through ordinary work — far
// enough above that to mean something, far enough below a 1M window to leave room
// to hand over calmly. A window smaller than that reaches its own compaction
// first, and the other trigger catches it.

const fs = require('node:fs');

// The last compaction sat 29KB from the end of a 13MB transcript, and 512KB
// caught two of them. A tail rather than the file, because this runs before
// every prompt and reading thirteen megabytes to find one number is not a thing
// to do sixty times an hour.
//
// A compaction older than the tail reads as none, and that is the right failure:
// it means a great deal has happened since without another one.
const TAIL = 512 * 1024;

// Tokens in play above which a session is worth moving out of, before the first
// compaction rather than after it.
const BUSY = 400000;

// Where hooks/budget.js starts nudging a subagent to hand off, and where it
// starts refusing everything but that handoff — on the subagent's own
// transcript (`agent-<id>.jsonl`), never the main session's `BUSY` above.
// BUSY and HARD are independent: session f44b1c61's worst subagent reached 544k
// tokens before it ever returned, and this design exists to end one long before
// that, regardless of what the main session's own BUSY happens to be.
const SOFT = 300000;
const HARD = 450000;

// The optional backslashes are not decoration. `usage` is a real field on a
// transcript line, but `compactMetadata` arrives nested inside a stringified
// payload, so on disk it reads \"cumulativeDroppedTokens\":326893 — quotes
// escaped. A pattern written for the plain form matches nothing and reports a
// session that has never compacted, which is the most reassuring possible way
// to be wrong.
const DROPPED = /\\?"cumulativeDroppedTokens\\?":\s*(\d+)/g;

function readTail(file, bytes) {
    let fd;
    try {
        fd = fs.openSync(file, 'r');
    } catch (e) {
        return null;
    }
    try {
        const size = fs.fstatSync(fd).size;
        const take = Math.min(size, bytes);
        const buf = Buffer.alloc(take);
        fs.readSync(fd, buf, 0, take, size - take);
        return buf.toString('utf8');
    } catch (e) {
        return null;
    } finally {
        try { fs.closeSync(fd); } catch (e) { /* closing a read handle */ }
    }
}

// One transcript row, or null: the tail's first line is cut mid-row, and a row
// that does not parse carries nothing this file reads.
function rowOf(line) {
    try {
        const row = JSON.parse(line);
        return row && typeof row === 'object' ? row : null;
    } catch (e) {
        return null;
    }
}

const count = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

// What the session currently holds, from the most recent usage record. The three
// input figures together are the context that was sent, whatever share of it the
// cache served. Only an assistant row's own `message.usage` is one: the same
// text inside a tool result or a message body is a quotation, and reading it
// reported 652k in play for a subagent that had read a test fixture.
function usedFrom(text) {
    let last = null;
    for (const line of text.split('\n')) {
        if (!line.includes('"usage"')) continue;
        const row = rowOf(line);
        const usage = row && row.type === 'assistant' && row.message && row.message.usage;
        if (!usage || typeof usage !== 'object') continue;
        last = count(usage.input_tokens) + count(usage.cache_creation_input_tokens) + count(usage.cache_read_input_tokens);
    }
    return last !== null && last > 0 ? last : null;
}

// Only a compact_boundary row records a compaction. The pattern still runs over
// the row's own text, because `compactMetadata` sits inside a string there.
function droppedFrom(text) {
    let last = null;
    for (const line of text.split('\n')) {
        if (!line.includes('compact_boundary')) continue;
        const row = rowOf(line);
        if (!row || row.type !== 'system' || row.subtype !== 'compact_boundary') continue;
        DROPPED.lastIndex = 0;
        let m;
        while ((m = DROPPED.exec(line)) !== null) last = parseInt(m[1], 10);
    }
    return Number.isFinite(last) ? last : null;
}

// Never throws and never reports a guess. A transcript that cannot be read, or
// carries neither figure, returns null and the caller says nothing — this is an
// extra line on a block that has to arrive whatever happens.
function inspect(transcriptPath) {
    if (typeof transcriptPath !== 'string' || !transcriptPath.trim()) return null;
    const text = readTail(transcriptPath, TAIL);
    if (text === null) return null;
    const dropped = droppedFrom(text);
    const used = usedFrom(text);
    if (dropped === null && used === null) return null;
    return { dropped: dropped || 0, used: used || 0 };
}

// The host compacts on its own once a window is set: measured 2026-10-12,
// headless and mid-turn, at the window less some 30k
// (docs/90-agent/reports/2026-10-12-compact-window-probe.md). What it does
// with none set was not measured. One Desktop session grew from 450k to 629k
// across sixteen turn ends, uncompacted; its window size, and whether the
// variable was set there, were not recorded. The hook reads the variable from its
// own environment — whether one written under "env" in settings.json
// reaches a hook is not measured yet.
const WINDOW = 'CLAUDE_CODE_AUTO_COMPACT_WINDOW';

function windowSet(env) {
    const n = Number(env && env[WINDOW]);
    return Number.isFinite(n) && n > 0;
}

// Last on the line and only before the first compaction: tests/resume.test.js
// reads the line's head, and tests/render.test.js caps the whole block.
const NO_WINDOW = ' No auto-compact window is set: tell the user (' + WINDOW + ', or /compact).';

// A tier of the profile's compact.at (lib/profile.js KEYS): hooks/compact.ts
// compacts there, so the session has a window whatever the variable says.
const tier = (at) => /^(350000|450000|600000|1000000)$/.test(String(at));

// compact-overdue: tokens past a tier at which hooks/compact.ts has plainly not
// acted (a Desktop session sat at 511k with 350000 set and autoCompactEnabled
// false, 2026-11-30). Its own retries span three seconds, so a margin this wide
// is never a compaction merely in flight.
const OVERDUE = 50000;

const overdue = (info, at) => tier(at) && info.used >= Number(at) + OVERDUE
    ? ' compact.at is ' + k(Number(at)) + ' and nothing compacted there: run /compact now.'
    : '';

const k = (n) => (n >= 1000000 ? (n / 1000000).toFixed(1) + 'M' : Math.round(n / 1000) + 'k');

// One line, and only when something has actually been lost. The advice is the
// part worth carrying: a new session is obvious, and that the task survives the
// move is not.
// `sessionId` is only spent on the compaction branch, and that is the whole
// design. The id is disclosed in the `init` block, which a session sees only
// while it has no task; once it owns one the block never repeats it, so the
// session that most needs it is the one that cannot get it — after a compaction
// the id is out of context and every `task.js` call needs `--session <id>`.
//
// The compaction line is already conditional on something having been dropped,
// which is exactly the case, so a session that has never compacted still has the
// id where it first saw it and pays nothing for this.
function contextLine(info, sessionId, env, compactAt) {
    if (!info) return null;
    const busy = info.used >= BUSY;
    const late = overdue(info, compactAt);
    if (!info.dropped && !busy && !late) return null;

    const carry = "This stage's gate gets a fourth option, hand off: set next with task.js next --handoff --from-gate, then a new terminal and /fankeel → Adopt.";
    if (!info.dropped) {
        return 'context: ' + k(info.used) + ' in play, nothing dropped yet. ' + carry + (env && !windowSet(env) && !tier(compactAt) ? NO_WINDOW : '') + late;
    }
    const heavy = info.dropped >= 1000000;
    // Inline with the counts rather than a sentence of its own: an id is 36
    // characters before anything is said about it, and this line sits in the one
    // block whose whole discipline is that it still gets read to the end.
    const id = sessionId ? ', --session ' + sessionId : '';
    return 'context: ' + k(info.dropped) + ' tokens dropped'
        + (info.used ? ', ' + k(info.used) + ' in play' : '') + id + '. '
        + (heavy ? 'Start a fresh session before the next one. ' : '')
        + carry + late;
}

// Tokens in play above which leaving for over an hour is worth a /compact first:
// the prompt cache expires meanwhile, and the return rewrites everything in play.
const AWAY = 200000;

// One line for the gate's systemMessage (profile gate.away), or null.
function awayLine(info) {
    if (!info || info.used <= AWAY) return null;
    return 'fankeel: ' + k(info.used) + ' in play. If you leave for over an hour, run /compact first, or the return rewrites all of it.';
}

// The extra gate question (gate.away = ask); hooks/resume.js looks for the header.
// Each option says what happens after it, because the 2026-10-19 answers read
// 要離開 as "stop and wait", and that left nothing done when the user came back.
const AWAY_AUTO = '要離開，後面的站自己過';
const AWAY_QUESTION = {
    question: '接下來要離開超過 1 小時嗎？',
    header: '離開',
    multiSelect: false,
    options: [
        { label: '不離開', description: '照常：做到下一個要你決定的地方就問你' },
        { label: '要離開，繼續做', description: '我不停手，做到下一個要你決定的地方；那時先壓縮 context、不發問就停，你回來打任何字我再問那一題' },
        { label: AWAY_AUTO, description: '路線上每一站的 gate 都走標 (Recommended) 的那一項；push、刪除、merge、啟動程式仍停下等你；回來時 band 與手機列出代答過的站和停在哪' },
    ],
};

// docs/03-decisions/2026-11-06-controller-machine-turns.md: which kind of
// turn fired UserPromptSubmit, read off the newest user row that carries an
// `origin`. The prompt is checked against the kind as a second signal, so a
// typed prompt that fires before its own row is written can never be taken
// for the hand-back row before it.
const MACHINE_SIGNS = {
    peer: /<agent-message\b|\[Subagent hand-back\]/,
    'task-notification': /^\s*<task-notification>/,
};

function lastPrompt(transcriptPath, prompt) {
    if (typeof transcriptPath !== 'string' || !transcriptPath.trim()) return null;
    const text = readTail(transcriptPath, TAIL);
    if (text === null) return null;
    const lines = text.split('\n');
    for (let i = lines.length - 1; i >= 0; i--) {
        if (!lines[i].includes('"origin"')) continue;
        const row = rowOf(lines[i]);
        const kind = row && row.type === 'user' && row.origin && typeof row.origin.kind === 'string' ? row.origin.kind : null;
        if (!kind || typeof row.uuid !== 'string') continue;
        const sign = MACHINE_SIGNS[kind];
        if (!sign) return { uuid: row.uuid, kind: kind === 'human' ? 'human' : 'other' };
        return { uuid: row.uuid, kind: sign.test(String(prompt || '')) ? kind : 'other' };
    }
    return null;
}

// The full block every MACHINE_EVERY-th machine turn in a row, so a long run
// of hand-backs still sees the whole controller block now and then.
const MACHINE_EVERY = 10;

// Short only for a machine turn this hook has not answered before, at the
// stage and compaction count the last answer saw. Anything else — a human,
// an unreadable transcript, a row already answered, a new stage, a compaction,
// no state yet — is the full block, and restarts the count.
function machineState(prev, last, stage, dropped) {
    const p = prev && typeof prev === 'object' ? prev : {};
    const d = Number.isFinite(dropped) ? dropped : 0;
    const uuid = last ? last.uuid : null;
    const fresh = !!last && MACHINE_SIGNS[last.kind] !== undefined && last.uuid !== p.uuid;
    const n = (Number.isFinite(p.n) ? p.n : 0) + 1;
    const short = fresh && p.stage === stage && p.dropped === d && n < MACHINE_EVERY;
    return { short, state: { n: short ? n : 0, uuid: uuid || (p.uuid === undefined ? null : p.uuid), dropped: d, stage } };
}

// `k` is exported as `tokens` rather than renamed: one definition of how a token
// count is written, and callers outside this file get a name that says so.
module.exports = { inspect, contextLine, OVERDUE, tokens: k, awayLine, AWAY, AWAY_QUESTION, AWAY_AUTO, TAIL, BUSY, SOFT, HARD, readTail, lastPrompt, machineState, MACHINE_EVERY };
