'use strict';
// Starts one of the fixture stations in this directory and resolves
// { child, port } once it prints its /m url. Port 0 unless told otherwise, so
// no test holds a fixed port another run may still be on. A child that exits
// before it serves rejects at once with its stderr — EADDRINUSE says so —
// instead of a blank message after a 60-second wait. 'close', not 'exit':
// exit can fire before stderr has drained, and the reason would be lost.
const path = require('node:path');
const { spawn } = require('node:child_process');

function startFixture(file, opts) {
    const o = opts || {};
    const args = [path.join(__dirname, file), '--port', String(o.port || 0)].concat(o.args || []);
    return new Promise((resolve, reject) => {
        const child = spawn(process.execPath, args, { cwd: path.join(__dirname, '..', '..'), windowsHide: true });
        let seen = '';
        let err = '';
        const timer = setTimeout(() => { child.kill(); reject(new Error(file + ' did not serve within 60s: ' + err.trim())); }, 60000);
        child.stdout.on('data', (d) => {
            seen += d;
            const m = /http:\/\/127\.0\.0\.1:(\d+)\/m/.exec(seen);
            if (m) { clearTimeout(timer); resolve({ child, port: Number(m[1]) }); }
        });
        child.stderr.on('data', (d) => { err += d; });
        child.on('close', (code) => { clearTimeout(timer); reject(new Error(file + ' exited ' + code + ' before it served: ' + err.trim())); });
        child.on('error', (e) => { clearTimeout(timer); reject(e); });
    });
}

module.exports = { startFixture };
