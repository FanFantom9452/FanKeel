'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { kindOf, waitsOf, summariseWaits, waitsReport } = require('../scripts/sessions.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'sessions.js');
const T = (hms) => '2026-11-01T' + hms + '.000Z';
const use = (id, name, input, at) => ({ type: 'assistant', timestamp: T(at), message: { content: [{ type: 'tool_use', id, name, input }] } });
const result = (id, at) => ({ type: 'user', timestamp: T(at), message: { content: [{ type: 'tool_result', tool_use_id: id, content: 'ok' }] } });
const notify = (id, at) => ({ type: 'user', timestamp: T(at), message: { content: '<task-notification>\n<task-id>b1</task-id>\n<tool-use-id>' + id + '</tool-use-id>\n<status>completed</status>\n</task-notification>' } });

// Three foreground calls, one background, one ask — the figures below are worked by hand:
// suite 2 min; git 1 s; node --test 20 min, capped to 15; await in the background 30 min,
// from its launch to its notification, uncapped; the ask 40 min, 15 capped.
const MAIN = [
  use('u1', 'Bash', { command: 'node scripts/suite.js --fast' }, '10:00:00'), result('u1', '10:02:00'),
  use('u2', 'Bash', { command: 'git status' }, '10:03:00'), result('u2', '10:03:01'),
  use('u3', 'Bash', { command: 'node --test tests/x.test.js' }, '10:04:00'), result('u3', '10:24:00'),
  use('u4', 'Bash', { command: 'node scripts/await.js 123', run_in_background: true }, '10:30:00'), result('u4', '10:30:01'), notify('u4', '11:00:00'),
  use('u5', 'AskUserQuestion', { questions: [] }, '11:01:00'), result('u5', '11:41:00'),
];

test('kindOf takes the first rule that matches, then script:<name>, then other', () => {
  assert.equal(kindOf('Bash', 'node scripts/suite.js --fast && git status'), 'suite');
  assert.equal(kindOf('Bash', 'git -C F:/x push origin main'), 'git-push');
  assert.equal(kindOf('Bash', 'node F:/ymlab/fankeel-dist/scripts/ledger.js lint'), 'script:ledger');
  assert.equal(kindOf('Bash', 'ls'), 'other');
  assert.equal(kindOf('PowerShell', 'Start-Sleep 5'), 'sleep');
  assert.equal(kindOf('AskUserQuestion', undefined), 'ask-user');
  assert.equal(kindOf('Read', undefined), 'Read');
});

test('waitsOf pairs each call with its result, and a background call with its notification', () => {
  assert.deepEqual(waitsOf(MAIN).map((x) => [x.kind, x.bg, x.ms]), [
    ['suite', false, 120000],
    ['git-other', false, 1000],
    ['node-test', false, 1200000],
    ['await', true, 1800000],
    ['ask-user', false, 2400000],
  ]);
});

test('summariseWaits caps a foreground call at 15 minutes and leaves a background one whole', () => {
  const rows = summariseWaits(waitsOf(MAIN).filter((x) => x.kind !== 'ask-user'));
  assert.deepEqual(rows.map((r) => [r.kind, r.count, +r.hours.toFixed(4), r.median, r.p90, r.capped]), [
    ['await (bg)', 1, 0.5, 1800, 1800, 0],
    ['node-test', 1, 0.25, 900, 900, 1],
    ['suite', 1, 0.0333, 120, 120, 0],
    ['git-other', 1, 0.0003, 1, 1, 0],
  ]);
});

test('waitsReport says so when no call was answered', () => {
  assert.equal(waitsReport([], [], { main: 2, sub: 0 }), 'covers nothing — no tool call was answered in 2 transcripts');
});

