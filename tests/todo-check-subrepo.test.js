'use strict';

// todo-check-root-1: a workspace root that is not itself a repository, with
// no TODO.md and no todo folder, used to pass while checking nothing. With a
// sub-repo below it that holds a TODO source, the run fails and names it;
// --root pointed at the sub-repo checks as before.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { main, check } = require('../scripts/todo-check.js');
const tmp = require('./tmp.js');

const NOW = new Date(2026, 10, 17, 12, 0).getTime();

function workspace() {
    const ws = tmp('fankeel-todo-check-subrepo-');
    const sub = path.join(ws, 'Trovara');
    fs.mkdirSync(path.join(sub, '.fankeel'), { recursive: true });
    fs.mkdirSync(path.join(sub, 'docs', 'todo'), { recursive: true });
    fs.writeFileSync(path.join(sub, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
        { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
    // A folder with no TODO source is not a sub-repo.
    fs.mkdirSync(path.join(ws, 'notes'), { recursive: true });
    fs.writeFileSync(path.join(ws, 'notes', 'a.txt'), 'x');
    return { ws, sub };
}

test('a root with no TODO but a sub-repo todo folder fails and names the sub-repo', () => {
    const { ws, sub } = workspace();
    const r = main(['--root', ws], NOW);
    assert.equal(r.ok, false, r.text);
    assert.ok(r.text.includes(sub), r.text);
    assert.ok(!r.text.includes(path.join(ws, 'notes')), r.text);
    assert.ok(!/Nothing to check/.test(r.text), r.text);
    assert.deepEqual(check(path.join(ws, 'TODO.md'), NOW).subRepos, [sub]);
});

test('--root pointed at the sub-repo checks it as before', () => {
    const { sub } = workspace();
    const r = main(['--root', sub], NOW);
    assert.ok(!/sub-repo/.test(r.text), r.text);
    assert.ok(!/Nothing to check/.test(r.text), r.text);
    assert.match(r.text, /^fankeel todo-check: /);
});

test('a root with no TODO and no sub-repo still passes with nothing to check', () => {
    const ws = tmp('fankeel-todo-check-subrepo-empty-');
    fs.mkdirSync(path.join(ws, 'notes'), { recursive: true });
    const r = main(['--root', ws], NOW);
    assert.equal(r.ok, true, r.text);
    assert.match(r.text, /Nothing to check\.$/);
});
