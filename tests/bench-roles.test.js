'use strict';
// test-19: the shape checks every bench role shares, in a file of their own
// (were in tests/bench-projects.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const bench = require('../lib/bench.js');
const { ROOT, ROLES } = require('./bench-judge.js');

const roles = fs.existsSync(ROLES) ? fs.readdirSync(ROLES).filter((n) => fs.existsSync(path.join(ROLES, n, 'role.json'))).sort() : [];

test('the four roles each name a plugin agent in role.json', () => {
    assert.deepEqual(roles, ['implementer', 'mover', 'mutator', 'reader']);
    for (const r of roles) {
        const conf = JSON.parse(fs.readFileSync(path.join(ROLES, r, 'role.json'), 'utf8'));
        assert.equal(conf.agent, 'fankeel-' + r);
        assert.ok(fs.existsSync(path.join(ROOT, 'agents', conf.agent + '.md')), r + ' names ' + conf.agent);
    }
});

test('every role holds twelve items, four in each tier, and nothing beside items/ but a role.json naming only its agent', () => {
    for (const r of roles) {
        const tiers = bench.roleItems(path.join(ROLES, r)).map((i) => i.tier);
        assert.deepEqual(bench.TIERS.map((t) => tiers.filter((x) => x === t).length), [4, 4, 4], r);
        assert.deepEqual(fs.readdirSync(path.join(ROLES, r)).sort(), ['items', 'role.json'], r);
        assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(path.join(ROLES, r, 'role.json'), 'utf8'))), ['agent'], r);
    }
});

test('role --dry on each real role prints twenty-four runs at one round', () => {
    for (const r of roles) {
        const out = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'bench.js'), 'role', r, '--runs', '1', '--dry'], { encoding: 'utf8' });
        assert.equal(out.status, 0, out.stderr);
        assert.equal(out.stdout.trim().split(/\r?\n/).length, 24, r);
    }
});
