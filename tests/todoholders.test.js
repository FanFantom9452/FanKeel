'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const tmp = require('./tmp.js');
const { todoHolders } = require('../lib/todoholders.js');

const A = 'aaaaaaaa-0000-0000-0000-000000000000';
const B = 'bbbbbbbb-0000-0000-0000-000000000000';

function world() {
  const root = tmp('fankeel-holders-');
  const cfg = tmp('fankeel-holders-cfg-');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
  return { root, cfg };
}

function entry(w, id, data) {
  fs.writeFileSync(path.join(w.root, '.fankeel', 'sessions', id + '.json'),
    JSON.stringify(Object.assign({ task: 'task ' + id.slice(0, 1), stage: 'build', active: true, configDir: w.cfg }, data)));
}

// A running process claims the id in the config dir: this test process's pid.
function running(dir, id) {
  fs.mkdirSync(path.join(dir, 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'sessions', id + '.json'), JSON.stringify({ sessionId: id, pid: process.pid }));
}

test('a live neighbour holds the ids it linked', () => {
  const w = world();
  entry(w, B, { todo: ['t-1'] });
  running(w.cfg, B);
  const h = todoHolders(w.root, A, w.cfg);
  assert.equal(h['t-1'].sessionId, B);
  assert.equal(h['t-1'].task, 'task b');
  assert.equal(h['t-1'].handoff, false);
});

test('the asking session is not its own holder', () => {
  const w = world();
  entry(w, A, { todo: ['t-1'] });
  running(w.cfg, A);
  assert.deepEqual(todoHolders(w.root, A, w.cfg), {});
});

test('a handed-off entry holds with no process running', () => {
  const w = world();
  entry(w, B, { todo: ['t-1'], handoff: '2026-11-26T10:00:00Z', next: 'carry on' });
  assert.equal(todoHolders(w.root, A, w.cfg)['t-1'].sessionId, B);
  assert.equal(todoHolders(w.root, A, w.cfg)['t-1'].handoff, true);
});

test('an entry that is not running and not handed off holds nothing', () => {
  const w = world();
  entry(w, B, { todo: ['t-1'] });
  assert.deepEqual(todoHolders(w.root, A, w.cfg), {});
});

test('a stood-down entry holds nothing', () => {
  const w = world();
  entry(w, B, { todo: ['t-1'], active: false, handoff: '2026-11-26T10:00:00Z', next: 'x' });
  running(w.cfg, B);
  assert.deepEqual(todoHolders(w.root, A, w.cfg), {});
});

test('liveness that cannot be read counts nobody as live, handoffs still hold', () => {
  const w = world();
  const gone = path.join(w.cfg, 'no-such-dir');
  entry(w, B, { todo: ['t-1'], configDir: gone });
  entry(w, 'cccccccc-0000-0000-0000-000000000000', { todo: ['t-2'], configDir: gone, handoff: '2026-11-26T10:00:00Z', next: 'x' });
  const h = todoHolders(w.root, A, w.cfg);
  assert.equal('t-1' in h, false);
  assert.equal(h['t-2'].sessionId.startsWith('cccccccc'), true);
});

test('a neighbour in another config dir is measured in that dir', () => {
  const w = world();
  const other = tmp('fankeel-holders-other-');
  entry(w, B, { todo: ['t-1'], configDir: other });
  running(other, B);
  assert.equal(todoHolders(w.root, A, w.cfg)['t-1'].sessionId, B);
});

test('one entry holding several ids holds each', () => {
  const w = world();
  entry(w, B, { todo: ['t-1', 't-2'] });
  running(w.cfg, B);
  const h = todoHolders(w.root, null, w.cfg);
  assert.equal(h['t-1'].sessionId, B);
  assert.equal(h['t-2'].sessionId, B);
});

test('no configDir anywhere is unmeasured: a running entry in cwd does not hold', () => {
  const w = world();
  const orig = process.cwd();
  // a relative sessions/ in cwd that would claim B is running if it were scanned
  fs.mkdirSync(path.join(w.root, 'sessions'));
  fs.writeFileSync(path.join(w.root, 'sessions', B + '.json'), JSON.stringify({ sessionId: B, pid: process.pid }));
  entry(w, B, { todo: ['t-1'], configDir: undefined });
  try {
    process.chdir(w.root);
    assert.deepEqual(todoHolders(w.root, A, ''), {});
  } finally { process.chdir(orig); }
});

test('an entry with no configDir is measured in the configDir argument', () => {
  const w = world();
  entry(w, B, { todo: ['t-1'], configDir: undefined });
  running(w.cfg, B);
  assert.equal(todoHolders(w.root, A, w.cfg)['t-1'].sessionId, B);
});

test('a blank or missing task name falls back to untitled', () => {
  const w = world();
  entry(w, B, { todo: ['t-1'], task: '   ' });
  running(w.cfg, B);
  assert.equal(todoHolders(w.root, A, w.cfg)['t-1'].task, 'untitled');
});

test('a root with no sessions dir, and malformed entry data, give {} and never throw', () => {
  const bare = tmp('fankeel-holders-bare-');
  assert.deepEqual(todoHolders(bare, A, bare), {});
  const w = world();
  fs.writeFileSync(path.join(w.root, '.fankeel', 'sessions', B + '.json'), '{not json');
  fs.writeFileSync(path.join(w.root, '.fankeel', 'sessions', 'cccccccc-0000-0000-0000-000000000000.json'), JSON.stringify({ todo: 5, active: true }));
  assert.deepEqual(todoHolders(w.root, A, w.cfg), {});
});
