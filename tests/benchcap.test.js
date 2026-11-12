'use strict';
// audit-7: the two --cap decisions scripts/bench.js makes, counted with a
// stand-in run function rather than a claude: the batch stops before the run
// capStop names, and a run's calls stop once under $0.50 of its cap is left.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const benchcap = require('../lib/benchcap.js');

const items = (n) => Array.from({ length: n }, (_, i) => ({ round: i + 1, project: 'fix-bug', arm: 'bare' }));

test('batch runs while $0.50 or more of the cap is left, and runs no item after that', () => {
    const seen = [];
    const out = benchcap.batch(items(6), 15, (item, left) => {
        seen.push([item.round, left]);
        return { claudeUsd: 5 };
    });
    assert.deepEqual(seen, [[1, 15], [2, 10], [3, 5]]);
    assert.equal(out.done, 3);
    assert.equal(out.spent, 15);
    assert.equal(out.stop, 'capped: $15.00 of $15 spent — stopped before round 4 (fix-bug bare), 3 of 6 runs done');
});

test('batch with exactly $0.50 left still runs; under it, nothing runs', () => {
    let n = 0;
    assert.equal(benchcap.batch(items(2), 0.5, () => { n++; return { claudeUsd: 0 }; }).stop, null);
    assert.equal(n, 2);
    n = 0;
    const out = benchcap.batch(items(2), 0.49, () => { n++; return { claudeUsd: 0 }; });
    assert.equal(n, 0);
    assert.equal(out.done, 0);
    assert.match(out.stop, /stopped before round 1 \(fix-bug bare\), 0 of 2 runs done$/);
});

test('calls stops before the call that would start under $0.50, and makes no call after it', () => {
    let spent = 0;
    const made = [];
    const stop = benchcap.calls(5, 2, () => spent, (i, left) => {
        made.push([i, Number(left.toFixed(2))]);
        spent += 0.6;
        return null;
    });
    assert.deepEqual(made, [[0, 2], [1, 1.4], [2, 0.8]]);
    assert.equal(stop, 'capped: $1.80 spent before call 4 of 5');
});

test('calls hands a call\'s own error back and makes no further call; all calls done is null', () => {
    const made = [];
    const stop = benchcap.calls(3, 10, () => 0, (i) => {
        made.push(i);
        return i === 1 ? 'call 2 of 3: exit 1' : null;
    });
    assert.deepEqual(made, [0, 1]);
    assert.equal(stop, 'call 2 of 3: exit 1');
    assert.equal(benchcap.calls(2, 10, () => 0, () => null), null);
});

test('scripts/bench.js takes both cap decisions from lib/benchcap.js', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'bench.js'), 'utf8');
    assert.match(src, /benchcap\.batch\(/);
    assert.match(src, /benchcap\.calls\(/);
    assert.doesNotMatch(src, /left < 0\.5/);
    assert.doesNotMatch(src, /bench\.capStop\(/);
});
