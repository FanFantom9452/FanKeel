'use strict';

// Which sessions are actually running. This reads Claude Code's own registry —
// `<config>/sessions/`, one `<pid>.json` per live interactive session — rather
// than fankeel's, because fankeel's records what a session said about itself and
// this has to record what the operating system knows about it.
//
// It replaces a staleness threshold that could not work. Across eight sessions
// that were all running, the time since each had last said anything ran from 0.1h
// to 268.5h, so no cutoff separates the two populations: idleness is a fact about
// a person and not about a process. What separates live from dead is the process.
//
// Claude Code deletes its own file when it exits cleanly, so an absent file is a
// session that ended. A crash or a killed terminal leaves the file behind and
// nothing collects the directory, which is why the pid is signalled rather than
// the file merely counted.
//
// Nothing here writes. Liveness is an observation, the same way staleness was.

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { readObject } = require('./json.js');

// `CLAUDE_CONFIG_DIR` moves the whole config tree, sessions included. Reading the
// home directory while it is set would answer from a registry this machine is not
// the one using.
function liveConfigDir() {
    return process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
}

// EPERM counts as dead: a pid this user cannot signal is not one of this user's
// Claude Code sessions. ESRCH is the ordinary answer for an orphan.
//
// Pid reuse is the ceiling. `procStart` on each entry is the field that
// defeats it — a Windows FILETIME that matched `Get-Process .StartTime` to the
// tick on all eight entries — but Node has no portable way to read a process start
// time, so it is not checked. The window needs a crash, an orphan, and a reuse of
// that exact pid by a process this user owns. `claude agents --json` answers the
// same question authoritatively at 1.67 seconds a call, and is the upgrade path.
function running(pid) {
    if (!Number.isInteger(pid) || pid <= 0) return false;
    try {
        process.kill(pid, 0);
        return true;
    } catch (e) {
        return false;
    }
}

// One readdir and one readFileSync per entry, and no child process. This runs in
// hooks that fire on every prompt and every edit in every session on the machine,
// which is a budget `claude agents --json` cannot fit inside however authoritative
// it is.
//
// The self-check is free and exact: this session is running, so its own id must be
// found alive in what was read. When it is not, the directory being read is not
// the one this machine uses — moved, or reshaped by a version that does not write
// these fields — and every answer taken from it would be wrong in the dangerous
// direction, with claims silently dropped and collisions silently missed. So that
// case reports unknown rather than a set, and `isLive` turns unknown into live.
//
// The set itself, with no self-check. Null when the directory cannot be read at
// all, which is the only case a caller cannot tell from an empty machine.
//
// Separate from `readLive` because the two have different stakes. A hook that
// answers wrongly drops a claim or hides a collision, so it refuses; a listing
// that answers wrongly prints a low number, and a number is worth more than a
// refusal there — `readLive(dir, null)` is never self-found, so `isLive` would
// turn every entry live and the count would equal the active count in every
// case, which answers nothing.
function runningIds(configDir) {
    const rows = runningSessions(configDir);
    if (!rows) return null;
    return new Set(rows.map((row) => row.sessionId));
}

// The same scan, before it is thrown away down to a set of ids. One caller needs
// more than membership: `task.js` refuses a `--session` no running process
// claims, and a refusal that printed only ids would be naming eight things
// nobody can tell apart. The directory each session was opened in is what makes
// that list readable, so it is carried through.
//
// `cwd` and `startedAt` are the extra fields taken; the station reads the second
// to tell an agent the running process owns from one an earlier process left.
// station-57 added `pid`, `entrypoint` (`claude-desktop` or `cli`), `name`,
// `status` (`idle` or `busy`) and `bridge` — a non-empty `bridgeSessionId`,
// which is Remote Control attached (hooks/pane.ts reads the same field) — so
// the station can list a running session no registry knows. station-accounts
// added hostSessionId.
//
// A file that does not parse, carries no pid, carries no sessionId, or is not
// `.json` at all is skipped rather than thrown over: the directory holds `.key`
// files beside the entries, and one unreadable neighbour must not cost the rest.
function runningSessions(configDir) {
    const dir = path.join(String(configDir == null ? '' : configDir), 'sessions');
    let names;
    try {
        names = fs.readdirSync(dir);
    } catch (e) {
        return null;
    }
    const out = [];
    for (const name of names) {
        if (!name.endsWith('.json')) continue;
        const data = readObject(path.join(dir, name));
        if (!data) continue;
        if (typeof data.sessionId !== 'string' || !data.sessionId) continue;
        if (!running(data.pid)) continue;
        out.push({
            sessionId: data.sessionId,
            cwd: typeof data.cwd === 'string' ? data.cwd : '',
            startedAt: typeof data.startedAt === 'number' ? data.startedAt : (Date.parse(data.startedAt) || null),
            pid: Number(data.pid),
            entrypoint: typeof data.entrypoint === 'string' ? data.entrypoint : '',
            name: typeof data.name === 'string' ? data.name : '',
            status: typeof data.status === 'string' ? data.status : '',
            bridge: typeof data.bridgeSessionId === 'string' && data.bridgeSessionId !== '',
            // station-accounts: a Desktop tab names its host id, `local_<id>`,
            // which lib/desktop.js files under the account it runs on.
            hostSessionId: typeof data.hostSessionId === 'string' ? data.hostSessionId : '',
        });
    }
    return out;
}

