'use strict';

// A split plan's index, read as the 2026-11-12 rules state it
// (docs/99-archive/2026-11-12-todo-batch-design.md §3): no path is owned
// by two groups, a group is at most TASK_CAP tasks and LINE_CAP lines of
// code, and a name one group takes from another is in the index's
// `## 共用介面` table. The 2026-11-11 shape — a `files` column where `owns`
// is now, no `est. lines`, no table — reads the same way.
// Since 2026-11-27 (gate-diagram-fix §2) each group also carries its whole
// `name` and `dependsOn`, and the index its `buildOrder`, for lib/gateboard.js.
// Pure: the caller hands in how a group plan is read.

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

// A `depends on` cell's group codes. An older index explains a wait in the
// same cell — inside parentheses, or with a backticked path — so those are
// dropped first; what is left splits on commas, 、 and spaces, and only a
// code-shaped word (`A`, `E1`) counts. `none`, `—` and an empty cell are [].
const PARENS = /（[^）]*）|\([^)]*\)/g;
function dependsOf(cell) {
    return String(cell || '')
        .replace(/`[^`]*`/g, ' ')
        .replace(PARENS, ' ')
        .split(/[\s,，、;；]+/)
        .filter((t) => /^[A-Z][A-Z0-9]*$/.test(t));
}

// A segment's groups up to the word saying it waits: `D 等 A` and
// `C after A` are the batch [D] and [C], not [D, A]. Parenthesised text is
// dropped first, so `B (after A), E (after D) and H` is [B, E, H]; a group
// code written only inside parentheses is therefore not placed.
const WAITS = /等|\bwaits?\s+(?:for|on)\b|\bafter\b/i;

// The `build order:` line outside a fence, as batches in order: `;` or `；`
// ends one, a group already placed is not placed again, and only the codes
// the groups table has count (`A, C, D at once; then B; I last` is
// [[A, C, D], [B], [I]]). No line is [].
function buildOrderOf(text, codes) {
    const known = new Set(codes);
    let line = null;
    let fenceLen = 0;
    for (const raw of String(text || '').split(/\r?\n/)) {
        const l = raw.trim();
        const f = /^`{3,}/.exec(l);
        if (f && (!fenceLen || f[0].length >= fenceLen)) { fenceLen = fenceLen ? 0 : f[0].length; continue; }
        if (fenceLen) continue;
        const m = /^build order:\s*(.*)$/i.exec(l);
        if (m) { line = m[1]; break; }
    }
    if (line === null) return [];
    const placed = new Set();
    const out = [];
    for (const seg of line.split(/[;；]/)) {
        const head = seg.replace(PARENS, ' ').split(WAITS)[0];
        const batch = (head.match(/[A-Z][A-Z0-9]*/g) || []).filter((c) => known.has(c) && !placed.has(c));
        for (const c of batch) placed.add(c);
        if (batch.length) out.push(batch);
    }
    return out;
}

