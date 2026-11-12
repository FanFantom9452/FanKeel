'use strict';
// lib/schema-redline.js (docs/90-agent/plans/2026-11-12-todo-batch-design.md §5):
// snapshot parse and diff only, for now.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseSnapshot, diffSnapshots } = require('../lib/schema-redline.js');

const FIX = path.join(__dirname, 'fixtures', 'schema');
const readFix = (name) => fs.readFileSync(path.join(FIX, name), 'utf8');

test('parseSnapshot groups one line per column into tables keyed <schema>.<table>', () => {
    const snap = parseSnapshot(readFix('before.jsonl'));
    assert.equal(snap.bad, 0, 'the revision header is not a bad line');
    assert.deepEqual(Object.keys(snap.tables).sort(), ['billing.invoices', 'public.users']);
    assert.equal(snap.tables['billing.invoices'].schema, 'billing');
    assert.equal(snap.tables['billing.invoices'].table, 'invoices');
    assert.deepEqual(snap.tables['public.users'].columns.created_at, { type: 'timestamptz', nullable: false, default: 'now()' });
    assert.deepEqual(snap.tables['public.users'].columns.id, { type: 'bigint', nullable: false, default: null });
});

test('parseSnapshot counts each bad line in bad and skips it', () => {
    const text = [
        '{"revision":"r1"}',
        'not json',
        '[1]',
        '{"schema":"public","table":"t"}',
        '{"schema":"public","table":"t","column":"x","type":"int","nullable":"yes","default":null}',
        '',
        '{"schema":"public","table":"t","column":"id","type":"int","nullable":true,"default":0}\r',
    ].join('\n');
    const snap = parseSnapshot(text);
    assert.equal(snap.bad, 4);
    assert.deepEqual(Object.keys(snap.tables), ['public.t']);
    assert.deepEqual(snap.tables['public.t'].columns, { id: { type: 'int', nullable: true, default: '0' } });
    assert.deepEqual(parseSnapshot(''), { tables: {}, bad: 0 });
});

test('diffSnapshots: one changed column and one added table are exactly two items', () => {
    const d = diffSnapshots(parseSnapshot(readFix('before.jsonl')), parseSnapshot(readFix('after.jsonl')));
    assert.deepEqual(d.removed, []);
    assert.deepEqual(d.changed, [{
        kind: 'column', schema: 'public', table: 'users', column: 'email',
        from: { type: 'varchar(120)', nullable: false, default: null },
        to: { type: 'varchar(255)', nullable: false, default: null },
    }]);
    assert.equal(d.added.length, 1);
    assert.equal(d.added[0].kind, 'table');
    assert.equal(d.added[0].schema + '.' + d.added[0].table, 'public.audit_log');
    assert.equal(d.added[0].column, undefined);
    assert.deepEqual(Object.keys(d.added[0].to).sort(), ['at', 'id']);
});

test('diffSnapshots: a removed table, a removed column and an added column', () => {
    const before = parseSnapshot(readFix('after.jsonl'));
    const lines = readFix('before.jsonl').split('\n').filter((l) => !l.includes('"created_at"'));
    lines.push('{"schema":"billing","table":"invoices","column":"total","type":"numeric","nullable":true,"default":null}');
    const d = diffSnapshots(before, parseSnapshot(lines.join('\n')));
    assert.deepEqual(d.removed.map((i) => [i.kind, i.schema + '.' + i.table, i.column]), [
        ['table', 'public.audit_log', undefined],
        ['column', 'public.users', 'created_at'],
    ]);
    assert.deepEqual(d.removed[1].from, { type: 'timestamptz', nullable: false, default: 'now()' });
    assert.deepEqual(d.added, [{ kind: 'column', schema: 'billing', table: 'invoices', column: 'total', to: { type: 'numeric', nullable: true, default: null } }]);
    assert.equal(d.changed.length, 1, 'email went back from 255 to 120');
});

test('diffSnapshots reads null as an empty snapshot', () => {
    const d = diffSnapshots(null, parseSnapshot(readFix('before.jsonl')));
    assert.deepEqual(d.added.map((i) => i.kind + ' ' + i.schema + '.' + i.table), ['table billing.invoices', 'table public.users']);
    assert.deepEqual(diffSnapshots(null, null), { added: [], removed: [], changed: [] });
});

test('column names constructor and __proto__ are own keys, not prototype lookups', () => {
    const row = (column) => JSON.stringify({ schema: 'public', table: 't', column, type: 'int', nullable: true, default: null });
    const before = parseSnapshot([row('id'), row('__proto__')].join('\n'));
    const after = parseSnapshot([row('id'), row('constructor')].join('\n'));
    assert.deepEqual(Object.keys(before.tables['public.t'].columns).sort(), ['__proto__', 'id']);
    const d = diffSnapshots(before, after);
    assert.deepEqual(d.added.map((i) => i.column), ['constructor']);
    assert.deepEqual(d.removed.map((i) => i.column), ['__proto__']);
    assert.deepEqual(d.changed, []);
});
