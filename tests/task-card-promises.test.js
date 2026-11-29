'use strict';
// R10, R11, R14 (docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §3): the card answers, per promise,
// whether it was run, only committed, not done or struck, and lists what is still owed and by whom.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { dirFor } = require('../lib/handoff.js');
const { SECTIONS, cardMd, cardInputs, promiseRows, evidencePath, owedOf, owedLink } = require('../lib/taskcard.js');

const REQS = [
    { id: 'R1', text: '推播失敗要重試三次', struck: false },
    { id: 'R2', text: '失敗寫進紀錄', struck: false },
    { id: 'R3', text: '改用英文表頭', struck: true },
    { id: 'R4', text: '手機也看得到', struck: false },
];
const BY_ID = new Map([
    ['R1', { evidence: [{ claim: '重試三次', proof: 'tests/push.test.js 3 pass' }], commits: [{ sha: 'abc1234def5678' }] }],
    ['R2', { evidence: [], commits: [{ sha: 'fed9876abc5432' }] }],
]);
const WHY = new Map([['R3', '使用者在 design 關卡選了保留中文']]);
const TRAILED = new Set(['fed9876abc5432']);
const BASE = { task: '對帳', ask: '照做', tasks: 1, decisions: [], rows: [], intercepts: { total: 0, byRule: [] }, commits: [], files: [] };
// 共用介面 `card.md ## 做到了沒`: the proof of 有實跑 is repo-relative, under the records directory of the task.
const VERIFY = 'docs/90-agent/records/task-20261129T010000/verify-2.md';

test('promiseRows: 有實跑 links the verify report, 只有 commit gives the sha, 劃掉 its reason, the rest 沒做', () => {
    assert.deepEqual(promiseRows(REQS, WHY, BY_ID, VERIFY, TRAILED), [
        { id: 'R1', state: '有實跑', text: '推播失敗要重試三次', proof: VERIFY },
        { id: 'R2', state: '只有 commit', text: '失敗寫進紀錄', proof: 'fed9876ab' },
        { id: 'R3', state: '劃掉', text: '改用英文表頭', proof: '使用者在 design 關卡選了保留中文' },
        { id: 'R4', state: '沒做', text: '手機也看得到', proof: '無' },
    ]);
    const noReport = promiseRows(REQS, WHY, BY_ID, null, TRAILED)[0];
    assert.deepEqual([noReport.state, noReport.proof], ['只有 commit', 'abc1234de (Covers)'], 'no verify report filed: the commit shape, never free text');
    assert.deepEqual(promiseRows([REQS[0]], WHY, new Map([['R1', { evidence: [{ proof: 'x' }], commits: [] }]]), null, TRAILED)[0], { id: 'R1', state: '沒做', text: REQS[0].text, proof: '無' });
    assert.equal(promiseRows([{ id: 'R9', text: 'x', struck: true }], new Map(), new Map(), null, new Set())[0].proof, '沒寫原因');
});

test('R10: evidencePath names the verify report under the records bucket\'s task-<stamp>, repo-relative', () => {
    const dir = tmp('fankeel-card-promises-');
    const data = { started: '2026-11-29T01:00:00.000Z' };
    assert.match(evidencePath(dir, data, 'verify-2.md'), /^docs\/(?:90-agent\/)?records\/task-20261129T010000\/verify-2\.md$/);
    assert.equal(evidencePath(dir, data, null), null, 'no verify report filed');
    assert.equal(evidencePath(dir, {}, 'verify.md'), null, 'no started: no stamp');
    assert.throws(() => evidencePath(null, data, 'verify.md'), /path/, 'an unreadable bucket is not hidden as no report');
});

test('R10: a commit that reached the promise only by its task\'s Covers line says so', () => {
    assert.equal(promiseRows(REQS, WHY, BY_ID, null, new Set())[1].proof, 'fed9876ab (Covers)');
    const both = new Map([['R2', { evidence: [], commits: [{ sha: '1111111aaaa' }, { sha: 'fed9876abc5432' }] }]]);
    assert.equal(promiseRows([REQS[1]], WHY, both, null, TRAILED)[0].proof, 'fed9876ab', 'a trailer-named commit is preferred');
});

