'use strict';
const PLAIN = require('./plain-fixture.js');

// TODO 照檔案最後的 gate 問而非副本 / await 等 gate 過檢查才交接: await's
// `questions:` is a gate hooks/gate.js accepts, or it says why not.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');
const { questionsLine } = require('../scripts/await.js');
const { stageGate } = require('../lib/stagegate.js');

const SID = 'aaaaaaaa-0000-4000-8000-000000000022';
const TICKS = '```';

function setup(options) {
    const root = tmp('fankeel-await-gate-rules-');
    registry.writeSession(root, SID, { task: 't', stage: 'survey', route: 'survey,design', active: true, started: '2026-11-06T04:36:43.000Z' });
    const handoff = path.join(root, 'survey.md');
    const gate = { plain: PLAIN, next: 'design', questions: [{ header: '→Design', question: 'Survey -> Design | fankeel : t，要進 design 嗎？', options, multiSelect: false }] };
    fs.writeFileSync(handoff, 'report\n\n' + TICKS + 'json gate\n' + JSON.stringify(gate) + '\n' + TICKS + '\n');
    return { root, handoff };
}

const NO_PAUSE = [
    { label: 'Go to Design (Recommended)', description: 'a' },
    { label: 'Stay in Survey', description: 'b' },
    { label: 'Something else', description: 'c' },
];

test('a gate the hook refuses prints no questions, with the reason', async () => {
    const { root, handoff } = setup(NO_PAUSE);
    assert.equal(stageGate(root, registry.readSession(root, SID), handoff).gate.invalid !== undefined, true);
    const got = await questionsLine({ handoff, root, session: SID }, 10);
    assert.ok(got.startsWith('\nno questions: its gate fails'), got);
});

test('a gate the hook accepts prints its questions', async () => {
    const { root, handoff } = setup([...NO_PAUSE.slice(0, 2), { label: '暫停', description: 'c' }]);
    const got = await questionsLine({ handoff, root, session: SID }, 10);
    assert.ok(got.startsWith('\nquestions: '), got);
});

test('no root or session: the plain read, as before', async () => {
    const { handoff } = setup(NO_PAUSE);
    assert.ok((await questionsLine({ handoff }, 10)).startsWith('\nquestions: '));
});
