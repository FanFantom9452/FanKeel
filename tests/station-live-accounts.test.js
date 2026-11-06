'use strict';
// 進行中's account badge and filter (docs/90-agent/plans/2026-11-06-station-accounts.md Task 5;
// mockup .fankeel/build/2026-11-06-station-accounts/mockup.html, blocks live-account-badge and
// live-account-filter), with the mockup review's fixes: a scale padding, an error state, the
// link's active and disabled states, the 未登記 header kept when the filter empties it, logical
// margins, dir="auto" names, and the pressed button's focus ring outside its fill.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { page, stringsLeft } = require('./station-module.js');

const CSS = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'live-page.css'), 'utf8');
const NOW = Date.parse('2026-11-06T09:00:00.000Z');
const iso = (m) => new Date(NOW - m * 60000).toISOString();
const A = '904971ae-67f6-40eb-839b-7a71c3008edd';
const B = '1e4feb89-d534-453c-933a-d6fdfabaec86';
const s = (id, accountId, o) => Object.assign({ id, root: 'F:\\w', project: 'app', pkey: 'F:\\w/app', task: 'Task ' + id, route: ['survey', 'build'], stage: 'build',
    state: 'live', started: iso(60), updated: iso(5), usd: 0, agentUsd: 0, gateAt: null, accountId }, o);
const u = (id, accountId) => ({ id, cwd: 'D:\\w\\' + id, entrypoint: 'cli', name: 'job ' + id, status: 'idle', bridge: false, started: NOW - 6e5, accountId });
const prof = (v) => ({ machine: { values: { 'station.accounts': v }, sources: {}, unreadable: [] }, projects: {} });

function bound(S, lang) {
    const on = [];
    const el = () => ({ innerHTML: '', textContent: '', className: '', title: '', addEventListener() {} });
    const document = { getElementById: el, createElement: el, head: { appendChild() {} }, querySelectorAll: () => [], querySelector: () => null, activeElement: null,
        addEventListener(type, fn) { if (/live-page\.js/.test(new Error().stack)) on.push([type, fn]); } };
    const { win } = page(['tip.js', 'live-page.js'], {}, { document });
    if (lang) win.FK_I18N = { lang };
    let draws = 0;
    const draw = () => win.FK_LIVE.page(S, { names: {}, now: NOW, redraw: () => { draws += 1; } });
    const pick = (id, disabled) => on.forEach(([t, fn]) => {
        if (t === 'click') fn({ target: { closest: (sel) => (sel === '[data-lv-acct]' ? { disabled: Boolean(disabled), getAttribute: () => id } : null) } });
    });
    return { draw, pick, draws: () => draws, EN: win.FK_LIVE.EN };
}

test('every open row carries its account: the station.accounts name, else the first eight in mono', () => {
    const S = { sessions: [s('aaaa0001', A), s('bbbb0002', B, { state: 'stale' })], unregistered: [u('u1', A)], profiles: prof('4 12:00=花費名;904971ae=工作') };
    const html = bound(S).draw();
    assert.equal((html.match(/data-block="live-account-badge"/g) || []).length, 3);
    assert.match(html, /<span class="lv-acct" data-block="live-account-badge" title="帳號：工作（904971ae）">[\s\S]*?<span class="lv-acct-n" dir="auto">工作<\/span><span class="hm-sr">，帳號<\/span>/);
    assert.match(html, /<span class="lv-acct un" data-block="live-account-badge"[^>]*>[\s\S]*?<span class="lv-acct-n">1e4feb89<\/span>/);
});

test('rows that carry no account draw neither badge nor filter, as before', () => {
    const html = bound({ sessions: [s('aaaa0001', null), s('bbbb0002', null)], unregistered: [u('u1', null)] }).draw();
    assert.doesNotMatch(html, /live-account-badge|live-account-filter/);
});

test('one account draws badges and no filter; two draw the 帳號 seg with counts', () => {
    assert.doesNotMatch(bound({ sessions: [s('aaaa0001', A)], unregistered: [u('u1', A)] }).draw(), /live-account-filter/);
    const html = bound({ sessions: [s('aaaa0001', A), s('bbbb0002', B, { state: 'stale' })], unregistered: [u('u1', A)], profiles: prof('904971ae=工作') }).draw();
    assert.match(html, /<div class="lv-acf" data-block="live-account-filter">/);
    assert.match(html, /<button type="button" data-lv-acct="" data-key="lv-acct-all" aria-pressed="true"><span class="lv-acf-n">全部<\/span><b class="n">3<\/b><\/button>/);
    assert.match(html, /data-lv-acct="904971ae" data-key="lv-acct-904971ae" aria-pressed="false" title="工作">[\s\S]*?<span class="lv-acf-n" dir="auto">工作<\/span><b class="n">2<\/b>/);
    assert.match(html, /data-lv-acct="1e4feb89"[^>]*>[\s\S]*?<span class="lv-acf-n mono">1e4feb89<\/span><b class="n">1<\/b>/);
});

test('a pick narrows every card; 未登記 keeps its header with a line; 全部 brings all back; a disabled one does nothing', () => {
    const S = { sessions: [s('aaaa0001', A), s('bbbb0002', B)], unregistered: [u('u1', A)] };
    const b = bound(S);
    b.draw();
    b.pick('1e4feb89');
    assert.equal(b.draws(), 1, 'a pick redraws');
    const html = b.draw();
    assert.match(html, /data-lv-acct="1e4feb89" data-key="lv-acct-1e4feb89" aria-pressed="true"/);
    assert.ok(html.includes('href="#/s/bbbb0002"'));
    assert.ok(!html.includes('href="#/s/aaaa0001"'));
    assert.match(html, /data-block="live-unreg"[\s\S]*?<span class="kn z">0<\/span>[\s\S]*?<p class="lv-unreg-none" role="status">這個帳號沒有未登記的 session<\/p>/);
    b.pick('aaaaaaaa', true);
    assert.equal(b.draws(), 1, 'a disabled button is not a pick');
    b.pick('');
    assert.ok(b.draw().includes('href="#/s/aaaa0001"'));
});

