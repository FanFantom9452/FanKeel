'use strict';

// docs-1: the four generated pipeline diagrams, each against its snapshot
// under tests/fixtures/flows/. A change to CLASSES, the plugin manifest's
// hooks, agentsFor or gateErrors changes a snapshot on purpose: regenerate it
// with `node -e` over flow(name) and read the diff before committing it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { FULL_ROUTE } = require('../lib/stages.js');
const { stageGate, gateErrors } = require('../lib/stagegate.js');
const { FLOW_NAMES, flow, drill, gateKeys } = require('../lib/flows.js');

const FIX = path.join(__dirname, 'fixtures', 'flows');
const snap = (name) => fs.readFileSync(path.join(FIX, name + '.mmd'), 'utf8').replace(/\r\n/g, '\n').replace(/\n$/, '');

test('FLOW_NAMES is the four diagrams, in the order the docs place them', () => {
    assert.deepEqual(FLOW_NAMES, ['route', 'hooks', 'agents', 'gate']);
});

for (const name of FLOW_NAMES) {
    test('flow(' + name + ') matches its snapshot', () => {
        const out = flow(name);
        assert.equal(out.split('\n')[0], '%% flow:' + name);
        assert.equal(out, snap(name));
    });
}

test('drill(stage) opens one stage: its dispatch hooks, its agents, its gate hooks', () => {
    for (const stage of FULL_ROUTE) {
        const out = drill(stage);
        assert.equal(out.split('\n')[0], '%% flow:drill:' + stage);
        assert.match(out, /SubagentStart · brief\.js/);
        assert.match(out, /PreToolUse · gate\.js/);
        assert.match(out, /fankeel-reader · sonnet/);
    }
    assert.equal(drill('build'), snap('drill-build'));
    assert.match(drill('build'), /fankeel-implementer/);
    assert.doesNotMatch(drill('survey'), /fankeel-implementer/);
    assert.equal(drill(' Build '), drill('build'));
});

test('an unknown flow or stage throws rather than drawing nothing', () => {
    assert.throws(() => flow('nope'), /unknown flow "nope"/);
    assert.throws(() => drill('nope'), /unknown stage "nope"/);
});

test('gateKeys throws when gateErrors drops a check the gate diagram draws', () => {
    const errors = gateErrors.toString().replace('unreturned(file)', 'stillOut(file)');
    assert.throws(() => gateKeys(errors, stageGate.toString()), /no longer contains `unreturned\(file\)`/);
});

test('gateKeys throws when stageGate no longer passes readGate an options object', () => {
    assert.deepEqual(gateKeys(gateErrors.toString(), stageGate.toString()), ['pause', 'plain', 'floor', 'ids', 'patrol']);
    const bare = stageGate.toString().replace(/\{\s*pause:[^}]*\}/, 'opts');
    assert.throws(() => gateKeys(gateErrors.toString(), bare), /stageGate options not found/);
});
