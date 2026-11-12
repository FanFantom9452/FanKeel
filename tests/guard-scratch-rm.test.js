'use strict';

// speed-8: while gates are pre-answered, an implementer's own leftovers do not
// wait for a person — an rm inside this task's scratch (Windows drive forms
// included), an rm of a system-temp file named with this task's directory name,
// and a git reset --hard inside its own worktree. The main tree's reset and a
// branch delete still wait.

const test = require('node:test');
const assert = require('node:assert/strict');
const { preanswerHit } = require('../lib/guard.js');

const STOPS = { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 };
const PRE = { started: '2026-11-11T23:22:50', preanswer: STOPS };
const MAIN = 'F:/ymlab/fankeel';
const TREE = 'F:/ymlab/fankeel/.claude/worktrees/agent-a3f9f741033cbc1c0';
const TASK_TREE = 'F:/ymlab/fankeel/.fankeel/worktrees/605f7e5a';
const TEMP = 'C:\\Users\\u\\AppData\\Local\\Temp';
const SLASHED = 'C:/Users/u/AppData/Local/Temp';
const kind = (command, cwd, data) => preanswerHit(data || PRE, command, cwd);

const saved = {};
test.before(() => {
    for (const k of ['TEMP', 'TMP', 'TMPDIR']) { saved[k] = process.env[k]; process.env[k] = TEMP; }
});
test.after(() => {
    for (const k of Object.keys(saved)) {
        if (saved[k] === undefined) delete process.env[k];
        else process.env[k] = saved[k];
    }
});

test('an rm inside this task scratch runs in every Windows path form', () => {
    for (const cwd of [MAIN, TREE]) {
        for (const c of [
            'rm -f F:/ymlab/fankeel/.fankeel/build/task-20261111T232250/scratch/a.js',
            'rm -f /f/ymlab/fankeel/.fankeel/build/task-20261111T232250/scratch/a.js',
            'rm -f "F:\\ymlab\\fankeel\\.fankeel\\build\\task-20261111T232250\\scratch\\a.js"',
            "rm -rf 'F:\\ymlab\\fankeel\\.fankeel\\build\\task-20261111T232250\\scratch\\probe'",
        ]) assert.equal(kind(c, cwd), null, cwd + ' ' + c);
    }
});

test('an rm of a system-temp file named for this task runs', () => {
    for (const cwd of [MAIN, TREE]) {
        for (const c of [
            'rm -f ' + SLASHED + '/task-20261111T232250-probe.js',
            'rm -f /c/Users/u/AppData/Local/Temp/task-20261111T232250.log',
            'rm -rf ' + SLASHED + '/task-20261111T232250',
            'rm -rf ' + SLASHED + '/task-20261111T232250_mutate/out',
            'rm -f "' + TEMP + '\\task-20261111T232250-probe.js"',
            'Remove-Item -Force "' + TEMP + '\\task-20261111T232250-probe.js"',
        ]) assert.equal(kind(c, cwd), null, cwd + ' ' + c);
    }
});

test('a system-temp rm outside this task name, or written so the shell could change it, still stops', () => {
    for (const c of [
        'rm -f ' + SLASHED + '/fankeel-t1-mutate.js',
        'rm -f ' + SLASHED + '/task-20261010T101010-probe.js',
        'rm -f ' + SLASHED + '/task-20261111T232250x.js',
        'rm -rf ' + SLASHED,
        'rm -rf ' + SLASHED + '/task-20261111T232250-a/../../x',
        'rm -f ' + TEMP + '\\task-20261111T232250-probe.js',
        'rm -f "C:\\\\Users\\\\u\\\\AppData\\\\Local\\\\Temp\\\\task-20261111T232250-a.js"',
        'rm -f "' + TEMP + '\\task-20261111T232250-a\\"',
        'rm -f "' + TEMP + '\\$X\\task-20261111T232250-a.js"',
        'rm -f ' + SLASHED + '/task-20261111T232250-*.js',
        'rm -f "F:\\ymlab\\fankeel\\lib\\guard.js"',
    ]) assert.equal(kind(c, MAIN), 'delete', c);
    const unstarted = { preanswer: STOPS };
    assert.equal(kind('rm -f ' + SLASHED + '/task-20261111T232250-probe.js', MAIN, unstarted), 'delete');
});

test('git reset --hard in an agent or task worktree runs; the main tree and branch deletes still wait', () => {
    for (const [cwd, c] of [
        [TREE, 'git reset --hard abc1234'],
        [TREE, 'cd ' + TREE + ' && git reset --hard abc1234'],
        [TASK_TREE, 'git reset --hard abc1234'],
    ]) assert.equal(kind(c, cwd), null, cwd + ' ' + c);
    for (const [cwd, c] of [
        [MAIN, 'git reset --hard abc1234'],
        [TREE, 'git -C F:/ymlab/fankeel reset --hard abc1234'],
        [TREE, 'cd F:/ymlab/fankeel && git reset --hard abc1234'],
        [MAIN, 'git branch -D fk/605f7e5a'],
        [TREE, 'git branch -D fk/605f7e5a'],
        [TASK_TREE, 'git branch --delete fk/605f7e5a'],
    ]) assert.equal(kind(c, cwd), 'delete', cwd + ' ' + c);
});
