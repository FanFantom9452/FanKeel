#!/usr/bin/env node
'use strict';
// scripts/suite.js: run the suite once — the whole of it, or with --fast the set
// without the tests named @slow — and record it for `task.js land`.
//
//   node scripts/suite.js --session <id> --wait <sha> [--max <s>] [--root <dir>] [--tree <dir>]
//   node scripts/suite.js --session <id> [--command "<test command>"] [--root <dir>] [--tree <dir>] [--check] [--fast] [--coverage] [--no-release]
//   node scripts/suite.js --nightly [--tree <dir>] [--command "<test command>"]
//
// Prints one line — `suite: <pass> pass, <fail> fail @ <sha8>`, or `suite: ok @ <sha8>`
// / `suite: red @ <sha8>` for a runner that is not node --test — writes
// .fankeel/build/task-<started>/suite.json, and exits 0 for a green suite, 1 for
// a red one, no active entry, a worktree that is gone or a usage error. The
// suite runs in --tree when given — a worktree the entry does not record, whose
// path then goes into suite.json as `tree` — else the entry's worktree when it
// has one, else the project root; the sha is that tree's HEAD.
// A node --test run red in up to ten test files is run again file by file,
// each alone (lib/suite.js retryOnce); if every one passes, the record is
// green, carries `retried` and `flaky`, and the line says `— retried <files>
// alone, passed: <names>`. A file still red alone keeps the run red, its
// names alone in `failed`, and is named in `redFiles` and on the line.
// A red run whose failing tests are mostly a subprocess ETIMEDOUT, at least three of
// them, is a machine stall (flaky-8): the line adds ` — machine stall: <n> of <m> red
// tests hit a subprocess ETIMEDOUT; busiest now: <three processes>`, from one
// scripts/stall.js snap, and suite.json keeps it under `stall` { timedOut, red, top, error? }.
// The command is --command, else that tree's package.json test script.
// --check runs no test and writes nothing: it asks lib/suite.js's blocker whether
// the record already made still stands, and prints `suite: record stands @ <sha8>`
// or `suite: no suite to run` with exit 0, `suite: <why not>` with exit 1.
//   node scripts/suite.js --session <id> --baseline <sha> [--command "<cmd>"] [--root <dir>] [--tree <dir>]
// --baseline runs this tree's command in a clean detached worktree at <sha> and keeps
// it under `baseline` in suite.json (land-14); --check then stands on a red record
// whose every red test was red there too, saying ` — red as at base <sha8>: <names>`.
// suite-11: every clean checkout — --baseline's and the whole run's — gets this tree's
// node_modules linked in (linkModules), top level and beside each package.json one level
// down, and the links come off before the checkout is removed.
// --baseline also keeps what the base run skipped in suite-base-skipped.json beside
// suite.json, and names a red test of the last run here that the base skipped as
// ` — not run at base: <names>`; a refused --check names them the same way.
// --concurrency <n|share> passes node --test --test-concurrency: a whole number of
// workers, or a share between 0 and 1 of os.availableParallelism(); without it,
// .fankeel/suite.json's `concurrency` key, else node's own default (test-19).
// At the land stage (the entry's stage) a run is refused when code changed since the last
// `chore: <x.y.z>` release commit and package.json still carries that number (lib/release.js
// unbumped) — land bumps first, except on a fk/ branch (a task's own worktree), which bumps after
// `land.js merge`, on main. --no-release skips the check for a land that does not release;
// --fast at land prints a warning to stderr, since land refuses a fast record.
// A run also checks FANKEEL_BROWSER: unset prints a warning on stderr (render tests then fall
// back to Edge), set to something that is not a file is refused. --check, --wait and --nightly
// run no test of this tree's and skip it.
// --fast runs package.json's test:fast — the suite without the tests named
// @slow — and records fast: true, which land refuses; with no test:fast it
// runs test and says so. The run waits on lib/suitelock.js's machine-wide
// lock while another suite.js holds it, keeps that lock's `out` fresh while its
// suite prints, and gives its command
// FANKEEL_SUITE_HELD so a suite.js inside that run takes no lock.
// A tree holding .fankeel/suite.json with a non-empty `daily` (lib/suite.js
// declared) runs that tier instead of package.json's test or test:fast: each
// entry in order with its dir as cwd, red at the first red entry, which the line
// names as ` — red at <dir>: <run>`. --fast runs the same tier and still records
// fast: true; --command still wins; a file that does not parse is refused.
// --nightly runs the `nightly` tier for a CI schedule: no session, no record,
// in --tree or else the working directory.
// --fast also skips the tests named @docs (lib/suite.js skipDocs, suite-8):
// they read the live docs tree, so another session's unfiled report turned
// everyone's fast run red. --docs runs the `docs` tier of .fankeel/suite.json
// the way --nightly runs its own — no session, no record — and land's whole
// run still holds them.
// --wait <sha> runs nothing: it blocks until this entry's record is at <sha>
// (a hex prefix, or anything git rev-parse reads in the tree) and no suite.js
// for this session holds the lock, then prints that record's line and exits 0
// green, 1 red. A whole fast suite takes 9-13 minutes, over the 10-minute cap
// on a foreground Bash call, so one call blocks for at most 8.5 minutes
// (--max <s> lowers it) and then prints `suite: still running @ <sha8>` with
// exit 3: call it again. With no lock held and no record at <sha> after a
// minute, it prints `suite: no run at <sha8>` with exit 1. A stage agent that
// starts the suite in the background blocks on this before it ends its turn,
// because a background shell does not reliably wake it (2026-11-04).
//   node scripts/suite.js --task-baseline --plan <f> [--root <dir>] [--tree <dir>]
//   node scripts/suite.js --task <base>..<sha> --plan <f> --n <n> [--root <dir>] [--tree <dir>]
// The `task` tier of .fankeel/suite.json (docs/99-archive/2026-11-16-task-check-design.md
// 做法 1, 3, 4) needs no session and takes no lock: every entry runs to the end
// under lib/suite.js TASK_TIMEOUT_MS each. --task-baseline records where the
// build starts; --task runs the entries the range touched, judges them against
// that, adds lib/lenses.js suppressionsFor's verdict on the range's diff and
// keeps the Run under <sha> in task-check.json beside the plan's ledger.
// --plan is read under the registry root, as scripts/ledger.js reads it (entry-6 (3)).
// --task-baseline is refused, exit 2, once task-check.json holds a run (entry-6 (1)).
// --task is refused, exit 2, when HEAD is not <sha>, when .fankeel/suite.json or a
// task entry's dir holds uncommitted changes (entry-6 (5)), or when the range
// changes the task tier, which is judged as it stood at <base> (entry-6 (4)).
// Exit: pass 0, red 1, usage 2; no task tier prints `task-check: no task tier`, exit 0.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { parseArgs } = require('node:util');
const registry = require('../lib/registry.js');
const docs = require('../lib/docs.js');
const suite = require('../lib/suite.js');
const lock = require('../lib/suitelock.js');
const { execFileSync, spawnSync } = require('node:child_process');
const { readObject } = require('../lib/json.js');
const { worktreeOf } = require('../lib/guard.js');
const release = require('../lib/release.js');
const { isRange, taskCheckPath } = require('../lib/ledger.js');
const { realPath } = require('../lib/shots.js');
const { parsePlan } = require('../lib/plantasks.js');
const { suppressionsFor, droppedBans } = require('../lib/lenses.js');

