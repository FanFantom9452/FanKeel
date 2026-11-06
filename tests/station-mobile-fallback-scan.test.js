'use strict';
// phone-qr-1: with no BarcodeDetector but a decoder (jsQR), the camera page still shows the viewfinder
// and a decoded #/pair/<code> url pairs; if the decoder cannot load, the typed code is what is left.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const remote = require('../lib/remote.js');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.js'), 'utf8');
const reply = (status, body) => Promise.resolve({ status, ok: status >= 200 && status < 300, json: () => Promise.resolve(body), text: () => Promise.resolve(typeof body === 'string' ? body : JSON.stringify(body)) });
const settle = () => new Promise((r) => setTimeout(r, 30));

function boot(o) {
    const app = { innerHTML: '' };
    const calls = [];
    const tapBox = { insertBefore() {}, firstChild: null };
    const track = { getCapabilities: () => ({}), stop() {} };
    const stream = { getTracks: () => [track], getVideoTracks: () => [track] };
    const scripts = [];
    const doc = {
        getElementById: (id) => (id === 'app' ? app : null), documentElement: {}, head: { appendChild: (s) => { scripts.push(s); if (o.load) o.load(s, win); } }, body: { insertAdjacentHTML() {} },
        addEventListener() {}, visibilityState: 'visible',
        querySelector: (s) => (s === '.pcam-tap' ? tapBox : null),
        createElement: (tag) => (tag === 'canvas'
            ? { width: 0, height: 0, getContext: () => ({ drawImage() {}, getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(4), width: w, height: h }) }) }
            : { setAttribute() {}, play() {}, videoWidth: 64, videoHeight: 48 }),
    };
    const win = {
        document: doc, location: { hash: '' }, addEventListener() {}, setInterval() {}, URLSearchParams, localStorage: { getItem: () => null, setItem() {} },
        navigator: { language: 'zh-TW', userAgent: 'iPhone Safari', mediaDevices: { getUserMedia: () => Promise.resolve(stream) } },
        setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms || 0, 5)).unref(), clearTimeout() {},
        fetch: (url, init) => { calls.push({ url, init: init || {} }); return o.fetch(url, init || {}); },
    };
    vm.runInNewContext(SRC, { window: win });
    return { app, calls, scripts, win };
}

test('no BarcodeDetector, decoder loads: the viewfinder shows and a decoded pairing url pairs', async () => {
    const page = boot({
        fetch: (url) => (url === '/station/remote/pair' ? reply(400, 'stop here') : reply(401, 'pair this phone first')),
        load: (s, win) => { win.jsQR = () => (win.seen ? { data: 'https://pc.tail.ts.net/m#/pair/12345678' } : null); if (s.onload) s.onload(); },
    });
    await settle();
    assert.match(page.app.innerHTML, /data-block="m-pair-camera"/);
    assert.equal(page.scripts.length, 1);
    assert.equal(page.scripts[0].src, '/station/vendor/jsqr.js');
    assert.ok(!page.calls.some((c) => c.url === '/station/remote/pair'), 'nothing decoded yet');
    page.win.seen = true;
    await settle();
    assert.ok(page.calls.some((c) => c.url === '/station/remote/pair'), 'paired from the decoded url');
});

test('no BarcodeDetector and the decoder will not load: the typed code', async () => {
    const page = boot({ fetch: () => reply(401, 'pair this phone first'), load: (s) => { if (s.onerror) s.onerror(); } });
    await settle();
    await settle();
    assert.equal(page.scripts.length, 1, 'the decoder was tried');
    assert.match(page.app.innerHTML, /data-pair-form="1"/);
});

test('a phone that is not paired may read the decoder, and nothing else under vendor', () => {
    assert.equal(remote.policy('GET', '/station/vendor/jsqr.js'), 'open');
    assert.equal(remote.policy('GET', '/station/vendor/pele.js'), 'device');
});

test('BarcodeDetector is still used first', () => {
    assert.match(SRC.replace(/\s+/g, ' '), /if \(win\.BarcodeDetector\)/);
});
