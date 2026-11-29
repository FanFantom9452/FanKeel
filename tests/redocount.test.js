'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { redoCount } = require('../lib/redocount.js');

const T0 = Date.parse('2026-11-29T00:00:00.000Z');
const row = (stage, outcome) => ({ at: T0, stage, header: 'h', question: 'q', labels: [], descriptions: [], picked: 'x', outcome });

test('a route with no design gives null', () => {
    const data = { route: ['survey', 'build'], moves: [['survey', T0, 0], ['build', T0 + 1, 0]], gates: [row('survey', 'go')] };
    assert.equal(redoCount('/r', data), null);
});

test('two Stay in Design answers in gates count 2 (judgement 2026-11-25 :201)', () => {
    const data = {
        route: ['design', 'build'],
        moves: [['design', T0, 0], ['build', T0 + 9, 0]],
        gates: [row('design', 'other'), row('design', 'stay'), row('design', 'stay'), row('design', 'go'), row('build', 'stay')],
    };
    assert.deepEqual(redoCount('/r', data), { n: 2, by: 'stays' });
});

test('task-20261129T022603 shape: seven design rows, no stay, counts 0 by stays', () => {
    const moves = [['survey', 1795919163424, 76968], ['design', 1795919551103, 104596], ['build', 1795920635867, 166136],
        ['verify', 1795922847790, 236891], ['build', 1795922992813, 252710], ['verify', 1795923706441, 276851], ['land', 1795923824812, 290290]];
    const gates = [row('survey', 'go'), row('design', 'other'), row('design', 'other'), row('design', 'other'), row('design', 'other'),
        row('design', 'other'), row('design', null), row('design', 'go'), row('build', 'go'), row('verify', 'back'), row('land', 'other')];
    const data = { route: ['survey', 'design', 'build', 'verify', 'land'], moves, gates, transcript: 'C:/gone/7f59036c.jsonl' };
    assert.deepEqual(redoCount('/r', data), { n: 0, by: 'stays' });
});

test('no gates and no readable transcript falls back to moves back into design', () => {
    const data = {
        route: ['design', 'build', 'verify'],
        moves: [['design', T0, 0], ['build', T0 + 1, 0], ['design', T0 + 2, 0], ['design', T0 + 3, 0], ['verify', T0 + 4, 0], ['design', T0 + 5, 0]],
        transcript: path.join(tmp('fankeel-redo-none-'), 'missing.jsonl'),
    };
    assert.deepEqual(redoCount('/r', data), { n: 2, by: 'moves' });
});

test('gates with no design row (design ran in another session) falls back to moves', () => {
    const data = { moves: [['design', T0, 0], ['build', T0 + 1, 0]], gates: [row('build', 'go')] };
    assert.deepEqual(redoCount('/r', data), { n: 0, by: 'moves' });
});

test('a live session with no gates yet is counted from its transcript', () => {
    const dir = tmp('fankeel-redo-live-');
    const file = path.join(dir, 's.jsonl');
    writeStayTranscript(file);
    const data = { route: ['design', 'build'], moves: [['design', T0, 0]], transcript: file };
    assert.deepEqual(redoCount(dir, data), { n: 1, by: 'stays' });
});

function writeStayTranscript(file) {
    const options = [{ label: 'Go to Build (Recommended)', description: 'ok' }, { label: 'Stay in Design', description: 'redraw' }];
    const lines = [
        { type: 'assistant', timestamp: '2026-11-29T00:01:00.000Z',
            message: { content: [{ type: 'tool_use', id: 'a1', name: 'AskUserQuestion',
                input: { questions: [{ question: 'Which way?', header: 'Design→Build', options }] } }] } },
        { type: 'user', timestamp: '2026-11-29T00:01:05.000Z',
            message: { content: [{ type: 'tool_result', tool_use_id: 'a1' }] },
            toolUseResult: { answers: { 'Which way?': 'Stay in Design' } } },
    ];
    fs.writeFileSync(file, lines.map((l) => JSON.stringify(l)).join('\n') + '\n');
}

test('a relative transcript path resolves against root', () => {
    const dir = tmp('fankeel-redo-rel-');
    writeStayTranscript(path.join(dir, 's.jsonl'));
    const data = { route: ['design'], moves: [['design', T0, 0], ['build', T0 + 1, 0], ['design', T0 + 2, 0]], transcript: 's.jsonl' };
    assert.deepEqual(redoCount(dir, data), { n: 1, by: 'stays' });
});

test('null and non-object data give null', () => {
    assert.equal(redoCount('/r', null), null);
    assert.equal(redoCount('/r', 'x'), null);
});
