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
    const { V, M, win } = page([], Object.assign({ generatedAt: new Date(NOW).toISOString(), sessions: [S1, S2, S3], quota: { accounts: ACCOUNTS } }, more), extra);
    const ctx = V.daysCtx();
    let draws = 0;
    ctx.draw = () => { draws++; };
    return { D: M['days-page.js'], ctx, win, draws: () => draws };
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
    assert.match(ov.match(/<p class="ovsplit">([\s\S]*?)<\/p>/)[1], /<\/i>工作帳號 \$8\.30<\/span>/);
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
    assert.match(ov, /<\/i>個人 \$1\.40<\/span>/);
    assert.match(ov, /<p class="ova-said" role="status">已記住：<b>個人<\/b>[^<]*<button type="button" data-ren-undo>復原<\/button><\/p>/);
});

test('every string has English, and the new classes have rules in days-page.css', () => {
    const { D } = boot();
    assert.deepEqual(stringsLeft('days-page.js', D.EN), []);
    const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'assets', 'station', 'days-page.css'), 'utf8');
    for (const name of ['.tvu-row', '.tvu-plot', '.tvu-none', '.tvu-empty', '.ova-ren', '.ova-in', '.ova-said', '.fk-tip.ovtip', 'font-variant-numeric:tabular-nums']) {
        assert.ok(css.includes(name), name);
    }
});
