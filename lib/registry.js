'use strict';

// The registry is the directory `.fankeel/sessions/` inside the project being
// worked on. One file per session, named for the session that owns it, so no
// session ever writes another's and no id has to be invented.
//
// Nothing here deactivates anything. `active` goes false only when the entry
// skill is told to stand a task down; a session ending, a timer expiring and a
// terminal dying all leave the entry exactly as it was. Staleness below is an
// observation about age, offered to whoever is reading, and never a state change.

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
// A file that does not parse, or parses to something that is not a plain object,
// is not an error worth propagating: the caller is rendering a hook line, and one
// broken entry must not cost the other entries or the turn. lib/json.js's
// readObject is that reader, named readFile here for the callers below.
const { readObject: readFile } = require('./json.js');
// The station launchers every registry gets under `.fankeel/` (ensureLayout).
const launchers = require('./launchers.js');


const STALE_MS = 12 * 60 * 60 * 1000;

// Task memory is two fields on the entry, and both are capped in code.
//
// Claude Code already remembers in four places — CLAUDE.md for project
// conventions, its own memory directory for durable facts, git history for what
// landed and why, and the compaction summary for earlier in this session. A
// fifth store would overlap all of them while being the one nobody reviews,
// which is how a memory file becomes a source of confident wrong answers rather
// than a help.
//
// What none of those hold is the state of a task in flight: what has been tried,
// what was decided on the way, what comes next. That is all this keeps, it is
// never version-controlled, and it dies when the task is stood down.
//
// The limits are enforced here rather than asked for in a skill file. A cap that
// depends on being remembered is not a cap.
const MAX_NOTES = 5;
const MAX_NOTE_LEN = 100;
// docs/99-archive/2026-11-12-todo-batch-design.md §1: a `later: ` note —
// what the user will do by hand, from the hands question — is kept in its own
// field, so the notes written after it never push it out. No cap on the count.
// later-trunc-1: 120 cut Trovara's note mid-sentence at "stash@{" — a hands
// step names a command, a path and why, and that does not fit in 120. 500 is
// a cap on a runaway note, not on a sentence; over it the cut ends in … so
// the reader sees there was more.
const MAX_LATER_LEN = 500;
const LATER_NOTE = /^later:\s*/;
const MAX_TAKES = 5;
const MAX_NEXT_LEN = 120;

// Oldest evicted. This bounds the file rather than claiming anything about
// relevance: a task past sixty files has already told the collision check
// everything useful about where it is working, and the paths it touched first
// are the ones it is least likely to still be in.
//
// There is no companion length cap. `MAX_DRIFT_LEN` refused a path over 200
// characters because a truncated one could not be pasted into `scope --add`, and
// nobody runs a command off this list — so a long path is recorded whole.
const MAX_CLAIMS = 60;

// The order a task's stages came in, one entry per change of stage. Oldest
// evicted, as claims are: the cap bounds the file rather than claiming the
// sixty-first move is the least interesting one.
const MAX_MOVES = 60;

// The same guard TokenBar applies before letting a session id reach a path. The
// id arrives from a hook payload, so it is checked rather than trusted for being
// ours.
const SESSION_ID = /^[0-9a-fA-F][0-9a-fA-F-]{7,63}$/;

// Where Claude Code was opened. CLAUDE_PROJECT_DIR first: the shell's cwd drifts
// into subdirectories during a session, and this has to be the fixed point.
function launchRoot(payload) {
    return process.env.CLAUDE_PROJECT_DIR || (payload && payload.cwd) || process.cwd();
}

// The nearest ancestor that already holds a `.fankeel/sessions/`, the way git
// finds `.git`. This is what lets one registry cover several projects: put it at
// the directory they share and every session opened inside any of them joins it,
// whichever one it was opened in.
//
// `sessions/` and not `.fankeel/`, because the directory holds two things with
// different homes. The registry belongs to the workspace: one of it, so that two
// sessions in two projects can see each other. A docs tree belongs to a project:
// one per repository, version-controlled with the documents it describes.
//
// Looking for the parent directory found both. Declaring a docs tree for
// Waypoint wrote `Waypoint/.fankeel/docs.json`, and from that moment a session
// opened inside Waypoint walked up, hit that directory, and got a second
// registry — with the first one still live one level above. Neither side could
// see the other, and both looked healthy. The marker is now the thing the
// registry actually owns.
//
// It stops below the user's home directory. Above that is other people's
// business, and a registry picked up from `C:\Users` would be a surprise nobody
// could explain from what they typed. The filesystem root stops it too, for a
// project that lives outside home.
//
// An Agent-isolation checkout at `.claude/worktrees/agent-<hex>/` is never a
// registry, even holding a `.fankeel/sessions/` of its own: stopping there sent
// hooks/touch.js to a registry with no record for the task, and every edit the
// implementer made went unclaimed without a word.
const AGENT_WORKTREE_DIR = /[\\/]\.claude[\\/]worktrees[\\/]agent-[0-9a-fA-F]+$/;
function findStateRoot(start) {
    const stop = path.resolve(os.homedir());
    let dir;
    try {
        dir = path.resolve(start);
    } catch (e) {
        return null;
    }
    for (;;) {
        if (dir === stop) return null;
        if (!AGENT_WORKTREE_DIR.test(dir) && fs.existsSync(path.join(dir, '.fankeel', 'sessions'))) return dir;
        const up = path.dirname(dir);
        if (up === dir) return null;
        dir = up;
    }
}

// One definition of what a relative `--root` means. Three scanners held their
// own copy of this expression and five other scripts resolved against
// `process.cwd()` instead, so `--root KB` typed from inside `Waypoint/` found
// `KB` in one half of the tools and `Waypoint/KB` in the other. The registry
// root is the base the skill documents, so it is the one that stays.
//
// A DRIVE-QUALIFIED absolute value passes through unchanged in meaning.
// A POSIX-absolute one carrying no drive letter does not — on Windows `/tmp`
// against a base on F: comes back under F:. That is `path.resolve`'s own
// behaviour and it was true of the three inline copies too.
function resolveRoot(value, from) {
    const cwd = from || process.cwd();
    if (value === undefined || value === null || value === '') return path.resolve(cwd);
    return path.resolve(findStateRoot(cwd) || cwd, value);
}

// The same answer `scripts/task.js claudeDir()` gives without an --claude-dir:
// the variable first, then the home directory. Lives here, with the roots file
// below, because rootFor needs both and neither profile.js nor station.js may be
// required from this module without closing an import loop.
function configDirOf(env) {
    const e = env || process.env;
    if (e.CLAUDE_CONFIG_DIR) return e.CLAUDE_CONFIG_DIR;
    const home = e.HOME || e.USERPROFILE;
    return home ? path.join(home, '.claude') : null;
}

function rootsPath(configDir) {
    return path.join(String(configDir == null ? '' : configDir), 'fankeel', 'roots.json');
}

function readRawRoots(configDir) {
    return readFile(rootsPath(configDir)) || {};
}

// A root record is a key whose value is an ISO date string. Anything else in
// this file belongs to another writer — `scripts/station.js` keeps its
// `scannedAt` object here — and is not a root.
const isRootRecord = (v) => typeof v === 'string' && Number.isFinite(Date.parse(v));

function readRoots(configDir) {
    const out = {};
    for (const [root, seen] of Object.entries(readRawRoots(configDir))) {
        if (isRootRecord(seen)) out[root] = seen;
    }
    return out;
}

// Where the registry is. An existing one above wins; otherwise it is wherever
// Claude Code was opened, which is also where a new one gets created.
//
// Both hooks go through this. Two hooks resolving the root differently is two
// hooks reading two registries.
//
// `payload.session` is only passed by the scripts that take `--session`. When the
// root found from here holds no file for that session, and exactly one root in
// `<configDir>/fankeel/roots.json` does, that one is used and a line says so: a
// session opened in one folder and a task started from another otherwise each
// read their own registry with no word of the other. Zero or several matches
// leave the cwd root alone.
function rootFor(payload) {
    const launch = launchRoot(payload);
    const found = findStateRoot(launch) || launch;
    const id = payload && payload.session;
    const file = sessionPath(found, id);
    if (!file || fs.existsSync(file)) return found;
    const configDir = (payload && payload.configDir) || configDirOf();
    const holders = Object.keys(readRoots(configDir)).filter((r) => {
        return path.resolve(r) !== path.resolve(found) && fs.existsSync(sessionPath(r, id));
    });
    if (holders.length !== 1) return found;
    process.stdout.write('registry: ' + id + ' lives under ' + holders[0] + ', not ' + found + '\n');
    return holders[0];
}

