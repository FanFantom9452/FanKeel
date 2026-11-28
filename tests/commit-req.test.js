'use strict';
// pm-station §1: `--req R1,R3` puts the plan task's requirement ids on its commit.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const commit = require('../scripts/commit.js');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const ID = 'bbbbbbbb-2222-4222-8222-222222222222';
process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-commit-req-cfg-');
process.env.CLAUDE_CODE_SESSION_ID = ID;
process.env.CLAUDE_PID = String(process.pid);

const STARTED = '2026-11-09T01:02:03.000Z';
const git = (dir, ...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();

function repo(active) {
    const dir = tmp('fankeel-commit-req-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'a1\n');
    fs.writeFileSync(path.join(dir, 'b.txt'), 'b1\n');
    git(dir, 'add', 'a.txt', 'b.txt');
    git(dir, 'commit', '-qm', 'base');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'a2\n');
    fs.writeFileSync(path.join(dir, 'b.txt'), 'b2\n');
    if (active !== undefined) {
        registry.ensureLayout(dir);
        registry.writeSession(dir, ID, { task: 't', stage: 'build', route: ['build'], active, claims: [], started: STARTED, updated: STARTED });
    }
    return dir;
}

function request(body) {
    const file = path.join(tmp('fankeel-commit-req-file-'), 'build-commit.md');
    fs.writeFileSync(file, body);
    return file;
}

const body = (dir, rev = 'HEAD') => git(dir, 'log', '-1', '--format=%B', rev);
const count = (dir) => Number(git(dir, 'rev-list', '--count', 'HEAD'));

test('--req puts Fankeel-Req right after Fankeel-Task', () => {
    const dir = repo(true);
    const r = commit.main([request('a.txt\n\nfix: change a\n'), '--req', 'R1,R3'], dir);
    assert.equal(r.code, undefined, r.text);
    assert.match(body(dir), /^fix: change a\n\nFankeel-Task: task-20261109T010203\nFankeel-Req: R1,R3\nFankeel-Session: bbbbbbbb-2222-4222-8222-222222222222$/);
});

test('--req may come before the commit file', () => {
    const dir = repo(true);
    const r = commit.main(['--req', 'R2', request('a.txt\n\nfix: change a\n')], dir);
    assert.equal(r.code, undefined, r.text);
    assert.match(body(dir), /\nFankeel-Req: R2\n/);
});

test('no --req writes no Fankeel-Req', () => {
    const dir = repo(true);
    commit.main([request('a.txt\n\nfix: change a\n')], dir);
    assert.doesNotMatch(body(dir), /Fankeel-Req/);
});

test('with no active entry the trailer block is Fankeel-Req alone', () => {
    const dir = repo(undefined);
    commit.main([request('a.txt\n\nfix: change a\n'), '--req', 'R4'], dir);
    assert.equal(body(dir), 'fix: change a\n\nFankeel-Req: R4');
});

test('a bad id refuses before anything commits', () => {
    const dir = repo(true);
    const file = request('a.txt\n\nfix: change a\n');
    const r = commit.main([file, '--req', 'R1,x2'], dir);
    assert.equal(r.code, 1);
    assert.equal(r.text, 'commit: --req x2 is not R<n>');
    assert.equal(count(dir), 1);
    assert.ok(fs.existsSync(file));
});

test('lower-case r1 is not an id', () => {
    const r = commit.main([request('a.txt\n\nfix: change a\n'), '--req', 'r1'], repo(true));
    assert.equal(r.text, 'commit: --req r1 is not R<n>');
    assert.equal(r.code, 1);
});

test('--req with no value is the usage line', () => {
    const r = commit.main([request('a.txt\n\nfix: change a\n'), '--req'], repo(true));
    assert.equal(r.code, 2);
    assert.match(r.text, /^commit\.js: usage: commit\.js <commit file> \[--req R1,R3\] \| commit\.js --unlock$/);
});

test('--req followed by another flag is the usage line, not a bad id', () => {
    const r = commit.main([request('a.txt\n\nfix: change a\n'), '--req', '--unlock'], repo(true));
    assert.equal(r.code, 2);
    assert.match(r.text, /^commit\.js: usage: /);
});

test('--req with no id in its value refuses before anything commits', () => {
    for (const value of [',', '']) {
        const dir = repo(true);
        const r = commit.main([request('a.txt\n\nfix: change a\n'), '--req', value], dir);
        assert.equal(r.code, 1);
        assert.equal(r.text, 'commit: --req ' + value + ' is not R<n>');
        assert.equal(count(dir), 1);
    }
});

test('a repeated id is written once', () => {
    const dir = repo(true);
    commit.main([request('a.txt\n\nfix: change a\n'), '--req', 'R1,R1,R2'], dir);
    assert.match(body(dir), /\nFankeel-Req: R1,R2\n/);
});

test('every block of a batch carries the same Fankeel-Req', () => {
    const dir = repo(true);
    const r = commit.main([request('a.txt\n\nfix: change a\n---\nb.txt\n\nfix: change b\n'), '--req', 'R5'], dir);
    assert.equal(r.code, undefined, r.text);
    assert.match(body(dir, 'HEAD'), /\nFankeel-Req: R5\n/);
    assert.match(body(dir, 'HEAD~1'), /\nFankeel-Req: R5\n/);
});

test('a message already carrying Fankeel-Req keeps one', () => {
    const dir = repo(true);
    commit.main([request('a.txt\n\nfix: change a\n\nFankeel-Req: R9\n'), '--req', 'R1'], dir);
    const text = body(dir);
    assert.equal(text.match(/^Fankeel-Req:/gm).length, 1);
    assert.match(text, /^Fankeel-Req: R9$/m);
});

test('taskTrailers with two arguments is unchanged for land.js', () => {
    assert.equal(commit.taskTrailers({ started: STARTED }, ID), 'Fankeel-Task: task-20261109T010203\nFankeel-Session: ' + ID);
    assert.equal(commit.taskTrailers({ started: STARTED }, ID, ['R1', 'R3']), 'Fankeel-Task: task-20261109T010203\nFankeel-Req: R1,R3\nFankeel-Session: ' + ID);
});

// pm-station §1: verify's per-task evidence rows carry the R ids lib/thread.js joins on.
test('the verify skill and the verifier write the same R | 主張 | 證據 header', () => {
    const ROOT = path.join(__dirname, '..');
    const flat = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\s+/g, ' ');
    for (const rel of ['skills/fankeel-verify/SKILL.md', 'agents/fankeel-verifier.md']) {
        const text = flat(rel);
        assert.ok(text.includes('`| R | 主張 | 證據 |`'), rel + ': header');
        assert.ok(text.includes('`R1` or `R1, R3`'), rel + ': id cell');
        assert.ok(text.includes('`-` marks a row that proves no single `R`'), rel + ': dash cell');
    }
    assert.ok(flat('skills/fankeel-verify/SKILL.md').includes("the task's `Covers:` line"), 'brief carries Covers');
});

