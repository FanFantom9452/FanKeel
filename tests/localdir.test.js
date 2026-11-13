'use strict';
// lib/localdir.js: where fankeel keeps what belongs to this machine and no
// project (docs/90-agent/plans/2026-11-14-browser-recorder-design.md §3).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const profile = require('../lib/profile.js');
const { localDir, localWhere } = require('../lib/localdir.js');
const tmp = require('./tmp.js');

test('with no local.dir the place is <config dir>/fankeel, named as coming from the config dir', () => {
    const cfg = tmp('fankeel-localdir-cfg-');
    assert.deepEqual(localWhere({ CLAUDE_CONFIG_DIR: cfg }), { dir: path.join(cfg, 'fankeel'), from: 'config' });
});

test('local.dir in the machine profile moves the place, and localDir joins under it', () => {
    const cfg = tmp('fankeel-localdir-cfg-');
    const elsewhere = tmp('fankeel-localdir-to-');
    assert.equal(profile.write(profile.machineFile(cfg), 'local.dir', elsewhere).ok, true);
    assert.deepEqual(localWhere({ CLAUDE_CONFIG_DIR: cfg }), { dir: elsewhere, from: 'local.dir' });
    const saved = process.env.CLAUDE_CONFIG_DIR;
    process.env.CLAUDE_CONFIG_DIR = cfg;
    try {
        assert.equal(localDir('browsers'), path.join(elsewhere, 'browsers'));
    } finally {
        if (saved === undefined) delete process.env.CLAUDE_CONFIG_DIR; else process.env.CLAUDE_CONFIG_DIR = saved;
    }
});

test('a project profile cannot set local.dir, and one written there by hand is not read', () => {
    const cfg = tmp('fankeel-localdir-cfg-');
    const proj = tmp('fankeel-localdir-proj-');
    const res = profile.write(profile.projectFile(proj), 'local.dir', 'D:/x');
    assert.equal(res.ok, false);
    assert.match(res.reason, /machine-wide/);
    fs.mkdirSync(path.dirname(profile.projectFile(proj)), { recursive: true });
    fs.writeFileSync(profile.projectFile(proj), JSON.stringify({ 'local.dir': 'D:/x' }));
    assert.equal(profile.read(proj, cfg).values['local.dir'], undefined);
});

test('local.dir takes one absolute directory and refuses the rest', () => {
    assert.deepEqual(profile.parseValue('local.dir', ' D:/fankeel-local '), { value: 'D:/fankeel-local' });
    assert.deepEqual(profile.parseValue('local.dir', '/home/me/fk'), { value: '/home/me/fk' });
    for (const raw of ['', 'relative', 'C:/a;D:/b', 'C:/a\nb']) {
        assert.ok(profile.parseValue('local.dir', raw).error, JSON.stringify(raw));
    }
});

test('local.dir is free text, off the wizard, unset by default, with a row in the guide', () => {
    const spec = profile.KEYS['local.dir'];
    assert.ok(spec && spec.free && spec.desc && !spec.desc.includes('\n'));
    assert.equal(spec.builtin, null);
    assert.equal(Object.prototype.hasOwnProperty.call(profile.WIZARD_KEYS, 'local.dir'), false);
    const page = fs.readFileSync(path.join(__dirname, '..', 'docs', '01-guide', 'profile.md'), 'utf8');
    assert.ok(page.includes('| `local.dir` |'), 'no row on docs/01-guide/profile.md');
});
