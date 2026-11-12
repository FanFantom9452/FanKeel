'use strict';
// todo-batch design §4 第四個 bullet（station 入口; mockup
// .fankeel/build/2026-11-12-todo-batch/mockup.html, block task-card-tab): the
// session page's 任務卡 tab, #/s/<id>/card — each stage a row that reopens its
// report and its gate answer through /station/page; a skeleton before the data
// carries taskRecord, the error with a retry, the timed stages before card.md exists.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { page, stringsLeft } = require('./station-module.js');

const T0 = Date.parse('2026-11-11T10:00:00.000Z');
const SID = 'dddddddd-1111-4111-8111-111111111111';
const DIR = 'docs/90-agent/records/task-20261111T232250';
const LONG = '所有過程這些盡可能都留存下來，每個 GATE 前面寫的 MD 事後都可以重新打開來看，我希望可以還原整個流程。';
const REC = {
    dir: DIR, error: null,
    files: ['card.md', 'design-answer.md', 'design.md', 'survey-answer.md', 'survey.md'],
    answers: { survey: { head: '→Design', answer: 'Go to Design (Recommended)', more: 0 }, design: { head: 'Design→Plan', answer: LONG, more: 1 } },
    card: { title: 'TODO 大批次', ask: '收 35 條 TODO，一次走完。', decide: '照四類切分；拆出 13 個任務群組。', split: 13, intercepts: 23,
        stops: [{ stage: 'survey', date: '2026-11-11', mins: 53, usd: 19.37, report: 'survey.md' }, { stage: 'design', date: '2026-11-12', mins: 103, usd: 14.68, report: 'design.md' }],
        commits: [{ sha: '160b0ae11', subject: 'docs: design <script>x</script>' }], files: ['lib/detail.js', 'lib/gatepage.js', 'TODO.md'] },
};
const session = (taskRecord, o) => Object.assign({ id: SID, root: 'F:\\ws', project: 'fankeel', pkey: 'F:\\ws/fankeel', task: '任務卡測試', state: 'down', stage: 'land',
    route: ['survey', 'design'], started: new Date(T0).toISOString(), usd: 1, agentUsd: 0, hasDetail: false, intercepts: { total: 0, byRule: [], recent: [] },
    stages: [{ stage: 'survey', from: T0, to: T0 + 20 * 60e3, burn: null, usd: 0.5, waited: null }] }, taskRecord === undefined ? {} : { taskRecord }, o);

function boot(o) {
    o = o || {};
    const p = page(['session-page.js'], { sessions: [] }, o.document ? { document: o.document } : undefined);
    if (o.lang) p.win.FK_I18N = { lang: o.lang };
    if (o.hash) p.win.location.hash = o.hash;
    const S = p.M['session-page.js'];
    return { S, win: p.win, draw: (s, opt) => S.page(s, null, Object.assign({ tab: 'card', names: {}, serve: Boolean(o.serve) }, opt)) };
}
const card = (html) => { const i = html.indexOf('data-block="session-card"'); return i < 0 ? null : html.slice(i); };

test('the tabs carry 任務卡, selected on its tab', () => {
    const html = boot().draw(session(REC));
    assert.match(html, new RegExp('<a href="#/s/' + SID + '/card" role="tab" aria-selected="true">任務卡</a>'));
    assert.match(boot().draw(session(REC), { tab: 'timeline' }), new RegExp('<a href="#/s/' + SID + '/card" role="tab" aria-selected="false">任務卡</a>'));
});

