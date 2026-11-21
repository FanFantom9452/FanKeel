'use strict';
// station-55, station-97 after the station-react cutover: diskFingerprint watches station v2's six
// built files (lib/station.js modulesOf, names under assets/station/), lib/station.js and the version.
// Edits go to a copy, never to this checkout.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { diskFingerprint } = require('../lib/serve.js');
const station = require('../lib/station.js');
const tmp = require('./tmp.js');

const PLUGIN = path.join(__dirname, '..');
const V2 = ['index.html', 'app.js', 'app.css', 'editor.js', 'review.js', 'review.css'];

function copy() {
    const dir = tmp('fankeel-fingerprint-');
    fs.cpSync(path.join(PLUGIN, 'assets', 'station-v2'), path.join(dir, 'assets', 'station-v2'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'lib'));
    fs.copyFileSync(path.join(PLUGIN, 'lib', 'station.js'), path.join(dir, 'lib', 'station.js'));
    fs.copyFileSync(path.join(PLUGIN, 'package.json'), path.join(dir, 'package.json'));
    return dir;
}

test('modulesOf names the six v2 files under assets/station/, whatever it is handed', () => {
    const want = V2.map((n) => '../station-v2/' + n);
    assert.deepEqual(station.modulesOf(''), want);
    assert.deepEqual(station.modulesOf('<script src="station/x.js"></script>'), want);
});

test('an edit to any of v2\'s built files moves the fingerprint', () => {
    const dir = copy();
    for (const name of V2) {
        const before = diskFingerprint(dir);
        fs.appendFileSync(path.join(dir, 'assets', 'station-v2', name), '\n/* edited */\n');
        assert.notEqual(diskFingerprint(dir), before, name);
    }
});

test('lib/station.js and the package version still move it', () => {
    const dir = copy();
    let before = diskFingerprint(dir);
    fs.appendFileSync(path.join(dir, 'lib', 'station.js'), '\n// edited\n');
    assert.notEqual(diskFingerprint(dir), before, 'lib/station.js');
    before = diskFingerprint(dir);
    const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify(Object.assign(pkg, { version: '99.0.0' })));
    assert.notEqual(diskFingerprint(dir), before, 'package.json version');
});
