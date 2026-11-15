'use strict';

// hooks/stop-failure.js: a turn that ended on an API error is only recorded —
// one stuck with `by: 'StopFailure'` and one intercept row; nothing printed,
// nothing woken (docs/90-agent/plans/2026-11-16-away-stuck-design.md §8).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const mkTmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'stop-failure.js');
const SID = 'aaaaaaaa-0000-4000-8000-0000000000fa';

function project(active) {
  const root = mkTmp('fankeel-stop-failure-');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  const file = path.join(root, '.fankeel', 'sessions', SID + '.json');
  fs.writeFileSync(file, JSON.stringify({
    task: 't', claims: [], stage: 'build', active, started: '2026-11-16T00:00:00.000Z', updated: new Date().toISOString(),
  }));
  return { root, file };
}

function fire(root, input) {
  return execFileSync(process.execPath, [HOOK], {
    input: typeof input === 'string' ? input : JSON.stringify(Object.assign({ session_id: SID, cwd: root, hook_event_name: 'StopFailure' }, input)),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: mkTmp('fankeel-cfg-') }),
  });
}

const record = (p) => JSON.parse(fs.readFileSync(p.file, 'utf8'));

function interceptRows(root) {
  const dir = path.join(root, '.fankeel', 'build', 'intercepts');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).flatMap((f) => fs.readFileSync(path.join(dir, f), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)));
}

test('error rate_limit adds one StopFailure stuck, prints nothing and logs one intercept row', () => {
  const p = project(true);
  assert.equal(fire(p.root, { error: 'rate_limit' }), '');
  const stuck = record(p).stuck;
  assert.equal(stuck.length, 1);
  assert.equal(stuck[0].by, 'StopFailure');
  assert.equal(stuck[0].why, 'rate_limit');
  assert.equal(stuck[0].run, null);
  const rows = interceptRows(p.root).filter((r) => r.hook === 'stop-failure');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].rule, 'stop-failure');
  assert.equal(rows[0].decision, 'queued');
});

test('a payload with no error is recorded as unknown', () => {
  const p = project(true);
  assert.equal(fire(p.root, {}), '');
  assert.equal(record(p).stuck[0].why, 'unknown');
});

test('no active task: nothing recorded, nothing printed', () => {
  const p = project(false);
  assert.equal(fire(p.root, { error: 'billing_error' }), '');
  assert.equal(record(p).stuck, undefined);
  assert.deepEqual(interceptRows(p.root), []);
});

test('another event, an unknown session or a broken payload exits 0 and prints nothing', () => {
  const p = project(true);
  assert.equal(fire(p.root, { hook_event_name: 'Stop', error: 'rate_limit' }), '');
  assert.equal(fire(p.root, { session_id: 'bbbbbbbb-0000-4000-8000-0000000000fb', error: 'rate_limit' }), '');
  assert.equal(fire(p.root, 'not json'), '');
  assert.equal(record(p).stuck, undefined);
});

test('the manifest runs stop-failure.js on StopFailure', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '.claude-plugin', 'plugin.json'), 'utf8'));
  const commands = (manifest.hooks.StopFailure || []).flatMap((m) => m.hooks.map((h) => h.command));
  assert.ok(commands.some((c) => c.includes('hooks/stop-failure.js')));
});
