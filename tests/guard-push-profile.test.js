'use strict';

// profile-6 (docs/90-agent/todo/profile-6.md): the user ruled on 2026-11-18 that
// the profile comes first. With land.push true, a task at land runs its own bare
// `git push` (this branch to its upstream) after the handover; with land.push
// false or unset every push stays queued, and any push naming a remote, a branch
// or a flag stays queued whatever the profile says.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { landAllows, preanswerHit, preanswerStop, HANDOVER_PREFIX } = require('../lib/guard.js');

const GUARD = path.join(__dirname, '..', 'hooks', 'guard.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const PRE = { answers: { verify: 'Land' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 };
const LAND = { stage: 'land', handoverAt: '2026-11-18T00:00:00.000Z', preanswer: PRE };
const at = (over) => Object.assign({}, LAND, over);
const push = (p, integration = 'merge') => ({ values: { 'land.integration': integration, 'land.push': p }, sessionId: MINE });

test('landAllows answers push only at land, and only when land.push is true', () => {
    for (const p of [true, 'true']) {
        assert.equal(landAllows('push', LAND, push(p)).length, 1, String(p));
        assert.equal(landAllows('push', LAND, push(p, 'pr')).length, 1, 'pr ' + String(p));
    }
    for (const p of [false, 'false', undefined]) assert.deepEqual(landAllows('push', LAND, push(p)), [], String(p));
    assert.deepEqual(landAllows('push', at({ stage: 'verify' }), push(true)), []);
    assert.deepEqual(landAllows('push', LAND, { values: null, sessionId: MINE }), []);
    assert.deepEqual(landAllows('push', LAND, undefined), []);
});

test('with land.push true at land, the bare git push runs after the handover', () => {
    for (const c of ['git push', 'git.exe push', 'git push  ']) {
        assert.equal(preanswerHit(LAND, c, undefined, null, push(true)), null, c);
    }
});

test('a push naming a remote, a branch or a flag, or chained to another, stays queued', () => {
    for (const c of ['git push origin main', 'git push gitea main', 'git push --force', 'git push -f', 'git push --no-verify',
        'git push -u origin fk/aaaaaaaa', 'git push --all', 'git push --mirror', 'git push --tags', 'git push && git push gitea main',
        'git -C .fankeel/worktrees/aaaaaaaa push', 'git -C $(id) push', 'git -C `id` push']) {
        assert.equal(preanswerHit(LAND, c, undefined, null, push(true)), 'push', c);
    }
});

test('with land.push false or unset, or off land, the bare push stays queued', () => {
    for (const p of [false, 'false', undefined]) {
        assert.equal(preanswerHit(LAND, 'git push', undefined, null, push(p)), 'push', String(p));
    }
    assert.equal(preanswerHit(at({ stage: 'verify' }), 'git push', undefined, null, push(true)), 'push');
    assert.equal(preanswerHit(LAND, 'git push'), 'push');
    assert.equal(preanswerHit(LAND, 'git push', undefined, ['stop push git push'], push(true)), 'push');
});

test('the push deny names which of the three values stopped it', () => {
    const why = (p, c = 'git push origin main') => preanswerStop(LAND, c, undefined, null, push(p));
    const yes = why(true);
    assert.ok(yes.startsWith(HANDOVER_PREFIX), yes);
    assert.match(yes, /Stopped by the handover: land\.push is true/);
    assert.match(yes, /bare `git push`/);
    assert.match(why(undefined, 'git push'), /Stopped by the handover: land\.push is not set/);
    assert.match(why(false, 'git push'), /Stopped by the profile: land\.push is false/);
});

function landRoot(profile) {
    const root = tmp('fankeel-guard-push-profile-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify(Object.assign({
        task: 't', active: true, started: '2026-09-19T09:30:12.345Z',
        updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
    }, LAND)) + '\n');
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify(profile));
    return root;
}

function decision(root, command) {
    const out = execFileSync(process.execPath, [GUARD], {
        input: JSON.stringify({ session_id: MINE, cwd: root, tool_name: 'Bash', tool_input: { command } }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    }).trim();
    return ((out ? JSON.parse(out) : {}).hookSpecificOutput || {}).permissionDecision;
}

test('through the hook, the profile decides whether land\'s git push runs after the handover', () => {
    const yes = landRoot({ 'land.integration': 'merge', 'land.push': true });
    assert.notEqual(decision(yes, 'git push'), 'deny');
    assert.notEqual(decision(yes, 'git push'), 'ask');
    assert.equal(decision(yes, 'git push origin main'), 'deny');
    const no = landRoot({ 'land.integration': 'merge', 'land.push': false });
    assert.equal(decision(no, 'git push'), 'deny');
    const unset = landRoot({ 'land.integration': 'merge' });
    assert.equal(decision(unset, 'git push'), 'deny');
});
