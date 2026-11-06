'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const tmp = require('./tmp.js');
const { lastPrompt, machineState, MACHINE_EVERY } = require('../lib/context.js');

const PEER = 'Another Claude session sent a message:\n<agent-message from="a1">\n[Subagent hand-back] The report follows:\n  /r/build-g1.md\n</agent-message>';
const NOTICE = '<task-notification>\n<task-id>b1</task-id>\n</task-notification>';

const row = (uuid, kind, content, extra) => JSON.stringify(Object.assign({
    type: 'user', uuid, origin: { kind }, message: { role: 'user', content },
}, extra)) + '\n';

function transcript(...rows) {
    const file = path.join(tmp('fankeel-machine-'), 's.jsonl');
    fs.writeFileSync(file, rows.join(''));
    return file;
}

test('lastPrompt reads the newest user row that carries an origin', () => {
    const file = transcript(
        row('h0', 'human', 'go on'),
        row('p1', 'peer', PEER, { isMeta: true }),
        JSON.stringify({ type: 'user', uuid: 't1', message: { role: 'user', content: [{ type: 'tool_result', content: 'ok' }] } }) + '\n',
    );
    assert.deepEqual(lastPrompt(file, PEER), { uuid: 'p1', kind: 'peer' });
});

test('a machine row whose prompt carries no sign of it reads as other', () => {
    const file = transcript(row('p1', 'peer', PEER, { isMeta: true }));
    assert.deepEqual(lastPrompt(file, 'please carry on'), { uuid: 'p1', kind: 'other' });
    assert.deepEqual(lastPrompt(file, undefined), { uuid: 'p1', kind: 'other' });
});

test('a task notification is recognised by its row and its prompt', () => {
    const file = transcript(row('n1', 'task-notification', NOTICE));
    assert.deepEqual(lastPrompt(file, NOTICE), { uuid: 'n1', kind: 'task-notification' });
});

test('a human row stays human whatever the prompt says', () => {
    const file = transcript(row('h1', 'human', 'hello'));
    assert.deepEqual(lastPrompt(file, 'hello'), { uuid: 'h1', kind: 'human' });
});

test('no file, no path and no origin row all read as null', () => {
    assert.equal(lastPrompt(path.join(tmp('fankeel-machine-'), 'none.jsonl'), PEER), null);
    assert.equal(lastPrompt('', PEER), null);
    assert.equal(lastPrompt(transcript(JSON.stringify({ type: 'assistant', message: {} }) + '\n'), PEER), null);
});

test('machineState gives the short block to a new machine turn at the same stage and compaction', () => {
    const after = machineState(undefined, { uuid: 'h0', kind: 'human' }, 'build', 0);
    assert.deepEqual(after, { short: false, state: { n: 0, uuid: 'h0', dropped: 0, stage: 'build' } });
    const turn = machineState(after.state, { uuid: 'p1', kind: 'peer' }, 'build', 0);
    assert.deepEqual(turn, { short: true, state: { n: 1, uuid: 'p1', dropped: 0, stage: 'build' } });
    assert.equal(machineState(turn.state, { uuid: 'n1', kind: 'task-notification' }, 'build', null).short, true);
});

test('machineState gives the full block for everything it cannot vouch for', () => {
    const prev = { n: 3, uuid: 'p1', dropped: 0, stage: 'build' };
    assert.equal(machineState(prev, null, 'build', 0).short, false, 'unreadable');
    assert.equal(machineState(prev, { uuid: 'x', kind: 'other' }, 'build', 0).short, false, 'other');
    assert.equal(machineState(prev, { uuid: 'h1', kind: 'human' }, 'build', 0).short, false, 'human');
    assert.equal(machineState(prev, { uuid: 'p1', kind: 'peer' }, 'build', 0).short, false, 'same uuid');
    assert.equal(machineState(prev, { uuid: 'p2', kind: 'peer' }, 'verify', 0).short, false, 'stage moved');
    assert.equal(machineState(prev, { uuid: 'p2', kind: 'peer' }, 'build', 5000).short, false, 'compacted');
    assert.equal(machineState(undefined, { uuid: 'p2', kind: 'peer' }, 'build', 0).short, false, 'no state yet');
});

test('every MACHINE_EVERY-th machine turn in a row gets the full block and restarts the count', () => {
    let state = machineState(undefined, { uuid: 'h0', kind: 'human' }, 'build', 0).state;
    const shorts = [];
    for (let i = 1; i <= MACHINE_EVERY; i++) {
        const turn = machineState(state, { uuid: 'p' + i, kind: 'peer' }, 'build', 0);
        shorts.push(turn.short);
        state = turn.state;
    }
    assert.equal(MACHINE_EVERY, 10);
    assert.deepEqual(shorts, [true, true, true, true, true, true, true, true, true, false]);
    assert.equal(state.n, 0);
    assert.equal(state.uuid, 'p10');
});
