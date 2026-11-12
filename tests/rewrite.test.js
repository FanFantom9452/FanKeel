'use strict';
// lib/rewrite.js: the pane's ♻×N read off a transcript, and each request
// that wrote the context whole again, with the gap and what it waited on.
// hooks/pane-agents.ts keeps its own REWRITE_AT — a mod imports only its
// siblings — so the tests below hold the two equal on the same lines.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { REWRITE_AT, CAUSES, rewriteTimes, rewritesOf, gapLabel, reportOf } = require('../lib/rewrite.js');

const pane = () => import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'pane-agents.ts')).href);
const T = (m, s) => new Date(Date.UTC(2026, 10, 13, 10, m, s)).toISOString();
const use = (write, read, input) => ({ input_tokens: input || 0, output_tokens: 10, cache_read_input_tokens: read, cache_creation_input_tokens: write });
const ask = (id, m, s, u, content) => ({ type: 'assistant', isSidechain: true, requestId: id, timestamp: T(m, s),
    message: { model: 'claude-sonnet-5-5', content: content || [{ type: 'text', text: 'ok' }], usage: u } });
const tool = (id, name, input) => ({ type: 'tool_use', id, name, input: input || {} });
const result = (id, m, s) => ({ type: 'user', isSidechain: true, timestamp: T(m, s),
    message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: 'done' }] } });

// Three rewrites: after a foreground Agent, after a gate, after a background
// Bash whose task-notification woke it. Peak 22500 (q7), written 86300: ×3.8.
const AGENT = [
    ask('q1', 0, 0, use(20000, 0, 10), [tool('tu1', 'Agent', { description: 'read' })]),
    result('tu1', 7, 0),
    ask('q2', 7, 1, use(21000, 0, 10)),
    ask('q3', 7, 30, use(500, 21000), [tool('tu2', 'AskUserQuestion')]),
    result('tu2', 20, 0),
    ask('q4', 20, 5, use(22000, 0)),
    ask('q5', 20, 10, use(200, 22000), [tool('tu3', 'Bash', { command: 'npm test', run_in_background: true })]),
    result('tu3', 20, 11),
    ask('q6', 20, 12, use(100, 22200)),
    { type: 'user', isSidechain: true, timestamp: T(40, 0), origin: { kind: 'task-notification' },
        message: { role: 'user', content: '<task-notification><tool-use-id>tu3</tool-use-id><status>completed</status></task-notification>' } },
    ask('q7', 40, 1, use(22500, 0)),
];
// Written 12000 over a peak of 12000: ×1.0, below the bar.
const LOW = [ask('l1', 0, 0, use(10000, 0)), ask('l2', 0, 30, use(2000, 10000))];
// Written 15000 over a peak of 10000: exactly ×1.5, which the pane shows.
const EDGE = [ask('e1', 0, 0, use(10000, 0)), ask('e2', 0, 30, use(5000, 0))];
const text = (lines) => lines.map((l) => JSON.stringify(l)).join('\n') + '\n';

test('REWRITE_AT is the pane\'s', async () => {
    const { REWRITE_AT: shown } = await pane();
    assert.equal(REWRITE_AT, 1.5);
    assert.equal(shown, REWRITE_AT);
});

test('peak, written and the ♻ figure are what the pane computes from the same lines', async () => {
    const { agentSpend, spendLabel } = await pane();
    for (const lines of [AGENT, LOW, EDGE]) {
        const s = agentSpend(text(lines));
        const r = rewritesOf(lines, { sidechain: true });
        assert.equal(r.peak, s.peak);
        assert.equal(r.written, s.written);
        assert.equal(r.times, rewriteTimes(s.written, s.peak));
        const shown = /♻×([\d.]+)/.exec(spendLabel(s));
        assert.equal(Boolean(shown), r.flagged);
        if (shown) assert.equal(shown[1], r.times.toFixed(1));
    }
    assert.deepEqual([rewritesOf(AGENT, { sidechain: true }).times.toFixed(1), rewritesOf(EDGE, { sidechain: true }).flagged, rewritesOf(LOW, { sidechain: true }).flagged], ['3.8', true, false]);
    assert.equal(rewriteTimes(500, 0), 0);
});

test('each request after the first that wrote more than it read is a rewrite, with its gap, cause and TTL', () => {
    const r = rewritesOf(AGENT, { sidechain: true });
    assert.equal(r.requests, 7);
    assert.deepEqual(r.events.map((e) => [e.turn, e.gapMs, e.cause, e.label, e.tools, e.ttl, e.expired]), [
        [2, 421000, 'agent', CAUSES.agent, ['Agent'], '5m', true],
        [4, 755000, 'user', CAUSES.user, ['AskUserQuestion'], '5m', true],
        [7, 1189000, 'background', CAUSES.background, [], '5m', true],
    ]);
    assert.deepEqual(rewritesOf(LOW, { sidechain: true }).events, []);
});

test('a typed reply is waiting on the user; nothing to blame is other; a 1h write still live is not expired', () => {
    const typed = [
        ask('t1', 0, 0, use(9000, 0)),
        { type: 'user', isSidechain: true, timestamp: T(6, 0), message: { role: 'user', content: 'go on' } },
        ask('t2', 6, 5, use(9500, 0)),
    ];
    assert.deepEqual(rewritesOf(typed, { sidechain: true }).events.map((e) => [e.cause, e.expired]), [['user', true]]);
    const hour = (w, r) => ({ ...use(w, r), cache_creation: { ephemeral_5m_input_tokens: 0, ephemeral_1h_input_tokens: w } });
    const quiet = [ask('o1', 0, 0, hour(8000, 0)), ask('o2', 0, 30, hour(9000, 0))];
    assert.deepEqual(rewritesOf(quiet, { sidechain: true }).events.map((e) => [e.cause, e.gapMs, e.ttl, e.expired]), [['other', 30000, '1h', false]]);
});

test('sidechain lines are skipped unless asked for, and a transcript with no usage is null', () => {
    assert.equal(rewritesOf(AGENT), null);
    assert.equal(rewritesOf([{ type: 'user', message: { content: 'hi' } }], { sidechain: true }), null);
    assert.equal(rewritesOf(null), null);
});

test('gapLabel and reportOf print the lines the retro copies', () => {
    assert.deepEqual([gapLabel(null), gapLabel(30000), gapLabel(59999), gapLabel(421000)], ['?', '30s', '59s', '7m01s']);
    const out = reportOf([
        { name: 'reader 0a1b', r: rewritesOf(AGENT, { sidechain: true }) },
        { name: 'main', r: rewritesOf(LOW, { sidechain: true }) },
        { name: 'empty', r: null },
    ]);
    assert.equal(out, [
        'rewrites: 2 transcripts read, 1 at ×1.5 or more',
        'reader 0a1b ×3.8 — peak 22500, written 86300, 3 rewrites',
        '  request 2 — gap 7m01s — 等子 agent (Agent) — 5m cache expired',
        '  request 4 — gap 12m35s — 等使用者答關卡 (AskUserQuestion) — 5m cache expired',
        '  request 7 — gap 19m49s — 等背景指令 — 5m cache expired',
        '',
    ].join('\n'));
});
