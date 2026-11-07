'use strict';
// Four reading directions on a layout that knows two. Chartroom lays a view
// out LR or TB (lib/chartroom/geometry/layout.js:101) and its fields refuse
// any other `dir` (lib/chartroom/core/fields.js DIRS); lib/chartroom/ does
// not change. A view that reads right to left or bottom to top says
// `flip: true` beside its `dir` — or `dir: "RL"`/`"BT"` written by hand,
// which `normalize` turns into that form before Chartroom validates it — and
// is laid out as LR or TB, then mirrored on one axis.
//
// Coordinates stored in the board are the drawing's own, as the station's
// editor writes them, so `toLayout` mirrors them into the layout's space
// before Chartroom reads them and `flipScene` mirrors the scene back. A node
// in a frame is placed relative to its frame, so it mirrors across the
// frame's own width, and only when that frame has one.

const BASE = { LR: 'LR', RL: 'LR', TB: 'TB', BT: 'TB' };
const DIRS = Object.keys(BASE);
const num = (v) => typeof v === 'number' && Number.isFinite(v);

function directionOf(view) {
    const d = view && view.dir;
    if (d === 'RL' || d === 'BT') return d;
    const base = d === 'TB' ? 'TB' : 'LR';
    if (!view || view.flip !== true) return base;
    return base === 'LR' ? 'RL' : 'BT';
}

const axisOf = (view) => ({ RL: 'x', BT: 'y' })[directionOf(view)] || null;

// What a view's record takes for one direction, or null for no direction.
function fieldsFor(dir) {
    if (!Object.hasOwn(BASE, dir)) return null;
    return { dir: BASE[dir], flip: dir === 'RL' || dir === 'BT' };
}

function normalize(doc) {
    let recs = null;
    for (const [id, rec] of Object.entries(doc.recs)) {
        if (rec.kind !== 'view' || (rec.dir !== 'RL' && rec.dir !== 'BT')) continue;
        if (!recs) recs = Object.assign(Object.create(null), doc.recs);
        recs[id] = Object.assign({}, rec, fieldsFor(rec.dir));
    }
    return recs ? Object.assign({}, doc, { recs }) : doc;
}

const keysOf = (axis) => (axis === 'x' ? { p: 'x', s: 'w', k: 0 } : { p: 'y', s: 'h', k: 1 });
const point = (k) => (q) => { const c = q.slice(); c[k] = -c[k]; return c; };

function toLayout(doc, viewId) {
    const axis = axisOf(doc.recs[viewId]);
    if (!axis) return doc;
    const { p, s, k } = keysOf(axis);
    const recs = Object.create(null);
    for (const [id, rec] of Object.entries(doc.recs)) {
        recs[id] = rec;
        if (rec.in !== viewId) continue;
        if (rec.kind === 'node' && num(rec[p]) && num(rec[s])) {
            const frame = rec.frame ? doc.recs[rec.frame] : null;
            if (!frame) recs[id] = Object.assign({}, rec, { [p]: -rec[p] - rec[s] });
            else if (num(frame[s])) recs[id] = Object.assign({}, rec, { [p]: frame[s] - rec[s] - rec[p] });
        } else if (rec.kind === 'edge' && Array.isArray(rec.points)) {
            recs[id] = Object.assign({}, rec, { points: rec.points.map(point(k)) });
        }
    }
    return Object.assign({}, doc, { recs });
}

// A stroke's path holds absolute M/L/Q/C pairs only (fields.js STROKE_LIMITS),
// so every other number is the mirrored coordinate.
function flipPath(d, k) {
    let i = 0;
    return d.replace(/-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/g, (n) => (i++ % 2 === k ? String(-Number(n)) : n));
}

function flipScene(sc, axis) {
    if (!axis) return sc;
    const { p, s, k } = keysOf(axis);
    const box = (b) => Object.assign({}, b, { [p]: -b[p] - b[s] });
    const pt = point(k);
    const items = sc.items.map((it) => (it.type === 'edge'
        ? Object.assign({}, it, { points: it.points.map(pt), labelAt: it.labelAt ? pt(it.labelAt) : it.labelAt })
        : box(it)));
    const boxes = sc.boxes instanceof Map ? new Map([...sc.boxes].map(([id, b]) => [id, box(b)])) : sc.boxes;
    const strokes = (sc.strokes || []).map((st) => Object.assign({}, st, { d: flipPath(st.d, k) }));
    return Object.assign({}, sc, { items, boxes, strokes, bounds: box(sc.bounds) });
}

module.exports = { DIRS, directionOf, axisOf, fieldsFor, normalize, toLayout, flipScene, flipPath };
