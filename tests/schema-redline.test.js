'use strict';
// lib/schema-redline.js (docs/90-agent/plans/2026-11-12-todo-batch-design.md §5):
// the snapshot parse and diff, the 落後 flag, and no database socket.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseSnapshot, diffSnapshots, redline } = require('../lib/schema-redline.js');
const { execFileSync } = require('node:child_process');
const net = require('node:net');
const profile = require('../lib/profile.js');
const tmp = require('./tmp.js');

const JAN = '2026-01-01T00:00:00+0000';
const FEB = '2026-02-01T00:00:00+0000';
const MAR = '2026-03-01T00:00:00+0000';
const VALUES = { 'schema.snapshot': 'db/schema.jsonl', 'schema.migrations': 'migrations' };

function git(dir, args, date) {
    const env = date ? { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date } : process.env;
    execFileSync('git', args, { cwd: dir, env, stdio: ['ignore', 'ignore', 'ignore'], windowsHide: true });
}

// A repository whose first commit (January) holds before.jsonl at
// db/schema.jsonl and one migration under migrations/.
function repo() {
    const root = tmp('fankeel-redline-');
    git(root, ['init', '-q']);
    git(root, ['config', 'user.email', 'test@example.invalid']);
    git(root, ['config', 'user.name', 'test']);
    git(root, ['config', 'commit.gpgsign', 'false']);
    fs.mkdirSync(path.join(root, 'db'));
    fs.mkdirSync(path.join(root, 'migrations'));
    fs.writeFileSync(path.join(root, 'migrations', '0001_init.py'), '# init\n');
    fs.copyFileSync(path.join(FIX, 'before.jsonl'), path.join(root, 'db', 'schema.jsonl'));
    git(root, ['add', '-A']);
    git(root, ['commit', '-q', '-m', 'init'], JAN);
    return root;
}
const toAfter = (root) => fs.copyFileSync(path.join(FIX, 'after.jsonl'), path.join(root, 'db', 'schema.jsonl'));
function migrate(root, name, date) {
    fs.writeFileSync(path.join(root, 'migrations', name), '# ' + name + '\n');
    git(root, ['add', '-A']);
    git(root, ['commit', '-q', '-m', name], date);
}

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

test('redline is silent while schema.snapshot is unset or empty', () => {
    const root = repo();
    assert.equal(redline(root, 'HEAD', {}), null);
    assert.equal(redline(root, 'HEAD', { 'schema.snapshot': '' }), null);
    assert.equal(redline(root, 'HEAD', null), null);
});

test('redline diffs the working-tree snapshot against git show <base>:<path>', () => {
    const root = repo();
    toAfter(root);
    const r = redline(root, 'HEAD', VALUES);
    assert.equal(r.path, 'db/schema.jsonl');
    assert.equal(r.base, 'HEAD');
    assert.deepEqual(r.changed.map((i) => i.schema + '.' + i.table + '.' + i.column), ['public.users.email']);
    assert.deepEqual(r.added.map((i) => i.kind + ' ' + i.schema + '.' + i.table), ['table public.audit_log']);
    assert.deepEqual(r.removed, []);
    assert.equal(r.stale, false);
    assert.equal(r.staleWhy, null);
    assert.ok(r.tables['public.audit_log'] && r.tables['public.audit_log'].columns.at);
});

test('redline: a snapshot absent at base is all added; a missing working file or a bad base is null', () => {
    const root = repo();
    fs.copyFileSync(path.join(FIX, 'before.jsonl'), path.join(root, 'db', 'new.jsonl'));
    const r = redline(root, 'HEAD', { 'schema.snapshot': 'db/new.jsonl' });
    assert.deepEqual(r.added.map((i) => i.schema + '.' + i.table), ['billing.invoices', 'public.users']);
    assert.equal(r.stale, false, 'a snapshot with no commit yet is not 落後');
    assert.equal(redline(root, 'HEAD', { 'schema.snapshot': 'db/none.jsonl' }), null);
    assert.equal(redline(root, 'no-such-ref', VALUES), null);
});

// lib/blame.js git() caps output at 8 MB, so `git show` of a base snapshot
// past the cap returns null just as an absent one does. A file that exists at
// base must never read as an empty base, which would call every table added.
test('redline is null when the base snapshot exists but git show cannot return it', () => {
    const root = repo();
    const row = '{"schema":"public","table":"users","column":"id","type":"bigint","nullable":false,"default":null}\n';
    fs.writeFileSync(path.join(root, 'db', 'schema.jsonl'), row.repeat(Math.ceil((9 * 1024 * 1024) / row.length)));
    git(root, ['add', '-A']);
    git(root, ['commit', '-q', '-m', 'big'], FEB);
    toAfter(root);
    assert.equal(redline(root, 'HEAD', VALUES), null);
});

test('redline throws when the working snapshot cannot be read for a reason other than absence', () => {
    const root = repo();
    fs.mkdirSync(path.join(root, 'db', 'dir.jsonl'));
    assert.throws(() => redline(root, 'HEAD', { 'schema.snapshot': 'db/dir.jsonl' }), { code: 'EISDIR' });
});

