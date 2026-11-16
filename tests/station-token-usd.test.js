'use strict';
// token-composition design §1 and §7 (tune r-0076): 花費's 總覽 gets 按 token 數
// vs 按 USD under its chart and top 5, read from the same `days` rows its total
// reads; each day column gets a tooltip of every account's figure; each
// account a name kept in the machine profile (`station.accounts`).
const test = require('node:test');
const assert = require('node:assert/strict');
const { page, stringsLeft } = require('./station-module.js');
const profile = require('../lib/profile.js');
const tmp = require('./tmp.js');

// Under `serve` the page also asks spend-range.js's report; it never answers here.
const pending = () => new Promise(() => {});
const T = (h, m) => new Date(2026, 9, 30, h, m || 0).getTime();
const NOW = T(12);
const DAY = '2026-10-30';
const KK = ['input', 'output', 'cacheRead', 'cacheWrite1h', 'cacheWrite5m'];
const RATE = { input: 4, output: 20, cacheRead: 0.2, cacheWrite1h: 8, cacheWrite5m: 5 };
// One days row priced at Opus 5.5's rates, as lib/detail.js daysOf writes it.
function day(who, tok, d) {
    const tokens = Object.fromEntries(KK.map((k) => [k, tok[k] || 0]));
    const cost = Object.fromEntries(KK.map((k) => [k, tokens[k] * RATE[k] / 1e6]));
    return { day: d || DAY, stage: 'build', model: 'claude-opus-5-5', who, type: null, tokens, cost, usd: KK.reduce((n, k) => n + cost[k], 0) };
}
const row = (id, account, days) => ({ id, root: 'F:\\ws', project: 'ws', pkey: 'F:\\ws/ws', task: id, state: 'down', account,
    started: new Date(T(9)).toISOString(), updated: new Date(T(10)).toISOString(), days, spans: [], segments: [], bins: [] });
const S1 = row('s1', '4 04:00', [day('main', { input: 1000, output: 5e4, cacheRead: 9e6, cacheWrite1h: 4e5 }), day('agent', { output: 2e4, cacheRead: 2e6, cacheWrite5m: 3e5 })]);
const S2 = row('s2', '4 19:00', [day('main', { output: 1e4, cacheRead: 3e6 }), day('workflow', { output: 5000, cacheWrite5m: 1e5 }), day('main', { cacheRead: 7e6 }, '2026-08-01')]);
// A kept v1 row (lib/station.js keptDays): spend with no split by kind.
const S3 = row('s3', null, [{ day: DAY, stage: null, model: 'claude-opus-5-5', who: 'main', tokens: null, cost: null, usd: 0.75 }]);
const ACCOUNTS = [{ key: '4 04:00', wd: 4, hm: '04:00', span: null, forecast: null, steps7: [], windows: [] },
    { key: '4 19:00', wd: 4, hm: '19:00', span: null, forecast: null, steps7: [], windows: [] }];
function boot(more, extra) {
    const { V, M, win, doc } = page([], Object.assign({ generatedAt: new Date(NOW).toISOString(), sessions: [S1, S2, S3], quota: { accounts: ACCOUNTS } }, more), extra);
    const ctx = V.daysCtx();
    let draws = 0;
    ctx.draw = () => { draws++; };
    return { D: M['days-page.js'], ctx, win, doc, draws: () => draws };
}
const machine = (accounts) => ({ machine: { values: accounts === undefined ? {} : { 'station.accounts': accounts }, sources: {}, unreadable: [] }, projects: {} });
const tick = () => new Promise((r) => setImmediate(r));
const key = (k) => ({ key: k, preventDefault() {} });
// A stand-in element for FK_DAYS.arm(): attributes, classes, focus, a counted
// innerHTML, and the elements each selector the page asks it for finds.
function el(attrs, found) {
    const a = Object.assign({}, attrs), cls = new Set();
    let html = '';
    const e = { writes: 0, width: 400, value: '', style: {}, hidden: false, isConnected: true, offsetWidth: 120, offsetHeight: 60,
        getAttribute: (k) => (Object.hasOwn(a, k) ? a[k] : null),
        setAttribute: (k, v) => { a[k] = String(v); },
        hasAttribute: (k) => Object.hasOwn(a, k),
        querySelectorAll: (s) => { const v = (found || {})[s]; return (typeof v === 'function' ? v() : v) || []; },
        querySelector: (s) => e.querySelectorAll(s)[0] || null,
        classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c), contains: (c) => cls.has(c) },
        getBoundingClientRect: () => ({ left: 100, top: 50, width: e.width, height: 20 }),
        setSelectionRange: (x, y) => { e.sel = [x, y]; },
        focus: () => { focused = e; },
        remove: () => { e.removed = true; } };
    Object.defineProperty(e, 'innerHTML', { get: () => html, set: (v) => { html = v; e.writes++; } });
    return e;
}
let focused = null;
// Puts `found` in the page's document, as what doc.querySelector(All) answers;
// a tooltip the page makes is the last element created.
function mount(doc, win, found) {
    const made = [];
    focused = null;
    win.scrollX = 0;
    win.scrollY = 0;
    const root = el({}, found);
    doc.querySelectorAll = root.querySelectorAll;
    doc.querySelector = root.querySelector;
    doc.createElement = () => { const x = el(); made.push(x); return x; };
    doc.body = { appendChild() {} };
    doc.documentElement = { clientWidth: 1200 };
    return made;
}
const overview = (html) => html.slice(html.indexOf('data-panel="overview"'), html.indexOf('data-panel="quota7"'));
const headTotal = (ov) => Number(ov.match(/<div class="ovnum">\$([\d.]+)/)[1]);
const tvu = (ov) => ov.slice(ov.indexOf('data-block="token-vs-usd"'));

