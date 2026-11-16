'use strict';

// docs/99-archive/2026-11-14-land-log-design.md §1-2. One line before and
// one after each land step that repeats a side effect when run twice, in
// .fankeel/build/task-<started>/land-log.jsonl, and .fankeel/land.lock, which
// keeps two sessions from landing into one main checkout at once. The lock is
// judged by its session, not its pid: land.js exits the moment merge is done,
// and the lock has to outlive it until `land.js release` finds the merged main
// green (or a clean succeeds). profile-priority §3: version.js no longer drops it.

const fs = require('node:fs');
const path = require('node:path');
const registry = require('./registry.js');
const { dirFor } = require('./handoff.js');
const { acquire, MAX_AGE_MS } = require('./suitelock.js');

// `test` is the merged main's run, logged by `land.js release`: done only, with
// { sha, tree, ok, pass, fail }. `land.js clean` reads it while away.
const STEPS = ['merge', 'version', 'record', 'card', 'test'];

function fileFor(root, data) {
    const dir = dirFor(root, data);
    return dir ? dir + '/land-log.jsonl' : null;
}

function append(file, step, phase, data) {
    if (!file) return false;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.appendFileSync(file, JSON.stringify({ step, phase, at: new Date().toISOString(), data: data || {} }) + '\n');
    return true;
}

const begin = (file, step, data) => append(file, step, 'begin', data);
const done = (file, step, data) => append(file, step, 'done', data);

// The lines in order. A line that does not parse is a write cut short, which
// only the last line can be, and is skipped.
function entries(file) {
    if (!file) return [];
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch (e) {
        // Only a log not yet written means no steps; a read that failed (EBUSY, EACCES) must not look like "nothing done".
        if (e && e.code === 'ENOENT') return [];
        e.landlog = file;
        throw e;
    }
    const out = [];
    for (const line of text.split(/\r?\n/)) {
        if (!line.trim()) continue;
        let row;
        try { row = JSON.parse(line); } catch (e) { continue; }
        if (row && STEPS.includes(row.step) && (row.phase === 'begin' || row.phase === 'done')) out.push(row);
    }
    return out;
}

// { [step]: { phase, data } }: the first done stands; otherwise the latest line.
// A `test` line is a run, not a side effect a rerun would repeat: its latest stands.
function state(file) {
    const out = {};
    for (const row of entries(file)) {
        if (row.step !== 'test' && out[row.step] && out[row.step].phase === 'done') continue;
        out[row.step] = { phase: row.phase, data: row.data && typeof row.data === 'object' ? row.data : {} };
    }
    return out;
}

const lockPath = (root) => path.join(root, '.fankeel', 'land.lock');

function readLock(root) {
    try {
        const h = JSON.parse(fs.readFileSync(lockPath(root), 'utf8'));
        return h && typeof h === 'object' && !Array.isArray(h) ? h : null;
    } catch (e) {
        return null;
    }
}

// The holder while it still holds: its session has an entry that is not
// active:false, and the lock is younger than MAX_AGE_MS (a crashed session stays
// active:true). Null otherwise.
function holding(root, holder, now = Date.now()) {
    if (!holder || typeof holder.session !== 'string') return null;
    const data = registry.readSession(root, holder.session);
    if (!data || data.active === false) return null;
    const at = Date.parse(holder.at);
    if (!Number.isFinite(at) || now - at > MAX_AGE_MS) return null;
    return { session: holder.session, task: data.task || '', stage: data.stage || '' };
}

function takeLock(root, sessionId) {
    const file = lockPath(root);
    const holder = readLock(root);
    if (holder && holder.session === sessionId) return { ok: true };
    const live = holding(root, holder);
    if (live) return { ok: false, holder: live };
    try { fs.unlinkSync(file); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    registry.ensureIgnored(root, ['land.lock']);
    acquire({ file, owner: { session: sessionId }, pollMs: 200 });
    return { ok: true };
}

function dropLock(root, sessionId) {
    const holder = readLock(root);
    if (!holder || holder.session !== sessionId) return false;
    try { fs.unlinkSync(lockPath(root)); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    return true;
}

module.exports = { STEPS, fileFor, begin, done, entries, state, lockPath, readLock, takeLock, dropLock };