function stateDir(projectRoot) {
    return path.join(projectRoot, '.fankeel');
}

function sessionsDir(projectRoot) {
    return path.join(stateDir(projectRoot), 'sessions');
}

function sessionPath(projectRoot, sessionId) {
    if (typeof sessionId !== 'string' || !SESSION_ID.test(sessionId)) return null;
    return path.join(sessionsDir(projectRoot), sessionId + '.json');
}

function readSession(projectRoot, sessionId) {
    const file = sessionPath(projectRoot, sessionId);
    if (!file) return null;
    return readFile(file);
}

// Every entry the directory holds, active or not, sorted by session id so two
// runs over one directory render the same order — and beside them the count of
// files that were entries by name and did not parse.
//
// Nothing here deletes: `down` and `clear` both set `active: false`, and
// `scripts/shelf.js run` moves ended entries to the config directory's shelf
// rather than removing them (lib/shelf.js). `{ shelf: true }` reads those back
// in, so a caller asking for the whole history gets all of it; `readActive`
// below never needs it, because nothing active is ever shelved.
//
// The unreadable count is why this returns a pair rather than a list. `readFile`
// turns a parse failure into null and every hook then returns quietly, which is
// right in a hook — a miss is what a session not using the plugin looks like —
// and leaves a corrupt entry visible in no view at all. Counted here, it reaches
// the one caller that is a person asking rather than a hook firing.
function readAll(projectRoot, opts) {
    const dir = sessionsDir(projectRoot);
    let names;
    try {
        names = fs.readdirSync(dir);
    } catch (e) {
        names = [];
    }
    const entries = [];
    let unreadable = 0;
    for (const name of names.sort()) {
        if (!name.endsWith('.json')) continue;
        const sessionId = name.slice(0, -'.json'.length);
        if (!SESSION_ID.test(sessionId)) continue;
        const data = readFile(path.join(dir, name));
        // A name that is not an entry was skipped above and never counted — the
        // directory holds neighbours that were never entries, and reporting
        // those as corruption would put a number on the screen every run. A name
        // that *is* an entry and did not parse is the one worth saying.
        if (!data) { unreadable += 1; continue; }
        entries.push({ sessionId, data });
    }
    if (opts && opts.shelf === true) {
        const have = new Set(entries.map((e) => e.sessionId));
        for (const e of require('./shelf.js').readShelved(projectRoot)) {
            if (!have.has(e.sessionId)) entries.push(e);
        }
        entries.sort((a, b) => (a.sessionId < b.sessionId ? -1 : a.sessionId > b.sessionId ? 1 : 0));
    }
    return { entries, unreadable };
}

// Active entries only. `active` must be exactly true — a missing field is not an
// invitation to guess.
function readActive(projectRoot) {
    return readAll(projectRoot).entries.filter((e) => e.data.active === true);
}

// Written the moment the directory is created rather than left to the entry
// skill, because a skill is read by a model and this is not the kind of thing
// that may depend on being remembered. One line, so that anything added under
// `.fankeel/` later is version-controlled by default, with an explicit list of
// exceptions rather than the other way round: `sessions/` here, the two
// station launchers just below, and what `ensureIgnored`'s other callers add.
//
// The launchers (lib/launchers.js) hold this machine's plugin path, so they
// are ignored, and they are checked once per process per root, inside a
// try/catch: a launcher that cannot be written must not cost the session write
// this rides on. A short-lived hook process checks on every hook; a long-lived
// process (the station server, which also goes through writeSession) checks only
// once, so its launchers are not refreshed after a plugin move until the next hook.
const launched = new Set();
function ensureLayout(projectRoot) {
    const dir = sessionsDir(projectRoot);
    fs.mkdirSync(dir, { recursive: true });
    const ignore = path.join(stateDir(projectRoot), '.gitignore');
    if (!fs.existsSync(ignore)) fs.writeFileSync(ignore, 'sessions/\n');
    if (launched.has(projectRoot)) return;
    launched.add(projectRoot);
    try {
        // `imports/` holds ZIPs other people sent, unmasked here; nothing under
        // it is ever meant for git, whether `record.js import` or a hand unzip put it there.
        ensureIgnored(projectRoot, launchers.NAMES.concat('imports/'));
        launchers.write(projectRoot);
    } catch (e) { /* a launcher is a convenience; see above */ }
}

// Appends what is missing and touches nothing else, so a line somebody added by
// hand survives. `scripts/map.js` and `lib/station.js` both put a generated
// file under `.fankeel/`, and two copies of this append were two lists.
function ensureIgnored(projectRoot, names) {
    const dir = stateDir(projectRoot);
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, '.gitignore');
    let text = '';
    try {
        text = fs.readFileSync(file, 'utf8');
    } catch (e) { /* first run */ }
    const lines = text.split(/\r?\n/).filter(Boolean);
    const missing = names.filter((n) => !lines.includes(n));
    if (!missing.length) return;
    fs.writeFileSync(file, lines.concat(missing).join('\n') + '\n');
    return;
}

// Written to a sibling and renamed, because this file has several writers and a
// half-written one is silent. `hooks/touch.js` writes it on every new claim and
// `hooks/inject.js` on every prompt, so two of them land together sooner or
// later; a reader that catches the target mid-write gets a parse failure, and
// `readFile` turns a parse failure into `null`, which every consumer reads as
// "not in the mode". The session drops out of fankeel and nothing says so.
// Reading is safe on both platforms this way: nobody ever sees half a file.
// The rename is not — Windows refuses to rename over a target another handle
// still has open for read, where POSIX just repoints the name. Measured
// against a reader looping `readFileSync` on the target for 5s while this
// loops write-then-rename, no retry failed 86-93% of renames with EPERM;
// every failure discards a caller's write with no error, and `addClaim`
// (task 3) reads once and never comes back, so that loss is permanent. A real
// collision is one hook's one `readFileSync`, open and closed in microseconds,
// not this test's tight spin — but the spin is what the retry has to survive
// to be trusted, and measurement is what set these two numbers: no delay, or a
// 1-2ms one, still lost 5-45% of renames to the spin; 5ms dropped it into the
// noise, 2 failures in 229 writes over four 5-second runs. Worst case is 50
// attempts and the 49 waits between them — the fiftieth failure throws without
// sleeping — so 245ms, under 5% of the hooks' 5-second timeout, and only paid
// when every attempt collides.
const RENAME_ATTEMPTS = 50;
const RENAME_DELAY_MS = 5;
function sleepMs(ms) {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}
function renameRetrying(temp, file) {
    for (let attempt = 1; ; attempt++) {
        try {
            fs.renameSync(temp, file);
            return;
        } catch (e) {
            if (attempt >= RENAME_ATTEMPTS || (e.code !== 'EPERM' && e.code !== 'EBUSY')) throw e;
            sleepMs(RENAME_DELAY_MS);
        }
    }
}

// Write `contents` whole or not at all: a temp file beside `file`, then a
// rename. The directory is the caller's to create.
function writeAtomic(file, contents, mode) {
    const temp = file + '.' + process.pid + '.tmp';
    try {
        fs.writeFileSync(temp, contents, mode === undefined ? undefined : { mode });
        renameRetrying(temp, file);
    } catch (e) {
        try {
            fs.unlinkSync(temp);
        } catch (e2) {
            // Never created, or a folder in its place: nothing of ours to remove.
        }
        throw e;
    }
}

let writeSeq = 0;
function writeSession(projectRoot, sessionId, data) {
    const file = sessionPath(projectRoot, sessionId);
    if (!file) return false;
    // Anything but `.json`: `readActive` takes every `.json` in the directory as
    // an entry, and would read this one while it is still being written. The pid
    // keeps two writers apart, the counter keeps one writer apart from itself.
    const temp = file + '.' + process.pid + '.' + (writeSeq++) + '.tmp';
    try {
        ensureLayout(projectRoot);
        fs.writeFileSync(temp, JSON.stringify(data, null, 2) + '\n');
        renameRetrying(temp, file);
        return true;
    } catch (e) {
        try {
            fs.unlinkSync(temp);
        } catch (e2) {
            // Already gone, or never created. Either way there is nothing to clean up.
        }
        return false;
    }
}

