'use strict';
// ready-1: the gate tab draws plan, verify and audit, and the gate block's `plain`
// (what was done, the result, what the user decides, the risk) on every stage.
const test = require('node:test');
const assert = require('node:assert/strict');

const V = require('../assets/station/station.js');
const { parseReport, derive } = require('../lib/gatereport.js');

const PLAIN = { done: '把計畫拆成兩個 task。', result: '檢查全部通過。', decide: '你要決定先做哪個。', risk: '沒有量過真頁面。' };
const rep = (stage, text, extra, gate) => ({ stage, path: '.fankeel/build/task-20261110T000000/' + stage + '.md', text, gate: gate || null,
    parts: Object.assign(derive(stage, parseReport(stage, text)), extra || {}) });
const Q = [{ question: 'Plan -> Build | f : 先做哪個？', header: 'Plan', multiSelect: false, options: [{ label: 'Go to Build', description: 'a' }] }];
const PLAN = 'docs/plans/p.md — 2 tasks\n\n1. the reader — lib/a.js, tests/a.test.js\n2. the tab — assets/b.js\n\nconstraints: 12 lines, from map.md\nlint: clean\nreviewer: 1 gaps, fixed\n';
const DECISIONS = { tasks: [{ n: 1, name: 'the reader', dispatch: 'implementer, sonnet — transcription.' }, { n: 2, name: 'the tab', dispatch: 'implementer, opus — reasoned' }],
    struck: [{ promise: 'the old tab', why: 'the user dropped it' }], risks: ['the cap moves — Task 2'] };

test('the plan gate lists each task with its files and dispatch, what was struck and the risks', () => {
    const html = V.gateTabHtml({ stage: 'plan', gateAt: 1 }, rep('plan', PLAN, { decisions: DECISIONS }, { questions: Q, plain: PLAIN }), []);
    assert.match(html, /data-block="gate-plan"/);
    assert.match(html, /<b>2<\/b>個 task/);
    assert.match(html, /lib\/a\.js/);
    assert.match(html, /sonnet/);
    assert.match(html, /the old tab/);
    assert.match(html, /the user dropped it/);
    assert.match(html, /the cap moves — Task 2/);
    assert.match(html, /審查[\s\S]*?1 gaps, fixed/);
});

test('every stage opens with the gate\'s plain four parts, and draws none without them', () => {
    const withPlain = V.gateTabHtml({ stage: 'plan', gateAt: 1 }, rep('plan', PLAN, null, { questions: Q, plain: PLAIN }), []);
    const section = /<section class="gv-plain" data-block="gate-decisions"[^>]*>([\s\S]*?)<\/section>/.exec(withPlain)[1];
    for (const t of Object.values(PLAIN)) assert.ok(section.includes(t), t);
    assert.doesNotMatch(V.gateTabHtml({ stage: 'plan', gateAt: 1 }, rep('plan', PLAN, null, { questions: Q }), []), /gate-decisions/);
    const survey = V.gateTabHtml({ stage: 'survey', gateAt: 1 }, rep('survey', '- a.js:1 — x\n', null, { questions: Q, plain: PLAIN }), []);
    assert.match(survey, /data-block="gate-decisions"/);
});

test('the verify gate lists each claim as held or not, and the docs, fixed and adversary lines', () => {
    const text = '- the hook copies — held\n- the tab draws — did not hold\n- docs: none\n- fixed here: docs/x.md:3\n- adversary: the copy never ran → build\n';
    const html = V.gateTabHtml({ stage: 'verify', gateAt: 1 }, rep('verify', text, null, { questions: Q }), []);
    assert.match(html, /data-block="gate-verify"/);
    assert.match(html, /the hook copies/);
    assert.match(html, /gv-red[^>]*>沒成立/);
    assert.match(html, /the copy never ran → build/);
});

test('the audit gate lists findings, a pair finding with what it disagrees with, and its keyed lines', () => {
    const text = '- docs/a.md:4 — names a file that is gone\n- docs/a.md:9 × docs/b.md:2 — disagree\n\nadversary: none\nclean: lib/ — nothing wrong\n';
    const html = V.gateTabHtml({ stage: 'audit', gateAt: 1 }, rep('audit', text, null, { questions: Q }), []);
    assert.match(html, /data-block="gate-audit"/);
    assert.match(html, /docs\/a\.md<small>:4<\/small>/);
    assert.match(html, /× <code>docs\/b\.md:2<\/code>/);
    assert.match(html, /lib\/ — nothing wrong/);
});

test('plan report text is escaped', () => {
    const html = V.gateTabHtml({ stage: 'plan' }, rep('plan', 'docs/plans/p.md — 1 tasks\n\n1. <script>alert(1)</script> — a.js\n', null, null), []);
    assert.doesNotMatch(html, /<script>/);
});

test('station-90: the plan, verify and audit gates draw no English label in the Chinese page', () => {
    const base = (stage, parts) => ({ stage, path: '.fankeel/build/t/' + stage + '.md', text: '', gate: null, parts });
    const plan = V.gateTabHtml({ stage: 'plan', gateAt: 1 }, base('plan', { tasks: [{ n: 1, name: 'a', files: ['x.js'] }], constraints: 'c', lint: 'l', reviewer: 'r' }), []);
    const verify = V.gateTabHtml({ stage: 'verify', gateAt: 1 }, base('verify', { claims: [{ held: true, what: 'a' }, { held: false, what: 'b' }], docs: 'd', fixed: 'f', adversary: 'v' }), []);
    const audit = V.gateTabHtml({ stage: 'audit', gateAt: 1 }, base('audit', { findings: [{ path: 'a.js', line: 1, what: 'w' }], adversary: 'v', pairs: 'p', promptLens: 'l', routed: 'r', clean: 'c' }), []);
    const english = /<dt>(constraints|lint|reviewer|docs|fixed here|adversary|pairs disagree|prompt lens|routed|clean)<\/dt>|<th scope="col">task<\/th>|>held<|>did not hold</;
    for (const html of [plan, verify, audit]) assert.doesNotMatch(html, english);
    assert.match(plan, /<dt>限制<\/dt>/);
    assert.match(verify, /<dt>這裡修的<\/dt>/);
    assert.match(verify, />成立</);
    assert.match(audit, /<dt>互相矛盾<\/dt>/);
    assert.match(audit, /<dt>乾淨<\/dt>/);
});
