'use strict';

// Every gate is preceded by four plain parts a person can read: the `plain`
// object in the `json gate` block, checked by lib/plain.js and printed by the
// session that asks. Rules from "Why is AI generated language so hard to
// understand": subject beside verb, no living verbs on things, connectives
// kept, no abstract verb standing for a sentence.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { plainProblem, plainLines, plainPrinted, PLAIN_RULE } = require('../lib/plain.js');
const { render, controlRulesFor } = require('../lib/render.js');
const { main: gateCheck } = require('../scripts/gate-check.js');
const tmp = require('./tmp.js');

const SESSION = 'aaaaaaaa-0000-4000-8000-000000000001';
const TICKS = '```';
const GOOD = { done: '讀者讀了六個 hook。', result: '測試全部通過，因為 gate 有擋下空白欄位。', decide: '你要決定進不進 Build。', risk: '手機畫面沒有實際打開過。' };
const QUESTIONS = [{ header: 'Plan→Build', question: 'Plan -> Build | fankeel : t，要進下一站嗎？', options: [
    { label: 'Go to Build (Recommended)', description: 'd' }, { label: 'Stay in Plan', description: 'd' }, { label: '暫停', description: 'd' }] }];

function project(stage, profile) {
    const root = tmp('fankeel-gate-plain-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SESSION + '.json'), JSON.stringify({
        task: 't', claims: [], stage, active: true, route: ['survey', 'plan', 'build', 'verify', 'land'],
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
    }));
    if (profile) fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify(profile));
    return root;
}
function report(root, plain, file) {
    const at = file || path.join(root, 'report.md');
    fs.mkdirSync(path.dirname(at), { recursive: true });
    fs.writeFileSync(at, '# report\n\n' + TICKS + 'json gate\n' + JSON.stringify({ plain, questions: QUESTIONS, next: 'pause here' }) + '\n' + TICKS + '\n');
    return at;
}
const handoffOf = (root, stage) => path.join(root, '.fankeel', 'build', 'task-20260919T093012', stage + '.md');
function ask(root, transcript) {
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'gate.js')], {
        cwd: root, encoding: 'utf8',
        input: JSON.stringify({ session_id: SESSION, cwd: root, hook_event_name: 'PreToolUse', tool_name: 'AskUserQuestion', tool_input: { questions: QUESTIONS.map((q) => ({ ...q, multiSelect: false })) }, transcript_path: transcript }),
    });
    return r.stdout ? JSON.parse(r.stdout) : {};
}
const denied = (out) => Boolean(out.hookSpecificOutput && out.hookSpecificOutput.permissionDecision === 'deny');
function transcriptSaying(root, text) {
    const file = path.join(root, 't.jsonl');
    fs.writeFileSync(file, [
        JSON.stringify({ type: 'user', message: { content: 'go on' } }),
        JSON.stringify({ type: 'assistant', message: { id: 'm1', content: [{ type: 'text', text }] } }),
    ].join('\n') + '\n');
    return file;
}

test('four parts, each named, and a sound one passes', () => {
    assert.equal(plainProblem(GOOD), null);
});

test('a missing object or an empty part is named by field', () => {
    assert.equal(plainProblem(undefined).at, 'plain');
    assert.equal(plainProblem({ ...GOOD, risk: '  ' }).at, 'plain.risk');
    assert.equal(plainProblem({ ...GOOD, done: '一行\n兩行' }).at, 'plain.done');
});

test('a living verb on a thing is refused', () => {
    const p = plainProblem({ ...GOOD, result: '這段對話正在吃自己的尾巴。' });
    assert.equal(p.at, 'plain.result');
    assert.match(p.detail, /吃自己/);
});

test('an abstract verb standing for a sentence is refused', () => {
    assert.match(plainProblem({ ...GOOD, done: '這一站把需求收斂了。' }).detail, /收斂/);
});

test('a long stretch between subject and verb is refused by its width or its 的 chain', () => {
    assert.match(plainProblem({ ...GOOD, done: '測試' + '很長修飾語放在主詞和動詞中間'.repeat(3) + '通過了。' }).detail, /columns/);
    assert.match(plainProblem({ ...GOOD, done: '上次的報告的路徑的格式錯了。' }).detail, /的/);
});

test('English is held to none of the Chinese clause rules, and code spans do not count', () => {
    assert.equal(plainProblem({ done: 'The reader read six hooks and every one of them still registers on the same event.', result: 'Tests pass.', decide: 'Pick a route.', risk: 'None.' }), null);
    assert.equal(plainProblem({ ...GOOD, done: '`收斂` 這個詞被改掉了。' }), null);
});

test('a bare code is refused here as in the gate fields', () => {
    assert.match(plainProblem({ ...GOOD, done: '修好 Task 3。' }).detail, /stands where its name should be/);
});

test('plainLines labels each part in the language it is written in', () => {
    assert.equal(plainLines(GOOD).split('\n').length, 4);
    assert.match(plainLines(GOOD), /^做了什麼：讀者/);
    assert.match(plainLines({ done: 'a', result: 'b', decide: 'c', risk: 'd' }), /^Done: a/);
});

test('plainPrinted wants every part, ignoring spacing and bold', () => {
    assert.equal(plainPrinted('**做了什麼**：讀者讀了 六個 hook。 ' + GOOD.result + GOOD.decide + GOOD.risk, GOOD), true);
    assert.equal(plainPrinted(GOOD.done + GOOD.result + GOOD.decide, GOOD), false);
});

