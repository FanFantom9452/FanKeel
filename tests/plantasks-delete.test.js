'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { parsePlan, parseTasks, conflict, deletesOf } = require('../lib/plantasks.js');

const task = (n, files) => [
    '## Task ' + n + ': t' + n, '',
    '**Files:**', ...files, '',
    '**Interfaces:**', '- Consumes: none', '- Produces: none', '',
].join('\n');

test('deletesOf reads every Delete: under a Files block, normalised and deduplicated', () => {
    const plan = [
        '# P', '',
        task(1, ['- Modify: `lib/x.js`', '- Delete: `a/b.js` — the old one']),
        task(2, ['- Modify: `lib/y.js`', '- Delete: `.\\a\\c.js`', '- Delete: `./a/b.js`']),
    ].join('\n');
    assert.deepEqual(deletesOf(plan), ['a/b.js', 'a/c.js']);
});

test('a Delete: outside a Files block or inside a fence is not read', () => {
    const plan = [
        task(1, ['- Modify: `lib/x.js`']),
        'Prose quoting the format:', '',
        '- Delete: `prose/no.js`', '',
        '```markdown', '**Files:**', '- Delete: `fenced/no.js`', '```', '',
    ].join('\n');
    assert.deepEqual(deletesOf(plan), []);
    assert.deepEqual(deletesOf(''), []);
});

test('parsePlan gives every task a delete list', () => {
    const { tasks } = parsePlan(task(1, ['- Modify: `lib/x.js`', '- Delete: `a/b.js`']) + '\n' + task(2, ['- Modify: `lib/y.js`']));
    assert.deepEqual(tasks[0].delete, ['a/b.js']);
    assert.deepEqual(tasks[1].delete, []);
    assert.deepEqual(tasks[0].modify, ['lib/x.js']);
});

test('two tasks that both touch a/b.js conflict, whichever verb each uses', () => {
    const [mod, del] = parseTasks(task(1, ['- Modify: `a/b.js`']) + '\n' + task(2, ['- Modify: `lib/y.js`', '- Delete: `a/b.js`']));
    assert.equal(conflict(mod, del), 'files');
    assert.equal(conflict(del, mod), 'files');
    const [d1, d2] = parseTasks(task(1, ['- Modify: `lib/x.js`', '- Delete: `a/b.js`']) + '\n' + task(2, ['- Modify: `lib/y.js`', '- Delete: `a/b.js`']));
    assert.equal(conflict(d1, d2), 'files');
    const [t1, d3] = parseTasks(task(1, ['- Modify: `lib/x.js`', '- Test: `a/b.js`']) + '\n' + task(2, ['- Modify: `lib/y.js`', '- Delete: `a/b.js`']));
    assert.equal(conflict(t1, d3), 'files');
});

test('a Read: of a file a neighbour deletes serialises the pair', () => {
    const [r, d] = parseTasks(task(1, ['- Modify: `lib/x.js`', '- Read: `a/b.js`']) + '\n' + task(2, ['- Modify: `lib/y.js`', '- Delete: `a/b.js`']));
    assert.equal(conflict(r, d), 'read');
});

test('a task that only deletes is declared, and disjoint ones still run at once', () => {
    const [d, m] = parseTasks(task(1, ['- Delete: `a/b.js`']) + '\n' + task(2, ['- Modify: `lib/y.js`']));
    assert.equal(conflict(d, m), null);
    const [e] = parseTasks(task(1, ['- Read: `a/b.js`']));
    assert.equal(conflict(e, m), 'undeclared');
});

test('a hand-built task with no delete field still compares', () => {
    const a = { modify: ['lib/x.js'], test: [], read: [], consumes: [], produces: [] };
    const b = { modify: ['lib/y.js'], test: [], read: [], consumes: [], produces: [] };
    assert.equal(conflict(a, b), null);
});
