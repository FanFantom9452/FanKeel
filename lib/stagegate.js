'use strict';

// The gate as hooks/gate.js reads it: readGate with the next stage, the
// route and the pause, floor, TODO-id and patrol rules. scripts/await.js and
// scripts/gate-check.js read it here, so neither passes a gate the hook then
// refuses (TODO await 等 gate 過檢查才交接).
const { nextStage, normaliseRoute, FULL_ROUTE, handoverLabels, handoverDeletes } = require('./stages.js');
const fs = require('node:fs');
const { readGate, patrolEntries } = require('./handoff.js');

// design 2026-11-16 §2 (index 共用介面「交棒題 option one 的說明長度」): the
// option-one label formatProblems lets past MAX_DESCRIPTION — the handover
// label, at the handover stage, when the plan has a Delete: path
// (lib/stages.js handoverDeletes) — or null, and the cap stands.
function roomyFor(root, mine) {
    const labels = handoverLabels(mine && mine.route);
    if (!mine || mine.stage !== labels.stage) return null;
    return handoverDeletes(root, mine).length ? labels.handover : null;
}

function stageGate(root, mine, file) {
    const todo = require('./plain.js').todoIds(root);
    const rules = { pause: true, plain: true, floor: mine.floor, ids: todo.ids, patrol: patrolEntries(root, mine) };
    // Set apart from the literal above: lib/flows.js gateKeys draws that
    // literal's keys into the gate flow (tests/fixtures/flows/hooks.mmd).
    try { rules.roomy = roomyFor(root, mine); } catch (e) { /* housekeeping: the cap stands */ }
    const gate = readGate(file, nextStage(mine.stage, mine.route), normaliseRoute(mine.route) || FULL_ROUTE, rules);
    return { gate, warning: todo.warning || null };
}

// brain-1: on 2026-10-19 a verify gate went out with its adversary line saying
// the adversary had not come back yet. The line is the verify template's
// `- adversary: ...` (lib/stages.js), colon half- or full-width. Over the 160
// verify handoffs under .fankeel/build/ that carry one, these words hit the
// two genuinely unreturned ones and nothing else; a bare `pending` or `waiting`
// counts only as the whole answer, since a result can quote "nothing pending".
const ADVERSARY = /^\s*[-*]?\s*adversary\s*[:：][ \t]*(.+)$/im;
const UNRETURNED = /未回|尚未回|還沒回|沒有回來|結果未知|not (?:yet )?returned|has not returned|still running|^\s*(?:pending|waiting)\b/i;

function unreturned(file) {
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return null; }
    const m = ADVERSARY.exec(text);
    return m && UNRETURNED.test(m[1]) ? m[1].trim() : null;
}

// verify-6 (user ruling 2026-11-06): no regex over "not dispatched". The
// report owes one `- adversary: ...` line saying which adversary went out and
// what it returned (or that none did, and why); a missing line blocks.
function adversaryLine(file) {
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return ''; }
    const m = ADVERSARY.exec(text);
    return m ? m[1].trim() : '';
}

// gate-batch: every reason a stage's gate cannot go out, in one list: the
// gate's own problems (readGate's `problems`, or its single `invalid`), then
// the verify report's adversary line. hooks/gate.js and hooks/gate-write.js
// print the list; scripts/gate-check.js keeps its own wording per case.
function gateErrors(gate, mine, file) {
    const out = [];
    if (gate && gate.invalid) out.push(...(gate.problems || [{ at: gate.invalid, detail: gate.detail }]));
    if (mine && mine.stage === 'verify') {
        if (!adversaryLine(file)) {
            out.push({ at: 'adversary', detail: 'the verify report has no `- adversary: ...` line; add one line naming the adversary you dispatched and what it returned (the claim it defeated → build, or "nothing"); if you dispatched none, say so and why on that line' });
        } else {
            const pending = unreturned(file);
            if (pending) out.push({ at: 'adversary', detail: 'the adversary line says it has not returned — "' + pending.slice(0, 120) + '"; wait until it does and put what it defeated on that line' });
        }
    }
    return out;
}

module.exports = { stageGate, roomyFor, gateErrors, adversaryLine, unreturned };
