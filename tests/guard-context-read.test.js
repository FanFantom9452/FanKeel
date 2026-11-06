'use strict';

// guard-3: reading scripts/context.js is not writing through it; only running
// it with node, with a verb other than add, is.

const test = require('node:test');
const assert = require('node:assert/strict');
const { writesFiles } = require('../lib/guard.js');

test('cat, grep, sed -n, head and node --check / -c on context.js are reads', () => {
    for (const c of [
        'cat scripts/context.js',
        'grep add scripts/context.js',
        'head -20 F:/p/scripts/context.js',
        'sed -n 1,5p scripts/context.js',
        'node --check scripts/context.js',
        'node -c scripts/context.js',
    ]) assert.equal(writesFiles(c), false, c);
});

test('running context.js with node and a verb other than add still writes', () => {
    for (const c of [
        'node scripts/context.js clear',
        'node scripts/context.js',
        'node.exe F:\\p\\scripts\\context.js list',
        'node --check scripts/context.js && node scripts/context.js clear',
        'node scripts/context.js clear && node scripts/context.js add x',
    ]) assert.equal(writesFiles(c), true, c);
});

test('context.js add alone is still not a write', () => {
    assert.equal(writesFiles('node scripts/context.js add "a > b holds" --at lib/a.js:3'), false);
});
