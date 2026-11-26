'use strict';

// 2026-11-27-gate-diagram-fix-design.md §1: an index another task wrote is not
// written over. ledger.js lint names the task it belongs to and the next free
// name.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'ledger.js');
const SID = 'aaaaaaaa-0000-4000-8000-000000000127';
const MINE = 'task-20261127T010203';
const OTHER = 'task-20261126T085711';
const TABLE = [
    '| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |',
    '|---|---|---|---|---|---|---|',
    '| A a | [x-a.md](x-a.md) | §1 | `lib/a.js` | 100 | none | none |',
].join('\n');

function setup() {
    const dir = tmp('fankeel-index-owner-');
    registry.writeSession(dir, SID, { task: 't', stage: 'plan', route: ['plan', 'build'], active: true, started: '2026-11-27T01:02:03.000Z' });
    fs.mkdirSync(path.join(dir, 'docs', 'plans'), { recursive: true });
    return dir;
}

function write(dir, name, task) {
    const front = task === undefined ? '' : '---\nstatus: design-intent\ntask: ' + task + '\n---\n\n';
    fs.writeFileSync(path.join(dir, 'docs', 'plans', name), front + '# x — index\n\n' + TABLE + '\n');
}

// The running session's id is cleared, so only --session names one unless
// `extra` sets the environment a session is read from.
function run(dir, args, extra) {
    const env = { ...process.env, CLAUDE_CODE_SESSION_ID: '', CLAUDE_PROJECT_DIR: '', ...extra };
    try {
        return { code: 0, out: execFileSync(process.execPath, [SCRIPT, '--root', dir, ...args], { cwd: dir, env, encoding: 'utf8', stdio: 'pipe' }) };
    } catch (e) {
        return { code: e.status, out: String(e.stdout) };
    }
}
const lint = (dir, name, session) => run(dir, ['--plan', 'docs/plans/' + name, ...(session ? ['--session', session] : []), 'lint']);

test('an index another task holds stops lint with the next free name', () => {
    const dir = setup();
    write(dir, 'x-index.md', OTHER);
    const r = lint(dir, 'x-index.md', SID);
    assert.equal(r.code, 1, r.out);
    assert.equal(r.out.trim(), 'fankeel ledger — lint: index docs/plans/x-index.md belongs to ' + OTHER + ', use docs/plans/x-2-index.md');
});

test('the next free name skips a number already on disk, and counts from the unnumbered stem', () => {
    const dir = setup();
    write(dir, 'x-index.md', OTHER);
    write(dir, 'x-2-index.md', 'task-20261120T000000');
    assert.match(lint(dir, 'x-index.md', SID).out, /, use docs\/plans\/x-3-index\.md\n$/);
    assert.match(lint(dir, 'x-2-index.md', SID).out, /belongs to task-20261120T000000, use docs\/plans\/x-3-index\.md\n$/);
});

test('this task\'s own index lints as before', () => {
    const dir = setup();
    write(dir, 'x-index.md', MINE);
    const r = lint(dir, 'x-index.md', SID);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /lint: clean/);
});

test('an index with no task line, or a lint with no session, is not judged', () => {
    const dir = setup();
    write(dir, 'x-index.md');
    assert.match(lint(dir, 'x-index.md', SID).out, /lint: clean/);
    write(dir, 'y-index.md', OTHER);
    const r = lint(dir, 'y-index.md');
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /lint: clean/);
});

test('--session belongs to lint alone', () => {
    const dir = setup();
    write(dir, 'x-index.md', MINE);
    const r = run(dir, ['--plan', 'docs/plans/x-index.md', '--session', SID, 'show']);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /refused: --session/);
});

test('an unknown --session stops lint rather than reading as no session', () => {
    const dir = setup();
    write(dir, 'x-index.md', OTHER);
    const r = lint(dir, 'x-index.md', 'bbbbbbbb-0000-4000-8000-000000000000');
    assert.equal(r.code, 1, r.out);
    assert.equal(r.out.trim(), 'fankeel ledger — lint: --session bbbbbbbb-0000-4000-8000-000000000000 names no task');
});

// lib/live.js envSession: the id the environment names counts when CLAUDE_PID
// is running and no sessions/<pid>.json under the config dir disagrees.
function envOf(dir, pid) {
    const configDir = path.join(dir, 'config');
    fs.mkdirSync(configDir, { recursive: true });
    return { CLAUDE_CODE_SESSION_ID: SID, CLAUDE_PID: String(pid), CLAUDE_CONFIG_DIR: configDir };
}

test('with no --session, the session the environment names judges the index', () => {
    const dir = setup();
    write(dir, 'x-index.md', OTHER);
    const r = run(dir, ['--plan', 'docs/plans/x-index.md', 'lint'], envOf(dir, process.pid));
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /belongs to task-20261126T085711, use docs\/plans\/x-2-index\.md/);
});

test('an environment session whose pid is not running is not one', () => {
    const dir = setup();
    write(dir, 'x-index.md', OTHER);
    const dead = spawnSync(process.execPath, ['-e', '']).pid;
    const r = run(dir, ['--plan', 'docs/plans/x-index.md', 'lint'], envOf(dir, dead));
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /lint: clean/);
});
