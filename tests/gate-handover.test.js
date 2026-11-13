'use strict';

// docs/99-archive/2026-11-11-plan-handover-design.md §3: after the
// handover a single in-stage question with exactly one (Recommended) option
// is answered by hooks/gate.js and logged; anything else is asked.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const lib = require('../lib/intercepts.js');

const SID = 'aaaaaaaa-0000-4000-8000-000000000001';
function seed(over) {
    const root = tmp('fankeel-gate-handover-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'build', route: ['plan', 'build', 'verify', 'land'], active: true,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
        handoverAt: '2026-11-11T03:00:00.000Z', preanswer: { answers: { build: 'Recommended' }, stops: ['push'], at: 1 },
    }, over)) + '\n');
    return root;
}
const q = (labels, multi) => [{ question: '用哪個 port？', header: 'port', multiSelect: Boolean(multi), options: labels.map((label) => ({ label, description: 'd' })) }];
function ask(root, questions) {
    const out = execFileSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'gate.js')], {
        input: JSON.stringify({ session_id: SID, cwd: root, tool_name: 'AskUserQuestion', tool_input: { questions } }),
        encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    }).trim();
    return out ? JSON.parse(out) : {};
}

test('one question, one (Recommended): answered and logged', () => {
    const root = seed({});
    const out = ask(root, q(['3000 (Recommended)', '8080'])).hookSpecificOutput;
    assert.equal(out.permissionDecision, 'allow');
    assert.deepEqual(out.updatedInput.answers, { '用哪個 port？': '3000 (Recommended)' });
    assert.ok(out.permissionDecisionReason.startsWith('fankeel: answered after the plan-gate handover: '));
    const rows = lib.read(root, new Date().toISOString().slice(0, 10));
    assert.deepEqual([rows[0].hook, rows[0].rule, rows[0].decision, rows[0].mode], ['gate', 'handover', 'answered', 'handover']);
});

test('no mark, two marks, two questions, multiSelect, or no handover: asked', () => {
    for (const [root, questions] of [
        [seed({}), q(['3000', '8080'])],
        [seed({}), q(['3000 (Recommended)', '8080 (Recommended)'])],
        [seed({}), q(['3000 (Recommended)', '8080']).concat(q(['a (Recommended)', 'b']))],
        [seed({}), q(['3000 (Recommended)', '8080'], true)],
        [seed({ handoverAt: undefined }), q(['3000 (Recommended)', '8080'])],
    ]) {
        const out = ask(root, questions).hookSpecificOutput;
        assert.ok(!out || !out.updatedInput || !out.updatedInput.answers, JSON.stringify(questions));
    }
});

const PLAIN = require('./plain-fixture.js');
const TICKS = '`'.repeat(3);
const opts = (labels) => labels.map((label) => ({ label, description: 'd' }));
const STAGE_GATE = [{ question: 'Build -> Verify | fankeel : t　建好了，進 verify？', header: 'Build→Verify', multiSelect: false,
    options: opts(['Go to Verify (Recommended)', 'Stay in Build', '暫停']) }];
const BACK_GATE = [{ question: 'Verify -> Build | fankeel : t　退回 build？', header: 'Verify→Build', multiSelect: false,
    options: opts(['Back to Build (Recommended)', 'Stay in Verify', '暫停']) }];

test('a stage gate or a Back-to gate is not answered by the handover', () => {
    const root = seed({ preanswer: undefined });
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey' }));
    const file = path.join(root, '.fankeel', 'build', 'task-20260919T093012', 'build.md');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, '# build\n\n' + TICKS + 'json gate\n' + JSON.stringify({ plain: PLAIN, questions: STAGE_GATE, next: 'n' }) + '\n' + TICKS + '\n');
    const out = ask(root, STAGE_GATE).hookSpecificOutput;
    assert.equal(out.permissionDecision, undefined, 'not answered by the handover');
    assert.equal(out.updatedInput.answers, undefined);
    assert.ok(out.updatedInput.questions[0].question.startsWith(STAGE_GATE[0].question));
    const back = seed({ preanswer: undefined, stage: 'verify', route: ['survey', 'plan', 'build', 'verify', 'land'] });
    assert.deepEqual(ask(back, BACK_GATE), {});
});

test('a judgement\'s question with one (Recommended) is asked, not answered by the handover', () => {
    const root = seed({});
    const dir = path.join(root, 'docs', 'judgements');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, '2026-11-11-port.md'), [
        '---', 'judged: 2026-11-11T09:00:00.000Z', 'agent: fankeel-judge', 'task: "t"', 'session: ' + SID, 'stage: build', 'human: yes', '---', '',
        '# Which port?', '', 'pick: 3000', '', 'ask human:',
        '  - q: 用哪個 port？',
        '    option: 3000 (Recommended) (assumed)', '      pro: p', '      con: c',
        '    option: 8080 → 改設定', '      pro: p', '      con: c',
        '    reason: 只有使用者知道', '',
    ].join('\n'));
    const questions = [{ header: '判官 1/1', question: '用哪個 port？（無路徑可答：只有使用者知道）', multiSelect: false,
        options: [{ label: '3000 (Recommended)', description: '判決假設這個 — 照 pick:' }, { label: '8080', description: '→ 改設定' }] }];
    // No hookSpecificOutput at all: the question goes to the person as asked —
    // neither an allow carrying answers nor a deny the controller could route around.
    assert.deepEqual(ask(root, questions), {});
    assert.deepEqual(lib.read(root, new Date().toISOString().slice(0, 10)), []);
});