// The one line a waiting run prints: who holds the lock, where, since when and
// how long ago its suite last printed — or, stuck, that the lock is dead and
// could not be removed.
function waitLine(h, file, stuck, now = Date.now()) {
    if (stuck) return 'suite: waiting — lock ' + file + ' is stale and could not be removed; delete it by hand';
    if (h.unreadable) return 'suite: waiting — lock ' + file + ' is being written';
    const at = new Date(h.at);
    const since = String(at.getHours()).padStart(2, '0') + ':' + String(at.getMinutes()).padStart(2, '0');
    const printed = Number.isFinite(h.out) ? '; last output ' + Math.floor((now - h.out) / 60000) + ' min ago' : '; no output recorded yet';
    return 'suite: waiting — pid ' + h.pid + (h.session ? ' (session ' + h.session + ')' : '') + ' has run the suite in ' + (h.tree || '?') + ' since ' + since + printed + '; lock ' + file;
}

const DAILY = '.fankeel/suite.json daily';

// Run fn under lib/suitelock.js's machine-wide lock — unless FANKEEL_SUITE_HELD
// says the suite that spawned this one holds it — with the env and lock that
// runSuite takes. A lock left behind is cleared once this pid is gone; losing
// the record of a suite that already ran is worse, so a failed release is said
// and not thrown.
function withLock(owner, fn) {
    const lockAt = lock.lockFile();
    const held = process.env.FANKEEL_SUITE_HELD === lockAt ? null
        : lock.acquire({ file: lockAt, owner, onWait: (h, stuck) => process.stdout.write(waitLine(h, lockAt, stuck) + '\n') });
    try {
        return fn({ FANKEEL_SUITE_HELD: lockAt }, held ? { file: lockAt, pid: held.pid, at: held.at } : null);
    } finally {
        try { if (held) held.release(); } catch (e) { process.stderr.write('suite: could not remove the lock ' + lockAt + ' (' + e.code + ')\n'); }
    }
}

// The run's one line: node --test's totals where it gave them, else ok or red;
// for a suite.json tier, the entry that was red.
function lineOf(result) {
    const sha = result.sha ? result.sha.slice(0, 8) : 'no repo';
    const head = result.pass != null
        ? 'suite: ' + result.pass + ' pass, ' + result.fail + ' fail @ ' + sha
        : 'suite: ' + (result.ok ? 'ok' : 'red') + ' @ ' + sha;
    return head + (result.redAt ? ' — red at ' + result.redAt.dir + ': ' + result.redAt.run : '');
}

// flaky-8: a red run whose failing tests mostly died on a subprocess ETIMEDOUT
// — tests/subprocess-timeout.js gives every synchronous child 120 s — is the
// machine stalling, not the code. STALL_MIN keeps one or two slow children
// from calling a real red a stall.
const STALL_MIN = 3;
const TIMED_OUT = /\bETIMEDOUT\b/;
const STALL_SNAP_MS = 60000;
const TOP_N = 3;

// The failing leaves of node --test TAP, each with the yaml block under it, by
// the leaf rule of lib/suite.js scanLeaves, which that module does not export:
// a parent prints after its children, so a point shallower than the last is not a leaf.
function redBlocks(text) {
    const out = [];
    let prev = -1;
    let open = null;
    for (const line of String(text).split(/\r?\n/)) {
        const point = /^(\s*)(not )?ok \d+ - (.+)$/.exec(line);
        if (point) {
            const indent = point[1].length;
            open = null;
            if (point[2] && indent >= prev && !/\s#\s*(TODO|SKIP)\b/i.test(point[3])) {
                open = { name: point[3], body: '' };
                out.push(open);
            }
            prev = indent;
            continue;
        }
        if (open) open.body += line + '\n';
    }
    return out;
}

// { timedOut, red } where ETIMEDOUT is in more than half the failing leaves and
// in at least STALL_MIN of them, else null. A green run, a retried-green one and
// a runner that printed no TAP are never a stall.
function stallOf(result) {
    if (!result || result.ok === true || typeof result.stdout !== 'string' || !result.stdout) return null;
    const red = redBlocks(result.stdout);
    const timedOut = red.filter((b) => TIMED_OUT.test(b.body)).length;
    if (timedOut < STALL_MIN || timedOut * 2 <= red.length) return null;
    return { timedOut, red: red.length };
}

// The three busiest processes now, from one `scripts/stall.js snap` — two samples
// 2 s apart, ranked by the cpu spent between them (lib/stall.js busiest) — read
// back from the record file its line names. { top: [{ name, pid, cpu, mem }], file }
// or { top: [], error }. run is spawnSync; a test hands in its own.
function busiestNow(tree, run = spawnSync) {
    const r = run(process.execPath, [path.join(__dirname, 'stall.js'), 'snap', '--repo', tree], { encoding: 'utf8', windowsHide: true, timeout: STALL_SNAP_MS });
    if (!r || r.status !== 0) {
        const why = r && r.error ? (r.error.code || r.error.message) : 'exited ' + (r ? r.status : '?');
        return { top: [], error: 'stall.js snap ' + why };
    }
    const out = String(r.stdout || '').trim();
    const at = out.lastIndexOf(' — ');
    const file = at >= 0 ? out.slice(at + 3).trim() : '';
    let rec = null;
    try {
        const lines = fs.readFileSync(file, 'utf8').trim().split(/\r?\n/);
        rec = JSON.parse(lines[lines.length - 1]);
    } catch (e) {
        return { top: [], error: 'no snapshot readable at ' + (file || '(no path printed)') };
    }
    const top = (Array.isArray(rec.top) ? rec.top : []).slice(0, TOP_N)
        .map((p) => ({ name: String(p.name || '?'), pid: p.pid, cpu: Number(p.cpu) || 0, mem: Number(p.mem) || 0 }));
    return { top, file };
}

