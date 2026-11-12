'use strict';
// verify-9（docs/90-agent/todo/verify-9.md）：lib/erd.js 匯出 foreignKeys，gate 頁 ERD 的「只看改到的表」
// 那張圖畫改到的表加上與它們外鍵相連的表。lib/schema-redline.js 以 require.cache 換成固定回答，
// lib/erd.js 用真的，所以這裡測的是兩個模組接起來的結果。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const profile = require('../lib/profile.js');

const SHOP = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'erd', 'shop.json'), 'utf8'));
const RED_FILE = require.resolve('../lib/schema-redline.js');
let REDLINE = null;
require.cache[RED_FILE] = { id: RED_FILE, filename: RED_FILE, loaded: true, exports: { redline: () => REDLINE }, children: [], paths: [] };
const erd = require('../lib/erd.js');
const { read, erdSettled } = require('../lib/gatereport.js');

const STARTED = '2026-09-11T10:00:00.000Z';
const TASK = '.fankeel/build/task-20260911T100000';
const DATA = { stage: 'verify', started: STARTED, moves: [['verify', 1]] };
const nodes = (svg) => [...String(svg).matchAll(/data-id="([^"]+)" data-type="node"/g)].map((m) => m[1]).sort();
const col = (type, nullable) => ({ type, nullable, default: null });
// schema-redline 的回答：`changed` 每張表改一欄，表全來自 SHOP
const redOf = (changed) => ({
    path: 'db/schema.jsonl', base: '', stale: false, staleWhy: null, tables: SHOP, added: [], removed: [],
    changed: changed.map((key) => {
        const [schema, table] = key.split('.');
        return { kind: 'column', schema, table, column: 'id', from: col('integer', false), to: col('bigint', false) };
    }),
});

// 一個 git repo：任務開始前一小時有一個 commit，profile 設了 schema.snapshot，handoff 目錄有 verify.md
function seeded() {
    const r = tmp('fankeel-erd-neighbours-');
    const env = Object.assign({}, process.env, {
        GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.invalid', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.invalid',
        GIT_AUTHOR_DATE: '2026-09-11T09:00:00Z', GIT_COMMITTER_DATE: '2026-09-11T09:00:00Z',
    });
    const git = (...args) => execFileSync('git', ['-c', 'commit.gpgsign=false', ...args], { cwd: r, env, windowsHide: true, encoding: 'utf8' }).trim();
    git('init', '-q');
    fs.writeFileSync(path.join(r, 'a.txt'), 'a\n');
    git('add', 'a.txt');
    git('commit', '-q', '-m', 'base');
    fs.mkdirSync(path.dirname(profile.projectFile(r)), { recursive: true });
    fs.writeFileSync(profile.projectFile(r), JSON.stringify({ 'schema.snapshot': 'db/schema.jsonl' }) + '\n');
    const dir = path.join(r, TASK);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'verify.md'), '- the neighbours draw — held\nthen AskUserQuestion\n');
    return r;
}
async function erdFor(changed) {
    REDLINE = redOf(changed);
    const r = seeded();
    assert.equal(read(r, DATA).parts.erd.pending, true);
    await erdSettled();
    const got = read(r, DATA).parts.erd;
    return Object.fromEntries(got.schemas.map((s) => [s.schema, s]));
}

test('lib/erd.js exports foreignKeys in the shape the plan index names', () => {
    assert.equal(typeof erd.foreignKeys, 'function');
    const pub = Object.values(SHOP).filter((t) => t.schema === 'public');
    assert.deepEqual(erd.foreignKeys(pub), [
        { from: 'orders', fromCol: 'user_id', to: 'users', toCol: 'id' },
        { from: 'order_items', fromCol: 'order_id', to: 'orders', toCol: 'id' },
        { from: 'order_items', fromCol: 'product_id', to: 'products', toCol: 'id' },
    ]);
    assert.deepEqual(erd.foreignKeys(Object.values(SHOP).filter((t) => t.schema === 'billing')), [], 'a key into another schema is no edge');
});

