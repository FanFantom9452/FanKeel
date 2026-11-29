'use strict';

// One task's requirement thread, built on read
// (docs/90-agent/plans/2026-11-28-pm-station-design.md §2): the spec's `R`
// bullets, the plan's Coverage rows and `**Covers:**` lines, the ledger's
// ranges, the `Fankeel-Req` trailers `git log` finds inside them, and the
// verifier's evidence tables. It writes nothing and keeps no cache file.
// `summaryOf` is the half the task table needs on every row: the ledger's
// n/m, and the same 缺 n the panel shows (`gapsOf`), which reads git.

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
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

// The task table's n/m and 缺 n: tasks the ledger marks complete over tasks
// the plan has, and gapsOf of the task's thread — the count the detail panel
// shows (station-ui/src/v3/pm/Detail.tsx:113), so the two never disagree.
// Null before there is a plan. Throws where threadOf throws (git cannot run).
function summaryOf(root, stamp) {
    const src = sourcesOf(root, stamp);
    if (!src.plans.length) return null;
    let planDone = 0;
    let planTotal = 0;
    for (const p of src.plans) {
        const ns = new Set(p.tasks.map((t) => t.n));
        planTotal += ns.size;
        planDone += new Set(p.done.map((c) => c.n).filter((n) => ns.has(n))).size;
    }
    return { planDone, planTotal, gaps: gapsOf(threadFrom(root, stamp, src)) };
}

// 缺 n: a spec with no R ids is one gap, else every R missing a task, a
// commit or evidence. 0 for no thread.
function gapsOf(thread) {
    if (!thread) return 0;
    if (thread.state === 'no-ids') return 1;
    return (Array.isArray(thread.reqs) ? thread.reqs : []).filter((r) => Array.isArray(r.gaps) && r.gaps.length > 0).length;
}

// At most this many commits and evidence rows per R (§2), then `more`
// counts the rest; and at most this many `path:line` per commit, so one
// commit touching a bundle cannot fill the panel's payload.
const CAP = 20;
const PATHS_CAP = 20;

// A row with nothing found at any hop.
const bare = (id, text) => ({ id, text, components: [], tasks: [], commits: [], evidence: [], gaps: ['task', 'commit', 'evidence'], more: { commits: 0, evidence: 0 } });

// A component is the top directory a task's files sit in (§2): `lib/`,
// `station-ui/`; a file at the top is itself, and a task listing no file
// is 未列檔案.
function componentsOf(task) {
    const files = [...task.modify, ...task.test, ...task.delete].map(plantasks.barePath);
    if (!files.length) return ['未列檔案'];
    const tops = files.map((f) => {
        const s = f.replace(/\\/g, '/').replace(/^(\.\/)+/, '');
        const i = s.indexOf('/');
        return i === -1 ? s : s.slice(0, i + 1);
    });
    return [...new Set(tops)];
}

