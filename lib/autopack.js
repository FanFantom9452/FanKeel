'use strict';
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

// Packs a session's conversation in a detached child so the caller (a stop hook,
// task.js) never waits on it. Never throws: a failure becomes one log line.
function autoPack(root, sessionId, opts) {
    if (typeof sessionId !== 'string' || !sessionId) return false;
    const log = path.join(String(root), '.fankeel', 'bundles', 'autopack.log');
    const fail = (e) => {
        try {
            fs.mkdirSync(path.dirname(log), { recursive: true });
            fs.appendFileSync(log, `${new Date().toISOString()} ${sessionId.slice(0, 8)} spawn-fail ${String(e && e.message || e).replace(/\s+/g, ' ')}\n`);
        } catch (_) { /* the log itself is unwritable; nothing left to tell */ }
        return false;
    };
    let fd;
    try {
        fs.mkdirSync(path.dirname(log), { recursive: true });
        fd = fs.openSync(log, 'a');
        const args = [path.join(__dirname, '..', 'scripts', 'record.js'), 'session', '--auto',
            '--session', sessionId, '--root', root].concat(opts && opts.ifNewer ? ['--if-newer'] : []);
        // A child killed before it writes anything leaves this line with no ok/skip/fail after it.
        fs.appendFileSync(log, `${new Date().toISOString()} ${sessionId.slice(0, 8)} start\n`);
        const child = spawn(process.execPath, args, {
            detached: true, windowsHide: true, cwd: root, stdio: ['ignore', fd, fd],
        });
        child.on('error', fail);
        child.unref();
        return true;
    } catch (e) {
        return fail(e);
    } finally {
        if (fd !== undefined) try { fs.closeSync(fd); } catch (_) { /* already closed */ }
    }
}

module.exports = { autoPack };
