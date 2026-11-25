'use strict';
// notify-1: the station server reads no notify.* key and writes no topic, and
// the phone page's model carries no subscribe button.
// notify-3 (2026-11-25, the user's pick over Web Push): the /m page itself
// polls mobile.json and, on a gate it has not seen, rings, vibrates and puts
// the first question in the tab title — over Tailscale to this station, with
// no push server, so a locked phone does not ring.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const mobile = require('../lib/mobile.js');

const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');

test('scripts/station.js and lib/mobile.js hold no notify', () => {
    for (const rel of ['scripts/station.js', 'lib/mobile.js']) {
        assert.doesNotMatch(read(rel), /lib\/notify\.js|notify\.|subscribeOf|ntfy/i, rel);
    }
});

test('lib/mobile.js exports no subscribeOf', () => {
    assert.equal('subscribeOf' in mobile, false);
});

test('lib/render.js no longer points at lib/notify.js', () => {
    assert.doesNotMatch(read('lib/render.js'), /lib\/notify\.js|remoteBase/);
});

test('/m rings for a gate it has not seen, from its own poll', () => {
    const src = read('station-ui/src/components/Mobile.tsx');
    assert.match(src, /export const gateKey = \(r: MRow\)/);
    assert.match(src, /export function freshGates\(seen: Set<string> \| null, rows: MRow\[\]\): MRow\[\]/);
    assert.match(src, /if \(seen === null\) return \[\];/, 'the first read only seeds');
    assert.match(src, /r\.gate && !r\.was && !seen\.has\(gateKey\(r\)\)/);
    assert.match(src, /function useGateChime\(/);
    assert.match(src, /createOscillator\(\)/);
    assert.match(src, /navigator\.vibrate\?\.\(/);
    assert.match(src, /document\.title = chimeTitle\(/);
    assert.match(src, /' gate 在等你'/, 'falls back to "<stage> gate 在等你"');
    assert.match(src, /usePoll<MobileModel>\(tab === 'session' \? '\/station\/mobile\.json' : null, 5000\)/, 'keeps reading on the session page');
    assert.match(src, /data-block="m-chime"/);
});

test('/m sends nothing to a push server', () => {
    const src = read('station-ui/src/components/Mobile.tsx');
    assert.doesNotMatch(src, /PushManager|pushManager|showNotification|new Notification\(|ntfy/);
});