test('the changed-only layout carries the changed table and every table one foreign key away, either direction', async () => {
    const s = await erdFor(['public.orders']);
    assert.equal(s.public.tables, 4);
    assert.deepEqual(nodes(s.public.svg), ['order_items', 'orders', 'products', 'users']);
    // orders.user_id 指向 users，order_items.order_id 指向 orders；products 只連到 order_items，不算
    assert.deepEqual(nodes(s.public.only), ['order_items', 'orders', 'users']);
    assert.match(s.public.only, /data-id="orders" data-type="node"><rect class="cr-shape cr-table"[^>]*stroke-width="2"/, 'the changed table keeps its highlight');
    assert.doesNotMatch(s.public.only, /data-id="users" data-type="node"><rect class="cr-shape cr-table"[^>]*stroke-width="2"/, 'a neighbour is not highlighted');
    assert.ok(s.public.only.includes('data-id="fk:orders.user_id"') && s.public.only.includes('data-id="fk:order_items.order_id"'));
    assert.equal(s.billing.only, null, 'a schema with nothing changed has no second layout');
});

test('a table changed at the far end of a key brings in the table that points to it', async () => {
    const s = await erdFor(['public.products']);
    assert.deepEqual(nodes(s.public.only), ['order_items', 'products']);
});

test('when the changed tables and their neighbours are the whole schema there is no second layout', async () => {
    const s = await erdFor(['public.orders', 'public.products']);
    assert.equal(s.public.changed, 2);
    assert.equal(s.public.only, null);
});

// ---- Task 2: the changed-only fold's summary says what opening it does, in both languages
function gateHtml(lang, erdPart) {
    for (const f of ['station.js', 'gate-tab.js']) delete require.cache[require.resolve('../assets/station/' + f)];
    const I = require('../assets/station/i18n.js');
    global.window = { STATION: { serve: false, pricesVerified: '2026-09-04' } };
    if (lang === 'en') global.window.FK_I18N = I.make({ navigator: { language: 'en-US' }, localStorage: { getItem: () => 'en', setItem() {} } });
    const V = require('../assets/station/station.js');
    const gr = require('../lib/gatereport.js');
    return V.gateTabHtml({ stage: 'verify' }, { stage: 'verify', path: TASK + '/verify.md', text: '', gate: null,
        parts: Object.assign(gr.parseReport('verify', '- the fold reads right — held\n'), { redline: null, erd: erdPart }) }, []);
}
const PART = { open: 'public', schemas: [
    { schema: 'public', svg: '<svg data-v="all"></svg>', only: '<svg data-v="only"></svg>', fallback: false, tables: 4, changed: 1 },
    { schema: 'billing', svg: '<svg data-v="billing"></svg>', only: null, fallback: false, tables: 1, changed: 0 },
] };

test('the changed-only switch names a description a screen reader reads with it, kept through the repaint', () => {
    const zh = gateHtml('zh', PART);
    const m = /<details class="se-only" data-gv="erd-0-public-only"><summary aria-describedby="([a-z0-9-]+)">只看改到的表<span hidden id="([a-z0-9-]+)">([^<]+)<\/span><\/summary><div class="se-canvas"/.exec(zh);
    assert.ok(m, 'the summary carries aria-describedby and its hidden description');
    assert.deepEqual([m[1], m[2]], ['erd-0-public-only-d', 'erd-0-public-only-d']);
    assert.match(m[3], /外鍵相連/);
    assert.equal(zh.match(/id="erd-0-public-only-d"/g).length, 1, 'the id is unique on the page');
    assert.equal((zh.match(/aria-describedby=/g) || []).length, 1, 'a schema with no changed-only layout has no switch and no description');
    const F = require('../assets/station/focus-page.js');
    assert.match(F.keepOpen(zh, { 'erd-0-public-only': true }), /<details class="se-only" data-gv="erd-0-public-only" open><summary aria-describedby="erd-0-public-only-d">/);
});

test('EN: the switch and its description come from the string table', () => {
    const en = gateHtml('en', PART);
    const m = /<summary aria-describedby="erd-0-public-only-d">([^<]*)<span hidden id="erd-0-public-only-d">([^<]+)<\/span><\/summary>/.exec(en);
    assert.ok(m);
    assert.equal(m[1], 'Changed tables only');
    assert.doesNotMatch(m[2], /[㐀-鿿]/);
    assert.match(m[2], /foreign key/);
});
