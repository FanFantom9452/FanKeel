'use strict';
// The invariants of docs/90-agent/judgements/2026-11-05-own-diagram-engine.md
// (Summary, 推論到 pick §2), checked on what lib/chartroom's scene() returned.
// scene() reports nothing — a label with no clear slot stays at 0.5
// (scene.js:109), a pinned node is never checked against another, a pinned
// child sticking out of its frame does not grow it (layout.js:45) — so each
// broken invariant becomes one {code, id, message} here. I7 (same input, same
// SVG) is a test, not a check.
// The measure is the caller's — lib/board.js passes lib/diagram/measure.js,
// the same one scene() sized the nodes with.

const CODES = ['node-overlap', 'outside-frame', 'edge-through-node', 'label-overlap', 'text-overflow', 'outside-bounds'];
const SLACK = 0.5;
const NODE_GAP = 8; // I1: under layout.js's ROW_GAP and GAP (24), so auto layout passes
const HEAD = 24; // I2: a frame's title row, layout.js:11
const PAD = 24; // I5: nodeSize's width padding, measure.js:46
const VPAD = 16; // I5: nodeSize's height padding, measure.js:47
const BADGE_PAD = 68; // I5: 2 * BADGE_ROOM with `detail`
const ICON_ROOM = 32; // I5: measure.js ICON_ROOM
const FONT_SIZE = 14; // measure.js FONT_SIZE

const boxOf = (it) => ({ x1: it.x, y1: it.y, x2: it.x + it.w, y2: it.y + it.h });
function apart(a, b, gap) {
    return a.x1 >= b.x2 + gap || b.x1 >= a.x2 + gap || a.y1 >= b.y2 + gap || b.y1 >= a.y2 + gap;
}

// The pill shapes.js:192 draws around an edge label, centred on labelAt.
function labelBox(e) {
    const w = e.labelSize.w + 16;
    const h = Math.max(22, e.labelSize.h + 5);
    return { x1: e.labelAt[0] - w / 2, y1: e.labelAt[1] - h / 2, x2: e.labelAt[0] + w / 2, y2: e.labelAt[1] + h / 2 };
}
const labelled = (it) => it.type === 'edge' && it.label && it.labelSize && it.labelAt;

// Liang–Barsky: does the segment p→q pass through b's interior (b shrunk by 1,
// so running along a border or ending on it does not count)?
function crosses(p, q, b) {
    const x1 = b.x1 + 1;
    const y1 = b.y1 + 1;
    const x2 = b.x2 - 1;
    const y2 = b.y2 - 1;
    if (x2 <= x1 || y2 <= y1) return false;
    const dx = q[0] - p[0];
    const dy = q[1] - p[1];
    let t0 = 0;
    let t1 = 1;
    for (const [pp, qq] of [[-dx, p[0] - x1], [dx, x2 - p[0]], [-dy, p[1] - y1], [dy, y2 - p[1]]]) {
        if (pp === 0) {
            if (qq < 0) return false;
            continue;
        }
        const r = qq / pp;
        if (pp < 0) {
            if (r > t1) return false;
            if (r > t0) t0 = r;
        } else {
            if (r < t0) return false;
            if (r < t1) t1 = r;
        }
    }
    return t1 - t0 > 1e-9;
}

function textFits(n, measure) {
    if (n.shape === 'image') return true;
    const size = n.shape === 'text' && typeof n.size === 'number' && n.size > 0 ? n.size : FONT_SIZE;
    const t = measure(n.label, size);
    let w = n.w - (n.detail ? BADGE_PAD : PAD);
    let h = n.h - VPAD - (n.icon ? ICON_ROOM : 0);
    if (n.shape === 'diamond') {
        w = (n.w - PAD) / 2;
        h = (n.h - VPAD) / 2;
    }
    return t.w <= w + SLACK && t.h <= h + SLACK;
}

// bounds grown to hold every edge label's pill: scene's boundsOf (scene.js:120)
// leaves them out, so a label near the edge of a drawing falls off the SVG.
function fitBounds(sc) {
    let { x, y, w, h } = sc.bounds;
    let x2 = x + w;
    let y2 = y + h;
    for (const it of sc.items) {
        if (!labelled(it)) continue;
        const b = labelBox(it);
        x = Math.min(x, b.x1);
        y = Math.min(y, b.y1);
        x2 = Math.max(x2, b.x2);
        y2 = Math.max(y2, b.y2);
    }
    return Object.assign({}, sc, { bounds: { x, y, w: x2 - x, h: y2 - y } });
}

function verifyScene(sc, doc, measure) {
    const out = [];
    const say = (code, id, message) => out.push({ code, id, message });
    const nodes = sc.items.filter((it) => it.type === 'node');
    const frames = new Map(sc.items.filter((it) => it.type === 'frame').map((f) => [f.id, f]));
    const edges = sc.items.filter((it) => it.type === 'edge');

    for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
            if (!apart(boxOf(nodes[i]), boxOf(nodes[j]), NODE_GAP - SLACK)) say('node-overlap', nodes[i].id, `${nodes[i].id} is within ${NODE_GAP} of ${nodes[j].id}`);
        }
    }
    for (const it of sc.items) {
        if (it.type === 'edge') continue;
        const rec = doc.recs[it.id];
        const f = rec && frames.get(rec.frame);
        if (!f) continue;
        const inside = it.x >= f.x - SLACK && it.x + it.w <= f.x + f.w + SLACK && it.y >= f.y + HEAD - SLACK && it.y + it.h <= f.y + f.h + SLACK;
        if (!inside) say('outside-frame', it.id, `${it.id} is not inside frame ${f.id} below its title row`);
    }
    for (const e of edges) {
        const hit = nodes.find((n) => n.id !== e.from && n.id !== e.to && e.points.some((p, k) => k > 0 && crosses(e.points[k - 1], p, boxOf(n))));
        if (hit) say('edge-through-node', e.id, `${e.id} runs through ${hit.id}`);
    }
    const pills = edges.filter(labelled).map((e) => ({ id: e.id, b: labelBox(e) }));
    for (let i = 0; i < pills.length; i++) {
        const onNode = nodes.find((n) => !apart(pills[i].b, boxOf(n), -SLACK));
        const onLabel = pills.slice(0, i).find((q) => !apart(pills[i].b, q.b, -SLACK));
        if (onNode) say('label-overlap', pills[i].id, `the label of ${pills[i].id} covers ${onNode.id}`);
        else if (onLabel) say('label-overlap', pills[i].id, `the label of ${pills[i].id} covers the label of ${onLabel.id}`);
    }
    for (const n of nodes) {
        if (!textFits(n, measure)) say('text-overflow', n.id, `the label of ${n.id} does not fit its ${Math.round(n.w)}×${Math.round(n.h)} box`);
    }
    const B = { x1: sc.bounds.x - SLACK, y1: sc.bounds.y - SLACK, x2: sc.bounds.x + sc.bounds.w + SLACK, y2: sc.bounds.y + sc.bounds.h + SLACK };
    const within = (b) => b.x1 >= B.x1 && b.y1 >= B.y1 && b.x2 <= B.x2 && b.y2 <= B.y2;
    for (const it of sc.items) {
        const boxes = it.type === 'edge'
            ? it.points.map((p) => ({ x1: p[0], y1: p[1], x2: p[0], y2: p[1] })).concat(labelled(it) ? [labelBox(it)] : [])
            : [boxOf(it)];
        if (!boxes.every(within)) say('outside-bounds', it.id, `${it.id} reaches past the drawing's bounds`);
    }
    return out;
}

module.exports = { verifyScene, fitBounds, crosses, CODES };