// ` — machine stall: <n> of <m> red tests hit a subprocess ETIMEDOUT; busiest now:
// <name> (pid <pid>) <cpu>% cpu, ...`, or '' with no stall. busy is busiestNow's
// answer or a recorded `stall`, which carries the same top and error.
function stallLine(stall, busy) {
    if (!stall) return '';
    const b = busy || {};
    const top = Array.isArray(b.top) ? b.top : [];
    const names = top.length
        ? top.map((p) => p.name + ' (pid ' + p.pid + ') ' + p.cpu + '% cpu').join(', ')
        : 'unknown — ' + (b.error || 'no snapshot');
    return ' — machine stall: ' + stall.timedOut + ' of ' + stall.red + ' red tests hit a subprocess ETIMEDOUT; busiest now: ' + names;
}

const WAIT_MS = 8.5 * 60 * 1000;
const WAIT_GRACE_MS = 60 * 1000;
const WAIT_POLL_MS = 1000;
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

function shaIn(tree, given) {
    if (/^[0-9a-f]{7,40}$/i.test(given)) return given.toLowerCase();
    try {
        return execFileSync('git', ['rev-parse', '--verify', '--quiet', given + '^{commit}'], { cwd: tree, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true }).trim() || null;
    } catch (e) {
        return null;
    }
}

// --wait: see the header. The lock counts only while its pid lives; a record
// that is being rewritten (unreadable) is read again on the next poll.
function waitForRun(values, root, data, tree) {
    if (typeof values.wait !== 'string' || !values.wait) return { text: 'suite: --wait needs a commit — the sha the suite runs at.', ok: false };
    const max = values.max === undefined ? WAIT_MS : Number(values.max) * 1000;
    if (!(max > 0)) return { text: 'suite: --max needs a number of seconds above 0.', ok: false };
    const sha = shaIn(tree, values.wait);
    if (!sha) return { text: 'suite: --wait ' + values.wait + ' is not a commit in ' + tree, ok: false };
    const lockAt = lock.lockFile();
    const start = Date.now();
    for (;;) {
        const h = readObject(lockAt);
        const held = Boolean(h) && lock.alive(h.pid);
        const rec = suite.readRecord(root, data);
        const atSha = Boolean(rec) && typeof rec.sha === 'string' && rec.sha.startsWith(sha);
        if (atSha && !(held && h.session === values.session)) {
            const failed = rec.ok !== true && Array.isArray(rec.failed) && rec.failed.length ? ' — failed: ' + rec.failed.slice(0, 5).join('; ') : '';
            return { text: lineOf(rec) + stallLine(rec.stall, rec.stall) + failed, ok: rec.ok === true };
        }
        const spent = Date.now() - start;
        if (!held && spent >= Math.min(WAIT_GRACE_MS, max)) {
            return { text: 'suite: no run at ' + sha.slice(0, 8) + ' is going or recorded — start `suite.js --session ' + values.session + '` again, then --wait.', ok: false };
        }
        if (spent >= max) {
            return { text: 'suite: still running @ ' + sha.slice(0, 8) + ' after ' + Math.round(spent / 1000) + ' s — run the same --wait again, in the foreground.', ok: false, code: 3 };
        }
        sleep(Math.min(WAIT_POLL_MS, max - spent));
    }
}

// --nightly and --docs: one tier of .fankeel/suite.json — nightly for a CI
// schedule (the nightly CI template under assets/ci/), docs for the tests that
// read the live docs tree (suite-8). It needs no session and writes no record —
// land judges the whole run — and runs in --tree, else the working directory.
// --command still wins over the file.
function declaredOnly(values, tier) {
    if (values.tree !== undefined && typeof values.tree !== 'string') return { text: 'suite: --tree needs a directory.', ok: false };
    const tree = path.resolve(values.tree || process.cwd());
    if (!fs.existsSync(tree)) return { text: 'suite: --tree ' + values.tree + ' does not exist', ok: false };
    let decl = null;
    if (!values.command) {
        decl = suite.declared(tree);
        if (!decl) return { text: 'suite: --' + tier + ' needs .fankeel/suite.json in ' + tree, ok: false };
        if (decl.error) return { text: 'suite: ' + decl.error, ok: false };
        if (!decl[tier].length) return { text: 'suite: .fankeel/suite.json has no ' + tier + ' entries', ok: false };
    }
    const result = withLock({ tree, command: values.command || '.fankeel/suite.json ' + tier }, (env, held) => (decl
        ? suite.runDeclared(tree, tier, decl[tier], env, { lock: held })
        : suite.runSuite(tree, values.command, env, { lock: held })));
    return { text: lineOf(result) + ' (' + tier + ': not recorded)', ok: result.ok };
}

function nightly(values) {
    return declaredOnly(values, 'nightly');
}

