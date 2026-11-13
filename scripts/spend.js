#!/usr/bin/env node
'use strict';

// The cost composition table: what every session's `spend` field prices out
// to, by component, and how that composition shifts with how long a task ran.
//
//   node scripts/spend.js [--root <dir>]
//   node scripts/spend.js --main [--root <dir>]
//
// `--main` prints the main session's own spend per ended task instead,
// grouped by model · effort (spend-7), so two tasks run on two different
// main sessions can be read side by side.
//
// The default mode is a thin wrapper over `lib/spend.js`, which does the
// pricing: it only resolves the registry roots and prints two tables, one row
// per session and one per request-count bucket. `--main` prices each stage
// through `lib/prices.js` `costOf` and does its grouping here, in this file.
// Both modes resolve roots the same way. `--root <dir>` overrides discovery with
// exactly that one root; with none, roots come from `lib/station.js`'s own
// `discover()` — the same leads, running sessions and remembered
// `roots.json` the station itself reads, so this table and the station agree
// on which registries exist without a second copy of that logic.
const path = require('node:path');
const { parseArgs: parseArgv } = require('node:util');
const spend = require('../lib/spend.js');
const station = require('../lib/station.js');
const live = require('../lib/live.js');
const registry = require('../lib/registry.js');
const prices = require('../lib/prices.js');

const OPTIONS = { root: { type: 'string' }, main: { type: 'boolean' } };

function parseArgs(argv) {
    const { values } = parseArgv({ args: argv, options: OPTIONS, allowPositionals: false, strict: true });
    return { root: values.root || null, main: values.main === true };
}

// `station.discover` when there is nothing to override it with — the route
// that says which leads, live sessions and remembered roots it found. The
// one-root override takes the other route: it names the registry directly
// and nothing is discovered.
function resolveRoots(overrideRoot) {
    if (overrideRoot) return { roots: [path.resolve(overrideRoot)], via: 'override' };
    const configDir = live.liveConfigDir();
    const found = station.discover({ configDir, cwd: process.cwd() });
    return { roots: found.roots, via: 'station.discover' };
}

const usd = (n) => (n == null ? '—' : '$' + n.toFixed(2));
const pct = (n) => (n == null ? '—' : Math.round(n * 1000) / 10 + '%');

function sessionsTable(rows) {
    const header = ['session', 'root', 'version', 'requests', 'own', 'agents', 'input', 'output', 'cacheRead', 'cacheWrite', 'usd', 'unpriced', 'estimated'];
    const lines = [header.join('\t')];
    for (const r of rows) {
        lines.push([
            r.sessionId, r.root, r.version == null ? '—' : r.version, r.requests,
            usd(r.own), usd(r.subagents), usd(r.cost.input), usd(r.cost.output),
            usd(r.cost.cacheRead), usd(r.cost.cacheWrite), usd(r.usd),
            r.unpriced.length ? r.unpriced.join(',') : '—',
            r.estimated.length ? r.estimated.join(',') : '—',
        ].join('\t'));
    }
    return lines.join('\n');
}

function bucketsTable(list) {
    const header = ['range', 'sessions', 'total', 'median', 'input%', 'output%', 'cacheRead%', 'cacheWrite%', 'estimated'];
    const lines = [header.join('\t')];
    for (const b of list) {
        lines.push([
            b.range, b.count, usd(b.total), usd(b.median),
            pct(b.share.input), pct(b.share.output), pct(b.share.cacheRead), pct(b.share.cacheWrite),
            b.estimated.length ? b.estimated.join(',') : '—',
        ].join('\t'));
    }
    return lines.join('\n');
}

// A model id as one main session is grouped by: no date, no `[1m]`-style
// suffix, and no `>100k` — that is lib/usage.js `billedAs`'s price row for
// Haiku 5.5, not a model.
const bare = (id) => String(id).replace(/>100k$/, '').replace(/\[[^\]]*\]$/, '').replace(/-\d{8}$/, '');

// spend-7: one ended task's main-session spend — the parent's half of every
// stage bucket hooks/leave.js wrote, the agents' `subagents` half left out —
// keyed by the model · effort that wrote the most output. `?` is an entry
// written before leave.js recorded effort. `also` names every other
// model · effort the same task ran on, so a task that switched mid-way is
// not read as pure. Null for an entry not ended, with no spend, or whose
// main session made no request of its own.
function mainOf(data) {
    if (!data || !data.ended || !data.spend || typeof data.spend !== 'object' || Array.isArray(data.spend)) return null;
    const weight = new Map();
    const unpriced = new Set();
    const estimated = new Set();
    let usd = 0;
    let requests = 0;
    for (const stage of Object.keys(data.spend)) {
        const seen = registry.spendOf(data, stage);
        if (!seen) continue;
        if (Number.isFinite(seen.requests)) requests += seen.requests;
        const effort = typeof seen.effort === 'string' && seen.effort ? seen.effort : '?';
        const cost = prices.costOf(seen.models);
        usd += cost.usd;
        for (const id of cost.unpriced) unpriced.add(id);
        for (const id of cost.estimated) estimated.add(id);
        for (const [id, t] of Object.entries(seen.models)) {
            const key = bare(id) + ' · ' + effort;
            const out = t && Number.isFinite(t.output) ? t.output : 0;
            weight.set(key, (weight.get(key) || 0) + out);
        }
    }
    if (!requests || !weight.size) return null;
    const keys = [...weight.keys()].sort((a, b) => weight.get(b) - weight.get(a) || a.localeCompare(b));
    return { key: keys[0], also: keys.slice(1), usd, requests, unpriced: [...unpriced].sort(), estimated: [...estimated].sort() };
}

