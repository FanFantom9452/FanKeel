'use strict';
// 結構圖（ERD）：lib/schema-redline.js parseSnapshot 的 `tables`，一次畫一個 schema
// （docs/90-agent/plans/2026-11-12-todo-batch-design.md §5 第四個 bullet）。每張表是 board 的 `table`
// 形狀，排成欄寬一致的格線：x 對齊讓 A* 的格點少，80 表也在 route.js 的 maxExpand 內排得出來。
// 外鍵從欄位連到它參照的欄位；有任何一條排不出時整張改畫無連線的格線，圖上留一行
// data-block="erd-fallback" 的說明。快照沒有外鍵資訊，外鍵由欄名推得（foreignKeys）。
const board = require('./board.js');
const look = require('./board-look.js');

const VIEW = 'erd';
const GAP_X = 64; // 欄與欄之間：大於兩倍的繞線 margin（12），線走得過
const GAP_Y = 48; // 列與列之間

let sizing = null;
const measureModule = () => sizing || (sizing = import('./chartroom/geometry/measure.js').catch((e) => {
    sizing = null;
    throw e;
}));

const byName = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const keyOf = (t) => t.schema + '.' + t.table;
const line = (o) => JSON.stringify(o) + '\n';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const num = (v) => String(Math.round(v * 100) / 100);

function schemasOf(tables) {
    const set = new Set();
    for (const t of Object.values(tables || {})) if (t && typeof t.schema === 'string') set.add(t.schema);
    return [...set].sort(byName);
}

// `<x>_id` 指向同 schema 裡名為 `<x>`、`<x>s` 或 `<x>es` 且有 `id` 欄的表；推不到就沒有邊，不猜
function foreignKeys(list) {
    const named = new Map(list.map((t) => [t.table, t]));
    const out = [];
    for (const t of list) {
        for (const col of Object.keys(t.columns || {})) {
            const m = /^(.+)_id$/.exec(col);
            if (!m) continue;
            const target = [m[1], m[1] + 's', m[1] + 'es'].map((n) => named.get(n)).find((x) => x && Object.hasOwn(x.columns || {}, 'id'));
            if (target) out.push({ from: t.table, fromCol: col, to: target.table, toCol: 'id' });
        }
    }
    return out;
}

async function renderErd(tables, opts = {}) {
    const schemas = schemasOf(tables);
    if (!schemas.length) return { svg: '', schema: '', schemas, fallback: false, tables: 0 };
    const schema = schemas.includes(opts.schema) ? opts.schema : schemas[0];
    const hot = new Set(Array.isArray(opts.highlight) ? opts.highlight : []);
    // 被改的表排最前，其餘依表名
    const list = Object.values(tables).filter((t) => t && t.schema === schema && typeof t.table === 'string' && t.table !== '')
        .sort((a, b) => (hot.has(keyOf(b)) - hot.has(keyOf(a))) || byName(a.table, b.table));
    const [m, { nodeSize }] = await Promise.all([board.load(), measureModule()]);
    const nodes = list.map((t) => {
        const rec = {
            node: t.table, in: VIEW, label: t.table, shape: 'table',
            columns: Object.entries(t.columns || {}).map(([name, c]) => ({ name, type: String((c && c.type) || '') })),
        };
        if (hot.has(keyOf(t))) Object.assign(rec, { stroke: look.THEME.accent, strokeWidth: 2 });
        return rec;
    });
    // 格線：每列 ceil(√n) 張，欄寬取最寬的表；列高取該列最高的表
    const sizes = nodes.map((r) => nodeSize(Object.assign({ kind: 'node', id: r.node }, r), m.approxMeasure));
    const colW = Math.max(...sizes.map((s) => s.w));
    const per = Math.ceil(Math.sqrt(nodes.length));
    let y = 0;
    for (let i = 0; i < nodes.length; i += per) {
        const row = sizes.slice(i, i + per);
        row.forEach((s, k) => Object.assign(nodes[i + k], { x: k * (colW + GAP_X), y, w: colW, h: s.h }));
        y += Math.max(...row.map((s) => s.h)) + GAP_Y;
    }
    const fks = foreignKeys(list);
    const draw = (withEdges) => {
        const text = line({ chartroom: 1, title: schema, root: VIEW }) + line({ view: VIEW, title: schema })
            + nodes.map((r) => line(r)).join('')
            + (withEdges ? fks.map((f) => line({ edge: 'fk:' + f.from + '.' + f.fromCol, in: VIEW, from: f.from, to: f.to, fromCol: f.fromCol, toCol: f.toCol })).join('') : '');
        return m.scene(m.parse(text), VIEW, m.approxMeasure, typeof opts.maxExpand === 'number' ? { maxExpand: opts.maxExpand } : {});
    };
    const routed = draw(true);
    const fallback = routed.fallbacks.length > 0;
    const sc = fallback ? draw(false) : routed;
    let svg = m.toSVG(sc, look.THEME);
    if (fallback) {
        const note = '外鍵連線排不出來（' + fks.length + ' 條裡有 ' + routed.fallbacks.length + ' 條超過繞線上限），改畫無連線的表格格線。';
        svg = svg.replace(/<\/svg>\n$/, '<text data-block="erd-fallback" x="' + num(sc.bounds.x) + '" y="' + num(sc.bounds.y - 8)
            + '" font-size="12" fill="' + look.THEME.mutedText + '">' + esc(note) + '</text>\n</svg>\n');
    }
    return { svg, schema, schemas, fallback, tables: list.length };
}

module.exports = { schemasOf, renderErd };
