'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const askhuman = require('../lib/askhuman.js');

const { parse, problem, questionsOf, answersOf, sectionOf, parseAnswered, pendingFor } = askhuman;

// A question is the lines `  - q:` opens and the option/reason lines close,
// so each near-miss below changes one line and nothing else.
function opt(label, o = {}) {
    const branch = 'branch' in o ? o.branch : (o.assumed ? null : '分支甲');
    const pro = 'pro' in o ? o.pro : '老客戶不壞';
    const con = 'con' in o ? o.con : '多一條維護線';
    const head = '    option: ' + label + (branch === null ? '' : ' → ' + branch) + (o.assumed ? ' (assumed)' : '');
    return [head, ...(pro === null ? [] : ['      pro: ' + pro]), ...(con === null ? [] : ['      con: ' + con])];
}

function question({ q = '要不要留舊路徑？', reason = '只有產品負責人知道', options } = {}) {
    return ['  - q: ' + q, ...options.flatMap((o) => o), ...(reason === null ? [] : ['    reason: ' + reason])];
}

const doc = (...questions) => ['judge text', '', '## Answer', '', 'pick: 拿掉', '', 'ask human:', ...questions.flat()].join('\n');

const Q1 = () => question({ options: [opt('留著'), opt('拿掉', { assumed: true })] });
const Q2 = () => question({ q: '色票用哪一組？', reason: '色彩偏好只有設計師知道', options: [opt('暖色', { branch: '走 warm' }), opt('冷色', { assumed: true })] });

function nearMiss(questions) {
    const p = parse(doc(...questions));
    return problem(p);
}

test('parse reads two questions with options, branches, assumed flags, pro/con and reason', () => {
    const p = parse(doc(Q1(), Q2()));
    assert.equal(p.present, true);
    assert.equal(p.none, false);
    assert.equal(p.questions.length, 2);
    assert.equal(p.questions[0].q, '要不要留舊路徑？');
    assert.equal(p.questions[0].reason, '只有產品負責人知道');
    assert.deepEqual(p.questions[0].options[0], { label: '留著', branch: '分支甲', assumed: false, pro: '老客戶不壞', con: '多一條維護線' });
    assert.deepEqual(p.questions[0].options[1], { label: '拿掉', branch: null, assumed: true, pro: '老客戶不壞', con: '多一條維護線' });
    assert.equal(p.questions[1].options[0].branch, '走 warm');
    assert.equal(p.questions[1].options[1].assumed, true);
    assert.equal(problem(p), null);
});

test('parse reads absent and nothing as no questions, and only the text after ## Answer', () => {
    assert.deepEqual(parse('pick: 拿掉\n\nno questions here'), { present: false, none: true, questions: [] });
    assert.deepEqual(parse('## Answer\n\npick: x\n\nask human: nothing\n'), { present: true, none: true, questions: [] });
    const before = 'ask human:\n  - q: 寫在答案之前\n\n## Answer\n\nask human: nothing\n';
    assert.deepEqual(parse(before), { present: true, none: true, questions: [] });
});

test('parse takes the first ask human: block and stops at the next column-0 line', () => {
    const text = doc(Q1()) + '\n\nnote after the block\n' + '\nask human:\n  - q: 第二個區塊\n';
    const p = parse(text);
    assert.equal(p.questions.length, 1);
    assert.equal(p.questions[0].q, '要不要留舊路徑？');
});

test('problem accepts the valid two-question block', () => {
    assert.equal(problem(parse(doc(Q1(), Q2()))), null);
});

test('problem rejects five questions, one over the cap', () => {
    const msg = nearMiss([Q1(), Q1(), Q1(), Q1(), Q1()]);
    assert.match(msg, /5 題/);
    assert.match(msg, /上限 4/);
});

test('problem rejects a question with one option', () => {
    assert.match(nearMiss([question({ options: [opt('拿掉', { assumed: true })] })]), /第1題.*選項 1 個/);
});

test('problem rejects a question with five options', () => {
    const five = ['A', 'B', 'C', 'D'].map((l) => opt(l));
    assert.match(nearMiss([question({ options: [...five, opt('E', { assumed: true })] })]), /第1題.*選項 5 個/);
});

test('problem rejects two assumed options', () => {
    const msg = nearMiss([question({ options: [opt('留著'), opt('拿掉', { assumed: true }), opt('砍掉', { assumed: true })] })]);
    assert.match(msg, /第1題.*\(assumed\) 選項 2 個/);
});

