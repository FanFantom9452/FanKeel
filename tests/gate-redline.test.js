'use strict';
// verify gate §5 (docs/90-agent/plans/2026-11-12-todo-batch-design.md): lib/gatereport.js adds
// `parts.redline` and `parts.erd` at verify. lib/schema-redline.js and lib/erd.js are stubbed through the shapes
// the plan index's 共用介面 table gives, so this file tests only the gate's half.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const tmp = require('./tmp.js');
const profile = require('../lib/profile.js');

const LIB = path.join(__dirname, '..', 'lib');
const calls = { redline: [], erd: [], erdTables: [] };
let REDLINE = null;
let THROW = null;
function stub(name, exports) {
    const file = require.resolve(path.join(LIB, name));
    require.cache[file] = { id: file, filename: file, loaded: true, exports, children: [], paths: [] };
}
stub('schema-redline.js', {
    redline(root, base, values) {
        calls.redline.push({ root, base, values });
        if (THROW) throw THROW;
        return REDLINE;
    },
});
stub('erd.js', {
    schemasOf: (tables) => [...new Set(Object.values(tables).map((t) => t.schema))].sort(),
    // lib/erd.js foreignKeys reads keys off `<x>_id` columns; for TABLES the one key is reminders.user_id -> users.
    foreignKeys: (list) => (list.some((t) => t.table === 'reminders') && list.some((t) => t.table === 'users')
        ? [{ from: 'reminders', fromCol: 'user_id', to: 'users', toCol: 'id' }] : []),
    async renderErd(tables, opts) {
        calls.erd.push(opts);
        calls.erdTables.push(Object.keys(tables).sort());
        const mine = Object.values(tables).filter((t) => t.schema === opts.schema);
        return { svg: '<svg data-schema="' + opts.schema + '"></svg>', schema: opts.schema, schemas: ['public', 'rpg'], fallback: opts.schema === 'rpg', tables: mine.length };
    },
});
const { read, erdSettled } = require('../lib/gatereport.js');

const STARTED = '2026-09-11T10:00:00.000Z';
const TASK = '.fankeel/build/task-20260911T100000';
const DATA = { stage: 'verify', started: STARTED, moves: [['verify', 1]] };
const col = (type, nullable, def) => ({ type, nullable, default: def === undefined ? null : def });
const TABLES = {
    'public.users': { schema: 'public', table: 'users', columns: { id: col('bigint', false), email: col('varchar(320)', false) } },
    'public.reminders': { schema: 'public', table: 'reminders', columns: { id: col('uuid', false), user_id: col('bigint', false), remind_at: col('timestamptz', false) } },
    'rpg.items': { schema: 'rpg', table: 'items', columns: { id: col('uuid', false) } },
};
// §5's test bullet: one column changed, one table added.
const FIXTURE = {
    path: 'db/schema.jsonl', base: '', stale: false, staleWhy: null, tables: TABLES,
    added: [{ kind: 'table', schema: 'public', table: 'reminders' }],
    removed: [],
    changed: [{ kind: 'column', schema: 'public', table: 'users', column: 'email', from: col('text', true), to: col('varchar(320)', false) }],
};

// A git repo with one commit an hour before the task started, the profile naming the
// snapshot (or not), and a verify report in the task's handoff directory.
function seeded(snapshot, task) {
    const r = tmp('fankeel-gate-redline-');
    const env = Object.assign({}, process.env, {
        GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.invalid', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.invalid',
        GIT_AUTHOR_DATE: '2026-09-11T09:00:00Z', GIT_COMMITTER_DATE: '2026-09-11T09:00:00Z',
    });
    const git = (...args) => execFileSync('git', ['-c', 'commit.gpgsign=false', ...args], { cwd: r, env, windowsHide: true, encoding: 'utf8' }).trim();
    git('init', '-q');
    fs.writeFileSync(path.join(r, 'a.txt'), 'a\n');
    git('add', 'a.txt');
    git('commit', '-q', '-m', 'base');
    const base = git('rev-parse', 'HEAD');
    if (snapshot) {
        fs.mkdirSync(path.dirname(profile.projectFile(r)), { recursive: true });
        fs.writeFileSync(profile.projectFile(r), JSON.stringify({ 'schema.snapshot': snapshot }) + '\n');
    }
    const dir = path.join(r, task || TASK);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'verify.md'), '- the redline draws — held\nthen AskUserQuestion\n');
    return { r, base };
}
const reset = (red) => { calls.redline.length = 0; calls.erd.length = 0; calls.erdTables.length = 0; THROW = null; REDLINE = red; };

