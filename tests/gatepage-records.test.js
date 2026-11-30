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
// handoff-sweep 共用介面：F2 寫的卡頭、做到了沒、還欠、設計重來。
const NEW = ['# 任務卡：任務卡改版', '狀態：停在 verify', '停下原因：使用者暫停，等 Pane 實機驗收', '最後一題：Verify→Land→暫停',
    '總耗時：3h40m　拆出任務：3 個', '## 要求', '任務卡一眼看出做完沒。',
    '## 做到了沒', '- R1｜有實跑｜卡頭寫狀態｜docs/90-agent/records/task-20261129T142248/verify.md', '- R2｜只有 commit｜做到了沒逐列｜733c1999f',
    '- R3｜沒做｜還欠一節｜沒有 commit', '- R4｜劃掉｜英文表頭｜縮寫要另外教', '- R5｜半套｜不認得的狀態｜x', '- R6｜有實跑｜承諾裡有｜全形線｜verify.md',
    '## 還欠', '- 你｜到 verify 關卡決定 R3｜gate', '- agent｜補 R2 驗收｜inject-12', '- agent｜寫 audit 報告｜無', '- 別人｜不認得的人｜無',
    '## 各站', '| 站 | 日期 | 耗時 | 花費 | 報告 |\n|---|---|---|---|---|\n| design | 2026-11-29 | 1h45m | $3.10 | [design.md](design.md) |', '設計重來：2 次（停留）'].join('\n\n') + '\n';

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

test('parseCardMd: the head lines say where the task stopped, why, and the last gate', () => {
    const c = gp.parseCardMd(NEW);
    assert.deepEqual(c.status, { kind: 'stopped', stage: 'verify', why: '使用者暫停，等 Pane 實機驗收', last: { head: 'Verify→Land', picked: '暫停' } });
    assert.equal(c.split, 3);
    assert.equal(c.ask, '任務卡一眼看出做完沒。');
    assert.deepEqual(gp.parseCardMd('# 任務卡：x\n狀態：已收尾\n## 要求\ny\n').status, { kind: 'landed', stage: null, why: null, last: null });
    assert.deepEqual(gp.parseCardMd('# 任務卡：x\n狀態：收尾沒記錄\n停下原因：沒寫原因\n').status, { kind: 'unrecorded', stage: null, why: '沒寫原因', last: null });
    assert.equal(gp.parseCardMd('# 任務卡：x\n狀態：不知道\n').status, null);
    assert.equal(gp.parseCardMd('# 任務卡：x\n## 要求\n狀態：停在 build\n').status, null, 'a 狀態 line inside a section is not the head');
});

test('parseCardMd: 做到了沒 is one row per known state, the promise may hold a ｜', () => {
    assert.deepEqual(gp.parseCardMd(NEW).promises, [
        { r: 'R1', state: 'run', text: '卡頭寫狀態', evidence: 'docs/90-agent/records/task-20261129T142248/verify.md' },
        { r: 'R2', state: 'commit', text: '做到了沒逐列', evidence: '733c1999f' },
        { r: 'R3', state: 'none', text: '還欠一節', evidence: '沒有 commit' },
        { r: 'R4', state: 'cut', text: '英文表頭', evidence: '縮寫要另外教' },
        { r: 'R6', state: 'run', text: '承諾裡有｜全形線', evidence: 'verify.md' }]);
});

test('parseCardMd: 還欠 says who acts, and 無 is no link', () => {
    assert.deepEqual(gp.parseCardMd(NEW).owed, [
        { who: 'you', text: '到 verify 關卡決定 R3', link: 'gate' },
        { who: 'agent', text: '補 R2 驗收', link: 'inject-12' },
        { who: 'agent', text: '寫 audit 報告', link: null }]);
});

test('parseCardMd: 設計重來 under 各站, and the one-line empty sections read as no rows', () => {
    assert.deepEqual(gp.parseCardMd(NEW).redo, { n: 2, by: 'stays' });
    assert.deepEqual(gp.parseCardMd('## 各站\n設計重來：1 次（退回）\n').redo, { n: 1, by: 'moves' });
    const c = gp.parseCardMd('# 任務卡：x\n狀態：已收尾\n## 做到了沒\n這個任務沒有列出承諾\n## 還欠\n沒有還欠\n');
    assert.deepEqual(c.promises, []);
    assert.deepEqual(c.owed, []);
    assert.equal(c.redo, null);
});

