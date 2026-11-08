'use strict';
// design 2026-11-08-gate-board-design §3: the gate page draws every question (the 4-question
// survey gate of task-20261107T032623 drew one card), each marked n / N and answered or not;
// a multiSelect question ticks; one send for the whole gate, pressable only once every question
// has an answer, and a press before that marks the open questions; the free text joins the same
// send. One column: the gate, then the report under a bar back to the decision.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { page, stringsLeft } = require('./station-module.js');

const ROOT = path.join(__dirname, '..');
const md = fs.readFileSync(path.join(ROOT, 'docs', '90-agent', 'records', 'task-20261107T032623', 'survey.md'), 'utf8');
const blocks = [...md.matchAll(/```json gate\s*\n([\s\S]*?)```/g)];
const FOUR = JSON.parse(blocks[blocks.length - 1][1]);
const SID = 'abababab-1111-4111-8111-111111111111';
const S = { id: SID, task: 'TODO 全表盤點', project: 'fankeel', state: 'live', stage: 'survey', route: ['survey', 'plan', 'build', 'verify', 'land'], gateAt: 1 };
const GATE = { stage: 'survey', gate: FOUR };
const boot = () => page(['gate-frame.js'], { sessions: [S] }).M['gate-frame.js'];
const asked = (sent, qs) => ({ questions: (qs || FOUR.questions).map((q) => q.question), send: (a) => sent.push(JSON.parse(JSON.stringify(a))) });
const args = (extra) => Object.assign({ session: S, gate: GATE, tasks: [], reportHtml: '<section data-block="gate-report">R</section>', shellsHtml: '' }, extra);
const count = (s, re) => (s.match(re) || []).length;
const box = (value) => ({ value });
const quietDoc = (free) => {
    const D = { on: {}, box: box(free || '') };
    D.addEventListener = (type, fn) => { D.on[type] = fn; };
    D.querySelectorAll = () => [];
    D.querySelector = (sel) => (sel === '[data-gq-free]' ? D.box : null);
    D.getElementById = () => null;
    return D;
};
const inside = (sel) => ({ closest: (s) => (s === sel ? {} : null) });

