'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const tmp = require('./tmp.js');
const { answerPath, handoffPath, writeAnswer, readAnswer, answerEntries, answeredOf, answersSince, handedOffSince, gateHistory, agentTranscript } = require('../lib/handoff.js');

const Q = 'Design -> Plan | fankeel : t，要進嗎？';
const QS = [{ question: Q, header: 'Design -> Plan', multiSelect: false, options: [{ label: 'Go to Plan (Recommended)', description: 'a' }, { label: 'Stay in Design', description: 'b' }] }];
const json = (o) => JSON.stringify(o, null, 2) + '\n';
const fixture = () => {
    const root = tmp('fankeel-gate-history-');
    const data = { started: '2026-09-19T09:30:12.345Z', route: ['survey', 'design', 'plan'], stage: 'plan', moves: [['survey', 1], ['design', 2], ['plan', 3]] };
    return { root, data, file: answerPath(root, data, 'design') };
};
const heads = (text) => text.split('\n').filter((l) => l.startsWith('## '));

test('two answers in one stage are two sections, and every reader gets the latest', () => {
    const { root, data, file } = fixture();
    writeAnswer(file, json({ questions: QS, answers: { [Q]: 'Stay in Design' } }));
    writeAnswer(file, json({ questions: QS, answers: { [Q]: 'Go to Plan (Recommended)' } }));
    const text = fs.readFileSync(file, 'utf8');
    assert.equal(heads(text).length, 2);
    for (const h of heads(text)) assert.match(h, /^## \d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z Design -> Plan$/);
    assert.match(text, /^question: Design -> Plan \| fankeel : t，要進嗎？$/m);
    assert.match(text, /^options: Go to Plan \(Recommended\)｜Stay in Design$/m);
    assert.match(text, /^picked: Stay in Design$/m);
    assert.match(text, /^picked: Go to Plan \(Recommended\)$/m);
    assert.equal(text.split('\n').filter((l) => l === 'by: user').length, 2);
    assert.deepEqual(readAnswer(file).answers, { [Q]: 'Go to Plan (Recommended)' });
    assert.deepEqual(answersSince(file, 0), { [Q]: 'Go to Plan (Recommended)' });
    const got = answeredOf(root, data).filter((a) => a.stage === 'design');
    assert.deepEqual(got.map((a) => a.answer), ['Go to Plan (Recommended)']);
    assert.deepEqual(answerEntries(file).map((e) => e.picked), ['Stay in Design', 'Go to Plan (Recommended)']);
});

test('an old single-section file still reads, and the next write keeps it as the first section', () => {
    const { root, data, file } = fixture();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, json({ questions: QS, answers: { [Q]: 'Stay in Design' } }));
    assert.deepEqual(readAnswer(file).answers, { [Q]: 'Stay in Design' });
    assert.deepEqual(answeredOf(root, data).filter((a) => a.stage === 'design').map((a) => a.answer), ['Stay in Design']);
    assert.deepEqual(answerEntries(file).map((e) => [e.header, e.picked, e.by]), [['Design -> Plan', 'Stay in Design', 'user']]);
    writeAnswer(file, json({ questions: QS, answers: { [Q]: 'Go to Plan (Recommended)' } }));
    assert.deepEqual(answerEntries(file).map((e) => e.picked), ['Stay in Design', 'Go to Plan (Recommended)']);
});

test('no answer file reads as null', () => {
    const { file } = fixture();
    assert.equal(readAnswer(file), null);
    assert.deepEqual(answerEntries(file), []);
});

test('the station write and the resume write of one answer are one section', () => {
    const { file } = fixture();
    writeAnswer(file, json({ answers: { [Q]: 'Stay in Design' } }));
    writeAnswer(file, json({ questions: QS, answers: { [Q]: 'Stay in Design' } }));
    assert.equal(heads(fs.readFileSync(file, 'utf8')).length, 1);
    assert.deepEqual(answerEntries(file)[0].options, ['Go to Plan (Recommended)', 'Stay in Design']);
});

test('a question the hook answered on handover is marked by handover', () => {
    const { file } = fixture();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file.replace(/-answer\.md$/, '-answer.by.json'), JSON.stringify({ answers: [{ question: Q, answer: 'Go to Plan (Recommended)', answeredBy: 'handover', at: 1 }] }));
    writeAnswer(file, json({ questions: QS, answers: { [Q]: 'Go to Plan (Recommended)' } }));
    assert.match(fs.readFileSync(file, 'utf8'), /^by: handover$/m);
});

test('a terminal handoff is the latest write: handedOffSince sees it, answersSince does not', () => {
    const { file } = fixture();
    writeAnswer(file, json({ questions: QS, answers: { [Q]: 'Stay in Design' } }));
    writeAnswer(file, JSON.stringify({ handoff: 'terminal' }) + '\n');
    assert.equal(handedOffSince(file, 0), true);
    assert.equal(answersSince(file, 0), null);
    assert.equal(answerEntries(file).length, 1);
});

test('an answer with a board note after its JSON reads', () => {
    const { file } = fixture();
    writeAnswer(file, JSON.stringify({ questions: QS, answers: { [Q]: 'Stay in Design' } }, null, 2) + '\n\n白板改動：pane 標記\n');
    assert.deepEqual(readAnswer(file).answers, { [Q]: 'Stay in Design' });
    assert.match(fs.readFileSync(file, 'utf8'), /白板改動：pane 標記/);
});

