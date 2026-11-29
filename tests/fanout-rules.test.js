'use strict';

// fanout-length (2026-11-29 todo-patrol §6): the files that teach an agent
// the fan-out command each carry one sentence that sends a long list in
// parts, so the agent never pipes one heredoc the Bash tool cuts. The number
// is PART_MAX, so a changed constant fails here until the prose says the same.
// lib/children.js's heldReason is pinned in tests/fanout-length.test.js;
// lib/render.js:721 (`fanoutCommand`) is group C's.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { PART_MAX } = require('../lib/workflow-fanout.js');

const partsRule = (n) => 'Past ' + n + ' characters of items, a Bash command is cut before fanout.js reads it:'
    + ' send them in parts, `fanout.js add --session <id> --stage <stage> --items -` once per part,'
    + ' then the same `write` with `--pending` in place of `--items -`.';
const flatOf = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8').replace(/\s+/g, ' ');

for (const rel of ['agents/fankeel-judge.md', 'agents/fankeel-brain.md', 'skills/fankeel-design/mockup.md']) {
    test(rel + ' sends a fan-out past PART_MAX in parts', () => {
        assert.ok(flatOf(rel).includes(partsRule(PART_MAX)), rel + ' lacks: ' + partsRule(PART_MAX));
    });
}
