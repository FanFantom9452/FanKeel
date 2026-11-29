'use strict';
// docs/90-agent/plans/2026-11-25-pane-todo-flow-entry-a1-survey.md: hooks/pane-survey.ts reads a survey report and a
// TODO entry for the Pane's TODO tab. The engine cannot require lib/, so each rule is pinned here to the code it copies.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const handoff = require('../lib/handoff.js');
const { parseReport } = require('../lib/gatereport.js');
const tmp = require('./tmp.js');

const ROOT = path.join(__dirname, '..');
const load = () => import(pathToFileURL(path.join(ROOT, 'hooks', 'pane-survey.ts')).href);
const PATROL = path.join(ROOT, 'docs', '90-agent', 'records', 'task-20261124T130719', 'survey.md');
const BOUNDED = path.join(ROOT, 'docs', '90-agent', 'records', 'task-20261125T080438', 'survey-2.md');
const UI = path.join(ROOT, 'station-ui', 'src', 'components', 'GatePage.tsx');
// The 2026-11-25 patrol's real report (.fankeel/build/task-20261125T124742/survey.md), line 1 led by ids as the
// survey skill now writes it: 30 picks whose line-1 titles are short rewrites of their rows' titles.
const PICKED = path.join(ROOT, 'tests', 'fixtures', 'pane-survey', 'task-20261125T124742-survey.md');
const REAL = path.join(ROOT, '.fankeel', 'build', 'task-20261125T124742', 'survey.md');
const PICK_IDS = ['ask-5', 'audit-15', 'build-22', 'compact-9', 'dedup-1', 'design-20', 'docs-23', 'eval-4', 'foreign-model-1', 'foreign-model-2',
    'foreign-model-6', 'foreign-model-7', 'guard-20', 'judge-9', 'land-21', 'land-22', 'pane-33', 'render-12', 'retro-3', 'stall-3',
    'station-117', 'station-ui-12', 'station-ui-24', 'tune-11', 'stall-2', 'station-ui-17', 'notify-3', 'verify-11', 'pane-30', 'pane-34'];
const loadStatus = () => import(pathToFileURL(path.join(ROOT, 'hooks', 'pane-status.ts')).href);
const read = (file) => {
    assert.ok(fs.existsSync(file), 'fixture moved: ' + file);
    return fs.readFileSync(file, 'utf8');
};

test('surveyName finds the file handoffPath names, on a first and a later lap', async () => {
    const { surveyName } = await load();
    const first = { started: '2026-10-10T20:33:51.000Z', stage: 'survey', moves: [['survey', 1, 0]] };
    const again = Object.assign({}, first, { moves: [['survey', 1, 0], ['design', 2, 0], ['survey', 3, 0]] });
    for (const data of [first, again]) {
        const name = path.posix.basename(handoff.handoffPath('F:/proj', data, 'survey'));
        assert.equal(surveyName(['context.md', 'survey-pending.json', name, 'design.md']), name);
    }
    assert.equal(surveyName(['survey.md', 'survey-2.md', 'survey-10.md']), 'survey-10.md');
    assert.equal(surveyName(['survey-2.md', 'survey.md']), 'survey-2.md');
    assert.equal(surveyName(['survey-pending.json', 'survey-2-pending.json', 'surveyor.md', 'survey-g1.md']), null);
    assert.equal(surveyName([]), null);
});

