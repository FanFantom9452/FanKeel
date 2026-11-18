'use strict';
// docs/90-agent/todo/todo-10.md: a stage report's `found:` items each name
// a TODO entry before the stage is left.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const { handoffPath } = require('../lib/handoff.js');
const { foundItems, foundGaps } = require('../scripts/record.js');
const tmp = require('./tmp.js');
const { answerGate } = require('./gate-answered.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1010-4010-8010-101010101010';

function task(dir, args) {
    answerGate(dir, args, A);
    const cfg = path.join(dir, 'cfg');
    return execFileSync(process.execPath, [TASK, ...args, '--session', A, '--root', dir, '--claude-dir', cfg],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], cwd: dir, env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
}

function project() {
    const dir = tmp('fankeel-todo-found-');
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
        { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
    fs.writeFileSync(path.join(dir, 'docs', 'todo', 'demo-1.md'),
        '---\nlabel: demo\ntitle: 示範｜已記\nstate: ready\n---\n\n完成條件：示範。\n');
    task(dir, ['start', '--task', 'find things', '--route', 'survey,design']);
    return dir;
}

function report(dir, text, stage) {
    const file = handoffPath(dir, registry.readSession(dir, A), stage || 'survey');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
}

test('foundItems reads the items under found: up to the first line that is not one', () => {
    const text = '# Survey\n\nfound:\n- pane drops a row — demo-1\n\n- guard misses a path\nnext: design\n- not an item\n';
    assert.deepEqual(foundItems(text), ['pane drops a row — demo-1', 'guard misses a path']);
    assert.deepEqual(foundItems('found: none\n'), []);
    assert.deepEqual(foundItems('no block here\n'), []);
});

test('foundGaps keeps the items that name no known TODO id', () => {
    const text = 'found:\n- a — demo-1\n- b — demo-2\n- c — xdemo-1\n';
    assert.deepEqual(foundGaps(text, ['demo-1']), ['b — demo-2', 'c — xdemo-1']);
});

test('stage refuses to leave a report whose found: item has no TODO id, and says how to file it', () => {
    const dir = project();
    report(dir, '# Survey\n\nfound:\n- guard misses a recursive path\n');
    assert.throws(() => task(dir, ['stage', 'design']), (e) => {
        const out = String(e.stdout);
        return /^fankeel — survey not left: 1 found: item names no TODO entry$/m.test(out)
            && /^ {2}- guard misses a recursive path$/m.test(out)
            && /fankeel:fankeel-todo-writer/.test(out);
    });
    assert.equal(registry.readSession(dir, A).stage, 'survey');
});

test('stage leaves once every found: item names a TODO id', () => {
    const dir = project();
    report(dir, '# Survey\n\nfound:\n- guard misses a recursive path — demo-1\n');
    assert.match(task(dir, ['stage', 'design']), /^fankeel — survey to design/m);
    assert.equal(registry.readSession(dir, A).stage, 'design');
});

test('a report with no found: block changes stage as before', () => {
    const dir = project();
    report(dir, '# Survey\n\nnothing found.\n');
    assert.match(task(dir, ['stage', 'design']), /^fankeel — survey to design/m);
});

test('going back to an earlier stage is not held by an unfiled found: item', () => {
    const dir = project();
    report(dir, '# Survey\n\nnothing found.\n');
    task(dir, ['stage', 'design']);
    report(dir, '# Design\n\nfound:\n- the route needs a stage it does not have\n', 'design');
    task(dir, ['stage', 'survey']);
    assert.equal(registry.readSession(dir, A).stage, 'survey');
});

test('an unreadable report is an error, not a stage change', () => {
    const dir = project();
    const file = handoffPath(dir, registry.readSession(dir, A), 'survey');
    fs.mkdirSync(file, { recursive: true });
    assert.throws(() => task(dir, ['stage', 'design']));
    assert.equal(registry.readSession(dir, A).stage, 'survey');
});

test('unreadable TODO entries do not make every found: item read as unfiled', () => {
    const dir = project();
    fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [{ path: 'docs', role: 'reference', depth: 1 }] }));
    fs.mkdirSync(path.join(dir, 'TODO.md'));
    report(dir, '# Survey\n\nfound:\n- guard misses a recursive path — demo-1\n');
    const out = task(dir, ['stage', 'design']);
    assert.match(out, /^fankeel — survey to design/m);
    assert.equal(registry.readSession(dir, A).stage, 'design');
});

test("a record with no task directory has no report to check, so stage still changes", () => {
    const dir = project();
    const data = registry.readSession(dir, A);
    data.started = "not a stamp";
    registry.writeSession(dir, A, data);
    assert.match(task(dir, ["stage", "design"]), /^fankeel — survey to design/m);
});
