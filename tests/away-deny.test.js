'use strict';
// away-16 (judgement docs/90-agent/judgements/2026-11-26-away-deny-instead-of-prompting.md, pick D):
// while this session is away, a permission prompt Claude Code itself would show is denied
// without interrupting and queued for the 收工清單; once the user has spoken it is the user's again.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');
const intercepts = require('../lib/intercepts.js');
const { QUEUE_PREFIX, HANDOVER_PREFIX } = require('../lib/guard.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'away-deny.js');
const MINE = 'aaaaaaaa-0000-4000-8000-0000000000d7';
const CHILD = { agent_id: 'a1', agent_type: 'general-purpose' };
const FETCH = { tool_name: 'WebFetch', tool_input: { url: 'https://example.com', prompt: 'title' } };

function seed(over) {
    const root = tmp('fankeel-away-deny-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'build', active: true, started: '2026-11-28T03:00:00.000Z',
        updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
    }, over)) + '\n');
    return root;
}

function hook(root, extra) {
    const r = spawnSync(process.execPath, [HOOK], {
        cwd: root, encoding: 'utf8',
        input: JSON.stringify(Object.assign({ session_id: MINE, cwd: root, hook_event_name: 'PermissionRequest' }, FETCH, extra)),
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    });
    assert.equal(r.status, 0, r.stderr);
    const out = r.stdout.trim();
    return out ? JSON.parse(out).hookSpecificOutput : null;
}

const stopped = (root) => registry.stoppedOf(registry.readSession(root, MINE));
const rows = (root) => {
    try {
        const dir = intercepts.dirFor(root);
        return fs.readdirSync(dir).flatMap((n) => fs.readFileSync(path.join(dir, n), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)));
    } catch (e) { return []; }
};
const spoke = (root) => registry.update(root, MINE, (d) => { d.spokeAt = Date.now() + 1000; return true; });

test('away: the prompt is denied without interrupt, queued, and logged', () => {
    const root = seed({});
    assert.equal(registry.leave(root, MINE, { build: 'Recommended' }, null), true);
    const out = hook(root);
    assert.equal(out.hookEventName, 'PermissionRequest');
    assert.equal(out.decision.behavior, 'deny');
    assert.notEqual(out.decision.interrupt, true);
    assert.ok(out.decision.message.startsWith(QUEUE_PREFIX), out.decision.message);
    assert.match(out.decision.message, /WebFetch https:\/\/example\.com/);
    const [entry] = stopped(root);
    assert.equal(entry.kind, 'permission');
    assert.equal(entry.queued, true);
    assert.deepEqual(rows(root).map((r) => [r.hook, r.rule, r.decision]), [['away-deny', 'permission', 'queued']]);
});

test('away, then the user spoke: the main thread is asked as usual, a subagent is still denied', () => {
    const root = seed({});
    registry.leave(root, MINE, { build: 'Recommended' }, null);
    registry.clearAway(root, MINE);
    spoke(root);
    assert.equal(hook(root), null);
    const child = hook(root, CHILD);
    assert.equal(child.decision.behavior, 'deny');
    assert.ok(child.decision.message.startsWith(QUEUE_PREFIX), child.decision.message);
});

test('after task.js down a subagent is asked as usual too', () => {
    const root = seed({});
    registry.leave(root, MINE, { build: 'Recommended' }, null);
    registry.clearAway(root, MINE);
    // task.js down (scripts/task.js:1769-1774): active false, and every away field deleted
    registry.update(root, MINE, (d) => {
        d.active = false;
        delete d.preanswer; delete d.stopped; delete d.leavingAt; delete d.awayAt; delete d.handoverAt; delete d.gateAnswered;
        return true;
    });
    assert.equal(hook(root, CHILD), null);
    assert.equal(hook(root), null);
    // a record that is stood down but still carries its pre-answer is not away either
    const kept = seed({});
    registry.leave(kept, MINE, { build: 'Recommended' }, null);
    registry.clearAway(kept, MINE);
    registry.update(kept, MINE, (d) => { d.active = false; return true; });
    assert.equal(hook(kept, CHILD), null);
});

