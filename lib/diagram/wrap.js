'use strict';
// Node labels broken into lines no wider than MAX before scene() sizes the node,
// so a 300-character label grows a tall node instead of a 2000px-wide one
// (docs/90-agent/judgements/2026-11-05-own-diagram-engine.md, Phase 1).
// Latin breaks at spaces, CJK between any two characters, and one word longer
// than a line is cut by characters. Frames and images keep their labels.
const { lineWidth, FONT_SIZE } = require('./measure.js');

const MAX = 240;
// nodeSize's width padding (lib/chartroom/geometry/measure.js:46): 24, or both
// drill-down badges, 2 * BADGE_ROOM, when the node has `detail`.
const PAD = 24;
const BADGE_PAD = 68;
const GLYPH_PAD = 56; // both sides of the corner glyph board-look draws
const TOKEN = /[⺀-鿿가-힯豈-﫿＀-￯]|\s+|[^\s⺀-鿿가-힯豈-﫿＀-￯]+/g;

function cut(word, max, size) {
    const out = [];
    let piece = '';
    for (const ch of word) {
        if (piece !== '' && lineWidth(piece + ch, size) > max) {
            out.push(piece);
            piece = '';
        }
        piece += ch;
    }
    return { full: out, rest: piece };
}

function wrapLine(line, max, size = FONT_SIZE) {
    if (lineWidth(line, size) <= max) return [line];
    const out = [];
    let cur = '';
    for (const tok of line.match(TOKEN) || []) {
        if (/^\s+$/.test(tok)) {
            if (cur !== '') cur += ' ';
            continue;
        }
        if (lineWidth(cur + tok, size) <= max) {
            cur += tok;
            continue;
        }
        if (cur.trim() !== '') out.push(cur.trimEnd());
        const { full, rest } = cut(tok, max, size);
        out.push(...full);
        cur = rest;
    }
    if (cur.trim() !== '') out.push(cur.trimEnd());
    return out.length ? out : [line];
}

function limitOf(rec, max) {
    if (typeof rec.w !== 'number') return max;
    const pad = rec.detail ? BADGE_PAD : rec.glyph ? GLYPH_PAD : PAD;
    const inner = rec.shape === 'diamond' ? (rec.w - PAD) / 2 : rec.w - pad;
    return Math.min(max, inner);
}

function wrapDoc(doc, max = MAX) {
    const recs = Object.create(null);
    for (const [id, rec] of Object.entries(doc.recs)) {
        if (rec.kind !== 'node' || rec.shape === 'frame' || rec.shape === 'image') {
            recs[id] = rec;
            continue;
        }
        const size = rec.shape === 'text' && typeof rec.size === 'number' && rec.size > 0 ? rec.size : FONT_SIZE;
        const text = typeof rec.label === 'string' ? rec.label : rec.id;
        const rows = text.split('\n').map((l) => wrapLine(l, limitOf(rec, max), size));
        const wrapped = rows.flat().join('\n');
        // titleRows: how many drawn lines the first written line became, so
        // shapes.js draws them all as the title rather than the continuation
        // as a subtitle (judgement 2026-11-10-homelab-diagram-polish-rejudge, item 2).
        recs[id] = wrapped === text ? rec
            : Object.assign({}, rec, { label: wrapped }, rows[0].length > 1 ? { titleRows: rows[0].length } : {});
    }
    return Object.assign({}, doc, { recs });
}

module.exports = { wrapLine, wrapDoc, MAX };