test('with no schema.snapshot in the profile the verify gate has no redline, no ERD and calls nothing', () => {
    reset(FIXTURE);
    const { r } = seeded(null);
    const got = read(r, DATA);
    assert.equal(got.parts.redline, null);
    assert.equal(got.parts.erd, null);
    assert.equal(calls.redline.length, 0);
});

test('the fixture with one changed column and one added table lists two rows, sorted, from the task base', () => {
    reset(FIXTURE);
    const { r, base } = seeded('db/schema.jsonl');
    const red = read(r, DATA).parts.redline;
    assert.equal(calls.redline.length, 1);
    assert.equal(path.resolve(calls.redline[0].root), path.resolve(r));
    assert.equal(calls.redline[0].base, base);
    assert.equal(calls.redline[0].values['schema.snapshot'], 'db/schema.jsonl');
    assert.deepEqual(red.rows.map((x) => [x.key, x.kind]), [['public.reminders', 'add'], ['public.users', 'mod']]);
    assert.deepEqual(red.rows[0].cols.map((c) => [c.name, c.kind, c.to]), [['id', 'add', 'uuid not null'], ['user_id', 'add', 'bigint not null'], ['remind_at', 'add', 'timestamptz not null']]);
    assert.deepEqual(red.rows[1].cols, [{ name: 'email', kind: 'mod', from: 'text', to: 'varchar(320) not null' }]);
    assert.equal(red.stale, false);
    assert.equal('tables' in red, false);
});

test('a snapshot behind the newest migration keeps stale and its reason', () => {
    reset(Object.assign({}, FIXTURE, { stale: true, staleWhy: { migrations: 'migrations', migrated: '2026-11-10', snapped: '2026-11-01' } }));
    const { r } = seeded('db/schema.jsonl');
    const red = read(r, DATA).parts.redline;
    assert.equal(red.stale, true);
    assert.deepEqual(red.staleWhy, { migrations: 'migrations', migrated: '2026-11-10', snapped: '2026-11-01' });
});

test('a snapshot that will not read is an error naming the path; a task older than every commit has no base', () => {
    reset(FIXTURE);
    THROW = new Error('ENOENT: db/schema.jsonl');
    const { r } = seeded('db/schema.jsonl');
    const got = read(r, DATA).parts;
    assert.deepEqual(got.redline, { error: 'unreadable', path: 'db/schema.jsonl', message: 'ENOENT: db/schema.jsonl' });
    assert.equal(got.erd, null);
    reset(FIXTURE);
    const early = seeded('db/schema.jsonl', '.fankeel/build/task-20260911T080000');
    const none = read(early.r, { stage: 'verify', started: '2026-09-11T08:00:00.000Z', moves: [['verify', 1]] }).parts;
    assert.equal(none.redline.error, 'nobase');
    assert.equal(calls.redline.length, 0);
});

