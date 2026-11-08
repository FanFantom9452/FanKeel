'use strict';
// station-82: the card's writer declares its directory ignored, as map.js and station.js do for theirs.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const registry = require('../lib/registry.js');
const taskcard = require('../lib/taskcard.js');
const tmp = require('./tmp.js');

const A = 'aaaaaaaa-1111-4111-8111-111111111111';
const AT = '2026-11-06T12:00:00.000Z';

test('persist adds cards/ to .fankeel/.gitignore and keeps a line added by hand', () => {
    const root = tmp('fankeel-card-ignore-');
    registry.ensureLayout(root);
    const ignore = path.join(root, '.fankeel', '.gitignore');
    fs.appendFileSync(ignore, 'mine/\n');
    registry.writeSession(root, A, { task: 't', stage: 'land', route: ['land'], active: false, claims: [], started: AT, updated: AT, record: { at: AT, file: 'r.md', anchor: 'a', fields: {} } });
    assert.equal(taskcard.persist(root, A, () => ''), true);
    const lines = fs.readFileSync(ignore, 'utf8').split(/\r?\n/).filter(Boolean);
    assert.ok(lines.includes('cards/'), lines.join(','));
    assert.ok(lines.includes('mine/'), lines.join(','));
    assert.equal(lines.filter((l) => l === 'cards/').length, 1);
    assert.ok(fs.existsSync(path.join(root, '.fankeel', 'cards', A + '.json')));
});
