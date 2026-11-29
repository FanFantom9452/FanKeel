'use strict';

// gate tab §2 (docs/90-agent/plans/2026-10-18-gate-tab-design.md): the report
// a session's current stage waits at its gate with, for the station's gate
// tab. The newest of the stage's handoff file (`handoffPath`, lap included)
// and its group brains' `-g<N>` siblings, parsed by that stage's report
// template in lib/stages.js. A line no rule here recognises is kept in
// `parts.rest` and drawn as report text, never dropped.
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { handoffPath, readGate, NOT_REPORT } = require('./handoff.js');
const suite = require('./suite.js');
const registry = require('./registry.js');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const profile = require('./profile.js');
const schemaRedline = require('./schema-redline.js');
const erd = require('./erd.js');
// gate-report §2-§3: the report drawn server-side for the gate page; `text` stays for 看原稿.
const { reportHtml } = require('./mdhtml.js');

// The gate block is the question, not report text; readGate reads it apart.
const GATE_BLOCK = /`{3}json gate\r?\n[\s\S]*?\r?\n`{3}/g;
const KEY = /^([A-Za-z][A-Za-z ,-]*|白話|要求|做了什麼|為什麼這樣做|驗過・沒驗過|花費|還剩什麼|紀錄)[:：][ \t]*(.*)$/;
const FINDING = /^- (\S+?):(\d+)(?:-\d+)? — (.+)$/;
const PROSE = /^(?!#|- |\||```|fankeel )\S/;
const SHA = /^([0-9a-f]{7,40}) (\S.*)$/;
const CHANGED = /^- (\S+) \+(\d+)\/-(\d+) — (.+)$/;
const ADDED = /^- (\S+) \(new\) — (.+)$/;
const ITEM = /^\s+- (.+)$/;
// plan, verify and audit (ready-1): the report lines their templates in lib/stages.js hold.
const PLAN_HEAD = /^(\S+\.md) — (\d+) tasks?\b/;
const PLAN_TASK = /^(\d+)\. (.+?) — (.+)$/;
const CLAIM = /^- (.+) — (held|did not hold)\s*$/;
const PAIR = /^- (\S+?):(\d+) × (\S+?:\d+) — (.+)$/;
// verify keys its lines `- docs: …`; the dash is not part of the key.
const keyedLine = (stage, line) => (stage === 'verify' ? line.replace(/^- /, '') : line);

// Each stage's `key:` lines as its template spells them, to the name the
// station reads them by.
const KEYS = {
    survey: { 'planned, not built': 'planned', 'not found': 'notFound', unknown: 'unknown', skipped: 'skipped', class: 'class', route: 'route' },
    design: { costliest: 'costliest', 'proves it done': 'proves', 'against the map': 'map', unverified: 'unverified', spec: 'spec' },
    build: { done: 'done', 'docs-check': 'docsCheck', deferred: 'deferred' },
    land: {
        shipped: 'shipped', suite: 'suite', cost: 'cost', open: 'open', '白話': 'plain',
        '要求': 'ask', '做了什麼': 'shipped', '為什麼這樣做': 'why', '驗過・沒驗過': 'checked', '花費': 'cost', '還剩什麼': 'open', '紀錄': 'record',
    },
    plan: { constraints: 'constraints', lint: 'lint', reviewer: 'reviewer' },
    verify: { docs: 'docs', 'fixed here': 'fixed', adversary: 'adversary' },
    audit: { adversary: 'adversary', 'pairs disagree': 'pairs', 'prompt lens': 'promptLens', routed: 'routed', clean: 'clean' },
};
// The lists a stage's parts hold even when its report has none.
const LISTS = { survey: ['findings'], design: ['files'], build: ['files'], land: ['shipped'], plan: ['tasks'], verify: ['claims'], audit: ['findings'] };

// A `| a | b | c |` row's cells, trimmed, or null for any other line.
function cells(line) {
    const m = /^\|(.*)\|\s*$/.exec(line);
    return m ? m[1].split('|').map((c) => c.trim()) : null;
}

function parseReport(stage, text) {
    const parts = { rest: [] };
    for (const k of LISTS[stage] || []) parts[k] = [];
    const keys = KEYS[stage] || {};
    const lines = String(text || '').replace(GATE_BLOCK, '').split(/\r?\n/);
    // A key the report repeats is the stage's own on its last line: a survey
    // quotes the scanner block first, whose `skipped:` is the scanner's.
    const last = new Map();
    lines.forEach((line, i) => {
        const key = KEY.exec(keyedLine(stage, line));
        const name = key ? keys[key[1].trim().toLowerCase()] : undefined;
        if (name) last.set(name, i);
    });
    // The lead line: the first prose line, never a lowercase `key: value` line
    // such as the quoted scanner block's `source: git`.
    const lead = stage === 'survey' ? 'conclusion' : stage === 'design' ? 'approach' : null;
    let list = false;
    for (const [i, line] of lines.entries()) {
        if (!line.trim() || line.trim() === 'then AskUserQuestion') continue;
        const item = list ? ITEM.exec(line) : null;
        if (item) { parts.shipped.push(item[1]); continue; }
        list = false;
        let m;
        if (stage === 'land' && !('sha' in parts) && (m = SHA.exec(line))) {
            parts.sha = m[1];
            parts.subject = m[2];
            continue;
        }
        const key = KEY.exec(keyedLine(stage, line));
        const name = key ? keys[key[1].trim().toLowerCase()] : undefined;
        if (name && last.get(name) === i) {
            if (name === 'shipped') {
                list = true;
                if (key[2]) parts.shipped.push(key[2]);
            } else if (name === 'done') {
                const d = /^(\d+) of (\d+)/.exec(key[2]);
                parts.done = { n: d ? Number(d[1]) : null, m: d ? Number(d[2]) : null, text: key[2] };
            } else {
                parts[name] = key[2];
            }
            continue;
        }
        const head = stage === 'plan' ? PLAN_HEAD.exec(line) : null;
        if (head) {
            parts.planPath = head[1];
            parts.taskCount = Number(head[2]);
            continue;
        }
        const task = stage === 'plan' ? PLAN_TASK.exec(line) : null;
        if (task) {
            parts.tasks.push({ n: Number(task[1]), name: task[2], files: task[3].split(/,\s*/) });
            continue;
        }
        const claim = stage === 'verify' ? CLAIM.exec(line) : null;
        if (claim) {
            parts.claims.push({ what: claim[1], held: claim[2] === 'held' });
            continue;
        }
        const pair = stage === 'audit' ? PAIR.exec(line) : null;
        if (pair) {
            parts.findings.push({ path: pair[1], line: Number(pair[2]), against: pair[3], what: pair[4] });
            continue;
        }
        if ((stage === 'survey' || stage === 'audit') && (m = FINDING.exec(line))) {
            parts.findings.push({ path: m[1], line: Number(m[2]), what: m[3] });
            continue;
        }
        if (stage === 'build' && (m = CHANGED.exec(line))) {
            parts.files.push({ path: m[1], add: Number(m[2]), del: Number(m[3]), isNew: false, what: m[4] });
            continue;
        }
        if (stage === 'build' && (m = ADDED.exec(line))) {
            parts.files.push({ path: m[1], add: null, del: null, isNew: true, what: m[2] });
            continue;
        }
        const row = stage === 'design' ? cells(line) : null;
        if (row && row.length === 3) {
            // The header and the separator are the table's, not a file.
            if (row[0].toLowerCase() === 'file' || row.every((c) => /^:?-+:?$/.test(c))) continue;
            parts.files.push({ path: row[0].replace(/`/g, ''), change: row[1], dispatch: row[2] });
            continue;
        }
        if (lead && !(lead in parts) && !(key && /^[a-z]/.test(key[1])) && PROSE.test(line)) {
            parts[lead] = line;
            continue;
        }
        parts.rest.push(line);
    }
    return parts;
}

// The newest of `plain` and its `-g<N>` siblings by mtime, or null for none.
// build-20: a sibling may carry its plan's stem (`build-g1-<stem>.md`); the
// commit, failure and answer files beside it are not reports.
// Only ENOENT means none; any other error is thrown, `file` set when a stat
// failed, so a report that is there but will not open never reads as absent.
function newest(plain) {
    const dir = path.dirname(plain);
    const name = path.basename(plain);
    const stem = path.basename(plain, '.md').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const group = new RegExp('^' + stem + '-g\\d+(?:-(.+))?\\.md$');
    let names;
    try { names = fs.readdirSync(dir); } catch (e) { if (e.code === 'ENOENT') return null; throw e; }
    let best = null;
    let at = -Infinity;
    for (const n of names) {
        if (n !== name) {
            const g = group.exec(n);
            if (!g || (g[1] && NOT_REPORT.test(g[1]))) continue;
        }
        const file = path.join(dir, n);
        let ms;
        try { ms = fs.statSync(file).mtimeMs; } catch (e) { if (e.code === 'ENOENT') continue; e.file = file; throw e; }
        if (ms > at) { best = file; at = ms; }
    }
    return best;
}

// What the gate tab counts that no template field carries (gate-11,
// docs/90-agent/judgements/2026-10-18-gate-report-fields.md, option C): read out
// of the parsed report's own strings, so the templates in lib/stages.js stay
// inside their 2400-character cap. A copy of `parts` with the additions.
const NONE = /^(none|nothing|無)(?![\w])/i;
const OPENS = '(（[「';
const CLOSES = ')）]」';
// A value's items: split at `；` and `;` always, at `、` only outside brackets
// when `commas`; "none", "nothing", "無" or nothing at all is no items.
function items(text, commas) {
    const s = String(text || '').trim();
    if (!s || NONE.test(s)) return [];
    const out = [];
    let depth = 0;
    let cur = '';
    for (const ch of s) {
        if (OPENS.includes(ch)) depth += 1;
        if (CLOSES.includes(ch)) depth = Math.max(0, depth - 1);
        if (ch === ';' || ch === '；' || (commas && depth === 0 && ch === '、')) {
            if (cur.trim()) out.push(cur.trim());
            cur = '';
            continue;
        }
        cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
}
// The file count a `skipped:` line names: `1528 個檔`, `1528 files`.
const FILES_N = /(\d[\d,]*)\s*個?\s*(?:檔|files?\b)/i;
// The survey lead split at its numbered points, `(1)` or `（1）`: the words before
// the first as the head; fewer than two points is the lead whole, with none.
function pointsOf(lead) {
    const s = String(lead || '');
    const marks = [...s.matchAll(/[(（](\d{1,2})[)）]\s*/g)];
    if (marks.length < 2) return { head: s, points: [] };
    const points = marks.map((m, i) => s.slice(m.index + m[0].length, i + 1 < marks.length ? marks[i + 1].index : undefined).trim());
    return { head: s.slice(0, marks[0].index).trim(), points };
}
// A TODO patrol inside a survey (skills/fankeel-survey/SKILL.md "Every entry,
// one line each"): its `entries: <n> listed, <m> in TODO` line, each entry line's
// disposition — the words after its last colon — counted, and the
// `- do now：…`, `- needs the user：…`, `- waiting on：…` group lines. Null when
// the report has none of it.
const DISPOSITIONS = ['do now', 'needs the user', 'waiting on', 'keep'];
function patrolOf(rest) {
    let listed = null;
    let inTodo = null;
    const counts = { 'do now': 0, 'needs the user': 0, 'waiting on': 0, keep: 0 };
    const groups = [];
    for (const line of rest) {
        const e = /^entries:\s*(\d+)\s+listed(?:,\s*(\d+)\s+in TODO)?/i.exec(line.trim());
        if (e) {
            listed = Number(e[1]);
            inTodo = e[2] ? Number(e[2]) : null;
            continue;
        }
        if (!/^- /.test(line)) continue;
        const g = /^- (do now|needs the user|waiting on)\s*[：:]\s*(.*)$/i.exec(line);
        if (g) {
            groups.push({ name: g[1].toLowerCase(), text: g[2].trim() });
            continue;
        }
        const at = Math.max(line.lastIndexOf('：'), line.lastIndexOf(':'));
        const tail = at >= 0 ? line.slice(at + 1).trim().toLowerCase() : '';
        const d = DISPOSITIONS.find((k) => tail.startsWith(k));
        if (d) counts[d] += 1;
    }
    return listed === null && !Object.values(counts).some(Boolean) ? null : { listed, inTodo, counts, groups };
}
function derive(stage, parts) {
    const out = Object.assign({}, parts);
    if (stage === 'survey') {
        out.lead = pointsOf(parts.conclusion);
        out.unknownList = items(parts.unknown, true);
        out.skippedList = items(parts.skipped, false);
        const n = FILES_N.exec(String(parts.skipped || ''));
        out.skippedFiles = n ? Number(n[1].replace(/,/g, '')) : null;
        out.patrol = patrolOf(parts.rest || []);
    }
    if (stage === 'design') {
        out.provesList = items(parts.proves, false);
        out.unverifiedList = items(parts.unverified, false);
    }
    return out;
}

// The mockup's screenshot beside it — the widest `shot-<width>/render.png`
// scripts/render.js left in the mockup's directory — or null, or `{ unreadable: dir }`
// when the directory is there but cannot be read (only `read` unwraps that).
function shotOf(root, spec) {
    const dir = path.posix.dirname(spec);
    let names = [];
    try { names = fs.readdirSync(path.join(root, dir)); } catch (e) { return e.code === 'ENOENT' ? null : { unreadable: dir }; }
    const widths = names.map((n) => /^shot-(\d+)$/.exec(n)).filter(Boolean).map((m) => Number(m[1])).sort((a, b) => b - a);
    for (const w of widths) {
        const rel = dir + '/shot-' + w + '/render.png';
        if (fs.existsSync(path.join(root, rel))) return { path: rel, href: pathToFileURL(path.join(root, rel)).href };
    }
    return null;
}

// The task's suite record (lib/suite.js), its last run, for land's gate beside
// the report's own `suite:` line. Null with no record, or one that does not parse.
// The files it ran are recorded nowhere: `tree` is the directory it ran in.
function runOf(root, data) {
    const rec = suite.readRecord(root, data);
    if (!rec || rec.unreadable) return null;
    return {
        pass: Number.isFinite(rec.pass) ? rec.pass : null,
        fail: Number.isFinite(rec.fail) ? rec.fail : null,
        ok: rec.ok === true,
        fast: rec.fast === true,
        command: typeof rec.command === 'string' ? rec.command : '',
    };
}

// A plan's own file holds what its report line cannot: each task's dispatch
// line (the model, and why when it is above the floor), the coverage rows the
// plan struck with their reason, and the risks. Null for a plan file that is
// absent, will not open, or lies outside the root.
function planDecisions(root, planPath) {
    if (!planPath) return null;
    const file = path.resolve(root, planPath);
    const inside = path.relative(path.resolve(root), file);
    if (!inside || inside.startsWith('..') || path.isAbsolute(inside)) return null;
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return null; }
    const out = { tasks: [], struck: [], risks: [] };
    let section = '';
    let task = null;
    for (const line of text.split(/\r?\n/)) {
        const h = /^## (.+)$/.exec(line);
        if (h) {
            const t = /^Task (\d+):\s*(.+)$/.exec(h[1].trim());
            task = t ? { n: Number(t[1]), name: t[2].trim(), dispatch: '' } : null;
            if (task) out.tasks.push(task);
            section = task ? 'task' : h[1].trim().toLowerCase();
            continue;
        }
        const d = /^\*\*Dispatch:\*\*\s*(.+)$/.exec(line);
        if (d && task && !task.dispatch) { task.dispatch = d[1].trim(); continue; }
        if (section === 'risks') {
            const r = /^- (.+)$/.exec(line);
            if (r && !NONE.test(r[1])) out.risks.push(r[1].trim());
        }
        if (section === 'coverage') {
            const row = cells(line);
            const why = row && row.length >= 2 ? /^struck\s*[—-]\s*(.+)$/.exec(row[row.length - 1]) : null;
            if (why) out.struck.push({ promise: row[0], why: why[1] });
        }
    }
    return out;
}

// verify §5 (docs/99-archive/2026-11-12-todo-batch-design.md): the commit the task started
// from — the newest one in `tree` committed before `started` — or null when git has none.
function baseOf(tree, data) {
    const started = data && typeof data.started === 'string' ? data.started.replace(/\.\d+Z$/, 'Z') : '';
    if (!started) return null;
    const r = spawnSync('git', ['rev-list', '-1', '--before=' + started, 'HEAD'], { cwd: tree, encoding: 'utf8', windowsHide: true, timeout: 15000 });
    const sha = r.status === 0 ? String(r.stdout || '').trim() : '';
    return /^[0-9a-f]{7,40}$/.test(sha) ? sha : null;
}

// One snapshot column as the redline prints it: `varchar(320) not null default ''`.
const colText = (c) => (c && typeof c === 'object'
    ? String(c.type || '') + (c.nullable === false ? ' not null' : '') + (c.default !== null && c.default !== undefined ? ' default ' + c.default : '')
    : null);

// lib/schema-redline.js `redline`'s items as the gate draws them: one row per table, sorted by
// `<schema>.<table>`, its columns under it. An added table lists every column it has now; a
// dropped one lists none; a column item under an added or dropped table is that table's already.
function rowsOf(red) {
    const rows = new Map();
    const rowFor = (it) => {
        const key = it.schema + '.' + it.table;
        if (!rows.has(key)) rows.set(key, { key, schema: String(it.schema), table: String(it.table), kind: 'mod', cols: [] });
        return rows.get(key);
    };
    for (const [kind, list] of [['add', red.added], ['del', red.removed], ['mod', red.changed]]) {
        for (const it of Array.isArray(list) ? list : []) {
            const row = rowFor(it);
            if (it.kind === 'table') {
                row.kind = kind;
                const t = kind === 'add' && red.tables ? red.tables[row.key] : null;
                row.cols = Object.entries((t && t.columns) || {}).map(([name, c]) => ({ name, kind: 'add', from: null, to: colText(c) }));
                continue;
            }
            if (row.kind !== 'mod') continue;
            row.cols.push({ name: String(it.column || ''), kind, from: colText(it.from), to: colText(it.to) });
        }
    }
    return [...rows.values()].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}

// `parts.redline` and the after-tables the ERD is drawn from, or null when the profile sets no
// `schema.snapshot` — the feature is silent then, and no git runs — or when lib/schema-redline.js
// `redline` answers null (snapshot file absent, or base is not a commit): deliberately silent.
// The profile is the project's (`root`); git runs in the task's checkout (`tree`), where the
// snapshot and migrations change.
function redlineOf(root, tree, data) {
    const values = profile.read(root).values || {};
    const snap = values['schema.snapshot'];
    if (!snap) return null;
    const base = baseOf(tree, data);
    if (!base) return { part: { error: 'nobase', path: String(snap), started: String((data && data.started) || '') }, tables: null };
    let red;
    try { red = schemaRedline.redline(tree, base, values); } catch (e) {
        return { part: { error: 'unreadable', path: String(snap), message: String((e && e.message) || e) }, tables: null };
    }
    if (!red) return null;
    return {
        part: { path: red.path, base: red.base, stale: red.stale === true, staleWhy: red.staleWhy || null, rows: rowsOf(red) },
        tables: red.tables && typeof red.tables === 'object' ? red.tables : null,
    };
}

// `parts.erd`. lib/erd.js `renderErd` is async and `read` is not, so the first read starts the
// layout and answers pending. The result goes beside the report as schema-erd.json, written to a
// .tmp and renamed: the new entry moves the handoff directory's mtime, which lib/station.js
// `focusKey` stats, so the station's held answer ends and the next read carries the SVGs.
const ERD_FILE = 'schema-erd.json';
// Part of the cache key: bump it when the file's shape changes, so a file from before is laid out again.
// near-1: the changed-only layout carries the tables one foreign key away as well (verify-9).
const ERD_LAYOUT = 'near-1';
const inflight = new Map();
// A schema's changed tables and every table one inferred foreign key away from one of them, in
// either direction, as keys of `tables`, beside how many tables the schema has.
function nearOf(tables, highlight, schema) {
    const own = Object.entries(tables).filter(([, t]) => t && t.schema === schema && typeof t.table === 'string' && t.table !== '');
    const mine = new Set(own.map(([k]) => k));
    const lit = new Set(highlight.filter((k) => mine.has(k)).map((k) => tables[k].table));
    const near = new Set(lit);
    for (const f of erd.foreignKeys(own.map(([, t]) => t))) {
        if (lit.has(f.from)) near.add(f.to);
        if (lit.has(f.to)) near.add(f.from);
    }
    return { keys: own.filter(([, t]) => near.has(t.table)).map(([k]) => k), all: own.length };
}
function erdOf(dir, tables, rows) {
    const highlight = rows.map((r) => r.key).filter((k) => Object.hasOwn(tables, k));
    const key = crypto.createHash('sha1').update(JSON.stringify([ERD_LAYOUT, tables, highlight])).digest('hex');
    const file = path.join(dir, ERD_FILE);
    try {
        const held = JSON.parse(fs.readFileSync(file, 'utf8'));
        if (held && held.key === key) return held.error ? { error: held.error } : { open: held.open, schemas: held.schemas };
    } catch (e) { /* none yet, or a torn write: lay it out again */ }
    let names;
    try { names = erd.schemasOf(tables); } catch (e) { return { error: String((e && e.message) || e) }; }
    if (!inflight.has(file)) {
        // The mockup's "only changed tables" toggle: a second layout of a schema's changed tables and
        // their foreign-key neighbours, for a schema where those are some of its tables but not all.
        const only = (schema) => {
            const { keys, all } = nearOf(tables, highlight, schema);
            return keys.length > 0 && keys.length < all
                ? erd.renderErd(Object.fromEntries(keys.map((k) => [k, tables[k]])), { schema, highlight }) : null;
        };
        const job = Promise.all(names.map((schema) => Promise.all([erd.renderErd(tables, { schema, highlight }), only(schema)])))
            .then((got) => {
                const schemas = got.map(([g, o], i) => ({
                    schema: names[i], svg: String((g && g.svg) || ''), only: o ? String(o.svg || '') : null,
                    fallback: Boolean(g && g.fallback === true), tables: Number(g && g.tables) || 0,
                    changed: highlight.filter((k) => k.startsWith(names[i] + '.')).length,
                }));
                const open = (schemas.find((s) => s.changed) || schemas[0] || { schema: null }).schema;
                return { key, open, schemas };
            }, (e) => ({ key, error: String((e && e.message) || e) }))
            .then((out) => {
                const part = file + '.' + process.pid + '.tmp';
                try {
                    fs.writeFileSync(part, JSON.stringify(out));
                    fs.renameSync(part, file);
                } catch (e) { /* the next read lays it out again */ }
            })
            .finally(() => inflight.delete(file));
        inflight.set(file, job);
    }
    return { pending: true, schemas: names };
}
// Every layout `erdOf` has started, finished and written.
function erdSettled() { return Promise.all([...inflight.values()]).then(() => undefined); }

function read(root, data) {
    const stage = data && typeof data.stage === 'string' ? data.stage : '';
    // These seven stages have a gate page; no other stage's handoff is copied into the detail.
    const plain = Object.hasOwn(LISTS, stage) ? handoffPath(root, data, stage) : null;
    if (!plain) return null;
    const rel = (f) => path.relative(root, f).split(path.sep).join('/');
    let file;
    try { file = newest(plain); } catch (e) { return { error: 'unreadable', stage, path: rel(e.file || plain) }; }
    if (!file) return { error: 'none', stage, path: rel(plain) };
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return { error: 'unreadable', stage, path: rel(file) }; }
    const gate = readGate(file);
    const parts = derive(stage, parseReport(stage, text));
    // design §4: the `spec:` mockup is linked when it is a page under .fankeel/build/, with its screenshot when one is there.
    if (stage === 'design') {
        const spec = String(parts.spec || '').replace(/`/g, '').trim();
        parts.mockup = null;
        if (/^\.fankeel\/build\/.+\.html$/.test(spec)) {
            const shot = shotOf(root, spec);
            parts.mockup = { path: spec, href: pathToFileURL(path.join(root, spec)).href, shot: shot && shot.unreadable ? null : shot };
            if (shot && shot.unreadable) parts.mockup.shotUnreadable = shot.unreadable;
        }
    }
    if (stage === 'land') {
        parts.run = runOf(root, data);
        const rec = suite.readRecord(root, data);
        if (rec && rec.unreadable) parts.runUnreadable = rec.unreadable;
    }
    // The build gate's verify count: how often the session went verify → build (judgement row B1); `moves` is the only record of it.
    if (stage === 'build') parts.rounds = registry.returnsTo(data, 'verify', 'build');
    if (stage === 'plan') parts.decisions = planDecisions(root, parts.planPath);
    // verify §5: the schema redline and its ERD; the handoff directory is <checkout>/.fankeel/build/task-<stamp>.
    if (stage === 'verify') {
        const dir = path.dirname(plain);
        const red = redlineOf(root, path.resolve(dir, '..', '..', '..'), data);
        parts.redline = red ? red.part : null;
        // No table changed: the ERD says the task touched no migration instead of laying the snapshot out.
        // A stale snapshot cannot say that, so it lays out as it stands, beside the redline's lag line.
        parts.erd = red && red.tables ? (!red.part.rows.length && !red.part.stale ? { schemas: [] } : erdOf(dir, red.tables, red.part.rows)) : null;
    }
    const drawn = text.trim() ? reportHtml(text) : null;
    // A report that is only its gate block draws ''; null says there is nothing to draw.
    const html = drawn && drawn.html ? drawn.html : null;
    return { stage, path: rel(file), text, gate: gate && !gate.invalid ? gate : null, parts, html, toc: html ? drawn.toc : [] };
}

module.exports = { read, parseReport, derive, erdSettled };
