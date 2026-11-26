'use strict';
// notify-1: the station server reads no notify.* key and writes no topic, and
// the phone page's model carries no subscribe button.
// notify-3 (2026-11-25): the /m page itself polls mobile.json and, on a gate it
// has not seen, rings, vibrates and puts the first question in the tab title —
// over Tailscale to this station, with no push server, so it cannot reach a locked phone.
// notify-3 (2026-11-26 patrol §5, the user's pick Web Push 只送題目): for the locked phone,
// /m subscribes through the browser's PushManager to this station only, and the station hands
// each new gate to lib/webpush.js; scripts/station.js still names no notify key itself.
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

test('/m subscribes through PushManager to this station only, and draws nothing it cannot do', () => {
    const src = read('station-ui/src/components/Mobile.tsx');
    assert.match(src, /function PushControl\(/);
    assert.match(src, /data-block="m-push"/);
    assert.match(src, /pushManager\.subscribe\(\{ userVisibleOnly: true, applicationServerKey: keyBytes\(/);
    assert.match(src, /getJson<PushKey>\('\/station\/push\/key'\)/);
    assert.match(src, /postForm\('\/station\/push\/subscribe'/);
    assert.match(src, /if \(!key\?\.on \|\| !key\.key \|\| sub === null\) return null;/);
    assert.match(src, /\{m && <PushControl \/>\}/);
    assert.doesNotMatch(src, /new Notification\(|ntfy/);
});

test('scripts/station.js hands gates to lib/webpush.js and serves its worker part', () => {
    const src = read('scripts/station.js');
    assert.match(src, /SW \+ require\('\.\.\/lib\/webpush\.js'\)\.SW_PUSH/);
    assert.match(src, /url\.pathname === '\/station\/push\/key'/);
    assert.match(src, /url\.pathname === '\/station\/push\/subscribe'/);
    assert.match(src, /wp\.tick\(configDir, gates, \{ send: opts\.pushSend \}\)/);
});
