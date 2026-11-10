'use strict';

// The suite leaked a temporary directory per fixture from the day it was
// written until 2026-09-07, by which point 957,746 of them stood under %TEMP%
// on one machine. `tests/tmp.js` stops new ones; this removes the old.
//
// The prefix is a constant rather than an argument on purpose: a cleaner that
// can be pointed at an arbitrary name is a cleaner that can be pointed at the
// wrong one, and this one runs against the user's temp directory.
//
// Judgement 2026-11-10-agent-write-path-rules, step C: it also covers the
// repository's own scratch roots — `.fankeel/tmp/` (bar a running session's
// `<id8>/`) and the `scratch/` of every task that landed — and it lists by
// default. `--apply` is what deletes.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { parseArgs } = require('node:util');

const PREFIX = 'fankeel-';

// `inUse`: directory names a live browser still names on its command line
// (lib/reap.js). Removing a profile under a running browser fails half-way
// and leaves the browser to recreate it. `dry`: count what would go, remove
// nothing.
function clean(dir, inUse, dry) {
    const held = inUse || new Set();
    let entries;
    try {
        entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch (e) {
        return { scanned: 0, removed: 0, failed: 0, held: 0 };
    }
    let removed = 0;
    let failed = 0;
    let scanned = 0;
    let kept = 0;
    for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        if (!entry.name.startsWith(PREFIX)) continue;
        scanned++;
        if (held.has(entry.name)) { kept++; continue; }
        if (dry) { removed++; continue; }
        try {
            fs.rmSync(path.join(dir, entry.name), { recursive: true, force: true });
            removed++;
        } catch (e) {
            // A directory a running test still holds. Counted, not fatal.
            failed++;
        }
    }
    return { scanned, removed, failed, held: kept };
}

function inUseNames() {
    const names = new Set();
    for (const p of require('../lib/reap.js').processes()) {
        const m = p.cmd.match(/fankeel-render-[A-Za-z0-9]{6}/g);
        if (m) for (const n of m) names.add(n);
    }
    return names;
}

// The repository half: `.fankeel/tmp/` entries no running session owns, and
// landed tasks' scratch. `running` is the set of live session ids.
function cleanRepo(root, running, dry) {
    const scratch = require('../lib/scratch.js');
    const { readAll } = require('../lib/registry.js');
    const tmp = scratch.tmpEntries(root, running);
    const landed = scratch.landedScratch(root, readAll(root, { shelf: true }).entries);
    const targets = tmp.free.map((n) => path.join(tmp.dir, n)).concat(landed);
    let failed = 0;
    if (!dry) {
        for (const t of targets) {
            try { fs.rmSync(t, { recursive: true, force: true }); } catch (e) { failed++; }
        }
    }
    return { tmp: tmp.free.length, tmpHeld: tmp.held.length, landed: landed.length, failed };
}

// `opts.apply` deletes; without it every count is what would go. `opts.root`
// is the registry root whose `.fankeel/` is swept; without one only the
// system temp half runs.
function main(dir, opts) {
    const o = opts || {};
    dir = dir || os.tmpdir();
    const dry = o.apply !== true;
    const started = Date.now();
    const { scanned, removed, failed, held } = clean(dir, inUseNames(), dry);
    const secs = ((Date.now() - started) / 1000).toFixed(1);
    const verb = dry ? 'to remove' : 'removed';
    const lines = [`tmp-clean — ${removed} ${verb}, ${failed} left, ${held} held by a running browser, ${scanned} matched ${PREFIX}* in ${dir} (${secs}s)`];
    if (o.root) {
        let running = null;
        try {
            const live = require('../lib/live.js');
            running = live.runningIds(live.liveConfigDir());
        } catch (e) { /* none known */ }
        const r = cleanRepo(o.root, running || new Set(), dry);
        lines.push(`  ${path.join(o.root, '.fankeel', 'tmp')}: ${r.tmp} ${verb}, ${r.tmpHeld} held by a running session`);
        lines.push(`  landed tasks' scratch/: ${r.landed} ${verb}` + (r.failed ? `, ${r.failed} left` : ''));
    }
    if (dry) lines.push('list only — run with --apply to delete');
    return lines.join('\n');
}

if (require.main === module) {
    const { values } = parseArgs({ args: process.argv.slice(2), strict: false, options: { apply: { type: 'boolean' }, root: { type: 'string' } } });
    let root = typeof values.root === 'string' ? path.resolve(values.root) : null;
    if (!root) {
        try { root = require('../lib/registry.js').findStateRoot(process.cwd()); } catch (e) { root = null; }
    }
    process.stdout.write(main(null, { apply: values.apply === true, root }) + '\n');
}

module.exports = { clean, main, PREFIX };
