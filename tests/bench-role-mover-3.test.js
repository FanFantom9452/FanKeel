'use strict';
// test-19: shard 3 of 3 of the mover role's item selftests (tests/bench-judge.js roleShard).
require('node:test').describe('roles/mover shard 3 of 3 @slow', () => require('./bench-judge.js').roleShard('mover', 3, 3));