// Every ended task under every root, as a row; `skipped` counts the ended
// ones mainOf had nothing for and `unreadable` the entries that did not
// parse, so the table states its own denominator.
function mainRowsOf(roots) {
    const rows = [];
    let skipped = 0;
    let unreadable = 0;
    for (const root of roots || []) {
        const read = registry.readAll(root, { shelf: true });
        unreadable += read.unreadable;
        const entries = read.entries;
        for (const { sessionId, data } of entries) {
            if (!data || !data.ended) continue;
            const m = mainOf(data);
            if (!m) {
                skipped += 1;
                continue;
            }
            rows.push({
                sessionId, root,
                task: typeof data.task === 'string' && data.task ? data.task : '—',
                at: typeof data.ended.at === 'string' ? data.ended.at : '',
                ...m,
            });
        }
    }
    rows.sort((a, b) => a.key.localeCompare(b.key) || a.at.localeCompare(b.at));
    return { rows, skipped, unreadable };
}

// One group per model · effort: how many tasks, their total, the median and
// the mean task. `flagged` counts the tasks with an unpriced model (priced at
// $0, so the total understates) or an estimated rate, so such a group is not
// read as exact.
function groupsOf(rows) {
    const by = new Map();
    for (const r of rows || []) {
        if (!by.has(r.key)) by.set(r.key, []);
        by.get(r.key).push(r);
    }
    return [...by.keys()].sort().map((key) => {
        const list = by.get(key);
        const total = list.reduce((n, r) => n + r.usd, 0);
        const flagged = list.filter((r) => r.unpriced.length || r.estimated.length).length;
        return { key, tasks: list.length, total, median: spend.median(list.map((r) => r.usd)), mean: total / list.length, flagged };
    });
}

function mainText(roots, via) {
    const { rows, skipped, unreadable } = mainRowsOf(roots);
    const groups = ['model · effort\ttasks\ttotal\tmedian\tmean\tflagged'];
    for (const g of groupsOf(rows)) groups.push([g.key, g.tasks, usd(g.total), usd(g.median), usd(g.mean), g.flagged].join('\t'));
    const tasks = ['model · effort\ttask\tsession\tended\trequests\tmain\talso\tunpriced\testimated'];
    for (const r of rows) {
        tasks.push([
            r.key, r.task, r.sessionId.slice(0, 8), r.at.slice(0, 10) || '—', r.requests, usd(r.usd),
            r.also.length ? r.also.join(', ') : '—',
            r.unpriced.length ? r.unpriced.join(',') : '—',
            r.estimated.length ? r.estimated.join(',') : '—',
        ].join('\t'));
    }
    return 'roots (' + via + '): ' + (roots.length ? roots.join(', ') : '(none found)') + '\n'
        + rows.length + ' ended tasks priced, ' + skipped + ' ended with no main-session spend'
        + (unreadable ? ', ' + unreadable + ' unreadable' : '') + '\n\n'
        + 'main session by model · effort\n' + groups.join('\n') + '\n\n'
        + 'tasks\n' + tasks.join('\n');
}

function main(argv) {
    const { root: overrideRoot, main: mainOnly } = parseArgs(argv);
    const { roots, via } = resolveRoots(overrideRoot);
    if (mainOnly) return { text: mainText(roots, via) };
    const { rows, scanned, noSpend, unreadable } = spend.sessionsOf(roots);
    const bs = spend.buckets(rows);
    // The denominator, stated rather than left for a reader to infer: a
    // record with no `spend` field is the normal shape of a session still
    // running, or one written before `hooks/leave.js` learned to bucket
    // cost, and the priced count below is a fraction of `scanned`, not all
    // of it.
    const denom = roots.length + ' registries, ' + scanned + ' session files scanned — '
        + noSpend + ' skipped (no spend), ' + unreadable + ' unreadable, ' + rows.length + ' priced';
    const text = 'roots (' + via + '): ' + (roots.length ? roots.join(', ') : '(none found)') + '\n'
        + denom + '\n\n'
        + 'sessions\n' + sessionsTable(rows) + '\n\n'
        + 'buckets by request count\n' + bucketsTable(bs);
    return { text };
}

if (require.main === module) {
    const { text } = main(process.argv.slice(2));
    process.stdout.write(text + '\n');
}

module.exports = { main, resolveRoots, parseArgs, mainOf, mainRowsOf, groupsOf };
