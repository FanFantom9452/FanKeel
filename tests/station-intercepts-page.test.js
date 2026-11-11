'use strict';
// docs/90-agent/plans/2026-11-11-plan-handover-b-station.md Task 2 (design §1,
// station 攔截摘要; mockup .fankeel/build/2026-11-11-plan-handover/mockup.html,
// block intercepts): 經過 draws 攔截 between the run card and 每輪成本 — total
// and rule count, the hook × rule table with decision chips, the last 10 with
// the digest cut and whole in the title; 沒有攔截 at zero; 攔截日誌讀不到 with
// the message on a failed read; a skeleton before the data has the field.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { page, stringsLeft } = require('./station-module.js');

const T0 = Date.parse('2026-11-11T10:00:00.000Z');
const SID = 'cccccccc-1111-4111-8111-111111111111';
const session = (intercepts) => ({ id: SID, root: 'F:\\ws', project: 'fankeel', pkey: 'F:\\ws/fankeel', task: 'Intercepts', state: 'live', stage: 'build',
    route: ['build'], started: new Date(T0).toISOString(), usd: 1, agentUsd: 0, hasDetail: true, intercepts,
    stages: [{ stage: 'build', from: T0, to: T0 + 40 * 60e3, burn: null, usd: 1, waited: null }] });
const detail = { rows: [], dispatches: [], events: [], tasks: [], compacts: [], points: [{ n: 1, t: T0, y: 1000, model: 'claude-opus-5-5', usd: 0.1 }] };
const rec = (i, o) => Object.assign({ at: new Date(T0 - i * 60e3).toISOString(), session: SID, task: 'task-20261111T131810', agent: 'fankeel-reader',
    stage: 'build', hook: 'guard', rule: 'read-only-agent', decision: 'deny', digest: 'cat > a.js <<EOF ' + i, mode: 'present' }, o);
const TYPICAL = { total: 6, byRule: [
    { hook: 'guard', rule: 'read-only-agent', n: 3, decisions: { deny: 3 } },
    { hook: 'budget', rule: 'return-cap', n: 2, decisions: { deny: 2 } },
    { hook: 'guard', rule: 'preanswer:delete', n: 1, decisions: { ask: 1 } }],
    recent: [rec(0, { rule: 'preanswer:delete', decision: 'ask', agent: 'main', mode: 'preanswer', digest: 'rm -rf .fankeel/build/x/scratch/home' }),
        rec(1), rec(2, { hook: 'budget', rule: 'return-cap' }), rec(3), rec(4, { hook: 'budget', rule: 'return-cap' }), rec(5)] };
const ERR = { total: 0, byRule: [], recent: [], error: 'EISDIR: illegal operation on a directory, read' };

function boot(o) {
    o = o || {};
    const p = page(['session-page.js'], { sessions: [session(null)] });
    p.win.FK_TIP = { attr(label, vals) { return ' data-t="' + label + '|' + vals.join('|') + '"'; } };
    if (o.lang) p.win.FK_I18N = { lang: o.lang };
    const S = p.M['session-page.js'];
    return { S, draw: (ic) => S.page(session(ic), detail, { tab: 'timeline', names: {}, serve: Boolean(o.serve) }) };
}
const block = (html, name) => {
    const i = html.indexOf('data-block="' + name + '"');
    return i < 0 ? null : html.slice(i, html.indexOf('</section>', i));
};

test('攔截 sits between the run card and 每輪成本', () => {
    const html = boot().draw(TYPICAL);
    const run = html.indexOf('data-block="session-run"'), ic = html.indexOf('data-block="intercepts"'), tc = html.indexOf('data-block="turn-cost"');
    assert.ok(run >= 0 && ic > run && tc > ic, [run, ic, tc].join(' '));
});

test('the typical block: total, rule count, one table row a rule with its chips, the recent list newest first', () => {
    const ic = block(boot().draw(TYPICAL), 'intercepts');
    assert.match(ic, /data-state="list"/);
    assert.match(ic, /<b>攔截<\/b><span class="ic-total">6<\/span><span class="ic-unit">次<\/span><span class="gt-hr ic-meta">3 種規則<\/span>/);
    assert.equal((ic.match(/<tr><td class="ic-hook">/g) || []).length, 3);
    assert.match(ic, /<td class="ic-rule">preanswer:delete<\/td><td class="r ic-n"><span class="ic-lab">次數 <\/span>1<\/td>/);
    assert.match(ic, /<span class="chip ic-d deny">deny <b>3<\/b><\/span>/);
    assert.match(ic, /<span class="chip ic-d ask">ask <b>1<\/b><\/span>/);
    assert.match(ic, /<h3 class="ic-sub">最近 6 條<small>新的在上<\/small><\/h3>/);
    assert.equal((ic.match(/<li tabindex="0"/g) || []).length, 6);
    assert.match(ic, /title="rm -rf \.fankeel\/build\/x\/scratch\/home\nguard · preanswer:delete · ask · main · preanswer"/);
    assert.match(ic, /<time class="ic-t" datetime="2026-11-11T10:00:00\.000Z">/);
    assert.match(ic, /<span class="ic-dg">rm -rf \.fankeel\/build\/x\/scratch\/home<\/span><span class="chip ic-d ask">ask<\/span><\/li>/);
});