test('the router knows card: parseHash, and the whole page booted on #/s/<id>/card', () => {
    global.window = global.window || { STATION: { serve: false, pricesVerified: '2026-09-04' } };
    const V = require('../assets/station/station.js');
    assert.deepEqual(V.parseHash('#/s/' + SID + '/card'), { view: 'session', id: SID, tab: 'card' });
    assert.equal(card(boot().draw(session(REC), { tab: 'timeline' })), null);
    const vm = require('node:vm'), { SRC } = require('./station-src.js');
    const el = () => ({ tagName: 'DIV', innerHTML: '', textContent: '', className: '', title: '', attrs: {}, style: {}, hidden: false, parentNode: null,
        setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
        hasAttribute(k) { return k in this.attrs; }, removeAttribute(k) { delete this.attrs[k]; }, appendChild() {}, addEventListener() {}, focus() {} });
    const els = { page: el() };
    const s = session(REC, { notes: [], claims: [], conflicts: [], days: [], burn: 0, backtracks: 0, updated: T0 });
    const win = { location: { hash: '#/s/' + SID + '/card' }, addEventListener() {}, scrollTo() {}, STATION_DETAIL: {},
        setInterval: () => 1, setTimeout: () => 1, clearTimeout() {}, navigator: { language: 'zh-TW' },
        localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
        STATION: { generatedAt: new Date(T0).toISOString(), configDir: 'C:\\cfg', pricesVerified: '2026-09-24', serve: false, nonce: 'N0NCE',
            projects: [{ root: s.root, gone: false, unreadable: 0, build: [], mapAt: null, docs: [] }],
            profiles: { machine: { values: {}, sources: {}, unreadable: [] }, projects: {} }, profileKeys: {}, classes: {}, sessions: [s] } };
    const doc = { hidden: false, documentElement: el(), body: el(), title: '', head: { appendChild() {} },
        getElementById: (id) => els[id] || (els[id] = el()), addEventListener() {}, createElement: el, querySelectorAll: () => [], querySelector: () => null };
    vm.runInNewContext(SRC, { window: win, document: doc, URLSearchParams, fetch: () => Promise.resolve({ ok: true }), module: { exports: {} } });
    assert.match(els.page.innerHTML, /data-block="session-card"/);
    assert.match(els.page.innerHTML, new RegExp('<a href="#/s/' + SID + '/card" role="tab" aria-selected="true">任務卡</a>'));
});

