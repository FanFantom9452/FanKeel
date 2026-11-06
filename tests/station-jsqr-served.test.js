'use strict';
// phone-qr-1: iOS Safari has no BarcodeDetector; the phone page falls back to a vendored jsQR, which it
// must be able to load before it is paired.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { STATIC } = require('../scripts/station.js');

const DIR = path.join(__dirname, '..', 'assets', 'station', 'vendor');

test('the station answers the decoder by name', () => {
    assert.ok(STATIC.test('/station/vendor/jsqr.js'));
});

test('the vendored file defines jsQR, is small, and ships with its licence', () => {
    const src = fs.readFileSync(path.join(DIR, 'jsqr.js'), 'utf8');
    assert.ok(src.length < 200 * 1024, 'size ' + src.length);
    const box = vm.createContext({ self: {}, window: {} });
    box.self = box;
    vm.runInContext(src, box);
    assert.equal(typeof box.jsQR, 'function');
    assert.equal(box.jsQR(new Uint8ClampedArray(4 * 4 * 4), 4, 4), null);
    assert.match(fs.readFileSync(path.join(DIR, 'JSQR-LICENSE'), 'utf8'), /Apache License/);
});
