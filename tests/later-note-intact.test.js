'use strict';

// later-trunc-1: Trovara's queued.sh line 19 and its session file both ended
// at "stash@{". Reproduced here: a short note holding stash@{0} and {{x}}
// was always whole — the brace is not the cause — and a long one was cut at
// MAX_LATER_LEN (120), which is where "stash@{" happened to fall.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const registry = require('../lib/registry.js');
const { writeLandList } = require('../lib/queued.js');
const tmp = require('./tmp.js');

const SID = 'aaaaaaaa-0000-4000-8000-0000000000b3';
const SHORT = 'git stash pop stash@{0}，範本 {{x}} 原樣';
const LONG = 'Task 1 step 3 — ' + '被 guard 擋的 rm -rf build/out 要親手做；'.repeat(4)
    + 'Task 2 TLCA 註解批 ruff E501 紅，改動收在 stash@{0}，回來跑 git stash pop stash@{0} 再修；範本 {{x}} 原樣。';

function fresh() {
    const root = tmp('fankeel-later-intact-');
    registry.writeSession(root, SID, {
        task: 'later intact', route: ['plan', 'build', 'verify', 'land'], stage: 'land', active: true,
        started: '2026-11-17T00:00:00.000Z', updated: new Date().toISOString(),
    });
    return root;
}

function landed(root) {
    const file = path.join(root, 'queued.sh');
    writeLandList(file, registry.readSession(root, SID), () => null);
    return fs.readFileSync(file, 'utf8');
}

test('a short later note with stash@{0} and {{x}} stays whole in the session file and queued.sh', () => {
    const root = fresh();
    assert.equal(registry.addNote(root, SID, 'later: ' + SHORT), true);
    assert.deepEqual(registry.laterOf(registry.readSession(root, SID)), [SHORT]);
    assert.ok(landed(root).includes('# h1. ' + SHORT + '\n'));
});

test('a Trovara-length later note holding stash@{0} and {{x}} past column 120 stays whole', () => {
    assert.ok(LONG.indexOf('stash@{') > 120, 'the note reproduces the cut only if stash@{ is past 120');
    assert.ok(LONG.length < registry.MAX_LATER_LEN);
    const root = fresh();
    assert.equal(registry.addNote(root, SID, 'later: ' + LONG), true);
    const data = registry.readSession(root, SID);
    assert.deepEqual(data.later, [LONG], 'the session file holds the whole note');
    assert.deepEqual(registry.laterOf(data), [LONG]);
    assert.ok(landed(root).includes('# h1. ' + LONG + '\n'));
});

test('a later note over the cap ends in … so the cut can be seen', () => {
    const root = fresh();
    assert.equal(registry.addNote(root, SID, 'later: ' + 'y'.repeat(registry.MAX_LATER_LEN + 50)), true);
    const [kept] = registry.laterOf(registry.readSession(root, SID));
    assert.equal(kept.length, registry.MAX_LATER_LEN);
    assert.ok(kept.endsWith('…'));
});