test('files that are not an answer file are still overwritten', () => {
    const { root, data } = fixture();
    const pending = answerPath(root, data, 'design').replace(/-answer\.md$/, '-pending.json');
    writeAnswer(pending, '{"a":1}\n');
    writeAnswer(pending, '{"a":2}\n');
    assert.equal(fs.readFileSync(pending, 'utf8'), '{"a":2}\n');
});

test('gateHistory lists every answered gate on the route, newest first, with its report', () => {
    const { root, data } = fixture();
    const survey = answerPath(root, data, 'survey');
    const design = answerPath(root, data, 'design');
    fs.mkdirSync(path.dirname(survey), { recursive: true });
    const block = (at, header, picked) => '## ' + at + ' ' + header + '\nquestion: ' + header + ' ?\noptions: a｜b\npicked: ' + picked + '\nby: user\n\n~~~json answer\n{}\n~~~\n';
    fs.writeFileSync(survey, block('2026-11-29T01:00:00.000Z', 'Survey -> Design', 'a'));
    fs.writeFileSync(design, block('2026-11-29T02:00:00.000Z', 'Design -> Plan', 'b') + '\n' + block('2026-11-29T03:00:00.000Z', 'Design -> Plan', 'a'));
    fs.writeFileSync(handoffPath(root, data, 'survey'), '# survey\n');
    const got = gateHistory(root, data);
    assert.deepEqual(got.map((r) => [r.stage, r.at, r.picked]), [
        ['design', '2026-11-29T03:00:00.000Z', 'a'],
        ['design', '2026-11-29T02:00:00.000Z', 'b'],
        ['survey', '2026-11-29T01:00:00.000Z', 'a'],
    ]);
    assert.deepEqual(Object.keys(got[0]).sort(), ['at', 'by', 'header', 'picked', 'question', 'report', 'stage']);
    assert.equal(got[2].report, '.fankeel/build/task-20260919T093012/survey.md');
    assert.equal(got[0].report, null);
});

test('agentTranscript is unchanged', () => {
    assert.equal(agentTranscript('/c/s.jsonl', 'ab'), path.join('/c/s', 'subagents', 'agent-ab.jsonl'));
    assert.equal(agentTranscript('/c/s.txt', 'ab'), null);
});

const registry = require('../lib/registry.js');
const station = require('../lib/station.js');

const SID = 'cdcdcdcd-3434-4434-8434-343434343434';
const focusFixture = () => {
    const root = tmp('fankeel-gate-history-focus-');
    registry.ensureLayout(root);
    const data = { active: true, task: 'history fixture', stage: 'plan', route: ['survey', 'design', 'plan'],
        started: '2026-09-19T09:30:12.345Z', claims: [], configDir: path.join(root, 'no-config') };
    registry.writeSession(root, SID, data);
    return { root, data };
};

test('the gate detail carries history, and a held focus re-reads it after a new answer', () => {
    const { root, data } = focusFixture();
    const memo = new Map();
    const dir = require('../lib/handoff.js').dirFor(root, data);
    fs.mkdirSync(dir, { recursive: true });
    fs.utimesSync(dir, 1.7e9, 1.7e9);
    assert.deepEqual(station.focusOf(root, SID, { memo }).detail.history, []);
    writeAnswer(answerPath(root, data, 'survey'), json({ questions: QS, answers: { [Q]: 'Stay in Design' } }));
    // An answer moves no mtime focusKey stats (R23): put the directory's back so only the held-hit path can see it.
    fs.utimesSync(dir, 1.7e9, 1.7e9);
    const got = station.focusOf(root, SID, { memo }).detail.history;
    assert.deepEqual(got.map((r) => [r.stage, r.picked, r.by]), [['survey', 'Stay in Design', 'user']]);
});

test('the served detail script carries history when the row has it, and no key when it does not', () => {
    const rows = [{ at: '2026-11-29T01:00:00.000Z', stage: 'survey', header: 'Survey -> Design', question: 'q', picked: 'a', by: 'user', report: null }];
    const read = (s) => {
        const win = {};
        new Function('window', station.serializeDetail(s))(win);
        return win.STATION_DETAIL[SID];
    };
    assert.deepEqual(read({ sessionId: SID, detail: {}, history: rows }).history, rows);
    assert.equal('history' in read({ sessionId: SID, detail: {} }), false);
});

test('mainRedOf hands back what lib/mainred.js says, and null when it is missing or throws', () => {
    const root = tmp('fankeel-gate-history-mainred-');
    const red = { red: true, tests: ['tests/a.test.js'], at: '2026-11-29T01:00:00.000Z' };
    const seen = [];
    assert.deepEqual(station.mainRedOf(root, () => ({ mainRed: (r) => { seen.push(r); return red; } })), red);
    assert.deepEqual(seen, [root]);
    assert.equal(station.mainRedOf(root, () => { throw new Error('Cannot find module'); }), null);
    assert.equal(station.mainRedOf(root, () => ({ mainRed: () => { throw new Error('boom'); } })), null);
    assert.equal(station.mainRedOf(root, () => ({ mainRed: () => undefined })), null);
});
