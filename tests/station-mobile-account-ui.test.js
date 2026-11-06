'use strict';
// The phone's account badge and filter (docs/90-agent/plans/2026-11-06-station-accounts.md Task 6;
// mockup .fankeel/build/2026-11-06-station-accounts/mockup.html, blocks m-account-badge and
// m-account-filter), with the mockup review's fixes: the whole name reachable by touch, names that
// differ only at the end kept apart, every chip state, logical margins, dir="auto" names, and the
// 未登記 group kept with its header when the filter empties it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const P = require('../assets/station/mobile.js');

const NOW = Date.UTC(2026, 10, 6, 12, 0);
const APP = { mode: 'app', open: {} };
const A = '904971ae-67f6-40eb-839b-7a71c3008edd';
const B = '1e4feb89-d534-453c-933a-d6fdfabaec86';
const task = (id, accountId, o) => Object.assign({ id, root: '/r', task: 'T ' + id, project: 'app', stage: 'build', route: ['build'], gate: false, updated: NOW - 6e4,
    state: 'running', attached: false, background: [], last: null, holdUntil: null, machine: 'office', accountId }, o);
const ur = (id, accountId) => ({ id, cwd: 'D:\\w\\' + id, entrypoint: 'cli', name: 'job ' + id, status: 'busy', bridge: false, started: NOW - 6e5, machine: 'office', accountId });
const M = (o) => Object.assign({ host: 'office', at: NOW, device: null, gates: [], stopped: [], done: [], others: [], tasks: [], unregistered: [], rc: { live: [], ended: [] },
    machines: [{ name: 'office', url: null, state: 'on', me: true, seen: NOW, paired: null, refused: false, n: 0 }], accounts: {} }, o);
const home = (m, hash) => P.screen(m, P.parseRoute(hash || '#/'), NOW, APP);

test('parseRoute reads ?a= beside ?m=', () => {
    assert.deepEqual(P.parseRoute('#/?a=1e4feb89'), { view: 'home', id: null, pair: null, acct: '1e4feb89' });
    assert.deepEqual(P.parseRoute('#/?m=lab&a=unknown'), { view: 'home', id: null, pair: null, pick: 'lab', acct: 'unknown' });
    assert.deepEqual(P.parseRoute('#/?a=nothex!!'), { view: 'home', id: null, pair: null });
    assert.deepEqual(P.parseRoute('#/?m=lab'), { view: 'home', id: null, pair: null, pick: 'lab' });
});

test('every row carries its account: the name station.accounts gives, else the first eight in mono', () => {
    const h = home(M({ tasks: [task('t1', A), task('t2', B)], unregistered: [ur('u1', A)], accounts: { '904971ae': '工作' } }));
    assert.equal((h.match(/data-block="m-account-badge"/g) || []).length, 3);
    assert.match(h, /<span class="acct" data-block="m-account-badge" title="帳號：工作（904971ae）">[\s\S]*?<span class="acct-n" dir="auto">工作<\/span>/);
    assert.match(h, /<span class="acct un" data-block="m-account-badge"[^>]*>[\s\S]*?<span class="acct-n">1e4feb89<\/span>/);
});

test('rows that carry no account draw neither badge nor filter', () => {
    assert.doesNotMatch(home(M({ tasks: [task('t1', null)] })), /m-account-badge|m-account-filter/);
});

test('a long name is cut in the middle on the row, whole on its chip', () => {
    const accounts = { '904971ae': '研究室共用帳號-第一組', '1e4feb89': '研究室共用帳號-第二組' };
    const h = home(M({ tasks: [task('t1', A), task('t2', B)], accounts }));
    assert.match(h, /<span class="acct-n" dir="auto">研究室共用帳…第一組<\/span>/);
    assert.match(h, /<span class="acct-n" dir="auto">研究室共用帳…第二組<\/span>/);
    assert.match(h, /data-block="m-account-filter"[\s\S]*?<span class="acf-n" dir="auto">研究室共用帳號-第一組<\/span>/);
});

test('one account with a long name says the whole name once under the title, with no chips', () => {
    const h = home(M({ tasks: [task('t1', B)], accounts: { '1e4feb89': '研究室共用帳號-第二組' } }));
    assert.match(h, /<p class="m-acf-one" data-block="m-account-filter">[\s\S]*?<b dir="auto">研究室共用帳號-第二組<\/b>/);
    assert.doesNotMatch(h, /aria-label="依帳號篩選"/);
});

const TWO = () => M({ tasks: [task('t1', A), task('t2', A), task('t3', B)], unregistered: [ur('u1', A)], accounts: { '904971ae': '工作' } });

test('two accounts: 全部 then one chip an account, counted, each a #/?a= link', () => {
    const h = home(TWO());
    assert.match(h, /<a href="#\/" data-acct="" aria-current="true"><span class="chip"><span class="acf-n">全部<\/span><b class="n">4<\/b>/);
    assert.match(h, /<a href="#\/\?a=904971ae" data-acct="904971ae">[\s\S]*?<b class="n">3<\/b>/);
    assert.match(h, /<a href="#\/\?a=1e4feb89" data-acct="1e4feb89">[\s\S]*?<span class="acf-n mono">1e4feb89<\/span><b class="n">1<\/b>/);
});

test('a pick narrows the lists and keeps 未登記 with its header and a line', () => {
    const h = home(TWO(), '#/?a=1e4feb89');
    assert.match(h, /<a href="#\/\?a=1e4feb89" data-acct="1e4feb89" aria-current="true">/);
    assert.match(h, /T t3/);
    assert.doesNotMatch(h, /T t1|T t2|job u1/);
    assert.match(h, /data-block="list-unregistered"><p class="gh">[\s\S]*?<span class="n">0<\/span>[\s\S]*?<p class="ur-none" role="status">這個帳號沒有未登記的 session<\/p>/);
});

