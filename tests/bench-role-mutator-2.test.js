'use strict';
// test-19: shard 2 of 3 of the mutator role's item selftests (tests/bench-judge.js roleShard).
require('node:test').describe('roles/mutator shard 2 of 3 @slow', () => require('./bench-judge.js').roleShard('mutator', 2, 3));
