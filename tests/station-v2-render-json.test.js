'use strict';
// station redesign design §9 第四點（docs/90-agent/plans/2026-11-19-station-redesign-design.md）：
// 重建 assets/station-v2/ 後在新 bundle 上重拍 station 各頁。render.json 拍新外框的四頁——
// 現在、工作（#/work/<id>/<tab>）、檔案（#/files?project&path&mode）、回顧（#/review/<tab>）——改版前的頁
// （#/projects、#/sessions、#/docs、#/spend、#/s/<id>…）只剩 parseRoute 轉址，不再單獨拍。
// 每格的 ready／act 裡的 data-block／data-action 名字都必須在出貨的 bundle 裡，名字一漂移這裡就紅。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseTargets } = require('../lib/shots.js');
const { parseSteps } = require('../lib/act.js');

const FILE = path.join(__dirname, '..', '.fankeel', 'render.json');
const DIR = path.join(__dirname, '..', 'assets', 'station-v2');
const FOCUS = 'http://127.0.0.1:28890/';
const LIVE = 'http://127.0.0.1:28888/';
const GATE_ID = 'f0c05000-0000-4000-8000-000000000001';
const FANKEEL = 'F:\\ymlab\\fankeel';
const WORK_TABS = new Set(['diff', 'gate', 'dispatch', 'trail', 'chat']);
const REVIEW_TABS = ['dashboard', 'explore', 'spend', 'weekly', 'health'];

// [name, url, ready]：新外框每一頁至少一格；回顧的六個子分頁各一格。
const PAGES = [
    ['now', FOCUS + '#/', '[data-block="now-page"]'],
    ['now-412', FOCUS + '#/', '[data-block="now-page"]'],
    ['now-light', FOCUS + '#/prefs', 'button[data-action="theme"]'],
    ['now-empty', 'http://127.0.0.1:28891/#/', '[data-block="now-page"]'],
    ['now-error', '../assets/station-v2/index.html', '[data-block="shell-header"] [role="alert"]'],
    ['palette', FOCUS + '#/', '[data-block="now-page"]'],
    ['work-gate', FOCUS + '#/work/' + GATE_ID + '/gate', '[data-block="gate-page"]'],
    ['work-dispatch', FOCUS + '#/work/' + GATE_ID + '/dispatch', '[data-block="work-dispatch"]'],
    ['work-trail', FOCUS + '#/work/' + GATE_ID + '/trail', '[data-block="work-trail"]'],
    ['files', LIVE + '#/files?' + new URLSearchParams({ project: FANKEEL, path: 'package.json', mode: 'content' }).toString(), '.cm-content .cm-line'],
    ['review', LIVE + '#/review', '[data-block="review"] [data-block="rv-overview"]'],
    ...REVIEW_TABS.map((t) => ['review-' + t, LIVE + '#/review/' + t, '[data-block="review"] [data-block="rv-' + t + '"]']),
];
// '#/settings/': every path under it lands on the plain 偏好 page (route.ts 'settings'), the shot the settings cell already takes.
const OLD = ['#/projects', '#/p/', '#/sessions', '#/docs', '#/spend', '#/s/', '#/live', '#/days', '#/weekly', '#/settings/'];

const text = () => fs.readFileSync(FILE, 'utf8');
const list = () => JSON.parse(text()).pages;
const pages = () => new Map(list().map((p) => [p.name, p]));
const clicks = (p) => (p.act || []).filter((s) => s.click).map((s) => s.click);
const expects = (p) => (p.act || []).filter((s) => s.expect).map((s) => s.expect);
const shipsIn = (bundle, name) => new RegExp(String.raw`(^|[^\w-])` + name + String.raw`([^\w-]|$)`).test(bundle);

test('render.json shoots 現在, 工作, 檔案 and 回顧 at their real hashes and waits for each page', () => {
    const byName = pages();
    for (const [name, url, ready] of PAGES) {
        const p = byName.get(name);
        assert.ok(p, name + ' is not declared');
        assert.equal(p.url, url, name);
        assert.equal(p.ready, ready, name);
        assert.ok(p.src.includes('assets/station-v2/**'), name);
        if (p.act) parseSteps(JSON.stringify(p.act));
    }
    assert.equal(byName.get('now-412').viewport, '412,900');
    for (const n of ['work-dispatch', 'work-trail']) assert.ok(byName.get(n).src.includes('station-ui/src/components/Session.tsx'), n + ' does not list Session.tsx');
    assert.ok(parseTargets(text()).pages.has('work-gate'));
});

