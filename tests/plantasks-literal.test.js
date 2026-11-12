'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { parseTasks, conflict, isName, EXEMPT, barePath } = require('../lib/plantasks.js');

const task = (n, file, interfaces) => [
    '## Task ' + n + ': t' + n, '',
    '**Files:**', '- Modify: `lib/' + file + '.js`', '',
    '**Interfaces:**', ...interfaces, '',
].join('\n');

// The two blocks of the 2026-11-06 patrol plan (docs/90-agent/todo/speed-9.md):
// they shared `''` and nothing else, and task 5 waited 23 minutes for it.
const FOUR = task(4, 'four', [
    "- Consumes: `git` returns `null` when the command fails, and `''` for a successful empty answer",
    '- Produces: `gitOut(root, args)`',
]);
const FIVE = task(5, 'five', [
    '- Consumes: nothing.',
    "- Produces: `branchOf(root)` — `''` when absent",
]);

test('a literal two Interfaces blocks share is no edge', () => {
    const [a, b] = parseTasks(FOUR + '\n' + FIVE);
    assert.equal(conflict(a, b), null);
    assert.deepEqual(a.consumes, []);
    assert.deepEqual(b.produces, ['branchOf(root)']);
});

test('a name two blocks share is still an interface edge', () => {
    const p = task(1, 'one', ['- Consumes: nothing.', '- Produces: `gateErrors`']);
    const c = task(2, 'two', ['- Consumes: `gateErrors`, `null` on none', '- Produces: nothing.']);
    const [a, b] = parseTasks(p + '\n' + c);
    assert.equal(conflict(a, b), 'interface');
});

test('isName keeps identifiers, paths and signatures, drops values and shell words', () => {
    for (const s of ['gateErrors', 'lib/plantasks.js', 'record(root, row) → boolean', 'registry.handover']) {
        assert.equal(isName(s), true, s);
    }
    for (const s of ["''", '""', 'null', 'true', 'false', 'undefined', '0', '[]', 'git', 'node', 'rm', "'migrations'"]) {
        assert.equal(isName(s), false, s);
    }
});

test('the two helpers lib/planindex.js reads are exported', () => {
    assert.equal(barePath('lib/a.js:3-9'), 'lib/a.js');
    assert.equal(EXEMPT.has('sh'), true);
    assert.equal(EXEMPT.has('js'), false);
});
