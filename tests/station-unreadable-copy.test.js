'use strict';
// station-84: "讀不到 {p}：檔案在，但打不開。" named neither a cause nor a next step.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

global.window = { STATION: { serve: false, pricesVerified: '2026-09-04' } };
const V = require('../assets/station/station.js');
const { page } = require('./station-module.js');
const { parseReport, derive } = require('../lib/gatereport.js');

const F = page(['focus-page.js'], {}).M['focus-page.js'];
const ASSETS = path.join(__dirname, '..', 'assets', 'station');
const SID = 'efefefef-9999-4999-8999-999999999999';
const ROW = { id: SID, task: 'focus page', stage: 'plan', route: ['survey', 'plan', 'build', 'verify', 'land'], state: 'live', step: 2, steps: 5 };
const NEXT = '檢查檔案權限或有沒有被其他程式鎖住，再重新整理頁面。';
const NEXT_EN = 'Check its permissions or whether another program has it locked, then reload the page.';

test('the focus plan tab names the cause and the next step when the plan will not open', () => {
    const tasks = [{ plan: 'docs/plans/x.md', error: 'unreadable', ledgerLines: 0, tasks: [], groups: [], unmatched: [] }];
    const html = F.page({ sessions: [ROW] }, { [SID]: { tasks, gate: null } }, { id: SID, tab: 'plan' });
    assert.ok(html.includes('讀不到 <code>docs/plans/x.md</code>：檔案在，但打不開。' + NEXT), html);
});

test('the land gate names the cause and the next step when suite.json will not open', () => {
    const land = 'a23fcfd chore: x\nshipped:\n  - one\nsuite: suite.js: 3 pass, 0 fail\ncost: $1\nopen: none\n';
    const rep = { stage: 'land', path: '.fankeel/build/t/land.md', text: land, gate: null, parts: Object.assign(derive('land', parseReport('land', land)), { runUnreadable: 'F:/r/s.json' }) };
    const html = V.gateTabHtml({ stage: 'land' }, rep, []);
    assert.ok(html.includes('讀不到 <code>F:/r/s.json</code>：檔案在，但打不開。' + NEXT), html);
});

test('the design gate names the cause and the next step when the screenshot directory will not open', () => {
    const text = 'Add a tab.\n';
    const parts = Object.assign(derive('design', parseReport('design', text)),
        { mockup: { path: '.fankeel/build/m/mockup.html', href: 'file:///r/mockup.html', shot: null, shotUnreadable: '.fankeel/build/m' } });
    const rep = { stage: 'design', path: '.fankeel/build/t/design.md', text, gate: null, parts };
    const html = V.gateTabHtml({ stage: 'design' }, rep, []);
    assert.ok(html.includes('讀不到截圖目錄 <code>.fankeel/build/m</code>：目錄在，但打不開。' + NEXT), html);
});

test('both English strings carry the same next step', () => {
    const focus = fs.readFileSync(path.join(ASSETS, 'focus-page.js'), 'utf8');
    const i18n = fs.readFileSync(path.join(ASSETS, 'i18n.js'), 'utf8');
    assert.ok(focus.includes("'focus.planUnreadable': 'Cannot read {p}: the file is there but will not open. " + NEXT_EN + "'"));
    assert.ok(i18n.includes("'det.gateRunUnreadable': 'Cannot read {path}: it is there, but will not open. " + NEXT_EN + "'"));
    assert.ok(i18n.includes("'det.gateShotUnreadable': 'Cannot read the screenshot directory {path}: it is there, but will not open. " + NEXT_EN + "'"));
});