test('present: a session that never left is asked as usual, main thread and subagent', () => {
    const root = seed({});
    assert.equal(hook(root), null);
    assert.equal(hook(root, CHILD), null);
    assert.deepEqual(stopped(root), []);
    assert.deepEqual(rows(root), []);
});

test('handover: denied until the user speaks; after that the main thread is asked, a subagent is not', () => {
    const root = seed({});
    assert.equal(registry.handover(root, MINE, { build: 'Recommended' }, null, []), true);
    const before = hook(root);
    assert.equal(before.decision.behavior, 'deny');
    assert.ok(before.decision.message.startsWith(HANDOVER_PREFIX), before.decision.message);
    spoke(root);
    assert.equal(hook(root), null);
    assert.equal(hook(root, CHILD).decision.behavior, 'deny');
});

test('a task.js preanswer pre-answer (no deletes list) is not away: a subagent is asked', () => {
    const root = seed({ preanswer: { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 } });
    assert.equal(hook(root, CHILD), null);
    assert.equal(hook(root), null);
});

test('a record that cannot be read: nothing is printed, the prompt is shown', () => {
    const root = seed({});
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), '{not json');
    assert.equal(hook(root), null);
    const r = spawnSync(process.execPath, [HOOK], { cwd: root, encoding: 'utf8', input: 'garbage' });
    assert.equal(r.status, 0);
    assert.equal(r.stdout.trim(), '');
});

test('docs/90-agent/reference/away-stops.md: the cc row names the hook and why the setting is not used', () => {
    const text = fs.readFileSync(path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'away-stops.md'), 'utf8').replace(/\r\n/g, '\n');
    const row = text.split('\n').filter((l) => l.startsWith('| cc |'));
    assert.equal(row.length, 1, 'one cc row');
    assert.match(row[0], /PermissionRequest hook 回 deny/);
    assert.match(row[0], /denyInsteadOfPrompting/);
    assert.match(row[0], /AskUserQuestion/);
    const unresolved = text.slice(text.indexOf('## 未解'));
    assert.ok(/PermissionRequest hook 在 Desktop 主 session 與子 agent 會不會觸發/.test(unresolved) || /Desktop 實測/.test(row[0]),
        'either the gap is still listed or the row carries the Desktop result');
});

function hookRaw(root, preload) {
    const pre = path.join(tmp('fankeel-away-pre-'), 'pre.js');
    fs.writeFileSync(pre, 'const r = require(' + JSON.stringify(path.join(__dirname, '..', 'lib', 'registry.js')) + ');\n' + preload + '\n');
    return spawnSync(process.execPath, [HOOK], {
        cwd: root, encoding: 'utf8',
        input: JSON.stringify(Object.assign({ session_id: MINE, cwd: root, hook_event_name: 'PermissionRequest' }, FETCH)),
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, NODE_OPTIONS: '--require ' + JSON.stringify(pre.replace(/\\/g, '/')) }),
    });
}

test('a record read that throws: the prompt is shown and stderr says why', () => {
    const root = seed({});
    registry.leave(root, MINE, { build: 'Recommended' }, null);
    const r = hookRaw(root, "r.readSession = () => { throw new Error('boom-read'); };");
    assert.equal(r.status, 0);
    assert.equal(r.stdout.trim(), '');
    assert.match(r.stderr, /fankeel away-deny: session record not read.*boom-read/);
});

test('a queue write that fails: the deny still goes out and stderr says it was not queued', () => {
    const root = seed({});
    registry.leave(root, MINE, { build: 'Recommended' }, null);
    const r = hookRaw(root, 'r.setStopped = () => false;');
    assert.equal(r.status, 0);
    assert.equal(JSON.parse(r.stdout).hookSpecificOutput.decision.behavior, 'deny');
    assert.match(r.stderr, /fankeel away-deny: denied, but not queued/);
});
