'use strict';

// hooks/stop.js records the turn's usage into the entry when the session has
// no transcript on disk (station-77), and only then.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const mkTmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'stop.js');
const SESSION = 'aaaaaaaa-0000-4000-8000-0000000000f2';
const USAGE = { input_tokens: 100, output_tokens: 50, cache_read_input_tokens: 1000, cache_creation_input_tokens: 200 };

function project(extra) {
  const root = mkTmp('fankeel-stop-usage-');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  const file = path.join(root, '.fankeel', 'sessions', SESSION + '.json');
  fs.writeFileSync(file, JSON.stringify(Object.assign({
    task: 't', claims: [], stage: 'build', active: false, started: '2026-11-08T00:00:00.000Z', updated: '2026-11-08T00:00:00.000Z',
  }, extra)));
  return { root, file, read: () => JSON.parse(fs.readFileSync(file, 'utf8')) };
}

function fire(p, payload) {
  return execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify(Object.assign({ session_id: SESSION, cwd: p.root, hook_event_name: 'Stop', stop_hook_active: false }, payload)),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: p.root, CLAUDE_CONFIG_DIR: mkTmp('fankeel-cfg-') }),
  });
}

test('a turn with no transcript on disk is recorded in usage', () => {
  const p = project();
  const out = fire(p, { transcript_path: path.join(p.root, 'missing.jsonl'), usage: USAGE, model: 'claude-sonnet-5-5', request_id: 'req_1' });
  assert.equal(out, '');
  const usage = p.read().usage;
  assert.equal(usage.source, 'hook');
  assert.equal(usage.requests, 1);
  assert.deepEqual(usage.models['claude-sonnet-5-5'], { input: 100, output: 50, cacheRead: 1000, cacheWrite5m: 200, cacheWrite1h: 0 });
});

test('a second turn adds, and the same turn twice counts once', () => {
  const p = project();
  const base = { transcript_path: path.join(p.root, 'missing.jsonl'), usage: USAGE, model: 'claude-sonnet-5-5' };
  fire(p, Object.assign({ request_id: 'req_1' }, base));
  fire(p, Object.assign({ request_id: 'req_1' }, base));
  assert.equal(p.read().usage.requests, 1);
  fire(p, Object.assign({ request_id: 'req_2' }, base));
  const usage = p.read().usage;
  assert.equal(usage.requests, 2);
  assert.equal(usage.models['claude-sonnet-5-5'].input, 200);
});

test('a session whose transcript exists is left alone', () => {
  const p = project();
  const transcript = path.join(p.root, 't.jsonl');
  fs.writeFileSync(transcript, '{}\n');
  fire(p, { transcript_path: transcript, usage: USAGE, model: 'claude-sonnet-5-5', request_id: 'req_1' });
  assert.equal(p.read().usage, undefined);
});

test('a transcript total already in the entry is not added to', () => {
  const total = { requests: 3, models: { 'claude-sonnet-5-5': { input: 1, output: 1, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 } }, wakes: 0 };
  const p = project({ usage: total });
  fire(p, { transcript_path: path.join(p.root, 'missing.jsonl'), usage: USAGE, model: 'claude-sonnet-5-5', request_id: 'req_1' });
  assert.deepEqual(p.read().usage, total);
});

test('a payload with no usage writes nothing, and the hook still exits clean', () => {
  const p = project();
  const before = fs.readFileSync(p.file, 'utf8');
  assert.equal(fire(p, { transcript_path: path.join(p.root, 'missing.jsonl'), last_assistant_message: 'hi' }), '');
  assert.equal(fs.readFileSync(p.file, 'utf8'), before);
});