test('合計 USD is the header total for the same range, with and without an account picked', () => {
    const { D, ctx } = boot();
    let ov = overview(D.page({ view: 'days', day: null }, ctx));
    let sec = ov.match(/<section class="tvu" data-block="token-vs-usd" data-usd="([\d.e-]+)"/);
    assert.ok(sec, 'the block is drawn in 總覽');
    assert.ok(ov.indexOf('class="ovtop"') < ov.indexOf('data-block="token-vs-usd"'), 'under the chart and the top 5');
    assert.ok(Math.abs(Number(sec[1]) - headTotal(ov)) < 0.005, sec[1] + ' vs ' + headTotal(ov));
    assert.match(tvu(ov), /沒有成分明細/, 'the kept row has no split, and says so');
    ctx.view.ovacc = '4 19:00';
    ov = overview(D.page({ view: 'days', day: null }, ctx));
    sec = ov.match(/data-block="token-vs-usd" data-usd="([\d.e-]+)"/);
    assert.ok(Math.abs(Number(sec[1]) - 1.4) < 1e-9 && Math.abs(headTotal(ov) - 1.4) < 0.005, sec[1] + ' vs ' + headTotal(ov));
});

test('each row\'s token shares and USD shares sum to 100, and a USD share is cost[k] / Σcost', () => {
    const { D, ctx } = boot();
    D.page({ view: 'days', day: null }, ctx);
    const M = D.tokenUsd([S1, S2, S3], [DAY], null);
    assert.deepEqual(Array.from(M.rows, (r) => r.k), ['main', 'agent', 'all']);
    assert.equal(M.rows[1].tokens.cacheWrite5m, 4e5, 'a workflow\'s agents are agents');
    assert.ok(Math.abs(M.rest - 0.75) < 1e-12);
    for (const r of M.rows) {
        const t = KK.reduce((n, k) => n + r.tokens[k] / r.T * 100, 0);
        const u = KK.reduce((n, k) => n + r.usd[k] / r.U * 100, 0);
        assert.ok(Math.abs(t - 100) <= 0.1 && Math.abs(u - 100) <= 0.1, r.k + ': ' + t + ' / ' + u);
    }
    const all = M.all;
    const cost = KK.reduce((n, k) => n + all.usd[k], 0);
    assert.ok(Math.abs(all.usd.output / all.U - all.usd.output / cost) < 1e-12);
    const legend = [...tvu(overview(D.page({ view: 'days', day: null }, ctx))).matchAll(/<b>([\d.<]+)% → ([\d.<]+)%<\/b>/g)];
    assert.equal(legend.length, 5, 'every kind is in the key');
    assert.ok(Math.abs(legend.reduce((n, m) => n + Number(m[2]), 0) - 100) <= 0.3, 'the key\'s USD shares');
});

test('the key names each kind\'s unit price over cache read from the price table, and the headline the largest USD part', () => {
    const { D, ctx } = boot();
    const block = tvu(overview(D.page({ view: 'days', day: null }, ctx)));
    for (const x of ['20×', '100×', '1×', '40×', '25×']) assert.ok(block.includes('<span class="m">' + x + '</span>'), x);
    assert.match(block, /最大的一塊是 cache write：53\.6%/);
});

