'use strict';
// todo-batch design §4 第四個 bullet（station 入口）: the station serves a task's
// records md (lib/gatepage.js pageFile) and reads the records directory into the
// session's `taskRecord` (lib/gatepage.js taskRecordOf, parseCardMd, recordStamp).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const gp = require('../lib/gatepage.js');
const { cardMd } = require('../lib/taskcard.js');
const tmp = require('./tmp.js');

const DIR = 'docs/90-agent/records/task-20261111T232250';
const FENCE = '`'.repeat(3);
const CARD = ['# 任務卡：TODO 大批次', '總耗時：2h36m　拆出任務：13 個', '## 要求', '收 35 條 TODO，一次走完。', '## 決定', '照四類切分；拆出 13 個任務群組。',
    '## 各站', '| 站 | 日期 | 耗時 | 花費 | 報告 |\n|---|---|---|---|---|\n| survey | 2026-11-11 | 53m | $19.37 | [survey.md](survey.md) |\n| design | 2026-11-12 | 1h43m | $14.68 | [design.md](design.md) |',
    '## 攔截', '23 次', '## Commit', '- `160b0ae11` docs: design for the 35-entry TODO batch\n- `59c2b9942` docs: file the plan-handover record',
    '## 檔案', [FENCE, 'lib/', '  detail.js', '  gatepage.js', 'docs/90-agent/plans/2026-11-12-todo-batch-design.md', FENCE].join('\n')].join('\n\n') + '\n';

function project(o) {
    o = o || {};
    const root = tmp('fankeel-records-');
    const put = (rel, text) => { const f = path.join(root, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
    put(DIR + '/survey.md', '# survey'); put(DIR + '/design.md', '# design');
    put(DIR + '/survey-answer.md', JSON.stringify({ questions: [{ question: 'Go on?', header: '→Design' }], answers: { 'Go on?': 'Go to Design (Recommended)' } }));
    put(DIR + '/design-answer.md', JSON.stringify({ questions: [{ question: 'Plan?', header: 'Design→Plan' }, { question: 'Cap?' }], answers: { 'Plan?': 'Go to Plan (Recommended)', 'Cap?': ['15', '30'] } }));
    put(DIR + '/land-answer.md', 'not json');
    for (const rel of [DIR + '/notes.txt', DIR + '/sub/deep.md', DIR + '/page.html', 'docs/90-agent/records/task-2026/a.md',
        'docs/90-agent/records/loose.md', '.fankeel/build/m/notes.md']) put(rel, 'x');
    if (o.card !== false) put(DIR + '/card.md', CARD);
    return root;
}

test('pageFile: a md directly in a task records directory is served as plain text', () => {
    const root = project();
    for (const name of ['survey.md', 'survey-answer.md', 'card.md']) {
        const got = gp.pageFile(root, DIR + '/' + name);
        assert.ok(got, name);
        assert.equal(got.type, 'text/plain; charset=utf-8', name);
        assert.ok(fs.readFileSync(got.file, 'utf8').length > 0, name);
    }
});

test('pageFile: nothing else under records, and a build note is still refused', () => {
    const root = project();
    for (const rel of [DIR + '/notes.txt', DIR + '/sub/deep.md', DIR + '/page.html', DIR + '/missing.md', 'docs/90-agent/records/task-2026/a.md',
        'docs/90-agent/records/loose.md', '.fankeel/build/m/notes.md', DIR + '/../../records/loose.md', DIR + '\\survey.md', DIR + '/survey.md\0']) {
        assert.equal(gp.pageFile(root, rel), null, JSON.stringify(rel));
    }
});

test('recordStamp: the registry started cut to the records directory stamp', () => {
    assert.equal(gp.recordStamp('2026-11-11T23:22:50.123Z'), '20261111T232250');
    assert.equal(gp.recordStamp('2026-11-11'), null);
    assert.equal(gp.recordStamp(null), null);
});

test('parseCardMd: every section of the card.md shape', () => {
    const c = gp.parseCardMd(CARD);
    assert.equal(c.title, 'TODO 大批次');
    assert.equal(c.ask, '收 35 條 TODO，一次走完。');
    assert.equal(c.decide, '照四類切分；拆出 13 個任務群組。');
    assert.equal(c.split, 13);
    assert.equal(c.intercepts, 23);
    assert.deepEqual(c.stops, [
        { stage: 'survey', date: '2026-11-11', mins: 53, usd: 19.37, report: 'survey.md' },
        { stage: 'design', date: '2026-11-12', mins: 103, usd: 14.68, report: 'design.md' }]);
    assert.deepEqual(c.commits, [{ sha: '160b0ae11', subject: 'docs: design for the 35-entry TODO batch' }, { sha: '59c2b9942', subject: 'docs: file the plan-handover record' }]);
    assert.deepEqual(c.files, ['lib/detail.js', 'lib/gatepage.js', 'docs/90-agent/plans/2026-11-12-todo-batch-design.md']);
});

test('parseCardMd: reads back the split count lib/taskcard.js cardMd writes in its head line', () => {
    const text = cardMd({ task: 't', ask: '', tasks: 3, decisions: [], rows: [], intercepts: { total: 0, byRule: [] }, commits: [], files: [] });
    assert.equal(gp.parseCardMd(text).split, 3);
});

test('records live wherever docs.json puts the records bucket', () => {
    const root = tmp('fankeel-records-');
    const dir = 'notes/records/task-20261111T232250';
    fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [{ path: 'notes/records', role: 'report' }] }));
    fs.mkdirSync(path.join(root, dir), { recursive: true });
    fs.writeFileSync(path.join(root, dir, 'card.md'), CARD);
    assert.equal(gp.pageFile(root, dir + '/card.md').type, 'text/plain; charset=utf-8');
    const r = gp.taskRecordOf(root, '2026-11-11T23:22:50.000Z');
    assert.equal(r.dir, dir);
    assert.equal(r.card.split, 13);
});

test('parseCardMd: a card with no sections reads as empty, never throws', () => {
    const c = gp.parseCardMd('');
    assert.deepEqual(c, { title: '', ask: '', decide: '', split: null, intercepts: null, stops: [], commits: [], files: [] });
});

test('taskRecordOf: the files, each answer, and the card', () => {
    const root = project();
    const r = gp.taskRecordOf(root, '2026-11-11T23:22:50.000Z');
    assert.equal(r.dir, DIR);
    assert.deepEqual(r.files, ['card.md', 'design-answer.md', 'design.md', 'land-answer.md', 'survey-answer.md', 'survey.md']);
    assert.deepEqual(r.answers, {
        survey: { head: '→Design', answer: 'Go to Design (Recommended)', more: 0 },
        design: { head: 'Design→Plan', answer: 'Go to Plan (Recommended)', more: 1 } });
    assert.equal(r.card.stops.length, 2);
    assert.equal(r.error, null);
});

test('taskRecordOf: no card.md yet is card null; no directory is null', () => {
    const root = project({ card: false });
    assert.equal(gp.taskRecordOf(root, '2026-11-11T23:22:50.000Z').card, null);
    assert.equal(gp.taskRecordOf(root, '2026-11-12T01:00:00.000Z'), null);
    assert.equal(gp.taskRecordOf(root, 'junk'), null);
});

test('the station carries taskRecord on every session row', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'lib', 'station.js'), 'utf8');
    assert.match(src, /const gatepage = require/);
    assert.match(src, /taskRecord: gatepage\.taskRecordOf\(root, data\.started\),/);
    assert.match(src, /taskRecord: s\.taskRecord \|\| null,/);
});
