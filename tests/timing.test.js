'use strict';
// tests/timing.js: the 200 ms ceiling of the focus-page tests stays 200 ms when
// the machine is idle, and stretches only as far as a plain request on the same
// server has stretched.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { control, ceilingFor, SOLO_CEILING_MS, FACTOR } = require('./timing.js');

test('ceilingFor: an idle machine keeps 200 ms, a loaded one scales by FACTOR', () => {
    assert.equal(SOLO_CEILING_MS, 200);
    assert.equal(ceilingFor(0), 200);
    assert.equal(ceilingFor(8), 200);
    assert.equal(ceilingFor(40), 40 * FACTOR);
    assert.equal(ceilingFor(1000), 1000 * FACTOR);
});

test('control: times two round trips after a warm-up, each on its own connection', async () => {
    let seen = 0;
    const sockets = new Set();
    const server = http.createServer((req, res) => {
        seen++;
        sockets.add(req.socket);
        setTimeout(() => { res.statusCode = 404; res.end('no'); }, 30);
    });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    try {
        const ms = await control('http://127.0.0.1:' + server.address().port + '/');
        assert.equal(seen, 3, 'one warm-up and two timed requests');
        assert.equal(sockets.size, 3, 'no socket shared');
        assert.ok(ms >= 55, 'two 30 ms answers took ' + ms);
    } finally {
        server.close();
    }
});