test('--waits prints the span covered, then a table each for the main session and the subagents', () => {
  const cfg = tmp('fankeel-sessions-waits-');
  const dir = path.join(cfg, 'projects', 'p');
  fs.mkdirSync(path.join(dir, 's1', 'subagents'), { recursive: true });
  fs.writeFileSync(path.join(dir, 's1.jsonl'), MAIN.map((l) => JSON.stringify(l)).join('\n') + '\n');
  const sub = [use('g1', 'Bash', { command: 'git log -1' }, '10:10:00'), result('g1', '10:10:02')];
  fs.writeFileSync(path.join(dir, 's1', 'subagents', 'agent-a1.jsonl'), sub.map((l) => JSON.stringify(l)).join('\n') + '\n');
  const out = execFileSync(process.execPath, [SCRIPT, '--config-dir', cfg, '--project', 'p', '--waits'], { encoding: 'utf8' });
  assert.equal(out, [
    'covers 2026-11-01 .. 2026-11-01 — 1 transcripts, 1 subagent transcripts',
    '',
    'main session',
    'kind | hours | count | median s | p90 s | capped',
    'await (bg) | 0.50 | 1 | 1800 | 1800 | 0',
    'node-test | 0.25 | 1 | 900 | 900 | 1',
    'suite | 0.03 | 1 | 120 | 120 | 0',
    'git-other | 0.00 | 1 | 1 | 1 | 0',
    'waiting on a person: 0.25 h capped, 0.67 h uncapped, 1 asks, median 900 s, p90 900 s',
    '',
    'subagents',
    'kind | hours | count | median s | p90 s | capped',
    'git-other | 0.00 | 1 | 2 | 2 | 0',
  ].join('\n') + '\n');
});

test('--waits end to end counts an unreadable main and an unreadable subagent transcript apart', () => {
  const cfg = tmp('fankeel-sessions-waits-unread-');
  const dir = path.join(cfg, 'projects', 'p');
  fs.mkdirSync(path.join(dir, 's1', 'subagents'), { recursive: true });
  const lines = (a) => a.map((l) => JSON.stringify(l)).join('\n') + '\n';
  fs.writeFileSync(path.join(dir, 's1.jsonl'), lines(MAIN));
  fs.writeFileSync(path.join(dir, 'bad-main.jsonl'), '');
  fs.writeFileSync(path.join(dir, 's1', 'subagents', 'agent-a1.jsonl'), lines([use('g1', 'Bash', { command: 'git log -1' }, '10:10:00'), result('g1', '10:10:02')]));
  fs.writeFileSync(path.join(dir, 's1', 'subagents', 'bad-sub.jsonl'), '');
  // A directory named x.jsonl is not a file in the main listing and chmod does nothing on Windows,
  // so make readFileSync throw for the bad-* names instead.
  const hook = path.join(cfg, 'unreadable.js');
  fs.writeFileSync(hook, "const fs = require('fs'); const r = fs.readFileSync; fs.readFileSync = function (f, ...a) { if (String(f).includes('bad-')) throw new Error('EACCES'); return r.call(this, f, ...a); };\n");
  const out = execFileSync(process.execPath, ['--require', hook, SCRIPT, '--config-dir', cfg, '--project', 'p', '--waits'], { encoding: 'utf8' });
  assert.equal(out.split('\n')[0], 'covers 2026-11-01 .. 2026-11-01 — 1 transcripts, 1 subagent transcripts, 2 unreadable');
});

test('--waits counts an unreadable transcript apart and says so in the first line', () => {
  assert.equal(
    waitsReport([{ kind: 'suite', at: Date.parse(T('10:00:00')), ms: 5000, bg: false }], [], { main: 1, sub: 0, unreadable: 2 })
      .split('\n')[0],
    'covers 2026-11-01 .. 2026-11-01 — 1 transcripts, 0 subagent transcripts, 2 unreadable');
  assert.equal(waitsReport([], [], { main: 0, sub: 0, unreadable: 1 }), 'covers nothing — no tool call was answered in 0 transcripts, 1 unreadable');
});
