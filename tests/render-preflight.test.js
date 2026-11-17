'use strict';
// render-7: `render.js preflight` checks every origin render.json's pages are
// served from and starts nothing; `task.js away` runs it first, so a server
// that is down or not allowed is asked before the user leaves.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { execFile, execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const ROOT = path.join(__dirname, '..');
const RENDER = path.join(ROOT, 'scripts', 'render.js');
const TASK = path.join(ROOT, 'scripts', 'task.js');
const MINE = 'aaaaaaaa-0000-4000-8000-0000000000d7';

// Async: the server answering it lives in this process.
const render = (args, env) => new Promise((resolve) => {
    execFile(process.execPath, [RENDER, ...args], { encoding: 'utf8', env: Object.assign({}, process.env, env) },
        (err, stdout, stderr) => resolve({ code: err ? err.code : 0, stdout, stderr }));
});
const listen = () => new Promise((resolve) => {
    const s = http.createServer((q, r) => r.end('ok')).listen(0, '127.0.0.1', () => resolve(s));
});
const close = (s) => new Promise((resolve) => s.close(resolve));
// Two ports bound at once, then closed: two ports nothing answers on.
async function deadPorts() {
    const a = await listen();
    const b = await listen();
    const ports = [a.address().port, b.address().port];
    await close(a);
    await close(b);
    return ports;
}
function project(conf) {
    const dir = tmp('fankeel-preflight-');
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'render.json'), JSON.stringify(conf));
    return dir;
}

test('preflight prints up and down origins, each start and its allow rule, and the ask line; exit 0', async (t) => {
    const up = await listen();
    t.after(() => close(up));
    const U = up.address().port;
    const [D, B] = await deadPorts();
    const dir = project({
        pages: [
            { name: 'up', url: 'http://127.0.0.1:' + U + '/#/' },
            { name: 'down', url: 'http://127.0.0.1:' + D + '/x' },
            { name: 'bare', url: 'http://127.0.0.1:' + B + '/' },
        ],
        roles: [{ name: 'guest' }],
        origins: [
            { origin: 'http://127.0.0.1:' + U, start: 'node up.js' },
            { origin: 'http://127.0.0.1:' + D, start: 'node down.js --port ' + D },
        ],
    });
    fs.mkdirSync(path.join(dir, '.claude'));
    fs.writeFileSync(path.join(dir, '.claude', 'settings.local.json'), JSON.stringify({ permissions: { allow: ['Bash(node up.js:*)'] } }));
    const r = await render(['preflight', path.join(dir, '.fankeel', 'render.json')], { CLAUDE_CONFIG_DIR: path.join(dir, 'cfg') });
    assert.equal(r.code, 0, r.stderr);
    const lines = r.stdout.trimEnd().split(/\r?\n/);
    assert.equal(lines[0], 'up: http://127.0.0.1:' + U);
    assert.equal(lines[1], '  start: node up.js');
    assert.equal(lines[2], '  allow: Bash(node up.js:*) — in .claude/settings.local.json');
    assert.match(lines[3], new RegExp('^down: http://127\\.0\\.0\\.1:' + D + ' — '));
    assert.equal(lines[4], '  start: node down.js --port ' + D);
    assert.equal(lines[5], '  allow: Bash(node down.js --port ' + D + ':*) — not in settings');
    assert.match(lines[6], new RegExp('^down: http://127\\.0\\.0\\.1:' + B + ' — '));
    assert.equal(lines[7], '  start: none declared — add { "origin": "http://127.0.0.1:' + B + '", "start": "<command>" } to render.json origins');
    assert.equal(lines[8], 'ask: http://127.0.0.1:' + D + ', http://127.0.0.1:' + B);
    assert.equal(lines.length, 9);
});

test('preflight with no render.json says so and asks nothing; a bad one or a bad --wait is exit 2', async () => {
    const dir = tmp('fankeel-preflight-');
    const none = await render(['preflight', path.join(dir, '.fankeel', 'render.json')]);
    assert.equal(none.code, 0, none.stderr);
    assert.match(none.stdout, /^preflight: no .*render\.json$/m);
    assert.match(none.stdout, /^ask: none$/m);
    const bad = project({ pages: [{ name: 'a', url: 'http://127.0.0.1:1/' }], roles: [{ name: 'guest' }], origins: [{ origin: 'http://127.0.0.1:1', port: 1 }] });
    const refused = await render(['preflight', path.join(bad, '.fankeel', 'render.json')]);
    assert.equal(refused.code, 2);
    assert.match(refused.stderr, /origins\[0\] has unknown key `port`/);
    const wait = await render(['preflight', '--wait', 'soon']);
    assert.equal(wait.code, 2);
    assert.match(wait.stderr, /--wait takes seconds/);
});

function task(dir, args) {
    const cfg = path.join(dir, 'cfg');
    return execFileSync(process.execPath, [TASK, ...args, '--root', dir, '--claude-dir', cfg],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
}

test('away runs preflight first and asks about a down server before leaving, not on the 收工清單', async () => {
    const [D] = await deadPorts();
    const dir = project({ pages: [{ name: 'f', url: 'http://127.0.0.1:' + D + '/f/1/gate' }], roles: [{ name: 'guest' }], origins: [{ origin: 'http://127.0.0.1:' + D, start: 'node fixture.js' }] });
    task(dir, ['start', '--session', MINE, '--task', 'x', '--route', 'survey,build,verify,land']);
    const out = task(dir, ['away', '--session', MINE]);
    assert.match(out, /^fankeel — away: /m);
    assert.match(out, /^hard stops while set: /m);
    assert.match(out, new RegExp('^down: http://127\\.0\\.0\\.1:' + D + ' — ', 'm'));
    assert.match(out, /^ {2}start: node fixture\.js$/m);
    assert.match(out, /^ {2}allow: Bash\(node fixture\.js:\*\) — not in settings$/m);
    assert.match(out, new RegExp('^ask before leaving: http://127\\.0\\.0\\.1:' + D + ' — down, or its start has no allow rule; ask now, as the last question before the user leaves, not on the 收工清單$', 'm'));
});

test('away in a project with no render.json prints no preflight lines', () => {
    const dir = tmp('fankeel-preflight-');
    task(dir, ['start', '--session', MINE, '--task', 'x', '--route', 'survey,build,verify,land']);
    const out = task(dir, ['away', '--session', MINE]);
    assert.doesNotMatch(out, /^(ask|preflight|up|down)/m);
});

test('build names preflight after the neighbours and asks at the hands question; verify and the render reviewer name it too', () => {
    const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
    const build = read('skills/fankeel-build/SKILL.md');
    assert.match(build, /\*\*Then the servers\.\*\* `node <plugin>\/scripts\/render\.js preflight`/);
    assert.ok(build.indexOf('**Then the neighbours.**') < build.indexOf('**Then the servers.**'), 'servers come after the neighbours');
    assert.ok(build.indexOf('**Then the servers.**') < build.indexOf('### 2. Open the ledger'), 'servers are in Setup step 1');
    assert.match(build, /Refused: ask at the hands question with its `allow:` line,\s+not the 收工清單\./);
    assert.match(read('skills/fankeel-verify/SKILL.md'), /`node <plugin>\/scripts\/render\.js preflight`[^]*?`allow:` line, never queued\./);
    assert.match(read('agents/fankeel-render-reviewer.md'), /`node scripts\/render\.js preflight`[^]*?`disposition: recapture`/);
});
