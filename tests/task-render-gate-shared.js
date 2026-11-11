'use strict';
// Shared by tests/task-render-gate*.test.js (test-19: split by topic).

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');
const { answerGate } = require('./gate-answered.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const CONF = JSON.stringify({
    pages: [{ name: 'home', url: 'site/index.html', src: ['site/**'] }],
    roles: [{ name: 'guest' }],
    untraced: ['lib/**', 'cfg/**'],
});

function run(dir, args) {
    answerGate(dir, args);
    const cfg = path.join(dir, 'cfg');
    try {
        return { out: execFileSync(process.execPath, [SCRIPT, ...args, '--root', dir, '--claude-dir', cfg],
            { cwd: dir, encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) }), code: 0 };
    } catch (e) {
        return { out: String(e.stdout || ''), code: e.status };
    }
}

// A task at build on `route`, holding `claims`, in a project whose
// render.json gives `home` the files under `site/`.
function atBuild(route, claims) {
    const dir = tmp('fankeel-render-gate-');
    run(dir, ['start', '--session', A, '--task', 'a page task', '--route', route]);
    if (!route.startsWith('build')) run(dir, ['stage', 'build', '--session', A]);
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'render.json'), CONF);
    for (const c of claims) registry.addClaim(dir, A, c);
    return dir;
}

function gitIn(dir, args, env) {
    execFileSync('git', args, { cwd: dir, stdio: 'ignore', env: Object.assign({}, process.env, env || {}) });
}

function pageRepo() {
    const dir = tmp('fankeel-render-gate-');
    gitIn(dir, ['init', '-q']);
    gitIn(dir, ['config', 'user.email', 'test@example.invalid']);
    gitIn(dir, ['config', 'user.name', 'test']);
    gitIn(dir, ['config', 'commit.gpgsign', 'false']);
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'render.json'), CONF);
    fs.writeFileSync(path.join(dir, 'base.txt'), 'base\n');
    return dir;
}

function commitFile(dir, rel, env) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), rel + '\n');
    gitIn(dir, ['add', '--', rel]);
    gitIn(dir, ['commit', '-qm', rel], env);
}

function startAt(dir) {
    run(dir, ['start', '--session', A, '--task', 'a page task', '--route', 'build,verify']);
    registry.addClaim(dir, A, 'lib/x.js');
}

module.exports = { A, CONF, run, atBuild, gitIn, pageRepo, commitFile, startAt };
