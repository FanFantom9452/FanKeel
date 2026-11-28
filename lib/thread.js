'use strict';

// One task's requirement thread, built on read
// (docs/90-agent/plans/2026-11-28-pm-station-design.md §2): the spec's `R`
// bullets, the plan's Coverage rows and `**Covers:**` lines, the ledger's
// ranges, the `Fankeel-Req` trailers `git log` finds inside them, and the
// verifier's evidence tables. It writes nothing and keeps no cache file.
// `summaryOf` is the half the task table needs on every row: the ledger and
// the Coverage rows, no git.

const fs = require('node:fs');
const path = require('node:path');
const plantasks = require('./plantasks.js');
const { isIndex, parseIndex } = require('./planindex.js');
const { parseReport } = require('./gatereport.js');
const ledger = require('./ledger.js');

// `task-<stamp>` as lib/handoff.js `dirFor` names it, with the same-second
// suffix it may carry, and nothing that could step out of `.fankeel/build/`.
const STAMP = /^\d{8}T\d{6}[0-9A-Za-z-]*$/;

function readText(file) {
    try {
        return fs.readFileSync(file, 'utf8');
    } catch (e) {
        return null;
    }
}

// The newest lap of a stage's report in the task's handoff directory:
// `plan.md` is lap 1, `plan-2.md` lap 2 (lib/handoff.js `fileFor`).
function handoffOf(dir, stage) {
    const re = new RegExp('^' + stage + '(?:-(\\d+))?\\.md$');
    let names;
    try {
        names = fs.readdirSync(dir);
    } catch (e) {
        return null;
    }
    let best = null;
    let lap = 0;
    for (const name of names) {
        const m = re.exec(name);
        const n = m ? Number(m[1] || 1) : 0;
        if (n > lap) { lap = n; best = name; }
    }
    return best ? readText(path.join(dir, best)) : null;
}

// The `**Spec:**` line, a markdown link or a bare path, relative to the
// plan's own directory, as `ledger.js lint` reads it.
function specOf(text, file) {
    const m = /^\*\*Spec:\*\*\s*(.+)$/m.exec(String(text || ''));
    if (!m) return null;
    const link = /\]\(([^)]+)\)/.exec(m[1]);
    const bare = link ? link[1] : m[1].replace(/`/g, ' ').trim().split(/\s+/)[0];
    return bare ? path.resolve(path.dirname(file), bare) : null;
}

// A plan file, or every group plan a split index lists, each with its own
// ledger: `ledgerPath` keys on the plan's basename.
function plansOf(root, file) {
    const text = readText(file);
    if (text === null) return [];
    const listed = isIndex(text)
        ? parseIndex(text).groups.map((g) => ({ file: path.resolve(path.dirname(file), g.plan), group: g.group }))
        : [{ file, group: '' }];
    const out = [];
    for (const p of listed) {
        const body = p.file === file ? text : readText(p.file);
        if (body === null) continue;
        const ledgerText = readText(ledger.ledgerPath(root, p.file)) || '';
        out.push({
            file: p.file,
            group: p.group,
            text: body,
            tasks: plantasks.parsePlan(body).tasks,
            coverage: plantasks.coverageOf(body),
            done: ledger.completions(ledgerText),
            fixes: ledger.fixes(ledgerText),
        });
    }
    return out;
}

// Everything the thread is read from. `before-design`: neither a design
// nor a plan report yet. `legacy`: no handoff directory; a plan whose
// Coverage rows all carry no id; or a spec with no `R` bullet and no
// id-carrying Coverage row (no plan, no Coverage table, or old rows) — a task
// finished before ids. `no-ids`: a spec with no `R` bullet while the
// plan's Coverage rows do carry ids.
function sourcesOf(root, stamp) {
    const none = { state: 'legacy', spec: null, reqs: [], plans: [] };
    if (!STAMP.test(String(stamp || ''))) return none;
    const dir = path.join(root, '.fankeel', 'build', 'task-' + stamp);
    if (!fs.existsSync(dir)) return none;
    const planReport = handoffOf(dir, 'plan');
    const designReport = handoffOf(dir, 'design');
    const named = planReport ? parseReport('plan', planReport).planPath : null;
    const plans = named ? plansOf(root, path.resolve(root, named)) : [];
    if (!plans.length && designReport === null) return { ...none, state: 'before-design' };
    let spec = plans.map((p) => specOf(p.text, p.file)).find(Boolean) || null;
    if (!spec && designReport !== null) {
        const said = /\S+\.md/.exec(parseReport('design', designReport).spec || '');
        if (said) spec = path.resolve(root, said[0].replace(/`/g, ''));
    }
    const reqs = spec ? plantasks.reqsOf(readText(spec) || '') : [];
    const rows = plans.flatMap((p) => p.coverage);
    const idRows = rows.some((r) => r.id !== null);
    if (rows.length && !idRows) return { state: 'legacy', spec, reqs, plans };
    if (!reqs.length) return { state: idRows ? 'no-ids' : 'legacy', spec, reqs, plans };
    return { state: 'ok', spec, reqs, plans };
}

// The task table's n/m and 缺 n, without git: tasks the ledger marks
// complete over tasks the plan has, and the id-carrying, unstruck Coverage
// rows whose task is missing or not complete. Null before there is a plan.
function summaryOf(root, stamp) {
    const src = sourcesOf(root, stamp);
    if (!src.plans.length) return null;
    let planDone = 0;
    let planTotal = 0;
    let gaps = 0;
    for (const p of src.plans) {
        const ns = new Set(p.tasks.map((t) => t.n));
        const done = new Set(p.done.map((c) => c.n).filter((n) => ns.has(n)));
        planTotal += ns.size;
        planDone += done.size;
        for (const r of p.coverage) {
            // A bare `struck` cell reads as '' — still struck, so null is the test.
            if (r.id === null || r.struck !== null) continue;
            if (r.task === null || !done.has(r.task)) gaps += 1;
        }
    }
    return { planDone, planTotal, gaps };
}

module.exports = { summaryOf };