// Everything below that reads this file, changes one field and writes it back is
// a read-modify-write, and `writeSession` being atomic does not make the pair
// atomic. Measured here: two processes adding twenty claims each kept 20 to 24
// of the 40, and one claimer against one toucher — `hooks/touch.js` against
// `hooks/inject.js`, the shape that actually happens — kept 56 to 72 of 100.
// Every one of those writes returned true, which is why nothing caught it.
//
// `mkdirSync` is the primitive: the operating system lets exactly one caller
// create a path and gives every other one EEXIST. A directory rather than a
// file, because a holder that dies leaves no open handle behind. git does the
// same thing with `.git/index.lock`.
//
// It is advisory. Nothing enforces it — it works because every writer goes
// through `update` or `replace` below, both of which take it.
//
// "Through this module" was the way that was stated for a long time, and it was
// not enough: `writeSession` is in this module and takes nothing, and nine
// writes in `scripts/task.js` used it directly. The rule is the entry point.
const LOCK_ATTEMPTS = 200;
const LOCK_DELAY_MS = 5;
const LOCK_STALE_MS = 5000;

// Windows returns EPERM — and less often EBUSY or EACCES — when another process
// is part-way through deleting this very path, where POSIX only ever returns
// EEXIST. Treating those as fatal kills the writer under exactly the contention
// the lock exists for: 2 of 12 workers died before this list, 0 of 42 after.
// `renameRetrying` above paid for the same lesson on the same platform.
const LOCK_BUSY = ['EEXIST', 'EPERM', 'EBUSY', 'EACCES'];

function withLock(projectRoot, sessionId, fn) {
    const lock = path.join(sessionsDir(projectRoot), sessionId + '.lock');
    let held = false;
    for (let attempt = 1; attempt <= LOCK_ATTEMPTS && !held; attempt++) {
        try {
            fs.mkdirSync(lock);
            held = true;
        } catch (e) {
            // No sessions directory means no record to update, which is not a
            // failure worth throwing over: the caller reads it as "not in the
            // mode", the same answer a missing entry gives.
            if (e.code === 'ENOENT') return false;
            if (!LOCK_BUSY.includes(e.code)) throw e;
            try {
                // A holder that died leaves the directory behind and would block
                // every later writer forever. The longest legitimate hold
                // measured is 8.6ms and the ceiling is `renameRetrying`'s own
                // 250ms, so five seconds is far outside anything real — and a
                // hook killed at its own 5s timeout cannot have held it longer.
                if (Date.now() - fs.statSync(lock).mtimeMs > LOCK_STALE_MS) {
                    fs.rmdirSync(lock);
                    continue;
                }
            } catch (e2) {
                // Gone already, or somebody else broke it first. Try again at
                // once: there is nothing left to wait for.
                continue;
            }
            // Only a lock somebody is legitimately holding is worth sleeping
            // over. Continuing here instead would spin all two hundred attempts
            // out in a few milliseconds and turn a one-second wait into none.
            sleepMs(LOCK_DELAY_MS);
        }
    }
    // A second is a fifth of the hooks' own timeout, and no writer reached it
    // even with eight processes on one record. Giving up drops this one write,
    // which recovers — the next edit claims the path again. Writing anyway does
    // not: forced to expire, giving up kept 127 of 150 claims and writing anyway
    // kept 98, because unlocked writes lengthen everyone else's turn.
    if (!held) return false;
    try {
        return fn();
    } finally {
        try {
            fs.rmdirSync(lock);
        } catch (e) {
            // Broken as stale by somebody else. Nothing left to release.
        }
    }
}

// One read, one change, one write, with nobody else in between. `change` mutates
// the record and says whether it needs writing: `false` means it was already so,
// which is the common case — a path already claimed, a note already held — and
// is a success with no write rather than a failure.
function update(projectRoot, sessionId, change) {
    if (!sessionPath(projectRoot, sessionId)) return false;
    return withLock(projectRoot, sessionId, () => {
        const data = readSession(projectRoot, sessionId);
        if (!data) return false;
        if (change(data) === false) return true;
        return writeSession(projectRoot, sessionId, data);
    });
}

// The whole record, under the lock. For the two commands that build a fresh one
// rather than changing a field — `start`, and the target side of `adopt` — where
// there is nothing of anyone else's in the file to preserve.
//
// It clobbers on purpose, which is what separates it from `update`: reach for
// `update` unless the record you are writing was built from scratch. What the
// lock buys here is that nothing lands between the caller's decision and this
// write, so a claim arriving mid-command waits rather than being overwritten.
// The layout is made before the lock is taken, not by `writeSession` inside it.
// The lock lives in `sessions/`, and `withLock` reads ENOENT there as "no record
// to update" and gives up — which is right for `update` and wrong for the one
// writer whose job includes creating the first record in a fresh root.
function replace(projectRoot, sessionId, data) {
    if (!sessionPath(projectRoot, sessionId)) return false;
    try {
        ensureLayout(projectRoot);
    } catch (e) {
        return false;
    }
    return withLock(projectRoot, sessionId, () => writeSession(projectRoot, sessionId, data));
}

// Refreshes the timestamp staleness is measured from, and records what the
// session was holding when it did. Creates nothing: a session with no entry is a
// session not in the mode, and this must not be what puts it in one.
//
// `used` is the figure `lib/context.js` already computes on this same prompt and
// then discards below its warning threshold — the caller passes what it has, and
// omitting it leaves the record byte-identical but for the timestamp.
//
// Two numbers per stage, not a running total: the first sighting and the latest.
// The burn is their difference, and the first is gone the moment it is not
// written down. A map keyed by stage is capped by the stage vocabulary — seven
// names, fewer on most routes — so there is no constant here beside MAX_NOTES.
//
// A pair that is not a readable pair is replaced rather than repaired. Carrying
// a malformed first sighting forward would keep it forever, and a stage that can
// never report a burn again is a worse failure than one that reports from here.
// The two checks below are what made every one of `clock`, `burn` and
// `waited` a three-line `? … : …` at its own call site — five of them
// before this. Named once, each collapses to one line, and the check
// cannot drift between one call and the next the way five hand-copies could.
const isRecord = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const isPair = (v) => Array.isArray(v) && v.length === 2 && Number.isFinite(v[0]);

// How many account changes `accounts` keeps (account-record design §2); the oldest goes first.
const ACCOUNTS_CAP = 10;

function touch(projectRoot, sessionId, used, machine, sight) {
    return update(projectRoot, sessionId, (data) => {
        // `sight` is what only the session's own hook can see: its process id
        // (the station's second liveness source, lib/live.js keyAlive) and the
        // account it runs on. The pid follows the latest process; the account is
        // kept once known — a stopped row must still name the account it ran on,
        // after its config dir signs in to another. The lookup runs on every
        // touch so `accounts` sees a change of account (account-record design §2).
        if (sight && typeof sight === 'object') {
            if (Number.isInteger(sight.pid) && sight.pid > 0) {
                data.pid = sight.pid;
                // the `.key` file beside that pid, so a reused pid is told apart
                if (typeof sight.key === 'string' && sight.key) data.key = sight.key;
                else delete data.key;
            }
            // Where the session's own transcript is, as its hook was told. A CLI
            // that keeps it outside projects/ is found by this and by nothing
            // else (lib/detail.js `findTranscript`); the latest path wins.
            if (typeof sight.transcript === 'string' && sight.transcript) data.transcript = sight.transcript;
            // The account is looked up on every touch (account-record design §2):
            // `account` stays the first one seen, and `accounts` gains a
            // [time, uuid] pair each time the lookup names another account than
            // its last pair, ACCOUNTS_CAP at most.
            let account;
            try {
                account = typeof sight.account === 'function' ? sight.account() : sight.account;
            } catch (e) {
                // a failed lookup must not cost the touch its pid, clock and `used`
            }
            if (typeof account === 'string' && account) {
                if (typeof data.account !== 'string' || !data.account) data.account = account;
                const seen = Array.isArray(data.accounts) ? data.accounts.filter((p) => Array.isArray(p) && p.length === 2) : [];
                const last = seen.length ? seen[seen.length - 1][1] : null;
                if (account !== last) data.accounts = seen.concat([[new Date().toISOString(), account]]).slice(-ACCOUNTS_CAP);
            }
        }
        // hooks/inject.js's count of machine turns in a controlled stage
        // (docs/03-decisions/2026-11-06-controller-machine-turns.md). Hook-owned,
        // like `updated`; left alone when the caller passes none.
        if (machine && typeof machine === 'object') data.machine = machine;
        data.updated = new Date().toISOString();
        // Outside the `used` guard below, which is the one place this does not
        // copy `burn`. inject.js passes a token figure and resume.js passes
        // none, so a gate answered without a prompt leaves `burn` alone — and
        // the wait at a gate is exactly what a clock is here to see. There is no
        // threshold to fall below: every touch is a sighting.
        if (data.stage) {
            const at = Date.parse(data.updated);
            const clock = isRecord(data.clock) ? data.clock : {};
            const seen = clock[data.stage];
            const first = isPair(seen) ? seen[0] : at;
            clock[data.stage] = [first, at];
            data.clock = clock;

            // `clock` keeps one pair per stage, so a verify that went back to
            // build and returned reads as one long verify. The order is kept
            // beside it: one entry per change of stage, stamped with this same
            // sighting, so the entry opening a stage's first visit carries that
            // stage's clock first.
            const moves = Array.isArray(data.moves) ? data.moves : [];
            const last = moves[moves.length - 1];
            if (!Array.isArray(last) || last[0] !== data.stage) {
                // `used` is the same context reading the `burn` branch below
                // gates on, minus its `> 0` — a move records the reading it had,
                // not whether it was worth alarming over.
                moves.push(Number.isFinite(used) ? [data.stage, at, used] : [data.stage, at]);
                data.moves = moves.slice(-MAX_MOVES);
            } else if (last.length === 2 && Number.isFinite(used)) {
                // The move is already there, written by `stampEntry` at the
                // command that made the change — or by a `touch` that had no
                // reading to give it. A CLI has no transcript to take one from;
                // the first sighting afterwards does, and fills it in here
                // rather than appending a second entry for one change of stage.
                // `last` is `data.moves`'s own last element, so pushing onto it
                // is the write — there is nothing to assign back.
                last.push(used);
            }
        }
        if (Number.isFinite(used) && used > 0 && data.stage) {
            const burn = isRecord(data.burn) ? data.burn : {};
            const seen = burn[data.stage];
            const first = isPair(seen) ? seen[0] : used;
            burn[data.stage] = [first, used];
            data.burn = burn;
        }
        return true;
    });
}

