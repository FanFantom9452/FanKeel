'use strict';
// station-80: a git call that failed is not "no merge"; it leaves no card file, one log line, and is tried again.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const SID = 'dddddddd-4444-4444-8444-444444444444';

function entry(root) {
    registry.ensureLayout(root);
    registry.writeSession(root, SID, { task: 't', route: [], active: false, claims: [], started: new Date().toISOString(), updated: new Date().toISOString(),
        record: { at: new Date().toISOString(), file: 'f', anchor: 'a' } });
    return registry.readSession(root, SID);
}
function repo(root) {
    const git = (...a) => cp.execFileSync('git', ['-C', root, ...a], { encoding: 'utf8' });
    git('init', '-q', '-b', 'main');
    git('-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-q', '--allow-empty', '-m', 'base');
}
const fileOf = (root) => path.join(root, '.fankeel', 'cards', SID + '.json');
const fresh = () => { delete require.cache[require.resolve('../lib/taskcard.js')]; const { persist, cardFor, settled } = require('../lib/taskcard.js'); return { persist, cardFor, settled }; };

test('persist: a failed git leaves no card and one log line; the next try with git working leaves the right card', () => {
    const root = tmp('fankeel-retry-persist-');
    repo(root);
    entry(root);
    const tc = fresh();
    assert.equal(tc.persist(root, SID, () => null), false);
    assert.equal(fs.existsSync(fileOf(root)), false);
    const log = fs.readFileSync(path.join(root, '.fankeel', 'cards', 'failed.log'), 'utf8').trim().split('\n');
    assert.equal(log.length, 1);
    assert.match(log[0], new RegExp(SID));
    assert.match(log[0], /log -1/);
    assert.equal(tc.persist(root, SID), true);
    assert.equal(JSON.parse(fs.readFileSync(fileOf(root), 'utf8')).card.task, 't');
});

test('persist: a task that really has no merge and no branch is cached', () => {
    const root = tmp('fankeel-retry-nomerge-');
    repo(root);
    entry(root);
    const tc = fresh();
    assert.equal(tc.persist(root, SID), true);
    const got = JSON.parse(fs.readFileSync(fileOf(root), 'utf8')).card;
    assert.equal(got.merge, null);
    assert.equal(got.leftover.branch, false);
    assert.equal(fs.existsSync(path.join(root, '.fankeel', 'cards', 'failed.log')), false);
});

test('cardFor: git fails the first time and works the second, the second ask reads the right card', async () => {
    process.env.FANKEEL_CARD_RETRY_MS = '0';
    try {
        const root = tmp('fankeel-retry-cardfor-');
        const data = entry(root);
        const tc = fresh();
        assert.equal(tc.cardFor(root, SID, data), null);
        await tc.settled();
        assert.equal(fs.existsSync(fileOf(root)), false);
        repo(root);
        assert.equal(tc.cardFor(root, SID, data), null);
        await tc.settled();
        assert.equal(tc.cardFor(root, SID, data).task, 't');
    } finally { delete process.env.FANKEEL_CARD_RETRY_MS; }
});

test('cardFor: after a failed child it waits out the back-off before starting another', async () => {
    const spawn = cp.spawn;
    let spawned = 0;
    cp.spawn = (...a) => { spawned++; return spawn(...a); };
    try {
        const root = tmp('fankeel-retry-backoff-');
        const data = entry(root);
        const tc = fresh();
        assert.equal(tc.cardFor(root, SID, data), null);
        await tc.settled();
        assert.equal(spawned, 1);
        assert.equal(tc.cardFor(root, SID, data), null);
        assert.equal(spawned, 1);
    } finally { cp.spawn = spawn; fresh(); }
});
