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

const reap = require('../lib/reap.js');
const until = async (ok, what) => {
    for (let i = 0; i < 100; i++) {
        if (ok()) return;
        await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error('timed out waiting for ' + what);
};

// land-21: the ppid walk land.js clean closes a session's tree with.
test('descendants walks the ppid tree, leaves out an excepted subtree, a reused pid and a loop', () => {
    const P = (pid, ppid, started) => ({ pid, ppid, started, name: 'x', cmd: '' });
    const procs = [P(10, 1, 100), P(11, 10, 200), P(12, 11, 300), P(13, 10, 200), P(14, 13, 250), P(15, 10, 50), P(16, 17, 400), P(17, 16, 400)];
    const sorted = (a) => a.slice().sort((x, y) => x - y);
    assert.deepEqual(sorted(reap.descendants(procs, 10)), [11, 12, 13, 14]);
    assert.deepEqual(sorted(reap.descendants(procs, 10, [13])), [11, 12]);
    assert.deepEqual(reap.descendants(procs, 16), [17]);
    assert.deepEqual(reap.descendants(procs, 99), []);
});

test("processes('*') lists every image, each with a pid, a ppid and a string cmd @slow", () => {
    const all = reap.processes('*');
    const me = all.find((p) => p.pid === process.pid);
    assert.ok(me, 'this test process is listed');
    assert.equal(me.ppid, process.ppid);
    assert.ok(all.every((p) => Number.isInteger(p.pid) && typeof p.cmd === 'string'));
    assert.ok(new Set(all.map((p) => p.name)).size > 1, 'more than one image name');
});

// land-21 完成條件: a fake claude starts, after its boot window, a `--test`
// run in the main checkout with a browser stand-in under it, a long-running
// process of another image (the background shell's place) and a station serve;
// the child it starts at boot stands for an MCP server. A process outside it
// stands for another session.
const FAKE_TEST = [
    "'use strict';",
    "const fs = require('node:fs');",
    "const { spawn } = require('node:child_process');",
    'const [out, profile] = process.argv.slice(2);',
    "const chrome = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)', '--', '--headless=new', '--user-data-dir=' + profile], { stdio: 'ignore', windowsHide: true });",
    'fs.writeFileSync(out, JSON.stringify({ chrome: chrome.pid }));',
    'setInterval(() => {}, 1000);',
].join('\n');
const FAKE_CLAUDE = [
    "'use strict';",
    "const fs = require('node:fs');",
    "const path = require('node:path');",
    "const { spawn } = require('node:child_process');",
    'const [dir, plugin, repo] = process.argv.slice(2);',
    "const opt = { stdio: 'ignore', windowsHide: true };",
    "const idle = (...marks) => spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)', ...marks], opt);",
    "const pids = { mcp: idle('mcp-stand-in').pid };",
    'const wait = setInterval(() => {',
    "    if (!fs.existsSync(path.join(dir, 'go'))) return;",
    '    clearInterval(wait);',
    "    pids.test = spawn(process.execPath, [path.join(dir, 'fake-test.js'), path.join(dir, 'test.json'), path.join(dir, 'fankeel-budget-chrome-x'), '--test'], { ...opt, cwd: repo }).pid;",
    "    pids.sleep = (process.platform === 'win32' ? spawn('ping', ['-n', '3600', '127.0.0.1'], opt) : spawn('sleep', ['3600'], opt)).pid;",
    "    pids.station = idle(path.join(plugin, 'scripts', 'station.js'), 'serve').pid;",
    "    fs.writeFileSync(path.join(dir, 'pids.json'), JSON.stringify(pids));",
    '}, 100);',
    'setInterval(() => {}, 1000);',
].join('\n');

test('clean closes the tree under the session claude process, and leaves its boot children, the station and another session @slow', async () => {
    const { dir } = started('false');
    const helpers = tmp('fankeel-landproc-fake-');
    fs.writeFileSync(path.join(helpers, 'fake-test.js'), FAKE_TEST);
    fs.writeFileSync(path.join(helpers, 'fake-claude.js'), FAKE_CLAUDE);
    const claude = spawn(process.execPath, [path.join(helpers, 'fake-claude.js'), helpers, PLUGIN, dir], { windowsHide: true, stdio: 'ignore' });
    const other = idler(path.join(dir, 'elsewhere.js'));
    const read = (f) => JSON.parse(fs.readFileSync(path.join(helpers, f), 'utf8'));
    let pids = {};
    let kid = {};
    process.env.FANKEEL_BOOT_MS = '1500';
    try {
        await settle();
        assert.ok(registry.update(dir, A, (d) => { d.pid = claude.pid; d.updated = new Date().toISOString(); delete d.key; }));
        await new Promise((r) => setTimeout(r, 2000));
        fs.writeFileSync(path.join(helpers, 'go'), '');
        await until(() => fs.existsSync(path.join(helpers, 'pids.json')) && fs.existsSync(path.join(helpers, 'test.json')), 'the fake claude to start its work');
        pids = read('pids.json');
        kid = read('test.json');
        await settle();
        const res = land.main(['clean', '--session', A, '--root', dir]);
        assert.equal(res.code, 0, res.text);
        for (const pid of [pids.test, kid.chrome, pids.sleep]) assert.match(res.text, new RegExp('^closed ' + pid + ' ', 'm'));
        assert.match(res.text, new RegExp('^left ' + pids.station + ' \\d+[mh] .*\\(shared station\\)$', 'm'));
        assert.doesNotMatch(res.text, new RegExp('^closed (' + [pids.mcp, claude.pid, other.pid, pids.station].join('|') + ') ', 'm'));
        await until(() => ![pids.test, kid.chrome, pids.sleep].some(alive), 'the tree to end');
        for (const pid of [pids.mcp, pids.station, other.pid, claude.pid]) assert.equal(alive(pid), true, 'pid ' + pid + ' was closed');
    } finally {
        delete process.env.FANKEEL_BOOT_MS;
        for (const pid of [pids.mcp, pids.test, pids.sleep, pids.station, kid.chrome, other.pid, claude.pid]) {
            try { process.kill(pid, 'SIGKILL'); } catch (e) { /* already gone */ }
        }
    }
});

// A background shell under claude that started the station: taskkill /T on
// the shell would take the station with it.
const FAKE_SHELL_CLAUDE = [
    "'use strict';",
    "const fs = require('node:fs');",
    "const path = require('node:path');",
    "const { spawn } = require('node:child_process');",
    'const [dir, plugin] = process.argv.slice(2);',
    "const opt = { stdio: 'ignore', windowsHide: true };",
    'const wait = setInterval(() => {',
    "    if (!fs.existsSync(path.join(dir, 'go'))) return;",
    '    clearInterval(wait);',
    "    const pid = spawn(process.execPath, [path.join(dir, 'fake-shell.js'), path.join(plugin, 'scripts', 'station.js'), path.join(dir, 'station.json')], opt).pid;",
    "    fs.writeFileSync(path.join(dir, 'pids.json'), JSON.stringify({ shell: pid }));",
    '}, 100);',
    'setInterval(() => {}, 1000);',
].join('\n');
const FAKE_SHELL = [
    "'use strict';",
    "const { spawn } = require('node:child_process');",
    'const [station, out] = process.argv.slice(2);',
        // detached: libuv puts a non-detached child in a kill-on-close job on
    // win32, so it would die with this node shell where a real shell's would not.
    "const s = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)', station, 'serve'], { stdio: 'ignore', windowsHide: true, detached: true });",
    "require('node:fs').writeFileSync(out, JSON.stringify({ station: s.pid }));",
    'setInterval(() => {}, 1000);',
].join('\n');

test('clean closes a background shell under claude and leaves the station it started @slow', async () => {
    const { dir } = started('false');
    const helpers = tmp('fankeel-landproc-fake-');
    fs.writeFileSync(path.join(helpers, 'fake-shell.js'), FAKE_SHELL);
    fs.writeFileSync(path.join(helpers, 'fake-claude.js'), FAKE_SHELL_CLAUDE);
    const claude = spawn(process.execPath, [path.join(helpers, 'fake-claude.js'), helpers, PLUGIN], { windowsHide: true, stdio: 'ignore' });
    const read = (f) => JSON.parse(fs.readFileSync(path.join(helpers, f), 'utf8'));
    let pids = {};
    let kid = {};
    process.env.FANKEEL_BOOT_MS = '1500';
    try {
        await settle();
        assert.ok(registry.update(dir, A, (d) => { d.pid = claude.pid; d.updated = new Date().toISOString(); delete d.key; }));
        await new Promise((r) => setTimeout(r, 2000));
        fs.writeFileSync(path.join(helpers, 'go'), '');
        await until(() => fs.existsSync(path.join(helpers, 'pids.json')) && fs.existsSync(path.join(helpers, 'station.json')), 'the shell to start the station');
        pids = read('pids.json');
        kid = read('station.json');
        await settle();
        const res = land.main(['clean', '--session', A, '--root', dir]);
        assert.equal(res.code, 0, res.text);
        assert.match(res.text, new RegExp('^closed ' + pids.shell + ' ', 'm'));
        assert.match(res.text, new RegExp('^left ' + kid.station + ' \\d+[mh] .*\\(shared station\\)$', 'm'));
        await until(() => !alive(pids.shell), 'the shell to end');
        await settle();
        assert.equal(alive(kid.station), true, 'the shared station was closed with its parent');
    } finally {
        delete process.env.FANKEEL_BOOT_MS;
        for (const pid of [pids.shell, kid.station, claude.pid]) {
            try { process.kill(pid, 'SIGKILL'); } catch (e) { /* already gone */ }
        }
    }
});

test('a registry pid that is not alive closes no tree and says why @slow', () => {
    const { dir } = started('false');
    assert.ok(registry.update(dir, A, (d) => { d.pid = 2147483646; d.updated = new Date().toISOString(); }));
    const res = land.main(['clean', '--session', A, '--root', dir]);
    assert.equal(res.code, 0, res.text);
    assert.match(res.text, /^process tree not closed: no live claude process for this session$/m);
});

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