test('no agent usage says so in its row; a range with no usage is one empty state', () => {
    const solo = boot({ sessions: [row('m', '4 04:00', [day('main', { output: 10, cacheRead: 100 })])] });
    assert.match(tvu(overview(solo.D.page({ view: 'days', day: null }, solo.ctx))), /<p class="tvu-none">沒有子 agent 用量<\/p>/);
    const none = boot({ sessions: [] });
    const block = tvu(overview(none.D.page({ view: 'days', day: null }, none.ctx)));
    assert.match(block, /這段期間沒有用量/);
    assert.doesNotMatch(block, /tvu-row/);
});

test('a day column\'s tooltip lists every account with its figure and share, then the total; an empty day says so', () => {
    const { D, ctx } = boot();
    D.page({ view: 'days', day: null }, ctx);
    const i = ctx.DAYS.indexOf(DAY);
    const html = D.dayTipHtml(i);
    assert.match(html, /04:00 帳號<\/span><em>\$8\.30<\/em><em>79%<\/em>/);
    assert.match(html, /19:00 帳號<\/span><em>\$1\.40<\/em><em>13%<\/em>/);
    assert.match(html, /未知<\/span><em>\$0\.75<\/em>/);
    assert.match(html, /合計<\/span><em>\$10\.45<\/em>/);
    assert.match(D.dayTipHtml(i - 1), /這天沒有花費/);
});

test('a renamed account survives a reload: the name read back from the machine profile labels its split and its 帳號 button', () => {
    const cfg = tmp('fankeel-tvu-names-');
    assert.equal(profile.write(profile.machineFile(cfg), 'station.accounts', '4 04:00=工作帳號').ok, true);
    const { D, ctx } = boot({ serve: true, profiles: { machine: profile.read(null, cfg), projects: {} } }, { fetch: pending });
    const ov = overview(D.page({ view: 'days', day: null }, ctx));
    assert.match(ov.match(/<p class="ovsplit">([\s\S]*?)<\/p>/)[1], /<span class="ova-name" dir="auto">工作帳號<\/span><span class="ova-usd">\$8\.30<\/span>/);
    assert.match(ov, /data-v="4 04:00" aria-pressed="false">工作帳號<\/button>/);
    assert.match(ov, /data-ren="4 04:00"/);
    assert.match(ov, /data-ren="4 19:00"/);
    assert.doesNotMatch(ov, /data-ren="unknown"/, 'the unknown sessions have no name to give');
    const plain = boot();
    assert.doesNotMatch(overview(plain.D.page({ view: 'days', day: null }, plain.ctx)), /data-ren=/, 'no server, no rename');
});

test('renaming posts station.accounts with scope=machine, shows it at once, and offers 復原', async () => {
    const calls = [];
    const fetch = (url, init) => { if (url !== 'profile') return pending(); calls.push([url, String(init.body)]); return Promise.resolve({ ok: true }); };
    const { D, ctx, draws } = boot({ serve: true, nonce: 'n1' }, { fetch });
    D.page({ view: 'days', day: null }, ctx);
    await D.rename('4 19:00', '個人', ctx);
    assert.equal(calls.length, 1);
    assert.equal(calls[0][0], 'profile');
    const body = new URLSearchParams(calls[0][1]);
    assert.deepEqual([body.get('nonce'), body.get('scope'), body.get('key'), body.get('value')], ['n1', 'machine', 'station.accounts', '4 19:00=個人']);
    assert.equal(ctx.S.profiles.machine.values['station.accounts'], '4 19:00=個人');
    assert.ok(draws() >= 2);
    const ov = overview(D.page({ view: 'days', day: null }, ctx));
    assert.match(ov, /<span class="ova-name" dir="auto">個人<\/span><span class="ova-usd">\$1\.40<\/span>/);
    assert.match(ov, /<p class="ova-said" role="status">已記住：<b>個人<\/b>[^<]*<button type="button" data-ren-undo>復原<\/button><\/p>/);
});

