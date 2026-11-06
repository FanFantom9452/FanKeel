'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { removeDir, render, verdict } = require('../scripts/eval.js');

const eperm = () => Object.assign(new Error('EPERM: operation not permitted, rmdir'), { code: 'EPERM' });

test('removeDir returns null when the first try works and never sleeps', () => {
    const slept = [];
    const r = removeDir('D', () => {}, (ms) => slept.push(ms));
    assert.equal(r, null);
    assert.deepEqual(slept, []);
});

test('removeDir retries an EPERM and succeeds once the child lets go', () => {
    let n = 0;
    const slept = [];
    const rm = () => { n += 1; if (n < 3) throw eperm(); };
    assert.equal(removeDir('D', rm, (ms) => slept.push(ms)), null);
    assert.equal(n, 3);
    assert.deepEqual(slept, [200, 400]);
});

test('removeDir gives up after five tries with a line instead of throwing', () => {
    let n = 0;
    const r = removeDir('D', () => { n += 1; throw eperm(); }, () => {});
    assert.equal(n, 5);
    assert.match(r, /could not remove D after 5 tries: EPERM/);
});

test('a cleanup failure is printed but leaves the verdict and the score alone', () => {
    const c = { name: 'x' };
    const pass = { graders: [{ name: 'g', pass: true, detail: 'ok' }], error: null, cost: null };
    const withCleanup = Object.assign({}, pass, { cleanupError: 'could not remove D after 5 tries: EPERM' });
    assert.equal(verdict([withCleanup]), verdict([pass]));
    assert.equal(verdict([withCleanup]), 0);
    const text = render(c, [withCleanup]);
    assert.match(text, /x run 1 cleanup — could not remove D after 5 tries: EPERM/);
    assert.match(text, /score 1\/1/);
    assert.equal(/cleanup —/.test(render(c, [pass])), false);
});