test('282 across 18 rules: ten recent rows, the total beside them, and the span of days when they cross one', () => {
    const byRule = Array.from({ length: 18 }, (_, i) => ({ hook: 'guard', rule: 'rule-' + i, n: i ? 10 : 112, decisions: i ? { deny: 10 } : { deny: 3, ask: 9, queued: 100 } }));
    const recent = Array.from({ length: 12 }, (_, i) => rec(i * 180));
    const ic = block(boot().draw({ total: 282, byRule, recent }), 'intercepts');
    assert.match(ic, /<span class="ic-total">282<\/span>/);
    assert.match(ic, /18 種規則 · \d\d-\d\d 至 \d\d-\d\d/);
    assert.equal((ic.match(/<li tabindex="0"/g) || []).length, 10);
    assert.match(ic, /最近 10 條<small>共 282 條，新的在上<\/small>/);
    assert.match(ic, /<span class="chip ic-d deny">deny <b>3<\/b><\/span><span class="chip ic-d ask">ask <b>9<\/b><\/span><span class="chip ic-d queued">queued <b>100<\/b><\/span>/);
    assert.match(ic, /<time class="ic-t" datetime="[^"]+">\d\d-\d\d \d\d:\d\d<\/time>/);
});

test('zero, and the bare {total: 0} the spec allows, say 沒有攔截 and what would appear', () => {
    for (const m of [{ total: 0, byRule: [], recent: [] }, { total: 0 }]) {
        const ic = block(boot().draw(m), 'intercepts');
        assert.match(ic, /data-state="empty"/);
        assert.match(ic, /<span class="ic-total z">0<\/span>/);
        assert.match(ic, /<p class="ic-none"><b>沒有攔截<\/b>這裡會列出依 hook 與 rule 的次數/);
        assert.doesNotMatch(ic, /攔截日誌讀不到/);
    }
});

test('a failed read prints 攔截日誌讀不到 and the message, never 沒有攔截; retry is live only when served', () => {
    const served = block(boot({ serve: true }).draw(ERR), 'intercepts');
    assert.match(served, /data-state="error"/);
    assert.match(served, /<div class="ic-err" role="alert"><p><b>攔截日誌讀不到。<\/b><code>EISDIR: illegal operation on a directory, read<\/code>/);
    assert.doesNotMatch(served, /沒有攔截/);
    assert.match(served, /<button type="button" class="btn ic-retry" data-ic-retry="1">重新讀取日誌<\/button>/);
    const still = block(boot().draw(ERR), 'intercepts');
    assert.match(still, /data-ic-retry="1" disabled aria-describedby="ic-off-why">重新讀取日誌<\/button><span class="ic-off" id="ic-off-why">serve 已停，連上後才能重新讀取<\/span>/);
});

test('no intercepts field yet is the loading skeleton', () => {
    for (const m of [null, undefined]) {
        const ic = block(boot().draw(m), 'intercepts');
        assert.match(ic, /data-state="loading"/);
        assert.match(ic, /<div class="ic-skel" role="status" aria-label="讀取攔截日誌…">/);
    }
});

test('a digest is escaped in the row and in its title', () => {
    const ic = block(boot().draw({ total: 1, byRule: [{ hook: 'guard', rule: 'x', n: 1, decisions: { deny: 1 } }], recent: [rec(0, { digest: '<script>alert(1)</script>' })] }), 'intercepts');
    assert.doesNotMatch(ic, /<script>/);
    assert.match(ic, /&lt;script&gt;/);
});

test('English when the page is in English, and every string has English', () => {
    const b = boot({ lang: 'en' });
    assert.match(block(b.draw({ total: 0 }), 'intercepts'), /<b>Intercepts<\/b>[\s\S]*<b>No intercepts<\/b>/);
    assert.match(block(b.draw(ERR), 'intercepts'), /The intercept log could not be read\./);
    assert.deepEqual(stringsLeft('session-page.js', b.S.EN), []);
});

test('a press on 重新讀取日誌 says it is reading, and a button still there after 4 s comes back', () => {
    const on = [], timers = [];
    const el = () => ({ innerHTML: '', textContent: '', className: '', title: '', addEventListener() {} });
    const document = { getElementById: el, createElement: el, head: { appendChild() {} }, querySelectorAll: () => [], querySelector: () => null,
        addEventListener(type, fn) { if (/session-page\.js/.test(new Error().stack)) on.push([type, fn]); } };
    const { win, M } = page(['session-page.js'], { sessions: [] }, { document });
    win.setTimeout = (fn, ms) => { timers.push([fn, ms]); };
    M['session-page.js'].page(session(ERR), detail, { tab: 'timeline', serve: true });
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
    assert.equal(attrs['aria-busy'], undefined);
    assert.equal(b.textContent, '重新讀取日誌');
});

test('session-page.css carries the block\'s rules, logical margins only', () => {
    const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'session-page.css'), 'utf8');
    for (const r of ['.ic{container:ic/inline-size}', '.ic-d.deny,.ic-d.block{', '.ic-rec li{display:grid', '@container ic (max-width:599px){',
        'line-clamp:2', '.ic-retry[aria-busy="true"]', '.ic-skn{', '.ic-err{']) assert.ok(css.includes(r), r);
    const ic = css.slice(css.indexOf('.ic{container'));
    assert.doesNotMatch(ic, /margin-left|margin-right/);
});
