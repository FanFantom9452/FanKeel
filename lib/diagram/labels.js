'use strict';
// Edge labels moved off whatever they cover. scene() tries seven spots along an
// edge (lib/chartroom/geometry/scene.js:10) and, when none is clear, leaves the
// label at 0.5 — which is how a "yes" lands on the node an edge runs past
// (docs/90-agent/todo/station-75.md, init_e4). This pass runs after scene(): a
// label already clear stays, one that is not takes the clear spot nearest the
// middle of its edge, tried every STEP along the whole polyline. Pure: the
// scene it is given is not changed.
const CLEAR = 4; // scene.js LABEL_CLEAR: a label this far from every node and every earlier label
const STEP = 8;

// The pill lib/diagram/verify.js checks and shapes.js:192 draws, centred on `at`.
function pillAt(e, at) {
    const w = e.labelSize.w + 16;
    const h = Math.max(22, e.labelSize.h + 5);
    return { x1: at[0] - w / 2, y1: at[1] - h / 2, x2: at[0] + w / 2, y2: at[1] + h / 2 };
}

const apart = (a, b, gap) => a.x1 >= b.x2 + gap || b.x1 >= a.x2 + gap || a.y1 >= b.y2 + gap || b.y1 >= a.y2 + gap;

// A point every `step` along the polyline, from its first point to its last.
function along(points, step) {
    const out = [];
    let total = 0;
    for (let k = 1; k < points.length; k++) total += Math.hypot(points[k][0] - points[k - 1][0], points[k][1] - points[k - 1][1]);
    if (!(total > 0)) return [points[0]];
    for (let d = 0; d <= total; d += step) {
        let left = d;
        for (let k = 1; k < points.length; k++) {
            const a = points[k - 1];
            const b = points[k];
            const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
            if (len > 0 && len >= left) {
                const t = left / len;
                out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
                break;
            }
            left -= len;
        }
    }
    return out;
}

function placeLabels(sc) {
    const nodes = sc.items.filter((it) => it.type === 'node').map((n) => ({ x1: n.x, y1: n.y, x2: n.x + n.w, y2: n.y + n.h }));
    const placed = [];
    const items = sc.items.map((it) => {
        if (it.type !== 'edge' || !it.label || !it.labelSize || !it.labelAt) return it;
        const clear = (b) => nodes.every((n) => apart(b, n, CLEAR)) && placed.every((p) => apart(b, p, CLEAR));
        let at = it.labelAt;
        if (!clear(pillAt(it, at))) {
            const spots = along(it.points, STEP);
            const middle = spots.length / 2;
            const best = spots.map((p, i) => ({ p, i })).filter((s) => clear(pillAt(it, s.p)))
                .sort((a, b) => Math.abs(a.i - middle) - Math.abs(b.i - middle))[0];
            if (best) at = best.p;
        }
        placed.push(pillAt(it, at));
        return at === it.labelAt ? it : Object.assign({}, it, { labelAt: at });
    });
    return Object.assign({}, sc, { items });
}

module.exports = { placeLabels, CLEAR, STEP };