// On a red run, one line per live neighbour whose claims hold a path:line the
// failing tests point at, ahead of the result line.
function ownerLines(root, tree, file, result, selfId, ranIn) {
    if (result.ok || !file || !fs.existsSync(suite.tapPath(file))) return '';
    let tap = fs.readFileSync(suite.tapPath(file), 'utf8');
    // A clean run's stacks name the temp checkout, gone by now; claims are in tree's terms.
    if (ranIn) {
        const parts = ranIn.split(/[\\/]+/).map((d) => d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        tap = tap.replace(new RegExp(parts.join('[\\\\/]+'), 'gi'), () => tree);
    }
    const owners = suite.redOwners(root, tree, tap, selfId);
    return owners.map((o) => 'suite: red at ' + o.path + ':' + o.line + ' — owned by ' + o.sessionId.slice(0, 8) + ' (' + o.task + ') @ ' + o.stage + (o.host ? ' — host ' + o.host : '') + '\n').join('');
}

// suite-4: the suite's render tests start whatever scripts/render.js finds, and without
// FANKEEL_BROWSER that is Edge, where they fail and read as "the environment". Unset is a
// warning; set to something that is not a file is a refusal. Checked on every run, because the
// scripts the suite runs are not listed here to say which of them render.
function browserProblem(env) {
    const given = env.FANKEEL_BROWSER;
    if (!given) return { warn: 'FANKEEL_BROWSER is not set — render tests fall back to Edge or Chrome and may fail on a machine where they differ; set it to the full path of chrome.exe' };
    let isFile = false;
    try { isFile = fs.statSync(given).isFile(); } catch (e) { /* not there */ }
    return isFile ? null : { error: 'FANKEEL_BROWSER is set to ' + given + ', which is not a file — set it to the full path of chrome.exe' };
}

// Checks made before a run starts, in this order. Returns the refusal as a result, else null.
// A note that does not stop the run goes to stderr, so main()'s text keeps its shape.
function preflight(values, data, tree) {
    if (data.stage === 'land' && !values['no-release']) {
        const why = release.unbumped(tree);
        if (why) return { text: 'suite: ' + why, ok: false };
    }
    const browser = browserProblem(process.env);
    if (browser && browser.error) return { text: 'suite: ' + browser.error, ok: false };
    if (browser) process.stderr.write('suite: ' + browser.warn + '\n');
    if (data.stage === 'land' && values.fast) {
        process.stderr.write('suite: --fast at the land stage — land refuses a fast record; run it without --fast\n');
    }
    return null;
}

// land-14: the commit --baseline names, read in tree — the full sha, or null.
function commitIn(tree, given) {
    try {
        return execFileSync('git', ['rev-parse', '--verify', '--quiet', given + '^{commit}'], { cwd: tree, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true }).trim() || null;
    } catch (e) {
        return null;
    }
}

const BASE_NAMES = 10;

// suite-11: the names a node --test TAP run skipped — its `ok N - <name> # SKIP` points —
// once each, in the order they came.
function skippedNames(text) {
    const out = [];
    for (const line of String(text || '').split(/\r?\n/)) {
        const m = /^\s*ok \d+ - (.+?)\s+#\s*SKIP\b/i.exec(line);
        if (m && !out.includes(m[1])) out.push(m[1]);
    }
    return out;
}

// suite-11: beside suite.json, what the last --baseline run skipped: { sha, skipped }.
const skipsPath = (file) => path.join(path.dirname(file), 'suite-base-skipped.json');

// suite-11: on a refused --check, the red names not red at the base that the base run
// skipped rather than passed — ` — not run at base <sha8> (skipped there, so not this
// branch's): <names> — …` — or ''. lib/suite.js blocker still refuses them: land's
// check is its, and this line only says what the base could not see.
function notRunAtBase(root, data, projectRoot) {
    const rec = suite.readRecord(root, data);
    const file = suite.recordPath(root, data);
    if (!rec || rec.unreadable || !file) return '';
    const cmp = suite.againstBase(rec, projectRoot);
    const kept = readObject(skipsPath(file));
    if (!cmp || !kept || kept.sha !== cmp.base || !Array.isArray(kept.skipped)) return '';
    const names = cmp.fresh.filter((n) => kept.skipped.includes(n));
    if (!names.length) return '';
    return ' — not run at base ' + cmp.base.slice(0, 8) + " (skipped there, so not this branch's): " + names.join('; ')
        + ' — the base checkout lacked what they skip without; install it in ' + projectRoot + ' so suite.js links it in, then run --baseline again';
}

// suite-11: the node_modules directories tree has and a clean checkout lacks — at the
// top and one directory down, beside a package.json the checkout holds — linked into
// dir (a junction on Windows, which needs no rights), so a test that skips without its
// packages, as tests/station-v2-ui.test.js does, runs there as it runs here.
// Returns the links made, for unlinkModules; one that cannot be made is said on stderr.
function linkModules(tree, dir) {
    const made = [];
    const subs = [''];
    try {
        for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
            if (d.isDirectory() && d.name !== '.git' && d.name !== 'node_modules') subs.push(d.name);
        }
    } catch (e) {
        process.stderr.write('suite: could not read ' + dir + ' to link node_modules (' + e.code + ') — tests that need it are skipped there\n');
        return made;
    }
    for (const sub of subs) {
        if (!fs.existsSync(path.join(dir, sub, 'package.json'))) continue;
        const from = path.join(tree, sub, 'node_modules');
        const to = path.join(dir, sub, 'node_modules');
        let isDir = false;
        try { isDir = fs.statSync(from).isDirectory(); } catch (e) { /* not installed here */ }
        if (!isDir || fs.existsSync(to)) continue;
        try {
            fs.symlinkSync(from, to, 'junction');
            made.push(to);
        } catch (e) {
            process.stderr.write('suite: could not link ' + from + ' into the clean checkout (' + e.code + ') — tests that need it are skipped there\n');
        }
    }
    return made;
}

// The links linkModules made, removed as links — never through them — before the
// checkout is. Returns the ones that would not come off.
function unlinkModules(links) {
    const stuck = [];
    for (const l of links) {
        try {
            fs.unlinkSync(l);
        } catch (e) {
            try { fs.rmdirSync(l); } catch (e2) { stuck.push(l); }
        }
    }
    return stuck;
}

