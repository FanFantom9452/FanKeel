'use strict';

// docs/90-agent/todo/guard-10.md: with `allow launch ruff\.exe` in the profile
// the same command no longer asks under a pre-answer; without it, it does.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { preanswerHit, preanswerStop } = require('../lib/guard.js');

const ROOT = path.join(__dirname, '..');
const GUARD = path.join(ROOT, 'hooks', 'guard.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000002';
const PRE = { preanswer: { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 } };
const MAIN = 'F:\\ymlab\\fankeel';
const kind = (command, rules) => preanswerHit(PRE, command, MAIN, rules);
// A .exe the built-in launch list does not know, so only a rule can excuse it.
const TOOL = 'C:/tools/mytool.exe check src';

test('an allow rule excuses its kind, and without the rule the command still asks', () => {
    assert.equal(kind(TOOL), 'launch');
    assert.equal(kind(TOOL, ['allow launch mytool\\.exe']), null);
    assert.equal(kind(TOOL, null), 'launch');
    assert.equal(kind(TOOL, []), 'launch');
});

test('an allow covers only the segment it matches: a chained GUI exe still asks', () => {
    const rules = ['allow launch mytool\\.exe'];
    assert.equal(kind('C:/tools/mytool.exe check; notepad.exe', rules), 'launch');
    assert.equal(kind('cd x && C:/tools/mytool.exe check && C:/tools/mytool.exe test', rules), null);
});

test('an allow is only for its own kind', () => {
    assert.equal(kind('rm -rf docs', ['allow launch rm']), 'delete');
    assert.equal(kind('git push origin main', ['allow merge push']), 'push');
    assert.equal(kind('git push origin docs', ['allow push origin docs']), null);
});

test('a stop rule asks where the built-in patterns would not, and beats an allow', () => {
    assert.equal(kind('echo deploy prod-db', ['stop delete prod-db']), 'delete');
    assert.equal(kind('echo deploy prod-db', ['stop delete prod-db', 'allow delete prod-db']), 'delete');
    assert.equal(kind('echo deploy prod-db'), null);
});

test('a rule for a kind the task does not stop on is ignored', () => {
    const only = { preanswer: { answers: { build: 'Recommended' }, stops: ['push'], at: 1 } };
    assert.equal(preanswerHit(only, 'echo prod-db', MAIN, ['stop delete prod-db']), null);
});

test('preanswerStop passes the rules on', () => {
    assert.match(preanswerStop(PRE, TOOL, MAIN), /launch/);
    assert.equal(preanswerStop(PRE, TOOL, MAIN, ['allow launch mytool\\.exe']), null);
});

function seed(rules) {
    const root = tmp('fankeel-guard-rules-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'build', active: true, started: '2026-09-19T09:30:12.345Z',
        updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
    }, PRE)) + '\n');
    if (rules) fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'preanswer.rules': rules }) + '\n');
    return root;
}

function shell(root, command) {
    const out = execFileSync(process.execPath, [GUARD], {
        input: JSON.stringify({ session_id: MINE, cwd: root, tool_name: 'Bash', tool_input: { command } }),
        encoding: 'utf8',
        windowsHide: true,
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    }).trim();
    return out ? JSON.parse(out) : {};
}

test('the hook reads the rules from the project profile: asks without one, runs with one', () => {
    assert.equal(shell(seed(null), TOOL).hookSpecificOutput.permissionDecision, 'ask');
    assert.equal(shell(seed(['allow launch mytool\\.exe']), TOOL).hookSpecificOutput, undefined);
    assert.equal(shell(seed(['allow launch mytool\\.exe']), 'git push origin main').hookSpecificOutput.permissionDecision, 'ask');
});
