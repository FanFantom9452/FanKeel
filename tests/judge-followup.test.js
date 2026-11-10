'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'judge.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';

const ONE_QUESTION = [
    'pick: b',
    'why: fewer stops',
    'ask human:',
    '  - q: 用哪個坡度？',
    '    option: 緩 → 走平路線',
    '      pro: 好走',
    '      con: 慢',
    '    option: 陡 (assumed)',
    '      pro: 快',
    '      con: 累',
    '    reason: 檔案沒有坡度資料',
    '',
].join('\n');

function seed() {
    const root = tmp('fankeel-judge-followup-');
    registry.ensureLayout(root);
    registry.writeSession(root, A, { task: 'pick a ramp', stage: 'design', route: ['survey', 'design'], active: true, claims: [],
        started: new Date().toISOString(), updated: new Date().toISOString() });
    fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'docs', 'README.md'), '# docs\n\n## Judgements\n\n| question | record |\n|---|---|\n\n## Roles\n');
    fs.writeFileSync(path.join(root, 'brief.md'), '# Which ramp?\n\noptions: a, b\n');
    fs.writeFileSync(path.join(root, 'answer.md'), ONE_QUESTION);
    return root;
}

function run(root, args) {
    try {
        return { out: execFileSync(process.execPath, [SCRIPT, ...args, '--root', root], { encoding: 'utf8' }), code: 0 };
    } catch (e) {
        return { out: String(e.stdout || ''), code: e.status };
    }
}

function questionsIn(out) {
    const line = out.split('\n').find((l) => l.startsWith('questions: '));
    return line ? JSON.parse(line.slice('questions: '.length)) : null;
}

function recorded(root) {
    const rec = run(root, ['record', '--session', A, '--brief', path.join(root, 'brief.md'), '--answer', path.join(root, 'answer.md'), '--slug', 'ramp']);
    assert.equal(rec.code, 0, rec.out);
    const dir = path.join(root, 'docs', 'judgements');
    return { file: path.join(dir, fs.readdirSync(dir).find((f) => f.endsWith('.md'))), asked: questionsIn(rec.out) };
}

function answers(root, name, map) {
    const file = path.join(root, name);
    fs.writeFileSync(file, JSON.stringify(map));
    return file;
}

test('a padded or two-line Other answer gives the same follow-up question before and after it is written', () => {
    const askhuman = require('../lib/askhuman.js');
    for (const said of [' 看情況 ', '看情況\n再說']) {
        const root = seed();
        const { file, asked } = recorded(root);
        const out = run(root, ['answered', '--session', A, '--record', file, '--answers', answers(root, 'a.json', { [asked[0].question]: said })]);
        assert.equal(out.code, 0, out.out);
        const printed = questionsIn(out.out);
        const pending = askhuman.pendingFor(root, A);
        assert.ok(pending, 'follow-up must be pending');
        assert.equal(printed[0].question, pending.questions[0].question);
    }
});

test('answered prints the follow-up questions for an answer outside every option, and none for an option', () => {
    const root = seed();
    const { file, asked } = recorded(root);
    const out = run(root, ['answered', '--session', A, '--record', file, '--answers', answers(root, 'a.json', { [asked[0].question]: '看情況' })]);
    assert.equal(out.code, 0, out.out);
    assert.match(out.out, /^decision: 分支外 — 照 questions: 追問$/m);
    const follow = questionsIn(out.out);
    assert.deepEqual(follow.map((q) => q.header), ['判官 追問', '判官 補充']);
    assert.ok(follow[0].options[0].description.includes('record: ' + path.basename(file)));

    const other = seed();
    const second = recorded(other);
    const plain = run(other, ['answered', '--session', A, '--record', second.file, '--answers', answers(other, 'a.json', { [second.asked[0].question]: '陡' })]);
    assert.equal(plain.code, 0, plain.out);
    assert.equal(questionsIn(plain.out), null);
});

test('followup files ## 追問 once, prints the decision and the supplement, and refuses a record with no outside answer', () => {
    const root = seed();
    const { file, asked } = recorded(root);
    const out = run(root, ['answered', '--session', A, '--record', file, '--answers', answers(root, 'a.json', { [asked[0].question]: '看情況' })]);
    const follow = questionsIn(out.out);
    const picked = answers(root, 'f.json', { [follow[0].question]: '帶我的回答重問判官 (Recommended)', [follow[1].question]: '也看坡度圖' });
    const first = run(root, ['followup', '--session', A, '--record', file, '--answers', picked]);
    assert.equal(first.code, 0, first.out);
    assert.match(first.out, /^decision: 重問 — 寫第二份 brief$/m);
    assert.match(first.out, /^supplement: 也看坡度圖$/m);
    const text = fs.readFileSync(file, 'utf8');
    assert.equal(text.split('## 追問').length - 1, 1);
    const again = run(root, ['followup', '--session', A, '--record', file, '--answers', picked]);
    assert.equal(again.code, 1);
    assert.match(again.out, /追問/);

    const other = seed();
    const second = recorded(other);
    run(other, ['answered', '--session', A, '--record', second.file, '--answers', answers(other, 'a.json', { [second.asked[0].question]: '陡' })]);
    const none = run(other, ['followup', '--session', A, '--record', second.file, '--answers', picked]);
    assert.equal(none.code, 1);
    assert.match(none.out, /分支外/);
});
