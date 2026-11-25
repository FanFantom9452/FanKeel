'use strict';
// survey-8 (docs/90-agent/plans/2026-11-25-todo-patrol-design.md §1): a patrol survey gate — the survey's gate over a
// report carrying this round's `- do now：` line — always hands the user the station gate page url: sent back once
// with the lines, desk then phone, to print just above it, in session and on a controlled survey alike. With no
// station serving the desk line is the station's default url, which answers once `station.js serve` starts.
// Run as a process, as tests/gate-patrol.test.js runs the same hook.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const PLAIN = require('./plain-fixture.js');
const { handoffPath } = require('../lib/handoff.js');

const GATE = path.join(__dirname, '..', 'hooks', 'gate.js');
const MINE = 'eeeeeeee-0000-4000-8000-000000000008';
const TICKS = '`'.repeat(3);
// `→Design` passes the controlled gate's own header check (lib/stagegate.js gateErrors) as well as the in-session one.
const QUESTIONS = [{ header: '→Design', question: 'Survey -> Design | fankeel : t，要進 design 嗎？', multiSelect: false, options: [
    { label: 'Go to Design (Recommended)', description: 'a' }, { label: 'Stay in Survey', description: 'b' }, { label: '暫停', description: 'c' }] }];
const DO_NOW = ['結論。', '- do now：pane-35 點不開；survey-8 盤點給頁', '', '## Ready',
    '- pane-35 Pane 本輪 TODO｜點不開 — 查了 x — do now', '- survey-8 盤點 gate｜只給 md 無頁 — 查了 y — do now', ''].join('\n');
const DESK = (url) => new RegExp('^gate page: ' + url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + 'f/' + MINE + '/gate$', 'm');

function task(report, agents) {
    const root = tmp('fankeel-surveylinks-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify(agents ? { 'stage.agents': 'true' } : {}));
    const data = { task: 'TODO 全表盤點', stage: 'survey', route: ['survey', 'design', 'plan', 'build', 'verify', 'land'], active: true,
        started: '2026-11-25T12:47:42.000Z', updated: new Date().toISOString() };
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), JSON.stringify(data));
    const file = handoffPath(root, data, 'survey');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, report + '\n' + TICKS + 'json gate\n' + JSON.stringify({ plain: PLAIN, questions: QUESTIONS, next: 'design' }) + '\n' + TICKS + '\n');
    return root;
}

function station(remote) {
    const cfg = tmp('fankeel-surveylinks-cfg-');
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    const rec = { pid: process.pid, port: 28890, url: 'http://127.0.0.1:28890/', started: Date.now() };
    if (remote) rec.remote = { url: 'https://box.tail1.ts.net/' };
    fs.writeFileSync(path.join(cfg, 'fankeel', 'serve.json'), JSON.stringify(rec));
    return cfg;
}

// cfg null: no station serving (FANKEEL_SERVE=off, as the hook reads it).
function ask(root, cfg, questions) {
    const env = Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root });
    delete env.FANKEEL_SERVE;
    if (cfg) env.CLAUDE_CONFIG_DIR = cfg;
    else env.FANKEEL_SERVE = 'off';
    const out = execFileSync(process.execPath, [GATE], {
        input: JSON.stringify({ session_id: MINE, cwd: root, tool_name: 'AskUserQuestion', tool_input: { questions: JSON.parse(JSON.stringify(questions || QUESTIONS)) } }),
        encoding: 'utf8', env,
    }).trim();
    return (out ? JSON.parse(out) : {}).hookSpecificOutput || {};
}

test('a survey gate over a do-now report is sent back once with the desk and phone gate page lines, then goes out', () => {
    const root = task(DO_NOW);
    const cfg = station(true);
    const first = ask(root, cfg);
    assert.equal(first.permissionDecision, 'deny');
    assert.match(first.permissionDecisionReason, DESK('http://127.0.0.1:28890/'));
    assert.match(first.permissionDecisionReason, new RegExp('^phone: https://box\\.tail1\\.ts\\.net/m#/s/' + MINE + '/gate$', 'm'));
    assert.match(first.permissionDecisionReason, /never inside an option/);
    assert.notEqual(ask(root, cfg).permissionDecision, 'deny');
});

test('with no station serving the desk line is printed anyway, at the station\'s default url, naming station.js serve', () => {
    const root = task(DO_NOW);
    const none = ask(root, null);
    assert.equal(none.permissionDecision, 'deny');
    assert.match(none.permissionDecisionReason, DESK('http://127.0.0.1:28888/'));
    assert.match(none.permissionDecisionReason, /station\.js serve/);
    assert.doesNotMatch(none.permissionDecisionReason, /^phone: /m, 'no tailnet url is known without a station');
    assert.notEqual(ask(root, null).permissionDecision, 'deny', 'asked again unchanged, it goes out');
});

test('a controlled survey gate earns the same lines once, then the file\'s own gate goes out', () => {
    const root = task(DO_NOW, true);
    const cfg = station(true);
    const first = ask(root, cfg);
    assert.equal(first.permissionDecision, 'deny', JSON.stringify(first));
    assert.match(first.permissionDecisionReason, DESK('http://127.0.0.1:28890/'));
    assert.match(first.permissionDecisionReason, /^phone: https:\/\/box\.tail1\.ts\.net\/m#\/s\//m);
    const again = ask(root, cfg);
    assert.notEqual(again.permissionDecision, 'deny', JSON.stringify(again));
    assert.ok(again.updatedInput, 'the file\'s questions go out with their plain lines');
    const none = ask(task(DO_NOW, true), null);
    assert.match(none.permissionDecisionReason || '', DESK('http://127.0.0.1:28888/'), 'controlled, no station: the default url too');
});

test('a survey report with no do-now line, and a question that is not the gate, go out at once', () => {
    const cfg = station(true);
    assert.notEqual(ask(task('結論。\n\nclass: bounded\n'), cfg).permissionDecision, 'deny');
    assert.notEqual(ask(task('結論。\n\nclass: bounded\n', true), cfg).permissionDecision, 'deny');
    const mid = [{ header: '範圍', question: '讀深一點？', multiSelect: false, options: [{ label: '是', description: 'a' }, { label: '否', description: 'b' }] }];
    assert.notEqual(ask(task(DO_NOW), cfg, mid).permissionDecision, 'deny');
});
