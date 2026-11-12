'use strict';

// docs/03-decisions/2026-11-06-away-queue.md: what was queued while the user
// was away is written out as a script with every command commented, and the
// user's next prompt tells the controller to go through it with them.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');
const { queuedOf, queuedScript, queuedLine } = require('../lib/queued.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'inject.js');
const MINE = 'aaaaaaaa-0000-4000-8000-0000000000c3';
const ENTRY = { kind: 'delete', command: 'git clean -fd\necho done', why: 'drop build output', cwd: 'F:/p', head: 'abc1234', queued: true, at: Date.UTC(2026, 10, 6, 3, 12) };

test('queuedOf keeps only what was queued', () => {
    assert.deepEqual(queuedOf({ stopped: [ENTRY, { kind: 'push', command: 'git push', at: 1 }] }).map((e) => e.kind), ['delete']);
});

test('the script comments every command, says why, where, and when HEAD moved', () => {
    const text = queuedScript([ENTRY], () => 'def5678');
    assert.match(text, /^#!\/usr\/bin\/env bash/);
    assert.match(text, /# 1\. .* · delete · drop build output/);
    assert.match(text, /#    cwd: F:\/p   HEAD then abc1234, now def5678 — check before running/);
    assert.match(text, /# cd "F:\/p" && git clean -fd\n# echo done/);
    const two = [ENTRY, Object.assign({}, ENTRY, { command: 'git stash drop' })];
    assert.equal((queuedScript(two, () => null).match(/^# \d+\. /gm) || []).length, two.length, 'one numbered item per queued entry');
    assert.ok(text.split('\n').every((l) => l === '' || l.startsWith('#')), 'nothing runs as written');
    assert.doesNotMatch(queuedScript([ENTRY], () => 'abc1234'), /check before running/);
});

test('the line names the count and the file and asks for a multiSelect', () => {
    const line = queuedLine(2, 'F:/p/.fankeel/build/task-x/queued.sh');
    assert.match(line, /^fankeel: while the user was away, 2 hard-stop/);
    assert.match(line, /queued\.sh/);
    assert.match(line, /multiSelect/);
});

test('the user back: inject writes queued.sh, adds the line, then clears the list', () => {
    const root = tmp('fankeel-queued-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify({
        task: 't', stage: 'build', active: true, started: '2026-11-06T03:00:00.000Z', updated: new Date().toISOString(),
        leavingAt: Date.now() - 60e3, stopped: [Object.assign({}, ENTRY, { cwd: root, head: null })],
    }) + '\n');
    const out = execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify({ session_id: MINE, cwd: root, prompt: 'I am back' }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-'), FANKEEL_SERVE: 'off' }),
    });
    const extra = JSON.parse(out).hookSpecificOutput.additionalContext;
    assert.match(extra, /fankeel: while the user was away, 1 hard-stop/);
    const script = path.join(root, '.fankeel', 'build', 'task-20261106T030000', 'queued.sh');
    assert.match(fs.readFileSync(script, 'utf8'), /drop build output/);
    assert.deepEqual(registry.stoppedOf(registry.readSession(root, MINE)), []);
});

test('a task notification is not the user: nothing is written or said', () => {
    const root = tmp('fankeel-queued-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify({
        task: 't', stage: 'build', active: true, started: '2026-11-06T03:00:00.000Z', updated: new Date().toISOString(),
        leavingAt: Date.now() - 60e3, stopped: [ENTRY],
    }) + '\n');
    const out = execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify({ session_id: MINE, cwd: root, prompt: '<task-notification>x</task-notification>' }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-'), FANKEEL_SERVE: 'off' }),
    });
    assert.doesNotMatch(JSON.parse(out).hookSpecificOutput.additionalContext, /while the user was away/);
    assert.equal(registry.stoppedOf(registry.readSession(root, MINE)).length, 1);
});

test('queued.sh cannot be written: the line carries the commands and says so', () => {
    const root = tmp('fankeel-queued-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify({
        task: 't', stage: 'build', active: true, started: '2026-11-06T03:00:00.000Z', updated: new Date().toISOString(),
        leavingAt: Date.now() - 60e3, stopped: [Object.assign({}, ENTRY, { cwd: root, head: null })],
    }) + '\n');
    fs.mkdirSync(path.join(root, '.fankeel', 'build', 'task-20261106T030000', 'queued.sh'), { recursive: true });
    const out = execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify({ session_id: MINE, cwd: root, prompt: 'I am back' }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-'), FANKEEL_SERVE: 'off' }),
    });
    const extra = JSON.parse(out).hookSpecificOutput.additionalContext;
    assert.match(extra, /queued\.sh could not be written/);
    assert.match(extra, /^# .*git clean -fd$/m);
    assert.match(extra, /drop build output/);
});

// 2026-11-12: after the plan gate's handover the user is away on purpose; the
// queued commands wait for the 收工清單 and no prompt may demand an ask mid-run.
test('handover in force: queued.sh is kept, but no line demands AskUserQuestion', () => {
    const root = tmp('fankeel-queued-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify({
        task: 't', stage: 'build', active: true, started: '2026-11-06T03:00:00.000Z', updated: new Date().toISOString(),
        handoverAt: new Date().toISOString(), leavingAt: Date.now() - 60e3,
        stopped: [Object.assign({}, ENTRY, { cwd: root, head: null })],
    }) + '\n');
    const out = execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify({ session_id: MINE, cwd: root, prompt: 'continue' }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-'), FANKEEL_SERVE: 'off' }),
    });
    const extra = JSON.parse(out).hookSpecificOutput.additionalContext;
    assert.doesNotMatch(extra, /while the user was away, \d+ hard-stop/);
    assert.doesNotMatch(extra, /show the user each one/i);
    const script = path.join(root, '.fankeel', 'build', 'task-20261106T030000', 'queued.sh');
    const text = fs.readFileSync(script, 'utf8');
    assert.match(text, /drop build output/);
    assert.ok(text.split('\n').every((l) => l === '' || l.startsWith('#')), 'every command stays commented out');
});
