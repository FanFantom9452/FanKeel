'use strict';

// pane-20: what the fankeel Pane draws, as hooks/pane.ts writePane leaves it at
// `<root>/.fankeel/build/pane/<session>.json` (ignored with the rest of `build/`) —
// paneRecord's shape: { v: 1, id, at, cols, rows: [{ block, text }], away }. Read by
// scripts/station.js for `/station/pane/<id>.json`. The mod cannot require this file, so
// the shape is written twice; tests/pane-state.test.js holds the two together.

const fs = require('node:fs');
const path = require('node:path');

const ID = /^[0-9A-Za-z-]+$/;

function paneFile(root, id) {
    return path.join(root, '.fankeel', 'build', 'pane', id + '.json');
}

const isStr = (v) => typeof v === 'string';

function isAway(a) {
    if (a === null) return true;
    return Boolean(a) && typeof a === 'object' && Number.isFinite(a.since)
        && Array.isArray(a.passed) && a.passed.every(isStr)
        && Array.isArray(a.stopped) && a.stopped.every((s) => s && typeof s === 'object' && isStr(s.kind) && isStr(s.command));
}

function isPane(o) {
    return Boolean(o) && typeof o === 'object' && o.v === 1 && isStr(o.id) && Number.isFinite(o.at) && Number.isFinite(o.cols)
        && Array.isArray(o.rows) && o.rows.every((r) => r && typeof r === 'object' && isStr(r.block) && isStr(r.text))
        && isAway(o.away);
}

// ENOENT is "no Pane file yet"; any other read failure is its message, never thrown.
function readPane(root, id) {
    if (!ID.test(String(id))) return { ok: false, reason: 'bad id' };
    let text;
    try {
        text = fs.readFileSync(paneFile(root, id), 'utf8');
    } catch (e) {
        return { ok: false, reason: e && e.code === 'ENOENT' ? 'missing' : String((e && e.message) || e) };
    }
    let o;
    try {
        o = JSON.parse(text);
    } catch (e) {
        return { ok: false, reason: 'unreadable' };
    }
    return isPane(o) && o.id === id ? { ok: true, pane: o } : { ok: false, reason: 'unreadable' };
}

module.exports = { paneFile, isPane, readPane };
