'use strict';

// verify of 2026-11-13 gate-first-try, adversary points 1 and 3, through the
// real hook: a controlled stage's copy with the four plain lines pasted under
// it is the file's gate, and a session's own `Back to` gate is mended too.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { plainLines, withPlain } = require('../lib/plain.js');
const intercepts = require('../lib/intercepts.js');
const tmp = require('./tmp.js');

const SESSION = 'aaaaaaaa-0000-4000-8000-000000000001';
const TICKS = '```';
// Report-length parts: four short lines leave a pasted copy past
// ATTEMPT_THRESHOLD, where the botched-copy path hides the miss.
const PLAIN = {
    done: '我把真的 payload 餵給 hooks/gate.js，跑了五項端到端檢查，快速套件過了八千多項。',
    result: '五項檢查全部成立，但 adversary 指出兩處規格承諾有漏洞，一處是四行重複。',
    decide: '你要決定退回 build 補這兩處，還是接受現況直接進下一站。',
    risk: 'adversary 的四條反駁我沒有再派人複核，所以只是可信但未確認。',
};
const Q = [{ header: 'Survey→Plan', question: 'Survey -> Plan | fankeel : t，要進 plan 嗎？', multiSelect: false, options: [
    { label: 'Go to Plan (Recommended)', description: 'd' }, { label: 'Stay in Survey', description: 'd' }, { label: '暫停', description: 'd' }] }];
const MARK = { stage: 'survey', at: 1758000000000, agentId: 'a3f9c2' };
const clone = (x) => JSON.parse(JSON.stringify(x));
const sessionFile = (root) => path.join(root, '.fankeel', 'sessions', SESSION + '.json');

function project(stage, profile, extra) {
    const root = tmp('fankeel-gate-mend-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(sessionFile(root), JSON.stringify(Object.assign({
        task: 't', claims: [], stage, active: true, route: ['survey', 'plan', 'build', 'verify', 'land'],
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
    }, extra)));
    if (profile) fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify(profile));
    return root;
}
function report(root, stage, questions) {
    const at = path.join(root, '.fankeel', 'build', 'task-20260919T093012', stage + '.md');
    fs.mkdirSync(path.dirname(at), { recursive: true });
    fs.writeFileSync(at, '# r\n\n' + TICKS + 'json gate\n' + JSON.stringify({ plain: PLAIN, questions, next: 'n' }) + '\n' + TICKS + '\n');
}
function ask(root, questions) {
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'gate.js')], {
        cwd: root, encoding: 'utf8',
        input: JSON.stringify({ session_id: SESSION, cwd: root, hook_event_name: 'PreToolUse', tool_name: 'AskUserQuestion', tool_input: { questions } }),
    });
    return r.stdout ? JSON.parse(r.stdout) : {};
}
const sentOf = (out, asked) => (out.hookSpecificOutput && out.hookSpecificOutput.updatedInput ? out.hookSpecificOutput.updatedInput.questions : asked);
const passes = (root) => intercepts.read(root, new Date().toISOString().slice(0, 10)).filter((r) => r.rule === 'gate-pass');
const inflight = (root) => JSON.parse(fs.readFileSync(sessionFile(root), 'utf8')).inflight;

test('a controlled copy with the four plain lines pasted under it is the file gate: lines once, mark cleared', () => {
    const root = project('survey', { 'stage.agents': 'all' }, { inflight: MARK });
    report(root, 'survey', Q);
    const asked = clone(Q);
    asked[0].question = withPlain(asked[0].question, PLAIN);
    const out = ask(root, asked);
    assert.equal(out.hookSpecificOutput && out.hookSpecificOutput.permissionDecision, undefined);
    assert.doesNotMatch(String(out.systemMessage || ''), /gate not confirmed/);
    const sent = sentOf(out, asked)[0].question;
    assert.ok(sent.startsWith(Q[0].question));
    assert.ok(sent.endsWith(plainLines(PLAIN)));
    assert.equal(sent.split('做了什麼：').length, 2, 'one set of the four lines');
    assert.equal(inflight(root), undefined);
});

test('a controlled copy with a changed label and the plain lines pasted is still not a match', () => {
    const root = project('survey', { 'stage.agents': 'all' }, { inflight: MARK });
    report(root, 'survey', Q);
    const asked = clone(Q);
    asked[0].question = withPlain(asked[0].question, PLAIN);
    asked[0].options[1].label = 'Stay in Survey — 再查';
    const out = ask(root, asked);
    assert.match(String(out.systemMessage || ''), /gate not confirmed/);
    assert.equal(sentOf(out, asked)[0].options[1].label, 'Stay in Survey — 再查');
    assert.deepEqual(inflight(root), MARK);
});

test('a session\'s own Back to gate gets its header and option one\'s case mended, and is not refused', () => {
    const root = project('verify');
    report(root, 'verify', [{ header: 'Verify→Build', question: 'Verify -> Build | fankeel : t，要退回 build 嗎？', multiSelect: false, options: [
        { label: 'Back to Build (Recommended)', description: 'd' }, { label: 'Stay in Verify', description: 'd' }, { label: '暫停', description: 'd' }] }]);
    const asked = [{ header: 'Verify', question: 'Verify -> Build | fankeel : t，要退回 build 嗎？', multiSelect: false, options: [
        { label: 'back to build (Recommended)', description: 'd' }, { label: 'Stay in Verify', description: 'd' }, { label: '暫停', description: 'd' }] }];
    const out = ask(root, asked);
    assert.equal(out.hookSpecificOutput && out.hookSpecificOutput.permissionDecision, undefined);
    const sent = out.hookSpecificOutput.updatedInput.questions[0];
    assert.equal(sent.header, 'Verify→Build');
    assert.equal(sent.options[0].label, 'Back to Build (Recommended)');
    assert.deepEqual(passes(root).map((r) => r.fixed), [true]);
    assert.deepEqual(passes(root).map((r) => r.fields), [['questions[0].header', 'questions[0].options[0].label']]);
});

test('a refused own gate logs the fields it was refused on', () => {
    const root = project('survey');
    report(root, 'survey', Q);
    const asked = clone(Q);
    asked[0].options[1].label = 'stay in survey';
    const out = ask(root, asked);
    assert.equal(out.hookSpecificOutput.permissionDecision, 'deny');
    const denied = intercepts.read(root, new Date().toISOString().slice(0, 10)).filter((r) => r.decision === 'deny');
    assert.equal(denied.length, 1);
    assert.ok(Array.isArray(denied[0].fields) && denied[0].fields.includes('questions[0].options[1].label'), JSON.stringify(denied[0]));
});