test('problem rejects a question with no assumed option', () => {
    assert.match(nearMiss([question({ options: [opt('留著'), opt('拿掉')] })]), /第1題.*\(assumed\) 選項 0 個/);
});

test('problem rejects an assumed option that carries an arrow', () => {
    assert.match(nearMiss([question({ options: [opt('留著'), opt('拿掉', { assumed: true, branch: '走 x' })] })]), /第1題.*拿掉.*不得帶 →/);
});

test('problem rejects a non-assumed option with no arrow', () => {
    assert.match(nearMiss([question({ options: [opt('留著', { branch: null }), opt('拿掉', { assumed: true })] })]), /第1題.*留著.*缺 →/);
});

test('problem rejects a non-assumed option with an empty branch', () => {
    assert.match(nearMiss([question({ options: [opt('留著', { branch: '' }), opt('拿掉', { assumed: true })] })]), /第1題.*留著.*缺 →/);
});

test('problem rejects a duplicated label within one question', () => {
    assert.match(nearMiss([question({ options: [opt('留著'), opt('留著', { assumed: true })] })]), /第1題.*留著.*重複/);
});

test('problem rejects an option line with no label', () => {
    assert.match(nearMiss([question({ options: [opt(''), opt('拿掉', { assumed: true })] })]), /第1題.*缺 label/);
});

test('problem rejects an option missing its con line', () => {
    assert.match(nearMiss([question({ options: [opt('留著', { con: null }), opt('拿掉', { assumed: true })] })]), /第1題.*留著.*缺 con:/);
});

test('problem rejects an option missing its pro line', () => {
    assert.match(nearMiss([question({ options: [opt('留著', { pro: null }), opt('拿掉', { assumed: true })] })]), /第1題.*留著.*缺 pro:/);
});

test('problem rejects two questions with the same q text, naming both', () => {
    assert.match(nearMiss([Q1(), Q1()]), /第2題.*與第1題的問句重複/);
});

test('problem still accepts two different questions', () => {
    assert.equal(nearMiss([Q1(), Q2()]), null);
});

test('problem rejects a question with no q or no reason, and names the second question', () => {
    assert.match(nearMiss([Q1(), question({ q: '', options: [opt('留著'), opt('拿掉', { assumed: true })] })]), /第2題.*缺 q:/);
    assert.match(nearMiss([question({ reason: null, options: [opt('留著'), opt('拿掉', { assumed: true })] })]), /第1題.*缺 reason:/);
});

test('questionsOf shapes each question for AskUserQuestion with the header and the assumed description', () => {
    const qs = questionsOf(parse(doc(Q1(), Q2())));
    assert.deepEqual(qs[0], {
        header: '判官 1/2',
        question: '要不要留舊路徑？（無路徑可答：只有產品負責人知道）',
        options: [
            { label: '留著', description: '→ 分支甲' },
            { label: '拿掉', description: '判決假設這個 — 照 pick:' },
        ],
        multiSelect: false,
    });
    assert.equal(qs[1].header, '判官 2/2');
    assert.equal(qs[1].options[0].description, '→ 走 warm');
});

const ANSWER_KEY_1 = '要不要留舊路徑？（無路徑可答：只有產品負責人知道）';
const ANSWER_KEY_2 = '色票用哪一組？（無路徑可答：色彩偏好只有設計師知道）';

test('answersOf reports all assumed as 照 pick: with no off rows', () => {
    const r = answersOf(parse(doc(Q1(), Q2())), { [ANSWER_KEY_1]: '拿掉', [ANSWER_KEY_2]: '冷色' });
    assert.deepEqual(r.missing, []);
    assert.equal(r.decision, '照 pick:');
    assert.deepEqual(r.rows.map((x) => [x.q, x.assumed, x.answer, x.branch, x.off, x.outside]), [
        ['要不要留舊路徑？', '拿掉', '拿掉', null, false, false],
        ['色票用哪一組？', '冷色', '冷色', null, false, false],
    ]);
});

test('answersOf joins one off row into the decision line with its branch', () => {
    const r = answersOf(parse(doc(Q1(), Q2())), { [ANSWER_KEY_1]: '留著', [ANSWER_KEY_2]: '冷色' });
    assert.equal(r.rows[0].off, true);
    assert.equal(r.rows[0].outside, false);
    assert.equal(r.rows[0].branch, '分支甲');
    assert.equal(r.decision, '照 留著 → 分支甲');
});

