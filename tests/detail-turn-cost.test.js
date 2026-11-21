'use strict';
// token-composition design §3 and §4: every point of the context curve carries
// what its request cost, and the detail lists each compaction of the main
// session with the tokens before and after it, so the session page can draw
// 每輪成本. Σ points[].usd is the main session's own USD.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const detail = require('../lib/detail.js');
const conversation = require('../lib/conversation.js');
const usage = require('../lib/usage.js');
const prices = require('../lib/prices.js');
const tmp = require('./tmp.js');

const SID = 'dddddddd-0000-4000-8000-000000001104';
const T = (s) => '2026-11-04T10:00:' + String(s).padStart(2, '0') + '.000Z';
const ask = (s, text) => ({ type: 'user', timestamp: T(s), message: { role: 'user', content: text } });
// A request that read `read` tokens from the cache, wrote `write` to the 1h cache and output `out`.
const said = (rid, s, read, write, out) => ({ type: 'assistant', requestId: rid, timestamp: T(s),
    message: { id: 'msg_' + rid, model: 'claude-opus-5-5', content: [{ type: 'text', text: rid }],
        usage: { input_tokens: 10, output_tokens: out, cache_read_input_tokens: read, cache_creation_input_tokens: write,
            cache_creation: { ephemeral_1h_input_tokens: write, ephemeral_5m_input_tokens: 0 } } } });
const boundary = (s, pre, post) => ({ type: 'system', subtype: 'compact_boundary', timestamp: T(s), content: '', isMeta: false,
    compactMetadata: Object.assign({ trigger: 'auto', preTokens: pre }, post == null ? {} : { postTokens: post }) });
const summary = (s) => ({ type: 'user', timestamp: T(s), isCompactSummary: true, isVisibleInTranscriptOnly: true,
    message: { role: 'user', content: 'This session is being continued from a previous conversation that ran out of context.' } });

const LINES = [
    ask(1, 'start'),
    said('r1', 2, 100000, 20000, 500),
    said('r2', 4, 120000, 5000, 800),
    boundary(5, 125810, 18000),
    summary(6),
    ask(7, 'go on'),
    said('r3', 8, 0, 18000, 300),
    said('r4', 10, 18000, 2000, 400),
];
// The same session, compacted on its last line: no request after the boundary.
const LAST = LINES.slice(0, 3).concat([boundary(5, 125810)]);

function write(lines) {
    const cfg = tmp('fankeel-turn-cost-');
    const dir = path.join(cfg, 'projects', 'F--some-project');
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, SID + '.jsonl');
    fs.writeFileSync(file, lines.map((l) => JSON.stringify(l)).join('\n') + '\n');
    return { cfg, file };
}
const read = (lines) => detail.detailOf(write(lines).cfg, SID, { route: ['build'], stage: 'build' }).detail;
const costOf = (line) => {
    const u = line.message.usage;
    return prices.costOf({ 'claude-opus-5-5': { input: u.input_tokens, output: u.output_tokens, cacheRead: u.cache_read_input_tokens,
        cacheWrite5m: 0, cacheWrite1h: u.cache_creation.ephemeral_1h_input_tokens } }).usd;
};

test('every point carries its own request\'s USD, and they add up to the main session\'s USD', () => {
    const d = read(LINES);
    assert.equal(d.v, 13);
    const want = [LINES[1], LINES[2], LINES[6], LINES[7]].map(costOf);
    assert.equal(d.points.length, 4);
    d.points.forEach((p, i) => assert.ok(Math.abs(p.usd - want[i]) < 1e-12, 'point ' + p.n + ': ' + p.usd + ' vs ' + want[i]));
    const sum = d.points.reduce((n, p) => n + p.usd, 0);
    assert.ok(Math.abs(sum - d.ownUsd) < 0.01, sum + ' vs ownUsd ' + d.ownUsd);
    assert.ok(Math.abs(sum - d.ownUsd) < 1e-9, 'the same requests priced the same way');
});

test('compacts lists the boundary with the request after it and its pre and post tokens', () => {
    const d = read(LINES);
    assert.deepEqual(d.compacts, [{ n: 3, t: Date.parse(T(5)), pre: 125810, post: 18000, trigger: 'auto' }]);
});

test('a compaction on the last line has no request after it, and no post when the metadata has none', () => {
    const d = read(LAST);
    assert.deepEqual(d.compacts, [{ n: null, t: Date.parse(T(5)), pre: 125810, post: null, trigger: 'auto' }]);
});

test('a sidechain compaction is an agent\'s, not the main session\'s, and is not listed', () => {
    const side = Object.assign(boundary(9, 90000, 9000), { isSidechain: true });
    const d = read(LINES.slice(0, 7).concat([side], LINES.slice(7)));
    assert.deepEqual(d.compacts, [{ n: 3, t: Date.parse(T(5)), pre: 125810, post: 18000, trigger: 'auto' }]);
});

test('spendOf\'s compaction mark carries pre and post; an expiry mark does not', () => {
    const { file } = write(LINES);
    const sp = conversation.spendOf(usage.entriesOf(file), usage.summarise(file, { series: true }));
    assert.deepEqual(sp.marks.map((m) => [m.kind, m.n, m.pre, m.post]), [['compact', 3, 125810, 18000]]);
});

test('a series row with no tokens gets no usd, so contextPoints keeps its old shape for it', () => {
    assert.deepEqual(detail.contextPoints([{ at: 10, context: 5, model: 'm1' }]).points, [{ n: 1, t: 10, y: 5, model: 'm1' }]);
});
