'use strict';
// A loop is an edge that goes back to a step still on the path that led to it.
// Chartroom has `dash` but nothing that says "this is a loop"
// (lib/chartroom/core/fields.js), so a board that returns to an earlier step
// drew the return like any forward edge (docs/90-agent/todo/station-75.md).
// This finds those edges, per view, and draws them dashed in the accent
// colour — unless the author set dash or stroke, which win. Pure: the doc it
// is given is not changed.
const LOOP_STROKE = '#015f98'; // lib/board-look.js THEME.accent

function backEdges(doc) {
    const recs = Object.values(doc.recs);
    const found = new Set();
    for (const view of recs.filter((r) => r.kind === 'view')) {
        const leaving = new Map();
        for (const e of recs) {
            if (e.kind !== 'edge' || e.in !== view.id) continue;
            if (!leaving.has(e.from)) leaving.set(e.from, []);
            leaving.get(e.from).push(e);
        }
        const state = new Map(); // 1: on the current path, 2: done
        const visit = (id) => {
            state.set(id, 1);
            for (const e of leaving.get(id) || []) {
                if (state.get(e.to) === 1) found.add(e.id);
                else if (!state.has(e.to)) visit(e.to);
            }
            state.set(id, 2);
        };
        for (const n of recs) if (n.kind === 'node' && n.in === view.id && !state.has(n.id)) visit(n.id);
    }
    return found;
}

function styleLoops(doc) {
    const back = backEdges(doc);
    if (!back.size) return doc;
    const recs = Object.create(null);
    for (const [id, rec] of Object.entries(doc.recs)) {
        recs[id] = back.has(id) ? Object.assign({}, rec, { dash: rec.dash ?? true, stroke: rec.stroke ?? LOOP_STROKE }) : rec;
    }
    return Object.assign({}, doc, { recs });
}

module.exports = { backEdges, styleLoops, LOOP_STROKE };
