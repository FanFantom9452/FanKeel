'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const SID = '23916a07-5213-4e61-a3f0-70b5c462fd82';
function seeded() {
  const root = tmp('fankeel-sight-');
  registry.ensureLayout(root);
  const now = new Date().toISOString();
  registry.writeSession(root, SID, { task: 't', stage: 'build', route: ['build'], active: true, started: now, updated: now });
  return root;
}
const read = (root) => registry.readAll(root).entries.find((e) => e.sessionId === SID).data;

test('touch sight: the pid follows the latest touch, the account is written once', () => {
  const root = seeded();
  registry.touch(root, SID, undefined, undefined, { pid: 111, account: 'A' });
  registry.touch(root, SID, undefined, undefined, { pid: 222, account: 'B' });
  assert.equal(read(root).pid, 222);
  assert.equal(read(root).account, 'A');
});

test('touch sight: a function account is not called once the entry has one, and an empty result writes nothing', () => {
  const root = seeded();
  registry.touch(root, SID, undefined, undefined, { pid: 1, account: () => '' });
  assert.equal(read(root).account, undefined);
  registry.touch(root, SID, undefined, undefined, { account: () => 'A' });
  let called = 0;
  registry.touch(root, SID, undefined, undefined, { account: () => { called++; return 'B'; } });
  assert.equal(called, 0);
  assert.equal(read(root).account, 'A');
});

test('touch without sight leaves pid and account alone', () => {
  const root = seeded();
  registry.touch(root, SID);
  assert.equal(read(root).pid, undefined);
  assert.equal(read(root).account, undefined);
});

test('touch sight: an account lookup that throws loses neither the touch nor the used figure', () => {
  const root = seeded();
  registry.touch(root, SID, 1234, undefined, { pid: 5, account: () => { throw new Error('boom'); } });
  const d = read(root);
  assert.equal(d.account, undefined);
  assert.equal(d.pid, 5);
  assert.ok(d.updated);
  assert.ok(JSON.stringify(d).includes('1234'), 'used was written');
});

test('touch sight: the key name follows the latest pid, and is dropped when the new pid has none', () => {
  const root = seeded();
  registry.touch(root, SID, undefined, undefined, { pid: 1, key: '1.aa.key' });
  assert.equal(read(root).key, '1.aa.key');
  registry.touch(root, SID, undefined, undefined, { pid: 2, key: '' });
  assert.equal(read(root).key, undefined);
});

test('touch sight: the transcript path follows the latest touch, and an empty one writes nothing', () => {
  const root = seeded();
  registry.touch(root, SID, undefined, undefined, { pid: 1, transcript: '/a/one.jsonl' });
  assert.equal(read(root).transcript, '/a/one.jsonl');
  registry.touch(root, SID, undefined, undefined, { pid: 1, transcript: '/b/two.jsonl' });
  assert.equal(read(root).transcript, '/b/two.jsonl');
  registry.touch(root, SID, undefined, undefined, { pid: 1, transcript: '' });
  assert.equal(read(root).transcript, '/b/two.jsonl');
  registry.touch(root, SID, undefined, undefined, { pid: 1 });
  assert.equal(read(root).transcript, '/b/two.jsonl');
});
