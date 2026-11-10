'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');

const CLI = path.join(__dirname, '..', 'scripts', 'tune.js');

function site() {
    const cwd = tmp('fankeel-tuneidle-');
    fs.mkdirSync(path.join(cwd, 'site'));
    fs.writeFileSync(path.join(cwd, 'site', 'index.html'), '<p>x</p>');
    return cwd;
}

function start(cwd, env) {
    return new Promise((resolve, reject) => {
        const child = spawn(process.execPath, [CLI, 'serve', 'site', '--port', '0'], { cwd, env: Object.assign({}, process.env, env) });
        let out = '';
        child.stdout.on('data', (d) => { out += d; if (out.includes('\n')) resolve({ child, url: out.trim() }); });
        child.on('exit', (code) => reject(new Error('tune serve exited ' + code)));
    });
}

test('a second serve of the same directory reuses the first', async (t) => {
    const cwd = site();
    const { child, url } = await start(cwd, {});
    t.after(() => child.kill());
    const again = spawnSync(process.execPath, [CLI, 'serve', 'site', '--port', '0'], { cwd, encoding: 'utf8', timeout: 20000 });
    assert.equal(again.status, 0, again.stderr);
    assert.equal(again.stdout.trim(), url);
    assert.match(again.stderr, /already serving/);
});

test('serve exits on its own once idle', async () => {
    const cwd = site();
    const { child } = await start(cwd, { FANKEEL_TUNE_IDLE: '1' });
    const code = await new Promise((r) => {
        child.removeAllListeners('exit');
        child.once('exit', (c) => r(c));
        setTimeout(() => { child.kill(); r('still running'); }, 10000);
    });
    assert.equal(code, 0);
});
