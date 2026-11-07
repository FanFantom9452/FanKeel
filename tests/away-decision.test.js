'use strict';
// docs/03-decisions/2026-11-05-away-entrance.md exists in the decision shape and
// is indexed twice.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PAGE = path.join(__dirname, '..', 'docs', '03-decisions', '2026-11-05-away-entrance.md');

test('the decision page opens with one sentence and carries the three headings', () => {
    const text = fs.readFileSync(PAGE, 'utf8');
    assert.match(text, /^---\nstatus: decision\nlast_verified: \d{4}-\d{2}-\d{2}\n---/);
    assert.match(text, /\n一句話：/);
    for (const h of ['## 決定', '## 為什麼', '## 放棄了什麼']) assert.ok(text.includes('\n' + h + '\n'), h);
    assert.match(text, /task\.js away/);
    assert.match(text, /decider/);
    assert.match(text, /stopped/);
    assert.match(text, /2026-11-03-preanswered-gate\.md/);
});

test('the index names the page twice: the table and the list', () => {
    const index = fs.readFileSync(path.join(__dirname, '..', 'docs', 'README.md'), 'utf8');
    assert.equal((index.match(/03-decisions\/2026-11-05-away-entrance\.md/g) || []).length, 2);
});