// The plan task's purpose, shown as 為什麼: its first line outside a fence that
// does not start with `**`, `>`, a list marker, `#`, `|` or a numbered item — else ''.
function purposeOf(task) {
    let fence = false;
    for (const raw of String(task.body || '').split(/\r?\n/).slice(1)) {
        const l = raw.trim();
        if (/^`{3,}/.test(l)) { fence = !fence; continue; }
        if (fence || !l || /^(\*\*|[-*#|>]|\d+\.\s)/.test(l)) continue;
        return l;
    }
    return '';
}

// One record per commit: sha, subject, the Fankeel-Req ids, then the -U0
// patch, read for each file's first changed line.
const FORMAT = '%x1e%H%x1f%s%x1f%(trailers:key=Fankeel-Req,valueonly,separator=%x2C)%x1f';

function parseCommit(chunk) {
    const [sha, subject, req, diff] = chunk.split('\x1f');
    const files = [];
    let file = null;
    for (const line of String(diff || '').split(/\r?\n/)) {
        const f = /^\+\+\+ (?:b\/(.+)|\/dev\/null)$/.exec(line);
        if (f) { file = f[1] || null; continue; }
        const h = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line);
        if (h && file && files.length < PATHS_CAP) { files.push(file + ':' + h[1]); file = null; }
    }
    const reqs = String(req || '').split(/[\s,]+/).filter((id) => /^R\d+$/.test(id));
    return { sha: String(sha || '').trim(), subject: String(subject || '').trim(), reqs, files };
}

// The commits of one ledger range, oldest first. A range git cannot read —
// rewritten history, not a repository — is no commits, not an error. Any
// other failure (no git, a corrupt object, past maxBuffer) is thrown: read as
// no commits it would show 缺 in the Commit column like a task never committed.
// LC_ALL=C keeps git's messages untranslated, so the match below holds.
const UNREADABLE_RANGE = /not a git repository|unknown revision|Invalid revision range|bad revision/;
function commitsIn(root, range) {
    let raw;
    try {
        raw = execFileSync('git', ['-C', root, '-c', 'core.quotePath=false', 'log', '--reverse', '--no-color', '--no-renames', '-U0', '--format=' + FORMAT, range], {
            windowsHide: true, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024,
            env: { ...process.env, LC_ALL: 'C' },
        });
    } catch (e) {
        if (e.status === 128 && UNREADABLE_RANGE.test(String(e.stderr || ''))) return [];
        throw e;
    }
    return raw.split('\x1e').slice(1).map(parseCommit).filter((c) => c.sha);
}

// Every row of every `| R | 主張 | 證據 |` table in the plan's build
// directory (skills/fankeel-verify/SKILL.md: the verifier's evidence files),
// the ledger itself left out. A `-` row names no R and is dropped here.
function evidenceOf(root, planFile) {
    const dir = path.dirname(ledger.ledgerPath(root, planFile));
    let names;
    try {
        names = fs.readdirSync(dir).filter((n) => /\.md$/.test(n) && n !== 'progress.md').sort();
    } catch (e) {
        return [];
    }
    const rows = [];
    for (const name of names) {
        let inTable = false;
        for (const raw of (readText(path.join(dir, name)) || '').split(/\r?\n/)) {
            const line = raw.trim();
            if (!line.startsWith('|')) { inTable = false; continue; }
            const c = line.replace(/^\|/, '').replace(/\|$/, '').split('|').map((x) => x.trim());
            if (!inTable) { inTable = c[0] === 'R' && c[1] === '主張' && c[2] === '證據'; continue; }
            if (/^:?-{2,}/.test(c[0])) continue;
            const ids = c[0].split(/[\s,，]+/).filter((id) => /^R\d+$/.test(id));
            if (ids.length) rows.push({ ids, claim: c[1] || '', proof: c[2] || '' });
        }
    }
    return rows;
}

// One task's thread (§2). A commit goes to the ids its Fankeel-Req trailer
// names, else to every id its task covers; a task covers what its
// `**Covers:**` line names and every unstruck Coverage row pointing at it.
// A struck R is withdrawn and has no row.
function threadOf(root, stamp) {
    return threadFrom(root, stamp, sourcesOf(root, stamp));
}

// threadOf over sources already read, so summaryOf reads the disk once.
function threadFrom(root, stamp, src) {
    const out = { stamp, state: src.state, reqs: [] };
    if (src.state === 'no-ids') out.reqs.push(bare('-', 'spec 沒有 R 編號'));
    if (src.state !== 'ok') return out;
    const tasks = [];
    const commits = new Map();
    const evidence = new Map();
    const list = (map, id) => {
        if (!map.has(id)) map.set(id, []);
        return map.get(id);
    };
    for (const p of src.plans) {
        const ranges = new Map();
        for (const c of p.done) if (c.range) ranges.set(c.n, [c.range]);
        for (const f of p.fixes) if (f.range && f.task) ranges.set(f.task, [...(ranges.get(f.task) || []), f.range]);
        for (const t of p.tasks) {
            const covers = new Set(plantasks.coversOf(t.body));
            // A bare `struck` cell reads as '' — still struck, so null is the test.
            for (const r of p.coverage) if (r.id && r.struck === null && r.task === t.n) covers.add(r.id);
            const purpose = purposeOf(t);
            // A task with no purpose line reads by its name; its commits keep why '' so R16's 只看缺 finds them.
            const info = { n: t.n, name: (p.group ? p.group + ': ' : '') + t.name, why: purpose || t.name, purpose, covers, components: componentsOf(t) };
            tasks.push(info);
            for (const range of ranges.get(t.n) || []) {
                for (const c of commitsIn(root, range)) {
                    for (const id of c.reqs.length ? c.reqs : [...covers]) {
                        const into = list(commits, id);
                        if (!into.some((x) => x.sha === c.sha)) into.push({ sha: c.sha, subject: c.subject, why: info.purpose, files: c.files });
                    }
                }
            }
        }
        for (const e of evidenceOf(root, p.file)) {
            for (const id of e.ids) list(evidence, id).push({ claim: e.claim, proof: e.proof });
        }
    }
    for (const r of src.reqs) {
        if (r.struck) continue;
        const ts = tasks.filter((t) => t.covers.has(r.id));
        const cs = commits.get(r.id) || [];
        const es = evidence.get(r.id) || [];
        const gaps = [];
        if (!ts.length) gaps.push('task');
        if (!cs.length) gaps.push('commit');
        if (!es.length) gaps.push('evidence');
        out.reqs.push({
            id: r.id,
            text: r.text,
            components: [...new Set(ts.flatMap((t) => t.components))],
            tasks: ts.map((t) => ({ n: t.n, name: t.name, why: t.why })),
            commits: cs.slice(0, CAP),
            evidence: es.slice(0, CAP),
            gaps,
            more: { commits: Math.max(0, cs.length - CAP), evidence: Math.max(0, es.length - CAP) },
        });
    }
    return out;
}

module.exports = { threadOf, summaryOf, gapsOf };