test('every string has English, and the new classes have rules in days-page.css', () => {
    const { D } = boot();
    assert.deepEqual(stringsLeft('days-page.js', D.EN), []);
    const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'assets', 'station', 'days-page.css'), 'utf8');
    for (const name of ['.tvu-row', '.tvu-plot', '.tvu-none', '.tvu-empty', '.ova-ren', '.ova-in', '.ova-said', '.ova-acc', '.ova-id', '.ova-uid', '.fk-tip.ovtip', 'font-variant-numeric:tabular-nums']) {
        assert.ok(css.includes(name), name);
    }
});

test('a custom account name in the 總覽 label is escaped like everywhere else it is shown', () => {
    const { D, ctx } = boot({ profiles: machine('4 04:00=<b>x</b>') });
    ctx.view.ovacc = '4 04:00';
    const ov = overview(D.page({ view: 'days', day: null }, ctx));
    assert.match(ov, /<div class="l">[^<]* · &lt;b&gt;x&lt;\/b&gt;<\/div>/);
});

test('a day column takes focus with its tooltip, moves with the arrows, keeps the tooltip over a redraw and Esc hides it', () => {
    const { D, ctx, doc, win } = boot();
    D.page({ view: 'days', day: null }, ctx);
    const i = ctx.DAYS.indexOf(DAY);
    const columns = () => ctx.DAYS.map((d) => el({}, { title: [Object.assign(el(), { textContent: d + ' $1' })] }));
    let hits = columns();
    const found = { '[data-block="tab-overview"]': [el({}, { '.ovsvg': () => [el({}, { '.hit': hits })] })], '.ovsvg .hit.on': () => hits.filter((h) => h.classList.contains('on')) };
    const made = mount(doc, win, found);
    D.arm();
    assert.equal(hits[i].getAttribute('tabindex'), '0');
    assert.equal(hits[i].getAttribute('aria-label'), DAY + ' $1', 'the tooltip says what <title> said');
    assert.equal(hits[i].querySelector('title').removed, true);
    hits[i].onfocus();
    const tip = made[made.length - 1];
    assert.equal(tip.className, 'fk-tip ovtip');
    assert.equal(tip.innerHTML, D.dayTipHtml(i));
    assert.equal(tip.hidden, false);
    hits[i].onkeydown(key('ArrowRight'));
    assert.equal(focused, null, 'the last day has no next column');
    hits[i].onkeydown(key('ArrowLeft'));
    assert.equal(focused, hits[i - 1]);
    hits = columns();
    D.arm();
    assert.ok(hits[i].classList.contains('on'), 'the redraw\'s column under the tooltip is the one marked');
    hits[i].onkeydown(key('Escape'));
    assert.equal(tip.hidden, true);
    assert.equal(hits.filter((h) => h.classList.contains('on')).length, 0);
});

test('the token-vs-usd bars are drawn once and a redraw that would draw the same leaves them, so a focused segment keeps focus', () => {
    const { D, ctx, doc, win } = boot();
    D.page({ view: 'days', day: null }, ctx);
    const svgs = {};
    const rows = ['main', 'agent', 'all'].map((k) => el({ 'data-row': k }, { svg: [svgs[k] = el()] }));
    mount(doc, win, { '[data-block="tab-overview"]': [el()], '[data-block="token-vs-usd"] .tvu-row': rows });
    D.arm();
    assert.equal(svgs.main.getAttribute('viewBox'), '0 0 400.0 62');
    assert.match(svgs.main.innerHTML, /<g clip-path="url\(#tvu-mainb\)"><rect /);
    D.arm();
    assert.deepEqual(Object.values(svgs).map((s) => s.writes), [1, 1, 1]);
    svgs.main.width = 300;
    D.arm();
    assert.deepEqual(Object.values(svgs).map((s) => s.writes), [2, 1, 1], 'a new width is drawn again');
    assert.equal(svgs.main.getAttribute('viewBox'), '0 0 300.0 62');
});

