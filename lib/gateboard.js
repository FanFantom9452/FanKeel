'use strict';

// The board above the report on the gate page (design
// docs/90-agent/plans/2026-11-27-gate-diagram-fix-design.md §4). Every time
// the session's current-stage report is written, hooks/gate-write.js calls
// write(), and `gate.board` beside the report is drawn again from it:
//
//   plan                  the index the report names, one node per group
//   verify, design, ask   where each option goes — lib/gateflow.js flowBoard
//   build, audit          what changed: code, docs, and what was left
//
// Any other stage draws none, and the old gate.board is removed so the gate
// page does not show the last stage's picture under this stage's question.

const fs = require('node:fs');
const path = require('node:path');
const { parseIndex, isIndex } = require('./planindex.js');
const { parseTasks } = require('./plantasks.js');
const { flowBoard } = require('./gateflow.js');

const FILE = 'gate.board';
const ORANGE = '#c2410c';
const GREY = '#94a3b8';
// Rows a zone shows before the rest fold into one 「另 N 條」 node.
const ZONE_CAP = 8;
const LABEL_CAP = 48;
const FLOW = new Set(['verify', 'design', 'ask']);
const CHANGE = new Set(['build', 'audit']);
const BLOCK = /```json gate\r?\n([\s\S]*?)\r?\n```/g;

