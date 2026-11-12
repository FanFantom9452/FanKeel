'use strict';
// lib/facts.js: the line format of a task's context.md and the cut each
// stage's brief takes from it
// (docs/90-agent/plans/2026-11-12-survey-module-miss-design.md §3).
//
//   - <fact> — <path:line> @ <short sha> [<stage>]
//
// scripts/context.js stamps the stage from the registry; the agent never
// types it. A line written before the stamp has none, and every stage gets it
// until CAP pushes it out. Pure functions: scripts/context.js writes the file,
// lib/render.js and scripts/ledger.js read it through here.
const fs = require('node:fs');

const LINE = /^- (.+) — (\S+) @ ([0-9a-f]{4,40})(?: \[([a-z]+)\])?$/;

// Which earlier stages' facts a stage's brief also takes. A stage not named
// here takes only its own.
const UPSTREAM = { design: ['survey'], plan: ['survey', 'design'], verify: ['build'] };

// Bytes of context lines one brief carries, the newest kept.
const CAPS = { survey: 2000, design: 2000, plan: 1200, build: 600, verify: 800, audit: 600, land: 200 };

const lineOf = (e) => '- ' + e.fact + ' — ' + e.at + ' @ ' + e.sha + (e.stage ? ' [' + e.stage + ']' : '');
const pathOf = (p) => String(p || '').replace(/\\/g, '/').replace(/:\d+(?:-\d+)?$/, '');

function readEntries(file) {
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return []; }
    return text.split(/\r?\n/).map((l) => LINE.exec(l)).filter(Boolean)
        .map((m) => ({ fact: m[1], at: m[2], sha: m[3], stage: m[4] || '' }));
}

// `entries` oldest first, as the file holds them. A line stays when its stage
// is this one or upstream of it, when its path is one of `paths`, or when it
// has no stage; then the oldest go until the rest fit the stage's cap. A stage
// CAPS does not name gets every line, uncut.
function slice(entries, opts) {
    const list = Array.isArray(entries) ? entries : [];
    const stage = opts && opts.stage;
    if (!Object.prototype.hasOwnProperty.call(CAPS, stage)) return { kept: list.slice(), dropped: 0 };
    const want = new Set([stage].concat(UPSTREAM[stage] || []));
    const paths = new Set(((opts && opts.paths) || []).map(pathOf));
    const match = list.filter((e) => !e.stage || want.has(e.stage) || paths.has(pathOf(e.at)));
    let bytes = 0;
    let from = match.length;
    while (from > 0) {
        const b = Buffer.byteLength(lineOf(match[from - 1]) + '\n', 'utf8');
        if (bytes + b > CAPS[stage]) break;
        bytes += b;
        from--;
    }
    return { kept: match.slice(from), dropped: from };
}

module.exports = { UPSTREAM, CAPS, lineOf, readEntries, slice };
