'use strict';
// docs/03-decisions/2026-11-06-away-queue.md exists in the decision shape, names
// what it revises, and is indexed twice.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const DOCS = path.join(__dirname, '..', 'docs');
const PAGE = path.join(DOCS, '03-decisions', '2026-11-06-away-queue.md');

test('the decision page opens with one sentence, carries the three headings and names what it revises', () => {
    const text = fs.readFileSync(PAGE, 'utf8');
    assert.match(text, /^---\nstatus: decision\nlast_verified: 2026-11-06\n---/);
    assert.match(text, /\n一句話：/);
    for (const h of ['## 決定', '## 為什麼', '## 放棄了什麼']) assert.ok(text.includes('\n' + h + '\n'), h);
    for (const w of ['2026-11-03-preanswered-gate.md', '2026-11-05-away-entrance.md', 'queued.sh', 'description', 'leavingAt', 'deny']) assert.ok(text.includes(w), w);
});

test('the index names it twice: the table and the list', () => {
    const index = fs.readFileSync(path.join(DOCS, 'README.md'), 'utf8');
    assert.equal((index.match(/03-decisions\/2026-11-06-away-queue\.md/g) || []).length, 2);
});
