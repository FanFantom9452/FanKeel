'use strict';

// docs/90-agent/plans/2026-11-12-todo-batch-design.md §4 測試: a task walked
// from survey to land leaves card.md, every stage's report and answer in its
// records directory; the card has no HH:MM, and its spans add up to its head.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { answerGate } = require('./gate-answered.js');
const registry = require('../lib/registry.js');
const { handoffPath, answerPath, contextPath } = require('../lib/handoff.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const LAND = path.join(__dirname, '..', 'scripts', 'land.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
const SPANS = [12, 45, 30, 95, 20, 8];
const M = 60000;

const git = (dir, ...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const toMin = (s) => { const m = /^(?:(\d+)h)?(\d+)m$/.exec(s); return Number(m[1] || 0) * 60 + Number(m[2]); };

function run(script, dir, args) {
    answerGate(dir, args);
    const cfg = path.join(dir, 'cfg');
    return execFileSync(process.execPath, [script, ...args, '--root', dir, '--claude-dir', cfg],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
}

function put(file, text) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
}

const answer = (stage) => JSON.stringify({ questions: [{ question: stage + ' 往下走嗎？' }], answers: { [stage + ' 往下走嗎？']: 'Go (Recommended)' } }) + '\n';

test('survey to land: the records directory holds the card, every report and every answer', () => {
    const dir = tmp('fankeel-card-e2e-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 't@example.com');
    git(dir, 'config', 'user.name', 't');
    fs.writeFileSync(path.join(dir, 'README.md'), '# r\n');
    git(dir, 'add', 'README.md');
    git(dir, 'commit', '-q', '-m', 'init');

    run(TASK, dir, ['start', '--session', A, '--task', '端到端任務卡', '--route', ROUTE.join(',')]);
    for (let i = 0; i + 1 < ROUTE.length; i++) {
        const d = registry.readSession(dir, A);
        put(handoffPath(dir, d, ROUTE[i]), '一句話：' + ROUTE[i] + (ROUTE[i] === 'plan' ? '\n\ndocs/plans/x.md — 2 tasks\n' : '\n'));
        put(answerPath(dir, d, ROUTE[i]), answer(ROUTE[i]));
        run(TASK, dir, ['stage', ROUTE[i + 1], '--session', A]);
    }

    // Fixed move times, raw like tests/gate-answered.js: six spans, then land runs to `task.js land`'s own now.
    const file = path.join(dir, '.fankeel', 'sessions', A + '.json');
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    let at = Date.now() - 300 * M;
    raw.moves = ROUTE.map((s, i) => { const m = [s, at]; at += (SPANS[i] || 0) * M; return m; });
    fs.writeFileSync(file, JSON.stringify(raw) + '\n');

    const d = registry.readSession(dir, A);
    const stamp = 'task-' + d.started.replace(/[-:]/g, '').slice(0, 15);
    fs.writeFileSync(path.join(dir, 'a.txt'), 'a\n');
    git(dir, 'add', 'a.txt');
    git(dir, 'commit', '-q', '-m', 'feat: a at 10:30', '-m', 'Fankeel-Task: ' + stamp);
    put(handoffPath(dir, d, 'land'), '一句話：land\n');
    put(answerPath(dir, d, 'land'), answer('land'));
    put(contextPath(dir, d), '- 一條事實\n');

    const out = run(TASK, dir, ['land', 'keep', '--session', A]);
    const rec = path.join(dir, 'docs', 'records', stamp);
    assert.match(out, new RegExp('^record: docs/records/' + stamp + '/card\\.md committed$', 'm'), out);
    for (const s of ROUTE.slice(0, -1)) {
        assert.ok(fs.existsSync(path.join(rec, s + '.md')), s + '.md');
        assert.ok(fs.existsSync(path.join(rec, s + '-answer.md')), s + '-answer.md');
    }
    for (const n of ['land.md', 'land-answer.md', 'context.md', 'card.md']) assert.ok(fs.existsSync(path.join(rec, n)), n);
    assert.equal(git(dir, 'status', '--porcelain', '--', 'docs/records'), '', 'everything filed is committed');

    const card = fs.readFileSync(path.join(rec, 'card.md'), 'utf8');
    assert.match(card, /^# 任務卡：端到端任務卡$/m);
    assert.doesNotMatch(card, /\d{1,2}:\d{2}/);
    const head = /^總耗時：(\S+)　拆出任務：2 個$/m.exec(card);
    assert.ok(head, card);
    const rows = card.split('\n').filter((l) => /^\| [a-z]+ \| \d{4}-\d{2}-\d{2} \|/.test(l));
    assert.deepEqual(rows.map((l) => l.split(' | ')[0].slice(2)), ROUTE);
    assert.deepEqual(rows.slice(0, -1).map((l) => toMin(l.split(' | ')[2])), SPANS);
    assert.equal(rows.map((l) => toMin(l.split(' | ')[2])).reduce((a, b) => a + b, 0), toMin(head[1]));
    assert.match(card, /^- design：design 往下走嗎？ → Go \(Recommended\)$/m);
    assert.match(card, /^- `[0-9a-f]{7,}` feat: a at 10∶30$/m);
    assert.match(card, /^- `a\.txt`$/m);
});

test('land.js clean files a land report rewritten after task.js land', () => {
    const dir = tmp('fankeel-card-e2e-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 't@example.com');
    git(dir, 'config', 'user.name', 't');
    fs.writeFileSync(path.join(dir, 'README.md'), '# r\n');
    git(dir, 'add', 'README.md');
    git(dir, 'commit', '-q', '-m', 'init');
    run(TASK, dir, ['start', '--session', A, '--task', 'x', '--route', 'survey,land']);
    run(TASK, dir, ['stage', 'land', '--session', A]);
    const d = registry.readSession(dir, A);
    put(handoffPath(dir, d, 'land'), '一句話：第一版\n');
    run(TASK, dir, ['land', 'keep', '--session', A]);
    put(handoffPath(dir, d, 'land'), '一句話：第二版\n');
    const out = run(LAND, dir, ['clean', '--session', A]);
    assert.match(out, /^record: docs\/records\/task-\d{8}T\d{6}\/land\.md committed$/m, out);
    assert.doesNotMatch(out, /card\.md unchanged/, 'unchanged files are not said');
    assert.match(git(dir, 'show', 'HEAD:docs/records/task-' + d.started.replace(/[-:]/g, '').slice(0, 15) + '/land.md'), /第二版/);
});

test('land.js clean on a session that never landed files no card', () => {
    const dir = tmp('fankeel-card-e2e-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 't@example.com');
    git(dir, 'config', 'user.name', 't');
    fs.writeFileSync(path.join(dir, 'README.md'), '# r\n');
    git(dir, 'add', 'README.md');
    git(dir, 'commit', '-q', '-m', 'init');
    run(TASK, dir, ['start', '--session', A, '--task', 'x', '--route', 'survey,land']);
    run(TASK, dir, ['stage', 'land', '--session', A]);
    const d = registry.readSession(dir, A);
    put(handoffPath(dir, d, 'land'), '一句話：沒 land\n');
    const out = run(LAND, dir, ['clean', '--session', A]);
    assert.doesNotMatch(out, /^record:/m, out);
    const stamp = 'task-' + d.started.replace(/[-:]/g, '').slice(0, 15);
    assert.ok(!fs.existsSync(path.join(dir, 'docs', 'records', stamp, 'card.md')), 'no card.md');
});
