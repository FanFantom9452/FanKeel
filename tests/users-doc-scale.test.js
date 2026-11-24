'use strict';
// design §2 (docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md) and the
// 2026-11-24 workflow-users-first judgement, step 0: users.md says where the
// user comes in, the three jobs in order, what is not shown, how success is
// measured, and one `## Scale` row for every screen it lists — the numbers the
// design's `volume:` line takes (lib/situation.js entryProblem).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const FILE = path.join(__dirname, '..', 'docs', '02-architecture', 'users.md');
const text = () => fs.readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n');
const section = (name) => {
    const parts = text().split('\n## ' + name + '\n');
    assert.equal(parts.length, 2, 'exactly one ## ' + name + ' section');
    return parts[1].split('\n## ')[0];
};
const SCALE_HEADER = '| screen | rows now | rows in a year | first-screen payload |';

test('users.md says where the user comes in, the three jobs in order, what is not shown, and how success is measured', () => {
    const entry = section('Entry');
    assert.match(entry, /#\/s\/<id>\/gate/);
    assert.match(entry, /`\/m`/);
    const jobs = section('Jobs').split('\n').filter((l) => /^\d+\. /.test(l));
    assert.equal(jobs.length, 3, 'three jobs, numbered in order');
    const hidden = section('Not shown').split('\n').filter((l) => l.startsWith('- '));
    assert.ok(hidden.length >= 2, 'at least two things not shown');
    const success = section('Success');
    assert.match(success, /\d+ s\b/, 'a time in seconds');
    assert.match(success, /\d+ (click|tap)/, 'a count of clicks or taps');
});

test('## Scale has the shared table header and one row per ## Screens entry, each with numbers and bytes', () => {
    const screens = section('Screens').split('\n').filter((l) => l.startsWith('- ')).map((l) => l.slice(2).split(' (')[0].trim());
    assert.ok(screens.length > 0, 'no ## Screens entries');
    const scale = section('Scale');
    assert.ok(scale.includes(SCALE_HEADER), 'no Scale table header');
    const rows = scale.slice(scale.indexOf(SCALE_HEADER)).split('\n').slice(2)
        .filter((l) => l.startsWith('| '))
        .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
    assert.deepEqual(rows.map((r) => r[0]), screens);
    for (const r of rows) {
        assert.equal(r.length, 4, r[0] + ' has four cells');
        assert.match(r[1], /\d/, r[0] + ': rows now');
        assert.match(r[2], /\d/, r[0] + ': rows in a year');
        assert.match(r[3], /\d+(,\d{3})* B\b/, r[0] + ': first-screen payload in bytes');
    }
    assert.match(scale, /^measured: /m, 'Scale says how the numbers were measured');
});

test('the navigation is named one way: the four top tabs, with the 11-18 side nav marked as replaced', () => {
    const t = text();
    assert.match(t, /the four tabs 現在, 工作, 檔案 and 回顧/);
    assert.match(t, /現在 · Sessions · 專案 · 花費 · 文件\)[^\n]*replaced/);
});
