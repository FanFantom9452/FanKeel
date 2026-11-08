'use strict';
// commit-6: with an active registry entry for this session, a commit names its task.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const commit = require('../scripts/commit.js');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const ID = 'aaaaaaaa-1111-4111-8111-111111111111';
process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-commit-trailer-cfg-');
process.env.CLAUDE_CODE_SESSION_ID = ID;
process.env.CLAUDE_PID = String(process.pid);

const STARTED = '2026-11-09T01:02:03.000Z';
const git = (dir, ...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();

function repo(active) {
    const dir = tmp('fankeel-commit-trailer-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'a1\n');
    git(dir, 'add', 'a.txt');
    git(dir, 'commit', '-qm', 'base');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'a2\n');
    if (active !== undefined) {
        registry.ensureLayout(dir);
        registry.writeSession(dir, ID, { task: 't', stage: 'build', route: ['build'], active, claims: [], started: STARTED, updated: STARTED });
    }
    return dir;
}

function request(body) {
    const file = path.join(tmp('fankeel-commit-trailer-req-'), 'build-commit.md');
    fs.writeFileSync(file, body);
    return file;
}

const body = (dir) => git(dir, 'log', '-1', '--format=%B');

test('an active entry adds Fankeel-Task and Fankeel-Session', () => {
    const dir = repo(true);
    assert.equal(commit.main([request('a.txt\n\nfix: change a\n')], dir).code, undefined);
    const text = body(dir);
    assert.match(text, /^fix: change a\n\nFankeel-Task: task-20261109T010203\nFankeel-Session: aaaaaaaa-1111-4111-8111-111111111111$/);
});

test('an entry that is not active adds nothing', () => {
    const dir = repo(false);
    commit.main([request('a.txt\n\nfix: change a\n')], dir);
    assert.doesNotMatch(body(dir), /Fankeel-/);
});

test('no entry for this session adds nothing', () => {
    const dir = repo(undefined);
    commit.main([request('a.txt\n\nfix: change a\n')], dir);
    assert.doesNotMatch(body(dir), /Fankeel-/);
});

test('a message already ending in trailers keeps one trailer block', () => {
    const dir = repo(true);
    commit.main([request('a.txt\n\nfix: change a\n\nCo-Authored-By: A <a@example.invalid>\n')], dir);
    const parsed = execFileSync('git', ['interpret-trailers', '--parse'], { cwd: dir, encoding: 'utf8', input: body(dir) + '\n' }).trim();
    assert.equal(parsed, 'Co-Authored-By: A <a@example.invalid>\nFankeel-Task: task-20261109T010203\nFankeel-Session: ' + ID);
});

test('a message that already carries Fankeel-Task and Fankeel-Session is not given a second pair', () => {
    const dir = repo(true);
    const had = 'Fankeel-Task: task-20261109T010203\nFankeel-Session: ' + ID;
    commit.main([request('a.txt\n\nfix: change a\n\n' + had + '\n')], dir);
    const text = body(dir);
    assert.equal(text.match(/^Fankeel-Task:/gm).length, 1);
    assert.equal(text.match(/^Fankeel-Session:/gm).length, 1);
});

test('taskTrailers leaves the task line off when started does not parse', () => {
    assert.equal(commit.taskTrailers({ started: 'nope' }, ID), 'Fankeel-Session: ' + ID);
});