test('answersOf joins two off rows with the full-width semicolon', () => {
    const r = answersOf(parse(doc(Q1(), Q2())), { [ANSWER_KEY_1]: '留著', [ANSWER_KEY_2]: '暖色' });
    assert.equal(r.decision, '照 留著 → 分支甲；照 暖色 → 走 warm');
});

test('answersOf marks an answer matching no option as outside and asks for a second ask with --record', () => {
    const r = answersOf(parse(doc(Q1(), Q2())), { [ANSWER_KEY_1]: '砍掉', [ANSWER_KEY_2]: '冷色' });
    assert.deepEqual([r.rows[0].off, r.rows[0].outside, r.rows[0].branch], [true, true, null]);
    assert.equal(r.decision, '分支外 — 照 questions: 追問');
});

test('answersOf lists a question with no entry as missing and accepts the {answers} form', () => {
    const r = answersOf(parse(doc(Q1(), Q2())), { answers: { [ANSWER_KEY_1]: '拿掉' } });
    assert.deepEqual(r.missing, ['色票用哪一組？']);
    assert.equal(r.rows.length, 1);
    assert.equal(r.decision, '照 pick:');
});

test('sectionOf writes the exact section, one row per question and the decision under the table', () => {
    const rows = [
        { q: '要不要留舊路徑？', assumed: '拿掉', answer: '留著', branch: '分支甲', off: true, outside: false },
        { q: '色票 | 哪組？', assumed: '冷色', answer: '冷色', branch: null, off: false, outside: false },
    ];
    assert.equal(sectionOf(rows, '照 留著 → 分支甲', '2026-10-30T08:00:00.000Z'), [
        '## 人類的回答',
        '',
        'answered: 2026-10-30T08:00:00.000Z',
        '',
        '| 題目 | 判官假設 | 回答 | 分支 |',
        '|---|---|---|---|',
        '| 要不要留舊路徑？ | 拿掉 | 留著 | 分支甲 |',
        '| 色票 \\| 哪組？ | 冷色 | 冷色 | 照 pick: |',
        'decision: 照 留著 → 分支甲',
        '',
    ].join('\n'));
});

test('parseAnswered reads back what sectionOf wrote, including off and outside rows', () => {
    const iso = '2026-10-30T08:00:00.000Z';
    const r = answersOf(parse(doc(Q1(), Q2())), { [ANSWER_KEY_1]: '砍掉', [ANSWER_KEY_2]: '暖色' });
    const decision = r.decision;
    const text = doc(Q1(), Q2()) + '\n' + sectionOf(r.rows, decision, iso);
    assert.deepEqual(parseAnswered(text), {
        at: iso,
        rows: [
            { q: '要不要留舊路徑？', assumed: '拿掉', answer: '砍掉', branch: null, off: true, outside: true },
            { q: '色票用哪一組？', assumed: '冷色', answer: '暖色', branch: '走 warm', off: true, outside: false },
        ],
        decision,
    });
});

test('parseAnswered returns null when there is no 人類的回答 section', () => {
    assert.equal(parseAnswered(doc(Q1())), null);
});

// A judgement file as judge.js record writes its frontmatter, with the
// ask human: block under ## Answer. The test appends the section itself.
function judgement(root, name, { judged, session, human = 'yes' }) {
    const dir = path.join(root, 'docs', 'judgements');
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, name);
    const text = [
        '---',
        'judged: ' + judged,
        'model: fable',
        'agent: fankeel-judge',
        'task: "pick a colour"',
        'session: ' + session,
        'stage: design',
        'human: ' + human,
        '---',
        '',
        '# 色票',
        '',
        '## Question',
        '',
        '色票用哪一組？',
        '',
        '## Answer',
        '',
        'pick: 冷色',
        'ask human:',
        '  - q: 色票用哪一組？',
        '    option: 暖色 → 走 warm',
        '      pro: 溫暖',
        '      con: 偏黃',
        '    option: 冷色 (assumed)',
        '      pro: 清爽',
        '      con: 偏冷',
        '    reason: 色彩偏好只有設計師知道',
        '',
    ].join('\n');
    fs.writeFileSync(file, text);
    return file;
}

