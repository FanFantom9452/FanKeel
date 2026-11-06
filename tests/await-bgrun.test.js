'use strict';

// await-19: a stage agent ends its turn waiting on the suite it started with
// run_in_background; the node process runs on, but awaitState read the agent
// `lost` once the transcript had been quiet for busyMs (11 minutes) and told
// the controller to dispatch a second agent onto the same ledger.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { awaitState, backgroundRun, busyFor, SHELL_BUSY_MS } = require('../lib/handoff.js');
const tmp = require('./tmp.js');

const T = 1800000000000;
const line = (o) => JSON.stringify(o) + '\n';
const asst = (id, blocks) => line({ type: 'assistant', message: { id, content: blocks } });
const user = (blocks) => line({ type: 'user', message: { content: blocks } });
const use = (id, input) => ({ type: 'tool_use', id, name: 'Bash', input });
const result = (id, text) => ({ type: 'tool_result', tool_use_id: id, content: text });
const say = (text) => ({ type: 'text', text });

const STARTED = 'Command running in background with ID: b9. Output is being written to: out.txt';
const BG = asst('m1', [use('t1', { command: 'node scripts/suite.js', run_in_background: true })]) + user([result('t1', STARTED)]) + asst('m2', [say('waiting for the suite')]);
const FG = asst('m1', [use('t1', { command: 'node scripts/suite.js' })]) + user([result('t1', 'ok')]) + asst('m2', [say('done')]);
const NOTIFIED = BG + user([say('<task-notification><tool-use-id>t1</tool-use-id><status>completed</status></task-notification>')]) + asst('m3', [say('it finished')]);

function transcript(body, ms) {
  const file = path.join(tmp('fankeel-await-bgrun-'), 'agent-a1.jsonl');
  fs.writeFileSync(file, body);
  if (ms) fs.utimesSync(file, ms / 1000, ms / 1000);
  return file;
}

test('backgroundRun: a run_in_background shell with no notification counts; others do not', () => {
  assert.equal(backgroundRun(transcript(BG)), true);
  assert.equal(backgroundRun(transcript(FG)), false);
  assert.equal(backgroundRun(transcript(NOTIFIED)), false);
  assert.equal(backgroundRun(path.join(tmp('fankeel-await-bgrun-'), 'none.jsonl')), false);
});

test('busyFor: the shell cap only when a background shell is out', () => {
  assert.equal(busyFor([transcript(FG)], 660000), 660000);
  assert.equal(busyFor([transcript(BG)], 660000), SHELL_BUSY_MS);
  assert.equal(busyFor([], undefined), 660000);
});

test('awaitState: a background suite still running is not lost past busyMs, but is past the shell cap', () => {
  const dir = tmp('fankeel-await-bgrun-');
  const base = { handoff: path.join(dir, 'build.md'), commit: path.join(dir, 'build-commit.md'), since: T, idleMs: 180000, busyMs: 660000, started: T - 7200000 };
  assert.equal(awaitState({ ...base, activity: [transcript(BG, T - 1200000)], now: T }), null, '20 minutes quiet, the suite is still out');
  assert.equal(awaitState({ ...base, activity: [transcript(BG, T - 3000000)], now: T }), 'lost', '50 minutes is past the cap');
  assert.equal(awaitState({ ...base, activity: [transcript(NOTIFIED, T - 1200000)], now: T }), 'lost', 'the suite reported back and the agent went quiet');
  assert.equal(awaitState({ ...base, activity: [transcript(FG, T - 1200000)], now: T }), 'lost', 'an ordinary finish is lost as before');
});
