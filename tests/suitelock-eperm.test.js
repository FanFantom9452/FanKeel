'use strict';
// suite-9: lib/suitelock.js acquire takes a create Windows refuses for a moment
// (EPERM, EBUSY, EACCES: antivirus or another process holding the path) as
// passing, and tries again before it gives up.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const lock = require('../lib/suitelock.js');
const tmp = require('./tmp.js');

const scratch = () => path.join(tmp('fankeel-suitelock-eperm-'), 'suite.lock');
const waited = () => { throw new Error('waited'); };

// fs.writeFileSync refusing the lock's own path with `code` for the first
// `times` calls; every other path, and every later call, goes through.
function refusing(file, code, times) {
  const real = fs.writeFileSync;
  let calls = 0;
  fs.writeFileSync = function (p, ...rest) {
    if (p === file && calls < times) {
      calls += 1;
      const e = new Error(code + ': refused, open \'' + p + '\'');
      e.code = code;
      throw e;
    }
    return real.call(fs, p, ...rest);
  };
  return { calls: () => calls, restore: () => { fs.writeFileSync = real; } };
}

for (const code of ['EPERM', 'EBUSY', 'EACCES']) {
  test('a create refused twice with ' + code + ' is tried again and the lock is taken', () => {
    const file = scratch();
    const r = refusing(file, code, 2);
    try {
      const h = lock.acquire({ file, onWait: waited, transientMs: 1 });
      assert.equal(r.calls(), 2);
      assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).pid, process.pid);
      h.release();
      assert.equal(fs.existsSync(file), false);
    } finally {
      r.restore();
    }
  });
}

test('a create refused every time is thrown after TRANSIENT_TRIES attempts, its code kept', () => {
  const file = scratch();
  const r = refusing(file, 'EPERM', Infinity);
  try {
    assert.equal(lock.TRANSIENT_TRIES, 5);
    assert.throws(() => lock.acquire({ file, onWait: waited, transientMs: 1 }), (e) => e.code === 'EPERM');
    assert.equal(r.calls(), lock.TRANSIENT_TRIES);
  } finally {
    r.restore();
  }
});

test('any other create error is thrown at once, untried', () => {
  const file = scratch();
  const r = refusing(file, 'ENOSPC', Infinity);
  try {
    assert.throws(() => lock.acquire({ file, onWait: waited, transientMs: 1 }), (e) => e.code === 'ENOSPC');
    assert.equal(r.calls(), 1);
  } finally {
    r.restore();
  }
});
