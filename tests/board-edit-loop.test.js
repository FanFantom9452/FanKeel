'use strict';

// station-75: a loop is one toggle on the add-edge tool, written as dash:true.

const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('../assets/station/board-edit.js');

const S = { id: 'bbbbbbbb-2222-4222-8222-222222222222', boards: [{ name: 'flow', updated: 1 }] };
const SEEDED = (editable) => B._seed(S.id, 'flow', { svg: '<svg xmlns="http://www.w3.org/2000/svg"></svg>', check: { ok: true, problems: [] }, changes: [], editable });

test('an edge is a plain arrow unless the loop flag is set', () => {
    const base = { id: 'e9', view: 'v', from: 'a', to: 'b' };
    assert.deepEqual(B.opFor('add-edge', base).ops[0].rec, { edge: 'e9', in: 'v', from: 'a', to: 'b', arrow: 'end' });
    assert.deepEqual(B.opFor('add-edge', Object.assign({ loop: true }, base)).ops[0].rec, { edge: 'e9', in: 'v', from: 'a', to: 'b', arrow: 'end', dash: true });
    assert.equal(B.opFor('add-edge', Object.assign({ loop: false }, base)).ops[0].rec.dash, undefined);
});

test('the pane has a loop toggle, off, and disabled outside a gate', () => {
    SEEDED(true);
    assert.match(B.paneHtml(S), /data-bd-loop=""[^>]*aria-pressed="false"/);
    SEEDED(false);
    assert.match(B.paneHtml(S), /data-bd-loop=""[^>]*disabled/);
});

test('the loop strings are in the English table', () => {
    for (const k of ['bd.loop', 'bd.loopT', 'bd.tAddLoop']) assert.ok(B.EN[k], k);
});

test('the pane has a direction select showing the board\'s own, disabled outside a gate', () => {
    B._seed(S.id, 'flow', { svg: '<svg xmlns="http://www.w3.org/2000/svg"></svg>', check: { ok: true, problems: [] }, changes: [], editable: true, root: 'v', dir: 'BT' });
    const html = B.paneHtml(S);
    for (const d of ['LR', 'RL', 'TB', 'BT']) assert.match(html, new RegExp('<option value="' + d + '"'));
    assert.match(html, /<option value="BT" selected/);
    SEEDED(false);
    assert.match(B.paneHtml(S), /data-bd-dir=""[^>]*disabled/);
});

test('a direction is one set on the view: dir as Chartroom takes it, flip for the reverse', () => {
    assert.deepEqual(B.opFor('dir', { id: 'v', dir: 'RL' }), { ops: [{ op: 'set', id: 'v', f: { dir: 'LR', flip: true } }] });
    assert.deepEqual(B.opFor('dir', { id: 'v', dir: 'TB' }), { ops: [{ op: 'set', id: 'v', f: { dir: 'TB', flip: false } }] });
    assert.equal(B.opFor('dir', { id: 'v', dir: 'up' }), null);
});

test('the direction strings are in the English table', () => {
    for (const k of ['bd.dir', 'bd.dLR', 'bd.dRL', 'bd.dTB', 'bd.dBT', 'bd.tDir']) assert.ok(B.EN[k], k);
});
