'use strict';
// The flow board a verify, design or ask gate draws above its report
// (docs/90-agent/plans/2026-11-27-gate-diagram-fix-design.md §4): the stage
// before → this stage, bold → a diamond holding the decision in a few words →
// one line per option. Its one view carries "render":"mermaid", so
// lib/board.js draws it with pele and falls back to its own layout.

// The diamond's cap, the same 20 readGate holds `short` to (lib/handoff.js MAX_SHORT).
const MAX_SHORT = 20;
const RECOMMENDED = /\(Recommended\)/;
const word = (s) => {
    const t = String(s);
    return t ? t[0].toUpperCase() + t.slice(1) : t;
};
const idOf = (stage) => 's-' + String(stage).toLowerCase();

function cut(s) {
    const chars = Array.from(s);
    return chars.length > MAX_SHORT ? chars.slice(0, MAX_SHORT - 1).join('') + '…' : s;
}

// `short` when the gate carries one; else the clause between the last ， and
// the closing ？, or what follows `|` when the stem has no ，; past 20
// characters it is cut to 19 and an ellipsis.
function shortOf(question, short) {
    if (typeof short === 'string' && short.trim()) return short.trim();
    const q = String(question || '').trim();
    const comma = q.lastIndexOf('，');
    let s;
    if (comma >= 0) {
        s = q.slice(comma + 1).replace(/？\s*$/, '');
    } else {
        const bar = q.indexOf('|');
        s = bar >= 0 ? q.slice(bar + 1) : q;
    }
    return cut(s.trim());
}

// Where an option's line goes: `Go to X` and `Back to X` to stage X, `Stay in
// X` back to this stage, a pause to 暫停, wrap-up to 收工; null for anything else.
function targetOf(label, stage) {
    if (/^Stay in /.test(label)) return { id: idOf(stage), label: word(stage) };
    const m = /^(?:Go to|Back to) ([A-Z][a-z]+)/.exec(label);
    if (m) return { id: idOf(m[1]), label: m[1] };
    if (/^(暫停|Pause\b)/i.test(label)) return { id: 'pause', label: '暫停' };
    if (/收工/.test(label)) return { id: 'done', label: '收工' };
    return null;
}

function flowBoard({ stage, prev, question, short, options }) {
    const here = idOf(stage);
    const title = word(stage) + ' 關卡';
    const nodes = [];
    const edges = [];
    const seen = new Set();
    const node = (id, rec) => {
        if (seen.has(id)) return;
        seen.add(id);
        nodes.push(Object.assign({ node: id, in: 'flow' }, rec));
    };
    if (prev && idOf(prev) !== here) {
        node(idOf(prev), { label: word(prev) });
        edges.push({ edge: 'e-prev', in: 'flow', from: idOf(prev), to: here });
    }
    node(here, { label: word(stage), strokeWidth: 3 });
    node('q', { label: shortOf(question, short), shape: 'diamond' });
    edges.push({ edge: 'e-here', in: 'flow', from: here, to: 'q' });
    (Array.isArray(options) ? options : []).forEach((o, j) => {
        const label = String((o && o.label) || '');
        const to = targetOf(label, stage) || { id: 'x' + j, label };
        node(to.id, { label: to.label });
        const e = { edge: 'e-o' + j, in: 'flow', from: 'q', to: to.id, label };
        if (RECOMMENDED.test(label)) e.strokeWidth = 3;
        edges.push(e);
    });
    const head = [{ chartroom: 1, title, root: 'flow' }, { view: 'flow', title, dir: 'TB', render: 'mermaid' }];
    return head.concat(nodes, edges).map((r) => JSON.stringify(r)).join('\n') + '\n';
}

module.exports = { flowBoard, shortOf };
