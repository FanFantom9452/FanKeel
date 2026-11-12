'use strict';

// docs/90-agent/plans/2026-11-12-todo-batch-design.md §5: which tables and
// columns a task changed, read from a schema snapshot in git and in the
// working tree. The snapshot is JSON Lines, one column per line:
//   {"schema":"public","table":"users","column":"id","type":"bigint","nullable":false,"default":null}
// A header line carrying only a revision is skipped. Nothing here opens a
// database connection: the snapshot is the only source.

const fs = require('node:fs');
const path = require('node:path');
const { git } = require('./blame.js');

const isName = (v) => typeof v === 'string' && v.length > 0;
const has = Object.hasOwn;

function parseSnapshot(text) {
    const tables = {};
    let bad = 0;
    for (const raw of String(text || '').split('\n')) {
        const line = raw.trim();
        if (!line) continue;
        let row;
        try {
            row = JSON.parse(line);
        } catch (e) {
            bad++;
            continue;
        }
        if (!row || typeof row !== 'object' || Array.isArray(row)) { bad++; continue; }
        if (row.revision !== undefined && row.table === undefined) continue;
        if (!isName(row.schema) || !isName(row.table) || !isName(row.column)
            || typeof row.type !== 'string' || typeof row.nullable !== 'boolean') { bad++; continue; }
        const key = row.schema + '.' + row.table;
        const t = tables[key] || (tables[key] = { schema: row.schema, table: row.table, columns: {} });
        // defineProperty, not assignment: a column named __proto__ would
        // otherwise replace the prototype instead of becoming a key.
        Object.defineProperty(t.columns, row.column, {
            value: {
                type: row.type,
                nullable: row.nullable,
                default: row.default === undefined || row.default === null ? null : String(row.default),
            },
            enumerable: true, writable: true, configurable: true,
        });
    }
    return { tables, bad };
}

const sameColumn = (x, y) => x.type === y.type && x.nullable === y.nullable && x.default === y.default;

function diffSnapshots(before, after) {
    const was = (before && before.tables) || {};
    const now = (after && after.tables) || {};
    const added = [];
    const removed = [];
    const changed = [];
    for (const key of Object.keys(now).sort()) {
        const t = now[key];
        if (!has(was, key)) { added.push({ kind: 'table', schema: t.schema, table: t.table, to: t.columns }); continue; }
        const old = was[key].columns;
        const at = (column) => ({ kind: 'column', schema: t.schema, table: t.table, column });
        for (const col of Object.keys(t.columns).sort()) {
            if (!has(old, col)) added.push({ ...at(col), to: t.columns[col] });
            else if (!sameColumn(old[col], t.columns[col])) changed.push({ ...at(col), from: old[col], to: t.columns[col] });
        }
        for (const col of Object.keys(old).sort()) {
            if (!has(t.columns, col)) removed.push({ ...at(col), from: old[col] });
        }
    }
    for (const key of Object.keys(was).sort()) {
        if (!has(now, key)) removed.push({ kind: 'table', schema: was[key].schema, table: was[key].table, from: was[key].columns });
    }
    const order = (a, b) => (a.schema + '.' + a.table).localeCompare(b.schema + '.' + b.table)
        || (a.kind === 'table' ? -1 : b.kind === 'table' ? 1 : a.column.localeCompare(b.column));
    return { added: added.sort(order), removed: removed.sort(order), changed: changed.sort(order) };
}

// The latest commit time, in seconds, that touched `rel`; null when none did.
function lastCommit(root, rel) {
    const out = git(root, ['log', '-1', '--format=%ct', '--', rel]);
    const n = out ? Number(out.trim()) : NaN;
    return Number.isFinite(n) && n > 0 ? n : null;
}

const day = (sec) => new Date(sec * 1000).toISOString().slice(0, 10);

// 落後: the migration directory moved after the snapshot was last committed.
// A side with no commit at all is not evidence either way.
function staleness(root, rel, migrations) {
    const snap = lastCommit(root, rel);
    const mig = lastCommit(root, migrations);
    if (snap === null || mig === null || mig <= snap) return { stale: false, staleWhy: null };
    // Fields, not a sentence: the station words it in the reader's language (det.srStaleWhy).
    return { stale: true, staleWhy: { migrations, migrated: day(mig), snapped: day(snap) } };
}

function redline(root, base, values) {
    const rel = values && values['schema.snapshot'];
    if (!rel) return null;
    let now;
    try {
        now = fs.readFileSync(path.join(root, rel), 'utf8');
    } catch (e) {
        if (e.code === 'ENOENT') return null;
        throw e;
    }
    if (!git(root, ['rev-parse', '--verify', '-q', base + '^{commit}'])) return null;
    const then = git(root, ['show', base + ':' + rel]);
    // git() answers null for a failed show as well as an absent path (its
    // 8 MB output cap); only a path absent at base may read as empty.
    if (then === null && git(root, ['cat-file', '-e', base + ':' + rel]) !== null) return null;
    const after = parseSnapshot(now);
    const d = diffSnapshots(parseSnapshot(then || ''), after);
    const s = staleness(root, rel, values['schema.migrations'] || 'migrations');
    return { path: rel, base, added: d.added, removed: d.removed, changed: d.changed, stale: s.stale, staleWhy: s.staleWhy, tables: after.tables };
}

module.exports = { parseSnapshot, diffSnapshots, redline };