test('pendingFor picks the newest unanswered human judgement of the session and goes null once answered', () => {
    const root = tmp('fankeel-askhuman-');
    const A = 'aaaaaaaa-1111-2222-3333-444444444444';
    const B = 'bbbbbbbb-1111-2222-3333-444444444444';
    const older = judgement(root, '2026-10-29-old.md', { judged: '2026-10-29T10:00:00.000Z', session: A });
    const newer = judgement(root, '2026-10-30-new.md', { judged: '2026-10-30T10:00:00.000Z', session: A });
    const other = judgement(root, '2026-10-30-other.md', { judged: '2026-10-30T11:00:00.000Z', session: B });
    judgement(root, '2026-10-30-no-human.md', { judged: '2026-10-30T12:00:00.000Z', session: A, human: 'no' });

    const first = pendingFor(root, A);
    assert.equal(first.file, newer);
    assert.deepEqual(first.questions, questionsOf(parse(fs.readFileSync(newer, 'utf8'))));
    assert.equal(first.questions.length, 1);

    fs.appendFileSync(newer, sectionOf(answersOf(parse(fs.readFileSync(newer, 'utf8')), { [ANSWER_KEY_2]: '冷色' }).rows, '照 pick:', '2026-10-30T09:00:00.000Z'));
    assert.equal(pendingFor(root, A).file, older);

    fs.appendFileSync(older, sectionOf(answersOf(parse(fs.readFileSync(older, 'utf8')), { [ANSWER_KEY_2]: '冷色' }).rows, '照 pick:', '2026-10-30T09:00:00.000Z'));
    assert.equal(pendingFor(root, A), null);

    assert.equal(pendingFor(root, B).file, other);
    assert.equal(pendingFor(root, 'cccccccc-1111-2222-3333-444444444444'), null);
});

test('pendingFor is null when no judgements directory exists', () => {
    assert.equal(pendingFor(tmp('fankeel-askhuman-empty-'), 'aaaaaaaa-1111-2222-3333-444444444444'), null);
});

const { followupOf, followupSectionOf, hasFollowup, OUTSIDE_DECISION } = askhuman;

test('followupOf asks what to do with the outside answers and what to add, naming the record by its file name', () => {
    const rows = [{ q: '要不要留舊路徑？', assumed: '拿掉', answer: '看情況', branch: null, off: true, outside: true }];
    const asked = followupOf(rows, '2026-10-30-new.md');
    assert.deepEqual(asked.map((q) => q.header), ['判官 追問', '判官 補充']);
    assert.equal(asked[0].question, '你的回答「看情況」不在判官給的選項裡，要怎麼辦？');
    assert.deepEqual(asked[0].options.map((o) => o.label), ['帶我的回答重問判官 (Recommended)', '照原 pick 做', '先不做']);
    assert.ok(asked[0].options[0].description.includes('record: 2026-10-30-new.md'));
    assert.deepEqual(asked[1].options.map((o) => o.label), ['沒有要補充 (Recommended)', '我要補充（寫在 Other）']);
    assert.ok(asked.every((q) => q.multiSelect === false));
});

test('followupSectionOf files supplement 無 when 我要補充 is picked with an empty Other, and keeps typed text', () => {
    const asked = followupOf([{ outside: true, answer: 'x' }], 'r.md');
    const q = (extra) => followupSectionOf(asked, { [asked[0].question]: '帶我的回答重問判官 (Recommended)', [asked[1].question]: extra }, 'T');
    const empty = q('我要補充（寫在 Other）');
    assert.equal(empty.supplement, '');
    assert.ok(empty.section.includes('supplement: 無'));
    const typed = q('  看舊版的頁  ');
    assert.equal(typed.supplement, '看舊版的頁');
    assert.ok(typed.section.includes('supplement: 看舊版的頁'));
});

