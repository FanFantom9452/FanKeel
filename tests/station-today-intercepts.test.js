'use strict';
// docs/90-agent/plans/2026-11-11-plan-handover-b-station.md Task 3 (design §1,
// station 攔截摘要; mockup .fankeel/build/2026-11-11-plan-handover/mockup.html,
// block today-intercepts): the last row of 等你回答 says 今日攔截 N from
// gates.todayIntercepts, 今日沒有攔截 at 0, a skeleton before the data has it,
// and the read error with its message; never a link.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { page, stringsLeft } = require('./station-module.js');

const CSS = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'live-page.css'), 'utf8');
const NOW = Date.parse('2026-11-11T09:00:00.000Z');
const waiting = { id: 'a1b2c3d4-0000-4000-8000-000000000001', root: 'F:\\w', project: 'app', pkey: 'F:\\w/app', task: 'Gate open', route: ['survey', 'build'],
    stage: 'build', state: 'live', started: new Date(NOW - 36e5).toISOString(), updated: new Date(NOW - 6e4).toISOString(), usd: 0, agentUsd: 0, gateAt: NOW - 6e4 };
function draw(gates, o) {
    o = o || {};
    const { win } = page(['tip.js', 'live-page.js'], {});
    if (o.lang) win.FK_I18N = { lang: o.lang };
    const S = { sessions: o.sessions || [], unregistered: [], gates };
    return { html: win.FK_LIVE.page(S, { names: {}, now: NOW, serve: Boolean(o.serve) }), EN: win.FK_LIVE.EN };
}
const section = (html, name) => {
    const i = html.indexOf('data-block="' + name + '"');
    return i < 0 ? null : html.slice(i, html.indexOf('</section>', i));
};
const row = (html) => {
    const i = html.indexOf('<div class="sx-icpt');
    return i < 0 ? null : html.slice(i, html.indexOf('</div>', i) + 6);
};

test('今日攔截 N is the last row of 等你回答, grouped in thousands, and not a link', () => {
    const wait = section(draw({ swapped: [], todayIntercepts: 203 }).html, 'live-wait');
    assert.match(wait, /<div class="sx-icpt" data-block="today-intercepts" data-state="count"><span class="l">今日攔截<\/span><b class="ic-today-n">203<\/b><\/div>$/);
    assert.match(row(draw({ swapped: [], todayIntercepts: 12840 }).html), /<b class="ic-today-n">12,840<\/b>/);
    assert.doesNotMatch(row(wait), /<a /);
    assert.equal(section(draw({ swapped: [], todayIntercepts: 203 }).html, 'live-run').indexOf('today-intercepts'), -1);
});

test('with a gate waiting the row follows the session rows', () => {
    const wait = section(draw({ swapped: [], todayIntercepts: 1 }, { sessions: [waiting] }).html, 'live-wait');
    assert.ok(wait.indexOf('class="dlist"') >= 0 && wait.indexOf('data-block="today-intercepts"') > wait.indexOf('class="dlist"'));
});

test('0 says 今日沒有攔截; no figure yet is a skeleton', () => {
    assert.match(row(draw({ swapped: [], todayIntercepts: 0 }).html), /data-state="empty"><span class="l">今日沒有攔截<\/span><\/div>/);
    const loading = row(draw({ swapped: [] }).html);
    assert.match(loading, /data-state="loading" role="status" aria-label="讀取今日攔截"><span class="l">今日攔截<\/span><i class="ic-skn" aria-hidden="true"><\/i>/);
    assert.match(row(draw(undefined).html), /data-state="loading"/);
});

test('a failed read says so with its message and a retry, never a 0', () => {
    const gates = { swapped: [], todayIntercepts: 0, interceptsError: 'EISDIR: <bad>' };
    const served = draw(gates, { serve: true }).html;
    const i = served.indexOf('<div class="sx-icpt err"');
    const err = served.slice(i, served.indexOf('</section>', i));
    assert.match(err, /data-state="error" role="alert"><span class="l">今日攔截<\/span><span class="sx-icpt-why"><b>今天的攔截日誌讀不到。<\/b>EISDIR: &lt;bad&gt;/);
    assert.match(err, /<button type="button" class="btn ic-retry" data-ic-retry="1">重新讀取日誌<\/button>/);
    assert.doesNotMatch(err, /今日沒有攔截|ic-today-n/);
    assert.match(draw(gates).html, /data-ic-retry="1" disabled title="serve 已停，連上後才能重新讀取">/);
});

test('English when the page is in English, and every string has English', () => {
    const d = draw({ swapped: [], todayIntercepts: 0 }, { lang: 'en' });
    assert.match(row(d.html), /No intercepts today/);
    assert.match(row(draw({ swapped: [], todayIntercepts: 4 }, { lang: 'en' }).html), /Intercepted today<\/span><b class="ic-today-n">4<\/b>/);
    assert.deepEqual(stringsLeft('live-page.js', d.EN), []);
});

test('a press on 重新讀取日誌 says it is reading, and a button still there after 4 s comes back', () => {
    const on = [], timers = [];
    const el = () => ({ innerHTML: '', textContent: '', className: '', title: '', addEventListener() {} });
    const document = { getElementById: el, createElement: el, head: { appendChild() {} }, querySelectorAll: () => [], querySelector: () => null, activeElement: null,
        addEventListener(type, fn) { if (/live-page\.js/.test(new Error().stack)) on.push([type, fn]); } };
    const { win } = page(['tip.js', 'live-page.js'], {}, { document });
    win.setTimeout = (fn, ms) => { timers.push([fn, ms]); };
    win.FK_LIVE.page({ sessions: [], unregistered: [], gates: { swapped: [], todayIntercepts: 0, interceptsError: 'x' } }, { names: {}, now: NOW, serve: true });
    const attrs = {};
    const b = { disabled: false, isConnected: true, textContent: '重新讀取日誌', setAttribute(k, v) { attrs[k] = v; }, removeAttribute(k) { delete attrs[k]; } };
    const target = { closest: (sel) => (sel === '[data-ic-retry]' ? b : null) };
    on.filter(([t]) => t === 'click').forEach(([, fn]) => fn({ target }));
    assert.equal(b.disabled, true);
    assert.equal(attrs['aria-busy'], 'true');
    assert.equal(b.textContent, '重新讀取中…');
    const back = timers.find(([, ms]) => ms === 4000);
    assert.ok(back);
    back[0]();
    assert.equal(b.disabled, false);
    assert.equal(b.textContent, '重新讀取日誌');
});

test('live-page.css carries the row\'s rules, logical margins only', () => {
    for (const r of ['.sx-icpt{container:icpt/inline-size', '.sx-icpt .ic-today-n{', '.sx-icpt-why{', '.sx-icpt-why b{', '@container icpt (max-width:599px)']) assert.ok(CSS.includes(r), r);
    assert.doesNotMatch(CSS.slice(CSS.indexOf('.sx-icpt{')), /margin-left|margin-right/);
});
