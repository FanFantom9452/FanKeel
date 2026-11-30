'use strict';
// land-23 (docs/90-agent/plans/2026-11-26-todo-patrol-design.md §4): the card
// schema page has one row per section of lib/taskcard.js SECTIONS, in order,
// with the same producer, timing, required and shown values; cardMd prints
// exactly those headings; a card marked `land: not recorded` parses as an old one.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const handoff = require('../lib/handoff.js');
const { SECTIONS, cardMd, cardInputs } = require('../lib/taskcard.js');
const { parseCardMd } = require('../lib/gatepage.js');

const PAGE = path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'task-card.md');

// The schema table's body rows: `| `## <heading>` | by | when | yes/no | default/folded |`.
function rows() {
    return fs.readFileSync(PAGE, 'utf8').split(/\r?\n/)
        .filter((l) => /^\| `## /.test(l))
        .map((l) => l.slice(1, l.lastIndexOf('|')).split('|').map((c) => c.trim()))
        .map((c) => ({ heading: c[0].replace(/^`## /, '').replace(/`$/, ''), by: c[1], when: c[2], required: c[3], shown: c[4] }));
}

const INPUT = {
    task: '卡片格式', ask: '照 schema 寫', tasks: 2,
    decisions: [{ stage: 'design', question: '照這個切分嗎？', answer: 'Go (Recommended)' }],
    rows: [], intercepts: { total: 0, byRule: [] },
    commits: [{ sha: 'abc1234', subject: 'feat: schema' }], files: ['lib/taskcard.js'],
};

test('the schema page has one row per SECTIONS entry, in order, with the same values', () => {
    const got = rows();
    assert.equal(got.length, SECTIONS.length, 'rows on the page');
    SECTIONS.forEach((s, i) => {
        assert.equal(got[i].heading, s.heading, 'row ' + (i + 1) + ' heading');
        assert.equal(got[i].by, s.by, s.heading + ': produced by');
        assert.equal(got[i].when, s.when, s.heading + ': when');
        assert.equal(got[i].required, s.required ? 'yes' : 'no', s.heading + ': required');
        assert.equal(got[i].shown, s.shown, s.heading + ': shown');
    });
});

test('every SECTIONS entry is complete, and shown is default or folded', () => {
    for (const s of SECTIONS) {
        for (const k of ['heading', 'by', 'when']) assert.ok(typeof s[k] === 'string' && s[k].length > 0, s.heading + ': ' + k);
        assert.equal(typeof s.required, 'boolean', s.heading + ': required');
        assert.ok(['default', 'folded'].includes(s.shown), s.heading + ': shown ' + s.shown);
        assert.doesNotMatch(s.by + s.when, /\|/, s.heading + ': a cell with a pipe breaks the table');
    }
});

test('cardMd prints exactly the SECTIONS headings, in order', () => {
    const heads = cardMd(INPUT).split('\n').filter((l) => l.startsWith('## ')).map((l) => l.slice(3));
    assert.deepEqual(heads, SECTIONS.map((s) => s.heading));
});

const STOPPED = { state: 'stopped', stage: 'verify', reason: '等使用者實機驗收', last: { header: 'verify', picked: 'Stay in Verify' } };

test('R9: the head says 狀態 first; a task that did not land says why it stopped and its last gate', () => {
    const text = cardMd(Object.assign({}, INPUT, { status: STOPPED }));
    assert.match(text, /^# 任務卡：卡片格式\n\n狀態：停在 verify\n停下原因：等使用者實機驗收\n最後一題：verify→Stay in Verify\n\n總耗時：\S+　拆出任務：2 個\n/);
    assert.doesNotMatch(text, /land: not recorded/);
});

test('R9: 已收尾 prints no reason; 收尾沒記錄 with no reason and no gate says so', () => {
    const landed = cardMd(Object.assign({}, INPUT, { status: { state: 'landed', stage: 'land', reason: null, last: null } }));
    assert.match(landed, /^狀態：已收尾\n\n總耗時/m);
    assert.doesNotMatch(landed, /停下原因|最後一題/);
    const unrec = cardMd(Object.assign({}, INPUT, { status: { state: 'unrecorded', stage: 'land', reason: null, last: null } }));
    assert.match(unrec, /^狀態：收尾沒記錄\n停下原因：沒寫原因\n最後一題：無$/m);
    const unanswered = cardMd(Object.assign({}, INPUT, { status: { state: 'stopped', stage: 'build', reason: null, last: { header: 'build', picked: null } } }));
    assert.match(unanswered, /^最後一題：build→未回$/m);
});

test('a card with the status head parses the old fields the same; the head adds status and a stop row', () => {
    const old = parseCardMd(cardMd(INPUT));
    const headed = parseCardMd(cardMd(Object.assign({}, INPUT, { status: STOPPED })));
    const { status: hs, owed: ho, ...headedRest } = headed;
    const { status: os, owed: oo, ...oldRest } = old;
    assert.deepEqual(headedRest, oldRest);
    assert.equal(hs.kind, 'stopped');
    assert.equal(os, null);
    assert.equal(ho.length, 1);
    assert.deepEqual(oo, []);
    assert.equal(headed.title, '卡片格式');
    assert.equal(headed.ask, '照 schema 寫');
    assert.equal(headed.split, 2);
});

const BASE = { task: '卡頭', started: '2026-11-29T01:00:00.000Z', route: ['build', 'verify', 'land'], moves: [] };

test('R9: cardInputs reads the state from d.land, land.md and d.stage, and the reason from downReason', () => {
    const dir = tmp('fankeel-card-head-');
    const at = (over) => cardInputs(dir, dir, 'aaaaaaaa-1111', Object.assign({}, BASE, over), () => '').status;
    assert.deepEqual(at({ stage: 'verify' }), { state: 'stopped', stage: 'verify', reason: null, last: null });
    assert.equal(at({ stage: 'land' }).state, 'unrecorded');
    const land = { integration: 'keep', at: '2026-11-29T02:00:00.000Z' };
    assert.equal(at({ stage: 'land', land }).state, 'stopped', 'a land record without land.md has not closed');
    const file = handoff.handoffPath(dir, Object.assign({}, BASE, { stage: 'land', land }), 'land');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, '# land\n');
    assert.equal(at({ stage: 'land', land }).state, 'landed');
    assert.equal(at({ stage: 'verify', downReason: '等回覆' }).reason, '等回覆');
    assert.equal(at({ stage: 'verify', downReason: '  ' }).reason, null);
    assert.deepEqual(at({ stage: 'verify', gates: [{ stage: 'build', header: 'build', picked: 'Go to Verify (Recommended)' }] }).last, { header: 'build', picked: 'Go to Verify (Recommended)' });
    assert.equal(cardInputs(dir, dir, 'aaaaaaaa-1111', Object.assign({}, BASE, { stage: 'verify' }), () => '').landed, undefined, 'landed is gone');
});

test('with no land record the last stage row ends at downAt, so a second write is the same card', () => {
    const dir = tmp('fankeel-card-head-');
    const t0 = Date.parse('2026-11-29T01:00:00.000Z');
    const data = Object.assign({}, BASE, { stage: 'verify', moves: [['build', t0], ['verify', t0 + 20 * 60e3]], downAt: new Date(t0 + 30 * 60e3).toISOString() });
    const got = cardInputs(dir, dir, 'aaaaaaaa-1111', data, () => '');
    assert.deepEqual(got.rows.map((r) => r.minutes), [20, 10]);
    assert.equal(cardMd(got), cardMd(cardInputs(dir, dir, 'aaaaaaaa-1111', data, () => '')));
});

// One AskUserQuestion and its answer, as a main transcript holds them (lib/gates.js gatesFrom).
const ask = (id, at, header, question, label) => [
    { type: 'assistant', timestamp: new Date(at).toISOString(), message: { content: [{ type: 'tool_use', id, name: 'AskUserQuestion', input: { questions: [{ header, question, options: [{ label }, { label: 'Other' }] }] } }] } },
    { type: 'user', timestamp: new Date(at + 1000).toISOString(), message: { content: [{ type: 'tool_result', tool_use_id: id }] }, toolUseResult: { answers: { [question]: label } } },
];

test('R14: design answers come from the transcript; its last gate is the head\'s 最後一題', () => {
    const dir = tmp('fankeel-card-head-');
    const t0 = Date.parse('2026-11-29T01:00:00.000Z');
    const file = path.join(dir, 'transcript.jsonl');
    const lines = [
        ...ask('a1', t0 + 60e3, 'design', '照這個方向嗎？', 'Stay in Design'),
        ...ask('a2', t0 + 120e3, 'design', '照這樣進 plan？', 'Go to Plan (Recommended)'),
        ...ask('a3', t0 + 300e3, 'verify', '停在這裡嗎？', 'Stay in Verify'),
    ];
    fs.writeFileSync(file, lines.map((e) => JSON.stringify(e)).join('\n') + '\n');
    const data = Object.assign({}, BASE, { route: ['design', 'plan', 'verify'], stage: 'verify', moves: [['design', t0], ['plan', t0 + 200e3], ['verify', t0 + 250e3]], transcript: file });
    const got = cardInputs(dir, dir, 'aaaaaaaa-1111', data, () => '');
    assert.deepEqual(got.decisions.filter((x) => x.stage === 'design'), [
        { stage: 'design', question: '照這個方向嗎？', answer: 'Stay in Design' },
        { stage: 'design', question: '照這樣進 plan？', answer: 'Go to Plan (Recommended)' },
    ]);
    assert.deepEqual(got.status.last, { header: 'verify', picked: 'Stay in Verify' });
    assert.match(cardMd(got), /^- design：照這個方向嗎？ → Stay in Design$/m);
    const gone = cardInputs(dir, dir, 'aaaaaaaa-1111', Object.assign({}, data, { transcript: path.join(dir, 'missing.jsonl') }), () => '');
    assert.deepEqual(gone.decisions, [], 'a transcript that is gone gives no rows and no throw');
});

test('設計重來 prints under the 各站 table only when redo is set', () => {
    const rows = [{ stage: 'design', date: '2026-11-29', minutes: 5, cost: '—', report: 'design.md', filed: true }];
    const text = cardMd(Object.assign({}, INPUT, { rows, redo: { n: 2, by: 'stays' } }));
    assert.match(text, /\| \[design\.md\]\(design\.md\) \|\n\n設計重來：2 次（停留）\n\n## 攔截/);
    assert.match(cardMd(Object.assign({}, INPUT, { redo: { n: 1, by: 'moves' } })), /^設計重來：1 次（退回）$/m);
    assert.doesNotMatch(cardMd(INPUT), /設計重來/);
    assert.doesNotMatch(cardMd(Object.assign({}, INPUT, { redo: null })), /設計重來/);
});
