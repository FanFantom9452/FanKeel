'use strict';
// A TODO id another live session linked is marked in orient's todo: block, not
// offered, and left out of the patrol and start: lines.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const tmp = require('./tmp.js');
const SCRIPT = path.join(__dirname, '..', 'scripts', 'orient.js');

const SELF = 'aaaaaaaa-0000-0000-0000-000000000000';
const B = 'bbbbbbbb-0000-0000-0000-000000000000';

function project(entries) {
  const dir = tmp('fankeel-orient-holders-');
  fs.mkdirSync(path.join(dir, '.fankeel', 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  for (const [id, state] of entries) {
    fs.writeFileSync(path.join(dir, 'docs', 'todo', id + '.md'),
      ['---', 'label: x', 'title: 條目｜' + id, 'description: 現在：d。 缺什麼：d。 不補會怎樣：d。', 'state: ' + state, '---', '', '要做成：一件事。', ''].join('\n'));
  }
  execFileSync('git', ['init', '-q'], { cwd: dir });
  const cfg = tmp('fankeel-orient-holders-cfg-');
  fs.mkdirSync(path.join(cfg, 'sessions'));
  return { dir, cfg };
}

function claim(w, id, data, alive) {
  fs.writeFileSync(path.join(w.dir, '.fankeel', 'sessions', id + '.json'),
    JSON.stringify(Object.assign({ task: '別人的 task', stage: 'build', active: true, configDir: w.cfg }, data)));
  if (alive) fs.writeFileSync(path.join(w.cfg, 'sessions', id + '.json'), JSON.stringify({ sessionId: id, pid: process.pid }));
}

function orient(w, extra) {
  const env = Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: w.cfg }, extra);
  return execFileSync(process.execPath, [SCRIPT, '--root', w.dir], { encoding: 'utf8', cwd: w.dir, env });
}
const asSelf = { CLAUDE_CODE_SESSION_ID: SELF, CLAUDE_PID: String(process.pid) };
const line = (out, id) => out.split(/\r?\n/).find((l) => l.includes('[' + id + ']'));

test('a live neighbour holding an id gets it marked, and the Ready line counts it', () => {
  const w = project([['r-1', 'ready'], ['r-2', 'ready']]);
  claim(w, B, { todo: ['r-1'] }, true);
  const out = orient(w, asSelf);
  assert.match(line(out, 'r-1'), / — 在做 bbbbbbbb$/);
  assert.doesNotMatch(line(out, 'r-2'), /在做/);
  assert.match(out, /Ready 2 — 1 在做（別的 session），1 可拿/);
  assert.match(out, /patrol: .*starts only the 1 unheld Ready/);
  assert.match(out, /every unheld Ready id \(1\)/);
});

test('the asking session is not marked against itself', () => {
  const w = project([['r-1', 'ready']]);
  claim(w, SELF, { todo: ['r-1'] }, true);
  const out = orient(w, asSelf);
  assert.doesNotMatch(out, /在做/);
  assert.match(out, /Ready 1\n/);
});

test('a handed-off entry marks 交棒 with no process running', () => {
  const w = project([['r-1', 'ready']]);
  claim(w, B, { todo: ['r-1'], handoff: '2026-11-26T10:00:00Z', next: 'carry on' }, false);
  assert.match(line(orient(w, asSelf), 'r-1'), / — 交棒 bbbbbbbb$/);
});

test('a held Needs a decision is not offered but stays in the full list, marked', () => {
  const w = project([['n-1', 'decision'], ['n-2', 'decision']]);
  claim(w, B, { todo: ['n-1'] }, true);
  const out = orient(w, asSelf);
  const lines = out.split(/\r?\n/);
  const offerAt = lines.findIndex((l) => /Needs a decision 2 — newest/.test(l));
  assert.notEqual(offerAt, -1, out);
  assert.match(lines[offerAt], /newest 1 by/);
  assert.match(lines[offerAt + 1], /\[n-2\]/);
  assert.doesNotMatch(lines[offerAt + 1], /在做/);
  const full = lines.slice(lines.findIndex((l) => /every entry, by heading/.test(l)));
  assert.match(full.find((l) => l.includes('[n-1]')), /在做 bbbbbbbb$/);
});

test('with no holder the block carries no mark and no held counts', () => {
  const w = project([['r-1', 'ready'], ['n-1', 'decision']]);
  claim(w, B, { todo: ['r-1'] }, false);
  const out = orient(w, asSelf);
  assert.doesNotMatch(out, /在做|交棒|unheld|可拿/);
  assert.match(out, /Ready 1\n/);
});

test('liveness that cannot be read marks nothing', () => {
  const w = project([['r-1', 'ready']]);
  claim(w, B, { todo: ['r-1'], configDir: path.join(w.cfg, 'no-such') }, true);
  const out = orient(w, asSelf);
  assert.doesNotMatch(out, /在做/);
});

test('the "and N more" line counts the unheld entries left over, not the held one', () => {
  const w = project([['n-1', 'decision'], ['n-2', 'decision'], ['n-3', 'decision'], ['n-4', 'decision'], ['n-5', 'decision']]);
  claim(w, B, { todo: ['n-1'] }, true);
  const out = orient(w, asSelf);
  // 4 unheld, 3 offered (the patrol takes the fourth slot): 1 more, not 5 - 3.
  assert.match(out, /\n    and 1 more, not listed/);
  assert.equal(out.split(/\r?\n/).filter((l) => /^    and \d+ more/.test(l)).length, 1);
});

test('four Needs a decision with one held fit the offer with no "more" line', () => {
  const w = project([['n-1', 'decision'], ['n-2', 'decision'], ['n-3', 'decision'], ['n-4', 'decision']]);
  claim(w, B, { todo: ['n-1'] }, true);
  assert.doesNotMatch(orient(w, asSelf), /\n    and \d+ more, not listed/);
});