// Run fn(dir) in a detached worktree of tree's repository at sha, removed after.
// prep(dir), if given, returns a refusal text or null. Returns { value } or { fail }.
function inCleanTree(tree, sha, prep, fn) {
    const parent = fs.mkdtempSync(path.join(os.tmpdir(), 'fankeel-base-'));
    const base = path.join(parent, 'tree');
    try {
        execFileSync('git', ['worktree', 'add', '--detach', '--quiet', base, sha], { cwd: tree, stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
    } catch (e) {
        fs.rmSync(parent, { recursive: true, force: true });
        return { fail: 'suite: git worktree add at ' + sha.slice(0, 8) + ' failed — ' + String(e.stderr || e.message).trim().split(/\r?\n/)[0] };
    }
    let links = [];
    try {
        links = linkModules(tree, base);
        const why = prep ? prep(base) : null;
        return why ? { fail: why } : { value: fn(base) };
    } finally {
        const stuck = unlinkModules(links);
        if (stuck.length) {
            process.stderr.write('suite: left the base worktree ' + base + ' in place — ' + stuck.join(', ') + ' would not come off, and removing the tree through a link would empty what it points at; remove the link by hand, then git worktree remove --force ' + base + '\n');
        } else {
            try {
                execFileSync('git', ['worktree', 'remove', '--force', base], { cwd: tree, stdio: 'ignore', windowsHide: true });
            } catch (e) {
                process.stderr.write('suite: could not remove the base worktree ' + base + ' — run git worktree remove --force ' + base + ', then git worktree prune\n');
            }
            try { fs.rmSync(parent, { recursive: true, force: true }); } catch (e) { /* the line above names it */ }
        }
    }
}

// --baseline mine: undo, without committing, this session's commits since it started
// — the ones carrying its Fankeel-Session trailer, newest first.
function revertMine(dir, session, started) {
    const log = execFileSync('git', ['log', '--no-merges', '--format=%H', '--since=' + started, '--grep=^Fankeel-Session: ' + session], { cwd: dir, encoding: 'utf8', windowsHide: true });
    const shas = log.split(/\r?\n/).filter(Boolean);
    if (!shas.length) return null;
    try {
        execFileSync('git', ['revert', '--no-commit', ...shas], { cwd: dir, stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
    } catch (e) {
        const st = execFileSync('git', ['status', '--porcelain'], { cwd: dir, encoding: 'utf8', windowsHide: true });
        const hit = st.split(/\r?\n/).find((l) => /^(UU|AA|DU|UD|AU|UA|DD) /.test(l));
        return 'baseline mine: revert conflict — ' + (hit ? hit.slice(3) : String(e.stderr || e.message).trim().split(/\r?\n/)[0]);
    }
    return null;
}

// The index files every session appends a line to — lib/plantasks.js INDEX_FILES,
// which that module does not export: an uncommitted line there is as likely a
// neighbour's as this session's.
const SHARED_INDEX = ['TODO.md', 'docs/README.md'];

// Claimed files git sees as changed, untracked or staged but not committed: a clean
// run cannot see them. suite-10: git cannot say whose an uncommitted line is, so a
// file a live neighbour also claims (a directory claim covers what is under it), or a
// shared index, goes under `shared` — said on stderr, not refused; `mine` is the rest,
// which refuses. Paths are relative to tree, with forward slashes.
function uncommittedClaims(tree, data, alive = []) {
    const relOf = (c) => path.relative(tree, path.resolve(tree, c));
    const inside = (c) => Boolean(c) && c !== '..' && !c.startsWith('..' + path.sep) && !path.isAbsolute(c);
    const slash = (c) => c.split(path.sep).join('/').replace(/\/+$/, '');
    const rel = registry.claimsOf(data).map(relOf).filter(inside);
    if (!rel.length) return { mine: [], shared: [] };
    const st = execFileSync('git', ['-c', 'core.quotepath=false', 'status', '--porcelain', '--untracked-files=all', '--', ...rel], { cwd: tree, encoding: 'utf8', windowsHide: true });
    const theirs = [];
    for (const o of alive) {
        const by = String(o.sessionId).slice(0, 8) + ' (' + ((o.data && o.data.task) || '?') + ')';
        for (const c of registry.claimsOf(o.data)) {
            const r = relOf(c);
            if (inside(r)) theirs.push({ at: slash(r), by });
        }
    }
    const out = { mine: [], shared: [] };
    for (const p of st.split(/\r?\n/).filter(Boolean).map((l) => l.slice(3))) {
        const hit = theirs.find((t) => p === t.at || p.startsWith(t.at + '/'));
        const by = hit ? hit.by : SHARED_INDEX.includes(p) ? 'shared index' : null;
        if (by) out.shared.push({ path: p, by });
        else out.mine.push(p);
    }
    return out;
}

// --baseline <sha>: this tree's own command — --command, else its package.json
// test, so the base run and the run here are one command and lib/suite.js
// againstBase can compare them — run in a clean detached worktree at <sha>
// under the machine lock, the worktree removed, the result kept under
// `baseline` in suite.json. Exit 0 once recorded, red or green: a red base is
// what it is for.
function baselineRun(values, root, data, tree) {
    if (typeof values.baseline !== 'string' || !values.baseline) return { text: 'suite: --baseline needs a commit — the sha this task started from.', ok: false };
    if (values.fast) return { text: 'suite: --baseline runs the whole suite, as land does — drop --fast.', ok: false };
    const mine = values.baseline === 'mine';
    const sha = commitIn(tree, mine ? 'HEAD' : values.baseline);
    if (!sha) return { text: 'suite: --baseline ' + values.baseline + ' is not a commit in ' + tree, ok: false };
    const command = values.command || suite.testCommand(tree);
    if (command && command.error) return { text: 'suite: ' + command.error + ' — fix it or pass --command "<cmd>".', ok: false };
    if (!command) return { text: 'suite: --baseline needs a test command — package.json has no scripts.test; pass --command "<cmd>".', ok: false };
    const browser = browserProblem(process.env);
    if (browser && browser.error) return { text: 'suite: ' + browser.error, ok: false };
    if (browser) process.stderr.write('suite: ' + browser.warn + '\n');
    // suite-6: after a run still red in a few files, the base runs only those, each alone.
    const rec = suite.readRecord(root, data);
    const only = rec && !rec.unreadable && rec.ok === false && rec.command === command && Array.isArray(rec.redFiles) && rec.redFiles.length ? rec.redFiles : null;
    // suite-11: every runSuite of the base reports what it skipped; runFiles keeps only red stdout.
    const skipped = [];
    const watch = (t, c, e, o) => {
        const r = suite.runSuite(t, c, e, o);
        skipped.push(...skippedNames(r.stdout));
        return r;
    };
    const ran = inCleanTree(tree, sha, mine ? (dir) => revertMine(dir, values.session, data.started) : null, (base) => withLock({ session: values.session, tree: base, command }, (env, held) => {
        const opts = { lock: held };
        return only ? suite.runFiles(base, command, only, env, opts, watch) : suite.retryOnce(base, watch(base, command, env, opts), env, opts);
    }));
    if (ran.fail) return { text: ran.fail, ok: false };
    const result = ran.value;
    if (mine) result.mine = true;
    const file = suite.recordBaseline(root, data, result);
    if (!file) return { text: 'suite: baseline not recorded: the entry has no started stamp', ok: false };
    const names = Array.isArray(result.failed) && !result.retried ? result.failed : [];
    const more = names.length > BASE_NAMES ? ' and ' + (names.length - BASE_NAMES) + ' more' : '';
    const red = names.length ? ' — red at base: ' + names.slice(0, BASE_NAMES).join('; ') + more : '';
    const scope = only ? ' — only ' + only.join(', ') : '';
    const skips = [...new Set(skipped)];
    fs.writeFileSync(skipsPath(file), JSON.stringify({ sha: result.sha, skipped: skips }, null, 2) + '\n');
    const here = rec && !rec.unreadable && rec.command === command && Array.isArray(rec.failed) ? rec.failed : [];
    const notRun = here.filter((n) => skips.includes(n));
    const unrun = notRun.length ? ' — not run at base: ' + notRun.join('; ') : '';
    return { text: 'suite: baseline ' + lineOf(result).slice('suite: '.length) + scope + red + unrun + ' — in ' + file, ok: true };
}

// --task and --task-baseline. A usage error exits 2, so a caller tells it from a red check.
const usage = (text) => ({ text: 'suite: ' + text, ok: false, code: 2 });

function gitOut(dir, args) {
    try {
        return execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true, maxBuffer: 256 * 1024 * 1024 });
    } catch (e) {
        return null;
    }
}

// The plan, its tree (--tree, else the git top of the plan's directory), the
// root its ledger is under (scripts/ledger.js's reading of --root), the task
// tier and the record so far — or { stop }, a usage error. entry-6 (3): --plan
// is resolved against that root, as scripts/ledger.js taskTier resolves it
// (`path.resolve(realPath(root), plan)`), not the working directory, so both
// scripts read one plan, one tree's suite.json and one task-check.json for the
// same --plan string. `file` is the plan on disk, `plan` the string records are
// keyed by; `noTier` says the tree declares no task tier, and the caller decides.
function taskSetup(values) {
    if (typeof values.plan !== 'string' || !values.plan) return { stop: usage('--plan <file> is required with --task and --task-baseline.') };
    if (values.tree !== undefined && typeof values.tree !== 'string') return { stop: usage('--tree needs a directory.') };
    if (values.root !== undefined && typeof values.root !== 'string') return { stop: usage('--root needs a directory.') };
    const root = values.root ? registry.resolveRoot(values.root) : registry.rootFor({ cwd: process.cwd() });
    const file = path.resolve(realPath(root), values.plan);
    if (!fs.existsSync(file)) return { stop: usage('--plan ' + values.plan + ' does not exist under ' + root) };
    const tree = values.tree ? path.resolve(values.tree) : (gitOut(path.dirname(file), ['rev-parse', '--show-toplevel']) || '').trim();
    if (!tree || !fs.existsSync(tree)) return { stop: usage(values.tree ? '--tree ' + values.tree + ' does not exist' : values.plan + ' is not inside a git repository — pass --tree <dir>') };
    const decl = suite.declared(tree);
    if (decl && decl.error) return { stop: usage(decl.error) };
    const entries = decl ? decl.task : [];
    const rec = entries.length ? suite.readTaskCheck(root, values.plan) : null;
    if (rec && rec.unreadable) return { stop: usage(rec.unreadable + ' does not parse — delete it and run --task-baseline again') };
    return { plan: values.plan, file, tree, root, entries, rec, noTier: !entries.length };
}

const NO_TIER = () => ({ text: 'task-check: no task tier', ok: true });
const short = (sha) => (typeof sha === 'string' && sha ? sha.slice(0, 8) : 'none');

const exitOf = (e) => (e.timeout ? 'timeout' : String(e.code));

// Every git diff --task reads carries scripts/lenses.js's flags: plain
// non-ASCII paths, a/ and b/ prefixes whatever diff.noprefix says, no color,
// no external diff.
const diffArgs = (range, ...more) => ['-c', 'core.quotepath=false', 'diff', '--no-color', '--no-ext-diff', '--src-prefix=a/', '--dst-prefix=b/', ...more, range];

// 做法 1: every entry once, before the first task's BASE, kept as the baseline.
// entry-6 (1): refused once a run is kept — those runs were judged against the
// start already recorded, and a second baseline would move it under them. One
// that no run has used yet is replaced, and the output says so.
function taskBaseline(values) {
    const s = taskSetup(values);
    if (s.stop) return s.stop;
    if (s.noTier) return NO_TIER();
    const runs = s.rec ? Object.keys(s.rec.runs) : [];
    if (runs.length) {
        const against = s.rec.baseline ? 'the baseline at ' + short(s.rec.baseline.sha) : 'no baseline';
        return { text: 'task-check baseline: refused — ' + taskCheckPath(s.root, s.plan) + ' already holds ' + runs.length + ' run' + (runs.length === 1 ? '' : 's') + ' judged against ' + against + '; delete that file to start the build over', ok: false, code: 2 };
    }
    const sha = commitIn(s.tree, 'HEAD');
    const timeout = suite.taskTimeout();
    const entries = s.entries.map((e) => suite.runTaskEntry(s.tree, e, timeout));
    suite.recordTaskBaseline(s.root, s.plan, { sha, at: new Date().toISOString(), entries });
    const lines = entries.map((e) => 'baseline ' + e.dir + ': ' + e.run + ' — exit ' + exitOf(e) + ', ' + e.lines + ' lines, ' + e.ms + ' ms');
    const replaced = s.rec && s.rec.baseline ? ['task-check baseline: replaced the one at ' + short(s.rec.baseline.sha) + ', which no run had used'] : [];
    return { text: lines.concat(replaced, ['task-check baseline: ' + entries.length + ' entries at ' + (sha ? sha.slice(0, 8) : 'no repo')]).join('\n'), ok: true };
}

// The paths the plan's Task <n> names under Modify, Test and Delete, `:a-b` dropped:
// a check's settings file among them is no `config` block (做法 5). null with no such task.
function namedFor(planText, n) {
    const t = parsePlan(planText).tasks.find((x) => x.n === n);
    return t ? t.modify.concat(t.test, t.delete).map((p) => p.replace(/:\d+-\d+$/, '')) : null;
}

const blockLine = (h) => 'block ' + h.file + ':' + h.line + ' ' + h.kind + ' ' + (h.rule || '-') + ' — ' + (h.reason || '-');
const listLine = (h) => 'list ' + h.file + ':' + h.line + ' ' + h.rule + ' — ' + h.reason;

const SUITE_JSON = '.fankeel/suite.json';

// entry-6 (4): the task tier at a commit, read from git rather than the working
// tree, each entry as lib/suite.js declared shapes it ({ dir, run } with run
// trimmed). No file, or a file with no `task`, is { task: [] }; a file that does
// not parse is { error }.
function tierAt(tree, sha) {
    const text = gitOut(tree, ['show', sha + ':' + SUITE_JSON]);
    if (text === null) return { task: [] };
    let raw;
    try { raw = JSON.parse(text); } catch (e) { return { error: SUITE_JSON + ' does not parse at ' + short(sha) }; }
    const list = raw && typeof raw === 'object' && Array.isArray(raw.task) ? raw.task : [];
    return { task: list.map((e) => ({ dir: e && e.dir, run: e && typeof e.run === 'string' ? e.run.trim() : null })) };
}

// entry-6 (5): what the check would read that the commit does not hold — tracked
// edits, staged changes and untracked files under .fankeel/suite.json or a task
// entry's dir — leaving out skipDir, the plan's own ledger directory, where the
// record is written when the root sits inside the tree. null when git fails.
function dirtyFor(tree, entries, skipDir) {
    const scope = [SUITE_JSON, ...entries.map((e) => e.dir)];
    const out = gitOut(tree, ['-c', 'core.quotepath=false', 'status', '--porcelain', '--untracked-files=all', '--', ...scope]);
    if (out === null) return null;
    const rel = path.relative(realPath(tree), realPath(skipDir)).split(path.sep).join('/');
    const inside = rel && rel !== '..' && !rel.startsWith('../') && !path.isAbsolute(rel);
    return out.split(/\r?\n/).filter(Boolean).map((l) => l.slice(3))
        .filter((p) => !(inside && (p === rel || p.startsWith(rel + '/'))));
}

// 做法 3, 4: the entries <base>..<sha> touched, judged against the baseline,
// with the diff's suppressions, recorded under the full <sha>. Before anything
// runs: a tree with no tier now and none at <base> is no task tier, asked
// nothing else; then HEAD must be <sha> and nothing the check reads may be
// uncommitted (entry-6 (5)), so the tree the entries run in is the commit the
// Run is kept under; and a range that changes the task tier is refused, since
// it is judged by the tier at <base> (entry-6 (4)).
function taskCheck(values) {
    if (typeof values.task !== 'string' || !isRange(values.task)) return usage('--task needs <base>..<sha>, each 7 to 40 hex.');
    const n = Number(values.n);
    if (!Number.isInteger(n) || n < 1) return usage('--n <n> is required with --task: the plan task the range is for.');
    const s = taskSetup(values);
    if (s.stop) return s.stop;
    const [from, to] = values.task.split('..');
    if (s.noTier) {
        const was = tierAt(s.tree, from);
        if (!was.error && !was.task.length) return NO_TIER();
    }
    const sha = commitIn(s.tree, to);
    if (!sha) return usage(values.task + ' is not a range of commits in ' + s.tree);
    const head = commitIn(s.tree, 'HEAD');
    if (head !== sha) return usage('HEAD in ' + s.tree + ' is ' + short(head) + ', not ' + sha.slice(0, 8) + ' — the check runs on this tree and is recorded under ' + sha.slice(0, 8) + '; check it out there, or pass --tree <a worktree at it>');
    const dirty = dirtyFor(s.tree, s.entries, path.dirname(taskCheckPath(realPath(s.root), s.plan)));
    if (dirty === null) return usage('git status failed in ' + s.tree);
    if (dirty.length) {
        const more = dirty.length > 5 ? ' and ' + (dirty.length - 5) + ' more' : '';
        return usage('uncommitted changes under what the check reads: ' + dirty.slice(0, 5).join('; ') + more + ' — ' + sha.slice(0, 8) + ' does not hold them, yet the run would be recorded under it; commit them, or pass --tree <a clean worktree at ' + sha.slice(0, 8) + '>');
    }
    const names = gitOut(s.tree, diffArgs(values.task, '--name-only'));
    const diff = gitOut(s.tree, diffArgs(values.task));
    if (names === null || diff === null) return usage('git diff ' + values.task + ' failed in ' + s.tree);
    const files = names.split(/\r?\n/).filter(Boolean);
    if (files.includes(SUITE_JSON)) {
        const was = tierAt(s.tree, from);
        if (was.error) return usage(was.error + ' — a range is judged by the task tier at its start');
        if (JSON.stringify(was.task) !== JSON.stringify(s.entries)) return usage('the range changes the task tier in .fankeel/suite.json — it is judged by the tier at ' + from.slice(0, 8) + '; put that change in a commit outside the task\'s range');
    }
    if (s.noTier) return NO_TIER();
    const named = namedFor(fs.readFileSync(s.file, 'utf8'), n);
    if (!named) return usage(s.plan + ' has no Task ' + n);
    const sup = suppressionsFor(diff, { named });
    // verify-11.md:22: a row out of the bans table is a block unless the file
    // says why under `retired`, whether or not the task names the file.
    if (files.includes(SUITE_JSON)) {
        const gone = droppedBans(gitOut(s.tree, ['show', from + ':' + SUITE_JSON]), gitOut(s.tree, ['show', sha + ':' + SUITE_JSON]));
        sup.block.push(...gone.block);
        sup.list.push(...gone.list);
    }
    const run = suite.checkTask(s.tree, s.entries, { range: values.task, n, files, suppressions: sup, baseline: s.rec ? s.rec.baseline : null });
    suite.recordTaskRun(s.root, s.plan, sha, run);
    // Nothing applied and nothing to block: one line, the Run still kept.
    if (run.entries.every((e) => e.verdict === 'skipped') && !sup.block.length) {
        return { text: 'task-check: nothing to run', ok: true };
    }
    const out = run.entries.map((e) => (e.verdict === 'skipped'
        ? 'skipped ' + e.dir + ': ' + e.run
        : e.verdict + ' ' + e.dir + ': ' + e.run + ' — exit ' + exitOf(e) + ', ' + e.lines + ' lines' + (e.baseLines === null ? '' : ' (base ' + e.baseLines + ')')));
    out.push(...sup.block.map(blockLine), ...sup.list.map(listLine));
    out.push(...run.entries.filter((e) => e.verdict === 'held').map((e) => '起點就紅：' + e.dir + ': ' + e.run + '、' + e.baseLines + ' 行'));
    out.push('task-check: ' + (run.ok ? 'pass' : 'red'));
    if (!run.ok) out.push(run.tail);
    return { text: out.join('\n'), ok: run.ok };
}

function main(argv) {
    const { values } = parseArgs({
        args: argv, strict: false,
        options: { session: { type: 'string' }, command: { type: 'string' }, root: { type: 'string' }, tree: { type: 'string' }, check: { type: 'boolean' }, wait: { type: 'string' }, baseline: { type: 'string' }, max: { type: 'string' }, fast: { type: 'boolean' }, coverage: { type: 'boolean' }, nightly: { type: 'boolean' }, docs: { type: 'boolean' }, 'no-release': { type: 'boolean' }, concurrency: { type: 'string' }, 'task-baseline': { type: 'boolean' }, task: { type: 'string' }, plan: { type: 'string' }, n: { type: 'string' } },
    });
    if (values['task-baseline']) return taskBaseline(values);
    if (values.task !== undefined) return taskCheck(values);
    if (values.nightly) return nightly(values);
    if (values.docs) return declaredOnly(values, 'docs');
    if (!values.session) return { text: 'suite: --session <id> is required.', ok: false };
    if (values.tree !== undefined && typeof values.tree !== 'string') return { text: 'suite: --tree needs a directory.', ok: false };
    const root = values.root ? registry.resolveRoot(values.root) : registry.rootFor({ cwd: process.cwd(), session: values.session });
    const data = registry.readSession(root, values.session);
    if (!data || data.active !== true) return { text: 'suite: no active entry for ' + values.session + ' under ' + root, ok: false };
    const projectRoot = docs.projectRootsFor(root, data.project ? [data.project] : [], docs.warnOnce)[0] || root;
    if (values.check) {
        const why = suite.blocker(root, data, projectRoot);
        if (why) return { text: 'suite: ' + why + notRunAtBase(root, data, projectRoot), ok: false };
        const rec = suite.readRecord(root, data);
        const ran = rec && 'ok' in rec;
        const cmp = ran && rec.ok !== true ? suite.againstBase(rec, projectRoot) : null;
        const asBase = cmp ? ' — red as at base ' + cmp.base.slice(0, 8) + ': ' + cmp.inherited.join('; ') : '';
        return { text: ran ? 'suite: record stands @ ' + (rec.sha ? rec.sha.slice(0, 8) : 'no repo') + asBase : 'suite: no suite to run', ok: true };
    }
    const wt = worktreeOf(data);
    const given = values.tree ? path.resolve(values.tree) : null;
    if (given && !fs.existsSync(given)) return { text: 'suite: --tree ' + values.tree + ' does not exist', ok: false };
    if (given && wt) return { text: 'suite: this entry has its own worktree, ' + wt.path + ' — --tree is for a tree the entry does not record', ok: false };
    if (given && !suite.sameRepo(given, projectRoot)) return { text: 'suite: --tree ' + values.tree + ' is not a checkout of ' + projectRoot, ok: false };
    const tree = given || suite.treeFor(root, data, projectRoot);
    if (!given && wt && !fs.existsSync(tree)) return { text: 'suite: ' + wt.path + ' is not a worktree any more', ok: false };
    if (values.wait !== undefined) return waitForRun(values, root, data, tree);
    if (values.baseline !== undefined) return baselineRun(values, root, data, tree);
    const stop = preflight(values, data, tree);
    if (stop) return stop;
    // --command wins, so the file is not even read under it.
    const decl = values.command ? null : suite.declared(tree);
    if (decl && decl.error) return { text: 'suite: ' + decl.error + ' — fix it or pass --command "<cmd>".', ok: false };
    const tiered = Boolean(decl && decl.daily.length);
    const fastCmd = values.fast && !values.command && !tiered ? suite.testCommand(tree, 'test:fast') : null;
    if (fastCmd && fastCmd.error) return { text: 'suite: ' + fastCmd.error + ' — fix it or pass --command "<cmd>".', ok: false };
    const fast = typeof fastCmd === 'string';
    const found = values.command || fast || tiered ? null : suite.testCommand(tree);
    if (found && found.error) return { text: 'suite: ' + found.error + ' — fix it or pass --command "<cmd>".', ok: false };
    const command = values.command || (fast ? suite.skipDocs(fastCmd) : null) || found;
    if (!command && !tiered) return { text: 'suite: no test command — package.json has no scripts.test; pass --command "<cmd>".', ok: false };
    if (values.concurrency !== undefined && typeof values.concurrency !== 'string') return { text: 'suite: --concurrency needs a number of workers or a share between 0 and 1.', ok: false };
    const workers = values.concurrency !== undefined ? suite.concurrencyFor(values.concurrency) : values.command ? null : suite.concurrencyDeclared(tree);
    if (workers && workers.error) return { text: 'suite: ' + workers.error, ok: false };
    const alive = suite.aliveOthers(root, values.session);
    const others = alive.length;
    const asked = workers ? workers.n : null;
    const halved = suite.halveFor(asked, others);
    const coverage = values.coverage ? suite.coverageFiles(registry.claimsOf(data)) : null;
    const run = (dir) => withLock({ session: values.session, tree: dir, command: command || DAILY }, (env, held) => {
        const opts = { lock: held, coverage, concurrency: halved };
        return tiered
            ? suite.runDeclared(dir, 'daily', decl.daily, env, opts)
            : suite.retryOnce(dir, suite.runSuite(dir, command, env, opts), env, opts);
    });
    // The whole suite of an entry with no worktree of its own runs on what is committed, so a
    // neighbour's untracked file or half-edit cannot turn it red; suite.json `clean: false` opts out.
    const head = !wt && !given && !values.fast ? commitIn(tree, 'HEAD') : null;
    let clean = Boolean(head);
    const file0 = clean ? suite.declared(tree) : null;
    if (clean && file0 && file0.clean === false) {
        clean = false;
        process.stderr.write('suite: .fankeel/suite.json says clean: false — running in the shared folder, so a neighbour\'s uncommitted files count\n');
    }
    let result, ranIn = null;
    if (clean) {
        const dirty = uncommittedClaims(tree, data, alive);
        if (dirty.mine.length) return { text: 'suite: 先 commit — 這些你認領的檔案還沒提交，clean run 看不到它們: ' + dirty.mine.join('; '), ok: false };
        for (const s of dirty.shared) {
            const whose = s.by === 'shared index' ? '它是共用索引' : '鄰座 ' + s.by + ' 也認領它';
            process.stderr.write('suite: ' + s.path + ' 有未提交的改動，' + whose + ' — 不擋，clean run 不含這些改動\n');
        }
        const ran = inCleanTree(tree, head, null, (b) => { ranIn = b; return run(b); });
        if (ran.fail) return { text: ran.fail, ok: false };
        result = ran.value;
    } else result = run(tree);
    // spec §1: --fast over a tier runs daily and still records fast, so land's check is unchanged.
    if (fast || (values.fast && tiered)) result.fast = true;
    if (given) result.tree = given;
    // flaky-8: sampled before record(), while the stall that made the run red may still be on.
    const stall = stallOf(result);
    const busy = stall ? busiestNow(tree) : null;
    if (stall) result.stall = { ...stall, top: busy.top, ...(busy.error ? { error: busy.error } : {}) };
    const file = suite.record(root, data, result);
    const files = (result.retriedFiles || []).join(', ');
    const retried = result.retried ? ' — retried ' + files + ' alone, passed: ' + result.retried.join('; ')
        : result.redFiles ? ' — retried ' + files + ' alone' + (result.flaky.length ? ', passed: ' + result.flaky.join('; ') : '') + '; still red: ' + result.redFiles.join(', ')
        : '';
    const noFast = values.fast && !values.command && !fast && !tiered ? ' (no test:fast script — ran the whole suite)' : '';
    const tap = file && !result.ok && fs.existsSync(suite.tapPath(file)) ? ' — TAP: ' + suite.tapPath(file) : '';
    const cov = result.coverage ? ' — coverage: ' + Object.keys(result.coverage).length + ' files in ' + file : values.coverage ? ' — coverage: none (no claimed .js, or no table)' : '';
    const many = result.concurrency ? ' — workers: ' + result.concurrency + (others ? ' — halved for ' + others + ' other active session' + (others === 1 ? '' : 's') : '') : '';
    return { text: ownerLines(root, tree, file, result, values.session, ranIn) + lineOf(result) + stallLine(stall, busy) + many + retried + noFast + tap + cov + (file ? '' : ' (not recorded: the entry has no started stamp)'), ok: result.ok };
}

if (require.main === module) {
    const r = main(process.argv.slice(2));
    process.stdout.write(r.text + '\n');
    process.exit(r.code != null ? r.code : r.ok ? 0 : 1);
}

module.exports = { main, waitLine, browserProblem, stallOf, stallLine, busiestNow, uncommittedClaims, linkModules, unlinkModules, skippedNames };