test('followupSectionOf files the choice and the supplement, and names what is missing', () => {
    const asked = followupOf([{ answer: '看情況', outside: true }], 'x.md');
    const reask = followupSectionOf(asked, { [asked[0].question]: '帶我的回答重問判官 (Recommended)', [asked[1].question]: '也看一下舊版的頁' }, '2026-11-10T00:00:00.000Z');
    assert.equal(reask.decision, '重問 — 寫第二份 brief');
    assert.equal(reask.supplement, '也看一下舊版的頁');
    assert.match(reask.section, /^## 追問\n\nfollowup: 2026-11-10T00:00:00.000Z\nchoice: 帶我的回答重問判官 \(Recommended\)\nsupplement: 也看一下舊版的頁\ndecision: 重問 — 寫第二份 brief\n$/);
    const keep = followupSectionOf(asked, { [asked[0].question]: '照原 pick 做', [asked[1].question]: '沒有要補充 (Recommended)' }, 'T');
    assert.deepEqual([keep.decision, keep.supplement], ['照 pick:', '']);
    assert.match(keep.section, /^supplement: 無$/m);
    assert.equal(followupSectionOf(asked, { [asked[0].question]: '先不做' }, 'T').decision, '先不做');
    assert.equal(followupSectionOf(asked, { [asked[0].question]: '我自己來' }, 'T').decision, '追問也在分支外 — 照回答處理');
    assert.deepEqual(followupSectionOf(asked, {}, 'T'), { missing: asked[0].question });
});

test('pendingFor returns the follow-up for an answer outside every option, and nothing once followed up or under the old wording', () => {
    const root = tmp('fankeel-askhuman-followup-');
    const A = 'aaaaaaaa-1111-2222-3333-444444444444';
    const file = judgement(root, '2026-10-30-new.md', { judged: '2026-10-30T10:00:00.000Z', session: A });
    const p = parse(fs.readFileSync(file, 'utf8'));
    const { rows, decision } = answersOf(p, { [ANSWER_KEY_2]: '看情況' });
    assert.equal(decision, OUTSIDE_DECISION);
    fs.appendFileSync(file, '\n' + sectionOf(rows, decision, '2026-10-30T11:00:00.000Z'));
    const pending = pendingFor(root, A);
    assert.equal(pending.file, file);
    assert.deepEqual(pending.questions, followupOf(rows, '2026-10-30-new.md'));
    assert.equal(hasFollowup(fs.readFileSync(file, 'utf8')), false);
    const asked = pending.questions;
    fs.appendFileSync(file, '\n' + followupSectionOf(asked, { [asked[0].question]: '先不做' }, 'T').section);
    assert.equal(hasFollowup(fs.readFileSync(file, 'utf8')), true);
    assert.equal(pendingFor(root, A), null);

    const old = judgement(root, '2026-10-31-old-wording.md', { judged: '2026-10-31T10:00:00.000Z', session: A });
    fs.appendFileSync(old, '\n' + sectionOf(rows, '分支外 — 第二次 /fankeel-ask 帶 --record ' + old, '2026-10-31T11:00:00.000Z'));
    assert.equal(pendingFor(root, A), null);
});

// A judge that writes option codes ("D 加 C") asks a question the user cannot
// read: the check flags option-code shapes only (選項/方案/選 + letter, （B）, "X 加/與/和/、 Y", a field that is only a letter), not a lone letter in ordinary prose.
test('problem sends back an option code and names the field and the word', () => {
    const codes = doc(question({ q: '先做哪一步？', options: [
        opt('只做暫存夾', { assumed: true }),
        opt('現在加 warn → 第一步變成 D 加 B'),
    ] }));
    assert.equal(problem(parse(codes)), '第1題：→ 的 "D"');
    const inLabel = doc(question({ options: [opt('D 加 C', { assumed: true }), opt('拿掉')] }));
    assert.equal(problem(parse(inLabel)), '第1題：label 的 "D"');
    const inPro = doc(question({ options: [opt('留著', { assumed: true, pro: '和方案 C 一致' }), opt('拿掉')] }));
    assert.equal(problem(parse(inPro)), '第1題：pro 的 "C"');
    const inQ = doc(question({ q: '選項 B 要不要留？', options: [opt('留著', { assumed: true }), opt('拿掉')] }));
    assert.equal(problem(parse(inQ)), '第1題：q 的 "B"');
    const inReason = doc(question({ reason: '（B）只有你知道', options: [opt('留著', { assumed: true }), opt('拿掉')] }));
    assert.equal(problem(parse(inReason)), '第1題：reason 的 "B"');
});

test('problem sends back a bare id or Task number', () => {
    const hex = doc(question({ options: [opt('留著', { assumed: true, pro: '見 8df7853d' }), opt('拿掉')] }));
    assert.equal(problem(parse(hex)), '第1題：pro 的 "8df7853d"');
    const task = doc(question({ q: 'Task 3 要不要留？', options: [opt('留著', { assumed: true }), opt('拿掉')] }));
    assert.equal(problem(parse(task)), '第1題：q 的 "Task 3"');
});

test('problem lets A/B 測試, C 語言 and Plan A through', () => {
    const ok = doc(question({ q: '要做 A/B 測試嗎？', reason: '用 C 語言寫', options: [opt('照 Plan A 做', { assumed: true }), opt('拿掉')] }));
    assert.equal(problem(parse(ok)), null);
});

test('problem lets plain Chinese, words like API and code spans through', () => {
    assert.equal(problem(parse(doc(Q1(), Q2()))), null);
    const ok = doc(question({ q: '要不要改 API 的 `A` 欄？', options: [opt('留著', { assumed: true }), opt('拿掉')] }));
    assert.equal(problem(parse(ok)), null);
});
