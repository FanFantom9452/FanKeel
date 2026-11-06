'use strict';
// lib/profile.js: station.configDirs, the extra config dirs the station reads
// (docs/90-agent/plans/2026-11-06-station-accounts.md Task 2), and the
// `<uuid first 8>=名稱` keys station.accounts takes beside the 7d-reset ones.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const profile = require('../lib/profile.js');
const tmp = require('./tmp.js');

test('station.configDirs takes absolute directories, ;-separated, kept once each', () => {
    assert.deepEqual(profile.parseValue('station.configDirs', ' C:/Users/me/.claude-lab ; D:\\b ;C:/Users/me/.claude-lab'), { value: 'C:/Users/me/.claude-lab;D:\\b' });
    assert.deepEqual(profile.parseValue('station.configDirs', '/home/me/.claude-b'), { value: '/home/me/.claude-b' });
});

test('station.configDirs refuses a relative path, nothing, a line break and more than ten', () => {
    const many = Array.from({ length: 11 }, (_, i) => 'C:/d' + i).join(';');
    for (const raw of ['', ';', 'relative/dir', 'C:/a;b', 'C:/a\nb', many]) {
        const got = profile.parseValue('station.configDirs', raw);
        assert.ok(got.error && got.error.startsWith('station.configDirs is 1 to 10'), JSON.stringify(raw));
    }
});

test('station.configDirs is free text, off the wizard, unset by default, with a row in the guide', () => {
    const spec = profile.KEYS['station.configDirs'];
    assert.ok(spec && spec.free && spec.desc && !spec.desc.includes('\n'));
    assert.equal(spec.builtin, null);
    assert.equal(Object.prototype.hasOwnProperty.call(profile.WIZARD_KEYS, 'station.configDirs'), false);
    const page = fs.readFileSync(path.join(__dirname, '..', 'docs', '01-guide', 'profile.md'), 'utf8');
    assert.ok(page.includes('| `station.configDirs` |'), 'no row on docs/01-guide/profile.md');
});

test('a config dir list written to the machine profile reads back the same', () => {
    const cfg = tmp('fankeel-configdirs-cfg-');
    const res = profile.write(profile.machineFile(cfg), 'station.configDirs', 'D:/claude-b');
    assert.equal(res.ok, true, res.reason);
    assert.equal(profile.read(null, cfg).values['station.configDirs'], 'D:/claude-b');
});

test('station.accounts also takes <uuid first 8>=name, lower-cased, beside the 7d-reset keys', () => {
    assert.deepEqual(profile.parseValue('station.accounts', '4 12:00=工作;1E4FEB89=研究室'), { value: '4 12:00=工作;1e4feb89=研究室' });
    for (const raw of ['1e4feb8=a', '1e4feb890=a', 'zzzzzzzz=a']) {
        const got = profile.parseValue('station.accounts', raw);
        assert.ok(got.error && got.error.startsWith('station.accounts is up to 20'), raw);
    }
});

test('accountLabels keeps the uuid pairs and leaves the 7d-reset ones to the 花費 page', () => {
    assert.deepEqual(profile.accountLabels('4 12:00=工作;1e4feb89=研究室;904971AE=工作帳號'), { '1e4feb89': '研究室', '904971ae': '工作帳號' });
    assert.deepEqual(profile.accountLabels(undefined), {});
});