test('ROW, DO_NOW and the verdict words are GatePage.tsx\'s', async () => {
    const m = await load();
    const ui = read(UI);
    const src = (name) => {
        const got = new RegExp('^const ' + name + ' = /(.+)/;$', 'm').exec(ui);
        assert.ok(got, 'GatePage.tsx has no one-line `const ' + name + ' = /…/;`');
        return got[1];
    };
    assert.equal(m.ROW.source, src('ROW'));
    assert.equal(m.DO_NOW.source, src('DO_NOW'));
    assert.equal(m.LEAD.source, src('LEAD'));
    const verdicts = /^const VERDICTS = (.+)$/m.exec(ui);
    assert.ok(verdicts, 'GatePage.tsx has no one-line VERDICTS');
    assert.deepEqual(m.VERDICTS.map((v) => v[0]), [...verdicts[1].matchAll(/\['([^']+)', '\w+'/g)].map((x) => x[1]));
});

test('the patrol report: 13 do-now picks in the do-now line order, the other 43 under their headings', async () => {
    const { parseSurvey } = await load();
    const s = parseSurvey(read(PATROL));
    assert.deepEqual(s.picks.map((t) => t.id), ['ask-4', 'audit-14', 'design-19', 'handoff-6', 'land-20', 'mobile-1', 'render-11',
        'station-116', 'station-ui-10', 'station-ui-12', 'station-ui-23', 'survey-8', 'todo-11']);
    assert.deepEqual(s.picks[0], { id: 'ask-4', title: 'ask 截圖｜事後查不回', why: '抽圖用 open 旗標還是新 verb，判決留給 design 定', verdict: 'now' });
    assert.deepEqual(s.picks[1], { id: 'audit-14', title: 'audit 技能｜沒提 sweep', why: 'skills/fankeel-audit/SKILL.md:90 的 residue 段沒有 --sweep 與 --dry-run', verdict: 'now' });
    assert.equal(s.picks[7].title, '/phone/attach｜沒人呼叫');
    assert.deepEqual(s.groups.map((g) => [g.name, g.rows.length]), [['Ready', 2], ['Needs a decision', 5], ['Blocked', 8], ['Watch', 28]]);
    assert.deepEqual(s.groups[0].rows[0], { id: 'pane-21', title: 'Pane｜Desktop 實機沒點過', why: '要你在 Desktop 上親手點', verdict: 'ask' });
    assert.deepEqual(s.groups[2].rows[0], { id: 'audit-1', title: 'Trovara 文件｜等新機器再搬', why: '等使用者換新機器（重蓋日期）', verdict: 'wait' });
    assert.deepEqual(s.groups[3].rows[0], { id: 'audit-10', title: '測試｜serve 重啟測試偶發紅', why: '', verdict: 'keep' });
    assert.equal(s.cls, 'architectural');
    assert.match(s.next, /^6 stages: /);
    assert.deepEqual(s.counts, { notFound: 2, unknown: 2, skipped: 1584 });
    assert.equal(s.reads.length, 7);
    assert.deepEqual(s.reads[0], { path: 'docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md', why: '截圖留存的完整規格，以第二節為準' });
});

test('the bounded report: no TODO rows, its first line is the conclusion, route unchanged gives no next', async () => {
    const { parseSurvey } = await load();
    const text = read(BOUNDED);
    const s = parseSurvey(text);
    assert.deepEqual(s.picks, []);
    assert.deepEqual(s.groups, []);
    assert.equal(s.conclusion, text.split(/\r?\n/)[0]);
    assert.equal(s.cls, 'bounded');
    assert.equal(s.next, '');
    assert.deepEqual(s.counts, { notFound: 1, unknown: 3, skipped: 1584 });
    assert.equal(s.reads.length, 8);
    assert.deepEqual(s.reads[0], { path: 'docs/90-agent/judgements/2026-11-25-flow-entry-route-pane-survey.md', why: '判決的 pick 與 Summary，兩刀的做法、行數與測試名' });
});

test('the 2026-11-25 patrol report: all 30 picks carry their entry id, in line-1 order, each its own row', async () => {
    const { parseSurvey } = await load();
    const s = parseSurvey(read(PICKED));
    assert.equal(s.picks.length, 30);
    assert.deepEqual(s.picks.filter((t) => !t.id).map((t) => t.title), [], 'picks with no id open nothing on the Pane');
    assert.deepEqual(s.picks.map((t) => t.id), PICK_IDS);
    assert.deepEqual(s.picks[0], { id: 'ask-5', title: 'ask 一次只收一題', why: '先設計', verdict: 'now' });
    assert.deepEqual(s.picks[28], { id: 'pane-30', title: 'Pane 遠端 chip 沒反應', why: '顯示原因幾秒', verdict: 'now' });
    assert.deepEqual(s.groups.map((g) => [g.name, g.rows.length]), [['Ready', 7], ['Needs a decision', 1], ['Blocked', 8], ['Watch', 30]]);
});

// pane-35 完成條件「Pane 上每一列都能點開看全文」: each pick's row on the TODO tab carries press open-todo with its id.
// The tab draws eight picks, then 還有 N 條 (hooks/pane-status.ts SHOW), so the 30 are fed eight at a time.
test('every pick of the 2026-11-25 report draws a Pane TODO row whose press is open-todo, its arg the pick id', async () => {
    const { parseSurvey } = await load();
    const { statusRows } = await loadStatus();
    const s = parseSurvey(read(PICKED));
    const entry = { task: 'TODO 全表盤點', class: 'architectural', route: ['survey', 'design', 'plan', 'build', 'verify', 'land'], stage: 'survey', active: true };
    const opens = (survey) => statusRows({ id: 'eeeeeeee-0000-4000-8000-000000000035', entry, others: [], plan: null, cols: 41, room: 1000,
        now: Date.parse('2026-11-25T13:00:00.000Z'), tab: 'todo', survey })
        .filter((r) => r.block === 'survey').flatMap((r) => r.segs).filter((g) => g.press === 'open-todo').map((g) => g.arg);
    for (let i = 0; i < s.picks.length; i += 8) {
        const page = s.picks.slice(i, i + 8);
        assert.deepEqual([...new Set(opens(Object.assign({}, s, { picks: page })))], page.map((t) => t.id), 'picks ' + (i + 1) + '-' + (i + page.length));
    }
    assert.deepEqual([...new Set(opens(s))], PICK_IDS.slice(0, 8), 'the whole report draws its first eight picks, each opening');
});

test('the fixture is the real report but for the ids leading line 1', async (t) => {
    const fixture = read(PICKED).split(/\r?\n/);
    assert.match(fixture[0], /^- do now：ask-5 多題一次收進 \/fankeel-ask；/);
    if (!fs.existsSync(REAL)) return t.skip('.fankeel/build is not committed: ' + REAL);
    const real = fs.readFileSync(REAL, 'utf8').split(/\r?\n/);
    assert.deepEqual(fixture.slice(1), real.slice(1));
    // The real item `design-2 的 F1 F2 改成 TODO 分頁` itself opens with an id-shaped word, so nothing is stripped from it.
    const items = (line) => line.replace(/^- do now：/, '').split('；');
    assert.deepEqual(items(fixture[0]), items(real[0]).map((x, i) => PICK_IDS[i] + ' ' + x));
});

test('a leading id wins over the title; an id with no row keeps the id; no id falls back to the title', async () => {
    const { parseSurvey } = await load();
    const s = parseSurvey(['- do now：a-1 改寫過的短標題；z-9 沒有這列；有一列', '', '## Ready', '- a-1 原本的長標題 — 查了 x — do now', '- b-2 有一列 — do now'].join('\n'));
    assert.deepEqual(s.picks, [
        { id: 'a-1', title: '原本的長標題', why: '查了 x', verdict: 'now' },
        { id: 'z-9', title: '沒有這列', why: '', verdict: 'now' },
        { id: 'b-2', title: '有一列', why: '', verdict: 'now' },
    ]);
    assert.deepEqual(s.groups, []);
});

test('conclusion, class, route and the three counts read what parseReport reads', async () => {
    const { parseSurvey, countOf } = await load();
    const odd = ['> quoted first', 'source: git', '', '結論在這裡。', 'class: bounded', 'skipped: none', 'class: architectural — 後寫的算', 'route: unchanged'].join('\n');
    for (const text of [read(PATROL), read(BOUNDED), odd]) {
        const ours = parseSurvey(text);
        const theirs = parseReport('survey', text);
        assert.equal(ours.conclusion, theirs.conclusion || '');
        assert.equal(ours.cls, String(theirs.class || '').trim().split(/\s+/)[0]);
        assert.equal(ours.next, /^unchanged\b/.test(String(theirs.route || '').trim()) ? '' : String(theirs.route || '').trim());
        assert.deepEqual(ours.counts, { notFound: countOf(theirs.notFound), unknown: countOf(theirs.unknown), skipped: countOf(theirs.skipped) });
    }
    assert.equal(parseSurvey(odd).cls, 'architectural');
});

test('countOf: none is 0, a leading number is that number, else the items between ； or 、', async () => {
    const { countOf } = await load();
    assert.equal(countOf(undefined), 0);
    assert.equal(countOf(''), 0);
    assert.equal(countOf('none'), 0);
    assert.equal(countOf('無'), 0);
    assert.equal(countOf('沒有（全讀到）'), 0);
    assert.equal(countOf('沒有宣告的 a'), 1);
    assert.equal(countOf('1584 個檔沒有宣告規則；3 個超過上限'), 1584);
    assert.equal(countOf('`pane-survey`（要新建的測試檔）'), 1);
    assert.equal(countOf('甲；乙；丙'), 3);
    assert.equal(countOf('69d3790a 有沒有跑過扇出；mobile-1 相鄰的是哪個 a.m-btn'), 2);
    assert.equal(countOf('judge.images、phone/attach 都沒有宣告（前者還沒做）'), 2);
});

test('reads are readsOf\'s lines, at most 8, split at the first em dash', async () => {
    const { parseSurvey } = await load();
    const dir = tmp('pane-survey-');
    const nine = ['結論。', '', 'reads:', 'old.md — 被後面的蓋掉', '', 'reads:', ...Array.from({ length: 9 }, (_, i) => '- f' + i + '.md — 原因 ' + i), 'bare.md', '', '```json gate', '{}', '```'].join('\n');
    for (const text of [read(PATROL), read(BOUNDED), nine, '沒有 reads 的報告']) {
        const file = path.join(dir, 'survey.md');
        fs.writeFileSync(file, text);
        const ours = parseSurvey(text).reads.map((r) => (r.why ? r.path + ' — ' + r.why : r.path));
        assert.deepEqual(ours, handoff.readsOf(file).slice(0, 8));
    }
    assert.deepEqual(parseSurvey(nine).reads[0], { path: 'f0.md', why: '原因 0' });
});

test('GatePage.test.tsx\'s odd rows read the same here: a named title with no row, no verdict, an unknown verdict', async () => {
    const { parseSurvey } = await load();
    const s = parseSurvey(['- do now：`沒有這列`；有一列', '', '## Ready', '- a-1 有一列 — do now', '- b-2 沒結論的列', '- c-3 怪結論 — 證據 — maybe later'].join('\r\n'));
    assert.deepEqual(s.picks, [
        { id: null, title: '沒有這列', why: '', verdict: 'now' },
        { id: 'a-1', title: '有一列', why: '', verdict: 'now' },
    ]);
    assert.deepEqual(s.groups, [{ name: 'Ready', rows: [
        { id: 'b-2', title: '沒結論的列', why: '', verdict: 'other' },
        { id: 'c-3', title: '怪結論', why: '證據', verdict: 'other' },
    ] }]);
    assert.deepEqual(parseSurvey(''), { picks: [], groups: [], conclusion: '', cls: '', next: '', reads: [], counts: { notFound: 0, unknown: 0, skipped: 0 } });
});

test('one parse of the 180-line patrol report stays far under the 5 ms redraw budget', async () => {
    const { parseSurvey } = await load();
    const text = read(PATROL);
    parseSurvey(text);
    const t0 = process.hrtime.bigint();
    for (let i = 0; i < 50; i++) parseSurvey(text);
    const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 50;
    assert.ok(ms < 5, ms.toFixed(3) + ' ms a parse');
});

const todo = require('../lib/todo.js');
// docs/90-agent/todo/docs-23.md, its frontmatter and three of its body lines as written on 2026-11-25.
const DOCS_23 = [
    '---',
    'label: docs',
    'title: docs｜一次研究很多題沒有說明',
    'description: 現在：guide 12 頁沒有一頁說要同時研究很多題時怎麼做，使用者只好開很多對話、各自 commit。',
    'state: ready',
    'group: 多線研究',
    '---',
    '',
    '**這條是索引，不是規格。** 規格是判決 [2026-11-25-orca-parallel-agents](../judgements/2026-11-25-orca-parallel-agents.md) 的原文：§7（:199-205）三步與 :211。',
    '- 要做什麼：在 `docs/01-guide/getting-started.md` 新增「一次研究很多題」一節。',
    '',
    '完成條件：getting-started.md 有這一節，三步與判決 §7 一致、例子可照抄；version.js 與 todo-check.js 通過。',
    '',
].join('\n');

test('parseTodoEntry reads the five fields and the body lib/todo.js parse reads, and the 完成條件 line', async () => {
    const { parseTodoEntry } = await load();
    for (const text of [DOCS_23, DOCS_23.replace(/\n/g, '\r\n')]) {
        const ours = parseTodoEntry('docs-23', text);
        const theirs = todo.parse(text);
        for (const k of ['title', 'description', 'state', 'label', 'group']) assert.equal(ours[k], theirs[k], k);
        assert.equal(ours.body.join('\n'), theirs.body.replace(/\r\n/g, '\n'));
        assert.equal(ours.done !== '', /^[ \t]*完成條件：/m.test(text));
    }
    const e = parseTodoEntry('docs-23', DOCS_23);
    assert.equal(e.id, 'docs-23');
    assert.equal(e.title, 'docs｜一次研究很多題沒有說明');
    assert.equal(e.group, '多線研究');
    assert.equal(e.done, 'getting-started.md 有這一節，三步與判決 §7 一致、例子可照抄；version.js 與 todo-check.js 通過。');
    assert.equal(e.body.length, 4);
    assert.match(e.body[0], /^\*\*這條是索引/);
});

test('an entry with no frontmatter, no title or no 完成條件 still reads: the id stands in for the title', async () => {
    const { parseTodoEntry } = await load();
    assert.deepEqual(parseTodoEntry('x-1', 'just body'), { id: 'x-1', title: 'x-1', description: '', state: '', label: '', group: '', done: '', accepted: false, body: ['just body'] });
    assert.deepEqual(parseTodoEntry('x-2', '---\nstate: "done"\n---\n'), { id: 'x-2', title: 'x-2', description: '', state: 'done', label: '', group: '', done: '', accepted: false, body: [] });
    const wrapped = parseTodoEntry('x-3', '---\ntitle: t\n---\n\n  完成條件：第一行\n第二行\n\n不算\n');
    assert.equal(wrapped.done, '第一行\n第二行');
    assert.equal(parseTodoEntry('x-4', '---\ntitle: t\n---\n完成條件：\n').done, '');
});

const { sections } = require('../lib/todolint.js');
// todo-acceptance §1: docs-23 as group E rewrites an open entry — a source line, then 要做的, 驗收 and 不算完成.
const DOCS_23_NEW = [
    '---',
    'label: docs',
    'title: docs｜一次研究很多題沒有說明',
    'description: 現在：guide 12 頁沒有一頁說要同時研究很多題時怎麼做。',
    'state: ready',
    '---',
    '',
    '來源：docs-23 的重寫。',
    '',
    '## 要做的',
    '- docs/01-guide/getting-started.md 新增「一次研究很多題」一節',
    '',
    '## 驗收',
    '- run: node --test tests/getting-started.test.js',
    '- user: docs/01-guide/getting-started.md 「這節看得懂」',
    '',
    '## 不算完成',
    '- touch: tests/skill-size.test.js',
    '',
].join('\n');

test('parseTodoEntry reads the ## 驗收 items lib/todolint.js sections reads as done, and leaves that section out of the body', async () => {
    const { parseTodoEntry } = await load();
    for (const text of [DOCS_23_NEW, DOCS_23_NEW.replace(/\n/g, '\r\n')]) {
        const e = parseTodoEntry('docs-23', text);
        assert.equal(e.done, sections(text).accept.map((a) => a.raw).join('\n'));
        assert.equal(e.done, 'run: node --test tests/getting-started.test.js\nuser: docs/01-guide/getting-started.md 「這節看得懂」');
        assert.deepEqual(e.body, ['來源：docs-23 的重寫。', '', '## 要做的', '- docs/01-guide/getting-started.md 新增「一次研究很多題」一節', '',
            '## 不算完成', '- touch: tests/skill-size.test.js']);
        assert.equal(e.state, 'ready');
    }
});

test('a ## 驗收 with no items falls back to the 完成條件 line, and a done entry with both reads the items', async () => {
    const { parseTodoEntry } = await load();
    const empty = parseTodoEntry('x-5', '---\ntitle: t\n---\n## 驗收\n\n完成條件：舊的一行\n');
    assert.equal(empty.done, '舊的一行');
    assert.deepEqual(empty.body, ['## 驗收', '', '完成條件：舊的一行']);
    const both = parseTodoEntry('x-6', '---\ntitle: t\nstate: done\n---\n完成條件：舊的\n\n## 驗收\n- run: node scripts/a.js\n');
    assert.equal(both.done, 'run: node scripts/a.js');
    assert.deepEqual(both.body, ['完成條件：舊的', '']);
});

test('every ## 驗收 section adds its items, as lib/todolint.js blocks() does, and none stays in the body', async () => {
    const { parseTodoEntry } = await load();
    const text = ['---', 'title: t', '---', '## 驗收', '- run: a', '## 其他', '- x', '## 驗收', '- run: b', ''].join(String.fromCharCode(10));
    const e = parseTodoEntry('x-7', text);
    assert.equal(e.done, ['run: a', 'run: b'].join(String.fromCharCode(10)));
    assert.equal(e.done, sections(text).accept.map((a) => a.raw).join(String.fromCharCode(10)));
    assert.deepEqual(e.body, ['## 其他', '- x']);
});

test('a ## 驗收 holding only prose bullets is no acceptance: the old 完成條件 line stays the done text', async () => {
    const { parseTodoEntry } = await load();
    const nl = String.fromCharCode(10);
    const e = parseTodoEntry('x-8', ['---', 'title: t', '---', '完成條件：舊的', '', '## 驗收', '- 測試通過', ''].join(nl));
    assert.equal(e.done, '舊的');
    assert.deepEqual(e.body, ['完成條件：舊的', '', '## 驗收', '- 測試通過']);
    const mixed = parseTodoEntry('x-9', ['---', 'title: t', '---', '## 驗收', '- 測試通過', '- user: 看得懂', ''].join(nl));
    assert.equal(mixed.done, 'user: 看得懂');
});

test('the do-now lint requires each item to open with its entry id: a title alone is refused, whatever it says', async () => {
    const entries = [{ id: 'pane-35', title: 'Pane 本輪 TODO｜點不開' }, { id: 'survey-8', title: '盤點 gate｜只給 md 無頁' }];
    const rows = ['## Ready', '- pane-35 Pane 本輪 TODO｜點不開 — 查了 x：do now', '- survey-8 盤點 gate｜只給 md 無頁 — 查了 y：do now'];
    const body = (line) => ['結論。', line, ''].concat(rows).join('\n');
    assert.equal(handoff.doNowProblem(body('- do now：pane-35 點不開；survey-8 盤點給頁'), entries), null);
    assert.equal(handoff.doNowProblem(body('- do now：`pane-35` 點不開；survey-8'), entries), null, 'backticks dropped; an id alone is an item');
    const short = handoff.doNowProblem(body('- do now：點不開；survey-8 盤點給頁'), entries);
    assert.match(short.detail, /leaves out pane-35/);
    assert.doesNotMatch(short.detail, /survey-8/);
    assert.match(short.detail, /do now：<id> <title>；<id> <title>/);
    const titled = handoff.doNowProblem(body('- do now：Pane 本輪 TODO｜點不開；盤點 gate｜只給 md 無頁'), entries);
    assert.ok(titled, 'the whole title with no id is refused');
    assert.match(titled.detail, /leaves out pane-35, survey-8/);
    assert.match(titled.detail, /pane-35, survey-8 are named by title only: open each item with its entry id/);
    const inside = handoff.doNowProblem(body('- do now：點不開 pane-35；survey-8 盤點給頁'), entries);
    assert.match(inside.detail, /leaves out pane-35/, 'the id has to lead its item');
    const hand = [{ id: null, title: '認可上限' }];
    assert.equal(handoff.doNowProblem('- do now：認可上限\n- 認可上限 — 查了 x：do now', hand), null, 'a hand-written TODO.md has no ids: its title names it');
    const { parseSurvey } = await load();
    const text = read(PICKED);
    const real = text.slice(0, text.search(/`{3}json gate/));
    assert.equal(handoff.doNowProblem(real, parseSurvey(text).picks.map((p) => ({ id: p.id, title: p.title }))), null);
});