// The stage change stamped at the command that made it, rather than at the
// sighting that follows it. `touch()` runs from a hook on the next prompt, so a
// boundary written only there lands late — measured over 65 sessions on
// 2026-09-21, a median 14.1% of a session's cost sat in the wrong stage, 7.9%
// on the thirty at or above $50, and the worst single boundary was 183 minutes
// late. `lib/detail.js` already prefers the command's own time for the station's
// stage marks (`stageSequence`); this is the registry agreeing with it, so that
// `windowsFrom` — and therefore `spend` — agrees too.
//
// It mutates and returns `data` rather than writing: `scripts/task.js`'s `stage`
// has route and liveness checks that must run in the same `update` callback, and
// its `start` builds the whole record before a single `replace`. Both would have
// to write twice otherwise.
//
// `at` is supplied so a caller that already has the record's own timestamp uses
// that one; a second `Date.now()` a millisecond later would leave `started` and
// the first move disagreeing for no reason.
function stampEntry(data, stage, at) {
    if (!data || typeof stage !== 'string' || !stage) return data;
    const when = Number.isFinite(at) ? at : Date.now();
    data.stage = stage;

    const clock = isRecord(data.clock) ? data.clock : {};
    const seen = clock[stage];
    clock[stage] = [isPair(seen) ? seen[0] : when, when];
    data.clock = clock;

    const moves = Array.isArray(data.moves) ? data.moves : [];
    const last = moves[moves.length - 1];
    if (!Array.isArray(last) || last[0] !== stage) {
        // Two elements, never three. The reading `moves` carries comes from a
        // transcript, and a CLI has none; `touch()` fills it in on the first
        // sighting after this.
        moves.push([stage, when]);
        data.moves = moves.slice(-MAX_MOVES);
    }
    // No `else`: reaching it means `moves` is already `data.moves` and its last
    // entry is this stage's, so there is nothing to write.
    return data;
}

// The distance across a `[first, last]` pair of sightings. Null when the
// stage was never sampled, sampled once, or sampled backwards: one sighting is
// a position, not a distance, and a backwards pair — compaction for tokens, a
// corrupted record for a clock — is worse than no answer.
function forwardPair(pair) {
    if (!Array.isArray(pair) || pair.length !== 2) return null;
    const spent = pair[1] - pair[0];
    return spent > 0 ? spent : null;
}

// What a stage cost, in tokens.
function burnOf(data, stage) {
    return forwardPair(data && data.burn && data.burn[stage]);
}

// How long a stage has been open, in milliseconds.
function clockOf(data, stage) {
    return forwardPair(data && data.clock && data.clock[stage]);
}

// What the gates in a stage took. A total rather than a pair, because a stage
// may open more than one and what is worth knowing is their sum. Zero is a real
// entry — a gate that took no measurable time still happened — and it is hidden
// here rather than left out of the record.
function waitedOf(data, stage) {
    const held = data && data.waited && data.waited[stage];
    return Number.isFinite(held) && held > 0 ? held : null;
}

// What a stage cost, as `hooks/leave.js` bucketed it out of the transcript.
// Absent on every entry written before that hook learned to, and on every
// session still running — `spend` is written once, at the end.
//
// The bucket is `{ requests, models }` with, when the transcript named one, an
// `effort` string beside them (the main session's effort in that stage) and,
// when the session's agents ran in
// that window, a `subagents` sub-object of the same shape beside them. What to
// do with the pair is the caller's: `lib/station.js` prices both and adds them.
// A stage where only agents ran carries a zero parent — `requests: 0`,
// `models: {}` — precisely so the `models` check below still finds it.
function spendOf(data, stage) {
    const seen = data && data.spend && data.spend[stage];
    return seen && typeof seen === 'object' && seen.models ? seen : null;
}

// The windows a session's stages occupied, for bucketing anything timestamped
// into them. Each runs to the next stage's start rather than to its own last
// touch, so time spent at a gate belongs to the stage that opened the gate and
// nothing falls between two windows. The first starts at -Infinity: the prompt
// that created the entry is older than the entry.
function windowsFrom(clock) {
    if (!clock || typeof clock !== 'object' || Array.isArray(clock)) return [];
    const names = Object.keys(clock).filter((n) =>
        Array.isArray(clock[n]) && clock[n].length === 2 && Number.isFinite(clock[n][0]));
    names.sort((a, b) => clock[a][0] - clock[b][0]);
    return names.map((stage, i) => ({
        stage,
        from: i === 0 ? -Infinity : clock[stage][0],
        to: i + 1 < names.length ? clock[names[i + 1]][0] : Infinity,
    }));
}

// The per-stage series the station's chart is drawn from. Ordered by when the
// stage was entered, which is the x axis. `burnOf` returns a distance, which is
// the wrong thing for a curve: a chart needs the height at each end, not the
// climb between them, so this reads the pairs directly, with the same
// validation `burnOf` does.
function seriesOf(data) {
    const clock = data && data.clock && typeof data.clock === 'object' && !Array.isArray(data.clock)
        ? data.clock : null;
    if (!clock) return [];
    const ok = (v) => Array.isArray(v) && v.length === 2 && Number.isFinite(v[0]) && Number.isFinite(v[1]);
    const names = Object.keys(clock).filter((n) => ok(clock[n]));
    names.sort((a, b) => clock[a][0] - clock[b][0]);
    return names.map((stage) => ({
        stage,
        from: clock[stage][0],
        to: clock[stage][1],
        burn: data.burn && ok(data.burn[stage]) ? data.burn[stage] : null,
        spend: spendOf(data, stage),
        // Through `waitedOf` rather than read raw, so the same "a zero is not a
        // wait" rule the show line uses holds in the station's table too.
        waited: waitedOf(data, stage),
    }));
}

// `moves` 是逐次記的序列，`clock` 每個 stage 只留最早與最近，所以一段
// verify → build → verify → build 在 `clock` 裡看起來像一段長 verify。第二次
// verify→build 要不要被看見，得數 `moves` 裡相鄰的 `from → to` 出現過幾次，
// 而不是看 `clock` 有沒有兩個 pair。
function returnsTo(data, from, to) {
    const moves = Array.isArray(data && data.moves) ? data.moves : [];
    let count = 0;
    for (let i = 1; i < moves.length; i++) {
        const prev = Array.isArray(moves[i - 1]) ? moves[i - 1][0] : null;
        const curr = Array.isArray(moves[i]) ? moves[i][0] : null;
        if (prev === from && curr === to) count++;
    }
    return count;
}

// Stamped when an AskUserQuestion goes out, consumed when it is answered. A
// `gateAt` nothing consumes — the session dies at a gate — is overwritten by the
// next one rather than repaired: the interval it measured has no end, so there
// is nothing to recover.
//
// `asked`, when given, is `{ stage, hash }` of the questions being asked:
// hooks/gate.js reads the previous one back to refuse a gate asked again
// unchanged after its answer (docs/90-agent/plans/2026-09-30-init-design.md
// §6). The same gate asked again keeps its first `at`, so a refused repeat
// does not move the moment an answer is measured against.
function gateOpen(projectRoot, sessionId, asked) {
    return update(projectRoot, sessionId, (data) => {
        data.gateAt = Date.now();
        if (asked && typeof asked.hash === 'string') {
            const prev = isRecord(data.gateAsked) ? data.gateAsked : null;
            const same = prev && prev.stage === asked.stage && prev.hash === asked.hash && Number.isFinite(prev.at);
            data.gateAsked = { stage: asked.stage, hash: asked.hash, at: same ? prev.at : Date.now() };
        }
        return true;
    });
}