test('a named account with nothing open is a disabled chip; picked, it says so with 看全部帳號', () => {
    const h = home(M({ tasks: [task('t1', A), task('t3', B)], accounts: { '904971ae': '工作', aaaaaaaa: '舊帳號' } }), '#/?a=aaaaaaaa');
    assert.match(h, /<span class="dis" aria-disabled="true"[^>]*><span class="chip">[\s\S]*?舊帳號/);
    assert.match(h, /<p class="m-acf-none" role="status"><span>「舊帳號」現在沒有開著的 session。<\/span><a href="#\/" data-acct="">看全部帳號<\/a><\/p>/);
});

test('an unreadable account is the error state; a computer still loading marks the chips loading', () => {
    const h = home(M({ tasks: [task('t1', A), task('t2', null)],
        machines: [{ name: 'office', state: 'on', me: true, seen: NOW, n: 2 }, { name: 'lab', state: 'wait', me: false, seen: null, n: 0 }] }));
    assert.match(h, /<a href="#\/\?a=unknown" data-acct="unknown" class="err"/);
    assert.match(h, /<span class="acct err" data-block="m-account-badge"/);
    assert.match(h, /<nav class="mf" aria-label="依帳號篩選" aria-busy="true">/);
    assert.match(h, /<p class="m-acf-wait"/);
});

test('RC rows carry the badge too, on a phone where only rc.live carries an account', () => {
    const m = M({ tasks: [task('t1', null)], rc: { live: [Object.assign(ur('u9', B), { kind: 'unreg' })], ended: [] } });
    assert.match(P.screen(m, P.parseRoute('#/rc'), NOW, APP), /data-block="m-rc-live"[\s\S]*?data-block="m-account-badge"/);
});

test('a gate row (等你答) carries the badge', () => {
    const h = home(M({ tasks: [task('g1', A, { gate: true, state: 'gate' }), task('t1', A)] }));
    const ask = h.slice(h.indexOf('data-block="m-home-ask"'), h.indexOf('data-block="m-row-compact"'));
    assert.match(ask, /T g1[\s\S]*?data-block="m-account-badge"/);
});

const STOP = (o) => M(Object.assign({ tasks: [task('t1', A)], stopped: [task('s1', B, { gate: true, state: 'stopped' })] }, o));

test('a stopped row is counted on its account\'s chip', () => {
    assert.match(home(STOP()), /<a href="#\/\?a=1e4feb89" data-acct="1e4feb89">[\s\S]*?<b class="n">1<\/b>/);
});

test('a pick hides another account\'s stopped row and keeps its own', () => {
    const m = STOP({ tasks: [task('t1', A), task('t2', B)] });
    assert.doesNotMatch(home(m, '#/?a=904971ae'), /T s1/);
    assert.match(home(m, '#/?a=1e4feb89'), /T s1/);
});

test('with a computer picked, every account chip keeps m= in its link', () => {
    const h = home(TWO(), '#/?m=office');
    assert.match(h, /<a href="#\/\?m=office&amp;a=1e4feb89" data-acct="1e4feb89">/);
    assert.match(h, /<a href="#\/\?m=office" data-acct="" aria-current="true">/);
});

test('帳號不明 sorts last even with the most rows', () => {
    const h = home(M({ tasks: [task('t1', null), task('t2', null), task('t3', A)] }));
    assert.ok(h.indexOf('data-acct="904971ae"') > 0);
    assert.ok(h.indexOf('data-acct="904971ae"') < h.indexOf('data-acct="unknown"'));
});

test('帳號不明 picked with no such row says so in its own words', () => {
    const h = home(TWO(), '#/?a=unknown');
    assert.match(h, /<p class="m-acf-none" role="status"><span>現在沒有帳號不明的 session。<\/span>/);
});

test('a pick that empties every list still shows 未登記 with its header, not the empty page', () => {
    const h = home(M({ tasks: [task('t1', A)], unregistered: [ur('u1', B)], accounts: { aaaaaaaa: '舊帳號' } }), '#/?a=aaaaaaaa');
    assert.match(h, /data-block="list-unregistered"[\s\S]*?<p class="ur-none" role="status">/);
    assert.doesNotMatch(h, /class="empty"/);
});

test('a pick while one account is open is ignored', () => {
    const h = home(M({ tasks: [task('t1', B)] }), '#/?a=904971ae');
    assert.match(h, /T t1/);
});

test('the css: a scale padding, hover, active, disabled, loading and error states, logical margins', () => {
    const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.css'), 'utf8');
    const rules = css.split('\n').filter((l) => /\.m-acf|\.acct\b|\.acct-n|\.ur-none/.test(l)).join('\n');
    assert.match(rules, /\.m-acf \.mf \.chip\{[^}]*padding:0 16px/);
    assert.doesNotMatch(rules, /padding:0 12px/);
    for (const re of [/\.m-acf \.mf a:hover \.chip\{/, /\.m-acf \.mf a:active \.chip\{/, /\.m-acf \.mf \.dis \.chip\{/, /\.m-acf \.mf\[aria-busy="true"\]/,
        /\.m-acf \.mf a\.err \.chip/, /\.m-acf-none a:active\{/, /\.m-acf-none\{[^}]*margin-inline-end:16px/, /\.acct\{[^}]*margin-inline-end:4px/]) assert.match(rules, re);
    assert.doesNotMatch(rules, /margin:0 16px 0 0/);
});
