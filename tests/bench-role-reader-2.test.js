'use strict';
// test-19: shard 2 of 2 of the reader role's item selftests (tests/bench-judge.js roleShard).
require('node:test').describe('roles/reader shard 2 of 2 @slow', () => require('./bench-judge.js').roleShard('reader', 2, 2));