function readLive(configDir, mySessionId) {
    const dir = String(configDir == null ? '' : configDir);
    const ids = runningIds(dir);
    // `others` caches one scan per neighbouring directory for the life of this
    // answer, which is one hook invocation or one command. Module scope would
    // outlive the answer it caches and would need a reset nobody could test
    // around.
    const others = new Map();
    if (!ids || !ids.has(mySessionId)) return { known: false, ids: new Set(), configDir: dir, others };
    return { known: true, ids, configDir: dir, others };
}

// Unknown means live. A warning that fires over a session that has already gone
// is noise; a warning suppressed over a session that is still in the file is two
// terminals overwriting each other, so the doubt goes to the loud side.
//
// `theirConfigDir` is the directory that session says it is running under.
// Absent, this is the answer it always gave. Different from the one already
// scanned, it is the only place their liveness file exists — the self-check
// passing says nothing about a registry this session never reads, so without
// this the answer came back `known: true` with a running neighbour missing from
// it. Measured: two live pids in two config dirs, and the neighbour judged dead.
function isLive(state, sessionId, theirConfigDir) {
    if (!state) return true;
    const theirs = String(theirConfigDir || '');
    if (theirs && theirs !== state.configDir) {
        if (!state.others.has(theirs)) state.others.set(theirs, runningIds(theirs));
        const ids = state.others.get(theirs);
        return !ids || ids.has(sessionId);
    }
    if (state.known !== true) return true;
    return state.ids.has(sessionId);
}

// neighbour-waiter (docs/90-agent/plans/2026-11-13-neighbour-waiter-design.md §4):
// the one place a timestamp may say a session is gone, and only where the
// process could not be read at all — no scan, a scan this session is missing
// from, or a config dir of its own that does not read. A session measured
// live is never presumed gone however idle (the 0.1h-268.5h above). Read by
// scripts/wait.js and the display readers; lib/guard.js and hooks/carry.js
// keep "unknown means live" and never call it.
function measurable(state, theirConfigDir) {
    if (!state) return false;
    const theirs = String(theirConfigDir || '');
    if (theirs && theirs !== state.configDir && state.others) {
        if (!state.others.has(theirs)) state.others.set(theirs, runningIds(theirs));
        return Boolean(state.others.get(theirs));
    }
    return state.known === true;
}

function presumedGone(state, sessionId, theirConfigDir, data, now) {
    if (measurable(state, theirConfigDir)) return false;
    return require('./registry.js').isStale(data, now === undefined ? Date.now() : now);
}

// sessions-2: a Claude Code started from another one's shell (its environment
// carries CLAUDE_CODE_CHILD_SESSION=1) was seen on 2026-10-03 writing no
// sessions/<pid>.json, so the scan above cannot find it and `task.js` refused
// it its own id. The shell a command runs in names its session and its
// process, and the two together prove it: the id the environment names, when
// that pid is running and no liveness file under that pid names someone else.
// Null otherwise — no id, no running pid, or a file that disagrees.
function envSession(configDir, env) {
    const e = env || {};
    const id = typeof e.CLAUDE_CODE_SESSION_ID === 'string' ? e.CLAUDE_CODE_SESSION_ID : '';
    const pid = Number(e.CLAUDE_PID);
    if (!id || !running(pid)) return null;
    const own = readObject(path.join(String(configDir == null ? '' : configDir), 'sessions', pid + '.json'));
    if (own && own.sessionId !== id) return null;
    return id;
}