test('redline marks 落後 when the migrations directory has a later commit than the snapshot', () => {
    const root = repo();
    migrate(root, '0002_email.py', FEB);
    const r = redline(root, 'HEAD', VALUES);
    assert.equal(r.stale, true);
    assert.deepEqual(r.staleWhy, { migrations: 'migrations', migrated: '2026-02-01', snapped: '2026-01-01' });
    const dflt = redline(root, 'HEAD', { 'schema.snapshot': 'db/schema.jsonl' });
    assert.equal(dflt.stale, true, 'schema.migrations unset reads migrations');
    toAfter(root);
    git(root, ['add', '-A']);
    git(root, ['commit', '-q', '-m', 'snapshot'], MAR);
    const fresh = redline(root, 'HEAD~1', VALUES);
    assert.equal(fresh.stale, false);
    assert.equal(fresh.staleWhy, null);
    assert.equal(fresh.changed.length, 1);
});

test('the whole redline run opens no socket, and no network or database module is loaded', () => {
    const calls = [];
    const saved = { proto: net.Socket.prototype.connect, connect: net.connect, createConnection: net.createConnection };
    net.Socket.prototype.connect = function (...a) { calls.push('Socket.connect'); return saved.proto.apply(this, a); };
    net.connect = (...a) => { calls.push('net.connect'); return saved.connect(...a); };
    net.createConnection = (...a) => { calls.push('net.createConnection'); return saved.createConnection(...a); };
    try {
        const root = repo();
        migrate(root, '0002_email.py', FEB);
        toAfter(root);
        const r = redline(root, 'HEAD', VALUES);
        assert.equal(r.changed.length + r.added.length, 2);
        assert.equal(r.stale, true);
        diffSnapshots(parseSnapshot(readFix('before.jsonl')), parseSnapshot(readFix('after.jsonl')));
    } finally {
        net.Socket.prototype.connect = saved.proto;
        net.connect = saved.connect;
        net.createConnection = saved.createConnection;
    }
    assert.deepEqual(calls, []);
    const NET = /require\(\s*['"](node:)?(net|http|https|http2|tls|dgram)['"]\s*\)/;
    const DRIVER = /require\(\s*['"](pg|postgres|mysql2?|sqlite3|better-sqlite3|mssql|tedious|oracledb|mongodb)['"]\s*\)/;
    for (const file of ['schema-redline.js', 'blame.js']) {
        const src = fs.readFileSync(path.join(__dirname, '..', 'lib', file), 'utf8');
        assert.ok(!NET.test(src) && !DRIVER.test(src), 'lib/' + file + ' requires a network or database module');
    }
});

test('schema.snapshot and schema.migrations are repository-relative paths, free text, off the wizard', () => {
    assert.deepEqual(profile.parseValue('schema.snapshot', ' db\\schema.jsonl '), { value: 'db/schema.jsonl' });
    assert.deepEqual(profile.parseValue('schema.snapshot', './db/schema.jsonl'), { value: 'db/schema.jsonl' });
    assert.deepEqual(profile.parseValue('schema.snapshot', ''), { value: '' });
    assert.deepEqual(profile.parseValue('schema.migrations', 'alembic/versions/'), { value: 'alembic/versions' });
    const bad = [
        ['schema.snapshot', '/etc/schema.jsonl'], ['schema.snapshot', '/'], ['schema.snapshot', 'C:/db/s.jsonl'],
        ['schema.snapshot', '../s.jsonl'], ['schema.snapshot', 'a\nb'], ['schema.migrations', ''], ['schema.migrations', 'x/../../y'],
    ];
    for (const [key, raw] of bad) {
        const got = profile.parseValue(key, raw);
        assert.ok(got.error && got.error.startsWith(key + ' is a path inside the repository'), key + ' ' + JSON.stringify(raw));
    }
    assert.equal(profile.KEYS['schema.snapshot'].builtin, '');
    assert.equal(profile.KEYS['schema.migrations'].builtin, 'migrations');
    const page = fs.readFileSync(path.join(__dirname, '..', 'docs', '01-guide', 'profile.md'), 'utf8');
    for (const key of ['schema.snapshot', 'schema.migrations']) {
        const spec = profile.KEYS[key];
        assert.deepEqual(spec.values, []);
        assert.ok(spec.free && spec.desc && !spec.desc.includes('\n'), key);
        assert.equal(Object.prototype.hasOwnProperty.call(profile.WIZARD_KEYS, key), false, key + ' is on the wizard');
        assert.ok(page.includes('| `' + key + '` |'), 'no ' + key + ' row on docs/01-guide/profile.md');
    }
});

test('schema.snapshot set in the project profile reaches redline; the builtin keeps it silent', () => {
    const cfg = tmp('fankeel-redline-cfg-');
    const quiet = repo();
    const off = profile.read(quiet, cfg).values;
    assert.equal(off['schema.snapshot'], '');
    assert.equal(off['schema.migrations'], 'migrations');
    assert.equal(redline(quiet, 'HEAD', off), null);
    const root = repo();
    const res = profile.write(profile.projectFile(root), 'schema.snapshot', 'db/schema.jsonl');
    assert.equal(res.ok, true, res.reason);
    toAfter(root);
    const r = redline(root, 'HEAD', profile.read(root, cfg).values);
    assert.equal(r.changed.length, 1);
    assert.equal(r.added.length, 1);
});
