'use strict';
// lib/scratch.js — judgement 2026-11-10-agent-write-path-rules, step C.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { removeScratch, removeSessionTmp, tmpEntries, rootCounts } = require('../lib/scratch.js');

const data = { task: 't', active: true, started: '2026-09-19T09:30:12.345Z' };

test('removeScratch removes a task\'s scratch/ only, counting its files, and is quiet when there is none', () => {
  const root = tmp('fankeel-scratch-');
  const dir = path.join(root, '.fankeel', 'build', 'task-20260919T093012');
  fs.mkdirSync(path.join(dir, 'scratch', 'deep'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'scratch', 'a.js'), 'x');
  fs.writeFileSync(path.join(dir, 'scratch', 'deep', 'b.json'), 'x');
  fs.writeFileSync(path.join(dir, 'build.md'), 'report');
  const gone = removeScratch(root, data);
  assert.equal(gone.files, 2);
  assert.match(gone.dir, /task-20260919T093012\/scratch$/);
  assert.equal(fs.existsSync(path.join(dir, 'scratch')), false);
  assert.equal(fs.existsSync(path.join(dir, 'build.md')), true);
  assert.equal(removeScratch(root, data), null);
});

test('removeSessionTmp removes .fankeel/tmp/<id8>/ and nothing beside it', () => {
  const root = tmp('fankeel-scratch-');
  const base = path.join(root, '.fankeel', 'tmp');
  fs.mkdirSync(path.join(base, 'aaaaaaaa'), { recursive: true });
  fs.mkdirSync(path.join(base, 'bbbbbbbb'), { recursive: true });
  assert.equal(removeSessionTmp(root, 'aaaaaaaa-0000-4000-8000-000000000001').files, 0);
  assert.deepEqual(fs.readdirSync(base), ['bbbbbbbb']);
  assert.equal(removeSessionTmp(root, ''), null);
});

test('tmpEntries holds a running session\'s id8 and frees the rest', () => {
  const root = tmp('fankeel-scratch-');
  const base = path.join(root, '.fankeel', 'tmp');
  fs.mkdirSync(path.join(base, 'aaaaaaaa'), { recursive: true });
  fs.writeFileSync(path.join(base, 'loose.txt'), 'x');
  const got = tmpEntries(root, new Set(['aaaaaaaa-0000-4000-8000-000000000001']));
  assert.deepEqual(got.held, ['aaaaaaaa']);
  assert.deepEqual(got.free, ['loose.txt']);
});

test('rootCounts counts each root, and ask/ only past its briefs, answers and research', () => {
  const root = tmp('fankeel-scratch-');
  const ask = path.join(root, '.fankeel', 'build', 'ask');
  fs.mkdirSync(ask, { recursive: true });
  for (const n of ['1-x-brief.md', '1-x-answer.md', '2-y-research.md', 'raw.json', 'commit.txt']) fs.writeFileSync(path.join(ask, n), 'x');
  fs.mkdirSync(path.join(root, '.fankeel', 'build', 'task-20260919T093012', 'scratch'), { recursive: true });
  const by = Object.fromEntries(rootCounts(root).map((r) => [r.root.split(' ')[0], r.count]));
  assert.equal(by['.fankeel/build/'], 2);
  assert.equal(by['.fankeel/build/task-*/scratch/'], 1);
  assert.equal(by['.fankeel/build/ask/'], 2);
  assert.equal(by['.fankeel/tmp/'], 0);
});
