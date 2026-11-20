'use strict';
// audit-6 (patrol 2026-11-13) added the cells verify could not shoot before: the session page's 任務卡
// tab (s-card), the docs reader's route diagram (docs-flow) and the ERD 只看改到的表 view in light and
// at 412 px. The 2026-11-19 station redesign (docs/90-agent/plans/2026-11-19-station-redesign-design.md
// §1) took #/s/<id>/<tab> and the #/docs reader away: a session lives under 工作 (#/work/<id>/<tab>)
// and the docs open in 檔案. The 工作 tabs stand where s-card stood, and each lists the file that draws
// the block it waits for, so a change there reaches the cell. The React gate page draws no ERD
// (GatePage.tsx shows the report, not the schema redline), so every f-gate-verify-schema* cell went
// too: each shot the same page as f-gate-verify. The settings-archive cells went for the same reason:
// #/settings/detail/archive lands on the plain 偏好 page (route.ts 'settings'), the settings cell's shot.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseTargets } = require('../lib/shots.js');

const REPO = path.join(__dirname, '..');
const FILE = path.join(REPO, '.fankeel', 'render.json');
const GATE = 'http://127.0.0.1:28890/#/work/f0c05000-0000-4000-8000-000000000001/';
// [cell, work tab, the component that draws its ready block, ready]
const WORK = [
    ['work-gate', 'gate', 'station-ui/src/components/GatePage.tsx', '[data-block="gate-page"]'],
    ['work-dispatch', 'dispatch', 'station-ui/src/components/Session.tsx', '[data-block="work-dispatch"]'],
    ['work-trail', 'trail', 'station-ui/src/components/Session.tsx', '[data-block="work-trail"]'],
];

const text = () => fs.readFileSync(FILE, 'utf8');
const pages = () => new Map(JSON.parse(text()).pages.map((p) => [p.name, p]));

test('each 工作 tab cell opens the held-gate fixture session on its tab and lists the file that draws what it waits for', () => {
    const byName = pages();
    for (const [name, tab, file, ready] of WORK) {
        const p = byName.get(name);
        assert.ok(p, name);
        assert.equal(p.url, GATE + tab, name);
        assert.equal(p.ready, ready, name);
        for (const f of [file, 'station-ui/src/components/Work.tsx', 'tests/fixtures/focus-station.js']) {
            assert.ok(p.src.includes(f), name + ' does not list ' + f);
        }
    }
});

test('the cells of the pages the redesign took away are gone', () => {
    const names = new Set(JSON.parse(text()).pages.map((p) => p.name));
    for (const n of ['s-card', 'docs-flow', 'spend', 'v2-answer']) assert.ok(!names.has(n), n + ' is still declared');
});

test('the schema cells are gone with the ERD the gate page no longer draws', () => {
    for (const p of JSON.parse(text()).pages) {
        assert.ok(!p.name.startsWith('f-gate-verify-schema'), p.name + ' is still declared');
        const sels = [p.ready, ...(p.act || []).flatMap((s) => [s.click, s.expect, s.type, s.drag])].filter((s) => typeof s === 'string');
        for (const sel of sels) assert.doesNotMatch(sel, /\.se-/, p.name + ': ' + sel);
    }
});

test('the settings-archive cells are gone with the archive step the 偏好 page does not have', () => {
    for (const p of JSON.parse(text()).pages) assert.ok(!p.name.startsWith('settings-archive'), p.name + ' is still declared');
});

test('render.json parses with the three 工作 tab cells', () => {
    const t = parseTargets(text());
    for (const [n] of WORK) assert.ok(t.pages.has(n), n);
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
