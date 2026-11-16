'use strict';
// account-record design §3 and §4 (docs/90-agent/plans/2026-11-16-account-record.md Task 3):
// each account carries the uuids its 7d reset was read with, the 花費 overview shows the
// first eight of each beside the reset, and a name given there is written under the reset
// key and each uuid's first eight, so 進行中's badge shows the same name.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const quota = require('../lib/quota.js');
const tmp = require('./tmp.js');
const { page } = require('./station-module.js');

const A = '904971ae-67f6-40eb-839b-7a71c3008edd';
const B = '1e4feb89-d534-453c-933a-d6fdfabaec86';
const FRI = new Date(2026, 10, 20, 12, 0, 0).getTime(); // a Friday 12:00
const THU = new Date(2026, 10, 19, 19, 0, 0).getTime(); // a Thursday 19:00

test('accountsOf lists the uuids each 7d reset was read with, most readings first', () => {
    const at = new Date(2026, 10, 16, 9, 0).getTime();
    const r = (m, session, account, sevenResets) => ({ at: at + m * 60e3, session, account, five: 1, fiveResets: null, seven: 10 + m, sevenResets });
    const { accounts } = quota.accountsOf([r(0, 's1', B, FRI), r(1, 's1', A, FRI), r(2, 's2', A, FRI), r(3, 's3', null, FRI), r(4, 's4', null, THU)]);
    assert.deepEqual(accounts.map((a) => [a.key, a.uuids]), [['4 19:00', []], ['5 12:00', [A, B]]]);
});

test('quotaOf carries each account\'s uuids to the page', () => {
    const root = tmp('fankeel-account-record-');
    const dir = path.join(root, '.fankeel', 'build', 'limits');
    fs.mkdirSync(dir, { recursive: true });
    const line = (m, account, reset) => JSON.stringify(Object.assign({ at: new Date(2026, 10, 16, 9, m).toISOString(), task: 'x', stage: 'build', five: 10,
        fiveResets: new Date(2026, 10, 16, 12, 0).toISOString(), seven: 20 + m, sevenResets: new Date(reset).toISOString() }, account ? { account } : {})) + '\n';
    fs.writeFileSync(path.join(dir, 's1.jsonl'), line(0, A, FRI) + line(1, A, FRI));
    fs.writeFileSync(path.join(dir, 's2.jsonl'), line(2, null, THU));
    const q = quota.quotaOf([root], new Date(2026, 10, 16, 10, 0).getTime());
    assert.deepEqual(q.accounts.map((a) => [a.key, a.uuids]), [['4 19:00', []], ['5 12:00', [A]]]);
});

const NOW = new Date(2026, 9, 30, 12).getTime();
const tokens = { input: 0, output: 50000, cacheRead: 0, cacheWrite1h: 0, cacheWrite5m: 0 };
const cost = { input: 0, output: 1, cacheRead: 0, cacheWrite1h: 0, cacheWrite5m: 0 };
const sess = (id, account) => ({ id, root: 'F:\\ws', project: 'ws', pkey: 'F:\\ws/ws', task: id, state: 'down', account,
    started: new Date(NOW - 3 * 3600e3).toISOString(), updated: new Date(NOW - 2 * 3600e3).toISOString(),
    days: [{ day: '2026-10-30', stage: 'build', model: 'claude-opus-5-5', who: 'main', type: null, tokens, cost, usd: 1 }], spans: [], segments: [], bins: [] });
const ACCOUNTS = [{ key: '4 19:00', wd: 4, hm: '19:00', uuids: [], span: null, forecast: null, steps7: [], windows: [] },
    { key: '5 12:00', wd: 5, hm: '12:00', uuids: [A, B], span: null, forecast: null, steps7: [], windows: [] }];
