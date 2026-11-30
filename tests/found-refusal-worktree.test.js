'use strict';
// R16 (docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §4): a task in
// its own worktree files TODO entries there, so leaving a stage accepts a
// found: item naming an id that exists only in the worktree.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const { handoffPath } = require('../lib/handoff.js');
const tmp = require('./tmp.js');
const { answerGate } = require('./gate-answered.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1616-4016-8016-161616161616';
const WT = '.fankeel/worktrees/aaaaaaaa';

function task(dir, args) {
    answerGate(dir, args, A);
    const cfg = path.join(dir, 'cfg');
    return execFileSync(process.execPath, [TASK, ...args, '--session', A, '--root', dir, '--claude-dir', cfg],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], cwd: dir, env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
}

function todoTree(dir, id) {
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
        { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
    fs.writeFileSync(path.join(dir, 'docs', 'todo', id + '.md'),
        '---\nlabel: ' + id.replace(/-\d+$/, '') + '\ntitle: 示範｜已記\nstate: ready\n---\n\n完成條件：示範。\n');
}

// Main holds main-1; the worktree, when made, holds wt-1. The entry names the worktree either way.
function project({ worktree }) {
    const dir = tmp('fankeel-found-wt-');
    todoTree(dir, 'main-1');
    task(dir, ['start', '--task', 'find things', '--route', 'survey,design']);
    if (worktree) todoTree(path.join(dir, ...WT.split('/')), 'wt-1');
    const data = registry.readSession(dir, A);
    data.worktree = { path: WT, branch: 'fk/aaaaaaaa' };
    registry.writeSession(dir, A, data);
    return dir;
}

function report(dir, text) {
    const file = handoffPath(dir, registry.readSession(dir, A), 'survey');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
}

test('a found: item naming an id filed only in the worktree lets the stage change', () => {
    const dir = project({ worktree: true });
    report(dir, '# Survey\n\nfound:\n- guard misses a path — wt-1\n');
    assert.match(task(dir, ['stage', 'design']), /^fankeel — survey to design/m);
    assert.equal(registry.readSession(dir, A).stage, 'design');
});

test('an id in the main checkout still counts when the task has a worktree', () => {
    const dir = project({ worktree: true });
    report(dir, '# Survey\n\nfound:\n- guard misses a path — main-1\n');
    assert.match(task(dir, ['stage', 'design']), /^fankeel — survey to design/m);
});

test('an id in neither checkout is refused', () => {
    const dir = project({ worktree: true });
    report(dir, '# Survey\n\nfound:\n- guard misses a path — nowhere-1\n');
    assert.throws(() => task(dir, ['stage', 'design']),
        (e) => /^fankeel — survey not left: 1 found: item names no TODO entry$/m.test(String(e.stdout)));
    assert.equal(registry.readSession(dir, A).stage, 'survey');
});

test('a worktree gone from disk falls back to the main checkout', () => {
    const dir = project({ worktree: false });
    report(dir, '# Survey\n\nfound:\n- guard misses a path — main-1\n');
    assert.match(task(dir, ['stage', 'design']), /^fankeel — survey to design/m);
});
