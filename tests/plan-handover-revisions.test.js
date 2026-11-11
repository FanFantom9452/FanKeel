'use strict';
// The three decisions docs/03-decisions/2026-11-11-plan-handover.md revises
// each point at it; 10-19 says which half was revised and which still holds;
// all three stay decision pages that pass the plain rules and docs-check.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { proseFindings } = require('../lib/plain.js');
const { checkFile } = require('../scripts/docs-check.js');

const ROOT = path.join(__dirname, '..');
const DIR = 'docs/03-decisions/';
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

for (const page of ['2026-10-19-no-unattended-gate.md', '2026-11-03-preanswered-gate.md', '2026-11-06-away-queue.md']) {
    test(page + ' points at the 11-11 plan handover and stays a clean decision page', () => {
        const rel = DIR + page;
        const text = read(rel);
        assert.match(text, /^---\r?\nstatus: decision\r?\n/);
        assert.match(text, /\]\(2026-11-11-plan-handover\.md\) 修訂|\[2026-11-11 plan 關卡交棒\]\(2026-11-11-plan-handover\.md\)/);
        assert.deepEqual(proseFindings(rel, text, 'decision', 'human'), []);
        assert.deepEqual(checkFile(ROOT, rel, 'decision'), []);
    });
}

test('10-19 names the half that was revised, by which pages, and the half that still holds', () => {
    const text = read(DIR + '2026-10-19-no-unattended-gate.md');
    assert.match(text, /^---\r?\nstatus: decision\r?\nlast_verified: 2026-11-11\r?\n---/);
    assert.ok(text.includes('「宣告離開時 gate 仍然要問人」這半句已被修訂'));
    assert.ok(text.includes('「不加 profile 常備答案代答」這半句仍然成立'));
    for (const p of ['(2026-11-03-preanswered-gate.md)', '(2026-11-05-away-entrance.md)', '(2026-11-11-plan-handover.md)']) assert.ok(text.includes(p), p);
});

test('11-03 and 11-06 say what the handover changed in them', () => {
    const early = read(DIR + '2026-11-03-preanswered-gate.md');
    assert.match(early, /^---\r?\nstatus: decision\r?\nlast_verified: 2026-11-11\r?\n---/);
    assert.ok(early.includes('預答不再是 plan 關卡之後另問的一題'));
    assert.ok(early.includes('(2026-11-06-away-queue.md)'));
    const queue = read(DIR + '2026-11-06-away-queue.md');
    assert.ok(queue.includes('`handoverAt` 或 `leavingAt` 有值時都 deny 並排隊'));
});

// Each 11-03 line that states a rule the handover changed carries its own
// pointer, so no line there still reads as the rule in force.
test('11-03 lines stating a rule the handover revised each point at it on the same line', () => {
    const lines = read(DIR + '2026-11-03-preanswered-gate.md').split(/\r?\n/);
    for (const [phrase, change] of [
        ['另問一題 `預答`', '併進 plan 關卡'],
        ['對四類 shell 指令回 `ask`', '`deny` 並排隊'],
        ['那種問題不會被預答', '`(Recommended)`'],
        ['把預答題併進 plan gate', '併進 plan 關卡'],
    ]) {
        const line = lines.find((l) => l.includes(phrase));
        assert.ok(line, phrase);
        assert.ok(line.includes('](2026-11-11-plan-handover.md) 修訂'), phrase);
        assert.ok(line.includes(change), phrase + ' / ' + change);
    }
});