const pending = () => new Promise(() => {});
const overview = (html) => html.slice(html.indexOf('data-panel="overview"'), html.indexOf('data-panel="quota7"'));
function boot(more, extra) {
    const { V, M } = page([], Object.assign({ generatedAt: new Date(NOW).toISOString(), sessions: [sess('s1', '5 12:00'), sess('s2', '4 19:00')], quota: { accounts: ACCOUNTS } }, more), Object.assign({ fetch: pending }, extra));
    const ctx = V.daysCtx();
    ctx.draw = () => {};
    return { D: M['days-page.js'], ctx };
}
const UID = (u) => '<span class="ova-uid" title="帳號 uuid 的前 8 碼">' + u + '</span>';

test('the overview\'s account line shows the reset and the first eight of every uuid, the reset alone when there is none', () => {
    const { D, ctx } = boot({ serve: true });
    const ov = overview(D.page({ view: 'days', day: null }, ctx));
    assert.ok(ov.includes('<small class="ova-id">週五 12:00 重置<span class="ova-sep" aria-hidden="true"> · </span>' + UID('904971ae') + ' / ' + UID('1e4feb89') + '</small>'), ov);
    assert.ok(ov.includes('<small class="ova-id">週四 19:00 重置</small>'), ov);
    assert.match(ov, /data-action="rename-account"/);
});

test('a name given on 花費 is written under the reset key and each uuid\'s first eight, and clearing it clears all three', async () => {
    const calls = [];
    const fetch = (url, init) => { if (url !== 'profile') return pending(); calls.push(new URLSearchParams(String(init.body)).get('value')); return Promise.resolve({ ok: true }); };
    const { D, ctx } = boot({ serve: true, nonce: 'n1' }, { fetch });
    D.page({ view: 'days', day: null }, ctx);
    await D.rename('5 12:00', '我的 Max', ctx);
    assert.deepEqual(calls, ['5 12:00=我的 Max;904971ae=我的 Max;1e4feb89=我的 Max']);
    await D.rename('5 12:00', '', ctx);
    assert.deepEqual(calls.slice(1), ['']);
});

test('a name set under a uuid alone does not label its account on 花費, only the reset key does', () => {
    const prof = { machine: { values: { 'station.accounts': '904971ae=工作' }, sources: {}, unreadable: [] }, projects: {} };
    const { D, ctx } = boot({ serve: true, profiles: prof });
    const ov = overview(D.page({ view: 'days', day: null }, ctx));
    assert.doesNotMatch(ov, /工作/);
    const byReset = boot({ serve: true, profiles: { machine: { values: { 'station.accounts': '5 12:00=工作' }, sources: {}, unreadable: [] }, projects: {} } });
    assert.match(overview(byReset.D.page({ view: 'days', day: null }, byReset.ctx)), /<span class="ova-name" dir="auto">工作<\/span>/);
});

test('進行中 names the session by the name 花費 wrote, found by the uuid', async () => {
    const fetch = (url) => (url === 'profile' ? Promise.resolve({ ok: true }) : pending());
    const { D, ctx } = boot({ serve: true, nonce: 'n1' }, { fetch });
    D.page({ view: 'days', day: null }, ctx);
    await D.rename('5 12:00', '我的 Max', ctx);
    const value = ctx.S.profiles.machine.values['station.accounts'];
    const el = () => ({ innerHTML: '', textContent: '', className: '', title: '', addEventListener() {} });
    const document = { getElementById: el, createElement: el, head: { appendChild() {} }, querySelectorAll: () => [], querySelector: () => null, activeElement: null, addEventListener() {} };
    const { win } = page(['tip.js', 'live-page.js'], {}, { document });
    const live = { id: 'aaaa0001', root: 'F:\\w', project: 'app', pkey: 'F:\\w/app', task: 'Task', route: ['survey', 'build'], stage: 'build',
        state: 'live', started: new Date(NOW - 3600e3).toISOString(), updated: new Date(NOW - 300e3).toISOString(), usd: 0, agentUsd: 0, gateAt: null, accountId: A };
    const html = win.FK_LIVE.page({ sessions: [live], unregistered: [], profiles: { machine: { values: { 'station.accounts': value }, sources: {}, unreadable: [] }, projects: {} } },
        { names: {}, now: NOW, redraw() {} });
    assert.match(html, /<span class="lv-acct-n" dir="auto">我的 Max<\/span>/);
});

