'use strict';
// bench-1: the stop line scripts/bench.js writes when one claude call fails,
// "call N of M: <callError>", lives in lib/benchcap.js's callStop so a test
// reaches it without a claude. Replacing it with null turns the first two red; the third reads bench.js source.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const benchcap = require('../lib/benchcap.js');

test('callStop numbers a failed call among the item\'s calls and passes a clean one', () => {
    assert.equal(benchcap.callStop(1, 3, { status: 1, stderr: ' boom \n' }), 'call 2 of 3: claude exited 1: boom');
    assert.equal(benchcap.callStop(0, 2, { error: new Error('ENOENT'), status: null }), 'call 1 of 2: claude did not run: ENOENT');
    assert.equal(benchcap.callStop(0, 2, { status: 0, stderr: 'warn' }), null);
});

test('calls stops on the line callStop gives and makes no call after it', () => {
    const results = [{ status: 0 }, { status: 2, stderr: 'x' }, { status: 0 }];
    const made = [];
    const stop = benchcap.calls(3, 10, () => 0, (i) => {
        made.push(i);
        return benchcap.callStop(i, 3, results[i]);
    });
    assert.deepEqual(made, [0, 1]);
    assert.equal(stop, 'call 2 of 3: claude exited 2: x');
});

test('scripts/bench.js turns each call\'s result into its stop line through benchcap.callStop', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'bench.js'), 'utf8');
    assert.match(src, /return benchcap\.callStop\(i, prompts\.length, r\);/);
    assert.doesNotMatch(src, /' of ' \+ prompts\.length \+ ': ' \+ failed/);
});
