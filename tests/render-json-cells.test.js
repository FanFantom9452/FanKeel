'use strict';
// audit-6 (patrol 2026-11-13): .fankeel/render.json carries the four cells verify could not
// shoot before — the session page's 任務卡 tab, a docs page holding the generated route
// diagram, and the ERD 只看改到的表 view in light and at 412 px. Whether the shots ship is the
// render reviewer's call at verify; this file only holds that the cells exist and say what
// they wait for.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseTargets } = require('../lib/shots.js');
const { parseSteps } = require('../lib/act.js');

const REPO = path.join(__dirname, '..');
const FILE = path.join(REPO, '.fankeel', 'render.json');
const CELLS = ['s-card', 'docs-flow', 'f-gate-verify-schema-only-light', 'f-gate-verify-schema-only-412'];

const text = () => fs.readFileSync(FILE, 'utf8');
const pages = () => new Map(JSON.parse(text()).pages.map((p) => [p.name, p]));
const steps = (p, kind) => (p.act || []).filter((s) => s[kind] !== undefined);

test('the 任務卡 tab cell opens a fixture session on its card tab and waits past loading', () => {
    const p = pages().get('s-card');
    assert.ok(p, 's-card');
    assert.equal(p.url, 'http://127.0.0.1:28890/#/s/f0c05000-0000-4000-8000-000000000006/card');
    for (const f of ['assets/station/session-page.js', 'assets/station/session-page.css', 'lib/gatepage.js', 'tests/fixtures/focus-station.js']) {
        assert.ok(p.src.includes(f), f);
    }
    assert.equal(p.ready, '[data-block="session-card"]:not([data-state="loading"])');
    parseSteps(JSON.stringify(p.act));
    assert.ok(steps(p, 'expect').some((s) => s.expect === '[data-block="session-card"] .tcd-top'));
});

test('the flow diagram cell opens pipeline.md in the docs reader and waits for the route crumbs', () => {
    const p = pages().get('docs-flow');
    assert.ok(p, 'docs-flow');
    assert.equal(p.url, 'http://127.0.0.1:28888/#/docs');
    for (const f of ['assets/station/docs-page.js', 'assets/station/diagram.js', 'assets/station/flows.json', 'docs/02-architecture/pipeline.md']) {
        assert.ok(p.src.includes(f), f);
    }
    assert.equal(p.ready, '#dq');
    parseSteps(JSON.stringify(p.act));
    const typed = steps(p, 'type');
    assert.equal(typed.length, 1);
    assert.equal(typed[0].type, '#dq');
    const ex = steps(p, 'expect');
    assert.ok(ex.some((s) => s.expect === '#rd-t' && s.text === 'pipeline.md'), 'the reader is checked to hold pipeline.md');
    assert.ok(ex.some((s) => s.expect.includes('[data-block="dg-crumbs"]:not([hidden])')), 'the route crumbs are waited for');
    assert.deepEqual(steps(p, 'click').map((s) => s.click), ['#dq', '[data-dk-hit="0"]', '#dlg-read [data-block="dg-crumbs"] .dg-gen']);
});

test('the typed query is found more often in pipeline.md than in any other page under docs/', () => {
    const q = steps(pages().get('docs-flow'), 'type')[0].text;
    assert.ok(q.length > 3, q);
    const docs = path.join(REPO, 'docs');
    let pipe = 0;
    let best = { rel: null, n: 0 };
    for (const rel of fs.readdirSync(docs, { recursive: true })) {
        if (!String(rel).endsWith('.md')) continue;
        const posix = String(rel).split(path.sep).join('/');
        if (posix.startsWith('99-archive/')) continue; // lib/docsearch.js:3-6 searches only reference and decision pages, never the archive
        if (posix.startsWith('90-agent/plans/')) continue; // plan documents quote the cell JSON, so they tie pipeline.md on flow:route
        const n = fs.readFileSync(path.join(docs, rel), 'utf8').split(q).length - 1;
        if (posix === '02-architecture/pipeline.md') pipe = n;
        else if (n > best.n) best = { rel: posix, n };
    }
    assert.ok(pipe > best.n, 'docs/' + best.rel + ' holds the query ' + best.n + ' times, pipeline.md ' + pipe + ': the first search hit may not be pipeline.md');
});

test('the ERD 只看改到的表 view is shot in light and at 412 px by the same walk as the desktop cell', () => {
    const byName = pages();
    const base = byName.get('f-gate-verify-schema-only');
    assert.ok(base, 'f-gate-verify-schema-only');
    const light = byName.get('f-gate-verify-schema-only-light');
    const narrow = byName.get('f-gate-verify-schema-only-412');
    assert.ok(light, 'f-gate-verify-schema-only-light');
    assert.ok(narrow, 'f-gate-verify-schema-only-412');
    for (const p of [light, narrow]) {
        assert.equal(p.url, base.url, p.name);
        assert.deepEqual(p.src, base.src, p.name);
        assert.equal(p.ready, base.ready, p.name);
        assert.deepEqual(p.act, base.act, p.name);
    }
    assert.equal(light.theme, 'light');
    assert.equal(light.viewport, undefined);
    assert.equal(narrow.viewport, '412,900');
    assert.equal(narrow.theme, undefined);
});

test('render.json parses with the four cells, and the walk that sends stays last', () => {
    const t = parseTargets(text());
    for (const n of CELLS) assert.ok(t.pages.has(n), n);
    const names = JSON.parse(text()).pages.map((p) => p.name);
    assert.equal(names[names.length - 1], 'v2-answer');
});

test('audit-9: the J plan tallies the drawn and generated diagrams the three pages hold', () => {
    const flows = require('../lib/flows.js');
    const plan = fs.readFileSync(path.join(REPO, 'docs', '99-archive', '2026-11-12-todo-batch-j-flow-docs.md'), 'utf8');
    const m = /手畫區 (\d+) 個：`docs\/02-architecture\/pipeline\.md` (\d+)、`docs\/01-guide\/design\.md` (\d+)、`docs\/02-architecture\/layout\.md` (\d+)；生成區 (\d+) 個/.exec(plan);
    assert.ok(m, 'the J plan has no 手畫區 tally line');
    const rels = ['docs/02-architecture/pipeline.md', 'docs/01-guide/design.md', 'docs/02-architecture/layout.md'];
    const regions = rels.map((rel) => flows.regionsIn(fs.readFileSync(path.join(REPO, ...rel.split('/')), 'utf8')));
    const hand = regions.map((r) => r.filter((x) => x.name === 'hand').length);
    const generated = regions.reduce((n, r) => n + r.filter((x) => x.name !== 'hand').length, 0);
    assert.deepEqual([Number(m[2]), Number(m[3]), Number(m[4])], hand, 'per page: pipeline.md, design.md, layout.md');
    assert.equal(Number(m[1]), hand.reduce((a, b) => a + b, 0), 'the total is the sum of the pages');
    assert.equal(Number(m[5]), generated);
});