// pm-station R4: a build brain's batch file names each task's ids in that block's own message.
test('each block of a batch keeps the Fankeel-Req its message carries', () => {
    const dir = repo(true);
    const r = commit.main([request('a.txt\n\nfix: change a\n\nFankeel-Req: R1\n---\nb.txt\n\nfix: change b\n\nFankeel-Req: R2,R3\n')], dir);
    assert.equal(r.code, undefined, r.text);
    assert.match(body(dir, 'HEAD~1'), /^fix: change a\n\nFankeel-Req: R1\nFankeel-Task: task-20261109T010203\nFankeel-Session: /);
    assert.match(body(dir, 'HEAD'), /^fix: change b\n\nFankeel-Req: R2,R3\nFankeel-Task: task-20261109T010203\nFankeel-Session: /);
});

test('the build skill commits one task at a time with its Covers ids', () => {
    const lines = fs.readFileSync(path.join(__dirname, '..', 'skills', 'fankeel-build', 'SKILL.md'), 'utf8').split(/\r?\n/);
    const text = lines.join(' ').replace(/\s+/g, ' ');
    assert.ok(text.includes("One commit per plan task, so its requirement ids never merge with another's"), 'one commit per task');
    assert.ok(text.includes('`node <plugin>/scripts/commit.js <commit file> --req R1,R3`'), 'the --req command');
    assert.ok(text.includes('`Covers: none` gets no `--req`'), 'none gets no flag');
    assert.ok(text.includes("that task's own `Fankeel-Req: R1,R3` line"), 'batch blocks carry their own line');
    assert.ok(lines[677].includes('todo.js new'), 'skills/fankeel-build/SKILL.md:678 moved');
});
