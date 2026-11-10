'use strict';
// suite.js with two other active entries runs node --test with half the workers; with none, the same as before.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

process.env.FANKEEL_SUITE_LOCK = path.join(tmp('fankeel-suitelock-'), 'suite.lock');
delete process.env.FANKEEL_SUITE_HELD;
const { main } = require('../scripts/suite.js');

const SELF = '5e1f0000-aaaa-cccc';
const NOW = new Date().toISOString();
const entry = () => ({ task: 't', stage: 'build', active: true, started: NOW, updated: NOW });
const git = (dir, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();

function repo(others) {
    const dir = tmp('fankeel-halve-run-');
    git(dir, ['init', '-q']);
    fs.mkdirSync(path.join(dir, '.fankeel'));
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'build/\n');
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'node --test --test-force-exit' } }));
    fs.writeFileSync(path.join(dir, 'a.test.js'), "require('node:test')('a', () => {});\n");
    git(dir, ['add', '.']);
    git(dir, ['commit', '-qm', 'a']);
    process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-halve-run-cfg-');
    fs.mkdirSync(path.join(process.env.CLAUDE_CONFIG_DIR, 'sessions'), { recursive: true });
    registry.writeSession(dir, SELF, entry());
    others.forEach((id) => registry.writeSession(dir, id, entry()));
    return dir;
}

test('two other active entries halve --concurrency 4 to 2 and the line says why @slow', () => {
    const dir = repo(['abcdef12-0001', 'abcdef12-0002']);
    const r = main(['--session', SELF, '--root', dir, '--concurrency', '4']);
    assert.equal(r.ok, true, r.text);
    assert.match(r.text, /^suite: 1 pass, 0 fail @ [0-9a-f]{8} — workers: 2 — halved for 2 other active sessions$/);
});

test('with no other active entry the workers stay as asked and the line is unchanged @slow', () => {
    const dir = repo([]);
    const r = main(['--session', SELF, '--root', dir, '--concurrency', '4']);
    assert.equal(r.ok, true, r.text);
    assert.match(r.text, /^suite: 1 pass, 0 fail @ [0-9a-f]{8} — workers: 4$/);
});

test('--command that is not node --test, with a live neighbour, runs without error and says nothing of workers @slow', () => {
    const dir = repo(['abcdef12-0001']);
    const r = main(['--session', SELF, '--root', dir, '--command', 'node -e 0']);
    assert.equal(r.ok, true, r.text);
    assert.doesNotMatch(r.text, /workers:|halved for/);
});

test('with a neighbour and no --concurrency the run still halves node\'s default @slow', () => {
    const dir = repo(['abcdef12-0001']);
    const r = main(['--session', SELF, '--root', dir]);
    assert.equal(r.ok, true, r.text);
    assert.match(r.text, / — workers: \d+ — halved for 1 other active session$/);
});
