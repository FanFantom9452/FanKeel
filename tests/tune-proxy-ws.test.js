'use strict';
// tune.js --proxy forwards an HTTP upgrade (a dev server's HMR WebSocket) to
// the upstream, and keeps /__live/* its own.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');
const http = require('node:http');
const { spawn, execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const CLI = path.join(__dirname, '..', 'scripts', 'tune.js');

function repo() {
    const cwd = tmp('fankeel-tune-ws-');
    fs.mkdirSync(path.join(cwd, 'src'));
    fs.writeFileSync(path.join(cwd, 'src', 'view.js'), '// view\n');
    const git = (args) => execFileSync('git', args, { cwd, stdio: 'ignore' });
    git(['init', '-q']);
    git(['config', 'user.email', 'test@example.invalid']);
    git(['config', 'user.name', 'test']);
    git(['config', 'commit.gpgsign', 'false']);
    git(['add', '-A']);
    git(['commit', '-qm', 'base']);
    return cwd;
}

// An upstream that answers an upgrade with 101, then echoes every byte back.
// It records the request line and Host it saw, and the sockets it accepted.
function upstream(t) {
    const seen = [];
    const sockets = [];
    return new Promise((resolve) => {
        const server = http.createServer((req, res) => { res.writeHead(200); res.end('plain'); });
        server.on('upgrade', (req, socket, head) => {
            seen.push({ url: req.url, host: req.headers.host, upgrade: req.headers.upgrade, proto: req.headers['sec-websocket-protocol'] });
            sockets.push(socket);
            socket.on('error', () => {});
            socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n\r\n');
            if (head.length) socket.write(head);
            socket.pipe(socket);
        });
        t.after(() => { for (const s of sockets) s.destroy(); server.close(); });
        server.listen(0, '127.0.0.1', () => resolve({ port: server.address().port, seen, sockets }));
    });
}

function startProxy(t, cwd, up) {
    return new Promise((resolve, reject) => {
        const child = spawn(process.execPath, [CLI, 'serve', '--port', '0', '--proxy', 'http://127.0.0.1:' + up.port, '--src', 'src/view.js'], { cwd });
        t.after(() => child.kill());
        let out = '';
        child.stdout.on('data', (d) => {
            out += d;
            if (out.includes('\n')) resolve({ port: Number(new URL(out.trim()).port), child });
        });
        child.on('exit', (code) => reject(new Error('tune serve exited ' + code)));
    });
}

// A raw upgrade request; resolves with the socket and everything read until
// `until(text)` holds, or the socket closes.
function upgrade(port, pathname, extra, until) {
    return new Promise((resolve, reject) => {
        const s = net.connect(port, '127.0.0.1');
        let text = '';
        const timer = setTimeout(() => { s.destroy(); resolve({ socket: s, text, timedOut: true }); }, 3000);
        s.on('connect', () => {
            s.write('GET ' + pathname + ' HTTP/1.1\r\nHost: 127.0.0.1:' + port + '\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n'
                + 'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Protocol: vite-hmr\r\n\r\n' + (extra || ''));
        });
        s.on('data', (d) => {
            text += d.toString('latin1');
            if (until(text)) { clearTimeout(timer); resolve({ socket: s, text }); }
        });
        s.on('close', () => { clearTimeout(timer); resolve({ socket: s, text, closed: true }); });
        s.on('error', (e) => { clearTimeout(timer); reject(e); });
    });
}

test('--proxy: an upgrade reaches the upstream with its Host rewritten, gets 101, and bytes go both ways', async (t) => {
    const cwd = repo();
    const up = await upstream(t);
    const { port } = await startProxy(t, cwd, up);
    const r = await upgrade(port, '/?token=abc', 'early', (x) => x.includes('early'));
    assert.match(r.text, /^HTTP\/1\.1 101/, 'no 101 came back: ' + JSON.stringify(r.text));
    assert.deepEqual(up.seen, [{ url: '/?token=abc', host: '127.0.0.1:' + up.port, upgrade: 'websocket', proto: 'vite-hmr' }]);
    const echoed = new Promise((resolve) => {
        let got = '';
        r.socket.on('data', (d) => { got += d; if (got.includes('ping-中')) resolve(got); });
    });
    r.socket.write('ping-中');
    assert.match(await echoed, /ping-中/);
    // The upstream hanging up closes the browser's side too, and tune lives on.
    const closed = new Promise((resolve) => r.socket.on('close', resolve));
    up.sockets[0].destroy();
    await closed;
    const again = await new Promise((resolve, reject) => {
        http.get('http://127.0.0.1:' + port + '/__live/queue', { agent: false }, (res) => { res.resume(); resolve(res.statusCode); }).on('error', reject);
    });
    assert.equal(again, 200);
});

test('--proxy: an upgrade the upstream cannot take is closed, and tune keeps serving', async (t) => {
    const cwd = repo();
    const up = await upstream(t);
    const { port, child } = await startProxy(t, cwd, up);
    let exited = false;
    child.on('exit', () => { exited = true; });
    // /__live/* is tune's own: never forwarded.
    const live = await upgrade(port, '/__live/events', '', () => false);
    assert.ok(!live.text.startsWith('HTTP/1.1 101'), '/__live was forwarded');
    assert.equal(up.seen.length, 0);
    // The upstream gone: the browser's socket closes rather than hangs.
    const dead = net.createServer();
    await new Promise((resolve) => dead.listen(0, '127.0.0.1', resolve));
    const deadPort = dead.address().port;
    await new Promise((resolve) => dead.close(resolve));
    const cwd2 = repo();
    const p2 = await new Promise((resolve, reject) => {
        const c = spawn(process.execPath, [CLI, 'serve', '--port', '0', '--proxy', 'http://127.0.0.1:' + deadPort, '--src', 'src/view.js'], { cwd: cwd2 });
        t.after(() => c.kill());
        let out = '';
        c.stdout.on('data', (d) => { out += d; if (out.includes('\n')) resolve({ port: Number(new URL(out.trim()).port), c }); });
        c.on('exit', (code) => reject(new Error('exited ' + code)));
    });
    let exited2 = false;
    p2.c.on('exit', () => { exited2 = true; });
    const r = await upgrade(p2.port, '/', '', () => false);
    assert.ok(r.closed, 'the socket was left open with no upstream');
    assert.ok(!r.text.startsWith('HTTP/1.1 101'));
    const ok = await new Promise((resolve, reject) => {
        http.get('http://127.0.0.1:' + p2.port + '/__live/queue', { agent: false }, (res) => { res.resume(); resolve(res.statusCode); }).on('error', reject);
    });
    assert.equal(ok, 200);
    assert.equal(exited || exited2, false, 'tune exited');
});
