'use strict';

// TODO await 等 gate 過檢查才交接: a handoff written while its brain is still
// working is not the hand-over — the brain's SubagentHandback is.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { awaitState, handedBack } = require('../lib/handoff.js');

const T = 2000000000000;

function file(dir, name, text, ms) {
    const f = path.join(dir, name);
    fs.writeFileSync(f, text);
    fs.utimesSync(f, ms / 1000, ms / 1000);
    return f;
}

const use = (id) => JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id, name: 'SubagentHandback', input: { message: 'x.md' } }] } });
const result = (id, ms, ok) => JSON.stringify({ type: 'user', timestamp: new Date(ms).toISOString(), message: { role: 'user', content: [{ tool_use_id: id, type: 'tool_result', content: [{ type: 'text', text: ok ? '{"success":true,"message":"Report delivered to your caller."}' : 'refused' }], is_error: !ok }] } });

test('handedBack reads a successful SubagentHandback after since, and nothing else', () => {
    const dir = tmp('fankeel-await-handback-');
    assert.equal(handedBack(file(dir, 'a.jsonl', use('t1') + '\n' + result('t1', T, true) + '\n', T), T - 1000), true);
    assert.equal(handedBack(file(dir, 'b.jsonl', use('t1') + '\n' + result('t1', T, true) + '\n', T), T + 1000), false, 'an earlier turn\'s hand-back is not this one');
    assert.equal(handedBack(file(dir, 'c.jsonl', use('t1') + '\n' + result('t1', T, false) + '\n', T), T - 1000), false, 'a refused hand-back is not one');
    assert.equal(handedBack(path.join(dir, 'missing.jsonl'), 0), false);
});

test('a handoff written before the hand-back waits while the agent is active', () => {
    const dir = tmp('fankeel-await-handback-');
    const handoff = file(dir, 'survey.md', 'report', T);
    const activity = [file(dir, 'agent.jsonl', '{}\n', T)];
    const base = { handoff, commit: [], since: T - 5000, activity, idleMs: 180000, started: T - 10000, now: T + 1000 };
    assert.equal(awaitState({ ...base, handedBack: false }), null, 'written, not handed back, agent active');
    assert.equal(awaitState({ ...base, handedBack: true }), 'handoff');
    assert.equal(awaitState({ ...base, handedBack: false, now: T + 181000 }), 'handoff', 'quiet past idleMs: the old fallback');
    assert.equal(awaitState({ ...base, handedBack: false, workflow: true }), 'handoff', 'a workflow hand-over never hands back');
    assert.equal(awaitState(base), 'handoff', 'no handedBack given: as before');
});