test('an unreadable account is the error state; a named account with nothing open is disabled', () => {
    const html = bound({ sessions: [s('aaaa0001', A), s('cccc0003', null)], unregistered: [], profiles: prof('904971ae=工作;aaaaaaaa=舊帳號') }).draw();
    assert.match(html, /<button type="button" data-lv-acct="unknown" data-key="lv-acct-unknown" aria-pressed="false" class="err" title="[^"]+">/);
    assert.match(html, /<span class="lv-acct err" data-block="live-account-badge"/);
    assert.match(html, /data-lv-acct="aaaaaaaa"[^>]*disabled>/);
});

test('a picked account whose sessions all went says so, with 看全部帳號', () => {
    const S = { sessions: [s('aaaa0001', A), s('bbbb0002', B)], unregistered: [u('u1', A)], profiles: prof('1e4feb89=研究室') };
    const b = bound(S);
    b.draw();
    b.pick('1e4feb89');
    S.sessions = [s('aaaa0001', A), s('dddd0004', null)];
    assert.match(b.draw(), /<p class="lv-acf-none" role="status"><span class="t">「<b dir="auto">研究室<\/b>」現在沒有開著的 session；用這個帳號在 Desktop 或 CLI 開一個，就會列在這裡。<\/span><button type="button" class="lnk" data-lv-acct="" data-key="lv-acct-back">看全部帳號<\/button><\/p>/);
});

test('a long name is cut in the middle, so two that differ only at the end still read apart', () => {
    const html = bound({ sessions: [s('aaaa0001', A), s('bbbb0002', B)], profiles: prof('904971ae=Lab shared account group one;1e4feb89=Lab shared account group two') }).draw();
    assert.match(html, /<span class="lv-acct-n" dir="auto">Lab shared…one<\/span>/);
    assert.match(html, /<span class="lv-acct-n" dir="auto">Lab shared…two<\/span>/);
});

test('in English the badge and the filter carry no CJK, and every string is keyed', () => {
    const b = bound({ sessions: [s('aaaa0001', A), s('cccc0003', null)], unregistered: [u('u1', B)], profiles: prof('904971ae=work') }, 'en');
    const head = /data-block="live-account-filter"[\s\S]*?<\/div><\/div>/.exec(b.draw())[0];
    assert.doesNotMatch(head, /[\u3400-\u9fff\uff00-\uffef]/);
    assert.deepEqual(stringsLeft('live-page.js', b.EN), []);
});

test('the css: a scale padding, the error, active and disabled states, logical margins, the focus ring outside the fill', () => {
    const rules = CSS.split('\n').filter((l) => /\.lv-acf|\.lv-acct|\.lv-unreg-none/.test(l)).join('\n');
    assert.match(rules, /\.lv-acf \.seg button\{[^}]*padding:0 8px/);
    assert.doesNotMatch(rules, /padding:0 12px/);
    assert.match(rules, /\.lv-acf \.seg button:focus-visible\{outline:2px solid var\(--keel\);outline-offset:2px\}/);
    assert.doesNotMatch(rules, /outline-offset:-2px/);
    for (const re of [/\.lv-acf \.seg button\.err\{/, /\.lv-acf \.lnk:active\{/, /\.lv-acf \.lnk:disabled\{/, /\.lv-acf \.seg button:disabled\{/, /\.lv-acct\{[^}]*margin-inline-end:8px/]) assert.match(rules, re);
});

test('the seg lists most rows first, then 帳號不明, then the named accounts with nothing open', () => {
    const html = bound({ sessions: [s('aaaa0001', A), s('cccc0003', null), s('bbbb0002', B), s('bbbb0005', B)], unregistered: [], profiles: prof('aaaaaaaa=舊帳號') }).draw();
    const head = /data-block="live-account-filter"[\s\S]*?<\/div>/.exec(html)[0];
    assert.deepEqual([...head.matchAll(/data-lv-acct="([^"]+)"/g)].map((m) => m[1]), ['1e4feb89', '904971ae', 'unknown', 'aaaaaaaa']);
});

test('a pick hidden while one account is open is gone, not back when a second opens', () => {
    const S = { sessions: [s('aaaa0001', A), s('bbbb0002', B)], unregistered: [] };
    const b = bound(S);
    b.draw();
    b.pick('1e4feb89');
    S.sessions = [s('aaaa0001', A)];
    assert.doesNotMatch(b.draw(), /live-account-filter/);
    S.sessions = [s('aaaa0001', A), s('bbbb0006', B)];
    const html = b.draw();
    assert.match(html, /data-key="lv-acct-all" aria-pressed="true"/);
    assert.ok(html.includes('href="#/s/aaaa0001"'));
});

test('the css: the badge shrinks, so a long name ellipsises beside the entrypoint and RC', () => {
    const rule = /^\.lv-acct\{[^}]*\}/m.exec(CSS)[0];
    assert.match(rule, /flex:0 1 auto/);
    assert.match(rule, /min-width:0/);
    assert.doesNotMatch(rule, /flex:none/);
    assert.match(CSS, /^\.lv-acct-n\{[^}]*min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap/m);
});
