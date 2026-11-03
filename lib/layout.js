'use strict';
// scripts/render.js --layout (docs/90-agent/plans/2026-11-03-saas-user-map-design.md §7).
// `collect` runs inside the rendered page — its source goes over DevTools as
// EXPRESSION — and returns plain numbers; `classify` judges them here, so the
// judgement is tested without a browser. Only top-level data-blocks are
// measured: a block's scroll size already includes whatever its children spill.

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
                rect: [r.left + window.scrollX, r.top + window.scrollY, r.width, r.height],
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
    return out;
}

module.exports = { classify, EXPRESSION };
