'use strict';
// A conservative text width for lib/chartroom's scene(): the same contract as
// approxMeasure (lib/chartroom/geometry/measure.js:17) — (text, fontSize) →
// {w, h} — but per character class and on the wide side, so a real font set in
// the station's theme (600 weight on the title line) still fits the box nodeSize
// draws around it (docs/90-agent/judgements/2026-11-05-own-diagram-engine.md).
const FONT_SIZE = 14;
const LINE_HEIGHT = 1.4;
const CJK = /[⺀-鿿가-힯豈-﫿＀-￯]/;

function em(ch) {
    if (CJK.test(ch)) return 1;
    if (/[MW@%]/.test(ch)) return 1;
    if (/[mw]/.test(ch)) return 0.9;
    if (/[A-Z]/.test(ch)) return 0.74;
    if (/[0-9]/.test(ch)) return 0.62;
    if (/[a-z]/.test(ch)) return 0.58;
    if (/[\s.,:;'"`!|()[\]{}\-]/.test(ch)) return 0.36;
    return 0.66;
}

function lineWidth(line, fontSize = FONT_SIZE) {
    let w = 0;
    for (const ch of String(line)) w += em(ch) * fontSize;
    return w;
}

function measure(text, fontSize = FONT_SIZE) {
    const lines = String(text).split('\n');
    let w = 0;
    for (const line of lines) w = Math.max(w, lineWidth(line, fontSize));
    return { w, h: lines.length * fontSize * LINE_HEIGHT };
}

module.exports = { measure, lineWidth, FONT_SIZE, LINE_HEIGHT };