test('the 4-question survey gate draws four question cards, each n / 4 and not answered yet', () => {
    assert.equal(FOUR.questions.length, 4);
    const html = boot().frame(args());
    assert.equal(count(html, /<li class="gs-step/g), 4);
    for (let i = 1; i <= 4; i++) assert.ok(html.includes('<span class="gs-no">' + i + ' / 4</span>'), i + ' / 4');
    assert.equal(count(html, /<span class="gs-state" data-state-of="\d">還沒答<\/span>/g), 4);
    assert.ok(html.includes('<h2 class="gt-q" id="gq-q">47 條已逐條看過，要進 Plan 嗎？</h2>'), 'question one is the heading');
    assert.ok(html.includes('<h3 class="gs-sq" id="gq-q1">' + FOUR.questions[1].question + '</h3>'));
    assert.equal(count(html, /data-gq-send/g), 0, 'no send without an answer');
    assert.equal(count(boot().frame(args({ answer: asked([]) })), /data-gq-send/g), 1, 'one send for the whole gate');
});

test('one column: the gate, then the report below a bar back to the decision; no side column', () => {
    const html = boot().frame(args());
    const at = (s) => { const i = html.indexOf(s); assert.ok(i >= 0, s); return i; };
    const order = ['data-block="gate-head"', 'data-block="gate-question"', 'data-block="gate-reading"', 'data-block="gate-jump"', 'data-block="gate-main"', 'data-block="gate-report"'].map(at);
    assert.deepEqual(order, [...order].sort((a, b) => a - b));
    assert.ok(!html.includes('gate-side') && !html.includes('gate-columns') && !html.includes('gt-grid'));
    assert.ok(html.includes('<button type="button" class="gt-jump-a" data-gt-jump>'));
    const idle = boot().frame(args({ session: Object.assign({}, S, { gateAt: null }) }));
    assert.ok(!idle.includes('data-block="gate-question"') && !idle.includes('data-block="gate-jump"'));
    assert.ok(idle.includes('data-block="gate-main"'));
});

test('send before every question is answered sends nothing and marks the open ones', () => {
    const G = boot(), D = quietDoc(''), sent = [];
    G.listen(D);
    G.frame(args({ answer: asked(sent) }));
    G.pick(0, 1);
    G.pick(1, 1);
    G.pick(2, 2);
    assert.equal(G.send(), false);
    assert.deepEqual(sent, []);
    const html = G.frame(args({ answer: asked(sent) }));
    assert.match(html, /<li class="gs-step is-missing" data-step="3">/);
    assert.match(html, /<p class="gs-err" id="gq-err3" role="alert">這題還沒答/);
    assert.match(html, /id="gq-err0" role="alert" hidden/);
    assert.match(html, /aria-disabled="true" aria-describedby="gq-why">送出 4 個答案</);
    assert.ok(html.includes('已答 3 / 4：第 4 題還沒答'));
});

test('every question answered: one send carries a map of every question to its raw label', () => {
    const G = boot(), D = quietDoc(''), sent = [];
    G.listen(D);
    G.frame(args({ answer: asked(sent) }));
    [1, 1, 2, 1].forEach((n, qi) => G.pick(qi, n));
    const html = G.frame(args({ answer: asked(sent) }));
    assert.ok(html.includes('4 題都答了'));
    assert.match(html, /class="gq-pick gt-send" data-gq-send>送出 4 個答案</);
    assert.equal(G.send(), true);
    const want = {};
    FOUR.questions.forEach((q, qi) => { want[q.question] = q.options[[1, 1, 2, 1][qi] - 1].label; });
    assert.deepEqual(sent, [want]);
    assert.equal(G.send(), false, 'a second press while sending posts nothing');
});

test('the free text answers every question left without a pick, and rides on question one when all are picked', () => {
    const qs = FOUR.questions.slice(0, 2), gate = { stage: 'survey', gate: { questions: qs, next: 'x' } };
    const G = boot(), D = quietDoc('  我的想法  '), sent = [];
    G.listen(D);
    G.frame(args({ gate, answer: asked(sent, qs) }));
    G.pick(0, 2);
    assert.equal(G.send(), true);
    assert.deepEqual(sent[0], { [qs[0].question]: qs[0].options[1].label, [qs[1].question]: '我的想法' });
    G.say('bad', '409');
    G.pick(1, 1);
    assert.equal(G.send(), true);
    assert.deepEqual(sent[1], { [qs[0].question]: qs[0].options[1].label + '\n我的想法', [qs[1].question]: qs[1].options[0].label });
});

test('a multiSelect question ticks: checkboxes, and its answer joins the labels', () => {
    const q = { header: 'many', question: '要做哪些？', multiSelect: true, options: [{ label: 'a', description: '' }, { label: 'b', description: '' }, { label: 'c', description: '' }] };
    const gate = { stage: 'design', gate: { questions: [q], next: 'x' } }, sent = [];
    const G = boot();
    G.frame(args({ gate, answer: asked(sent, [q]) }));
    const html = G.frame(args({ gate, answer: asked(sent, [q]) }));
    assert.match(html, /<ol class="gt-opts gs-opts gs-multi" data-block="gate-options"/);
    assert.equal(count(html, /type="checkbox"/g), 3);
    G.pick(0, 1);
    G.pick(0, 3);
    G.pick(0, 3);
    G.pick(0, 3);
    G.send();
    assert.deepEqual(sent, [{ '要做哪些？': 'a, c' }]);
});

test('a change on an input picks, and the pick survives the repaint', () => {
    const G = boot(), D = quietDoc('');
    G.listen(D);
    G.frame(args());
    D.on.change({ target: { getAttribute: (a) => (a === 'data-gq-in' ? '1' : null), value: '2', checked: true } });
    assert.match(G.frame(args()), /name="gq1" value="2" data-gq-in="1" checked/);
    assert.match(G.frame(args()), /<li class="gs-step is-done" data-step="1">/);
});

test('a number key picks in the first question still open', () => {
    const G = boot(), D = quietDoc('');
    G.listen(D);
    G.frame(args());
    D.on.keydown({ key: '2', target: { closest: () => null }, preventDefault() {} });
    D.on.keydown({ key: '3', target: { closest: () => null }, preventDefault() {} });
    const html = G.frame(args());
    assert.match(html, /name="gq0" value="2" data-gq-in="0" checked/);
    assert.match(html, /name="gq1" value="3" data-gq-in="1" checked/);
});

test('a description past 60 characters folds behind 細節, and more(id) opens it', () => {
    const q = { header: 'h', question: 'Plan -> Build | fankeel : t，進？', options: [{ label: 'Go to Build', description: '後果；' + '字'.repeat(70) }, { label: 'Stay in Plan', description: '短' }] };
    const gate = { stage: 'plan', gate: { questions: [q], next: 'x' } };
    const G = boot();
    assert.match(G.frame(args({ gate })), /<p class="gs-rest" id="gq-d-0-1" hidden>/);
    G.more('gq-d-0-1');
    assert.match(G.frame(args({ gate })), /<p class="gs-rest" id="gq-d-0-1">/);
});

test('an answer naming other questions does not fit, and the one-question form still does', () => {
    const G = boot();
    assert.ok(!G.frame(args({ answer: { questions: ['Other?'], send() {} } })).includes('data-gq-send'));
    const one = { stage: 'plan', gate: { questions: [FOUR.questions[1]], next: 'x' } };
    assert.ok(G.frame(args({ gate: one, answer: { question: FOUR.questions[1].question, send() {} } })).includes('data-gq-send'));
});

test('the bar back to the decision scrolls to the card', () => {
    const G = boot(), card = { scrolled: 0, scrollIntoView() { this.scrolled++; }, querySelector: () => null };
    const D = quietDoc('');
    D.getElementById = (id) => (id === 'gt-ask' ? card : null);
    G.listen(D);
    G.frame(args());
    D.on.click({ target: inside('[data-gt-jump]') });
    assert.equal(card.scrolled, 1);
});

test('focus-page hands the frame every question the hook holds and posts them as one map', async () => {
    const posts = [];
    const fetch = (url, init) => { posts.push({ url, body: init.body }); return Promise.resolve({ ok: true, text: () => Promise.resolve('answered 2 questions') }); };
    const { M, win } = page(['focus-page.js'], {}, { fetch });
    let got = null;
    win.FK_GATE = { frame(o) { got = o; return '<main></main>'; }, say() {} };
    const qs = FOUR.questions.slice(0, 2).map((q) => ({ question: q.question }));
    const row = Object.assign({}, S, { root: 'F:/ws', pending: { questions: qs } });
    M['focus-page.js'].page({ serve: true, nonce: 'n1', sessions: [row] }, { [SID]: { tasks: [], gate: GATE } }, { id: SID, tab: 'gate' });
    assert.deepEqual([...got.answer.questions], qs.map((q) => q.question));
    got.answer.send({ [qs[0].question]: 'a', [qs[1].question]: 'b' });
    assert.equal(posts[0].url, '/answer');
    assert.deepEqual(JSON.parse(posts[0].body.get('answers')), { [qs[0].question]: 'a', [qs[1].question]: 'b' });
});

test('every string has English', () => {
    assert.deepEqual(stringsLeft('gate-frame.js', boot().EN), []);
});
