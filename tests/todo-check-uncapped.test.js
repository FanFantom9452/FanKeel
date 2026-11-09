'use strict';
// todo-8: an entry's length is not a defect; how plainly it is written is a
// rule for the author (docs/90-agent/reference/todo.md), not a count here.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const todo = require('../lib/todo.js');
const checker = require('../scripts/todo-check.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'todo-check.js');

function fixture(text) {
    const dir = tmp('fankeel-todo-uncapped-');
    const file = path.join(dir, 'TODO.md');
    fs.writeFileSync(file, text);
    return file;
}

test('the cap is gone from the module', () => {
    assert.equal(todo.MAX_ENTRY_CHARS, undefined);
    assert.equal(checker.MAX_ENTRY_CHARS, undefined);
});

test('a 600-character entry passes todo-check', () => {
    const long = 'a plain account of the problem and why it matters. '.repeat(12);
    assert.ok(long.length > 500);
    const r = spawnSync(process.execPath, [SCRIPT, fixture('# TODO\n\n## Ready\n\n- ' + long + '\n')], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.doesNotMatch(r.stdout, /too long/);
});

test('an indented continuation does not make an entry too long', () => {
    const half = 'x'.repeat(150);
    const file = fixture('# TODO\n\n## Ready\n\n- ' + half + '\n  ' + half + '\n');
    const got = checker.check(file);
    assert.equal(got.count, 1, 'the continuation is not a second entry');
    assert.deepEqual(got.problems.map((p) => p.kind), []);
});
