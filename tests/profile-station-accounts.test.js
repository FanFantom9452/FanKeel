'use strict';
// lib/profile.js: station.accounts, the names 花費's 總覽 shows for each
// account (docs/90-agent/plans/2026-11-04-token-composition-design.md §7),
// keyed by lib/quota.js resetKey and written by the page with scope=machine.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const profile = require('../lib/profile.js');
const tmp = require('./tmp.js');

test('station.accounts takes <weekday> HH:MM=name pairs and keeps them as one normalized string', () => {
    assert.deepEqual(profile.parseValue('station.accounts', ' 4 12:00 = 工作帳號 ; 5 03:00=個人 '), { value: '4 12:00=工作帳號;5 03:00=個人' });
    assert.deepEqual(profile.parseValue('station.accounts', '4 12:00=a;4 12:00=b'), { value: '4 12:00=b' }, 'the later name for one key wins');
    assert.deepEqual(profile.parseValue('station.accounts', '4 12:00=' + 'a'.repeat(24)), { value: '4 12:00=' + 'a'.repeat(24) }, 'a 24-character name is the longest kept');
    assert.deepEqual(profile.parseValue('station.accounts', '4 12:00=' + '帳'.repeat(24)), { value: '4 12:00=' + '帳'.repeat(24) }, 'a name is counted in characters, not UTF-16 units');
    assert.deepEqual(profile.parseValue('station.accounts', '4 12:00=' + '😀'.repeat(24)), { value: '4 12:00=' + '😀'.repeat(24) }, 'an astral character counts once');
});

test('station.accounts refuses a bad key, an empty or long name and more than twenty pairs', () => {
    const many = Array.from({ length: 21 }, (_, i) => '1 ' + String(i).padStart(2, '0') + ':00=n').join(';');
    for (const raw of ['', 'x=1', '7 12:00=a', '4 1200=a', '4 12:00=', '4 12:00=' + 'a'.repeat(25), '4 12:00=a=b', '4 12:00=a\nb', '4 12:00=a\rb', '=a', many]) {
        const got = profile.parseValue('station.accounts', raw);
        assert.ok(got.error && got.error.startsWith('station.accounts is up to 20'), JSON.stringify(raw));
    }
});

test('a name written to the machine profile survives a fresh read, as a reload does', () => {
    const cfg = tmp('fankeel-accounts-cfg-');
    const res = profile.write(profile.machineFile(cfg), 'station.accounts', '4 12:00=工作帳號');
    assert.equal(res.ok, true, res.reason);
    const back = profile.read(null, cfg);
    assert.equal(back.values['station.accounts'], '4 12:00=工作帳號');
    assert.equal(back.sources['station.accounts'], 'machine');
    assert.equal(profile.unset(profile.machineFile(cfg), 'station.accounts').ok, true);
    assert.equal(profile.read(null, cfg).values['station.accounts'], undefined, 'cleared, it is unset again');
});

test('station.accounts is free text, off the wizard, unset by default, with a row in the guide', () => {
    const spec = profile.KEYS['station.accounts'];
    assert.ok(spec && spec.free && spec.desc && !spec.desc.includes('\n'));
    assert.equal(spec.builtin, null);
    assert.equal(Object.prototype.hasOwnProperty.call(profile.WIZARD_KEYS, 'station.accounts'), false);
    const page = fs.readFileSync(path.join(__dirname, '..', 'docs', '01-guide', 'profile.md'), 'utf8');
    assert.ok(page.includes('| `station.accounts` |'), 'no row on docs/01-guide/profile.md');
});
