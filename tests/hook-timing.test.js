'use strict';

// lib/hook.js's run() end to end: any hook run leaves one timing row, and a
// project that never started fankeel is left without a .fankeel directory.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const mkTmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'wrap-up.js');
const SESSION = 'aaaaaaaa-0000-4000-8000-0000000000f2';

function fire(root) {
  execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: SESSION, cwd: root, tool_name: 'mcp__ccd_turn__wrap_up', tool_input: { recap: 'x' } }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: mkTmp('fankeel-cfg-') }),
  });
}

test('one hook run appends one row with every field', () => {
  const root = mkTmp('fankeel-hook-timing-');
  const sessions = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(sessions, { recursive: true });
  fs.writeFileSync(path.join(sessions, SESSION + '.json'), JSON.stringify({
    task: 't', claims: [], stage: 'build', active: true, started: '2026-11-10T00:00:00.000Z', updated: new Date().toISOString(),
  }));
  fs.writeFileSync(path.join(sessions, 'bbbbbbbb-0000-4000-8000-0000000000f3.json'), JSON.stringify({ task: 'u', active: false }));
  const before = Date.now();
  fire(root);
  const dir = path.join(root, '.fankeel', 'build', 'timing');
  const files = fs.readdirSync(dir);
  assert.equal(files.length, 1);
  assert.match(files[0], /^\d{4}-\d{2}-\d{2}\.jsonl$/);
  const lines = fs.readFileSync(path.join(dir, files[0]), 'utf8').trim().split('\n');
  assert.equal(lines.length, 1);
  const r = JSON.parse(lines[0]);
  assert.deepEqual(Object.keys(r).sort(), ['activeSessions', 'at', 'hook', 'ms', 'registryEntries', 'session']);
  assert.equal(r.hook, 'wrap-up');
  assert.equal(r.session, SESSION);
  assert.ok(Number.isInteger(r.ms) && r.ms >= 0);
  assert.ok(r.at >= before && r.at <= Date.now());
  assert.equal(r.activeSessions, 1);
  assert.equal(r.registryEntries, 2);
});

test('a project with no .fankeel directory gets none', () => {
  const root = mkTmp('fankeel-hook-timing-');
  fire(root);
  assert.equal(fs.existsSync(path.join(root, '.fankeel')), false);
});
