'use strict';
// scripts/render.js --layout (docs/90-agent/plans/2026-11-03-saas-user-map-design.md §7).
// `collect` runs inside the rendered page — its source goes over DevTools as
// EXPRESSION — and returns plain numbers; `classify` judges them here, so the
// judgement is tested without a browser. Only top-level data-blocks are
// measured: a block's scroll size already includes whatever its children spill.
// A drawn board's nodes (g[data-type="node"]) are measured separately, for `svg`.

// Runs in the page; nothing outside its own body is in scope there.
function collect() {
    const de = document.documentElement;
    const tops = Array.from(document.querySelectorAll('[data-block]'))
        .filter((e) => !(e.parentElement && e.parentElement.closest('[data-block]')));
    return {
        page: { sw: de.scrollWidth, cw: de.clientWidth, vh: window.innerHeight },
        blocks: tops.map((e) => {
            const s = getComputedStyle(e);
            const r = e.getBoundingClientRect();
            const clamp = s.webkitLineClamp;
            return {
                block: e.getAttribute('data-block'),
                sw: e.scrollWidth, cw: e.clientWidth, sh: e.scrollHeight, ch: e.clientHeight,
                ox: s.overflowX, oy: s.overflowY,
                cut: s.textOverflow === 'ellipsis' || (!!clamp && clamp !== 'none'),
                clamp: !!clamp && clamp !== 'none',
                act: Array.from(e.querySelectorAll('[data-action]')).filter((a) => a.getBoundingClientRect().top < window.innerHeight).map((a) => a.getAttribute('data-action')),
                jobs: (e.matches('[data-job]') ? [e] : []).concat(Array.from(e.querySelectorAll('[data-job]'))).map((j) => {
                    const frame = j.closest('[data-kind]');
                    const top = j.getBoundingClientRect().top - (frame ? frame.getBoundingClientRect().top : 0);
                    return { job: j.getAttribute('data-job'), block: j.getAttribute('data-block') || '', below: top >= window.innerHeight };
                }),
                rect: [r.left + window.scrollX, r.top + window.scrollY, r.width, r.height],
            };
        }),
        // Every node of every drawn board (lib/chartroom's svg.js wraps each in
        // <g data-type="node">): its shape's box and each label line's box, in
        // that svg's own units; `sv` says which svg, so two boards are not compared.
        svg: Array.from(document.querySelectorAll('g[data-type="node"]')).map((g) => {
            const s = g.querySelector('.cr-shape');
            const r = s ? s.getBBox() : null;
            return {
                sv: Array.prototype.indexOf.call(document.querySelectorAll('svg'), g.ownerSVGElement),
                id: g.getAttribute('data-id'),
                shape: r ? [r.x, r.y, r.width, r.height] : null,
                texts: Array.from(g.querySelectorAll('text.cr-label')).map((t) => { const b = t.getBBox(); return [b.x, b.y, b.width, b.height]; }),
            };
        }),
    };
}

const EXPRESSION = '(' + collect.toString() + ')()';

// Sub-pixel layout leaves a pixel of rounding between scroll and client sizes.
const SLACK = 1;

function classify(raw) {
    const out = { overflow: [], clipped: [], overlap: [], largest: null, firstScreen: [] };
    if (raw.page.sw > raw.page.cw + SLACK) out.overflow.push('page');
    for (const b of raw.blocks) {
        // An ellipsis only ever marks a cut across; downward, only line-clamp does.
        for (const [axis, over, mode, cut] of [['x', b.sw > b.cw + SLACK, b.ox, b.cut], ['y', b.sh > b.ch + SLACK, b.oy, b.clamp]]) {
            if (!over || mode === 'auto' || mode === 'scroll') continue;
            if (mode === 'visible') out.overflow.push(b.block + ' ' + axis);
            else if (!cut) out.clipped.push(b.block + ' ' + axis);
        }
    }
    const boxes = raw.blocks.filter((b) => b.rect[2] > 0 && b.rect[3] > 0);
    for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
            const a = boxes[i].rect;
            const c = boxes[j].rect;
            const w = Math.min(a[0] + a[2], c[0] + c[2]) - Math.max(a[0], c[0]);
            const h = Math.min(a[1] + a[3], c[1] + c[3]) - Math.max(a[1], c[1]);
            if (w > SLACK && h > SLACK) out.overlap.push(boxes[i].block + '|' + boxes[j].block);
        }
    }
    // The largest top-level block by area, and the data-action controls whose top
    // is inside the first screen: what the spec's 完成標準 reads for each role.
    let most = 0;
    for (const b of boxes) {
        if (b.rect[2] * b.rect[3] > most) { most = b.rect[2] * b.rect[3]; out.largest = b.block; }
        for (const a of b.act || []) out.firstScreen.push(a);
    }
    // A job block is measured against its own data-kind frame, because one mockup page stacks several screens.
    const jobs = raw.blocks.flatMap((b) => b.jobs || []);
    if (jobs.length) out.jobBelow = jobs.filter((j) => j.below && (j.job === 'first' || j.job === 'find')).map((j) => j.job + ':' + j.block);
    // A drawn board, when the page holds one: a label line whose box leaves its
    // node's shape, and two node shapes that cross, within the same svg.
    const nodes = (raw.svg || []).filter((n) => n.shape);
    if (nodes.length) {
        out.svgText = [];
        out.svgOverlap = [];
        for (const n of nodes) {
            const [x, y, w, h] = n.shape;
            const spills = n.texts.some(([tx, ty, tw, th]) => tx < x - SLACK || ty < y - SLACK || tx + tw > x + w + SLACK || ty + th > y + h + SLACK);
            if (spills) out.svgText.push(n.id);
        }
        for (let i = 0; i < nodes.length; i++) {
            for (let j = i + 1; j < nodes.length; j++) {
                if (nodes[i].sv !== nodes[j].sv) continue;
                const a = nodes[i].shape;
                const c = nodes[j].shape;
                const w = Math.min(a[0] + a[2], c[0] + c[2]) - Math.max(a[0], c[0]);
                const h = Math.min(a[1] + a[3], c[1] + c[3]) - Math.max(a[1], c[1]);
                if (w > SLACK && h > SLACK) out.svgOverlap.push(nodes[i].id + '|' + nodes[j].id);
            }
        }
    }
    return out;
}

module.exports = { classify, EXPRESSION };
