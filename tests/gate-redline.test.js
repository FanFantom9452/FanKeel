'use strict';
// verify gate §5 (docs/90-agent/plans/2026-11-12-todo-batch-design.md): lib/gatereport.js adds
// `parts.redline` and `parts.erd` at verify, and assets/station/gate-tab.js draws them between the
// claims and the check lines. lib/schema-redline.js and lib/erd.js are stubbed through the shapes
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

// ---- Task 2: assets/station/gate-tab.js draws the two parts on the verify gate.
global.window = { STATION: { serve: false, pricesVerified: '2026-09-04' } };
const V = require('../assets/station/station.js');
const gr = require('../lib/gatereport.js');
const CSS = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'gate-frame.css'), 'utf8');
const ROWS = [
    { key: 'public.reminders', schema: 'public', table: 'reminders', kind: 'add', cols: [{ name: 'id', kind: 'add', from: null, to: 'uuid not null' }] },
    { key: 'public.users', schema: 'public', table: 'users', kind: 'mod', cols: [{ name: 'email', kind: 'mod', from: 'text', to: 'varchar(320) not null' }] },
];
const RED = { path: 'db/schema.jsonl', base: 'abc1234', stale: false, staleWhy: null, rows: ROWS };
const drawVerify = (extra) => V.gateTabHtml({ stage: 'verify' }, { stage: 'verify', path: TASK + '/verify.md', text: '', gate: null,
    parts: Object.assign(gr.parseReport('verify', '- the redline draws — held\n- docs: none\n'), extra) }, []);

test('the redline sits between the claims and the check lines, one row per table, counted in the head', () => {
    const html = drawVerify({ redline: RED, erd: null });
    const at = (s) => html.indexOf(s);
    assert.ok(at('<h3>驗了什麼') >= 0 && at('<h3>驗了什麼') < at('data-block="schema-redline"'));
    assert.ok(at('data-block="schema-redline"') < at('<dl class="gv-kv gv-checks">'));
    assert.match(html, /<li><b>2<\/b>個表改了<\/li>/);
    assert.match(html, /<h3>改了的表與欄 <small>2<\/small><\/h3>/);
    assert.equal(html.match(/<li class="sr-row">/g).length, 2);
    assert.match(html, /<span class="sr-k add"><span aria-hidden="true">\+<\/span>新增表<\/span><code>reminders<\/code><small>public<\/small>/);
    assert.match(html, /<li class="sr-c mod"><b aria-hidden="true">~<\/b><code>email<\/code><i>text 改成 varchar\(320\) not null<\/i>/);
});

test('a stale snapshot says so in the heading and on a line of its own; no rows says the task left the schema alone', () => {
    const stale = drawVerify({ redline: Object.assign({}, RED, { stale: true, staleWhy: { migrations: 'migrations', migrated: '2026-11-10', snapped: '2026-11-01' } }), erd: null });
    assert.match(stale, /<span class="sr-lag">落後<\/span><\/h3>/);
    assert.match(stale, /<p class="sr-lagline">[^<]*<code>db\/schema\.jsonl<\/code>[^<]*<code>migrations<\/code> 最新 commit 2026-11-10 晚於快照的 2026-11-01<\/p>/);
    const none = drawVerify({ redline: Object.assign({}, RED, { rows: [] }), erd: null });
    assert.match(none, /<p class="sr-none">這次任務沒動 schema<\/p>/);
    assert.doesNotMatch(none, /個表改了/);
});

test('an unreadable snapshot is a red line naming it; no snapshot set draws nothing at all', () => {
    const bad = drawVerify({ redline: { error: 'unreadable', path: 'db/schema.jsonl', message: 'ENOENT' }, erd: null });
    assert.match(bad, /data-block="schema-redline" data-state="error"/);
    assert.match(bad, /<p class="gv-red">讀不到 schema 快照 <code>db\/schema\.jsonl<\/code>[^<]*ENOENT<\/p>/);
    assert.doesNotMatch(drawVerify({ redline: null, erd: null }), /schema-redline|schema-erd/);
});