test('parseCardMd: the station-card fixture card is in the 共用介面 shape', () => {
    const c = gp.parseCardMd(fs.readFileSync(path.join(__dirname, 'fixtures', 'station-card', 'card.md'), 'utf8'));
    assert.equal(c.status.kind, 'stopped');
    assert.deepEqual(c.promises.map((x) => x.state), ['run', 'commit', 'none', 'cut']);
    assert.deepEqual(c.owed.map((x) => x.link), ['gate', 'inject-12', 'docs/90-agent/records/task-20261030T090000/verify.md', null]);
    assert.deepEqual(c.promises.map((x) => x.evidence), ['docs/90-agent/records/task-20261030T090000/verify.md', '733c1999f (Covers)', '沒有 commit', '縮寫要另外教']);
    assert.deepEqual(c.redo, { n: 2, by: 'stays' });
    assert.equal(c.stops.length, 2);
    assert.equal(c.commits.length, 1);
});

test('parseCardMd: a promise-evidence read failure keeps its message, an ordinary card has none', () => {
    const c = gp.parseCardMd('# 任務卡：x\n狀態：已收尾\n## 做到了沒\n\n- 讀不到承諾的證據：ENOENT verify.md\n\n## 還欠\n沒有還欠\n');
    assert.deepEqual(c.promises, []);
    assert.equal(c.promisesError, 'ENOENT verify.md');
    assert.equal(gp.parseCardMd(fs.readFileSync(path.join(__dirname, 'fixtures', 'station-card', 'card.md'), 'utf8')).promisesError, null);
});

test('parseCardMd: reads promises and owed out of a real lib/taskcard.js cardMd', () => {
    const text = cardMd({ task: 't', ask: 'a', tasks: 0, decisions: [], rows: [], intercepts: { total: 0, byRule: [] }, commits: [], files: [], session: 'abcdef123456',
        status: { state: 'stopped', stage: 'verify', reason: '暫停', last: null },
        promises: [{ id: 'R1', state: '有實跑', text: '卡頭', proof: 'docs/90-agent/records/task-1/verify.md' }, { id: 'R2', state: '沒做', text: '還欠', proof: '無' }] });
    const c = gp.parseCardMd(text);
    assert.deepEqual(c.promises.map((x) => [x.r, x.state, x.evidence]), [['R1', 'run', 'docs/90-agent/records/task-1/verify.md'], ['R2', 'none', '無']]);
    assert.equal(c.promisesError, null);
    assert.deepEqual(c.owed.map((o) => o.who), ['you', 'you']);
    assert.ok(c.owed.some((o) => /R2/.test(o.text)));
});

test('taskRecordOf: an answer file holding several gates reads its last one (lib/handoff.js readAnswer)', () => {
    const root = project();
    const entry = (at, picked) => ['## ' + at + ' Design→Plan', 'question: Plan?', 'options: Go to Plan (Recommended)｜Stay in Design', 'picked: ' + picked, 'by: user', '',
        '~~~json answer', JSON.stringify({ questions: [{ question: 'Plan?', header: 'Design→Plan' }], answers: { 'Plan?': picked } }), '~~~', ''].join('\n');
    fs.writeFileSync(path.join(root, DIR, 'design-answer.md'), entry('2026-11-12T01:00:00.000Z', 'Stay in Design') + '\n' + entry('2026-11-12T02:00:00.000Z', 'Go to Plan (Recommended)'));
    assert.deepEqual(gp.taskRecordOf(root, '2026-11-11T23:22:50.000Z').answers.design, { head: 'Design→Plan', answer: 'Go to Plan (Recommended)', more: 0 });
});

test('parseCardMd: a card written before the new sections reads them as null', () => {
    const c = gp.parseCardMd(CARD);
    assert.equal(c.status, null);
    assert.equal(c.promises, null);
    assert.equal(c.owed, null);
    assert.equal(c.redo, null);
    assert.equal(c.stops.length, 2);
});

test('parseCardMd: a card with no sections reads as empty, never throws', () => {
    const c = gp.parseCardMd('');
    assert.deepEqual(c, { title: '', ask: '', decide: '', split: null, intercepts: null, stops: [], commits: [], files: [], status: null, promises: null, promisesError: null, owed: null, redo: null });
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
