'use strict';
// design 2026-11-08-gate-board-design §3: the phone's answer sheet (#gate-card, m-ask-sheet) uses
// the gate page's hierarchy — the stem split into meta and decision, every question a step marked
// n / N and answered or not, a description's consequence first and its long rest behind 細節.
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../assets/station/mobile.js');
const mobile = require('../lib/mobile.js');

const NOW = Date.parse('2026-11-08T03:00:00.000Z');
const LONG = '字'.repeat(70);
const Q = [
    { question: 'Survey -> Plan | fankeel : 盤點 — 47 條看過，要進 Plan 嗎？', header: '→Plan', multiSelect: false, options: [
        { label: 'Go to Plan (Recommended)', description: '進 plan；' + LONG }, { label: 'Stay in Survey', description: '再查一輪' }, { label: '暫停', description: '停在 survey。' }] },
    { question: '手機怎麼開 HTML 頁？', header: '手機', multiSelect: false, options: [{ label: '用 /m 打開', description: '最快' }, { label: '另開頁', description: '要多一條路由' }] },
];
const row = (o) => Object.assign({
    sessionId: 's', task: 't', project: '', stage: 'survey', route: ['survey', 'plan'], state: 'live', updated: NOW - 60e3,
    ended: null, cost: null, agentCost: null, stages: [], pending: null, gateAt: null, claims: [], notes: [],
}, o);
const model = (sessions) => ({ registries: [{ root: '/ws/fankeel', profiles: {}, sessions }] });
const sheetOf = (qs, task) => {
    const M = mobile.mobileModel(model([row({ sessionId: 'g1', task, pending: { questions: qs, at: NOW - 60e3, until: NOW + 600e3 } })]), NOW, 'h');
    const html = P.screen(M, P.parseRoute('#/ask'), NOW, { mode: 'app', open: {}, gate: 'g1' });
    return html.slice(html.indexOf('data-block="m-ask-sheet"'));
};

test('the stem: a meta row with the move, project and task, and the decision as the heading', () => {
    const s = sheetOf(Q, '盤點');
    assert.match(s, /<div class="gs-stem" data-block="gate-stem"><p class="gs-meta">/);
    assert.match(s, />Survey<\/span><span class="gs-arw" aria-label="到">→<\/span><span class="gt-st"[^>]*>Plan<\/span>/);
    assert.match(s, /<span class="gs-tt">盤點<\/span><\/p><h3 class="gt-q" id="gc-stem">47 條看過，要進 Plan 嗎？<\/h3><\/div>/);
    assert.ok(!s.includes('class="qsh-s"'), 'the task line is in the meta row');
    assert.ok(s.indexOf('data-block="gate-stem"') < s.indexOf('id="gate-card"'));
});

test('a stem that does not parse keeps the task line and shows the question as the heading', () => {
    const s = sheetOf([{ question: '核准這份 design？', multiSelect: false, options: [{ label: 'a', description: 'x' }, { label: 'b', description: 'y' }] }], '設計');
    assert.match(s, /<p class="qsh-s"><span class="cr-t">設計<\/span><\/p>/);
    assert.match(s, /<h3 class="gt-q" id="gc-stem">核准這份 design？<\/h3>/);
    assert.ok(!s.includes('class="gs-sh"'), 'one question has no n / N row');
});

test('every question is a step marked n / N and answered or not; the line under send says which is open', () => {
    const s = sheetOf(Q, '盤點');
    assert.match(s, /<ol class="gs-steps" data-block="gate-steps">/);
    assert.match(s, /<li class="gs-step is-done" data-step="0"><div class="gs-sh"><span class="gs-no">1 \/ 2<\/span><span class="chip">→Plan<\/span><span class="gs-state" data-state-of="0">已答<\/span>/);
    assert.match(s, /<li class="gs-step" data-step="1"><div class="gs-sh"><span class="gs-no">2 \/ 2<\/span><span class="chip">手機<\/span><span class="gs-state" data-state-of="1">還沒答<\/span>/);
    assert.ok(s.includes('<p class="gc-q" id="gc-q1">手機怎麼開 HTML 頁？</p>'));
    assert.ok(!s.includes('id="gc-q0"'), 'question one is the heading, not repeated');
    assert.match(s, /<p class="gc-st" role="status">已答 1 \/ 2：第 2 題還沒答<\/p><button type="submit" class="cta" data-action="answer" disabled>送出 2 個答案<\/button>/);
});

test('a description: the consequence in .opt-d, the long rest folded behind 細節', () => {
    const s = sheetOf(Q, '盤點');
    assert.match(s, /<div class="opt gs-o is-rec"><label class="gs-hit"><input type="radio" name="q0" value="Go to Plan \(Recommended\)" checked>/);
    assert.match(s, /<div class="gs-desc" data-block="gate-desc"><span class="opt-d">進 plan<\/span><span class="opt-d gs-rest" id="gc-d0-0" hidden>字+<\/span><button type="button" class="gs-dt" data-act="dt" data-dt="gc-d0-0" aria-expanded="false" aria-controls="gc-d0-0">細節/);
    assert.match(s, /<div class="gs-desc" data-block="gate-desc"><span class="opt-d">再查一輪<\/span><\/div>/);
    assert.match(s, /<span class="opt-d">停在 survey<\/span><\/div>/);
});

test('the hooks the sheet\'s scripts read are still there', () => {
    const s = sheetOf(Q, '盤點');
    assert.match(s, /<form class="qsh-f gopts" id="gate-card" data-id="g1" aria-labelledby="qsh-t">/);
    assert.match(s, /<input type="radio" name="q1" value="__other">/);
    assert.match(s, /<textarea class="own" id="gc-own1" data-own="1"/);
    assert.match(s, /<p class="gc-say" data-say>/);
});