test('the ERD answers pending first, then every schema laid out with the changed tables highlighted', async () => {
    reset(FIXTURE);
    const { r } = seeded('db/schema.jsonl');
    assert.deepEqual(read(r, DATA).parts.erd, { pending: true, schemas: ['public', 'rpg'] });
    await erdSettled();
    const lit = ['public.reminders', 'public.users'];
    assert.deepEqual(calls.erd, [{ schema: 'public', highlight: lit }, { schema: 'rpg', highlight: lit }]);
    assert.ok(fs.existsSync(path.join(r, TASK, 'schema-erd.json')));
    const erd = read(r, DATA).parts.erd;
    assert.equal(erd.open, 'public');
    assert.deepEqual(erd.schemas.map((s) => [s.schema, s.tables, s.changed, s.fallback]), [['public', 2, 2, false], ['rpg', 1, 0, true]]);
    assert.equal(erd.schemas[0].svg, '<svg data-schema="public"></svg>');
    assert.equal(calls.erd.length, 2);
});

test('a schema with changed and unchanged tables also lays out its changed tables alone; one with none or all changed does not', async () => {
    const tables = Object.assign({}, TABLES, { 'public.audit_log': { schema: 'public', table: 'audit_log', columns: { id: col('bigint', false) } } });
    reset(Object.assign({}, FIXTURE, { tables }));
    const { r } = seeded('db/schema.jsonl');
    read(r, DATA);
    await erdSettled();
    const lit = ['public.reminders', 'public.users'];
    assert.deepEqual(calls.erdTables.filter((k) => k.length === 2), [lit]);
    assert.deepEqual(calls.erd.filter((o) => o.schema === 'public'), [{ schema: 'public', highlight: lit }, { schema: 'public', highlight: lit }]);
    const erd = read(r, DATA).parts.erd;
    assert.equal(erd.schemas[0].only, '<svg data-schema="public"></svg>');
    assert.equal(erd.schemas[1].only, null);
});

test('a redline with no rows draws the ERD empty and lays nothing out', async () => {
    reset(Object.assign({}, FIXTURE, { added: [], changed: [] }));
    const { r } = seeded('db/schema.jsonl');
    assert.deepEqual(read(r, DATA).parts.erd, { schemas: [] });
    await erdSettled();
    assert.equal(calls.erd.length, 0);
    assert.equal(fs.existsSync(path.join(r, TASK, 'schema-erd.json')), false);
});

test('a stale snapshot with no rows still lays the ERD out instead of saying no migration was touched', async () => {
    reset(Object.assign({}, FIXTURE, { added: [], changed: [], stale: true, staleWhy: { migrations: 'migrations', migrated: '2026-11-10', snapped: '2026-11-01' } }));
    const { r } = seeded('db/schema.jsonl');
    assert.deepEqual(read(r, DATA).parts.erd, { pending: true, schemas: ['public', 'rpg'] });
    await erdSettled();
    assert.deepEqual(calls.erd, [{ schema: 'public', highlight: [] }, { schema: 'rpg', highlight: [] }]);
    assert.deepEqual(read(r, DATA).parts.erd.schemas.map((s) => [s.schema, s.changed, s.only]), [['public', 0, null], ['rpg', 0, null]]);
});

test('a schema-erd.json keyed before the changed-only layout existed is laid out again', async () => {
    const tables = Object.assign({}, TABLES, { 'public.audit_log': { schema: 'public', table: 'audit_log', columns: { id: col('bigint', false) } } });
    reset(Object.assign({}, FIXTURE, { tables }));
    const { r } = seeded('db/schema.jsonl');
    const highlight = ['public.reminders', 'public.users'];
    const old = require('node:crypto').createHash('sha1').update(JSON.stringify([tables, highlight])).digest('hex');
    fs.writeFileSync(path.join(r, TASK, 'schema-erd.json'), JSON.stringify({ key: old, open: 'public', schemas: [{ schema: 'public', svg: '<svg></svg>', fallback: false, tables: 3, changed: 2 }] }));
    assert.equal(read(r, DATA).parts.erd.pending, true);
    await erdSettled();
    assert.equal(read(r, DATA).parts.erd.schemas[0].only, '<svg data-schema="public"></svg>');
});