test('the work, files and review urls are the shapes hrefOf writes', () => {
    for (const p of list()) {
        const m = p.url.match(/#\/work\/([^/?]+)\/([^/?]+)$/);
        if (m) assert.ok(WORK_TABS.has(m[2]), p.name + ': ' + m[2] + ' is not a work tab');
        const f = p.url.match(/#\/files\?(.*)$/);
        if (f) {
            const q = new URLSearchParams(f[1]);
            assert.ok(q.get('project') && q.get('path'), p.name + ' opens no file');
            assert.ok(['content', 'diff', 'doc'].includes(q.get('mode')), p.name + ': mode ' + q.get('mode'));
        }
        const r = p.url.match(/#\/review\/([^/?]+)$/);
        if (r) assert.ok(REVIEW_TABS.includes(r[1]), p.name + ': ' + r[1] + ' is not a 回顧 sub-tab');
    }
});

test('no page is shot at a pre-redesign hash, and the v2-* rows are gone', () => {
    for (const p of list()) {
        const hash = (p.url.split('#')[1] || '');
        // The phone page keeps its own #/s/<id> (Mobile.tsx tabOf); only the desktop's hashes moved.
        const phone = new URL(p.url, 'http://127.0.0.1/').pathname === '/m';
        for (const o of OLD) assert.ok(phone || !('#' + hash).startsWith(o), p.name + ' still shoots ' + p.url);
        assert.ok(!p.name.startsWith('v2-'), p.name + ' is a pre-redesign v2 row');
    }
});

test('the palette and light pages expect what they shoot', () => {
    const byName = pages();
    assert.deepEqual(clicks(byName.get('palette')), ['button[data-action="open-palette"]']);
    assert.ok(expects(byName.get('palette')).includes('[data-block="cmdk-palette"]'));
    // 主題記在 localStorage，不看 prefers-color-scheme；切換鈕改版後在偏好頁（PrefsNav），
    // 所以先在 #/prefs 按它，再從頂列回現在頁拍。
    const light = byName.get('now-light');
    assert.equal(light.theme, 'light');
    assert.deepEqual(clicks(light), ['button[data-action="theme"]', '[data-block="top-tabs"] a[href="#/"]']);
    assert.ok(expects(light).includes('html:not(.dark)'));
    assert.ok(expects(light).includes('[data-block="now-page"]'));
});

test('every data-block and data-action a station-v2 page waits on or clicks ships in the bundle', () => {
    const bundle = ['app.js', 'editor.js', 'review.js'].map((n) => fs.readFileSync(path.join(DIR, n), 'utf8')).join('\n');
    const missing = [];
    for (const p of list()) {
        if (!p.src || !p.src.includes('assets/station-v2/**')) continue;
        const sels = [p.ready, ...(p.act || []).flatMap((s) => [s.click, s.expect, s.type, s.drag])].filter((s) => typeof s === 'string');
        for (const sel of sels) {
            for (const m of sel.matchAll(/data-(block|action)="([^"]+)"/g)) {
                if (!new RegExp('["\'`]' + m[2].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '["\'`]').test(bundle)) missing.push(p.name + ': ' + m[0]);
            }
        }
    }
    assert.deepEqual(missing, [], 'render.json waits on names the bundle does not ship');
});

// The data-block/data-action check above let f-board-drill keep clicking button[data-bd-tool=…] and
// three ERD cells keep waiting on .se-only>summary after the React pages stopped drawing both: every
// other data-* attribute and class a cell names has to ship too, or the cell only times out at verify.
test('every data-* attribute and class a station-v2 cell waits on or clicks ships in the bundle', () => {
    const bundle = fs.readdirSync(DIR).filter((n) => /\.(js|css)$/.test(n)).map((n) => fs.readFileSync(path.join(DIR, n), 'utf8')).join('\n');
    const missing = [];
    for (const p of list()) {
        if (!p.src || !p.src.includes('assets/station-v2/**')) continue;
        const sels = [p.ready, ...(p.act || []).flatMap((s) => [s.click, s.expect, s.type, s.drag])].filter((s) => typeof s === 'string');
        for (const sel of sels) {
            const bare = sel.replace(/"[^"]*"|'[^']*'/g, '""');
            const names = [...bare.matchAll(/\[(data-[\w-]+)/g), ...bare.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((m) => m[1]);
            for (const n of names) if (!shipsIn(bundle, n)) missing.push(p.name + ': ' + n);
        }
    }
    assert.deepEqual(missing, [], 'render.json waits on names the bundle does not ship');
});

test('a name counts as shipped only whole, not as the prefix or suffix of a longer one', () => {
    const bundle = '.mg-none{}[data-rv-tab]{}';
    assert.ok(shipsIn(bundle, 'mg-none'));
    assert.ok(shipsIn(bundle, 'data-rv-tab'));
    for (const part of ['mg-no', 'data-rv-ta', 'mg', 'data-rv', 'none']) assert.ok(!shipsIn(bundle, part), part);
});
