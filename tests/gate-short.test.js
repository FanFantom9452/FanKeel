'use strict';

// design 2026-11-27 gate-diagram-fix §4, at the hook: a question's `short` is
// the gate board's, and the host may drop it from the AskUserQuestion call.
// hooks/gate.js must still take the copy as the file's gate (gateMatches),
// and must refuse a filed `short` past 20 characters (readGate).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const intercepts = require('../lib/intercepts.js');

const SESSION = 'aaaaaaaa-0000-4000-8000-000000000001';
const TICKS = '```';
const PLAIN = { done: '讀者讀了六個 hook。', result: '測試全部通過，因為 gate 有擋下空白欄位。', decide: '你要決定進不進 Build。', risk: '手機畫面沒有實際打開過。' };
const QUESTIONS = [{ header: 'Plan→Build', question: 'Plan -> Build | fankeel : t，要進下一站嗎？', multiSelect: false, options: [
    { label: 'Go to Build — 交棒，之後全部走 Recommended (Recommended)', description: '不刪任何檔' }, { label: 'Go to Build — 每站照問', description: 'd' },
    { label: 'Stay in Plan', description: 'd' }, { label: '暫停 Plan', description: 'd' }] }];
const today = () => new Date().toISOString().slice(0, 10);
const withShort = (short) => QUESTIONS.map((q) => Object.assign({}, q, { short }));

// A controlled plan stage whose agent filed `questions` at the handoff path.
function project(questions) {
    const root = tmp('fankeel-gate-short-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SESSION + '.json'), JSON.stringify({
        task: 't', claims: [], stage: 'plan', active: true, route: ['survey', 'plan', 'build', 'verify', 'land'],
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
    }));
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'all' }));
    const file = path.join(root, '.fankeel', 'build', 'task-20260919T093012', 'plan.md');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, '# report\n\n' + TICKS + 'json gate\n' + JSON.stringify({ plain: PLAIN, questions, next: 'pause here' }) + '\n' + TICKS + '\n');
    return root;
}
function ask(root, questions) {
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'gate.js')], {
        cwd: root, encoding: 'utf8',
        input: JSON.stringify({ session_id: SESSION, cwd: root, hook_event_name: 'PreToolUse', tool_name: 'AskUserQuestion', tool_input: { questions } }),
    });
    return r.stdout ? JSON.parse(r.stdout) : {};
}
const passRows = (root) => intercepts.read(root, today()).filter((r) => r.rule === 'gate-pass');

for (const [name, filed, asked] of [
    ['a filed short, asked without it', withShort('進 build 嗎'), QUESTIONS],
    ['no filed short, asked with one', QUESTIONS, withShort('進 build 嗎')],
]) {
    test('hook: ' + name + ' is the file\'s gate, not a botched copy', () => {
        const root = project(filed);
        const out = ask(root, asked).hookSpecificOutput;
        assert.equal(out.permissionDecision, undefined, out.permissionDecisionReason);
        assert.ok(out.updatedInput.questions[0].question.startsWith(QUESTIONS[0].question));
        const rows = passRows(root);
        assert.equal(rows.length, 1);
        assert.equal(rows[0].fixed, undefined, 'a match: the file\'s questions were not substituted for a paraphrase');
    });
}

test('hook: a filed short of 21 characters is refused at questions[0].short, one of 20 goes out', () => {
    const twenty = '一二三四五六七八九十一二三四五六七八九十';
    const bad = ask(project(withShort(twenty + '一')), QUESTIONS).hookSpecificOutput;
    assert.equal(bad.permissionDecision, 'deny');
    assert.match(bad.permissionDecisionReason, /`questions\[0\]\.short`/);
    const good = ask(project(withShort(twenty)), QUESTIONS).hookSpecificOutput;
    assert.equal(good.permissionDecision, undefined);
});
