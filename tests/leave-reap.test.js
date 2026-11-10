'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');

const LEAVE = path.join(__dirname, '..', 'hooks', 'leave.js');

test('SessionEnd ends a process carrying the render marker', async () => {
    const root = tmp('fankeel-leavereap-');
    // A node process stands in for a leaked browser: FANKEEL_REAP_NAMES widens
    // the name filter to node, FANKEEL_REAP_MIN 0 drops the age floor.
    const fake = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)', '--', '--user-data-dir=' + path.join(root, 'fankeel-render-leave1')], { stdio: 'ignore' });
    await new Promise((r) => setTimeout(r, 500));
    const nodeName = process.platform === 'win32' ? 'node.exe' : 'node';
    const r = spawnSync(process.execPath, [LEAVE], {
        input: JSON.stringify({ session_id: 'leave-reap-test', cwd: root }), encoding: 'utf8', timeout: 60000,
        env: Object.assign({}, process.env, { FANKEEL_REAP_NAMES: nodeName, FANKEEL_REAP_MIN: '0', CLAUDE_CONFIG_DIR: root }),
    });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, '');
    const gone = await new Promise((res) => {
        if (fake.exitCode !== null || fake.signalCode !== null) return res(true);
        fake.once('exit', () => res(true));
        setTimeout(() => res(false), 5000);
    });
    if (!gone) fake.kill();
    assert.equal(gone, true);
});

test('SessionEnd leaves a marked process younger than the 15-minute floor', async () => {
    const root = tmp('fankeel-leavereap-');
    const fake = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)', '--', '--user-data-dir=' + path.join(root, 'fankeel-render-leave2')], { stdio: 'ignore' });
    await new Promise((r) => setTimeout(r, 500));
    const nodeName = process.platform === 'win32' ? 'node.exe' : 'node';
    const env = Object.assign({}, process.env, { FANKEEL_REAP_NAMES: nodeName, CLAUDE_CONFIG_DIR: root });
    delete env.FANKEEL_REAP_MIN;
    const r = spawnSync(process.execPath, [LEAVE], { input: JSON.stringify({ session_id: 'leave-reap-test-2', cwd: root }), encoding: 'utf8', timeout: 60000, env });
    assert.equal(r.status, 0, r.stderr);
    const alive = fake.exitCode === null && fake.signalCode === null;
    fake.kill();
    assert.equal(alive, true);
});

// Judgement 2026-11-10-agent-write-path-rules, step C.
test('SessionEnd removes this session\'s .fankeel/tmp/<id8>/ and no other', () => {
    const fs = require('node:fs');
    const root = tmp('fankeel-leavetmp-');
    const base = path.join(root, '.fankeel', 'tmp');
    fs.mkdirSync(path.join(base, 'aaaaaaaa'), { recursive: true });
    fs.writeFileSync(path.join(base, 'aaaaaaaa', 'probe.js'), 'x');
    fs.mkdirSync(path.join(base, 'bbbbbbbb'), { recursive: true });
    const r = spawnSync(process.execPath, [LEAVE], {
        input: JSON.stringify({ session_id: 'aaaaaaaa-0000-4000-8000-000000000001', cwd: root }), encoding: 'utf8', timeout: 60000,
        env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: root, CLAUDE_PROJECT_DIR: root }),
    });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(fs.readdirSync(base), ['bbbbbbbb']);
});
