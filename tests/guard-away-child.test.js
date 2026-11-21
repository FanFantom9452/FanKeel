'use strict';
// away-13: the away entrance (registry.leave) writes leavingAt and a pre-answer
// with a `deletes` list; the user's next prompt (hooks/inject.js -> clearAway)
// deletes leavingAt and keeps the pre-answer. In task-20261119T031644 every
// subagent hard stop after that asked, and three waited 42-78 minutes on a
// permission window nobody saw. A subagent's guard ask under that pre-answer is
// refused and queued; the main thread, where the user is, still asks.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');
const intercepts = require('../lib/intercepts.js');
const { QUEUE_PREFIX, STOP_PREFIX } = require('../lib/guard.js');

const GUARD = path.join(__dirname, '..', 'hooks', 'guard.js');
const MINE = 'aaaaaaaa-0000-4000-8000-0000000000c9';
const OTHER = 'bbbbbbbb-0000-4000-8000-0000000000c9';
const CHILD = { agent_id: 'a1', agent_type: 'fankeel:fankeel-implementer' };

// design, not build: a controlled stage refuses the controller's rm before the
// hard stop is reached, which would hide the main-thread comparison.
function seed(over) {
    const root = tmp('fankeel-guard-away-child-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'design', active: true, started: '2026-11-19T03:16:44.247Z',
        updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
    }, over)) + '\n');
    return root;
}

// The 11-19 sequence: the user leaves, then a prompt clears leavingAt.
function leftThenSpoke(root) {
    assert.equal(registry.leave(root, MINE, { build: 'Recommended' }, null), true);
    registry.clearAway(root, MINE);
    const data = registry.readSession(root, MINE);
    assert.equal(data.leavingAt, undefined);
    assert.ok(registry.preanswerOf(data));
    assert.equal(registry.handedOver(data), false);
}

function guard(root, payload, env) {
    const r = spawnSync(process.execPath, [GUARD], {
        cwd: root, encoding: 'utf8',
        input: JSON.stringify(Object.assign({ session_id: MINE, cwd: root }, payload)),
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }, env || {}),
    });
    assert.equal(r.status, 0);
    const out = r.stdout.trim();
    return out ? JSON.parse(out).hookSpecificOutput : {};
}

const shell = (root, command, extra) => guard(root, Object.assign({ tool_name: 'Bash', tool_input: { command, description: 'drop the old copy' } }, extra));
const stopped = (root) => registry.stoppedOf(registry.readSession(root, MINE));
const rows = (root) => {
    try {
        const dir = intercepts.dirFor(root);
        return fs.readdirSync(dir).flatMap((n) => fs.readFileSync(path.join(dir, n), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)));
    } catch (e) { return []; }
};

test('left, then spoke: a subagent hard stop is denied at once with the queue reason, and queued', () => {
    const root = seed({});
    leftThenSpoke(root);
    const out = shell(root, 'rm -rf src', CHILD);
    assert.equal(out.permissionDecision, 'deny');
    assert.ok(out.permissionDecisionReason.startsWith(QUEUE_PREFIX), out.permissionDecisionReason);
    const [entry] = stopped(root);
    assert.equal(entry.kind, 'delete');
    assert.equal(entry.queued, true);
    assert.equal(entry.why, 'drop the old copy');
    assert.deepEqual(rows(root).map((r) => [r.hook, r.rule, r.decision]), [['guard', 'delete', 'queued']]);
});

test('left, then spoke: the main thread still asks, and its entry is not queued', () => {
    const root = seed({});
    leftThenSpoke(root);
    const out = shell(root, 'rm -rf src');
    assert.equal(out.permissionDecision, 'ask');
    assert.ok(out.permissionDecisionReason.startsWith(STOP_PREFIX), out.permissionDecisionReason);
    assert.equal(stopped(root)[0].queued, undefined);
});

test('a task.js preanswer pre-answer (no deletes list): a subagent hard stop still asks', () => {
    const root = seed({ preanswer: { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 } });
    const out = shell(root, 'rm -rf src', CHILD);
    assert.equal(out.permissionDecision, 'ask');
    assert.equal(stopped(root)[0].queued, undefined);
});

test('leavingAt still set: a subagent hard stop is denied and queued as before', () => {
    const root = seed({});
    assert.equal(registry.leave(root, MINE, { build: 'Recommended' }, null), true);
    const out = shell(root, 'git push origin main', CHILD);
    assert.equal(out.permissionDecision, 'deny');
    assert.ok(out.permissionDecisionReason.startsWith(QUEUE_PREFIX));
    assert.equal(stopped(root)[0].queued, true);
});

test('left, then spoke: a subagent Edit of the profile is denied and queued, not asked', () => {
    const root = seed({});
    leftThenSpoke(root);
    const out = guard(root, Object.assign({ tool_name: 'Edit', tool_input: { file_path: path.join(root, '.fankeel', 'profile.json'), old_string: 'a', new_string: 'b' } }, CHILD));
    assert.equal(out.permissionDecision, 'deny');
    assert.ok(out.permissionDecisionReason.startsWith(QUEUE_PREFIX), out.permissionDecisionReason);
    const [entry] = stopped(root);
    assert.equal(entry.kind, 'rules');
    assert.equal(entry.queued, true);
});

test('left, then spoke: a subagent edit onto a neighbour claim is denied and queued, not asked', () => {
    const root = seed({});
    leftThenSpoke(root);
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', OTHER + '.json'), JSON.stringify({
        task: 'other', stage: 'build', active: true, claims: ['x.txt'], started: new Date().toISOString(), updated: new Date().toISOString(),
    }) + '\n');
    // An empty config dir: liveness cannot be measured, so every active claim blocks (lib/live.js).
    const out = guard(root, Object.assign({ tool_name: 'Edit', tool_input: { file_path: path.join(root, 'x.txt') } }, CHILD), { CLAUDE_CONFIG_DIR: tmp('fankeel-guard-away-child-live-') });
    assert.equal(out.permissionDecision, 'deny');
    assert.ok(out.permissionDecisionReason.startsWith(QUEUE_PREFIX), out.permissionDecisionReason);
    assert.equal(stopped(root)[0].kind, 'claim');
    assert.equal(stopped(root)[0].queued, true);
});
