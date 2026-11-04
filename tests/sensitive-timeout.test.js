'use strict';

// 2026-11-04 judgement H2: commitPaths runs git before every commit with no
// timeout, so a hung git hangs the commit hook.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const sensitive = require('../lib/sensitive.js');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'lib', 'sensitive.js'), 'utf8');

test('sensitive.js exports a positive git timeout', () => {
  assert.equal(typeof sensitive.GIT_TIMEOUT_MS, 'number');
  assert.ok(sensitive.GIT_TIMEOUT_MS > 0);
});

test('every git spawn in sensitive.js carries the timeout', () => {
  const calls = SRC.match(/spawnSync\('git',[^\n]*/g) || [];
  assert.ok(calls.length >= 2);
  for (const c of calls) assert.match(c, /timeout: GIT_TIMEOUT_MS/);
});
