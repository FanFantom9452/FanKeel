'use strict';
// station-110: an agent ends on its own SubagentHandback, so its last line is
// that call's tool_result. lib/replay.js stepsOf reads it as finished, and
// lib/detail.js statesOf counts it done rather than running.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const replay = require('../lib/replay.js');
const detail = require('../lib/detail.js');
const tmp = require('./tmp.js');

const T = (ms) => new Date(Date.UTC(2026, 10, 21, 10) + ms).toISOString();
const use = (id, name, input) => ({ type: 'tool_use', id, name, input });
const said = (rid, ms, content) => ({ type: 'assistant', requestId: rid, timestamp: T(ms),
    message: { model: 'claude-sonnet-5', usage: { input_tokens: 1 }, stop_reason: 'tool_use', content } });
const result = (ms, id, text, err) => ({ type: 'user', timestamp: T(ms),
    message: { content: [Object.assign({ type: 'tool_result', tool_use_id: id, content: text }, err ? { is_error: true } : {})] } });
const base = [
    { type: 'user', timestamp: T(0), message: { content: 'Build Task 1.' } },
    said('b1', 1, [use('u1', 'Read', { file_path: 'r/lib/x.js' })]),
    result(2, 'u1', 'x'),
    said('b2', 3, [use('h1', 'SubagentHandback', { message: 'done' })]),
];
const OK = '{"success": true}';

function write(dir, name, rows) {
    const file = path.join(dir, name);
    fs.writeFileSync(file, rows.map((o) => JSON.stringify(Object.assign({ isSidechain: true }, o)) + '\n').join(''));
    return file;
}

test('an agent whose last line answers its SubagentHandback has finished', () => {
    const dir = tmp('fankeel-handback-');
    const got = replay.stepsOf(write(dir, 'agent-h1.jsonl', base.concat([result(4, 'h1', OK)])));
    assert.deepEqual([got.open, got.cur], [false, null]);
});

test('a system reminder after the hand-back does not reopen it', () => {
    const dir = tmp('fankeel-handback-');
    const rows = base.concat([result(4, 'h1', OK), { type: 'user', isMeta: true, timestamp: T(5), message: { content: 'a system note' } }]);
    assert.equal(replay.stepsOf(write(dir, 'agent-h2.jsonl', rows)).open, false);
});

test('a hand-back still waiting, refused, or followed by a new message stays open', () => {
    const dir = tmp('fankeel-handback-');
    assert.equal(replay.stepsOf(write(dir, 'agent-h3.jsonl', base)).open, true, 'no tool_result yet');
    assert.equal(replay.stepsOf(write(dir, 'agent-h4.jsonl', base.concat([result(4, 'h1', 'refused', true)]))).open, true, 'is_error');
    const resumed = base.concat([result(4, 'h1', OK), { type: 'user', timestamp: T(5), message: { content: 'One more thing.' } }]);
    assert.equal(replay.stepsOf(write(dir, 'agent-h5.jsonl', resumed)).open, true, 'a SendMessage after the hand-back');
});

test('statesOf counts a handed-back agent done while the session is live, and a working one running', () => {
    const dir = tmp('fankeel-handback-');
    const handed = replay.stepsOf(write(dir, 'agent-a1.jsonl', base.concat([result(4, 'h1', OK)])));
    const working = replay.stepsOf(write(dir, 'agent-a2.jsonl', base));
    const d = { rows: [{ id: 'a1' }, { id: 'a2' }], steps: { a1: handed, a2: working }, dispatches: [] };
    assert.deepEqual(detail.statesOf(d, true, null), { a1: 'done', a2: 'running' });
    const all = { rows: [{ id: 'a1' }], steps: { a1: handed }, dispatches: [] };
    assert.deepEqual(Object.values(detail.statesOf(all, true, null)).filter((s) => s === 'running'), []);
});