test('the rename box carries the reset · uuid label tied to its input, and the key hint the input points at', () => {
    const { V, M, doc } = page([], { generatedAt: new Date(NOW).toISOString(), serve: true, sessions: [sess('s1', '5 12:00')], quota: { accounts: ACCOUNTS } }, { fetch: pending });
    const D = M['days-page.js'], ctx = V.daysCtx();
    ctx.draw = () => {};
    D.page({ view: 'days', day: null }, ctx);
    const pencil = { getAttribute: () => '5 12:00' };
    const root = { querySelectorAll: (s) => (s === '[data-ren]' ? [pencil] : []), querySelector: () => null };
    doc.querySelector = () => root;
    D.arm();
    pencil.onclick();
    const ov = overview(D.page({ view: 'days', day: null }, ctx));
    const id = /<input class="ova-in"[^>]* id="([^"]+)"/.exec(ov);
    assert.ok(id, ov);
    assert.match(ov, /<span class="ova-acc ova-editing"><label class="ova-id" for="/);
    assert.ok(ov.includes('<label class="ova-id" for="' + id[1] + '">週五 12:00 重置'), ov);
    assert.ok(ov.includes('aria-describedby="' + id[1] + '-k"'), ov);
    assert.ok(ov.includes('<small class="ova-keys" id="' + id[1] + '-k">Enter 存 · Esc 取消 · 清空改回 '), ov);
});

test('a name only a uuid carries does not name the account, so entering it writes the reset key', async () => {
    const calls = [];
    const fetch = (url, init) => { if (url !== 'profile') return pending(); calls.push(new URLSearchParams(String(init.body)).get('value')); return Promise.resolve({ ok: true }); };
    const prof = { machine: { values: { 'station.accounts': '904971ae=工作' }, sources: {}, unreadable: [] }, projects: {} };
    const { D, ctx } = boot({ serve: true, nonce: 'n1', profiles: prof }, { fetch });
    D.page({ view: 'days', day: null }, ctx);
    await D.rename('5 12:00', '工作', ctx);
    assert.deepEqual(calls, ['904971ae=工作;5 12:00=工作;1e4feb89=工作']);
});

test('two accounts sharing a uuid: naming one leaves the other unnamed and posts no key for the shared uuid', async () => {
    const calls = [];
    const fetch = (url, init) => { if (url !== 'profile') return pending(); calls.push(new URLSearchParams(String(init.body)).get('value')); return Promise.resolve({ ok: true }); };
    const C = 'c0ffee0011223344';
    const accounts = [{ key: '5 12:00', wd: 5, hm: '12:00', uuids: [A, C], span: null, forecast: null, steps7: [], windows: [] },
        { key: '5 03:00', wd: 5, hm: '03:00', uuids: [A], span: null, forecast: null, steps7: [], windows: [] }];
    const { D, ctx } = boot({ serve: true, nonce: 'n1', quota: { accounts } }, { fetch });
    D.page({ view: 'days', day: null }, ctx);
    await D.rename('5 12:00', '甲', ctx);
    assert.deepEqual(calls, ['5 12:00=甲;c0ffee00=甲']);
    const ov = overview(D.page({ view: 'days', day: null }, ctx));
    assert.match(ov, /<span class="ova-name" dir="auto">甲<\/span>/);
    assert.ok(ov.includes('data-v="5 03:00" aria-pressed="false">週五 03:00 重置<'), '5 03:00 stays unnamed');
    await D.rename('5 12:00', '', ctx);
    assert.deepEqual(calls.slice(1), ['']);
});

const dayCss = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'days-page.css'), 'utf8');
test('at 720px and narrower the split dot goes and the splits stack', () => {
    assert.match(dayCss, /@media \(max-width:720px\)\{\.ovsplit>\.dot\{display:none\}\.ovsplit\{flex-direction:column;gap:4px\}\}/);
});
test('on touch the rename field is 16px text and 44px tall', () => {
    assert.match(dayCss, /@media \(pointer:coarse\)\{\.ova-in\{font-size:16px;height:44px\}\}/);
});
