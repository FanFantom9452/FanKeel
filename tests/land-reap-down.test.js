'use strict';
// land-21 (docs/90-agent/plans/2026-11-26-todo-patrol-design.md §4): the
// process tree under the session's claude process goes at `task.js down`, and
// at `task.js land` for a task with no worktree, which never runs land.js
// clean. What claude started at boot, and claude itself, stay.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawn } = require('node:child_process');
const tmp = require('./tmp.js');

const CFG = tmp('fankeel-reapdown-cfg-');
process.env.CLAUDE_CONFIG_DIR = CFG;
const registry = require('../lib/registry.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'cccccccc-5555-4555-8555-555555555555';
const git = (dir, ...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
const ENV = Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: CFG, FANKEEL_REAP_UNDER_TEST: '1', FANKEEL_BOOT_MS: '1500' });
const task = (dir, args) => execFileSync(process.execPath, [TASK, ...args, '--session', A, '--root', dir, '--claude-dir', CFG],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: ENV });

// A repo with worktree off, and a bounded task started in it.
function started() {
    const dir = tmp('fankeel-reapdown-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'one\n');
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'sessions/\nworktrees/\nstation.bat\nstation.sh\n');
    fs.writeFileSync(path.join(dir, '.fankeel', 'profile.json'), JSON.stringify({ worktree: 'false' }) + '\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'base');
    task(dir, ['start', '--task', 'reap on down', '--class', 'bounded']);
    return dir;
}

// A fake claude: one child at boot (an MCP server's place), and once `go`
// exists, one long-running child (a test or background shell left running).
const FAKE_CLAUDE = [
    "'use strict';",
    "const fs = require('node:fs');",
    "const path = require('node:path');",
    "const { spawn } = require('node:child_process');",
    'const dir = process.argv[2];',
    "const opt = { stdio: 'ignore', windowsHide: true };",
    "const idle = (mark) => spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)', mark], opt);",
    "const pids = { mcp: idle('mcp-stand-in').pid };",
    'const wait = setInterval(() => {',
    "    if (!fs.existsSync(path.join(dir, 'go'))) return;",
    '    clearInterval(wait);',
    "    pids.work = idle('left-running').pid;",
    "    fs.writeFileSync(path.join(dir, 'pids.json'), JSON.stringify(pids));",
    '}, 100);',
    'setInterval(() => {}, 1000);',
].join('\n');

const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return false; } };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (ok, what) => {
    for (let i = 0; i < 100; i++) {
        if (ok()) return;
        await pause(100);
    }
    throw new Error('timed out waiting for ' + what);
};

// Starts the fake claude, points the entry at it, waits past its boot window, starts the work.
async function claudeFor(dir) {
    const helpers = tmp('fankeel-reapdown-fake-');
    fs.writeFileSync(path.join(helpers, 'fake-claude.js'), FAKE_CLAUDE);
    const claude = spawn(process.execPath, [path.join(helpers, 'fake-claude.js'), helpers], { windowsHide: true, stdio: 'ignore' });
    await pause(500);
    assert.ok(registry.update(dir, A, (d) => { d.pid = claude.pid; d.updated = new Date().toISOString(); delete d.key; }));
    await pause(2000);
    fs.writeFileSync(path.join(helpers, 'go'), '');
    await until(() => fs.existsSync(path.join(helpers, 'pids.json')), 'the fake claude to start its work');
    await pause(500);
    return { claude, pids: JSON.parse(fs.readFileSync(path.join(helpers, 'pids.json'), 'utf8')) };
}
const killAll = (pids) => { for (const pid of pids) { try { process.kill(pid, 'SIGKILL'); } catch (e) { /* already gone */ } } };

test('task.js down closes the tree under the session claude process and leaves its boot child @slow', async () => {
    const dir = started();
    const { claude, pids } = await claudeFor(dir);
    try {
        const out = task(dir, ['down']);
        assert.match(out, /^fankeel — stood down: reap on down$/m);
        assert.match(out, new RegExp('^closed ' + pids.work + ' ', 'm'));
        assert.doesNotMatch(out, new RegExp('^closed (' + [pids.mcp, claude.pid].join('|') + ') ', 'm'));
        await until(() => !alive(pids.work), 'the work process to end');
        assert.equal(alive(pids.mcp), true, 'the boot child was closed');
        assert.equal(alive(claude.pid), true, 'claude was closed');
    } finally {
        killAll([pids.work, pids.mcp, claude.pid]);
    }
});

test('task.js land on a task with no worktree closes the same tree @slow', async () => {
    const dir = started();
    const { claude, pids } = await claudeFor(dir);
    try {
        const out = task(dir, ['land', 'keep']);
        assert.match(out, /^fankeel — land: keep/m);
        assert.match(out, new RegExp('^closed ' + pids.work + ' ', 'm'));
        await until(() => !alive(pids.work), 'the work process to end');
        assert.equal(alive(pids.mcp), true, 'the boot child was closed');
        assert.equal(alive(claude.pid), true, 'claude was closed');
    } finally {
        killAll([pids.work, pids.mcp, claude.pid]);
    }
});

test('task.js down with no live claude process lists no processes', () => {
    const dir = started();
    assert.ok(registry.update(dir, A, (d) => { d.pid = 2147483646; }));
    const out = task(dir, ['down']);
    assert.doesNotMatch(out, /^(closed|left) \d+ /m);
    assert.doesNotMatch(out, /^process tree not closed/m);
});