test('served, each stage reopens its report and its answer', () => {
    const c = card(boot({ serve: true }).draw(session(REC)));
    assert.match(c, /data-state="card"/);
    assert.equal((c.match(/<tr style="--c:var\(--st-/g) || []).length, 2);
    for (const f of ['survey.md', 'design.md', 'design-answer.md']) assert.ok(c.includes('href="/station/page/' + SID + '/' + DIR + '/' + f + '"'), f);
    assert.match(c, /<b>Design→Plan<\/b>所有過程/);
    assert.match(c, /另 1 次回答/);
    assert.match(c, /data-tcd-more="ans"/);
    assert.match(c, /<dd>收 35 條 TODO，一次走完。<\/dd>/);
    assert.match(c, /<b>13<\/b>個拆出的任務/);
    assert.match(c, /途中攔截 23 次/);
});

test('the head total is the sum of the rows, and no HH:MM time is printed', () => {
    const c = card(boot({ serve: true }).draw(session(REC)));
    assert.match(c, /<span class="tcd-when">2026-11-11 至 2026-11-12 · 2 站 · 共 2 小時 36 分<\/span>/);
    assert.match(c, /<tfoot><tr><td class="nm">合計<\/td><td class="r dur">2 小時 36 分<\/td>/);
    assert.doesNotMatch(c, /\b\d{2}:\d{2}\b/);
});

test('not served, a report is named but not a link', () => {
    const c = card(boot().draw(session(REC)));
    assert.doesNotMatch(c, /href="\/station\/page\//);
    assert.match(c, /<a class="tcd-rep" role="link" aria-disabled="true" title="serve 啟動後才能開">報告<\/a>/);
});

test('before card.md, the timed stages: the running one says so', () => {
    const rec = { dir: DIR, error: null, files: ['survey.md'], answers: {}, card: null };
    const c = card(boot({ serve: true }).draw(session(rec, { state: 'live', stage: 'survey' })));
    assert.match(c, /data-state="live"/);
    assert.match(c, /<td class="r dur run">進行中<\/td>/);
    assert.doesNotMatch(c, /不明的時間/);
    assert.match(c, /<dd class="none">還沒有：design 關卡回答後寫在這裡。<\/dd>/);
    assert.match(c, /<dd>任務卡測試<\/dd>/);
    assert.match(c, /還沒有 commit/);
    const none = card(boot({ serve: true }).draw(session(null)));
    assert.match(none, /data-state="live"/);
    assert.match(none, /title="這站還沒寫出報告">報告<\/a>/);
});

test('a skeleton before the data carries it, the error with a retry after a failed read', () => {
    assert.match(card(boot().draw(session(undefined))), /data-state="loading" aria-busy="true"/);
    const bad = { dir: DIR, files: [], card: null, answers: {}, error: 'EACCES: permission denied' };
    const e = card(boot({ serve: true }).draw(session(bad)));
    assert.match(e, /data-state="error"/);
    assert.match(e, /<code>docs\/90-agent\/records\/task-20261111T232250<\/code> EACCES: permission denied/);
    assert.match(e, /<button type="button" class="btn ic-retry" data-ic-retry="1">重新讀取<\/button>/);
    const off = card(boot().draw(session(bad)));
    assert.match(off, /data-ic-retry="1" disabled aria-describedby="cd-off-why">重新讀取<\/button><span class="ic-off" id="cd-off-why">serve 已停，連上後才能重新讀取紀錄<\/span>/);
    for (const x of [e, off]) assert.doesNotMatch(x, /日誌|ic-off-why/);
    const en = card(boot({ lang: 'en' }).draw(session(bad)));
    assert.match(en, />Read again<\/button><span class="ic-off" id="cd-off-why">serve has stopped; reconnect to read the records again<\/span>/);
    assert.doesNotMatch(en, /the log/);
});

// The document's click listener session-page.js adds, and a getElementById whose
// elements record what their classList was told.
function clicker() {
    const on = [], toggled = [];
    const box = (name) => ({ toggle(c, v) { toggled.push([name, c, v]); } });
    const el = (id) => ({ id, innerHTML: '', textContent: '', className: '', title: '', addEventListener() {}, parentNode: { classList: box('parent of ' + id) }, classList: box(id) });
    const document = { getElementById: el, createElement: el, head: { appendChild() {} }, querySelectorAll: () => [], querySelector: () => null,
        addEventListener(type, fn) { if (/session-page\.js/.test(new Error().stack)) on.push([type, fn]); } };
    const press = (html, kind) => {
        const m = new RegExp('data-tcd-more="' + kind + '" data-label="([^"]*)" aria-controls="([^"]+)" aria-expanded="(true|false)"').exec(html);
        const attrs = { 'data-tcd-more': kind, 'data-label': m[1], 'aria-controls': m[2], 'aria-expanded': m[3] };
        const btn = { textContent: '', getAttribute: (k) => (k in attrs ? attrs[k] : null), setAttribute(k, v) { attrs[k] = v; } };
        const target = { closest: (sel) => (sel === '[data-tcd-more]' ? btn : null) };
        on.filter(([t]) => t === 'click').forEach(([, fn]) => fn({ target }));
        return { btn, attrs };
    };
    return { document, press, toggled };
}
const TWELVE = Object.assign({}, REC, { card: Object.assign({}, REC.card, {
    commits: Array.from({ length: 12 }, (_, i) => ({ sha: 'c0ffee' + String(i).padStart(3, '0'), subject: 'commit ' + i })) }) });

test('past ten commits, the rest are folded behind 展開其餘, which opens the list and stays open', () => {
    const k = clicker(), b = boot({ document: k.document });
    const c = card(b.draw(session(TWELVE)));
    assert.equal((c.match(/<li tabindex="0" class="rest">/g) || []).length, 2);
    assert.equal((c.match(/<li tabindex="0">/g) || []).length, 10);
    assert.match(c, /<ol class="tcd-cm" id="[^"]+">/);
    assert.match(c, /data-tcd-more="cm" data-label="展開其餘 2 個 commit"[^>]*aria-expanded="false">展開其餘 2 個 commit<\/button>/);
    const { btn, attrs } = k.press(c, 'cm');
    assert.equal(attrs['aria-expanded'], 'true');
    assert.equal(btn.textContent, '收合');
    assert.deepEqual(k.toggled, [[attrs['aria-controls'], 'open', true]]);
    const again = card(b.draw(session(TWELVE)));
    assert.match(again, /<ol class="tcd-cm open" id="[^"]+">/);
    assert.match(again, /aria-expanded="true">收合<\/button>/);
});

test('what is opened on one session stays closed on another', () => {
    const k = clicker(), b = boot({ document: k.document });
    const OTHER = 'eeeeeeee-2222-4222-8222-222222222222';
    k.press(card(b.draw(session(TWELVE))), 'ans');
    k.press(card(b.draw(session(TWELVE))), 'cm');
    assert.match(card(b.draw(session(TWELVE))), /<td class="ans open">/);
    const other = card(b.draw(session(TWELVE, { id: OTHER })));
    assert.doesNotMatch(other, /class="ans open"|tcd-cm open|aria-expanded="true"/);
});

test('a stop whose cost is unknown prints — and the totals say they leave it out', () => {
    const stops = [REC.card.stops[0], Object.assign({}, REC.card.stops[1], { usd: null })];
    const c = card(boot().draw(session(Object.assign({}, REC, { card: Object.assign({}, REC.card, { stops }) }))));
    const cost = c.match(/<td class="r cost"[^>]*>[^<]*<\/td>/g);
    assert.deepEqual(cost, ['<td class="r cost">$19.37</td>', '<td class="r cost">—</td>', '<td class="r cost" title="不含 1 站不明的花費">$19.37</td>']);
    assert.match(c, /<li class="key" title="不含 1 站不明的花費"><b>\$19\.37<\/b>/);
    const known = card(boot().draw(session(REC)));
    assert.doesNotMatch(known, /不明的花費/);
    assert.match(known, /<td class="r cost">\$34\.05<\/td><td class="rep"><\/td><\/tr><\/tfoot>/);
});

test('before card.md, a timed stage the registry could not price prints — and the totals leave it out', () => {
    const rec = { dir: DIR, error: null, files: [], answers: {}, card: null };
    const stages = [{ stage: 'survey', from: T0, to: T0 + 20 * 60e3, burn: null, usd: 0.5, waited: null },
        { stage: 'design', from: T0 + 20 * 60e3, to: T0 + 50 * 60e3, burn: null, usd: null, waited: null }];
    const c = card(boot().draw(session(rec, { stages })));
    assert.match(c, /data-state="live"/);
    const cost = c.match(/<td class="r cost"[^>]*>[^<]*<\/td>/g);
    assert.deepEqual(cost, ['<td class="r cost">$0.50</td>', '<td class="r cost">—</td>', '<td class="r cost" title="不含 1 站不明的花費">$0.50</td>']);
    assert.match(c, /<li class="key" title="不含 1 站不明的花費"><b>\$0\.50<\/b>/);
    assert.doesNotMatch(c, /不明的時間/);
});

test('a stop whose time is unknown prints — and the head and tfoot totals say they leave it out', () => {
    const stops = [REC.card.stops[0], Object.assign({}, REC.card.stops[1], { mins: null })];
    const rec = Object.assign({}, REC, { card: Object.assign({}, REC.card, { stops }) });
    const c = card(boot().draw(session(rec)));
    assert.match(c, /<td class="r dur">—<\/td>/);
    assert.match(c, /· 2 站 · <span title="不含 1 站不明的時間">共 53 分<\/span><\/span>/);
    assert.match(c, /<td class="nm">合計<\/td><td class="r dur" title="不含 1 站不明的時間">53 分<\/td>/);
    assert.doesNotMatch(card(boot().draw(session(REC))), /不明的時間/);
    assert.match(card(boot({ lang: 'en' }).draw(session(rec))), /title="Leaves out 1 stages whose time is unknown"/);
});

test('what the card holds is escaped', () => {
    const c = card(boot().draw(session(REC)));
    assert.doesNotMatch(c, /<script>/);
    assert.match(c, /&lt;script&gt;/);
});

test('展開全文 stays open through the redraw', () => {
    const k = clicker(), b = boot({ document: k.document });
    const { btn, attrs } = k.press(card(b.draw(session(REC))), 'ans');
    assert.equal(attrs['aria-expanded'], 'true');
    assert.equal(btn.textContent, '收合');
    assert.deepEqual(k.toggled, [['parent of ' + attrs['aria-controls'], 'open', true]]);
    assert.match(card(b.draw(session(REC))), /<td class="ans open">/);
});

test('English when the page is in English, and every string has English', () => {
    const b = boot({ lang: 'en', serve: true });
    const c = card(b.draw(session(REC)));
    assert.match(c, /<b>Task card<\/b>/);
    assert.match(c, /2026-11-11 to 2026-11-12 · 2 stages · 2 h 36 min in all/);
    assert.deepEqual(stringsLeft('session-page.js', b.S.EN), []);
});

test('session-page.css carries the card rules, logical margins only', () => {
    const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'session-page.css'), 'utf8');
    for (const r of ['.tcd{container:tcd/inline-size', '.tcd-when{margin-inline-start:auto', '.tcd-st td.open .tcd-aw{', '@container tcd (max-width:640px){', '.tcd-skel .row{'])
        assert.ok(css.includes(r), r);
    assert.doesNotMatch(css.slice(css.indexOf('.tcd{container')), /margin-left|margin-right/);
});