// `answered.gate`: the questions just answered were this stage's gate
// (hooks/resume.js stageGateAsked reads the asked option one, not the
// answer), so it is stamped whichever option was picked and `task.js stage`
// may move on.
function gateClose(projectRoot, sessionId, answered) {
    return update(projectRoot, sessionId, (data) => {
        const gate = Boolean(answered && answered.gate) && Boolean(data.stage);
        if (gate) data.gateAnswered = { stage: data.stage, at: new Date().toISOString() };
        const opened = data.gateAt;
        if (!Number.isFinite(opened)) return gate;
        delete data.gateAt;
        if (!data.stage) return true;
        // `< 0` and not `<= 0`. A gate opened and answered inside one
        // millisecond is a real gate with nothing to add, and skipping it would
        // leave `waited` absent rather than zero — which reads, downstream,
        // exactly like a stage that never opened one.
        const held = Date.now() - opened;
        if (held < 0) return true;
        const waited = isRecord(data.waited) ? data.waited : {};
        const had = Number.isFinite(waited[data.stage]) ? waited[data.stage] : 0;
        waited[data.stage] = had + held;
        data.waited = waited;
        return true;
    });
}

// A gate left open: the record still holds gateAt, asked for the current stage,
// and no answer to that stage is newer. An app restart under a pending
// AskUserQuestion is recorded by Claude Code as a rejection and nothing asks
// again (docs/90-agent/judgements/2026-11-14-plan-gate-stuck.md).
const GATE_REOPENED = 'fankeel: the gate for the current stage was left open when the session was reopened. Before anything else, ask it again with AskUserQuestion.';
function gateLeftOpen(data) {
    if (!isRecord(data) || !Number.isFinite(data.gateAt) || !data.stage) return false;
    if (!isRecord(data.gateAsked) || data.gateAsked.stage !== data.stage) return false;
    const a = isRecord(data.gateAnswered) ? data.gateAnswered : null;
    if (a && a.stage === data.stage && Date.parse(a.at) > data.gateAt) return false;
    return true;
}

// The user answered the gate's `離開` question with "leaving" (hooks/resume.js):
// the work goes on, and this mark tells hooks/gate.js to hold the next question
// that needs the user rather than leave it waiting.
function setLeaving(projectRoot, sessionId) {
    return update(projectRoot, sessionId, (data) => {
        data.leavingAt = Date.now();
        return true;
    });
}

// hooks/gate.js held a question back from a user who is away: hooks/compact.ts
// compacts at the next turn.complete whatever `compact.at` says.
function setAway(projectRoot, sessionId) {
    return update(projectRoot, sessionId, (data) => {
        data.awayAt = Date.now();
        return true;
    });
}

// The user's next real prompt (hooks/inject.js) clears the three away marks:
// they are back. `preanswer` stays — it is this task's answer, not a state.
function clearAway(projectRoot, sessionId) {
    return update(projectRoot, sessionId, (data) => {
        if (data.awayAt === undefined && data.leavingAt === undefined && data.stopped === undefined) return false;
        delete data.awayAt;
        delete data.leavingAt;
        delete data.stopped;
        return true;
    });
}

// docs/03-decisions/2026-11-03-preanswered-gate.md: this task's own answers
// for its later gates, asked once at the plan gate (design's, on a route
// with no plan) and written by `task.js preanswer`. `answers` maps a stage
// to `Recommended` (take the option its gate marks so) or a pause label;
// hooks/gate.js reads anything else as `Recommended`. On this record only —
// no profile key carries one, and `task` and `down` clear it. `stops` names
// what lib/guard.js still stops while it is set: at a permission prompt, or
// denied and queued after the handover or `task.js away`.
const PREANSWER_STOPS = ['push', 'delete', 'merge', 'launch'];

function preanswerOf(data) {
    const p = data && data.preanswer;
    return isRecord(p) && isRecord(p.answers) ? p : null;
}

// guard-15: the preanswer.rules in force when the pre-answer began. lib/guard.js
// reads these, never the profile as it reads now, so a profile rewritten
// mid-pre-answer — by any command shape — excuses nothing.
function preanswerRules(data) {
    const p = preanswerOf(data);
    return p && Array.isArray(p.rules) ? p.rules : null;
}

function setPreanswer(projectRoot, sessionId, answers, rules) {
    return update(projectRoot, sessionId, (data) => {
        if (data.active !== true) return false;
        data.preanswer = { answers, stops: PREANSWER_STOPS.slice(), at: Date.now(), rules: Array.isArray(rules) ? rules.slice() : null };
        return true;
    });
}

// hooks/gate.js let a gate out carrying this task's answer. Whether the host
// then showed the question anyway is not known here: the mark says the hook
// answered it, nothing more.
function markPreanswered(projectRoot, sessionId, stage, label) {
    return update(projectRoot, sessionId, (data) => {
        const marks = isRecord(data.preanswered) ? data.preanswered : {};
        const prev = isRecord(marks[stage]) && Number.isInteger(marks[stage].backs) ? marks[stage].backs : 0;
        marks[stage] = { label, at: Date.now(), backs: prev + (/^\s*Back to\b/i.test(String(label)) ? 1 : 0) };
        data.preanswered = marks;
        return true;
    });
}

const trim = (s, max) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, max);

// docs/03-decisions/2026-11-05-away-entrance.md: what `task.js away` and the
// 離開 question's third answer (hooks/resume.js) pre-answer — every stage on
// the route, each at its (Recommended) option, the word lib/stages.js
// PREANSWER_RECOMMENDED holds and hooks/gate.js reads: the stages after this
// one, and the earlier ones a Back to can bring the task into again (away-8).
// No route: the full list. hooks/gate.js caps how often a Back to is
// pre-answered, so answering every stage cannot loop.
const FULL = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
function awayAnswers(route, stage) { // eslint-disable-line no-unused-vars
    const list = Array.isArray(route) && route.length ? route : FULL;
    return Object.fromEntries(list.map((s) => [s, 'Recommended']));
}

// The one entrance for a user who is leaving. leavingAt and this task's
// pre-answers land in one write, so no reader sees a session marked leaving
// with no answers yet. Only on an active entry; `update` writes nothing else.
// A leavingAt already there is kept (docs/03-decisions/2026-11-05-away-entrance.md):
// saying "leaving" again before coming back is the same absence, so the band
// and the phone keep counting minutes from the first one; only the
// pre-answers are replaced. clearAway is what makes the next leave a new one.
function leave(projectRoot, sessionId, answers, rules) {
    return update(projectRoot, sessionId, (data) => {
        if (data.active !== true) return false;
        const at = Date.now();
        if (!Number.isFinite(data.leavingAt)) data.leavingAt = at;
        data.preanswer = { answers, stops: PREANSWER_STOPS.slice(), at, rules: Array.isArray(rules) ? rules.slice() : null, deletes: [] };
        return true;
    });
}

// docs/99-archive/2026-11-11-plan-handover-design.md §3: the plan gate's
// option one. The pre-answers and handoverAt land in one write. Unlike
// leavingAt, the user's next prompt does not clear it: `task` and `down` do.
// docs/99-archive/2026-11-16-away-stuck-design.md §2: `deletes` is the
// plan's Delete: list the user saw in that question (hooks/resume.js passes
// it); lib/guard.js lets exactly those paths through. A copy, [] when absent.
function handover(projectRoot, sessionId, answers, rules, deletes) {
    const list = Array.isArray(deletes) ? deletes.filter((p) => typeof p === 'string' && p) : [];
    return update(projectRoot, sessionId, (data) => {
        if (data.active !== true) return false;
        const at = Date.now();
        data.handoverAt = new Date(at).toISOString();
        data.preanswer = { answers, stops: PREANSWER_STOPS.slice(), at, rules: Array.isArray(rules) ? rules.slice() : null, deletes: list };
        return true;
    });
}

function handedOver(data) {
    return Boolean(data && typeof data.handoverAt === 'string' && data.handoverAt);
}

