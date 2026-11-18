'use strict';

// design §6 (task-20261118T051205): the 2026-11-18 design skipped skill step
// 1 — who opens the screen, and in what situation — derived `## Use` from the
// pages that already existed, and drew two layouts before the user pointed at
// the PM's situation. The 11-13 Factory v2 judgement's pick B had landed only
// the block list; nothing stopped a mockup drawn without the situation. This
// is the stop: hooks/guard.js refuses a fankeel:fankeel-mockup dispatch while
// design.md fails it. Pure: the caller reads the file.

const HEADING = /^##\s+Situation(?![A-Za-z])/;
const END = /^#{1,2}\s/;
const ASK = ' Before the mockup, ask the user who opens this screen and in what situation, and which questions the first screen must answer, most urgent first (AskUserQuestion, one at a time). Write them into design.md under `## Situation`: who, the situation, the questions numbered Q1, Q2…, and as its last line `confirmed: <the answer the user confirmed>`. Then dispatch the mockup.';

function situationLines(designText) {
    const lines = String(designText || '').split(/\r?\n/);
    const at = lines.findIndex((l) => HEADING.test(l.trim()));
    if (at === -1) return null;
    const rest = lines.slice(at + 1);
    const end = rest.findIndex((l) => END.test(l.trim()));
    return end === -1 ? rest : rest.slice(0, end);
}

function situationProblem(designText) {
    const lines = situationLines(designText);
    if (!lines) return 'fankeel: design.md has no `## Situation` section, so nobody has said who opens this screen.' + ASK;
    if (!lines.some((l) => l.trim().startsWith('confirmed:'))) return 'fankeel: design.md\'s `## Situation` has no `confirmed:` line, so the user has not confirmed it.' + ASK;
    return null;
}

function situationQuestions(designText) {
    const lines = situationLines(designText) || [];
    return lines.map((l) => l.trim()).filter((l) => /^Q\d+\b/.test(l));
}

module.exports = { situationProblem, situationQuestions };
