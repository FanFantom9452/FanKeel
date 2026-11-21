'use strict';
// away-13: on 11-19 three implementer Bash calls sat at hooks/guard.js's
// `delete` ask for 42-78 minutes (intercepts: decision `ask`) and await said
// only timeout or lost. The line now names the child and its minutes.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { lineFor, hungAsks } = require('../scripts/await.js');
const tmp = require('./tmp.js');

const SID = 'aaaaaaaa-0000-4000-8000-000000000213';
const CMD = 'git -C F:/ymlab/fankeel checkout -- station-ui/src/lib/review.ts';
const line = (o) => JSON.stringify(o) + '\n';
const ask = (command) => line({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: 'tu1', name: 'Bash', input: { command } }] } });
const answered = line({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'tu1', content: 'ok' }] } });

function fixture(stopped, last) {
    const root = tmp('fankeel-await-stuck-');
    const file = path.join(root, '.fankeel', 'sessions', SID + '.json');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ active: true, stage: 'build', started: '2026-11-19T03:16:44.000Z', moves: [['build', 1]], stopped }));
    const dir = tmp('fankeel-await-stuck-session-');
    fs.mkdirSync(path.join(dir, 'subagents'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'subagents', 'agent-c7.jsonl'), line({ type: 'user', message: { content: 'implement task 3' } }) + last);
    fs.writeFileSync(path.join(dir, 'subagents', 'agent-d2.jsonl'), line({ type: 'user', message: { content: 'review' } }) + answered);
    return { root, session: SID, dir, agentId: 'b1', timeoutMs: 1800000, idleMs: 180000, waiting: [], worktrees: [] };
}

const asked = (min) => [{ kind: 'delete', command: CMD, at: Date.now() - min * 60000 }];

test('a child whose last line is the asked call is named, with its minutes, on timeout, lost and stalled', () => {
    const o = fixture(asked(42), ask(CMD));
    assert.deepEqual(hungAsks(o).map((h) => [h.agentId, h.minutes]), [['c7', 42]]);
    const said = ' Hung: agent c7\'s tool call `' + CMD + '` has waited 42 minutes at a permission ask';
    for (const state of ['timeout', 'lost', 'stalled']) assert.ok(lineFor(state, o).includes(said), state + ': ' + lineFor(state, o));
});

test('an answered call, a queued deny, or an ask under a minute old names nobody', () => {
    assert.deepEqual(hungAsks(fixture(asked(42), answered)), []);
    assert.deepEqual(hungAsks(fixture([{ ...asked(42)[0], queued: true }], ask(CMD))), []);
    assert.deepEqual(hungAsks(fixture([{ kind: 'delete', command: CMD, at: Date.now() - 20000 }], ask(CMD))), []);
});

test('with nothing asked the timeout line is the one it always was', () => {
    assert.equal(lineFor('timeout', fixture(undefined, ask(CMD))), 'timeout — nothing moved in 30 minutes: run await again.');
});

test('a last row larger than the 64 KB tail (a long Write) still names the hung child', () => {
    const big = line({ type: 'assistant', message: { role: 'assistant', content: [
        { type: 'tool_use', id: 'tu1', name: 'Write', input: { file_path: 'x', content: 'y'.repeat(200000) } },
        { type: 'tool_use', id: 'tu2', name: 'Bash', input: { command: CMD } },
    ] } });
    assert.deepEqual(hungAsks(fixture(asked(42), big)).map((h) => [h.agentId, h.minutes]), [['c7', 42]]);
});