// docs/99-archive/2026-11-16-away-stuck-design.md §5: where a handed-over
// or away task stopped with nothing left it could do, and the line the user
// has to type. `task.js stuck` writes `by: 'model'`, hooks/gate.js `gate`,
// hooks/stop.js `stop`, hooks/stop-failure.js `StopFailure`. Newest last,
// the newest STUCK_KEEP kept. An entry is `seen` once the user next speaks
// (hooks/inject.js calls markStuckSeen); land's 收工清單 lists all of them,
// seen or not, so clearAway leaves the list alone and only `task` drops it.
const STUCK_BY = ['model', 'gate', 'stop', 'StopFailure'];
const STUCK_KEEP = 50;

function stuckOf(data) {
    const s = data && data.stuck;
    return (Array.isArray(s) ? s : []).filter((e) => isRecord(e) && typeof e.at === 'string' && typeof e.why === 'string');
}

function unseenStuck(data) {
    return stuckOf(data)
        .filter((e) => e.seen === undefined)
        .map((e) => ({ at: e.at, why: e.why, run: typeof e.run === 'string' ? e.run : null, by: e.by }));
}

// update() says true for a change that wrote nothing, so `wrote` is what
// tells a stood-down record apart.
function addStuck(projectRoot, sessionId, entry) {
    const e = isRecord(entry) ? entry : {};
    const why = String(e.why == null ? '' : e.why).trim();
    if (!why || !STUCK_BY.includes(e.by)) return false;
    const run = typeof e.run === 'string' && e.run.trim() ? e.run.trim().slice(0, STOPPED_COMMAND_MAX) : null;
    let wrote = false;
    const ok = update(projectRoot, sessionId, (data) => {
        if (data.active !== true) return false;
        const list = stuckOf(data);
        list.push({ at: new Date().toISOString(), why, run, by: e.by });
        data.stuck = list.slice(-STUCK_KEEP);
        wrote = true;
        return true;
    });
    return Boolean(ok) && wrote;
}

function markStuckSeen(projectRoot, sessionId) {
    let marked = 0;
    const ok = update(projectRoot, sessionId, (data) => {
        if (!Array.isArray(data.stuck)) return false;
        const at = new Date().toISOString();
        for (const e of data.stuck) {
            if (isRecord(e) && e.seen === undefined) { e.seen = at; marked++; }
        }
        return marked > 0;
    });
    return ok ? marked : 0;
}

// hooks/guard.js stopped a pre-answered task's hard stop: asked while the user
// is here, refused and queued while they are away
// (docs/03-decisions/2026-11-06-away-queue.md). A list, newest last: the same
// command from the same cwd is one entry, moved to the end; the last
// STOPPED_LIST_MAX asked entries are kept, every queued one. The command is kept whole for the script
// lib/queued.js writes, up to STOPPED_COMMAND_MAX; screens cut it with
// stoppedLine. `why` is the agent's own tool description. clearAway takes it.
const STOPPED_MAX = 120;
const STOPPED_LIST_MAX = 20;
const STOPPED_COMMAND_MAX = 4000;

function stoppedOf(data) {
    const s = data && data.stopped;
    const list = Array.isArray(s) ? s : isRecord(s) ? [s] : [];
    return list.filter((e) => isRecord(e) && typeof e.kind === 'string' && typeof e.command === 'string');
}

function stoppedLine(command, count) {
    return trim(command, STOPPED_MAX) + (count > 1 ? ' (+' + (count - 1) + ')' : '');
}

function setStopped(projectRoot, sessionId, kind, command, extra) {
    const more = isRecord(extra) ? extra : {};
    return update(projectRoot, sessionId, (data) => {
        const entry = { kind: String(kind), command: String(command == null ? '' : command).slice(0, STOPPED_COMMAND_MAX), at: Date.now() };
        if (typeof more.why === 'string' && more.why.trim()) entry.why = trim(more.why, STOPPED_MAX);
        if (typeof more.cwd === 'string' && more.cwd) entry.cwd = more.cwd;
        if (typeof more.head === 'string' && more.head) entry.head = more.head;
        if (more.queued === true) entry.queued = true;
        const list = stoppedOf(data).filter((e) => !(e.command === entry.command && (e.cwd || '') === (entry.cwd || '')));
        list.push(entry);
        // §1 of the 2026-11-12 batch design: a queued entry belongs to the
        // 收工清單 and is kept whole; only the asked ones are capped, oldest out.
        let over = list.filter((e) => e.queued !== true).length - STOPPED_LIST_MAX;
        data.stopped = list.filter((e) => e.queued === true || over-- <= 0);
        return true;
    });
}

// The hard stop that asked has been approved and ran (hooks/budget.js, PostToolUse): its entry
// goes, so the band, the Pane and the phone stop saying 停在…. A queued entry was refused and
// never ran, so it stays for the list the user is shown when back. Writes nothing when no entry matches.
function clearStopped(projectRoot, sessionId, command, cwd) {
    const cmd = String(command == null ? '' : command).slice(0, STOPPED_COMMAND_MAX);
    return update(projectRoot, sessionId, (data) => {
        const list = stoppedOf(data);
        const keep = list.filter((e) => e.queued === true || e.command !== cmd || (e.cwd || '') !== (cwd || ''));
        if (keep.length === list.length) return false;
        if (keep.length) data.stopped = keep;
        else delete data.stopped;
        return true;
    });
}

// The shape every list field under this file shares: strings only, blanks
// dropped. `seenOf` and `intendsOf` are exactly this; `claimsOf` and
// `notesOf` layer their own fallback and cap on top of it.
function stringsOf(data, field) {
    if (!data || !Array.isArray(data[field])) return [];
    return data[field].filter((c) => typeof c === 'string' && c.trim());
}

// Newest last, oldest evicted, a repeat dropped rather than pushing a
// still-useful entry out — `addNote` (its plain notes path), `addClaim` and
// `addSeen` are this same shape with a different field, reader and cap.
function appendUnique(projectRoot, sessionId, field, text, readList, max) {
    return update(projectRoot, sessionId, (data) => {
        const list = readList(data);
        if (list.includes(text)) return false;
        list.push(text);
        data[field] = list.slice(-max);
        return true;
    });
}

function laterOf(data) {
    return stringsOf(data, 'later').map((n) => trim(n, MAX_LATER_LEN));
}

// A note that repeats one already held is dropped rather than pushing a
// still-useful one out — the same lesson learned twice is not two lessons.
// A `later: ` note goes to `later` instead, prefix off, never evicted.
function addNote(projectRoot, sessionId, note) {
    const raw = String(note == null ? '' : note).trim();
    if (LATER_NOTE.test(raw)) {
        const whole = trim(raw.replace(LATER_NOTE, ''), Infinity);
        const later = whole.length > MAX_LATER_LEN ? whole.slice(0, MAX_LATER_LEN - 1) + '…' : whole;
        if (!later) return false;
        // Not appendUnique: update reads a change that writes nothing as
        // success, and a repeated later must answer false.
        let added = false;
        const ok = update(projectRoot, sessionId, (data) => {
            const list = laterOf(data);
            if (list.includes(later)) return false;
            data.later = list.concat(later);
            added = true;
            return true;
        });
        return ok && added;
    }
    const text = trim(note, MAX_NOTE_LEN);
    if (!text) return false;
    return appendUnique(projectRoot, sessionId, 'notes', text,
        (data) => Array.isArray(data.notes) ? data.notes.filter((n) => typeof n === 'string') : [],
        MAX_NOTES);
}

// Which part of another session's work this one took over. Written on the
// taker's own record only; the one taken from reads it from the taker's line.
function takesOf(data) {
    if (!data || !Array.isArray(data.takes)) return [];
    return data.takes
        .filter((t) => t && typeof t.from === 'string' && typeof t.part === 'string' && t.part.trim())
        .map((t) => ({ from: t.from, part: trim(t.part, MAX_NOTE_LEN) }));
}

function addTake(projectRoot, sessionId, from, part) {
    const text = trim(part, MAX_NOTE_LEN);
    if (!from || !text) return false;
    return update(projectRoot, sessionId, (data) => {
        const list = takesOf(data);
        if (list.some((t) => t.from === from && t.part === text)) return false;
        list.push({ from, part: text });
        data.takes = list.slice(-MAX_TAKES);
        return true;
    });
}

// Which files this task is in. Nobody is asked for it and nobody declares it:
// it is what happened, file-level, because rolling up to the directory would
// make two sessions in two files of one directory read as a collision.
//
// `scope` is the compat path, and it needs no migration step. A record written
// before this change had its declared scope used as a collision claim already,
// so reading it as one loses nothing, and the session's next edit writes
// `claims`.
function claimsOf(data) {
    if (!data) return [];
    const held = Array.isArray(data.claims) ? data.claims
        : Array.isArray(data.scope) ? data.scope : [];
    return stringsOf({ claims: held }, 'claims');
}

