'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const profile = require('../lib/profile.js');
const tmp = require('./tmp.js');

test('ui.panels takes id:side pairs or an object and refuses anything else', () => {
    assert.deepEqual(profile.parseValue('ui.panels', 'changes:bottom,sessions:right'), { value: { changes: 'bottom', sessions: 'right' } });
    assert.deepEqual(profile.parseValue('ui.panels', { changes: 'hidden' }), { value: { changes: 'hidden' } });
    assert.deepEqual(profile.parseValue('ui.panels', ''), { value: {} });
    for (const bad of ['changes:top', 'Changes:left', 'changes', ':left', 'a:left,a:right', 'a:left:x']) {
        assert.match(profile.parseValue('ui.panels', bad).error, /^ui\.panels is /, bad);
    }
});

test('ui.files.mode is an enum whose builtin is changes; ui.landing is no longer a key', () => {
    assert.deepEqual(profile.parseValue('ui.files.mode', 'tree'), { value: 'tree' });
    assert.ok(profile.parseValue('ui.files.mode', 'list').error);
    assert.match(profile.parseValue('ui.landing', 'now').error, /^unknown key: ui\.landing\b/);
    assert.equal(profile.KEYS['ui.landing'], undefined);
    const got = profile.read(tmp('fankeel-profile-ui-'), null);
    assert.equal(got.values['ui.files.mode'], 'changes');
    assert.equal('ui.landing' in got.values, false);
    assert.equal(got.values['ui.panels'], undefined);
});

test('a ui.landing left in a machine profile file is ignored on read and cannot be written again', () => {
    const config = tmp('fankeel-profile-ui-stale-');
    const mFile = profile.machineFile(config);
    fs.mkdirSync(path.dirname(mFile), { recursive: true });
    fs.writeFileSync(mFile, JSON.stringify({ 'ui.landing': 'work', 'ui.files.mode': 'flat' }));
    const got = profile.read(tmp('fankeel-profile-ui-stale-p-'), config);
    assert.equal('ui.landing' in got.values, false);
    assert.equal(got.values['ui.files.mode'], 'flat');
    assert.equal(profile.write(mFile, 'ui.landing', 'work').ok, false);
});

test('every ui.* key is machine-only: refused in a project file, ignored there on read', () => {
    const project = tmp('fankeel-profile-ui-p-');
    const config = tmp('fankeel-profile-ui-m-');
    const pFile = profile.projectFile(project);
    const refused = profile.write(pFile, 'ui.panels', 'changes:left');
    assert.equal(refused.ok, false);
    assert.match(refused.reason, /machine-wide/);
    assert.equal(profile.write(pFile, 'ui.lang', 'en').ok, false);
    assert.equal(profile.write(pFile, 'local.dir', 'D:/x').ok, false);
    fs.mkdirSync(path.dirname(pFile), { recursive: true });
    fs.writeFileSync(pFile, JSON.stringify({ 'ui.files.mode': 'tree', guard: 'deny' }));
    assert.equal(profile.write(profile.machineFile(config), 'ui.panels', 'changes:left').ok, true);
    const got = profile.read(project, config);
    assert.deepEqual(got.values['ui.panels'], { changes: 'left' });
    assert.equal(got.sources['ui.panels'], 'machine');
    assert.equal(got.values['ui.files.mode'], 'changes');
    assert.equal(got.sources['ui.files.mode'], 'builtin');
    assert.equal(got.values.guard, 'deny');
});

test('display prints ui.panels in the form it is written; the keys stay off the wizard', () => {
    assert.equal(profile.display({ changes: 'bottom', sessions: 'right' }), 'changes:bottom,sessions:right');
    for (const k of ['ui.panels', 'ui.files.mode']) {
        assert.ok(profile.KEYS[k], k);
        assert.equal(Object.keys(profile.WIZARD_KEYS).includes(k), false, k);
        assert.match(profile.KEYS[k].desc, /^[^\n]+只讀機器層[^\n]*$/, k);
    }
});

test('the generated settings table lists the two ui.* keys and profile.md no longer mentions ui.landing', () => {
    const page = fs.readFileSync(path.join(__dirname, '..', 'docs', '01-guide', 'profile.md'), 'utf8');
    for (const k of ['ui.panels', 'ui.files.mode']) assert.ok(page.includes('| `' + k + '` |'), k);
    assert.equal(page.includes('ui.landing'), false);
});
