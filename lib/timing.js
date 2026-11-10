'use strict';

// How long each hook run took, one JSON line per run, one file per UTC day under
// `.fankeel/build/timing/` (ignored by `.fankeel/.gitignore`'s `build/`).
// `lib/hook.js` writes it; `hooks/stop.js` and anyone asking whether the hooks
// slow down as sessions pile up read it. Nothing here may throw: a hook that
// cannot record its time still has to do its job.

const fs = require('node:fs');
const path = require('node:path');

// A run slower than this counts as slow. The 2026-11-09 parallel-session
// judgement flips when the median over eight or more live sessions reaches it.
const SLOW_MS = 2000;

function dirFor(root) {
    return path.join(root, '.fankeel', 'build', 'timing');
}

function dayOf(at) {
    return new Date(at).toISOString().slice(0, 10);
}

// False, and nothing created, for a project that never started fankeel: a hook
// runs in every project on the machine.
function record(root, row) {
    try {
        if (!fs.existsSync(path.join(root, '.fankeel'))) return false;
        const dir = dirFor(root);
        fs.mkdirSync(dir, { recursive: true });
        fs.appendFileSync(path.join(dir, dayOf(row.at) + '.jsonl'), JSON.stringify(row) + '\n');
        return true;
    } catch (e) {
        return false;
    }
}

function read(root, day) {
    let text;
    try {
        text = fs.readFileSync(path.join(dirFor(root), day + '.jsonl'), 'utf8');
    } catch (e) {
        return [];
    }
    const rows = [];
    for (const line of text.split('\n')) {
        if (!line) continue;
        try {
            const r = JSON.parse(line);
            if (r && typeof r.ms === 'number') rows.push(r);
        } catch (e) { /* a torn line is not a row */ }
    }
    return rows;
}

function median(nums) {
    if (!nums.length) return 0;
    const s = nums.slice().sort((a, b) => a - b);
    const mid = s.length >> 1;
    return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

// `stop` rows are left out: with a phone attached the hook holds for up to
// `phone.hold` seconds on purpose, and that is waiting, not slowness.
function summarize(root, day, opts) {
    const minActive = (opts && opts.minActive) || 0;
    const ms = read(root, day)
        .filter((r) => r.hook !== 'stop' && r.activeSessions >= minActive)
        .map((r) => r.ms);
    return {
        runs: ms.length,
        over2s: ms.filter((m) => m > SLOW_MS).length,
        medianMs: median(ms),
        maxMs: ms.length ? Math.max(...ms) : 0,
    };
}

module.exports = { SLOW_MS, dirFor, record, read, summarize };
