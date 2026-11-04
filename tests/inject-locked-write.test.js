'use strict';

// 2026-11-04 judgement H6: registry.js says the lock is the only way in.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'hooks', 'inject.js'), 'utf8');

test('inject.js writes a session record only through the lock', () => {
  assert.doesNotMatch(SRC, /registry\.writeSession\(/);
  assert.match(SRC, /registry\.replace\(root, sessionId, \{/);
});
