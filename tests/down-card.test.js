'use strict';
// land-23 (docs/90-agent/plans/2026-11-26-todo-patrol-design.md §4): a task
// stood down at land without task.js land still gets its card, marked
// `land: not recorded`, and land.js clean on such a task writes it too.
// R13 (docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §3): every
// stand-down writes the card, wherever the task stopped, and writing it again
// later is `unchanged`. R9: `--reason` lands on the entry as downReason.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const CFG = tmp('fankeel-downcard-cfg-');
process.env.CLAUDE_CONFIG_DIR = CFG;
const land = require('../scripts/land.js');
const { dirFor, handoffPath } = require('../lib/handoff.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const MINE = 'bbbbbbbb-4444-4444-8444-444444444444';
const STARTED = '2026-11-26T01:00:00.000Z';
const SLUG = 'task-20261126T010000';
const git = (dir, ...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

function repo(over) {
    const dir = tmp('fankeel-downcard-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 't@example.com');
    git(dir, 'config', 'user.name', 't');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'README.md'), '# r\n');
    git(dir, 'add', 'README.md');
    git(dir, 'commit', '-q', '-m', 'init');
    const sessions = path.join(dir, '.fankeel', 'sessions');
    fs.mkdirSync(sessions, { recursive: true });
    const data = Object.assign({
        task: 'card on down', claims: [], route: ['build', 'verify', 'land'], stage: 'land',
        active: true, started: STARTED, updated: new Date(Date.now() - 60e3).toISOString(),
    }, over);
    fs.writeFileSync(path.join(sessions, MINE + '.json'), JSON.stringify(data, null, 2) + '\n');
    return { dir, data };
}
const down = (dir, extra = []) => execFileSync(process.execPath, [TASK, 'down', '--session', MINE, '--root', dir, '--claude-dir', CFG, ...extra],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: CFG }) });
const entry = (dir) => JSON.parse(fs.readFileSync(path.join(dir, '.fankeel', 'sessions', MINE + '.json'), 'utf8'));
const COMMITTED = new RegExp('^record: docs/records/' + SLUG + '/card\\.md committed$', 'm');

test('down at land with no land record writes and commits the card, marked land: not recorded', () => {
    const { dir, data } = repo({});
    const out = down(dir);
    assert.match(out, /^land: not recorded — task\.js land never ran/m);
    assert.match(out, COMMITTED);
    assert.ok(out.indexOf('land: not recorded — task.js land never ran') < out.search(COMMITTED), 'the reminder comes first');
    const card = fs.readFileSync(path.join(dirFor(dir, data), 'card.md'), 'utf8');
    assert.match(card, /^# 任務卡：card on down$/m);
    assert.match(card, /^(land: not recorded|狀態：收尾沒記錄)$/m);
    const filed = fs.readFileSync(path.join(dir, 'docs', 'records', SLUG, 'card.md'), 'utf8');
    assert.equal(filed, card);
    assert.equal(git(dir, 'log', '-1', '--format=%s'), 'docs: ' + SLUG + ' task card');
    assert.equal(JSON.parse(fs.readFileSync(path.join(dir, '.fankeel', 'sessions', MINE + '.json'), 'utf8')).active, false);
});

test('down with a land record writes the card too, and files the land report beside it', () => {
    const { dir, data } = repo({ moves: [['land', Date.now() - 60e3]], land: { integration: 'keep', at: new Date(Date.now() - 30e3).toISOString() } });
    const report = handoffPath(dir, data, 'land');
    fs.mkdirSync(path.dirname(report), { recursive: true });
    fs.writeFileSync(report, '# Land\n\nmerged.\n');
    const out = down(dir);
    assert.doesNotMatch(out, /^(land: not recorded|狀態：收尾沒記錄)/m);
    assert.match(out, COMMITTED);
    assert.match(out, new RegExp('^record: docs/records/' + SLUG + '/land\\.md committed$', 'm'));
    const card = fs.readFileSync(path.join(dirFor(dir, data), 'card.md'), 'utf8');
    assert.doesNotMatch(card, /^(land: not recorded|狀態：收尾沒記錄)$/m);
    assert.match(card, /\[land\.md\]\(land\.md\)/);
    assert.equal(fs.readFileSync(path.join(dir, 'docs', 'records', SLUG, 'land.md'), 'utf8'), '# Land\n\nmerged.\n');
});

test('down off land writes the card, and --reason lands on the entry', () => {
    const { dir, data } = repo({ stage: 'build' });
    const out = down(dir, ['--reason', '等使用者回覆']);
    assert.match(out, COMMITTED);
    assert.doesNotMatch(out, /^(land: not recorded|狀態：收尾沒記錄)/m);
    assert.equal(fs.existsSync(path.join(dirFor(dir, data), 'card.md')), true);
    const e = entry(dir);
    assert.equal(e.active, false);
    assert.equal(e.downReason, '等使用者回覆');
    assert.ok(Number.isFinite(Date.parse(e.downAt)), 'downAt is a timestamp');
});

test('down with no --reason writes no downReason key', () => {
    const { dir } = repo({ stage: 'build' });
    down(dir);
    assert.equal(Object.prototype.hasOwnProperty.call(entry(dir), 'downReason'), false);
});

test('the card written again two minutes after down is unchanged', () => {
    const { dir } = repo({ stage: 'build', moves: [['build', Date.now() - 600e3]] });
    assert.match(down(dir), COMMITTED);
    const record = require('../scripts/record.js');
    const real = Date.now;
    let lines;
    Date.now = () => real() + 120e3;
    try {
        lines = record.fileClosing({ root: dir, projectRoot: dir, sessionId: MINE, data: entry(dir) });
    } finally { Date.now = real; }
    assert.ok(lines.some((l) => /\/card\.md unchanged$/.test(l)), lines.join('\n'));
    assert.equal(git(dir, 'log', '-1', '--format=%s'), 'docs: ' + SLUG + ' task card');
});

test('land.js clean on a task with no land record writes the card after the process lines @slow', () => {
    const { dir, data } = repo({});
    const res = land.main(['clean', '--session', MINE, '--root', dir]);
    assert.equal(res.code, 0, res.text);
    assert.match(res.text, /^no worktree — nothing to clean\n/);
    assert.match(res.text, /^record: land not recorded — card written without it$/m);
    assert.match(res.text, COMMITTED);
    const said = res.text.split('\n');
    const at = said.indexOf('record: land not recorded — card written without it');
    assert.ok(said.slice(1, at).every((l) => !/^record: /.test(l)), 'no record line before the process lines');
    assert.match(fs.readFileSync(path.join(dirFor(dir, data), 'card.md'), 'utf8'), /^(land: not recorded|狀態：收尾沒記錄)$/m);
});
