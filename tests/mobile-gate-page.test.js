'use strict';

// phone-html-2: phone.json names the held design gate's mockup page as the
// station's route for it, and writes the chat's and the gate's 127.0.0.1 build
// links the same way (lib/gatepage.js does the writing).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const mobile = require('../lib/mobile.js');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const NOW = Date.parse('2026-11-08T10:00:00.000Z');
const SID = 'bbbbbbbb-1111-4111-8111-00000000000b';
const STARTED = '2026-09-11T10:00:00.000Z';
const TASK = '.fankeel/build/task-20260911T100000';
const URL_IN = 'http://127.0.0.1:7819/.fankeel/build/m/mockup.html';
const ROUTE = '/station/page/' + SID + '/.fankeel/build/m/mockup.html';
const Q = [{ question: '看 ' + URL_IN + ' 再答', multiSelect: false, options: [{ label: '核准', description: '圖在 ' + URL_IN }, { label: '再想想' }] }];
const row = (o) => Object.assign({ sessionId: SID, task: 't', project: '', stage: 'design', route: ['survey', 'design'], state: 'live', updated: NOW - 60e3, ended: null, cost: null, agentCost: null, stages: [], pending: null, gateAt: null }, o);
const model = (root, sessions) => ({ registries: [{ root, profiles: {}, sessions }] });
const look = () => ({ attached: false, waiting: null, background: [], holdUntil: null, chat: [{ role: 'assistant', text: '開 ' + URL_IN + ' 看', at: NOW }, { role: 'user', text: 'http://127.0.0.1:7819/mockup.html', at: NOW }] });

// A registry holding SID at design, its design.md written where gatereport.read looks.
function fixture(spec) {
    const r = tmp('fankeel-mobile-gate-page-');
    registry.ensureLayout(r);
    registry.writeSession(r, SID, { task: 't', stage: 'design', route: ['survey', 'design'], active: true, started: STARTED, moves: [['design', 1]] });
    const dir = path.join(r, TASK);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'design.md'), 'An approach.\n\nspec: `' + spec + '`\n');
    return r;
}
const held = () => row({ pending: { questions: Q, until: NOW + 60e3, at: NOW - 1e3 }, gateAt: NOW - 1e3 });

test('phoneModel: a held design gate carries its mockup page as the station route, and its text links are rewritten', () => {
    const p = mobile.phoneModel(model(fixture('.fankeel/build/m/mockup.html'), [held()]), SID, NOW, new Set(), look);
    assert.equal(p.gate.page, ROUTE);
    assert.equal(p.gate.questions[0].question, '看 ' + ROUTE + ' 再答');
    assert.equal(p.gate.questions[0].options[0].description, '圖在 ' + ROUTE);
    assert.equal(p.gate.questions[0].options[1].description, undefined);
    assert.equal(p.chat[0].text, '開 ' + ROUTE + ' 看');
    assert.equal(p.chat[1].text, 'http://127.0.0.1:7819/mockup.html', 'a url without .fankeel/build is left as written');
    assert.equal(Q[0].question, '看 ' + URL_IN + ' 再答', 'the registry\'s own question is not rewritten in place');
});

test('phoneModel: a spec that is not an html page under .fankeel/build, or no gate at all, has no page', () => {
    assert.equal(mobile.phoneModel(model(fixture('docs/design.md'), [held()]), SID, NOW, new Set(), look).gate.page, null);
    assert.equal(mobile.phoneModel(model(fixture('.fankeel/build/m/mockup.html'), [row()]), SID, NOW, new Set(), look).gate, null);
});
