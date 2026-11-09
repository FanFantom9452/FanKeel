'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const prices = require('../lib/prices.js');

test('the table carries a date and five rates per model', () => {
    assert.match(prices.verified, /^\d{4}-\d{2}-\d{2}$/);
    for (const [id, r] of Object.entries(prices.perMillion)) {
        for (const k of ['input', 'output', 'cacheRead', 'cacheWrite5m', 'cacheWrite1h']) {
            assert.equal(typeof r[k], 'number', id + '.' + k);
            assert.ok(r[k] > 0, id + '.' + k);
        }
    }
});

// Two ids this machine's transcripts carry that the table could not price,
// found on 2026-09-21 while bucketing every transcript into a rate-limit window.
// Both appear only in requests older than the window that was open then, so no
// figure already published was short; what each carried is in block 4 of
// `docs/reports/evidence/2026-09-21-quota-calibration/windows-at-<sha>.txt`. The
// rates are what `pricing-read-260921.txt` beside it quotes from the published
// table; this pins them so a hand-edit cannot quietly move one.
test('the two ids found unpriced on 2026-09-21 carry the published rates', () => {
    assert.deepEqual(prices.rateFor('claude-fable-5'),
        { input: 10, output: 50, cacheRead: 1, cacheWrite5m: 12.5, cacheWrite1h: 20 });
    assert.deepEqual(prices.rateFor('claude-opus-4-8'),
        { input: 5, output: 25, cacheRead: 0.5, cacheWrite5m: 6.25, cacheWrite1h: 10 });
});

// Read 2026-09-24 from platform.claude.com/docs/en/about-claude/pricing:
// Opus 5.5 is $4 in, $20 out, $5 and $8 for the two cache writes, and $0.20
// for a cache hit — 0.05x its input, the page's footnote 2. Every transcript
// this machine wrote that day carries `claude-opus-5-5`.
test('claude-opus-5-5 carries the rates published 2026-09-24', () => {
    assert.deepEqual(prices.rateFor('claude-opus-5-5'),
        { input: 4, output: 20, cacheRead: 0.2, cacheWrite5m: 5, cacheWrite1h: 8 });
});

// Added 2026-09-29 from the published table the user pasted: Sonnet 5.5 is $2 in,
// $10 out, $2.50 and $4 for the two cache writes, and $0.10 for a cache hit.
test('claude-sonnet-5-5 carries the rates published 2026-09-29', () => {
    assert.deepEqual(prices.rateFor('claude-sonnet-5-5'),
        { input: 2, output: 10, cacheRead: 0.1, cacheWrite5m: 2.5, cacheWrite1h: 4 });
});

// Added 2026-10-08 from the approved design
// docs/90-agent/plans/2026-10-08-haiku-bench-design.md, section 1: Haiku 5.5 is
// $0.10 in and $0.50 out while a request's prompt is 100K tokens or less, and
// $0.50 / $2.50 over it, with the cache multipliers every other row carries.
test('claude-haiku-5-5 and its >100k tier carry their own rates, not an estimate', () => {
    assert.deepEqual(prices.rateFor('claude-haiku-5-5'),
        { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite5m: 0.125, cacheWrite1h: 0.2 });
    assert.deepEqual(prices.rateFor('claude-haiku-5-5>100k'),
        { input: 0.5, output: 2.5, cacheRead: 0.05, cacheWrite5m: 0.625, cacheWrite1h: 1 });
    assert.equal(prices.rateFor('claude-haiku-5-5-20261001'), prices.perMillion['claude-haiku-5-5']);
});

// The published multipliers, asserted over every row rather than row by row: a
// cache read is 0.1x that row's own input, a five-minute write 1.25x and an hour
// write 2x. Fable 5.2, Fable 5.1, Opus 5.5 and Sonnet 5.5 are the exceptions, Fable 5.1 the reason this is a ratio test
// at all — 0.025x there, per the page's own footnote, and 0.1x on Fable 5, so the
// exception is the version and not the family. A typo in any rate breaks a ratio.
test('every row carries the published cache multipliers of its own input rate', () => {
    const near = (a, b) => Math.abs(a - b) < 1e-9;
    for (const [id, r] of Object.entries(prices.perMillion)) {
        const read = { 'claude-fable-5-2': 0.025, 'claude-fable-5-1': 0.025, 'claude-opus-5-5': 0.05, 'claude-sonnet-5-5': 0.05 }[id] || 0.1;
        assert.ok(near(r.cacheRead / r.input, read), id + ' cacheRead / input = ' + (r.cacheRead / r.input));
        assert.ok(near(r.cacheWrite5m / r.input, 1.25), id + ' cacheWrite5m / input = ' + (r.cacheWrite5m / r.input));
        assert.ok(near(r.cacheWrite1h / r.input, 2), id + ' cacheWrite1h / input = ' + (r.cacheWrite1h / r.input));
    }
});

test('rateFor matches an exact id, then the same id without its date', () => {
    assert.equal(prices.rateFor('claude-sonnet-5'), prices.perMillion['claude-sonnet-5']);
    assert.equal(prices.rateFor('claude-haiku-4-5'), prices.perMillion['claude-haiku-4-5-20251001']);
    assert.equal(prices.rateFor('claude-haiku-4-5-20251001'), prices.perMillion['claude-haiku-4-5-20251001']);
    assert.equal(prices.rateFor('claude-nothing-9'), null);
    assert.equal(prices.rateFor(undefined), null);
});

test('costOf prices what it knows and names what it does not', () => {
    const out = prices.costOf({
        'claude-sonnet-5': { input: 1e6, output: 1e6, cacheRead: 1e6, cacheWrite5m: 1e6, cacheWrite1h: 1e6 },
        'claude-nothing-9': { input: 1e6, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 },
    });
    assert.equal(out.usd, 2 + 10 + 0.2 + 2.5 + 4);
    assert.deepEqual(out.priced, ['claude-sonnet-5']);
    assert.deepEqual(out.unpriced, ['claude-nothing-9']);
    assert.deepEqual(prices.costOf(undefined), { usd: 0, priced: [], unpriced: [], estimated: [] });
});

test('rateFor estimates an unknown id from the newest row of its family, as a flagged copy', () => {
    const r = prices.rateFor('claude-haiku-6');
    assert.deepEqual(r, { ...prices.perMillion['claude-haiku-5-5'], estimated: true });
    assert.notEqual(r, prices.perMillion['claude-haiku-5-5']);
    assert.equal(prices.perMillion['claude-haiku-5-5'].estimated, undefined);
    assert.equal(prices.rateFor('claude-fable-5-5').cacheRead, prices.perMillion['claude-fable-5-2'].cacheRead);
    assert.equal(prices.rateFor('claude-sonnet-5').estimated, undefined);
    assert.equal(prices.rateFor('claude-nothing-9'), null);
});

test('costOf lists an estimated id in priced and estimated, not unpriced', () => {
    const out = prices.costOf({
        'claude-fable-5-5': { input: 1e6, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 },
        'claude-sonnet-5': { input: 1e6, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 },
    });
    assert.equal(out.usd, 10);
    assert.deepEqual(out.priced, ['claude-fable-5-5', 'claude-sonnet-5']);
    assert.deepEqual(out.estimated, ['claude-fable-5-5']);
    assert.deepEqual(out.unpriced, []);
});

test('claude-fable-5-2 is priced by its own row, not estimated from 5.1', () => {
    const r = prices.rateFor('claude-fable-5-2');
    assert.equal(r.input, 8);
    assert.equal(r.output, 40);
    assert.ok(!r.estimated);
});
