'use strict';
// The two decisions the 11-06 away queue revises each point at it.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const DECISIONS = path.join(__dirname, '..', 'docs', '03-decisions');

for (const old of ['2026-11-03-preanswered-gate.md', '2026-11-05-away-entrance.md']) {
    test(`${old} points at the 11-06 away queue`, () => {
        assert.match(fs.readFileSync(path.join(DECISIONS, old), 'utf8'), /\(2026-11-06-away-queue\.md\)/);
    });
}
