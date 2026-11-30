'use strict';
// suite.js --session <id> run from a subdirectory (a worktree under
// .fankeel/worktrees/<id8>) found no session without --root: it resolved the
// root from the cwd itself, not the nearest ancestor holding .fankeel/sessions.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');

const ID = 'abcdef0123';
const script = path.join(__dirname, '..', 'scripts', 'suite.js');

test('suite.js --session <id> --check from a subdirectory finds the session without --root', () => {
  const root = tmp('fankeel-suite-wtroot-');
  registry.writeSession(root, ID, { task: 't', stage: 'build', active: true, started: '2026-11-30T08:00:00.000Z' });
  const sub = path.join(root, '.fankeel', 'worktrees', 'abcdef01');
  fs.mkdirSync(sub, { recursive: true });
  const env = { ...process.env, FANKEEL_SUITE_LOCK: path.join(tmp('fankeel-suitelock-'), 'suite.lock') };
  delete env.CLAUDE_PROJECT_DIR;
  delete env.FANKEEL_SUITE_HELD;
  const r = spawnSync(process.execPath, [script, '--session', ID, '--check'], { cwd: sub, env, encoding: 'utf8' });
  assert.doesNotMatch(r.stdout + r.stderr, /no active entry/);
});