test('the pencil opens the name box; Enter saves it with = ; and line breaks spaced out and at most 24 characters, focus back on the pencil', async () => {
    const calls = [];
    const fetch = (url, init) => { if (url !== 'profile') return pending(); calls.push(new URLSearchParams(String(init.body))); return Promise.resolve({ ok: true }); };
    const { D, ctx, doc, win } = boot({ serve: true, nonce: 'n1' }, { fetch });
    D.page({ view: 'days', day: null }, ctx);
    const pencil = el({ 'data-ren': '4 19:00' });
    const found = { '[data-block="tab-overview"]': [el({}, { '[data-ren]': [pencil] })] };
    mount(doc, win, found);
    D.arm();
    pencil.onclick();
    assert.match(overview(D.page({ view: 'days', day: null }, ctx)), /<input class="ova-in" data-ren-in="4 19:00" maxlength="24" value="19:00 帳號"/);
    const inp = Object.assign(el(), { value: '19:00 帳號' });
    const again = el({ 'data-ren': '4 19:00' });
    found['[data-block="tab-overview"]'] = [el({}, { '[data-ren-in]': [inp] })];
    found['[data-ren="4 19:00"]'] = [again];
    D.arm();
    assert.equal(focused, inp);
    assert.deepEqual(inp.sel, [8, 8], 'the caret at the end');
    inp.value = ' a=b;c\nd 一二三四五六七八九十一二三四五六七八九十 ';
    inp.oninput();
    inp.onkeydown(key('Enter'));
    await tick();
    assert.equal(calls.length, 1);
    assert.equal(calls[0].get('value'), '4 19:00=a b c d 一二三四五六七八九十一二三四五六');
    assert.equal(focused, again);
    assert.doesNotMatch(overview(D.page({ view: 'days', day: null }, ctx)), /data-ren-in=/, 'the box is closed');
});

test('a refused or failed write puts the old name back and says it was not saved, with no 復原', async () => {
    const no = boot({ serve: true, profiles: machine('4 04:00=工作帳號') }, { fetch: (url) => (url === 'profile' ? Promise.resolve({ ok: false }) : pending()) });
    no.D.page({ view: 'days', day: null }, no.ctx);
    const p = no.D.rename('4 04:00', '新名', no.ctx);
    assert.equal(no.ctx.S.profiles.machine.values['station.accounts'], '4 04:00=新名', 'shown at once');
    await p;
    assert.equal(no.ctx.S.profiles.machine.values['station.accounts'], '4 04:00=工作帳號');
    const ov = overview(no.D.page({ view: 'days', day: null }, no.ctx));
    assert.match(ov, /<span class="ova-name" dir="auto">工作帳號<\/span><span class="ova-usd">\$8\.30<\/span>/);
    assert.match(ov, /<p class="ova-said" role="status">名稱沒有存成功，頁面仍是舊的名字。<\/p>/);
    const down = boot({ serve: true }, { fetch: (url) => (url === 'profile' ? Promise.reject(new Error('down')) : pending()) });
    down.D.page({ view: 'days', day: null }, down.ctx);
    await down.D.rename('4 19:00', '個人', down.ctx);
    assert.equal(Object.hasOwn(down.ctx.S.profiles.machine.values, 'station.accounts'), false, 'no key before, none after');
});

test('the default name clears the account\'s name, and 復原 writes the one it had back', async () => {
    const calls = [];
    const fetch = (url, init) => { if (url !== 'profile') return pending(); calls.push(new URLSearchParams(String(init.body)).get('value')); return Promise.resolve({ ok: true }); };
    const { D, ctx, doc, win } = boot({ serve: true, profiles: machine('4 19:00=個人') }, { fetch });
    D.page({ view: 'days', day: null }, ctx);
    await D.rename('4 19:00', ' 19:00 帳號 ', ctx);
    assert.deepEqual(calls, ['']);
    let ov = overview(D.page({ view: 'days', day: null }, ctx));
    assert.match(ov, /已改回預設名稱 <b>19:00 帳號<\/b>。<button type="button" data-ren-undo>復原<\/button>/);
    assert.match(ov, /<span class="ova-name" dir="auto">19:00 帳號<\/span><span class="ova-usd">\$1\.40<\/span>/);
    const undo = el();
    mount(doc, win, { '[data-block="tab-overview"]': [el({}, { '[data-ren-undo]': [undo] })] });
    D.arm();
    undo.onclick();
    await tick();
    assert.deepEqual(calls, ['', '4 19:00=個人']);
    ov = overview(D.page({ view: 'days', day: null }, ctx));
    assert.match(ov, /<span class="ova-name" dir="auto">個人<\/span><span class="ova-usd">\$1\.40<\/span>/);
});

test('days-page.css has no stray Markdown fence, and .tvu is a rule of its own', () => {
    const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'assets', 'station', 'days-page.css'), 'utf8');
    assert.equal(css.indexOf('```'), -1);
    const bare = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const at = bare.indexOf('.tvu{container-type:inline-size');
    assert.ok(at >= 0);
    assert.match(bare.slice(0, at), /(^|\})\s*$/, 'what comes before .tvu{ is the end of a rule');
});
