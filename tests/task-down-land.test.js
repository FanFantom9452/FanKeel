'use strict';
// docs/90-agent/todo/down-land-1.md: standing down at land with no land
// record prints one reminder line and stands down anyway; with a land
// record, or off land, down is unchanged.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const MINE = 'aaaaaaaa-3333-4333-8333-333333333333';
const ago = (ms) => new Date(Date.now() - ms).toISOString();

function seed(dir, over) {
    const sessions = path.join(dir, '.fankeel', 'sessions');
    fs.mkdirSync(sessions, { recursive: true });
    const data = Object.assign({
        task: 'merge it back', claims: [], route: ['build', 'verify', 'land'], stage: 'land',
        active: true, started: ago(3600e3), updated: ago(60e3),
    }, over);
    fs.writeFileSync(path.join(sessions, MINE + '.json'), JSON.stringify(data, null, 2) + '\n');
}
function down(dir) {
    const cfg = path.join(dir, 'cfg');
    return execFileSync(process.execPath, [TASK, 'down', '--session', MINE, '--root', dir, '--claude-dir', cfg],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
}
const entry = (dir) => JSON.parse(fs.readFileSync(path.join(dir, '.fankeel', 'sessions', MINE + '.json'), 'utf8'));
const REMINDER = /^land: not recorded — task\.js land never ran, so nothing says the branch was merged or pushed; check git status and git log before you leave$/m;

test('down at land with no land record prints the reminder and stands down', () => {
    const dir = tmp('fankeel-down-land-');
    seed(dir, {});
    const out = down(dir);
    assert.match(out, /^fankeel — stood down: merge it back$/m);
    assert.match(out, REMINDER);
    assert.equal(entry(dir).active, false);
});

test('down at land with a land record prints no reminder', () => {
    const dir = tmp('fankeel-down-land-');
    seed(dir, { land: { integration: 'merge', at: ago(30e3) } });
    const out = down(dir);
    assert.match(out, /^fankeel — stood down: merge it back$/m);
    assert.doesNotMatch(out, /^land: not recorded/m);
});

test('down off land, or on a route without land, prints no reminder', () => {
    const atBuild = tmp('fankeel-down-land-');
    seed(atBuild, { stage: 'build' });
    assert.doesNotMatch(down(atBuild), /^land: not recorded/m);
    const noLand = tmp('fankeel-down-land-');
    seed(noLand, { route: ['build', 'verify'], stage: 'verify' });
    assert.doesNotMatch(down(noLand), /^land: not recorded/m);
});
