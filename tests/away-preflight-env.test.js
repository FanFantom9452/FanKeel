'use strict';
// foreign-model-7: `task.js away` names ANTHROPIC_BASE_URL, HTTPS_PROXY or
// NODE_EXTRA_CA_CERTS when one is set — process env or a settings.json "env" —
// and foreign.mode is not off; none set, or mode off, prints no route line.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const MINE = 'aaaaaaaa-0000-4000-8000-0000000000e7';
const VARS = ['ANTHROPIC_BASE_URL', 'HTTPS_PROXY', 'NODE_EXTRA_CA_CERTS', 'https_proxy'];

function away({ mode, env, settings }) {
    const dir = tmp('fankeel-route-');
    const cfg = path.join(dir, 'cfg');
    if (mode) {
        fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
        fs.writeFileSync(path.join(cfg, 'fankeel', 'profile.json'), JSON.stringify({ 'foreign.mode': mode }));
    }
    if (settings) {
        fs.mkdirSync(cfg, { recursive: true });
        fs.writeFileSync(path.join(cfg, 'settings.json'), JSON.stringify({ env: settings }));
    }
    const base = Object.assign({}, process.env);
    for (const k of VARS) delete base[k];
    const run = (args) => execFileSync(process.execPath, [TASK, ...args, '--root', dir, '--claude-dir', cfg],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: Object.assign(base, { CLAUDE_CONFIG_DIR: cfg }, env || {}) });
    run(['start', '--session', MINE, '--task', 'x', '--route', 'survey,build,verify,land']);
    return run(['away', '--session', MINE]);
}

test('foreign.mode shadow and ANTHROPIC_BASE_URL in the process env: one route line naming it, not its value', () => {
    const out = away({ mode: 'shadow', env: { ANTHROPIC_BASE_URL: 'http://127.0.0.1:9999' } });
    const lines = out.split(/\r?\n/).filter((l) => l.startsWith('route: '));
    assert.equal(lines.length, 1, out);
    assert.match(lines[0], /^route: ANTHROPIC_BASE_URL \(process env\) set while foreign\.mode is shadow — /);
    assert.match(lines[0], /quota, spend and model pins may no longer describe Anthropic/);
    assert.doesNotMatch(lines[0], /9999/);
});

test('foreign.mode on and HTTPS_PROXY under settings.json env: the line names the settings file', () => {
    const out = away({ mode: 'on', settings: { HTTPS_PROXY: 'http://127.0.0.1:8888', NODE_EXTRA_CA_CERTS: 'C:/ca.pem' } });
    assert.match(out, /^route: HTTPS_PROXY \(.*settings\.json\), NODE_EXTRA_CA_CERTS \(.*settings\.json\) set while foreign\.mode is on — /m);
});

test('foreign.mode shadow with none of the three set prints no route line', () => {
    assert.doesNotMatch(away({ mode: 'shadow' }), /^route: /m);
});

test('foreign.mode off, or unset, prints no route line even with a variable set', () => {
    assert.doesNotMatch(away({ mode: 'off', env: { HTTPS_PROXY: 'http://x:1' } }), /^route: /m);
    assert.doesNotMatch(away({ env: { NODE_EXTRA_CA_CERTS: 'C:/ca.pem' } }), /^route: /m);
});

// profile.write confirm (group E, index 共用介面): `profile set` forwards
// --confirm, so a non-local foreign.url is refused without it, written with it.
test('profile set foreign.url: a third-party host is refused without --confirm and written with it', () => {
    const dir = tmp('fankeel-route-');
    const cfg = path.join(dir, 'cfg');
    fs.mkdirSync(cfg, { recursive: true });
    const file = path.join(cfg, 'fankeel', 'profile.json');
    const set = (extra) => spawnSync(process.execPath, [TASK, 'profile', 'set', 'foreign.url', 'https://api.example.com', '--default', ...extra, '--root', dir, '--claude-dir', cfg],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
    const refused = set([]);
    assert.equal(refused.status, 1, refused.stdout + refused.stderr);
    assert.match(refused.stdout, /third party.*--confirm/);
    const before = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
    assert.equal(before['foreign.url'], undefined);
    const ok = set(['--confirm']);
    assert.equal(ok.status, 0, ok.stdout + ok.stderr);
    assert.equal(JSON.parse(fs.readFileSync(file, 'utf8'))['foreign.url'], 'https://api.example.com');
});
