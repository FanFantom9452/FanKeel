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

// Task 2: every reader of "the files a task writes" besides conflict().
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { lint, surfaces } = require('../lib/plantasks.js');
const detail = require('../lib/detail.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'ledger.js');
const designWith = (files) => [
    '# A design', '', '## File table', '',
    '| file | change | dispatch |', '|---|---|---|',
    ...files.map((f) => '| `' + f + '` | something | implementer, sonnet |'), '',
].join('\n');

test('waitsOf names the deleted file a refused pair shares, for files and for read', () => {
    const plan = [
        task(1, ['- Modify: `lib/a.js`']),
        task(2, ['- Modify: `lib/b.js`', '- Delete: `lib/a.js`']),
        task(3, ['- Modify: `lib/c.js`', '- Read: `lib/d.js`']),
        task(4, ['- Delete: `lib/d.js`']),
    ].join('\n');
    assert.deepEqual(detail.waitsOf(parseTasks(plan)), [
        [],
        [{ n: 1, kind: 'files', file: 'lib/a.js' }],
        [],
        [{ n: 3, kind: 'read', file: 'lib/d.js' }],
    ]);
});

test('lint counts a design file a task only deletes, and a fence naming a deleted file', () => {
    const plan = task(1, [
        '- Modify: `lib/a.js`', '- Delete: `old/x.js`',
    ]) + '\nIn `old/x.js`, the block that goes:\n\n```js\nx\n```\n';
    const out = lint(plan, designWith(['lib/a.js', 'old/x.js']));
    assert.equal(out.filter((l) => /old\/x\.js/.test(l)).length, 0, out.join('\n'));
});

test('a delete-only task is no reason to keep a group off workflow, and a deleted file counts as written', () => {
    const three = [
        task(1, ['- Delete: `old/x.js`']),
        task(2, ['- Modify: `lib/b.js`']),
        task(3, ['- Modify: `lib/c.js`']),
    ].join('\n');
    assert.deepEqual(surfaces(three).map((g) => g.surface), ['workflow']);
    const shared = [
        task(1, ['- Modify: `lib/a.js`']),
        task(2, ['- Modify: `lib/b.js`', '- Delete: `lib/a.js`']),
        task(3, ['- Modify: `lib/c.js`', '- Delete: `lib/a.js`']),
    ].join('\n');
    assert.ok(lint(shared, designWith([])).some((l) => /^`lib\/a\.js` is written by Tasks 1, 2, 3 /.test(l)));
});

test('groups does not list a delete-only task as having no Files block, and names the deleted file it shares', () => {
    process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-delete-cfg-');
    delete process.env.CLAUDE_PROJECT_DIR;
    const dir = tmp('fankeel-delete-');
    const plan = path.join(dir, 'plan.md');
    fs.writeFileSync(plan, [
        task(1, ['- Modify: `lib/a.js`']),
        task(2, ['- Delete: `lib/a.js`']),
    ].join('\n'));
    const out = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, 'groups'], { encoding: 'utf8' });
    assert.match(out, /2 groups over 2 tasks/);
    assert.match(out, /Shared by consecutive tasks: lib\/a\.js/);
    assert.doesNotMatch(out, /No Files block/);
});
