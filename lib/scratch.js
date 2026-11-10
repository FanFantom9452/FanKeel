'use strict';

// Who cleans the scratch roots lib/handoff.js `scratchDir` names (judgement
// docs/90-agent/judgements/2026-11-10-agent-write-path-rules.md, step C). A
// task's `scratch/` goes when it lands; a session's `.fankeel/tmp/<id8>/` goes
// at SessionEnd; scripts/tmp-clean.js lists the rest and removes it only with
// --apply. Reports beside `scratch/` are never touched.

const fs = require('node:fs');
const path = require('node:path');
const { taskScratch, withCheckout } = require('./handoff.js');

// What /fankeel-ask keeps in ask/: its brief, answer and research files.
// Anything else there is somebody's scratch.
const ASK_KEEP = /^\d+-.+-(?:brief|answer|research)\.(?:md|html)$/;

// Files under `dir` at any depth, 0 for one that is not there.
function countFiles(dir) {
    let n = 0;
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return 0; }
    for (const e of entries) n += e.isDirectory() ? countFiles(path.join(dir, e.name)) : 1;
    return n;
}

// Removes `dir` and says how many files it held; null when it was not there.
function removeDir(dir) {
    if (!dir || !fs.existsSync(dir)) return null;
    const files = countFiles(dir);
    fs.rmSync(dir, { recursive: true, force: true });
    return { dir: dir.split(path.sep).join('/'), files };
}

const removeScratch = (root, data) => removeDir(taskScratch(root, data));

function tmpDirOf(root, sessionId) {
    const id8 = String(sessionId || '').replace(/[^0-9A-Za-z]/g, '').slice(0, 8);
    return root && id8 ? path.join(root, '.fankeel', 'tmp', id8) : null;
}

const removeSessionTmp = (root, sessionId) => removeDir(tmpDirOf(root, sessionId));

// Every landed task's scratch still on disk. `entries` is registry.readAll's.
function landedScratch(root, entries) {
    const out = [];
    for (const e of entries) {
        if (!e.data || !e.data.land) continue;
        const dir = taskScratch(root, withCheckout(root, e.data));
        if (dir && fs.existsSync(dir)) out.push(dir.split(path.sep).join('/'));
    }
    return out;
}

// The entries of `.fankeel/tmp/`, split into those a running session owns
// (its id8) and the rest.
function tmpEntries(root, runningIds) {
    const dir = path.join(root, '.fankeel', 'tmp');
    let names;
    try { names = fs.readdirSync(dir); } catch (e) { return { dir, free: [], held: [] }; }
    const live = new Set([...(runningIds || [])].map((id) => String(id).slice(0, 8)));
    const free = [];
    const held = [];
    for (const name of names.sort()) (live.has(name) ? held : free).push(name);
    return { dir, free, held };
}

// How many entries each scratch root holds, for scripts/residue.js.
function rootCounts(root) {
    const list = (rel) => { try { return fs.readdirSync(path.join(root, rel)); } catch (e) { return null; } };
    const build = list('.fankeel/build');
    const ask = list('.fankeel/build/ask');
    const tmp = list('.fankeel/tmp');
    const scratch = (build || []).filter((n) => /^task-\d{8}T\d{6}$/.test(n) && fs.existsSync(path.join(root, '.fankeel/build', n, 'scratch'))).length;
    return [
        { root: '.fankeel/build/', count: build ? build.length : 0 },
        { root: '.fankeel/build/task-*/scratch/', count: scratch },
        { root: '.fankeel/build/ask/ (not a brief, answer or research)', count: ask ? ask.filter((n) => !ASK_KEEP.test(n)).length : 0 },
        { root: '.fankeel/tmp/', count: tmp ? tmp.length : 0 },
    ];
}

module.exports = { removeScratch, removeSessionTmp, landedScratch, tmpEntries, rootCounts };
