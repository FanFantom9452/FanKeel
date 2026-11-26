'use strict';
// land-23 (docs/90-agent/plans/2026-11-26-todo-patrol-design.md §4): the card
// schema page has one row per section of lib/taskcard.js SECTIONS, in order,
// with the same producer, timing, required and shown values; cardMd prints
// exactly those headings; a card marked `land: not recorded` parses as an old one.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { SECTIONS, cardMd } = require('../lib/taskcard.js');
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

test('landed false prints `land: not recorded` under the head; true or absent prints nothing new', () => {
    const marked = cardMd(Object.assign({}, INPUT, { landed: false }));
    assert.match(marked, /^總耗時：\S+　拆出任務：2 個\n\nland: not recorded\n\n## 要求$/m);
    assert.doesNotMatch(cardMd(Object.assign({}, INPUT, { landed: true })), /land: not recorded/);
    assert.doesNotMatch(cardMd(INPUT), /land: not recorded/);
});

test('a card marked land: not recorded parses the same as an old card', () => {
    const old = parseCardMd(cardMd(INPUT));
    const marked = parseCardMd(cardMd(Object.assign({}, INPUT, { landed: false })));
    assert.deepEqual(marked, old);
    assert.equal(marked.title, '卡片格式');
    assert.equal(marked.ask, '照 schema 寫');
    assert.equal(marked.split, 2);
});