function parseIndex(text) {
    const groups = [];
    const shared = new Set();
    for (const t of tables(text)) {
        const g = col(t.head, 'group');
        const file = col(t.head, 'plan file');
        if (g !== -1 && file !== -1) {
            const owns = col(t.head, 'owns', 'files');
            const est = col(t.head, 'est. lines');
            const dep = col(t.head, 'depends on');
            for (const r of t.rows) {
                const link = /\]\(([^)]+)\)/.exec(r[file] || '');
                const name = String(r[g] || '').trim();
                groups.push({
                    group: name.split(/\s+/)[0],
                    name,
                    plan: link ? link[1] : (ticks(r[file])[0] || ''),
                    owns: owns === -1 ? [] : ticks(r[owns]).map(barePath).filter(isPath),
                    est: est === -1 ? 0 : Number((/\d[\d,]*/.exec(r[est] || '') || ['0'])[0].replace(/,/g, '')),
                    dependsOn: dep === -1 ? [] : dependsOf(r[dep]),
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
    return { groups, shared, buildOrder: buildOrderOf(text, groups.map((x) => x.group)) };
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

// build-21 (task-20261119T031644): commands a hook stops mid-build. push,
// merge, delete and launch are near copies of lib/guard.js HARD_STOPS (asked
// while pre-answered, refused after the handover), copied rather than
// required so this file stays pure; stash and station are that build's own
// incidents. Only command fences are read, quoted text and heredoc bodies
// masked; a `**Dispatch:** user` task is run by a person who can answer the
// prompt.
const GIT_OPTS = String.raw`(?:\s+(?:-[Cc]\s+\S+|--(?:git-dir|work-tree|namespace)\s+\S+|--?\S+))*`;
const GIT = String.raw`\bgit(?:\.exe)?` + GIT_OPTS + String.raw`\s+`;
const BLOCKED = [
    { kind: 'push', re: new RegExp(GIT + String.raw`push\b`, 'i'), says: 'git push asks while pre-answered and is refused after the handover (lib/guard.js)' },
    { kind: 'merge', re: new RegExp(GIT + String.raw`merge(?![\w-])|\bland\.js\b[^\n]*\bmerge\b|\bgh\s+pr\s+merge\b`, 'i'), says: 'a merge is land\'s, and asks or is refused before it (lib/guard.js)' },
    { kind: 'stash', re: new RegExp(GIT + String.raw`stash\b`, 'i'), says: 'the controller of a controlled stage is refused a write, and dropping a stash is a delete (lib/guard.js)' },
    { kind: 'delete', re: new RegExp(String.raw`(?<![\w-])(?:rm|rmdir|del|Remove-Item)\b|` + GIT + String.raw`(?:reset\b[^\n;|&]*--hard\b|branch\s+(?:-[a-zA-Z]*[dD]\b|--delete\b)|clean\b|checkout\b[^\n;|&]*\s(?:--|\.)(?=\s|$)|restore\b(?![^\n;|&]*--staged\b)|stash\s+(?:drop|clear)\b|worktree\s+remove\b[^\n;|&]*\s(?:-f|--force)\b)|\bland\.js\b[^\n]*\bclean\b`, 'i'), says: 'deleting files or dropping uncommitted work asks while pre-answered and is refused after the handover (lib/guard.js)' },
    { kind: 'launch', re: /\bStart-Process\b|\bInvoke-Item\b|\bxdg-open\b|\bopen\s+-a\b|(?:^|[;&|(]\s*)start\s/i, says: 'launching a program asks while pre-answered (lib/guard.js HARD_STOPS launch)' },
    { kind: 'station', re: /\bnode\b[^\n;|&]*\bstation\.js\s+(?:serve|start)\b(?![^\n;|&]*--help)/i, says: 'a read-only reviewer cannot start a station, so it shoots an old one (task-20261119T031644 render-b4-1.txt)' },
];
const COMMAND_FENCES = new Set(['', 'sh', 'bash', 'shell', 'console', 'powershell', 'pwsh']);
const ANSWER = /^\s*(?:[-*]\s+)?\*\*Blocked:\*\*\s*([a-z]+)\s+—\s+(?:script\s+`[^`]+`|role\s+\S+|land\b)/;

// A fence's lines with heredoc bodies and quoted text (across lines) turned
// to spaces, quotes and newlines kept so a line still maps to its original.
// An apostrophe inside a word opens no quote.
function maskFence(lines) {
    let term = null;
    const kept = lines.map((l) => {
        if (term) { if (l.trim() === term) term = null; return ' '.repeat(l.length); }
        const h = /(?<!<)<<-?\s*(['"]?)([\w-]+)\1/.exec(l);
        if (h) term = h[2];
        return l;
    });
    return kept.join('\n')
        .replace(/"[^"]*"|(?<!\w)'[^']*'/g, (m) => m[0] + m.slice(1, -1).replace(/[^\n]/g, ' ') + m[m.length - 1])
        .split('\n');
}

// One entry per task and kind: the first command line of that kind in the
// task's command fences that no `**Blocked:** <kind> — …` line answers.
// parsePlan drops `lines`; `body` is the same text.
function blockedSteps(tasks) {
    const out = [];
    for (const t of tasks || []) {
        if (t.dispatch === 'user') continue;
        const answered = new Set();
        const fences = [];
        let fenceLen = 0;
        let cur = null;
        for (const raw of (t.body || '').split('\n')) {
            const line = raw.trim();
            const f = /^(`{3,})(.*)$/.exec(line);
            if (f && !fenceLen) {
                fenceLen = f[1].length;
                cur = { command: COMMAND_FENCES.has(f[2].trim().toLowerCase().split(/[\s{:,]/)[0]), lines: [] };
                fences.push(cur);
                continue;
            }
            if (f && f[1].length >= fenceLen) { fenceLen = 0; continue; }
            if (fenceLen) { cur.lines.push(line); continue; }
            const a = ANSWER.exec(raw);
            if (a) answered.add(a[1]);
        }
        const found = new Map();
        for (const fence of fences) {
            if (!fence.command) continue;
            maskFence(fence.lines).forEach((m, i) => {
                for (const b of BLOCKED) {
                    if (b.re.test(m) && !found.has(b.kind)) found.set(b.kind, { n: t.n, kind: b.kind, command: fence.lines[i].slice(0, 80), says: b.says });
                }
            });
        }
        for (const [kind, f] of found) if (!answered.has(kind)) out.push(f);
    }
    return out;
}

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
    // A wait on a group the table does not have: a typo, or a row cut away.
    const codes = new Set(groups.map((x) => x.group));
    for (const g of groups) {
        for (const d of g.dependsOn) {
            if (!codes.has(d)) out.push('group ' + g.group + ' depends on unknown ' + d);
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
    for (const g of groups) {
        for (const b of blockedSteps(plans.get(g.group))) {
            out.push('group ' + g.group + ': Task ' + b.n + ' runs `' + b.command + '` — ' + b.says
                + '; add `**Blocked:** ' + b.kind + ' — script <path> | role <agent> | land`');
        }
    }
    return out;
}

module.exports = { isIndex, parseIndex, lintIndex, codeLines, blockedSteps, TASK_CAP, LINE_CAP };
