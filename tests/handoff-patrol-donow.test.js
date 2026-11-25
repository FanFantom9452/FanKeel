'use strict';
const PLAIN = require('./plain-fixture.js');
// gate-28: a patrol's survey gate has to show which entries it caught as do now
// without anyone opening the report, so the report carries one group line naming
// each of them by title, above its first heading and its first entry.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { readGate, doNowProblem } = require('../lib/handoff.js');

const TICKS = '`'.repeat(3);
const ROUTE = ['survey', 'plan', 'build', 'verify', 'land'];
const GATE = { plain: PLAIN, questions: [{ header: 'Survey→Plan', question: 'Survey -> Plan | fankeel : t，要進 plan 嗎？', multiSelect: false, options: [{ label: 'Go to Plan (Recommended)', description: 'a' }, { label: 'Stay in Survey', description: 'b' }, { label: 'pause', description: 'c' }] }], next: 'plan' };
const ENTRIES = [
    { id: 'gate-28', title: '盤點 gate 列出抓到的條目' },
    { id: 'todo-8', title: '拿掉 200 字上限' },
    { id: 'audit-1', title: '換機器再做' },
];
const LINES = [
    '- gate-28 — 查了 gate-tab.js：do now',
    '- todo-8 — 查了 todo.js：do now',
    '- audit-1 — 查了 docs-move.js：waiting on 新機器',
];

test('do-now entries with no group line are refused, naming them', () => {
    const got = doNowProblem(['結論先說', '', '## Ready'].concat(LINES).join('\n'), ENTRIES);
    assert.equal(got.at, 'report');
    assert.match(got.detail, /gate-28, todo-8/);
    assert.doesNotMatch(got.detail, /audit-1/);
    assert.match(got.detail, /do now：/);
});

test('a group line naming every do-now title above the first heading passes', () => {
    const report = ['結論先說', '- do now：gate-28 盤點 gate 列出抓到的條目；todo-8 拿掉 200 字上限', '- waiting on：換機器再做', '', '## Ready'].concat(LINES).join('\n');
    assert.equal(doNowProblem(report, ENTRIES), null);
});

test('a group line that leaves a do-now title out says which', () => {
    const report = ['結論先說', '- do now：gate-28 盤點 gate 列出抓到的條目', '', '## Ready'].concat(LINES).join('\n');
    const got = doNowProblem(report, ENTRIES);
    assert.match(got.detail, /todo-8/);
    assert.doesNotMatch(got.detail, /gate-28/);
});

test('a group line below the first heading, or below an entry line, is too late', () => {
    const late = ['結論先說', '', '## Ready'].concat(LINES, ['- do now：盤點 gate 列出抓到的條目；拿掉 200 字上限']).join('\n');
    assert.match(doNowProblem(late, ENTRIES).detail, /above/);
    const bullets = LINES.concat(['- do now：盤點 gate 列出抓到的條目；拿掉 200 字上限']).join('\n');
    assert.match(doNowProblem(bullets, ENTRIES).detail, /above/);
});

test('nothing do now owes no group line', () => {
    assert.equal(doNowProblem(['- audit-1 — x：waiting on 新機器', '- gate-28 — y：keep'].join('\n'), ENTRIES), null);
});

test('a hand-written TODO.md entry (no id) is matched by its title', () => {
    const entries = [{ id: null, title: '認可上限' }];
    assert.ok(doNowProblem('- 認可上限 — 查了 x：do now', entries));
    assert.equal(doNowProblem('- do now：認可上限\n- 認可上限 — 查了 x：do now', entries), null);
});

test('readGate refuses a patrol gate whose report has no do-now line, and lets it go once it has one', () => {
    const f = path.join(tmp('fankeel-donow-'), 'survey.md');
    const write = (head) => fs.writeFileSync(f, head + LINES.join('\n') + '\n\n' + TICKS + 'json gate\n' + JSON.stringify(GATE) + '\n' + TICKS + '\n');
    write('結論先說\n\n## Ready\n');
    const bad = readGate(f, 'plan', ROUTE, { patrol: ENTRIES });
    assert.equal(bad.invalid, 'report');
    assert.match(bad.detail, /gate-28, todo-8/);
    write('結論先說\n- do now：gate-28 盤點 gate 列出抓到的條目；todo-8 拿掉 200 字上限\n\n## Ready\n');
    const good = readGate(f, 'plan', ROUTE, { patrol: ENTRIES });
    assert.equal(good.invalid, undefined, JSON.stringify(good));
});
