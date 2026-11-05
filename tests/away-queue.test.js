'use strict';

// docs/03-decisions/2026-11-06-away-queue.md: while the user is away a hard
// stop is refused and queued with the agent's description; while they are
// here it still asks.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');
const { QUEUE_PREFIX } = require('../lib/guard.js');

const GUARD = path.join(__dirname, '..', 'hooks', 'guard.js');
const MINE = 'aaaaaaaa-0000-4000-8000-0000000000b7';
const PRE = { preanswer: { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 } };

function seed(over) {
    // design, not build: a controlled stage refuses the controller's rm before
    // the hard stop is reached, which is another rule's test.
    const root = tmp('fankeel-away-queue-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'design', active: true, started: '2026-09-19T09:30:12.345Z',
        updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
    }, PRE, over)) + '\n');
    return root;
}

function shell(root, command, description) {
    const out = execFileSync(process.execPath, [GUARD], {
        input: JSON.stringify({ session_id: MINE, cwd: root, tool_name: 'Bash', tool_input: { command, description } }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    }).trim();
    return out ? JSON.parse(out).hookSpecificOutput : {};
}

test('away: a hard stop is denied with the queue reason and listed once, with its description and cwd', () => {
    const root = seed({ leavingAt: Date.now() });
    const out = shell(root, 'git push origin main', 'push main to origin');
    assert.equal(out.permissionDecision, 'deny');
    assert.ok(out.permissionDecisionReason.startsWith(QUEUE_PREFIX));
    shell(root, 'git push origin main', 'push main to origin');
    const list = registry.stoppedOf(registry.readSession(root, MINE));
    assert.equal(list.length, 1);
    assert.equal(list[0].kind, 'push');
    assert.equal(list[0].why, 'push main to origin');
    assert.equal(list[0].cwd, root);
    assert.equal(list[0].queued, true);
});

test('here: with a pre-answer and no leavingAt it still asks, and the entry is not marked queued', () => {
    const root = seed({});
    const out = shell(root, 'git push origin main', 'push main');
    assert.equal(out.permissionDecision, 'ask');
    const [entry] = registry.stoppedOf(registry.readSession(root, MINE));
    assert.equal(entry.queued, undefined);
});

test('away: a commit chained to a push goes through the commit scan and still comes out a queued deny', () => {
    const root = seed({ leavingAt: Date.now() });
    const out = shell(root, 'git commit -q -m x && git push origin main', 'commit and push');
    assert.equal(out.permissionDecision, 'deny');
    assert.ok(out.permissionDecisionReason.startsWith(QUEUE_PREFIX));
    assert.equal(registry.stoppedOf(registry.readSession(root, MINE))[0].queued, true);
});

test('away: ordinary work and a free delete pass untouched and queue nothing', () => {
    const root = seed({ leavingAt: Date.now() });
    assert.deepEqual(shell(root, 'git status', 'status'), {});
    assert.deepEqual(shell(root, 'rm -rf .fankeel/tmp/x', 'drop scratch'), {});
    assert.deepEqual(registry.stoppedOf(registry.readSession(root, MINE)), []);
});

function stagedSensitive(root, mode) {
    const run = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' });
    run('init', '-q');
    fs.writeFileSync(path.join(root, '.fankeel', '.gitignore'), 'sessions/\nsensitive.txt\nprofile.json\n');
    fs.writeFileSync(path.join(root, '.fankeel', 'sensitive.txt'), 'ACME\n');
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'sensitive.mode': mode }));
    fs.writeFileSync(path.join(root, 'plan.md'), 'ship it to acme\n');
    run('add', 'plan.md');
}

test('away: a warn-mode scan verdict merges into the queued deny, keeping its warning', () => {
    const root = seed({ leavingAt: Date.now() });
    stagedSensitive(root, 'warn');
    const out = shell(root, 'git commit -m x && git push origin main', 'commit and push');
    assert.equal(out.permissionDecision, 'deny');
    assert.ok(out.permissionDecisionReason.startsWith(QUEUE_PREFIX));
    assert.match(out.additionalContext, /plan\.md:1/);
    assert.equal(registry.stoppedOf(registry.readSession(root, MINE))[0].queued, true);
});

test('away: a blocking scan verdict keeps its own deny and queues nothing', () => {
    const root = seed({ leavingAt: Date.now() });
    stagedSensitive(root, 'block');
    const out = shell(root, 'git commit -m x && git push origin main', 'commit and push');
    assert.equal(out.permissionDecision, 'deny');
    assert.ok(!out.permissionDecisionReason.startsWith(QUEUE_PREFIX));
    assert.match(out.permissionDecisionReason, /sensitive\.mode is block/);
    assert.deepEqual(registry.stoppedOf(registry.readSession(root, MINE)), []);
});
