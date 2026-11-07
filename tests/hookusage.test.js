'use strict';

// lib/hookusage.js: the usage a hook payload carries for one turn, and how it
// folds into an entry's `usage` when the session has no transcript.
const test = require('node:test');
const assert = require('node:assert/strict');
const { fromPayload, addTo } = require('../lib/hookusage.js');

const USAGE = { input_tokens: 100, output_tokens: 50, cache_read_input_tokens: 1000, cache_creation_input_tokens: 200 };

test('fromPayload reads the three payload shapes', () => {
    const flat = fromPayload({ usage: USAGE, model: 'claude-sonnet-5-5', request_id: 'req_1' });
    assert.deepEqual(flat, { id: 'req_1', model: 'claude-sonnet-5-5', usage: USAGE });
    const message = fromPayload({ message: { id: 'msg_1', model: 'claude-sonnet-5-5', usage: USAGE } });
    assert.deepEqual(message, { id: 'msg_1', model: 'claude-sonnet-5-5', usage: USAGE });
    const window = fromPayload({ model: { id: 'claude-opus-5-5', display_name: 'Opus' }, context_window: { current_usage: USAGE } });
    assert.equal(window.model, 'claude-opus-5-5');
    assert.deepEqual(window.usage, USAGE);
    assert.match(window.id, /^[0-9a-f]{40}$/);
});

test('fromPayload gives null for a payload with no tokens or no model', () => {
    assert.equal(fromPayload({}), null);
    assert.equal(fromPayload({ hook_event_name: 'Stop', last_assistant_message: 'hi' }), null);
    assert.equal(fromPayload({ usage: USAGE }), null);
    assert.equal(fromPayload({ usage: { input_tokens: 0, output_tokens: 0 }, model: 'claude-sonnet-5-5' }), null);
    assert.equal(fromPayload(null), null);
});

test('addTo builds the bucket shape costOf reads, and adds a second turn', () => {
    const one = addTo(undefined, { id: 'a', model: 'claude-sonnet-5-5', usage: USAGE });
    assert.deepEqual(one.models['claude-sonnet-5-5'], { input: 100, output: 50, cacheRead: 1000, cacheWrite5m: 200, cacheWrite1h: 0 });
    assert.equal(one.requests, 1);
    assert.equal(one.source, 'hook');
    assert.deepEqual(one.ids, ['a']);
    const two = addTo(one, { id: 'b', model: 'claude-sonnet-5-5', usage: USAGE });
    assert.equal(two.requests, 2);
    assert.equal(two.models['claude-sonnet-5-5'].input, 200);
    assert.deepEqual(two.ids, ['a', 'b']);
    assert.equal(one.models['claude-sonnet-5-5'].input, 100, 'the previous usage is not mutated');
});

test('addTo splits cache writes when the payload does', () => {
    const split = addTo(undefined, { id: 'a', model: 'claude-opus-5-5', usage: { input_tokens: 1, output_tokens: 1, cache_creation: { ephemeral_5m_input_tokens: 7, ephemeral_1h_input_tokens: 9 } } });
    assert.equal(split.models['claude-opus-5-5'].cacheWrite5m, 7);
    assert.equal(split.models['claude-opus-5-5'].cacheWrite1h, 9);
});

test('addTo refuses a turn it already counted and a transcript total', () => {
    const one = addTo(undefined, { id: 'a', model: 'claude-sonnet-5-5', usage: USAGE });
    assert.equal(addTo(one, { id: 'a', model: 'claude-sonnet-5-5', usage: USAGE }), null);
    const fromTranscript = { requests: 3, models: { 'claude-sonnet-5-5': { input: 1, output: 1, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 } }, wakes: 0 };
    assert.equal(addTo(fromTranscript, { id: 'z', model: 'claude-sonnet-5-5', usage: USAGE }), null);
});

test('addTo keeps only the last 50 ids', () => {
    let usage;
    for (let i = 0; i < 60; i++) usage = addTo(usage, { id: 'id' + i, model: 'claude-sonnet-5-5', usage: USAGE });
    assert.equal(usage.ids.length, 50);
    assert.equal(usage.ids[0], 'id10');
    assert.equal(usage.requests, 60);
});