// Which repository, for the docs lookup — the one question the old field asked
// that a person could answer accurately. It reports what is on the record and
// derives nothing: whether the first segment of a path names a repository is a
// question about the disk, and `projectRootsFor` is where the disk is read.
function projectOf(data) {
    return data && typeof data.project === 'string' ? data.project.trim() : '';
}

// Newest last, oldest evicted. A path already held returns true without writing
// the record, which is the common case — a task editing one file two hundred
// times writes here once — and is what makes a hook on every edit in every
// session on the machine affordable.
//
// It does take and release the lock on the way, which the measurement says costs
// 0.47ms against a bare read. Skipping the lock for the repeat would need a
// second, unlocked read to find out it was a repeat, and nothing here is short of
// half a millisecond inside a five-second budget.
function addClaim(projectRoot, sessionId, rel) {
    const text = String(rel == null ? '' : rel).trim();
    if (!text) return false;
    return appendUnique(projectRoot, sessionId, 'claims', text, claimsOf, MAX_CLAIMS);
}

// One line, replaced rather than appended. A list of next steps is a plan, and a
// plan belongs in a file someone agreed to.
//
// `handoffAt`, an ISO stamp, marks the line as a hand-off the user asked for
// (`task.js next --handoff`): a new session can then tell it from an entry
// that was simply left. Any `next` written without it takes the mark back,
// and a cleared `next` cannot keep one.
function setNext(projectRoot, sessionId, next, handoffAt, handoffSha) {
    const text = trim(next, MAX_NEXT_LEN);
    return update(projectRoot, sessionId, (data) => {
        if (text) data.next = text;
        else delete data.next;
        if (text && typeof handoffAt === 'string' && handoffAt) data.handoff = handoffAt;
        else delete data.handoff;
        // HEAD at hand-off lives and dies with the hand-off mark, by the same rule.
        if (text && typeof handoffAt === 'string' && handoffAt && typeof handoffSha === 'string' && handoffSha) data.handoffSha = handoffSha;
        else delete data.handoffSha;
        return true;
    });
}

// The sha recorded at hand-off, read only while the entry is still a hand-off.
function handoffShaOf(data) {
    return handoffOf(data) && typeof data.handoffSha === 'string' && data.handoffSha ? data.handoffSha : null;
}

function notesOf(data) {
    return stringsOf(data, 'notes')
        .slice(-MAX_NOTES)
        .map((n) => trim(n, MAX_NOTE_LEN));
}

function nextOf(data) {
    return trim(data && data.next, MAX_NEXT_LEN) || null;
}

// The hand-off stamp, or null. Only with a `next` beside it: a hand-off with
// nothing to pick up is not one, and `task.js task` clears `next` on a rename.
function handoffOf(data) {
    const at = data && typeof data.handoff === 'string' ? data.handoff : '';
    return at && Number.isFinite(Date.parse(at)) && nextOf(data) ? at : null;
}

function updatedAt(data) {
    const t = Date.parse((data && data.updated) || '');
    return Number.isNaN(t) ? null : t;
}

// An entry with no usable timestamp is not stale. Staleness exists to soften a
// claim, never to invent one about an entry that has not said anything.
function isStale(data, now) {
    const t = updatedAt(data);
    if (t === null) return false;
    return (now - t) > STALE_MS;
}

// neighbour-waiter (docs/90-agent/plans/2026-11-13-neighbour-waiter-design.md §3):
// the sessions waiting on this one. scripts/wait.js --for writes `waitingFor`
// on the waiter's own entry (invariant 1) and removes it on every exit it gets
// to run; `pid` is that wait process, so a wait killed before it could clean
// up stops counting once its process is gone. A waiter whose own session is
// not live, or is presumed gone, does not count either.
function waitersOn(projectRoot, sessionId, liveState, now) {
    const live = require('./live.js');
    const t = now === undefined ? Date.now() : now;
    const out = [];
    for (const e of readActive(projectRoot)) {
        const w = e.data.waitingFor;
        if (e.sessionId === sessionId || !w || typeof w !== 'object' || w.session !== sessionId) continue;
        if (w.pid !== undefined && !live.running(Number(w.pid))) continue;
        const dir = e.data.configDir;
        if (!live.isLive(liveState, e.sessionId, dir) || live.presumedGone(liveState, e.sessionId, dir, e.data, t)) continue;
        out.push({
            sessionId: e.sessionId,
            task: (typeof e.data.task === 'string' && e.data.task.trim()) || 'untitled',
            why: typeof w.why === 'string' ? w.why : '',
            since: typeof w.since === 'string' ? w.since : '',
            host: typeof e.data.host === 'string' && e.data.host ? e.data.host : null,
        });
    }
    return out;
}

function waitersLine(waiters) {
    return '有 ' + waiters.length + ' 個 session 在等你：'
        + waiters.map((w) => w.sessionId.slice(0, 8) + (w.why ? ' ' + w.why : '')).join('、');
}

// neighbour-notify (docs/90-agent/plans/2026-11-16-neighbour-notify-design.md §A):
// a `next` that pauses on a neighbour names it as `等 <id8>`. The full id of
// the first such id8 that is an active, live session other than this one;
// null when the text names none.
const NEIGHBOUR_RE = /等\s*([0-9a-f]{8})/g;

function neighbourIn(projectRoot, sessionId, text, liveState) {
    if (typeof text !== 'string' || !text) return null;
    const live = require('./live.js');
    const t = Date.now();
    const active = readActive(projectRoot);
    for (const m of text.matchAll(NEIGHBOUR_RE)) {
        for (const e of active) {
            if (e.sessionId === sessionId || !e.sessionId.startsWith(m[1])) continue;
            const dir = e.data.configDir;
            if (!live.isLive(liveState, e.sessionId, dir) || live.presumedGone(liveState, e.sessionId, dir, e.data, t)) continue;
            return e.sessionId;
        }
    }
    return null;
}

// The one line `task.js next` prints and hooks/stop.js refuses with: the
// controller runs it in the background, so the harness wakes the session
// when wait.js exits. The why sits in double quotes; what a shell would
// still expand there is escaped.
const PLUGIN_DIR = path.resolve(__dirname, '..').replace(/\\/g, '/');

