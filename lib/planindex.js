'use strict';

// A split plan's index, read as the 2026-11-12 rules state it
// (docs/90-agent/plans/2026-11-12-todo-batch-design.md §3): no path is owned
// by two groups, a group is at most TASK_CAP tasks and LINE_CAP lines of
// code, and a name one group takes from another is in the index's
// `## 共用介面` table. The 2026-11-11 shape — a `files` column where `owns`
// is now, no `est. lines`, no table — reads the same way. Pure: the caller
// hands in how a group plan is read.

const { parsePlan, EXEMPT, barePath } = require('./plantasks.js');

const TASK_CAP = 3;
const LINE_CAP = 800;

// A table row's cells. `\|` inside a cell is a pipe, not a border.
function cells(line) {
    return line.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/)
        .map((c) => c.trim().replace(/\\\|/g, '|'));
}

// Every table outside a fence, with the `## ` heading it sits under. A plan
// quoting an index table as an example keeps it inside a fence.
function tables(text) {
    const out = [];
    let heading = '';
    let cur = null;
    let fenceLen = 0;
    for (const raw of String(text || '').split(/\r?\n/)) {
        const line = raw.trim();
        const f = /^`{3,}/.exec(line);
        if (f && (!fenceLen || f[0].length >= fenceLen)) { fenceLen = fenceLen ? 0 : f[0].length; cur = null; continue; }
        if (fenceLen) continue;
        if (/^##\s/.test(line)) heading = line.replace(/^##\s+/, '');
        if (!line.startsWith('|')) { cur = null; continue; }
        if (!cur) { cur = { heading, head: cells(line).map((c) => c.toLowerCase()), rows: [] }; out.push(cur); continue; }
        if (/^\|\s*:?-{2,}/.test(line)) continue;
        cur.rows.push(cells(line));
    }
    return out;
}

const ticks = (s) => Array.from(String(s || '').matchAll(/`([^`]+)`/g), (m) => m[1].trim());
// An owns entry is path-shaped: a slash or a file extension, no space.
// `away-10` in a prose owns cell is a TODO name, not a path.
const isPath = (p) => /^[^\s/][^\s]*\/[^\s]*$/.test(p) || /^[^\s/]+\.[a-z]+$/i.test(p);
// A name as both sides of the table write it: a call is its identifier
// (`parseSnapshot(text: string) → …` is `parseSnapshot`), so is a constant
// written with its value (`FLOW_NAMES = ['route', …]` is `FLOW_NAMES`), a
// path drops its line range, anything else is itself.
function nameKey(token) {
    const s = String(token || '').trim();
    const head = /^([A-Za-z_$][\w$.]*)\s*[(=]/.exec(s);
    return head ? head[1] : barePath(s);
}
const col = (head, ...names) => head.findIndex((h) => names.includes(h));

function parseIndex(text) {
    const groups = [];
    const shared = new Set();
    for (const t of tables(text)) {
        const g = col(t.head, 'group');
        const file = col(t.head, 'plan file');
        if (g !== -1 && file !== -1) {
            const owns = col(t.head, 'owns', 'files');
            const est = col(t.head, 'est. lines');
            for (const r of t.rows) {
                const link = /\]\(([^)]+)\)/.exec(r[file] || '');
                groups.push({
                    group: String(r[g] || '').split(/\s+/)[0],
                    plan: link ? link[1] : (ticks(r[file])[0] || ''),
                    owns: owns === -1 ? [] : ticks(r[owns]).map(barePath).filter(isPath),
                    est: est === -1 ? 0 : Number((/\d[\d,]*/.exec(r[est] || '') || ['0'])[0].replace(/,/g, '')),
                });
            }
        } else if (t.heading === '共用介面') {
            const skip = [col(t.head, '產出組'), col(t.head, '使用組')];
            for (const r of t.rows) {
                r.forEach((c, i) => {
                    if (skip.includes(i)) return;
                    if (i === 0) shared.add(nameKey(c.replace(/`/g, '')));
                    for (const tok of ticks(c)) shared.add(nameKey(tok));
                });
            }
        }
    }
    return { groups, shared };
}

// An index: a table with `group` and `plan file` columns, and no task of
// its own.
const isIndex = (text) => !parsePlan(text).tasks.length
    && tables(text).some((t) => t.head.includes('group') && t.head.includes('plan file'));

// Lines inside every fence whose info string is a language — the code a
// plan lands — openers and closers not counted, nested fences closed the
// way `parsePlan` closes them.
function codeLines(text) {
    let n = 0;
    let fenceLen = 0;
    let code = false;
    for (const raw of String(text || '').split(/\r?\n/)) {
        const f = /^(`{3,})(.*)$/.exec(raw.trim());
        if (f && !fenceLen) { fenceLen = f[1].length; code = !EXEMPT.has(f[2].trim().toLowerCase()); continue; }
        if (f && f[1].length >= fenceLen) { fenceLen = 0; continue; }
        if (fenceLen && code) n++;
    }
    return n;
}

// Two owns entries meet when they are one path, or two directories one
// inside the other. A file under another group's directory does not: that
// is how an index carves one file out of a directory a group otherwise owns.
const meets = (a, b) => a === b || (a.endsWith('/') && b.endsWith('/') && (a.startsWith(b) || b.startsWith(a)));

// One line per finding; empty is clean. `read(rel)` is a group plan's text,
// `rel` as the index links it, or null when there is none yet — a group
// whose writer has not finished is not a finding.
function lintIndex(text, read) {
    const { groups, shared } = parseIndex(text);
    const out = [];
    for (let i = 0; i < groups.length; i++) {
        for (let j = i + 1; j < groups.length; j++) {
            for (const a of groups[i].owns) {
                if (groups[j].owns.some((b) => meets(a, b))) out.push(a + ': owned by ' + groups[i].group + ' and ' + groups[j].group);
            }
        }
    }
    const plans = new Map();
    for (const g of groups) {
        const planText = g.plan ? read(g.plan) : null;
        const tasks = planText === null ? null : parsePlan(planText).tasks;
        plans.set(g.group, tasks || []);
        if (tasks && tasks.length > TASK_CAP) out.push('group ' + g.group + ': ' + tasks.length + ' tasks > ' + TASK_CAP);
        const est = Math.max(g.est, planText === null ? 0 : codeLines(planText));
        if (est > LINE_CAP) out.push('group ' + g.group + ': est. ' + est + ' lines > ' + LINE_CAP);
    }
    // The most specific owner: a file one row names inside another row's
    // directory belongs to the row naming the file.
    const ownerOf = (p) => {
        let best = null;
        for (const g of groups) {
            for (const o of g.owns) {
                const hit = p === o || (o.endsWith('/') && p.startsWith(o));
                if (hit && (!best || o.length > best.len)) best = { group: g.group, len: o.length };
            }
        }
        return best && best.group;
    };
    const producer = (name, self) => {
        const g = groups.find((x) => x.group !== self && plans.get(x.group).some((t) => t.produces.some((p) => nameKey(p) === name)));
        return g && g.group;
    };
    for (const g of groups) {
        // A name this group's own tasks produce is its own business, even
        // when another group happens to produce one spelled the same.
        const own = new Set(plans.get(g.group).flatMap((t) => t.produces.map(nameKey)));
        const seen = new Set();
        for (const t of plans.get(g.group)) {
            for (const name of [...t.read.map(barePath), ...t.consumes.map(nameKey)]) {
                if (seen.has(name) || shared.has(name) || own.has(name)) continue;
                const from = ownerOf(name) || producer(name, g.group);
                if (!from || from === g.group) continue;
                seen.add(name);
                out.push('group ' + g.group + ': ' + name + ' from group ' + from + ' is not in 共用介面');
            }
        }
    }
    return out;
}

module.exports = { isIndex, parseIndex, lintIndex, codeLines, TASK_CAP, LINE_CAP };