const J = (o) => JSON.stringify(o);
const clip = (s, n) => {
    const t = String(s || '').replace(/\s+/g, ' ').trim();
    const cap = n || LABEL_CAP;
    return t.length > cap ? t.slice(0, cap - 1) + '…' : t;
};
const readText = (file) => {
    try { return fs.readFileSync(file, 'utf8'); } catch (e) { return null; }
};
const idOf = (s) => String(s).replace(/[^0-9A-Za-z_-]/g, '_');
const titleOf = (text) => ((/^#\s+(.+)$/m.exec(String(text || '')) || [])[1] || '').trim();

// The last `json gate` block, parsed, or null.
function gateOf(report) {
    let last = null;
    for (const m of String(report || '').matchAll(BLOCK)) last = m[1];
    if (last === null) return null;
    try { return JSON.parse(last); } catch (e) { return null; }
}

// ---- plan

// The first `-index.md` path the report names, relative to the checkout
// root; else its first `.md` path, read as a plan of one group.
function planFileOf(report) {
    const text = String(report || '');
    const index = /(?:^|[\s`(])((?:[\w.-]+\/)+[\w.-]+-index\.md)/m.exec(text);
    if (index) return index[1];
    const any = /(?:^|[\s`(])((?:[\w.-]+\/)+[\w.-]+\.md)/m.exec(text);
    return any ? any[1] : null;
}

function groupsOf(root, rel) {
    const file = path.resolve(root, rel);
    const text = readText(file);
    if (text === null) return null;
    const title = titleOf(text).replace(/\s*Implementation Plan.*$/, '');
    if (!isIndex(text)) {
        const tasks = parseTasks(text);
        if (!tasks.length) return null;
        return { title, groups: [{ group: 'P', name: title || path.basename(rel, '.md'), dependsOn: [], tasks }], buildOrder: [] };
    }
    const idx = parseIndex(text);
    const dir = path.dirname(file);
    const groups = idx.groups.map((g) => {
        const plan = g.plan ? readText(path.resolve(dir, g.plan)) : null;
        return { group: g.group, name: g.name || g.group, dependsOn: g.dependsOn || [], tasks: plan === null ? [] : parseTasks(plan), unread: plan === null };
    });
    return { title, groups, buildOrder: idx.buildOrder || [] };
}

// 「等 X」 for a group with dependsOn, 「先做」 for one with none in the
// first batch, 「最後」 for one in the last of two or more batches.
function orderOf(g, buildOrder) {
    const marks = [];
    if (g.dependsOn.length) marks.push('等 ' + g.dependsOn.join('、'));
    else if (buildOrder.length && buildOrder[0].includes(g.group)) marks.push('先做');
    if (buildOrder.length > 1 && buildOrder[buildOrder.length - 1].includes(g.group)) marks.push('最後');
    return marks.join(' · ');
}

const handsOf = (t) => t.dispatch === 'user';

// The overview label is two lines: `name`, then `N 個・mark`. Every node
// carries `detail`, and a node with `detail` gets padW = 2 * BADGE_ROOM (68)
// instead of 24, so it grows 44px (lib/chartroom/geometry/measure.js:71);
// the 11-group plan's widest row of four rendered 835px with `N 個 task・先做`
// and 717px with `N 個・先做`, inside the gate page's 760.
function planBoard(plan) {
    const { groups, buildOrder } = plan;
    const total = groups.reduce((n, g) => n + g.tasks.length, 0);
    const L = [
        J({ chartroom: 1, title: clip('plan 關卡：' + (plan.title ? plan.title + '，' : '') + groups.length + ' 組 ' + total + ' 個 task', 60), root: 'plan' }),
        J({ view: 'plan', title: '拆成哪幾組、誰等誰', dir: 'TB' }),
    ];
    const known = new Set(groups.map((g) => g.group));
    let hands = false;
    for (const g of groups) {
        const mark = orderOf(g, buildOrder);
        const mine = g.tasks.some(handsOf);
        hands = hands || mine;
        const node = { node: 'g-' + idOf(g.group), in: 'plan', label: clip(g.name, 24) + '\n' + (g.unread ? 'plan 檔讀不到' : g.tasks.length + ' 個') + (mark ? '・' + mark : '') + (mine ? ' ●' : ''), detail: 'v-' + idOf(g.group) };
        if (mine) node.stroke = ORANGE;
        L.push(J(node));
    }
    for (const g of groups) {
        for (const dep of g.dependsOn) {
            if (known.has(dep)) L.push(J({ edge: 'd-' + idOf(dep) + '-' + idOf(g.group), in: 'plan', from: 'g-' + idOf(dep), to: 'g-' + idOf(g.group) }));
        }
    }
    if (hands) L.push(J({ node: 'legend', in: 'plan', shape: 'text', label: '● 含你親手做的 task', color: ORANGE }));
    for (const g of groups) {
        const id = idOf(g.group);
        const view = 'v-' + id;
        L.push(J({ view, title: clip(g.name, 48), dir: 'TB' }));
        for (const t of g.tasks) {
            const n = { node: 't-' + id + '-' + t.n, in: view, label: clip('Task ' + t.n + '：' + t.name, 48) + (handsOf(t) ? ' ●' : '') };
            if (handsOf(t)) n.stroke = ORANGE;
            L.push(J(n));
        }
        for (const dep of g.dependsOn) {
            const other = groups.find((o) => o.group === dep);
            const wait = 'w-' + id + '-' + idOf(dep);
            L.push(J({ node: wait, in: view, label: clip('等 ' + (other ? other.name : dep) + '（別組）', 48), stroke: GREY }));
            if (g.tasks.length) L.push(J({ edge: wait + '-e', in: view, from: wait, to: 't-' + id + '-' + g.tasks[0].n, dash: true }));
        }
        if (!g.tasks.length && !g.dependsOn.length) L.push(J({ node: 't-' + id + '-none', in: view, label: g.unread ? 'plan 檔讀不到' : 'plan 檔沒有 task' }));
    }
    return L.join('\n') + '\n';
}

// ---- build, audit

// The file rows at the head of the report: the `- ` bullets before its first
// other line, each split into its paths (`a、b（C 組）— what`).
function changeRows(report) {
    const rows = [];
    let started = false;
    for (const raw of String(report || '').split(/\r?\n/)) {
        const line = raw.trim();
        if (!line) { if (started) break; continue; }
        if (/^#\s/.test(line) && !started) continue;
        if (!/^-\s/.test(line)) break;
        started = true;
        // The dash comes with or without a space before it: 「（C 組）— 」.
        const head = line.replace(/^-\s+/, '').split(/\s*—\s/)[0];
        const tag = (/（([^）]*組)）/.exec(head) || [])[1] || '';
        const paths = head.replace(/（[^）]*）/g, '').split(/[、,，]/)
            .map((p) => p.replace(/`/g, '').trim())
            .filter((p) => p && /[/.]/.test(p) && !/\s/.test(p));
        for (const p of paths) rows.push({ path: p, tag });
    }
    return rows;
}

// What was not done: the sentences of a short `done: N of M` line that say
// so (or a count when none does), and every `deferred:` line.
function leftRows(report) {
    const out = [];
    for (const raw of String(report || '').split(/\r?\n/)) {
        const line = raw.trim();
        const d = /^done:\s*(\d+)\s+of\s+(\d+)\s*(.*)$/.exec(line);
        if (d && Number(d[1]) < Number(d[2])) {
            const said = d[3].split(/[。；;]\s*/).filter((s) => /沒做|未做|not done/i.test(s));
            out.push(...(said.length ? said : [(Number(d[2]) - Number(d[1])) + ' 個 task 沒做完']));
        }
        const f = /^deferred:\s*(.+)$/.exec(line);
        if (f) out.push(f[1]);
    }
    return out;
}

function changeBoard(stage, report) {
    const rows = changeRows(report);
    const row = (r) => '～ ' + r.path + (r.tag ? '（' + r.tag + '）' : '');
    const zones = [
        { id: 'code', label: '程式', rows: rows.filter((r) => !r.path.startsWith('docs/')).map(row), changed: true },
        { id: 'docs', label: '文件與報告', rows: rows.filter((r) => r.path.startsWith('docs/')).map(row), changed: true },
        { id: 'left', label: '沒做或留給 land', rows: leftRows(report), changed: false },
    ];
    const L = [
        J({ chartroom: 1, title: clip(stage + ' 關卡：' + (titleOf(report) || '動了哪裡'), 60), root: 'change' }),
        J({ view: 'change', title: '這次動了哪裡、哪裡沒動', dir: 'TB' }),
    ];
    for (const z of zones) {
        // A frame must carry w and h (lib/chartroom/core/validate.js:24); the
        // layout grows it to fit, and 200 is narrower than two 80px children,
        // so each row stands on its own line.
        L.push(J({ node: z.id, in: 'change', shape: 'frame', label: z.label + '（' + z.rows.length + '）', w: 200, h: 64 }));
        z.rows.slice(0, ZONE_CAP).forEach((text, i) => {
            const n = { node: z.id + '-' + (i + 1), in: 'change', frame: z.id, label: clip(text) };
            if (z.changed) Object.assign(n, { stroke: ORANGE, strokeWidth: 3 });
            L.push(J(n));
        });
        if (z.rows.length > ZONE_CAP) L.push(J({ node: z.id + '-more', in: 'change', frame: z.id, label: '另 ' + (z.rows.length - ZONE_CAP) + ' 條' }));
        if (!z.rows.length) L.push(J({ node: z.id + '-none', in: 'change', frame: z.id, label: '沒有' }));
    }
    return L.join('\n') + '\n';
}

// ---- verify, design, ask

function flowOf(stage, report, prev) {
    const gate = gateOf(report);
    const q = gate && Array.isArray(gate.questions) ? gate.questions[0] : null;
    if (!q || !Array.isArray(q.options)) return null;
    return flowBoard({
        stage,
        prev: prev || null,
        question: String(q.question || ''),
        short: typeof q.short === 'string' ? q.short : undefined,
        options: q.options.map((o) => ({ label: String((o && o.label) || '') })),
    });
}

// The board text for this stage's report, or null when it draws none.
// `opts.root` is the checkout the plan paths are relative to; by default the
// directory three up from `<root>/.fankeel/build/task-<stamp>`.
function boardFor(taskDir, stage, report, opts) {
    const o = opts || {};
    if (stage === 'plan') {
        const root = o.root || (taskDir ? path.resolve(taskDir, '..', '..', '..') : null);
        const rel = planFileOf(report);
        const plan = root && rel ? groupsOf(root, rel) : null;
        return plan && plan.groups.length ? planBoard(plan) : null;
    }
    if (FLOW.has(stage)) return flowOf(stage, report, o.prev);
    if (CHANGE.has(stage)) return changeBoard(stage, report);
    return null;
}

function write(taskDir, stage, report, opts) {
    if (!taskDir) return null;
    const file = path.join(taskDir, FILE);
    const text = boardFor(taskDir, stage, report, opts);
    if (text === null) {
        fs.rmSync(file, { force: true });
        return null;
    }
    fs.mkdirSync(taskDir, { recursive: true });
    fs.writeFileSync(file, text);
    return file;
}

module.exports = { write, boardFor, FILE, ZONE_CAP };
