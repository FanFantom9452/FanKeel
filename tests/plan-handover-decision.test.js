'use strict';
// docs/03-decisions/2026-11-11-plan-handover.md exists in the decision shape,
// links the three pages it revises, names the fields the handover is built
// from, passes the plain-language rules and docs-check, and is indexed twice.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { proseFindings } = require('../lib/plain.js');
const { checkFile } = require('../scripts/docs-check.js');

const ROOT = path.join(__dirname, '..');
const REL = 'docs/03-decisions/2026-11-11-plan-handover.md';
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('the decision page carries the frontmatter, one sentence and the three headings', () => {
    const text = read(REL);
    assert.match(text, /^---\r?\nstatus: decision\r?\nlast_verified: 2026-11-11\r?\n---/);
    assert.match(text, /\n一句話：/);
    for (const h of ['## 決定', '## 為什麼', '## 放棄了什麼']) assert.ok(text.includes('\n' + h + '\n'), h);
});

test('it links the three pages it revises and the rule page, and names what the handover is built from', () => {
    const text = read(REL);
    for (const page of ['2026-10-19-no-unattended-gate.md', '2026-11-03-preanswered-gate.md', '2026-11-06-away-queue.md', '../90-agent/reference/enforcement.md']) {
        assert.ok(text.includes('](' + page + ')'), page);
    }
    for (const w of [
        'handoverAt', 'leavingAt', 'gateAnswered: {stage, at}', 'registry.gateClose', 'fankeel: queued', 'queued.sh', 'task.js stage',
        'Go to Build — 交棒，之後全部走 Recommended (Recommended)', 'Go to Build — 每站照問', 'Stay in Plan', '暫停 Plan',
        '晚點做，記到收工清單 (Recommended)', '「換站順序」', 'HANDOVER_ASK',
        'fankeel: queued after the plan-gate handover', 'fankeel: queued while you are away',
    ]) assert.ok(text.includes(w), w);
});

test('the 11-03 line says how the pre-answer scope changed', () => {
    const line = read(REL).split(/\r?\n/).find((l) => l.includes('](2026-11-03-preanswered-gate.md)'));
    assert.ok(line, 'the 11-03 revision line');
    for (const w of ['task.js preanswer', '站內題']) assert.ok(line.includes(w), w);
});

test('it passes the plain-language rules and docs-check', () => {
    assert.deepEqual(proseFindings(REL, read(REL), 'decision', 'human'), []);
    assert.deepEqual(checkFile(ROOT, REL, 'decision'), []);
});

test('the index names it twice and the 10-19 row says which half was revised', () => {
    const index = read('docs/README.md');
    assert.equal((index.match(/03-decisions\/2026-11-11-plan-handover\.md/g) || []).length, 2);
    const row = index.split(/\r?\n/).find((l) => l.startsWith('| ') && l.includes('(03-decisions/2026-10-19-no-unattended-gate.md)'));
    assert.ok(row, 'the 10-19 table row');
    assert.match(row, /不加代答的 profile 鍵（仍成立）/);
    assert.match(row, /11-03、11-05、11-11 修訂/);
});
