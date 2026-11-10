'use strict';
// ready-1: "手機頁也一樣" — the phone's 關卡 pane lists the gate's plain four parts.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const mobile = require('../lib/mobile.js');
const registry = require('../lib/registry.js');
const P = require('../assets/station/mobile.js');
const tmp = require('./tmp.js');
const PLAIN = require('./plain-fixture.js');

const NOW = Date.parse('2026-11-10T10:00:00.000Z');
const SID = 'bbbbbbbb-1111-4111-8111-00000000000c';
const STARTED = '2026-09-11T10:00:00.000Z';
const TASK = '.fankeel/build/task-20260911T100000';
const Q = [{ question: '核准這份 plan？', header: 'Plan', multiSelect: false, options: [{ label: '核准', description: 'a' }, { label: '再想想', description: 'b' }] }];
const row = (o) => Object.assign({ sessionId: SID, task: 't', project: '', stage: 'plan', route: ['plan', 'build'], state: 'live', updated: NOW - 60e3, ended: null, cost: null, agentCost: null, stages: [], pending: null, gateAt: null }, o);
const model = (root, sessions) => ({ registries: [{ root, profiles: {}, sessions }] });
const look = () => ({ attached: false, waiting: null, background: [], holdUntil: null, chat: [] });

function fixture(plain) {
    const r = tmp('fankeel-mobile-gate-plain-');
    registry.ensureLayout(r);
    registry.writeSession(r, SID, { task: 't', stage: 'plan', route: ['plan', 'build'], active: true, started: STARTED, moves: [['plan', 1]] });
    const dir = path.join(r, TASK);
    fs.mkdirSync(dir, { recursive: true });
    const gate = Object.assign({ questions: Q, next: 'n' }, plain ? { plain } : {});
    fs.writeFileSync(path.join(dir, 'plan.md'), 'docs/plans/p.md — 1 tasks\n\n1. a — b.js\n\n```json gate\n' + JSON.stringify(gate) + '\n```\n');
    return r;
}
const held = () => row({ pending: { questions: Q, until: NOW + 60e3, at: NOW - 1e3 }, gateAt: NOW - 1e3 });

test('phoneModel: a held plan gate carries its plain four parts as four lines', () => {
    const p = mobile.phoneModel(model(fixture(PLAIN), [held()]), SID, NOW, new Set(), look);
    assert.equal(p.gate.plain.length, 4);
    assert.ok(p.gate.plain[0].includes(PLAIN.done));
    assert.ok(p.gate.plain[3].includes(PLAIN.risk));
});

test('phoneModel: a gate block with no plain carries no lines; a part missing drops only that line', () => {
    const lines = (plain) => mobile.phoneModel(model(fixture(plain), [held()]), SID, NOW, new Set(), look).gate.plain;
    assert.deepEqual(lines(null), []);
    assert.deepEqual(lines({}), []);
    assert.deepEqual(lines({ done: '  ', result: '' }), []);
    const some = lines({ done: '讀者讀了六個 hook。', risk: '沒有未驗證的地方。' });
    assert.equal(some.length, 2);
    assert.ok(some[0].includes('讀者讀了六個 hook。'));
    assert.ok(some[1].includes('沒有未驗證的地方。'));
    assert.match(some[0], /^做了什麼：/);
    const noDone = lines({ result: '測試全部通過。' });
    assert.equal(noDone.length, 1);
    assert.match(noDone[0], /^結果：測試全部通過。/);
});

const HOME = { host: 'h', at: NOW, gates: [], tasks: [], done: [] };
const phoneGate = (plain) => ({ id: SID, root: '/w', task: 't', project: 'proj', stage: 'plan', route: [], state: 'gate', attached: false, waiting: null,
    chat: [], gate: { questions: Q, since: NOW - 60e3, until: NOW + 240e3, page: null, plain }, background: [], at: NOW });

test('the 關卡 pane draws each plain line above the questions, escaped; no lines, no block', () => {
    const html = P.screen(HOME, P.parseRoute('#/s/' + SID + '/gate'), NOW, { mode: 'app' }, phoneGate(['做了什麼：拆成兩個 task', 'risk <b>x</b>']));
    assert.match(html, /data-block="m-gate-plain"/);
    assert.match(html, /做了什麼：拆成兩個 task/);
    assert.doesNotMatch(html, /<b>x<\/b>/);
    assert.ok(html.indexOf('m-gate-plain') < html.indexOf('class="ov-list"'));
    assert.doesNotMatch(P.screen(HOME, P.parseRoute('#/s/' + SID + '/gate'), NOW, { mode: 'app' }, phoneGate([])), /m-gate-plain/);
});

test('plain lines are body copy (m-gp), not the amber timer line (sc-left), and the css styles m-gp', () => {
    const html = P.screen(HOME, P.parseRoute('#/s/' + SID + '/gate'), NOW, { mode: 'app' }, phoneGate(['a', 'b']));
    const block = html.slice(html.indexOf('data-block="m-gate-plain"'), html.indexOf('class="ov-list"'));
    assert.equal((block.match(/class="m-gp"/g) || []).length, 2);
    assert.doesNotMatch(block, /sc-left/);
    const css = fs.readFileSync(path.join(__dirname, '../assets/station/mobile.css'), 'utf8');
    assert.match(css, /\.m-gp\{[^}]*font-weight:400[^}]*color:var\(--ink\)/);
});