// The Claude Desktop host id (`local_…`) a message can be addressed to; null
// where the environment names none or something else.
function liveHostId() {
    const id = process.env.CLAUDE_CODE_HOST_SESSION_ID;
    return typeof id === 'string' && id.startsWith('local_') ? id : null;
}

// station-accounts: the account a config dir is signed in to,
// `oauthAccount.accountUuid` out of its `.claude.json`, and nothing else from
// that file (hooks/pane-limits.ts accountOf reads the same field). Claude Code
// keeps the file beside the home directory when no CLAUDE_CONFIG_DIR is set, so
// the default `<home>/.claude` falls back to `<home>/.claude.json`; any other
// dir does not, because only its own file speaks for it. Null when neither
// reads. `home` is a seam for tests.
function accountOf(configDir, home) {
    const dir = String(configDir == null ? '' : configDir);
    if (!dir) return null;
    const h = home || os.homedir();
    const files = [path.join(dir, '.claude.json')];
    if (path.resolve(dir) === path.resolve(h, '.claude')) files.push(path.join(h, '.claude.json'));
    for (const file of files) {
        const d = readObject(file);
        const id = d && d.oauthAccount && d.oauthAccount.accountUuid;
        if (typeof id === 'string' && id) return id;
    }
    return null;
}

// The `<pid>.<hash>.key` name a CLI 2.1.319 process left in `sessions/`, or ''.
function keyOf(configDir, pid) {
    if (!Number.isInteger(pid) || pid <= 0) return '';
    try {
        return fs.readdirSync(path.join(String(configDir == null ? '' : configDir), 'sessions'))
            .find((name) => name.startsWith(pid + '.') && name.endsWith('.key')) || '';
    } catch (e) {
        return '';
    }
}

// CLI 2.1.319 writes `sessions/<pid>.<hash>.key` and no `<pid>.json`, so the
// pid its hook recorded in the registry is the only thing naming the process.
// `key` is the file name the hook saw beside that pid (`sightOf`): when given,
// only that exact file counts, so a later Claude Code process that reused the
// pid — its own `.key` has another hash — does not keep a stopped row running.
// A crash that left the old file in place and a reuse by a process of the same
// kind is still the ceiling `running` names.
function keyAlive(configDir, pid, key) {
    if (!running(pid)) return false;
    try {
        const names = fs.readdirSync(path.join(String(configDir == null ? '' : configDir), 'sessions'));
        return key ? names.includes(key) : names.some((name) => name.startsWith(pid + '.') && name.endsWith('.key'));
    } catch (e) {
        return false;
    }
}

// The account this session runs on (account-record design §1): CLAUDE_CODE_ACCOUNT_UUID
// first — Claude Desktop sets it for the account the tab really uses — else the
// Desktop store's folder for a Desktop tab, else the config dir's sign-in. Null
// when none reads.
function currentAccount() {
    const env = process.env.CLAUDE_CODE_ACCOUNT_UUID;
    if (typeof env === 'string' && env) return env;
    const host = liveHostId();
    return host ? require('./desktop.js').accountOfHost(host) : accountOf(liveConfigDir());
}

// What a hook hands `registry.touch` as `sight`: its own pid, the `.key` file
// name beside it, and two lookups — `account`, the account it runs on
// (currentAccount), and `login`, the config dir's sign-in when that is another
// account, else null. touch records only `account`; `login` is for the reader
// that wants both.
function sightOf(transcript) {
    const pid = Number(process.env.CLAUDE_PID);
    return {
        pid,
        key: keyOf(liveConfigDir(), pid),
        transcript: typeof transcript === 'string' ? transcript : '',
        account: currentAccount,
        login: () => {
            const cli = accountOf(liveConfigDir());
            return cli && cli !== currentAccount() ? cli : null;
        },
    };
}

module.exports = { sightOf, keyAlive, liveHostId, liveConfigDir, runningSessions, runningIds, readLive, isLive, presumedGone, running, envSession, accountOf };