test('the ERD draws one fold per schema, the changed one open, each fold keyed for the 5 s repaint', () => {
    const erd = { open: 'public', schemas: [
        { schema: 'public', svg: '<svg data-schema="public"></svg>', fallback: false, tables: 2, changed: 2 },
        { schema: 'RPG data', svg: '<svg data-schema="rpg"></svg><p data-block="erd-fallback">x</p>', fallback: true, tables: 1, changed: 0 },
    ] };
    const html = drawVerify({ redline: RED, erd });
    const at = (s) => html.indexOf(s);
    assert.ok(at('data-block="schema-redline"') < at('data-block="schema-erd"'));
    assert.ok(at('data-block="schema-erd"') < at('<dl class="gv-kv gv-checks">'));
    const folds = [...html.matchAll(/<details class="[^"]*" data-gv="([a-z0-9-]+)"( open)?/g)].map((m) => [m[1], Boolean(m[2])]);
    assert.deepEqual(folds, [['erd-0-public', true], ['erd-1-rpg-data', false]]);
    assert.match(html, /<summary>public<small>2 表 · 2 個改到<\/small><\/summary><div class="se-canvas"[^>]*><svg data-schema="public"><\/svg><\/div>/);
    assert.match(html, /<summary>RPG data<small>1 表 · 排不出連線，只列表格<\/small><\/summary>/);
});

test('a pending ERD is a loading section, an ERD error a red line', () => {
    const wait = drawVerify({ redline: null, erd: { pending: true, schemas: ['public', 'rpg'] } });
    assert.match(wait, /data-block="schema-erd" data-state="loading" aria-busy="true"/);
    assert.match(wait, /<div class="se-skel" aria-hidden="true">(<i><\/i>){4}<\/div><p class="se-wait" role="status">結構圖排版中，2 個 schema；下次重新整理時畫出來<\/p>/);
    assert.ok(CSS.includes('.se-skel{') && CSS.includes('.se-skel i{'));
    const err = drawVerify({ redline: null, erd: { error: 'layout blew up' } });
    assert.match(err, /data-block="schema-erd" data-state="error"[\s\S]*<p class="gv-red">畫不出結構圖：layout blew up<\/p>/);
});

test('an ERD with no schema draws the empty line in the mockup\'s words', () => {
    const html = drawVerify({ redline: Object.assign({}, RED, { rows: [] }), erd: { schemas: [] } });
    assert.match(html, /<section class="gv-sec se" data-block="schema-erd" data-state="empty" aria-label="結構圖"><h3>結構圖 <small>唯讀<\/small><\/h3>/);
    assert.match(html, /<p class="se-none"><b>這次任務沒動 migration<\/b>設了 <code>schema\.snapshot<\/code>、任務又動到 migration 時，這裡畫出改到的表、相鄰的表與它們之間的外鍵。<\/p><\/section>/);
    assert.ok(CSS.includes('.se-none{') && CSS.includes('.se-none b{'));
});

test('a stale snapshot never draws the no-migration line, even with no schema to lay out', () => {
    const stale = Object.assign({}, RED, { rows: [], stale: true, staleWhy: { migrations: 'migrations', migrated: '2026-11-10', snapped: '2026-11-01' } });
    const html = drawVerify({ redline: stale, erd: { schemas: [] } });
    assert.doesNotMatch(html, /data-block="schema-erd"/);
    assert.doesNotMatch(html, /這次任務沒動 migration/);
});

test('the empty redline heading carries its count like every other section', () => {
    const none = drawVerify({ redline: Object.assign({}, RED, { rows: [] }), erd: null });
    assert.match(none, /<h3>改了的表與欄 <small>0<\/small><\/h3>/);
});

test('a schema with a changed-only layout carries a keepOpen-keyed toggle that CSS swaps for the full canvas', () => {
    const erd = { open: 'public', schemas: [
        { schema: 'public', svg: '<svg data-v="all"></svg>', only: '<svg data-v="only"></svg>', fallback: false, tables: 3, changed: 2 },
        { schema: 'rpg', svg: '<svg data-v="rpg"></svg>', only: null, fallback: false, tables: 1, changed: 0 },
    ] };
    const html = drawVerify({ redline: RED, erd });
    assert.match(html, /<details class="se-only" data-gv="erd-0-public-only"><summary aria-describedby="erd-0-public-only-d">只看改到的表<span hidden id="erd-0-public-only-d">[^<]+<\/span><\/summary><div class="se-canvas"[^>]*><svg data-v="only"><\/svg><\/div><\/details><div class="se-canvas se-all"[^>]*><svg data-v="all"><\/svg><\/div><\/details>/);
    assert.equal(html.match(/class="se-only"/g).length, 1);
    const F = require('../assets/station/focus-page.js');
    assert.match(F.keepOpen(html, { 'erd-0-public-only': true }), /<details class="se-only" data-gv="erd-0-public-only" open>/);
    assert.ok(CSS.includes('.se-pane:has(>.se-only[open])>.se-all{display:none}'));
});

test('the ERD canvas takes the page palette for every colour lib/erd.js draws in, and a closed fold holds no canvas box', () => {
    const { THEME } = require('../lib/board-look.js');
    for (const rule of ['.se-canvas svg>rect:first-of-type{fill:transparent}', '.se-canvas .cr-table{fill:var(--panel)',
        '.se-canvas .cr-table[stroke="' + THEME.accent + '"]{stroke:var(--keel)}', '.se-canvas svg text{fill:var(--ink)}',
        '.se-canvas svg text[fill="' + THEME.mutedText + '"]{fill:var(--muted)}', '.se-canvas .cr-edge{stroke:var(--muted)}',
        'details:not([open]) .se-canvas{display:none}']) {
        assert.ok(CSS.includes(rule), rule);
    }
});

test('gate-frame.css carries the redline and ERD rules', () => {
    for (const sel of ['.sr-rows>li', '.sr-k.add,.sr-c.add', '.sr-c.del code', '.sr-lagline', '.sr-none', '.se-pane>summary', '.se-canvas', '.gt-read .se-canvas svg']) {
        assert.ok(CSS.includes(sel + '{'), sel);
    }
});

test('EN: the stale reason, the no-base line and the ERD fallback note come from the string table', () => {
    const I = require('../assets/station/i18n.js');
    for (const f of ['station.js', 'gate-tab.js']) delete require.cache[require.resolve('../assets/station/' + f)];
    global.window = { STATION: { serve: false, pricesVerified: '2026-09-04' },
        FK_I18N: I.make({ navigator: { language: 'en-US' }, localStorage: { getItem: () => 'en', setItem() {} } }) };
    const E = require('../assets/station/station.js');
    const draw = (extra) => E.gateTabHtml({ stage: 'verify' }, { stage: 'verify', path: TASK + '/verify.md', text: '', gate: null,
        parts: Object.assign(gr.parseReport('verify', '- the redline draws — held\n'), extra) }, []);
    const CJK = /[\u3400-\u9fff]/;
    const stale = draw({ redline: Object.assign({}, RED, { stale: true, staleWhy: { migrations: 'migrations', migrated: '2026-02-01', snapped: '2026-01-01' } }), erd: null });
    const lag = /<p class="sr-lagline">([\s\S]*?)<\/p>/.exec(stale)[1];
    assert.doesNotMatch(lag, CJK);
    assert.match(lag, /2026-02-01/);
    const nobase = draw({ redline: { error: 'nobase', path: 'db/schema.jsonl', started: '2026-09-11T08:00:00.000Z' }, erd: null });
    assert.doesNotMatch(/<p class="gv-red">([\s\S]*?)<\/p>/.exec(nobase)[1], CJK);
    const svg = '<svg><text data-block="erd-fallback" x="0" y="0" font-size="12" fill="#888">外鍵連線排不出，改畫成格線</text>\n</svg>\n';
    const erd = draw({ redline: RED, erd: { open: 'public', schemas: [{ schema: 'public', svg, fallback: true, tables: 1, changed: 0 }] } });
    assert.match(erd, /<text data-block="erd-fallback"[^>]*>[^<]+<\/text>/);
    assert.doesNotMatch(/data-block="erd-fallback"[^>]*>([^<]*)</.exec(erd)[1], CJK);
});
