'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const mkTmp = require('./tmp.js');
const timing = require('../lib/timing.js');

const AT = Date.UTC(2026, 10, 10, 12, 0, 0);
const DAY = '2026-11-10';

function row(over) {
  return Object.assign({ at: AT, session: 's', hook: 'inject', ms: 100, activeSessions: 1, registryEntries: 3 }, over);
}

test('record appends one line per row to the file named for the UTC date', () => {
  const root = mkTmp('fankeel-timing-');
  fs.mkdirSync(path.join(root, '.fankeel'));
  assert.equal(timing.record(root, row()), true);
  assert.equal(timing.record(root, row({ hook: 'guard', ms: 7 })), true);
  const file = path.join(timing.dirFor(root), DAY + '.jsonl');
  const lines = fs.readFileSync(file, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  assert.equal(lines.length, 2);
  assert.deepEqual(Object.keys(lines[0]).sort(), ['activeSessions', 'at', 'hook', 'ms', 'registryEntries', 'session']);
  assert.equal(lines[1].hook, 'guard');
});

test('record makes nothing in a project with no .fankeel directory', () => {
  const root = mkTmp('fankeel-timing-');
  assert.equal(timing.record(root, row()), false);
  assert.equal(fs.existsSync(path.join(root, '.fankeel')), false);
});

test('read skips a line that is not a row', () => {
  const root = mkTmp('fankeel-timing-');
  fs.mkdirSync(path.join(root, '.fankeel'));
  timing.record(root, row());
  fs.appendFileSync(path.join(timing.dirFor(root), DAY + '.jsonl'), 'not json\n{"hook":"x"}\n');
  assert.equal(timing.read(root, DAY).length, 1);
  assert.deepEqual(timing.read(root, '2020-01-01'), []);
});

test('summarize counts runs over 2 s, leaves stop out, and filters by activeSessions', () => {
  const root = mkTmp('fankeel-timing-');
  fs.mkdirSync(path.join(root, '.fankeel'));
  for (const r of [
    row({ ms: 100, activeSessions: 1 }),
    row({ ms: 2000, activeSessions: 8 }),
    row({ ms: 2500, activeSessions: 8 }),
    row({ ms: 3000, activeSessions: 9 }),
    row({ hook: 'stop', ms: 60000, activeSessions: 9 }),
  ]) timing.record(root, r);
  assert.deepEqual(timing.summarize(root, DAY), { runs: 4, over2s: 2, medianMs: 2250, maxMs: 3000 });
  const eight = timing.summarize(root, DAY, { minActive: 8 });
  assert.equal(eight.runs, 3);
  assert.equal(eight.medianMs, 2500);
  assert.ok(eight.medianMs >= timing.SLOW_MS);
  assert.deepEqual(timing.summarize(root, '2020-01-01'), { runs: 0, over2s: 0, medianMs: 0, maxMs: 0 });
});
