'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const mkTmp = require('./tmp.js');
const timing = require('../lib/timing.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'stop.js');
const SESSION = 'aaaaaaaa-0000-4000-8000-0000000000f4';

function project(rows) {
  const root = mkTmp('fankeel-stop-timing-');
  const sessions = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(sessions, { recursive: true });
  fs.writeFileSync(path.join(sessions, SESSION + '.json'), JSON.stringify({
    task: 't', claims: [], stage: 'build', active: false, started: '2026-11-10T00:00:00.000Z', updated: new Date().toISOString(),
  }));
  for (const ms of rows) {
    timing.record(root, { at: Date.now(), session: SESSION, hook: 'inject', ms, activeSessions: 1, registryEntries: 1 });
  }
  return root;
}

function fire(root) {
  return spawnSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: SESSION, cwd: root, hook_event_name: 'Stop', stop_hook_active: true }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: mkTmp('fankeel-cfg-') }),
  });
}

test('stop reports the runs over 2 s on stderr and nothing on stdout', () => {
  const out = fire(project([100, 2500, 300]));
  assert.equal(out.status, 0);
  assert.equal(out.stdout, '');
  assert.match(out.stderr, /fankeel timing: 3 hook runs today, 1 over 2 s, median 300 ms, max 2500 ms/);
});

test('stop says nothing when no run was slow', () => {
  const out = fire(project([100, 200]));
  assert.equal(out.stderr, '');
});
