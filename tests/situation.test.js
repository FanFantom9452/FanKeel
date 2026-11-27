'use strict';

// design §6 (.fankeel/build/task-20261118T051205/design.md): design.md
// carries a confirmed `## Situation` before a mockup is drawn, and the
// reviewers answer each of its questions. situationProblem is what
// hooks/guard.js (group A) calls before a fankeel:fankeel-mockup dispatch.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { situationProblem, situationQuestions, entryLines, entryProblem } = require('../lib/situation.js');
const { designSkillText } = require('./design-skill-text.js');

const ROOT = path.join(__dirname, '..');
const flat = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\s+/g, ' ');

const CONFIRMED = [
    '# design — x',
    '',
    '## Situation',
    '',
    'PM running several tasks, away from the desk, 30 seconds between tasks.',
    'Q1. 有沒有事卡在我身上？',
    'Q2. 額度今天夠不夠？',
    'volume: now 12 · year 40 · payload 30 KB — fixture',
    'confirmed: 首頁依急迫程度回答三題',
    '',
    '## Use',
    '',
    '- When x, guest wants to y, so that z.',
].join('\n');

test('a design.md with a confirmed ## Situation passes', () => {
    assert.equal(situationProblem(CONFIRMED), null);
});

test('a design.md with no ## Situation is refused, and the refusal teaches asking first', () => {
    const out = situationProblem('# design\n\n## Use\n\n- When x, guest wants to y, so that z.\n');
    assert.equal(typeof out, 'string');
    assert.match(out, /`## Situation`/);
    assert.match(out, /who opens/);
    assert.match(out, /what situation/);
    assert.match(out, /`confirmed:/);
});

test('a ## Situation with no confirmed: line is refused', () => {
    const out = situationProblem(CONFIRMED.replace('confirmed: 首頁依急迫程度回答三題', ''));
    assert.equal(typeof out, 'string');
    assert.match(out, /no `confirmed:` line/);
});

test('a confirmed: line outside ## Situation does not count', () => {
    const text = CONFIRMED.replace('confirmed: 首頁依急迫程度回答三題\n', '') + '\nconfirmed: under Use\n';
    assert.match(situationProblem(text), /no `confirmed:` line/);
});

test('the section runs to the next # or ## heading; a ### inside it stays in it', () => {
    const text = CONFIRMED.replace('confirmed: 首頁依急迫程度回答三題', '### 各頁\nconfirmed: 首頁依急迫程度回答三題');
    assert.equal(situationProblem(text), null);
});

test('a heading with words after Situation still counts; empty or missing text is refused', () => {
    assert.equal(situationProblem(CONFIRMED.replace('## Situation', '## Situation（gate 上定）')), null);
    assert.equal(typeof situationProblem(''), 'string');
    assert.equal(typeof situationProblem(undefined), 'string');
    assert.equal(typeof situationProblem(CONFIRMED.replace('## Situation', '## Situations')), 'string');
});

test('situationQuestions lists the Q<n> lines in order', () => {
    assert.deepEqual(situationQuestions(CONFIRMED), ['Q1. 有沒有事卡在我身上？', 'Q2. 額度今天夠不夠？']);
    assert.deepEqual(situationQuestions('# design\n'), []);
});

// design §2 and §5 (task-20261119T094337): the entry gate's two lines sit in
// the last `## Situation`, after `confirmed:`; entryLines reads them and
// entryProblem is what hooks/guard.js refuses a mockup with.
const ENTRY = (lines) => CONFIRMED.replace('confirmed: 首頁依急迫程度回答三題', ['confirmed: 首頁依急迫程度回答三題'].concat(lines).join('\n'));
const PREC = [
    'precedent: Linear — https://linear.app/ — 看得到：收件匣依急迫度排序 — 不同：我們多一欄額度',
    'precedent: Todoist — https://todoist.com/ — 看得到：今天頁只列今天 — 不同：我們不分專案',
    'example: Things — https://culturedcode.com/things/ — 看得到：今日清單 — 不同：我們有多個任務並行',
];

test('entryLines reads the mockup: line in each of its kinds', () => {
    assert.deepEqual(entryLines(ENTRY(['mockup: one · phone no — 使用者：「直接畫一張」'])).mockup,
        { kind: 'one', count: null, grain: null, phone: 'no' });
    assert.deepEqual(entryLines(ENTRY(['mockup: sketches 4 layout · phone 412 — 使用者：「先看四個方向」 離開中，照建議'])).mockup,
        { kind: 'sketches', count: 4, grain: 'layout', phone: 412 });
    assert.deepEqual(entryLines(ENTRY(['mockup: sketches 4 detail ・ phone no — 使用者：「多一個主要操作畫面」'])).mockup,
        { kind: 'sketches', count: 4, grain: 'detail', phone: 'no' });
    assert.deepEqual(entryLines(ENTRY(['mockup: none · phone no — 使用者：「這次不畫」'])).mockup,
        { kind: 'none', count: null, grain: null, phone: 'no' });
    assert.deepEqual(entryLines(ENTRY(['mockup: none — 使用者：「這次不畫」'])).mockup,
        { kind: 'none', count: null, grain: null, phone: 'no' });
});

test('no mockup: line, a malformed one, or one outside the Situation reads as null', () => {
    assert.deepEqual(entryLines(CONFIRMED), { mockup: null, direction: null });
    assert.equal(entryLines(ENTRY(['mockup: one — 使用者：「直接畫一張」'])).mockup, null);
    assert.equal(entryLines(ENTRY(['mockup: sketches layout · phone no'])).mockup, null);
    assert.equal(entryLines(ENTRY(['mockup: maybe · phone no'])).mockup, null);
    assert.equal(entryLines(CONFIRMED + '\nmockup: one · phone no\n').mockup, null);
    assert.deepEqual(entryLines(''), { mockup: null, direction: null });
    assert.deepEqual(entryLines(undefined), { mockup: null, direction: null });
});

test('entryLines reads the direction: line after mockup:, and the last of each wins', () => {
    const text = ENTRY([
        'mockup: sketches 4 layout · phone no — 使用者：「先看四個方向」',
        'direction: B 待辦清單，加 D 的頂欄 — 使用者：「B 加 D 的頂欄」（sketch-b.html）',
    ]);
    assert.equal(entryLines(text).direction, 'B 待辦清單，加 D 的頂欄 — 使用者：「B 加 D 的頂欄」（sketch-b.html）');
    assert.equal(entryLines(ENTRY(['direction:   '])).direction, null);
    const twice = ENTRY(['mockup: one · phone no', 'mockup: sketches 4 layout · phone no']);
    assert.equal(entryLines(twice).mockup.kind, 'sketches');
});

test('with two ## Situation sections, the last one is read', () => {
    const first = ENTRY(['mockup: one · phone no — 使用者：「直接畫一張」']);
    const second = first + '\n\n## Situation\n\n誰：同一位 PM，重新確認。\nQ1. 現在卡在哪？\nconfirmed: 重新確認\nmockup: sketches 4 layout · phone no — 使用者：「先看四個方向」\n';
    assert.equal(entryLines(second).mockup.kind, 'sketches');
    assert.deepEqual(situationQuestions(second), ['Q1. 現在卡在哪？']);
    assert.match(situationProblem(first + '\n\n## Situation\n\n誰：同一位 PM。\n'), /no `confirmed:` line/);
});

test('with two direction: lines, the second is read', () => {
    const text = ENTRY(['mockup: sketches 4 layout · phone no', 'direction: A 時間軸 — 使用者：「A」', 'direction: C 看板 — 使用者：「改 C」']);
    assert.equal(entryLines(text).direction, 'C 看板 — 使用者：「改 C」');
});

test('a phone width with letters after it is not a well-formed mockup: line', () => {
    assert.equal(entryLines(ENTRY(['mockup: one · phone 412px'])).mockup, null);
    assert.equal(entryLines(ENTRY(['mockup: one · phone nope'])).mockup, null);
});

test('direction sketch: counts only at the start of the prompt', () => {
    const sketches = ENTRY(['mockup: sketches 4 layout · phone no'].concat(PREC));
    assert.match(entryProblem(sketches, 'Draw the full page. direction sketch: x'), /`direction sketch:/);
});

test('entryProblem: no line asks gate A, none refuses, sketches wait for direction:, phone no refuses a phone frame', () => {
    const missing = entryProblem(CONFIRMED, 'draw the now page');
    assert.match(missing, /^fankeel: /);
    for (const s of ['`畫面草圖`', '`手機版`', '`草圖粗細`', '`mockup: <none|one|sketches 4 <layout|detail>> · phone <no|<width>>']) {
        assert.ok(missing.includes(s), s);
    }
    assert.match(entryProblem(ENTRY(['mockup: none · phone no']), 'draw'), /`mockup: none`/);
    const sketches = ENTRY(['mockup: sketches 4 layout · phone no'].concat(PREC));
    assert.match(entryProblem(sketches, 'draw the full page'), /`direction sketch:/);
    assert.equal(entryProblem(sketches, '  direction sketch: A 時間軸 — 繞著時刻組織\n## Situation …'), null);
    const picked = ENTRY(['mockup: sketches 4 layout · phone no', 'direction: A 時間軸 — 使用者：「A」（sketch-a.html）'].concat(PREC));
    assert.equal(entryProblem(picked, 'draw the full page'), null);
    const desktop = ENTRY(['mockup: one · phone no']);
    assert.match(entryProblem(desktop, 'Draw it. Also Draw A Phone Frame at 390.'), /`phone no`/);
    assert.equal(entryProblem(desktop, 'draw it'), null);
    assert.equal(entryProblem(desktop, undefined), null);
    assert.equal(entryProblem(ENTRY(['mockup: one · phone 390']), 'Draw it. Also draw a phone frame at 390.'), null);
});

test('design SKILL.md step 1 writes ## Situation, numbered Q<n>, ending in confirmed:', () => {
    const skill = designSkillText(ROOT).replace(/\s+/g, ' ');
    const step1 = skill.split('### 1. One question at a time')[1].split('### 2.')[0];
    assert.ok(step1.includes('**Situation before the mockup.**'));
    assert.ok(step1.includes('`## Situation`'));
    assert.ok(step1.includes('`confirmed: <the answer the user confirmed>`'));
    assert.ok(step1.includes('`situationProblem`'));
});

test('design SKILL.md step 3 hands both reviews to the mockup agent, which saves mockup-review.md', () => {
    const skill = designSkillText(ROOT).replace(/\s+/g, ' ');
    const step3 = skill.split('### 3. The mockup')[1].split('### 4.')[0];
    assert.ok(step3.includes('The mockup agent dispatches its own reviews'));
    assert.ok(step3.includes('one `fankeel:fankeel-reviewer` per module'));
    assert.ok(step3.includes('the mockup agent saves its return as `.fankeel/build/task-<started>/mockup-review.md`'));
    assert.ok(step3.includes('`answer Q<n>: <data-block>` or `missing Q<n>`'));
    assert.equal((step3.match(/`subagent_type: fankeel:fankeel-mockup`/g) || []).length, 2);
    assert.ok(skill.includes('and every `## Situation` question its `answer Q<n>` or `missing Q<n>` line'));
});

test('the design stage rules ask for a confirmed ## Situation and a self-reviewed mockup', () => {
    const { rulesFor } = require('../lib/stages.js');
    const rules = rulesFor('design', null, { 'design.mockup': 'opus' }).join('\n');
    assert.match(rules, /`## Situation` confirmed, then the approach; wait for a yes\./);
    assert.match(rules, /Mockup first: one page at `design\.mockup`'s model, self-reviewed, /);
    assert.match(rules, /Read the fankeel-design skill on entry: user map, spec file, design review./);
});

const front = (rel) => {
    const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
    const out = {};
    for (const line of m[1].split(/\r?\n/)) {
        const kv = /^([\w-]+):\s*(.*)$/.exec(line);
        if (kv) out[kv[1]] = kv[2];
    }
    return out;
};
const tools = (rel) => front(rel).tools.slice(1, -1).split(',').map((s) => s.trim());

test('the mockup agent can dispatch, and still writes only with Edit and Write', () => {
    const list = tools('agents/fankeel-mockup.md');
    assert.ok(list.includes('Agent'));
    assert.ok(list.includes('Edit') && list.includes('Write') && list.includes('Skill'));
    assert.equal(front('agents/fankeel-mockup.md').model, 'opus');
});

test('the mockup agent dispatches the render reviewer and one reviewer per module, saves the render review, fixes once', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-mockup.md'), 'utf8');
    const sec = text.split('\n## Review it yourself\n')[1];
    assert.ok(sec, 'agents/fankeel-mockup.md has a ## Review it yourself section');
    const body = sec.split('\n## ')[0].replace(/\s+/g, ' ');
    assert.ok(body.includes('one `fankeel:fankeel-render-reviewer`'));
    assert.ok(body.includes('one `fankeel:fankeel-reviewer` per rule module'));
    assert.ok(body.includes('in one response'));
    assert.ok(body.includes('it has no Write'));
    assert.ok(body.includes('`answer Q<n>: <data-block>` or `missing Q<n>`'));
    assert.ok(body.includes('once, and dispatch no second review'));
    assert.ok(body.includes('A tuning request dispatches no review'));
    assert.ok(body.includes('`rework` is not yours to fix'));
    const at = text.indexOf('\n## Review it yourself\n');
    assert.ok(at > text.indexOf('\n## Check it served\n') && at < text.indexOf('\n## Return\n'));
});

test('the mockup agent returns the reviews\' conclusions, not their working', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-mockup.md'), 'utf8');
    const ret = text.split('\n## Return\n')[1].replace(/\s+/g, ' ');
    assert.ok(ret.includes('`quality: <ship|polish|rework> — <the saved review\'s path>`'));
    assert.ok(ret.includes('each `missing Q<n>`'));
    assert.ok(ret.includes('never a shot, a matrix or a walk table'));
});

test('the render reviewer answers each ## Situation question, and a missing one is a stuck: line', () => {
    const text = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-render-reviewer.md'), 'utf8');
    const sec = text.split('\n## Situation\n')[1];
    assert.ok(sec, 'agents/fankeel-render-reviewer.md has a ## Situation section');
    const body = sec.split('\n## ')[0].replace(/\s+/g, ' ');
    assert.ok(body.includes('`answer Q<n>: <data-block>`'));
    assert.ok(body.includes('`missing Q<n>`'));
    assert.ok(body.includes('`stuck: Q<n> — missing: <the question>`'));
    const ret = text.split('\n## Return\n')[1].replace(/\s+/g, ' ');
    assert.ok(ret.includes('`answer Q<n>` and `missing Q<n>` lines'));
    const list = tools('agents/fankeel-render-reviewer.md');
    for (const banned of ['Edit', 'Write', 'NotebookEdit']) assert.ok(!list.includes(banned), banned);
    const input = text.split('\n## Input\n')[1].split('\n## ')[0].replace(/\s+/g, ' ');
    assert.ok(input.includes('whoever dispatched you saves it'));
});

test('a stuck: Q<n> line is read by the existing stuck: reader', () => {
    const { stuckLines } = require('../lib/shots.js');
    const got = stuckLines('disposition: fix\n- stuck: Q2 — missing: 額度今天夠不夠？\n');
    assert.equal(got.length, 1);
});
