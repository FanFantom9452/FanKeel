'use strict';
// away-1: a hard stop that asked is approved by the user at the permission window; the work goes on and
// PostToolUse sees the command finish. The band, the Pane and the phone must stop saying 停在….
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');

const ROOT = path.join(__dirname, '..');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const PRE = { preanswer: { answers: { verify: 'Land' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 } };

function seed(over) {
    const root = tmp('fankeel-guard-approved-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'build', active: true, started: '2026-09-19T09:30:12.345Z',
        updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
    }, over)) + '\n');
    return root;
}
const hook = (file, root, payload) => execFileSync(process.execPath, [path.join(ROOT, 'hooks', file)], {
    input: JSON.stringify(Object.assign({ session_id: MINE, cwd: root, tool_name: 'Bash' }, payload)), encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
});
const asked = (root, command) => hook('guard.js', root, { tool_input: { command } });
const done = (root, command, extra) => hook('budget.js', root, Object.assign({ hook_event_name: 'PostToolUse', tool_input: { command }, tool_response: {} }, extra));
const stopped = (root) => registry.stoppedOf(registry.readSession(root, MINE));

test('the command that asked is gone from stopped once it has run', () => {
    const root = seed(PRE);
    asked(root, 'git push origin main');
    assert.equal(stopped(root).length, 1);
    done(root, 'git push origin main');
    assert.equal(stopped(root).length, 0);
    assert.equal(registry.readSession(root, MINE).stopped, undefined);
});

test('a different command finishing leaves the waiting stop in place', () => {
    const root = seed(PRE);
    asked(root, 'git push origin main');
    done(root, 'git status');
    assert.equal(stopped(root).length, 1);
});

test('a queued stop (refused while away) is never cleared by a command that ran', () => {
    const root = seed(Object.assign({ leavingAt: Date.now() }, PRE));
    asked(root, 'git push origin main');
    assert.equal(stopped(root)[0].queued, true);
    done(root, 'git push origin main');
    assert.equal(stopped(root).length, 1);
});

test('a subagent running the approved command clears it too, and a tool with no stopped writes nothing', () => {
    const root = seed(PRE);
    asked(root, 'git push origin main');
    done(root, 'git push origin main', { agent_id: 'ag1' });
    assert.equal(stopped(root).length, 0);
    const file = path.join(root, '.fankeel', 'sessions', MINE + '.json');
    const before = fs.statSync(file).mtimeMs;
    done(root, 'ls');
    assert.equal(fs.statSync(file).mtimeMs, before);
});