test('gate-check refuses a filed gate with no plain and passes one with it', () => {
    const root = project('plan');
    const bad = gateCheck(['--session', SESSION, '--root', root, report(root, undefined)]);
    assert.equal(bad.code, 1);
    assert.match(bad.text, /invalid at plain/);
    assert.equal(gateCheck(['--session', SESSION, '--root', root, report(root, GOOD)]).text, 'gate ok');
});

test('the rule rides every stage rule list and the controller block', () => {
    assert.match(PLAIN_RULE, /`plain`[\s\S]*Subject beside verb/);
    const block = controlRulesFor({ stage: 'plan', task: 't', started: '2026-09-19T09:30:12.345Z' }, { values: { 'stage.agents': ['plan'] } }, { root: tmp('fankeel-gate-plain-'), sessionId: SESSION });
    assert.ok(block.rules.some((r) => /`plain` lines printed above/.test(r)));
    assert.match(block.template, /plain/);
    const out = render({ mine: { sessionId: SESSION, data: { task: 't', stage: 'plan', claims: [], route: ['plan', 'build'] } }, others: [], now: Date.now(), profile: { values: {} } });
    assert.match(out, /Subject beside verb/);
});

test('a session typing its own gate is refused without plain in its report', () => {
    const root = project('plan');
    report(root, undefined, handoffOf(root, 'plan'));
    const out = ask(root);
    assert.ok(denied(out));
    assert.match(out.hookSpecificOutput.permissionDecisionReason, /`plain`/);
});

for (const [name, profile] of [['a session typing its own gate', null], ['a controller', { 'stage.agents': 'all' }]]) {
    test(name + ': unprinted is refused once with the text to print, printed goes out', () => {
        const root = project('plan', profile);
        report(root, GOOD, handoffOf(root, 'plan'));
        const silent = transcriptSaying(root, '路徑在這裡。');
        const first = ask(root, silent);
        assert.ok(denied(first));
        assert.match(first.hookSpecificOutput.permissionDecisionReason, /做了什麼：讀者讀了六個 hook/);
        assert.ok(!denied(ask(root, silent)), 'the second ask goes out, so a gate is never stuck');
        const root2 = project('plan', profile);
        report(root2, GOOD, handoffOf(root2, 'plan'));
        assert.ok(!denied(ask(root2, transcriptSaying(root2, plainLines(GOOD)))));
    });
}

test('no transcript to read: the question goes out', () => {
    const root = project('plan');
    report(root, GOOD, handoffOf(root, 'plan'));
    assert.ok(!denied(ask(root)));
});

const { spawn } = require('node:child_process');

test('the rule names the four labels plainLines prints', () => {
    for (const label of plainLines(GOOD).split('\n').map((l) => l.slice(0, l.indexOf('：') + 1))) {
        assert.ok(PLAIN_RULE.includes(label), label);
    }
});

test('a message holding the plain lines written 200ms after the hook starts passes the first ask', async () => {
    const root = project('plan');
    report(root, GOOD, handoffOf(root, 'plan'));
    const transcript = path.join(root, 't.jsonl');
    fs.writeFileSync(transcript, JSON.stringify({ type: 'user', message: { content: 'go on' } }) + '\n');
    const child = spawn(process.execPath, [path.join(__dirname, '..', 'hooks', 'gate.js')], { cwd: root });
    let stdout = '';
    child.stdout.on('data', (d) => { stdout += d; });
    child.stdin.end(JSON.stringify({ session_id: SESSION, cwd: root, hook_event_name: 'PreToolUse', tool_name: 'AskUserQuestion', tool_input: { questions: QUESTIONS.map((q) => ({ ...q, multiSelect: false })) }, transcript_path: transcript }));
    setTimeout(() => {
        fs.appendFileSync(transcript, JSON.stringify({ type: 'assistant', message: { id: 'm1', content: [{ type: 'text', text: plainLines(GOOD) }] } }) + '\n');
    }, 200);
    await new Promise((resolve) => child.on('close', resolve));
    assert.equal(denied(stdout ? JSON.parse(stdout) : {}), false);
});

// The fastest of three runs, so a slow process start does not count as a wait.
function fastest(run) {
    let best = Infinity;
    for (let i = 0; i < 3; i++) {
        const t = performance.now();
        run();
        best = Math.min(best, performance.now() - t);
    }
    return best;
}
function printedBaseline() {
    const root = project('plan');
    report(root, GOOD, handoffOf(root, 'plan'));
    const printed = transcriptSaying(root, plainLines(GOOD));
    return fastest(() => ask(root, printed));
}

test('no transcript to read: the question goes out without the plain wait', () => {
    const base = printedBaseline();
    const root = project('plan');
    report(root, GOOD, handoffOf(root, 'plan'));
    const missing = fastest(() => assert.ok(!denied(ask(root, path.join(root, 'none.jsonl')))));
    const none = fastest(() => assert.ok(!denied(ask(root))));
    assert.ok(missing - base < 200, 'missing transcript took ' + Math.round(missing - base) + 'ms over the printed path');
    assert.ok(none - base < 200, 'no transcript_path took ' + Math.round(none - base) + 'ms over the printed path');
});

test('a plain text refused once goes out the second time without the plain wait', () => {
    const base = printedBaseline();
    const root = project('plan');
    report(root, GOOD, handoffOf(root, 'plan'));
    const silent = transcriptSaying(root, '路徑在這裡。');
    assert.ok(denied(ask(root, silent)));
    const again = fastest(() => assert.ok(!denied(ask(root, silent))));
    assert.ok(again - base < 200, 'the second ask took ' + Math.round(again - base) + 'ms over the printed path');
});