function waitLine(full, why, sessionId) {
    const quoted = String(why == null ? '' : why).replace(/["\\`$]/g, (c) => '\\' + c);
    return 'wait: run in background, then end the turn — node ' + PLUGIN_DIR + '/scripts/wait.js --for ' + full
        + ' --why "' + quoted + '" --session ' + sessionId;
}

// §B: what a holder that lands or stands down prints for each waiter. A
// waiter with a host gets a SendMessage line for the controller to send; one
// without is left to its own wait.js, which wakes on the land or the down.
function notifyLines(waiters, holder, event) {
    const who = String((holder && holder.sessionId) || '').slice(0, 8);
    const task = (holder && typeof holder.task === 'string' && holder.task.trim()) || 'untitled';
    return (Array.isArray(waiters) ? waiters : []).map((w) => (w.host
        ? 'notify: SendMessage to=' + w.host + ' — "' + who + '（' + task + '）已 ' + event + '，你等的「' + (w.why || '') + '」可以重跑了"'
        : 'notify: ' + String(w.sessionId).slice(0, 8) + ' 沒有 host — 它的 wait.js 會自己醒'));
}

function ageText(data, now) {
    const t = updatedAt(data);
    if (t === null) return null;
    const ms = Math.max(0, now - t);
    const hours = Math.floor(ms / 3600e3);
    if (hours < 1) return '<1h';
    if (hours < 24) return hours + 'h';
    return Math.floor(hours / 24) + 'd';
}

// A stage agent in flight: `{ stage, at, agentId?, lap?, group }`, written by
// hooks/brief.js when a `fankeel-brain` starts and cleared by hooks/gate.js
// once that stage's handoff carries a gate. `controlFor` in lib/stages.js
// tells the controller to SendMessage the agent rather than dispatch another
// on the same group.
//
// `data.inflight` holds one mark directly for the ordinary case — at most one
// stage agent running at a time, the shape every reader and fixture written
// before group-parallel build already expects — and only promotes to an
// array of marks once a second concurrent one exists. `inflights(data)` is
// the one place that reads both shapes as one.
function inflights(data) {
    const raw = data && data.inflight;
    if (Array.isArray(raw)) return raw.filter((m) => m && typeof m === 'object');
    if (raw && typeof raw === 'object') return [raw];
    return [];
}

// `group` is explicit when the caller already knows it (a re-mark on
// SendMessage, tests); left out, it is one more than the highest group ever
// given for this same `stage` and `lap` (1 for the first), kept in
// `data.groupSeq` so it does not fall back once a mark clears and a number a
// finished brain held is never given to a later one; decided inside the lock
// so two brains started together never claim the same one. A second
// call with the same `agentId` replaces that mark rather than adding
// another, the way a SendMessage re-delivery has always re-set it. Returns
// the assigned group, or null if the record could not be updated. `kind` is
// `group` or `close`, which case a build brain was sent for; a mark with none
// reads as it always did.
function markInflight(projectRoot, sessionId, stage, agentId, lap, group, kind) {
    let assigned = null;
    const ok = update(projectRoot, sessionId, (data) => {
        const stageName = String(stage || '');
        const lapNum = Number.isInteger(lap) && lap > 0 ? lap : null;
        const kept = inflights(data).filter((m) => m.agentId !== agentId);
        const seq = data.groupSeq && typeof data.groupSeq === 'object' ? data.groupSeq : (data.groupSeq = {});
        const seqKey = stageName + ':' + (lapNum || 0);
        const top = Number.isInteger(seq[seqKey]) ? seq[seqKey] : 0;
        assigned = Number.isInteger(group) && group > 0 ? group : top + 1;
        seq[seqKey] = Math.max(top, assigned);
        const mark = { stage: stageName, at: Date.now(), group: assigned };
        if (typeof agentId === 'string' && agentId) mark.agentId = agentId;
        // The lap the brief's handoff and commit paths were built with, so
        // scripts/await.js watches those files and not a lap recomputed later.
        if (lapNum) mark.lap = lapNum;
        // Which case the brain was sent for — `group` (task numbers) or `close`
        // (the stage's own gate-bearing run) — so scripts/await.js can tell them
        // apart; a mark with none reads as it always did.
        if (kind === 'group' || kind === 'close') mark.kind = kind;
        const next = kept.concat([mark]);
        data.inflight = next.length === 1 ? next[0] : next;
        return true;
    });
    return ok ? assigned : null;
}

// Removes one mark by `agentId`, leaving any other one standing — a group
// brain's own mark clearing does not clear its still-running siblings'. With
// no `agentId` (the shape every caller before group-parallel build used),
// every mark on the record clears, same as deleting the old single field.
// Collapses back to a bare mark, not a one-element array, once only one is
// left, so a reader written for the ordinary case keeps seeing it that way.
function clearInflight(projectRoot, sessionId, agentId) {
    return update(projectRoot, sessionId, (data) => {
        if (!('inflight' in data)) return false;
        const before = inflights(data);
        const kept = agentId ? before.filter((m) => m.agentId !== agentId) : [];
        if (kept.length === before.length) return false;
        if (!kept.length) delete data.inflight;
        else data.inflight = kept.length === 1 ? kept[0] : kept;
        return true;
    });
}

// build-4: what a controller's Agent call sent a build brain for — `build
// group <n>` or `build close` — noted by hooks/guard.js before the dispatch,
// because the brain's own transcript is not on disk yet when hooks/brief.js
// runs for it. A mark numbered by counting the marks still standing gave group
// 2 the number 1 once group 1's mark had cleared (2026-10-02). Oldest first; a
// note older than DISPATCH_TTL_MS is a dispatch that never started, and drops.
const DISPATCH_TTL_MS = 10 * 60 * 1000;
const MAX_DISPATCHES = 8;

function queueDispatch(projectRoot, sessionId, sent, now) {
    if (!sent || (sent.kind !== 'group' && sent.kind !== 'close')) return false;
    const at = Number.isFinite(now) ? now : Date.now();
    return update(projectRoot, sessionId, (data) => {
        const kept = (Array.isArray(data.dispatching) ? data.dispatching : []).filter((d) => d && at - d.at < DISPATCH_TTL_MS);
        const note = { kind: sent.kind, at };
        if (sent.kind === 'group' && Number.isInteger(sent.group)) note.group = sent.group;
        data.dispatching = kept.concat([note]).slice(-MAX_DISPATCHES);
        return true;
    });
}

// The note a starting brain takes: the one equal to `match` when its prompt
// is given, so no later brain is handed it, else (a null `match`: the prompt
// could not be read) the oldest. Null when none is there.
function takeDispatch(projectRoot, sessionId, match, now) {
    const at = Number.isFinite(now) ? now : Date.now();
    let taken = null;
    update(projectRoot, sessionId, (data) => {
        if (!Array.isArray(data.dispatching)) return false;
        const live = data.dispatching.filter((d) => d && at - d.at < DISPATCH_TTL_MS);
        const same = (d) => d.kind === match.kind && (d.group || null) === (match.group || null);
        const i = match ? live.findIndex(same) : (live.length ? 0 : -1);
        if (i >= 0) taken = live.splice(i, 1)[0];
        if (live.length) data.dispatching = live;
        else delete data.dispatching;
        return true;
    });
    if (!taken) return null;
    return taken.kind === 'group' ? { kind: 'group', group: taken.group } : { kind: 'close' };
}

// What git saw this task write, kept beside `claims` rather than in it. A
// shared tree shows every session every dirty file, so a git pass names no
// writer: weak evidence, shown but not a claim. Same cap and eviction as
// `claims`. A record written before this field reads as holding none, and
// nothing is migrated.
function seenOf(data) {
    return stringsOf(data, 'seen');
}

function addSeen(projectRoot, sessionId, rel) {
    const text = String(rel == null ? '' : rel).trim();
    if (!text) return false;
    return appendUnique(projectRoot, sessionId, 'seen', text, seenOf, MAX_CLAIMS);
}

// What this task means to edit, from its plan's Files blocks or its design's
// file table, set by `task.js intends`. Replaced whole on each call and capped
// like `claims`. Nothing blocks on it: it is compared and printed.
const MAX_INTENDS = 60;

function intendsOf(data) {
    return stringsOf(data, 'intends');
}

// The TODO entry ids `task.js start --todo` linked this task to, the ones its
// `land` closes. Written once at start; a new task clears them.
function todosOf(data) {
    return stringsOf(data, 'todo');
}

function setIntends(projectRoot, sessionId, paths) {
    const list = [];
    for (const p of Array.isArray(paths) ? paths : []) {
        const text = String(p == null ? '' : p).trim();
        if (text && !list.includes(text)) list.push(text);
    }
    return update(projectRoot, sessionId, (data) => {
        data.intends = list.slice(-MAX_INTENDS);
        return true;
    });
}

module.exports = {
    configDirOf,
    rootsPath,
    readRawRoots,
    isRootRecord,
    readRoots,
    STALE_MS,
    MAX_NOTES,
    MAX_NOTE_LEN,
    MAX_LATER_LEN,
    MAX_NEXT_LEN,
    MAX_CLAIMS,
    MAX_MOVES,
    MAX_INTENDS,
    addNote,
    addTake,
    takesOf,
    burnOf,
    clockOf,
    waitedOf,
    spendOf,
    seriesOf,
    returnsTo,
    windowsFrom,
    claimsOf,
    projectOf,
    addClaim,
    seenOf,
    addSeen,
    intendsOf,
    todosOf,
    setIntends,
    setNext,
    notesOf,
    laterOf,
    nextOf,
    handoffOf,
    handoffShaOf,
    launchRoot,
    findStateRoot,
    resolveRoot,
    rootFor,
    stateDir,
    sessionPath,
    readSession,
    readAll,
    readActive,
    ensureLayout,
    ensureIgnored,
    sleepMs,
    writeAtomic,
    // Exported below `update` and `replace` on purpose: it is the only writer
    // here that takes no lock, and the only caller left who should reach for it
    // is one already holding one. `docs/registry.md` used to say the lock worked
    // because every writer goes through this module — which was true of nine
    // writes in `scripts/task.js` that went through this function.
    writeSession,
    update,
    replace,
    touch,
    stampEntry,
    gateOpen,
    gateClose,
    gateLeftOpen,
    GATE_REOPENED,
    setLeaving,
    setAway,
    clearAway,
    PREANSWER_STOPS,
    preanswerOf,
    preanswerRules,
    setPreanswer,
    markPreanswered,
    leave,
    handover,
    handedOver,
    stuckOf,
    unseenStuck,
    addStuck,
    markStuckSeen,
    setStopped,
    clearStopped,
    stoppedOf,
    stoppedLine,
    STOPPED_LIST_MAX,
    STOPPED_MAX,
    awayAnswers,
    updatedAt,
    isStale,
    waitersOn,
    waitersLine,
    neighbourIn,
    waitLine,
    notifyLines,
    ageText,
    markInflight,
    clearInflight,
    queueDispatch,
    takeDispatch,
    inflights,
};
