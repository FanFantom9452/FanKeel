'use strict';
// land-23 (docs/90-agent/plans/2026-11-26-todo-patrol-design.md §4): a task
// stood down at land without task.js land still gets its card, marked
// `land: not recorded`, and land.js clean on such a task writes it too. Said,
// never blocking; with a land record, down writes no card.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const CFG = tmp('fankeel-downcard-cfg-');
process.env.CLAUDE_CONFIG_DIR = CFG;
const land = require('../scripts/land.js');
const { dirFor } = require('../lib/handoff.js');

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
const down = (dir) => execFileSync(process.execPath, [TASK, 'down', '--session', MINE, '--root', dir, '--claude-dir', CFG],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: CFG }) });
const COMMITTED = new RegExp('^record: docs/records/' + SLUG + '/card\\.md committed$', 'm');

test('down at land with no land record writes and commits the card, marked land: not recorded', () => {
    const { dir, data } = repo({});
    const out = down(dir);
    assert.match(out, /^land: not recorded — task\.js land never ran/m);
    assert.match(out, COMMITTED);
    assert.ok(out.indexOf('land: not recorded — task.js land never ran') < out.search(COMMITTED), 'the reminder comes first');
    const card = fs.readFileSync(path.join(dirFor(dir, data), 'card.md'), 'utf8');
    assert.match(card, /^# 任務卡：card on down$/m);
    assert.match(card, /^land: not recorded$/m);
    const filed = fs.readFileSync(path.join(dir, 'docs', 'records', SLUG, 'card.md'), 'utf8');
    assert.equal(filed, card);
    assert.equal(git(dir, 'log', '-1', '--format=%s'), 'docs: ' + SLUG + ' task card');
    assert.equal(JSON.parse(fs.readFileSync(path.join(dir, '.fankeel', 'sessions', MINE + '.json'), 'utf8')).active, false);
});

test('down with a land record writes no card', () => {
    const { dir, data } = repo({ land: { integration: 'keep', at: new Date(Date.now() - 30e3).toISOString() } });
    const out = down(dir);
    assert.doesNotMatch(out, /^record: /m);
    assert.equal(fs.existsSync(path.join(dirFor(dir, data), 'card.md')), false);
});

test('down off land writes no card', () => {
    const { dir, data } = repo({ stage: 'build' });
    assert.doesNotMatch(down(dir), /^record: /m);
    assert.equal(fs.existsSync(path.join(dirFor(dir, data), 'card.md')), false);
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
    assert.match(fs.readFileSync(path.join(dirFor(dir, data), 'card.md'), 'utf8'), /^land: not recorded$/m);
});