test('cardMd: 做到了沒 rows in the 共用介面 shape, then 還欠 by who', () => {
    const c = Object.assign({}, BASE, {
        promises: promiseRows(REQS, WHY, BY_ID, VERIFY, TRAILED),
        status: { state: 'stopped', stage: 'verify', reason: '等實機驗收', last: { header: 'verify', picked: 'Stay in Verify' } },
        session: 'aaaaaaaa-1111-2222',
        rows: [{ stage: 'verify', date: '2026-11-29', minutes: 3, cost: '—', report: 'verify.md', filed: false }],
    });
    const text = cardMd(c);
    assert.match(text, /^## 做到了沒\n\n- R1｜有實跑｜推播失敗要重試三次｜docs\/90-agent\/records\/task-20261129T010000\/verify-2\.md\n- R2｜只有 commit｜失敗寫進紀錄｜fed9876ab\n- R3｜劃掉｜改用英文表頭｜使用者在 design 關卡選了保留中文\n- R4｜沒做｜手機也看得到｜無\n\n## 還欠\n/m);
    const owed = text.split('\n## 還欠\n\n')[1].split('\n\n')[0].split('\n');
    assert.deepEqual(owed, [
        '- agent｜R2 只有 commit，補一次實跑：失敗寫進紀錄｜無',
        '- 你｜R4 沒做，決定要做還是劃掉：手機也看得到｜[關卡](#/work/aaaaaaaa/gate)',
        '- agent｜verify.md 還沒寫｜無',
        '- 你｜停在 verify：等實機驗收｜[關卡](#/work/aaaaaaaa/gate)',
    ]);
});

test('R11: owedLink keeps the four link forms and turns anything else into 無', () => {
    for (const ok of ['inject-8', 'pane-38', 'gate', 'design 關卡', '[關卡](#/work/aaaaaaaa/gate)', 'docs/90-agent/todo/inject-8.md', 'lib/taskcard.js']) {
        assert.equal(owedLink(ok), ok, ok);
    }
    for (const bad of ['#/work/aaaaaaaa/gate', 'https://example.com/x', '/abs/path.md', 'F:/ymlab/x.md', '[關卡](https://x)', 'fed9876ab', '', null, undefined]) {
        assert.equal(owedLink(bad), '無', String(bad));
    }
});

test('R11: every link owedOf gives is one of the four forms or 無', () => {
    const c = Object.assign({}, BASE, {
        promises: promiseRows(REQS, WHY, BY_ID, null, new Set()),
        status: { state: 'unrecorded', stage: 'land', reason: null, last: null },
        session: 'bbbbbbbb-2222',
        rows: [{ stage: 'land', date: '2026-11-29', minutes: 1, cost: '—', report: 'land.md', filed: false }],
    });
    const links = owedOf(c).map((o) => o.link);
    assert.ok(links.length >= 3);
    for (const l of links) assert.ok(l === '無' || owedLink(l) === l, l);
    assert.equal(owedOf(Object.assign({}, c, { session: '' })).filter((o) => o.who === '你').every((o) => o.link === '無'), true, 'no session: no gate link');
});

test('R11: a task that closes a TODO links it on every row no gate link covers', () => {
    const c = Object.assign({}, BASE, {
        promises: promiseRows(REQS, WHY, BY_ID, VERIFY, TRAILED),
        status: { state: 'landed', stage: 'land', reason: null, last: null }, session: 'aaaaaaaa-1111',
        todos: ['not an id', 'inject-8', 'pane-38'],
        rows: [{ stage: 'verify', date: '2026-11-29', minutes: 3, cost: '—', report: 'verify.md', filed: false }],
    });
    assert.deepEqual(owedOf(c).map((o) => o.who + '｜' + o.link), ['agent｜inject-8', '你｜inject-8', 'agent｜inject-8'], 'landed: no gate, the first TODO id');
    const open = Object.assign({}, c, { status: { state: 'stopped', stage: 'verify', reason: null, last: null } });
    assert.deepEqual(owedOf(open).map((o) => o.link), ['inject-8', '[關卡](#/work/aaaaaaaa/gate)', 'inject-8', '[關卡](#/work/aaaaaaaa/gate)'], 'open: 你 goes to the gate, agent to the TODO');
    assert.ok(cardMd(open).includes('- agent｜R2 只有 commit，補一次實跑：失敗寫進紀錄｜inject-8'));
    assert.equal(owedOf(Object.assign({}, c, { todos: ['not an id'] })).every((o) => o.link === '無'), true, 'no id that owedLink keeps: 無');
});

test('owedOf: a landed task owes nothing for its stop, and gives no gate link', () => {
    const c = Object.assign({}, BASE, {
        promises: [{ id: 'R4', state: '沒做', text: '手機也看得到', proof: '無' }],
        status: { state: 'landed', stage: 'land', reason: null, last: null }, session: 'aaaaaaaa-1111',
    });
    assert.deepEqual(owedOf(c), [{ who: '你', what: 'R4 沒做，決定要做還是劃掉：手機也看得到', link: '無' }]);
});

test('no R bullets: one line 這個任務沒有列出承諾; nothing owed: one line 沒有還欠', () => {
    const text = cardMd(Object.assign({}, BASE, { promises: [], status: { state: 'landed', stage: 'land', reason: null, last: null } }));
    assert.match(text, /^## 做到了沒\n\n這個任務沒有列出承諾\n\n## 還欠\n\n沒有還欠\n\n## 決定$/m);
    assert.match(cardMd(BASE), /^## 做到了沒\n\n這個任務沒有列出承諾$/m, 'a caller that never set promises');
    assert.match(cardMd(Object.assign({}, BASE, { promises: { error: 'git log failed' } })), /^- 讀不到承諾的證據：git log failed$/m);
});

test('a long promise is clipped in 還欠, never in 做到了沒', () => {
    const long = '把站規則、ALWAYS 與表頭三處的模糊原則句全部改寫成可檢查的規則並附上測試行號，再寫進 verify 的 R 表';
    const c = Object.assign({}, BASE, { promises: [{ id: 'R21', state: '只有 commit', text: long, proof: 'abc123456' }] });
    assert.ok(cardMd(c).includes('- R21｜只有 commit｜' + long + '｜abc123456'));
    assert.equal(owedOf(c)[0].what, 'R21 只有 commit，補一次實跑：' + long.slice(0, 40) + '…');
});

test('cardInputs: design.md in the build directory gives the rows; a struck one keeps its reason', () => {
    const dir = tmp('fankeel-card-promises-');
    const data = { task: '對帳', started: '2026-11-29T01:00:00.000Z', route: ['design', 'build'], stage: 'build', moves: [] };
    const hand = dirFor(dir, data);
    fs.mkdirSync(hand, { recursive: true });
    fs.writeFileSync(path.join(hand, 'design.md'), '# d\n\n## 1. 推播\n\n- R1 推播失敗要重試三次\n- ~~R2 改用英文表頭~~ — 使用者說不做\n');
    fs.writeFileSync(path.join(hand, 'design-2.md'), '# d\n\n## 1. 推播\n\n- R1 推播失敗要重試三次\n- R2 失敗寫進紀錄\n- ~~R3 改用英文表頭~~ — 使用者說不做\n');
    const got = cardInputs(dir, dir, 'aaaaaaaa-1111', data, () => '');
    assert.deepEqual(got.promises, [
        { id: 'R1', state: '沒做', text: '推播失敗要重試三次', proof: '無' },
        { id: 'R2', state: '沒做', text: '失敗寫進紀錄', proof: '無' },
        { id: 'R3', state: '劃掉', text: '改用英文表頭', proof: '使用者說不做' },
    ], 'the newest lap, design-2.md');
    assert.deepEqual(cardInputs(tmp('fankeel-card-promises-'), dir, 'aaaaaaaa-1111', data, () => '').promises, [], 'no design.md: no rows');
    assert.deepEqual(got.todos, [], 'no todo on the entry');
    assert.deepEqual(cardInputs(dir, dir, 'aaaaaaaa-1111', Object.assign({}, data, { todo: ['inject-8', ' '] }), () => '').todos, ['inject-8'], 'registry.todosOf');
});

test('R14: SECTIONS puts 做到了沒 and 還欠 after 要求, both default; Commit is folded', () => {
    assert.deepEqual(SECTIONS.map((s) => s.heading), ['要求', '做到了沒', '還欠', '決定', '各站', '攔截', 'Commit', '檔案']);
    const shown = Object.fromEntries(SECTIONS.map((s) => [s.heading, s.shown]));
    assert.equal(shown['做到了沒'], 'default');
    assert.equal(shown['還欠'], 'default');
    assert.equal(shown.Commit, 'folded');
    assert.deepEqual(cardMd(BASE).split('\n').filter((l) => l.startsWith('## ')).map((l) => l.slice(3)), SECTIONS.map((s) => s.heading));
});

test('R14: users.md names the fourth job, confirming after a task ends, unnumbered beside the three', () => {
    const text = fs.readFileSync(path.join(__dirname, '..', 'docs', '02-architecture', 'users.md'), 'utf8').replace(/\r\n/g, '\n');
    const jobs = text.split('\n## Jobs\n')[1].split('\n## ')[0];
    assert.match(jobs, /^- Confirm — /m);
    assert.match(text.split('\n## Success\n')[1].split('\n## ')[0], /^\| 4 confirm \| /m);
    assert.doesNotMatch(fs.readFileSync(path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'task-card.md'), 'utf8'), /land-23/);
});
