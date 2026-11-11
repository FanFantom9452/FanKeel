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

// `task.js stage land` from verify on a fresh record holding `data`; `prepare`
// runs on the root before the stage moves.
function land(data, started, prepare) {
    const root = tmp('fankeel-land-queue-stage-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'verify', route: ['plan', 'build', 'verify', 'land'], active: true,
        started: started || '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
    }, data)) + '\n');
    const file = path.join(root, '.fankeel', 'build', 'task-20260919T093012', 'queued.sh');
    if (prepare) prepare(file);
    answerGate(root, ['stage'], SID);
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'task.js'), 'stage', 'land', '--session', SID], {
        cwd: root, encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-land-queue-cfg-') }),
    });
    assert.equal(r.status, 0, r.stderr);
    return { root, out: r.stdout, file };
}

test('stage land writes queued.sh in the task directory and prints each entry', () => {
    const { out, file } = land(DATA);
    assert.match(out, /收工清單/);
    assert.match(out, /git push origin main/);
    assert.ok(fs.existsSync(file));
});

test('stage land with nothing queued and no later note says so and writes no queued.sh', () => {
    const { out, file } = land({ stopped: [], notes: ['hands: later'] });
    assert.match(out, /收工清單：沒有排隊的動作/);
    assert.equal(fs.existsSync(file), false);
});

test('stage land with only queued entries writes no later section', () => {
    const { out, file } = land({ stopped: DATA.stopped, notes: [] });
    assert.match(out, /1\. push · git push origin main/);
    const text = fs.readFileSync(file, 'utf8');
    assert.match(text, /1 command\(s\) queued while you were away/);
    assert.doesNotMatch(text, /晚點親手做/);
});

test('stage land with only later notes does not claim anything was queued', () => {
    const { out, file } = land({ notes: ['later: Task 12 — 在手機上按一次'] });
    assert.match(out, /h1\. Task 12 — 在手機上按一次/);
    const text = fs.readFileSync(file, 'utf8');
    assert.match(text, /^#!\/usr\/bin\/env bash/);
    assert.match(text, /# h1\. Task 12 — 在手機上按一次/);
    assert.doesNotMatch(text, /queued while you were away/);
});

test('stage land on a record with no task directory says the 收工清單 could not be written', () => {
    assert.match(land(DATA, 'not a stamp').out, /收工清單 could not be written \(.*no task directory.*\)/);
});

test('stage land where queued.sh cannot be written says why', () => {
    const { out } = land(DATA, null, (file) => fs.mkdirSync(file, { recursive: true }));
    assert.match(out, /收工清單 could not be written \(.+\)/);
});

// The user types a prompt: hooks/inject.js writes queued.sh and clearAway drops `stopped`.
function typed(root) {
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'inject.js')], {
        input: JSON.stringify({ session_id: SID, cwd: root, prompt: 'I am back' }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: tmp('fankeel-land-queue-cfg-'), FANKEEL_SERVE: 'off' }),
    });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout;
}

test('the user back after land: inject rewrites queued.sh and keeps the later section', () => {
    const { root, file } = land(DATA);
    assert.match(typed(root), /while the user was away, 1 hard-stop/);
    const text = fs.readFileSync(file, 'utf8');
    assert.match(text, /# git push origin main/);
    assert.match(text, /# h1\. Task 12 — 在手機上按一次/);
    assert.equal(text.match(/# git push origin main/g).length, 1);
});

test('an entry queued before the user typed and one after are both on land\'s 收工清單', () => {
    const later = { kind: 'delete', command: 'rm -rf build', at: Date.parse('2026-11-11T04:00:00Z'), queued: true, why: 'clean', cwd: '/w' };
    const { out, file } = land({ stopped: [DATA.stopped[0]], handoverAt: '2026-11-11T02:00:00Z' }, null, (file) => {
        const root = path.resolve(file, '..', '..', '..', '..');
        typed(root);
        const rec = path.join(root, '.fankeel', 'sessions', SID + '.json');
        const d = JSON.parse(fs.readFileSync(rec, 'utf8'));
        assert.equal(d.stopped, undefined);
        d.stopped = [later];
        fs.writeFileSync(rec, JSON.stringify(d) + '\n');
    });
    assert.match(out, /1\. push · git push origin main/);
    assert.match(out, /2\. delete · rm -rf build/);
    assert.doesNotMatch(out, /沒有排隊的動作/);
    const text = fs.readFileSync(file, 'utf8');
    assert.match(text, /2 command\(s\) queued/);
    assert.match(text, /# git push origin main/);
    assert.match(text, /# cd "\/w" && rm -rf build/);
});

test('land with nothing in stopped still lists what queued.sh already holds', () => {
    const { out, file } = land({ stopped: [] }, null, (file) => {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, require('../lib/queued.js').queuedScript([DATA.stopped[0]], () => null));
    });
    assert.match(out, /1\. push · git push origin main/);
    assert.doesNotMatch(out, /沒有排隊的動作/);
    assert.match(fs.readFileSync(file, 'utf8'), /# git push origin main/);
});

// fix-close2: a multi-line Bash description put a live line into queued.sh and
// cut the entry's cwd and command off on the read-back.
test('a queued entry whose why spans lines survives the user typing and land', () => {
    const entry = { kind: 'push', command: 'git push origin main', at: Date.parse('2026-11-11T03:00:00Z'), queued: true, why: 'push the fix\nrm -rf build', cwd: '/w' };
    const { out, file } = land({ stopped: [entry], handoverAt: '2026-11-11T02:00:00Z' }, null, (file) => {
        typed(path.resolve(file, '..', '..', '..', '..'));
    });
    assert.match(out, /1\. push · git push origin main/);
    const text = fs.readFileSync(file, 'utf8');
    assert.match(text, /# cd "\/w" && git push origin main/);
    assert.deepEqual(text.split('\n').filter((l) => l && !l.startsWith('#')), []);
});
