'use strict';

// docs/90-agent/plans/2026-11-11-plan-handover-design.md §3: the 收工清單 is
// written as queued.sh when the task enters land, and land's report lists it.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { answerGate } = require('./gate-answered.js');
const { landList, writeLandList, landLines } = require('../lib/queued.js');

const SID = 'aaaaaaaa-0000-4000-8000-000000000001';
const DATA = {
    stopped: [{ kind: 'push', command: 'git push origin main', at: Date.parse('2026-11-11T03:00:00Z'), queued: true, why: 'push' }, { kind: 'delete', command: 'rm x', at: 1 }],
    notes: ['later: Task 12 — 在手機上按一次', 'hands: later'],
};

test('landList takes the queued entries and the later notes', () => {
    const l = landList(DATA);
    assert.equal(l.queued.length, 1);
    assert.deepEqual(l.later, ['Task 12 — 在手機上按一次']);
});

test('writeLandList writes both into one script, or nothing when both are empty', () => {
    const file = path.join(tmp('fankeel-land-queue-'), 'queued.sh');
    const list = writeLandList(file, DATA, () => null);
    const text = fs.readFileSync(file, 'utf8');
    assert.match(text, /# git push origin main/);
    assert.match(text, /在手機上按一次/);
    assert.match(landLines(file, list), /收工清單/);
    const none = path.join(tmp('fankeel-land-queue-none-'), 'queued.sh');
    assert.equal(writeLandList(none, { stopped: [], notes: [] }, () => null), null);
    assert.equal(fs.existsSync(none), false);
});

test('stage land writes queued.sh in the task directory and prints each entry', () => {
    const root = tmp('fankeel-land-queue-stage-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'verify', route: ['plan', 'build', 'verify', 'land'], active: true,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
    }, DATA)) + '\n');
    answerGate(root, ['stage'], SID);
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'task.js'), 'stage', 'land', '--session', SID], {
        cwd: root, encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-land-queue-cfg-') }),
    });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /收工清單/);
    assert.match(r.stdout, /git push origin main/);
    assert.ok(fs.existsSync(path.join(root, '.fankeel', 'build', 'task-20260919T093012', 'queued.sh')));
});
