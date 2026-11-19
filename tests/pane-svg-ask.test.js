'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name + '.ts')).href);
const NOW = Date.parse('2026-11-18T06:00:00.000Z');
const M = 60000;
const entry = {
    task: 'Pane 遠端 chip 移到 overview', stage: 'design', active: true,
    route: ['survey', 'design', 'plan', 'build', 'verify', 'land'],
    clock: { survey: [NOW - 31 * M, NOW - 19 * M], design: [NOW - 19 * M, null] },
    updated: new Date(NOW - M).toISOString(),
};
const words = (source) => [...source.matchAll(/<text [^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
const seg = (text) => ({ text });
const gateRows = [{ block: 'gate', segs: [seg('▌'), seg('gate 在等 · 已等 240 秒')] }, { block: 'gate', segs: [seg(' '), seg('照這 8 張 mockup 做嗎？')] }];
const footRows = [{ block: 'foot', segs: [] }, { block: 'foot', segs: [seg('▌'), { text: '開啟 station', press: 'station', to: '#/s/x' }, seg(' '), { text: '換語言：中→EN', press: 'lang' }] }];
const base = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW, tab: 'overview', station: 'http://127.0.0.1:28888/', remote: true, version: '0.238.2', main: { model: 'opus 5.5', effort: 'high', spend: null } };
const GATE = { until: NOW + 180000, at: NOW - 60000 };
const parts = async (over = {}, more = {}, rows = [...gateRows, ...footRows]) =>
    (await load('pane-svg')).paneParts(Object.assign({}, base, over), rows, Object.assign({ client: true, gate: GATE }, more));

test('askSvg: the gate at the left with its ring, words and seconds, the remote chip at the right end, two rows tall', async () => {
    const { askSvg } = await load('pane-svg');
    const s = askSvg({ gate: { label: 'gate 在等', secs: 180, whole: 240 }, remote: 'on' }, 328);
    assert.match(s, /^<svg [^>]*width="328" height="32"/);
    assert.deepEqual(words(s), ['gate 在等', '還 180 秒', '遠端', '已連']);
    // 180 of 240 seconds left: 0.75 of a ring of 40.8.
    assert.match(s, /stroke="#d7af5f" stroke-width="2\.5" stroke-dasharray="30\.6 40\.8"/);
    assert.match(s, /<rect x="232\.5" y="4\.5" width="95" height="23"/);
    assert.match(s, /<circle cx="[\d.]+" cy="16" r="3" fill="#87af5f"\/>/);
    // The wait unread: a full ring and no seconds.
    const unread = askSvg({ gate: { label: 'gate 在等', secs: -1 }, remote: 'on' }, 328);
    assert.match(unread, /stroke-dasharray="40\.8 40\.8"/);
    assert.deepEqual(words(unread), ['gate 在等', '遠端', '已連']);
});

test('askSvg: nothing on you says so; the chip reads 未連, 不明 and 開啟中… with its own mark; en has no Chinese', async () => {
    const { askSvg } = await load('pane-svg');
    assert.deepEqual(words(askSvg({ gate: null, remote: 'off' }, 328)), ['沒有要你處理的', '遠端', '未連']);
    const unknown = askSvg({ gate: null, remote: 'unknown' }, 328);
    assert.deepEqual(words(unknown).slice(-1), ['不明']);
    assert.match(unknown, /stroke-dasharray="1\.5 1\.5"/);
    assert.deepEqual(words(askSvg({ gate: null, remote: 'opening' }, 328)).slice(-1), ['開啟中…']);
    const en = askSvg({ gate: null, remote: 'on' }, 328, { lang: 'en' });
    assert.deepEqual(words(en), ['Nothing needs you', 'remote', 'on']);
    assert.doesNotMatch(en, /[一-鿿]/);
});

test('paneParts: on a Client overview the ask row is the first part, hit layer remote — the chip at 0, the gate at 1 — and the gate block is not drawn again', async () => {
    const ps = await parts();
    const ask = ps[0];
    assert.equal(ask.id, 'remote');
    assert.equal(ask.cells, 2);
    assert.deepEqual(ask.hits[0].act, { press: 'remote' });
    assert.equal(ask.hits[0].x, 232);
    assert.equal(ask.hits[0].w, 96);
    assert.deepEqual(ask.hits[1].act, { press: 'station', to: '#/s/x/gate' });
    assert.ok(ask.hits[1].x + ask.hits[1].w <= ask.hits[0].x);
    assert.ok(ask.alt.includes('照這 8 張 mockup 做嗎？'), ask.alt);
    assert.equal(ps.filter((p) => 'rows' in p && p.rows.some((r) => r.block === 'gate')).length, 0);
    assert.equal(ps.slice(1).filter((p) => p.source && p.source.includes('gate 在等')).length, 0);
});

test('paneParts: no gate is 沒有要你處理的 and one hit; remote false, null, absent and opening each read their word', async () => {
    const none = (await parts({}, { gate: null }, footRows))[0];
    assert.equal(words(none.source)[0], '沒有要你處理的');
    assert.equal(none.hits.length, 1);
    assert.ok(words((await parts({ remote: false }))[0].source).includes('未連'));
    assert.ok(words((await parts({ remote: null }))[0].source).includes('不明'));
    assert.ok(words((await parts({ remote: undefined }))[0].source).includes('不明'));
    assert.ok(words((await parts({}, { remoteOpening: true }))[0].source).includes('開啟中…'));
});

test('paneParts: the chip lights under the pointer and 1px up; another tab, or no Client, draws no ask row', async () => {
    const lit = (await parts({}, { mark: { hover: { id: 'remote', at: 0 }, down: null } }))[0].source;
    assert.match(lit, /<rect x="232\.5" y="3\.5" width="95" height="23" rx="3\.5" fill="#8a8a8a" fill-opacity="0\.2"/);
    assert.ok(!(await parts({ tab: 'agents' })).some((p) => p.id === 'remote'));
    assert.ok(!(await parts({}, { client: false })).some((p) => p.id === 'remote'));
});

test('footSvg: one row — the version, Open station and EN; no model, effort or remote', async () => {
    const foot = (await parts()).find((p) => p.id === 'foot');
    assert.match(foot.source, /^<svg [^>]*height="32"/);
    assert.equal(foot.cells, 2);
    assert.deepEqual(foot.hits.map((h) => [h.key, h.y, h.h]), [['s', 0, 32], ['l', 0, 32]]);
    assert.ok(!foot.source.includes('class="lv'));
    assert.ok(!foot.source.includes('<title>遠端'));
    assert.equal(words(foot.source)[0], 'v0.238.2');
    assert.equal(foot.source.split('class="solid"').length - 1, 1);
    const at = async (mark, over = {}) => (await parts(over, { mark })).find((p) => p.id === 'foot').source;
    assert.match(await at({ hover: { id: 'foot', at: 0 }, down: null }), /class="solid" x="[\d.]+" y="1" [^>]*fill="#a8a8a8"/);
    assert.match(await at({ hover: null, down: { id: 'foot', at: 0 } }), /class="solid" x="[\d.]+" y="3" [^>]*fill="#767676"/);
    assert.match(await at({ hover: { id: 'foot', at: 0 }, down: null }, { opening: true }), /class="solid" x="[\d.]+" y="2" [^>]*fill="#767676"/);
    const { footSvg } = await load('pane-svg');
    const idle = footSvg(null, { text: '換語言：中→EN', press: 'lang' }, 'station 未啟動', 41);
    assert.deepEqual(idle.hits.map((h) => h.key), ['l']);
    assert.ok(words(idle.source).includes('/fankeel'));
});

test('footSvg: the version sits left in grey, says v? for null, is absent for undefined, and drops before EN', async () => {
    const { footSvg } = await load('pane-svg');
    const st = { text: '開啟 station', press: 'station', to: '#/s/x' };
    const ln = { text: '換語言：中→EN', press: 'lang' };
    const hitsOf = (f) => f.hits.map((h) => [h.key, h.x, h.w]);
    const bare = footSvg(st, ln, '', 41);
    const v = footSvg(st, ln, '', 41, undefined, undefined, false, '0.245.0');
    assert.match(v.source, /<text x="10" y="20" fill="#8a8a8a">v0\.245\.0<\/text>/);
    assert.deepEqual(hitsOf(v), hitsOf(bare));
    assert.ok(!words(bare.source).some((w) => w.startsWith('v')));
    assert.ok(words(footSvg(st, ln, '', 41, undefined, undefined, false, null).source).includes('v?'));
    // Narrow: no room for the version beside both buttons, so it goes and EN stays.
    let cols = 41;
    while (cols > 10 && words(footSvg(st, ln, '', cols, undefined, undefined, false, '0.245.0').source).includes('v0.245.0')) cols--;
    const narrow = footSvg(st, ln, '', cols, undefined, undefined, false, '0.245.0');
    assert.ok(words(narrow.source).includes('EN'));
    assert.deepEqual(hitsOf(narrow), hitsOf(footSvg(st, ln, '', cols)));
    // The idle slot's long words fill 41 columns, so the version gives way to them there and shows at 50.
    const idle = (c) => words(footSvg(null, ln, 'station 未啟動', c, undefined, undefined, false, '0.245.0').source);
    assert.deepEqual(idle(41).filter((w) => w.startsWith('v') || w === '/fankeel' || w === 'EN'), ['/fankeel', 'EN']);
    assert.equal(idle(50)[0], 'v0.245.0');
});

test('swept: a donut drawn once more carries no sweep style, through todoSvg, spendSvg and paneParts', async () => {
    const { todoSvg, spendSvg } = await load('pane-svg');
    const todos = [{ state: 'ready' }, { state: 'blocked' }];
    assert.ok(todoSvg(todos, 'p', true, 41).source.includes('dn-sweep'));
    assert.ok(!todoSvg(todos, 'p', true, 41, 'zh', undefined, true).source.includes('dn-sweep'));
    const cats = { main: { usd: 1.25, share: 100 }, foreground: null, background: null, workflow: null };
    assert.ok(spendSvg(cats, 41, 'zh').source.includes('dn-sweep'));
    assert.ok(!spendSvg(cats, 41, 'zh', { swept: true }).source.includes('dn-sweep'));
    const todoRows = [{ block: 'todo', segs: [seg('▌'), seg('待辦')] }];
    const sweeps = (ps) => ps.some((p) => p.source && p.source.includes('dn-sweep'));
    assert.ok(sweeps(await parts({ todos }, {}, todoRows)));
    assert.ok(!sweeps(await parts({ todos }, { swept: true }, todoRows)));
});
