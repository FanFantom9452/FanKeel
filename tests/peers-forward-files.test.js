'use strict';
// station-111: the phone's session page on another computer — its stop, its changed-files reads
// and its gate answer — passes on through lib/peers.js forward with this station's token for that
// computer. The file write and the search stay on this station.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const peers = require('../lib/peers.js');
const tmp = require('./tmp.js');

const LAB = 'lab.t.ts.net';
const TOKEN = 'T'.repeat(43);
function cfg() {
    const dir = tmp('fankeel-peers-files-');
    fs.mkdirSync(path.join(dir, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'fankeel', 'peers.json'), JSON.stringify({ peers: [{ dnsName: LAB, name: 'lab', token: TOKEN, paired: 1, seen: null, last: null }] }));
    return dir;
}
const answering = (calls, status, type, text) => async (o) => {
    calls.push(o);
    return { status, headers: { 'content-type': type }, body: Buffer.from(text) };
};
const FORM = { 'content-type': 'application/x-www-form-urlencoded', cookie: 'fk_device=PHONE' };

test('forward: POST /station/stop goes to that computer with its token and Origin, and its JSON comes back', async () => {
    const calls = [];
    const got = await peers.forward(cfg(), 'lab', 'POST', '/station/stop', FORM, Buffer.from('session=s9'), answering(calls, 200, 'application/json; charset=utf-8', '{"ok":true}'));
    assert.deepEqual([got.status, got.type, String(got.body)], [200, 'application/json; charset=utf-8', '{"ok":true}']);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].method, 'POST');
    assert.equal(calls[0].url, 'https://' + LAB + '/station/stop');
    assert.equal(calls[0].headers.cookie, 'fk_device=' + TOKEN, 'never the phone\'s own cookie');
    assert.equal(calls[0].headers.origin, 'https://' + LAB);
    assert.equal(calls[0].headers['content-type'], 'application/x-www-form-urlencoded');
    assert.equal(String(calls[0].body), 'session=s9');
});

test('forward: a stop that computer refuses comes back with its own status and reason', async () => {
    const calls = [];
    const why = '{"ok":false,"reason":"that session is not running: no live process"}';
    const got = await peers.forward(cfg(), 'lab', 'POST', '/station/stop', FORM, Buffer.from('session=s9'), answering(calls, 409, 'application/json; charset=utf-8', why));
    assert.deepEqual([got.status, String(got.body)], [409, why]);
});

test('forward: the changed-files tree, read, diff and download pass on with their whole query', async () => {
    const calls = [];
    const q = '?project=' + encodeURIComponent('F:\\ymlab\\lab') + '&path=lib%2Fa.js&mode=changes&scope=session%3As9';
    const ops = ['tree', 'read', 'diff', 'download'];
    for (const op of ops) {
        const got = await peers.forward(cfg(), 'lab', 'GET', '/station/files/' + op + q, {}, null, answering(calls, 200, 'application/json; charset=utf-8', '{"entries":[]}'));
        assert.equal(got.status, 200, op);
    }
    assert.deepEqual(calls.map((c) => c.url), ops.map((op) => 'https://' + LAB + '/station/files/' + op + q));
    for (const c of calls) {
        assert.equal(c.method, 'GET');
        assert.equal(c.headers.cookie, 'fk_device=' + TOKEN);
        assert.equal(c.headers.origin, undefined, 'a GET carries no Origin');
        assert.equal(c.body, undefined);
    }
});

test('forward: the gate answer (POST /answer) passes on, so a gate on that computer is answered from the phone', async () => {
    const calls = [];
    const body = Buffer.from('id=s9&root=F%3A%5Cymlab%5Clab&answers=%7B%7D');
    const got = await peers.forward(cfg(), 'lab', 'POST', '/answer', FORM, body, answering(calls, 201, 'text/plain; charset=utf-8', 'answered\n'));
    assert.equal(got.status, 201);
    assert.equal(calls[0].url, 'https://' + LAB + '/answer');
    assert.equal(calls[0].headers.cookie, 'fk_device=' + TOKEN);
    assert.equal(String(calls[0].body), String(body));
});

test('forward: the file write, the search, and a GET of /station/stop stay on this station', async () => {
    let sent = 0;
    const send = async () => { sent++; return { status: 200, headers: {}, body: Buffer.from('') }; };
    for (const [m, p] of [['POST', '/station/files/write'], ['GET', '/station/files/search?project=x&q=a'], ['GET', '/station/stop'], ['POST', '/station/files/tree']]) {
        const got = await peers.forward(cfg(), 'lab', m, p, FORM, Buffer.from(''), send);
        assert.equal(got.status, 404, m + ' ' + p);
        assert.match(String(got.body), /not passed on to another computer/);
    }
    assert.equal(sent, 0);
});
