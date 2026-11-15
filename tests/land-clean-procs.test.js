'use strict';
// Judgement 2026-11-10-land-close-agent-residue: land.js clean closes the node
// processes whose command line names this task's worktree or scratch, and only
// lists one that names the repository alone — it may be another session's.
// Stall-watch design §3 (2026-11-15): it also closes a `tune.js serve` naming
// this task's build dir, and lists one naming only the plugin root, such as
// the shared station, without closing it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { once } = require('node:events');
const { execFileSync, spawn } = require('node:child_process');
const tmp = require('./tmp.js');

const CFG = tmp('fankeel-landproc-cfg-');
process.env.CLAUDE_CONFIG_DIR = CFG;
const land = require('../scripts/land.js');
const registry = require('../lib/registry.js');
const { taskScratch, dirFor } = require('../lib/handoff.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const PLUGIN = path.join(__dirname, '..');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const git = (dir, ...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();

function started(worktree) {
    const dir = tmp('fankeel-landproc-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'one\n');
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'sessions/\nworktrees/\nstation.bat\nstation.sh\n');
    fs.writeFileSync(path.join(dir, '.fankeel', 'profile.json'), JSON.stringify({ worktree }) + '\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'base');
    execFileSync(process.execPath, [TASK, 'start', '--session', A, '--task', 'ship it', '--class', 'bounded', '--root', dir, '--claude-dir', CFG],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: CFG }) });
    return { dir, wt: path.join(dir, '.fankeel', 'worktrees', 'aaaaaaaa') };
}

// A node process that only waits, with `marks` on its command line.
const idler = (...marks) => spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)', ...marks], { windowsHide: true, stdio: 'ignore' });
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return false; } };
const settle = () => new Promise((r) => setTimeout(r, 500));
const ended = (child) => Promise.race([once(child, 'exit'), new Promise((_, no) => setTimeout(() => no(new Error('pid ' + child.pid + ' is still running')), 5000))]);

test('clean closes a process naming the task worktree and lists one naming only the repository @slow', async () => {
    const { dir, wt } = started('true');
    const mine = idler(wt);
    const other = idler(path.join(dir, 'elsewhere.js'));
    try {
        await settle();
        const res = land.main(['clean', '--session', A, '--root', dir]);
        assert.equal(res.code, 0, res.text);
        assert.match(res.text, new RegExp('^closed ' + mine.pid + ' ', 'm'));
        assert.match(res.text, new RegExp('^left ' + other.pid + ' \\d+[mh] ', 'm'));
        assert.equal((res.text.match(/^closed /gm) || []).length, 1, res.text);
        await ended(mine);
        assert.equal(alive(other.pid), true);
    } finally {
        mine.kill();
        other.kill();
    }
});

test('a task with no worktree still closes a process naming its scratch @slow', async () => {
    const { dir } = started('false');
    const scratch = taskScratch(dir, registry.readSession(dir, A));
    const mine = idler(path.join(scratch, 'probe.js'));
    try {
        await settle();
        const res = land.main(['clean', '--session', A, '--root', dir]);
        assert.equal(res.code, 0, res.text);
        assert.match(res.text, new RegExp('^no worktree — nothing to clean\\nclosed ' + mine.pid + ' '));
        await ended(mine);
    } finally {
        mine.kill();
    }
});

test('clean still closes a task process when its worktree directory is already gone @slow', async () => {
    const { dir, wt } = started('true');
    const mine = idler(wt);
    try {
        await settle();
        fs.rmSync(wt, { recursive: true, force: true });
        const res = land.main(['clean', '--session', A, '--root', dir]);
        assert.equal(res.code, 1, res.text);
        assert.match(res.text, /not a worktree any more/);
        assert.match(res.text, new RegExp('^closed ' + mine.pid + ' ', 'm'));
        await ended(mine);
    } finally {
        mine.kill();
    }
});

test('clean closes a tune serve of the task build dir and only lists a station run from the plugin @slow', async () => {
    const { dir } = started('false');
    const build = dirFor(dir, registry.readSession(dir, A));
    const tune = idler(path.join(PLUGIN, 'scripts', 'tune.js'), 'serve', path.join(build, 'mockup'));
    const note = idler(path.join(build, 'report.md'));
    const station = idler(path.join(PLUGIN, 'scripts', 'station.js'), 'serve');
    try {
        await settle();
        const res = land.main(['clean', '--session', A, '--root', dir]);
        assert.equal(res.code, 0, res.text);
        assert.match(res.text, new RegExp('^closed ' + tune.pid + ' ', 'm'));
        assert.match(res.text, new RegExp('^left ' + note.pid + ' \\d+[mh] ', 'm'));
        assert.match(res.text, new RegExp('^left ' + station.pid + ' \\d+[mh] .*\\(shared station\\)$', 'm'));
        assert.equal((res.text.match(/^closed /gm) || []).length, 1, res.text);
        await ended(tune);
        assert.equal(alive(note.pid), true);
        assert.equal(alive(station.pid), true);
    } finally {
        tune.kill();
        note.kill();
        station.kill();
    }
});

test('clean says so when the process listing fails @slow', () => {
    const { dir } = started('false');
    process.env.FANKEEL_REAP_BIN = 'fankeel-no-such-binary';
    try {
        const res = land.main(['clean', '--session', A, '--root', dir]);
        assert.match(res.text, /^could not list processes: /m);
    } finally {
        delete process.env.FANKEEL_REAP_BIN;
    }
});
