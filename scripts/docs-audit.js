#!/usr/bin/env node
'use strict';

// The sweep, as opposed to the check.
//
//   node docs-audit.js [--root <dir>] [--since <days>] [--quiet]
//
// `docs-check.js` answers one question — does every reference still resolve —
// and it answers it in a second, so it belongs before every land. This asks the
// question that only pays back occasionally, and costs a reading session to act
// on: which documents have quietly stopped describing the system, and which pair
// of them is most likely to disagree.
//
// It is the documentation half of the fortnightly pass whose code half is
// three `fankeel-reviewer` lenses asking for cuts. Same cadence, same bargain:
// you do not run it on a typo fix, and you do not skip it for a quarter.
//
// The division of labour is the one this whole plugin is built on — the script
// gathers, the model judges. Nothing here decides that two documents contradict
// each other, because nothing mechanical can. What it does is turn "read all
// forty documents and look for disagreements" into "these two both describe
// lib/badge.js, and one of them has not been touched since before it changed".
// That is a shortlist a person can finish.

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { parseArgs: parseArgv } = require('node:util');

const docs = require('../lib/docs.js');
const { trackedFiles, isRepo } = require('../lib/tracked.js');
const { LINK, CODE, PATHISH, external, resolveRef, readFile, isMarkdown } = require('./docs-check.js');
const { plural, section } = require('../lib/report.js');
const { resolveRoot } = require('../lib/registry.js');
const flows = require('../lib/flows.js');

const DAY = 24 * 60 * 60 * 1000;
const DEFAULT_SINCE = 14;          // the fortnight this exists to serve
// The landed check asks a different question from drift, so it cannot share
// drift's number. Drift measures a gap — how long a document has been wrong
// while the code moved on — and a fortnight is the threshold worth reading.
// Landed measures a settle period: everything the plan named exists, and nobody
// has come back to it. Borrowing the fortnight made the check unable to fire at
// all on a repository younger than one, which is every repository for its first
// two weeks. Three days is past a long weekend; a plan touched today is
// somebody still working, and archiving is offered, never done.
const LANDED_QUIET = 3;
const MAX_PAIRS = 12;              // a reading list, and one of 25 is not read
const LANDMARK = 4;                // documents naming a file, above which it is common ground
const HISTORY = 4000;              // commits walked for dates; plenty, and bounded

// A mermaid graph naming source files is an inventory somebody typed, and an
// inventory somebody typed is the first thing to fall behind. These two numbers
// decide when a graph is claiming to list a directory rather than to draw three
// interesting things out of it: at least this many of the directory's files, and
// at least this share of them. A real case that motivated it named thirteen of
// seventeen route modules, and the four it missed were the three subsystems the
// same document said had not been started.
const DIAGRAM_MIN = 3;
const DIAGRAM_SHARE = 0.6;
const DIAGRAM_SMALL = 4;           // directories below this are too small to be an inventory
const INDEX_MANIFEST_MIN = 40;     // below this, an index really can list everything
const INDEX_MANIFEST_SHARE = 0.5;  // an index listing less than half of a large tree is navigation

// Files a diagram leaves out on purpose. The first run of the diagram check
// against a real repository reported six findings and every one of them was
// `__init__.py` or `constants.py` — a diagram of eight modules that draws the
// same five files from each and skips the same three is not behind, it is
// drawing the interesting ones.
//
// So the rule is statistical rather than a list: a filename missing from most of
// the directories one diagram covers is that diagram's convention. The short
// list below is only for the case the statistics cannot see — a diagram covering
// one directory, where there is no "most" to compare against.
const BOILERPLATE = new Set(['__init__.py', '__main__.py', 'index.js', 'index.ts', 'mod.rs']);
const CONVENTION_SHARE = 0.5;
const MERMAID_FENCE = /^ {0,3}(?:```|~~~)+\s*mermaid\b/i;
const FENCE_END = /^ {0,3}(?:```|~~~)+\s*$/;
// Any fence line, opener or closer, capturing the run that makes it one.
// `FENCE_END` matches a bare closer of exactly three characters, which is all
// `diagramsIn` needs; a pass that has to know whether it is inside a block needs
// the opener too, info string and all, and needs the run's length to tell a
// nested fence from the one that closes its parent.
const FENCE_LINE = /^ {0,3}(`{3,}|~{3,})/;

// `<plugin>/scripts/task.js` is a real path with a placeholder standing in for
// the part that varies by installation. `PATHISH` rejects the angle brackets, so
// every one of them was invisible — and a skill page names its scripts no other
// way. Stripped only for the resolve attempt: a placeholder path that resolves
// to nothing is dropped exactly as it was before.
const PLACEHOLDER = /^<[^>\s]+>\//;

const CODE_EXT = new Set([
    '.js', '.ts', '.tsx', '.jsx', '.mjs', '.cjs', '.py', '.sh', '.ps1',
    '.go', '.rs', '.rb', '.java', '.cs', '.vue', '.svelte', '.php', '.kt', '.swift',
]);

const isCode = (rel) => CODE_EXT.has(path.extname(rel).toLowerCase());

// --- when things last changed ----------------------------------------------

// One `git log` for the whole tree rather than one per file. A repository with
// forty documents and four hundred sources would otherwise start four hundred
// processes to answer a question the log already contains, and on Windows that
// is the difference between a second and a minute.
//
// The log arrives newest first, so the first time a path appears is its last
// commit. A ten-digit line is a timestamp and anything else is a path — a
// filename of exactly ten digits would be misread, which is a trade nobody will
// ever notice against four hundred spawns.
function commitTimes(root) {
    let out;
    try {
        out = execFileSync('git', ['log', '--format=%ct', '--name-only', '--no-renames', '-n', String(HISTORY)], { windowsHide: true,
            cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'],
        });
    } catch (e) {
        return null;
    }
    const times = new Map();
    let ts = null;
    for (const line of out.split('\n')) {
        const s = line.trim();
        if (!s) continue;
        if (/^\d{9,11}$/.test(s)) { ts = parseInt(s, 10) * 1000; continue; }
        if (ts === null) continue;
        if (!times.has(s)) times.set(s, ts);
    }
    return times;
}

// Up to `limit` commit subjects that touched `rel` after `sinceMs`, newest
// first. A date gap alone cannot say which side is wrong — the page could be
// stale, or the code could have departed from what it still correctly
// described — so drift hands over what a person needs to judge that: what
// actually happened to the file after the page's own date. One `git log` per
// drift row rather than the whole-tree pass `commitTimes` makes: there are at
// most a dozen drift rows in a run and `--follow` on one path costs one
// process, where doing this for every file in the tree the way `commitTimes`
// does would cost one process per file instead of one for all of them.
function subjectsSince(root, rel, sinceMs, limit = 3) {
    if (!isRepo(root)) return [];
    let out;
    try {
        out = execFileSync('git', ['log', '--format=%ct%n%s', '--follow', '--', rel], { windowsHide: true,
            cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'],
        });
    } catch (e) {
        return [];
    }
    // `%ct` then `%s` on the line under it, one pair per commit, newest first.
    const lines = out.split('\n');
    const subjects = [];
    for (let i = 0; i + 1 < lines.length; i += 2) {
        const ts = parseInt(lines[i], 10) * 1000;
        if (!Number.isFinite(ts) || ts <= sinceMs) continue;
        subjects.push(lines[i + 1]);
        if (subjects.length >= limit) break;
    }
    return subjects;
}

// Every path a commit has deleted. `pointsAt()` files a path that is not on
// disk as unbuilt, and a plan whose work was a deletion names exactly such a
// path — so without this the plans that retired a file stayed open for good,
// the four that retired the station skill among them. One `git log` for the
// whole tree, for the reason `commitTimes` gives; outside a repository, or when
// git fails, nothing counts as deleted and landed reads as it always did.
// The cost is one wrong reading: a path deleted and later named again by a
// plan that means to rebuild it reads as deleted rather than unbuilt, so that
// plan can be offered for archiving before its work is done. `land` asks
// before it archives anything, so the mistake costs one question.
function deletedPaths(root) {
    let out;
    try {
        out = execFileSync('git', ['log', '--diff-filter=D', '--format=', '--name-only', '--no-renames', '-n', String(HISTORY)], { windowsHide: true,
            cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'],
        });
    } catch (e) {
        return new Set();
    }
    return new Set(out.split('\n').map((l) => l.trim()).filter(Boolean));
}

// Modification time, for a directory that is not a repository. Worse than the
// log — a fresh clone rewrites every mtime — but a working tree with no history
// is exactly the case where there is no better answer, and refusing to run is
// not an improvement on an imperfect one.
function mtime(root, rel) {
    try {
        return fs.statSync(path.join(root, rel)).mtimeMs;
    } catch (e) {
        return null;
    }
}

function dateSource(root) {
    const times = isRepo(root) ? commitTimes(root) : null;
    if (times) return { kind: 'git', at: (rel) => (times.has(rel) ? times.get(rel) : mtime(root, rel)) };
    return { kind: 'mtime', at: (rel) => mtime(root, rel) };
}

const daysBetween = (a, b) => Math.floor((a - b) / DAY);

// --- what a document points at ---------------------------------------------

// Every repository path a document names — by link, by code span or inside a
// fenced block — split three ways: documents, code that is there, and code that
// is not.
//
// The third is not a finding — `docs-check` already reports unresolvable
// references, and repeating them here would make the two commands argue. It is
// kept for the one question that needs it, which is whether a plan has landed: a
// plan still naming something unbuilt has not, and the only way to know that is
// to have kept the names that did not resolve.
//
// `roots` is the same guard `docs-check` learned the hard way. Without it a plan
// mentioning somebody else's tree in an example looks permanently unfinished.
//
// `contract` is the fourth source. It was the largest here while a fenced block
// was invisible — eleven of twenty-one pages named their subject only in
// frontmatter, because that is where a skill's script references live. The fence
// pass below reads them now, so the tag is back to declaring a subject a page
// never writes out rather than standing in for one it writes in the wrong place.
function pointsAt(root, rel, roots, contract) {
    const text = readFile(root, rel);
    if (text === null) return { code: [], markdown: [], unbuilt: [], body: [] };
    const code = new Set();
    const markdown = new Set();
    const unbuilt = new Set();

    const note = (target) => {
        if (!target || target === rel) return;
        if (isMarkdown(target)) markdown.add(target);
        else if (isCode(target)) code.add(target);
    };

    LINK.lastIndex = 0;
    let m;
    while ((m = LINK.exec(text)) !== null) {
        if (external(m[1])) continue;
        note(resolveRef(root, rel, m[1]));
    }

    CODE.lastIndex = 0;
    while ((m = CODE.exec(text)) !== null) {
        const span = m[1].trim();
        const direct = PATHISH.exec(span);
        const hit = direct || PATHISH.exec(span.replace(PLACEHOLDER, ''));
        if (!hit) continue;
        // The two guards `docs-check.js:350` and `:362` have and this pass did
        // not. A trailing slash makes it a shape rather than a file, and a path
        // under the state directory is where this software writes at run time —
        // neither is a claim that the path is here, so neither is a plan waiting
        // to be built. `PATHISH` keeps the slash inside its capture, so one test
        // on the ref covers what `docs-check` tests on the span.
        //
        // Skipped for `note` as well, which costs nothing: a directory is
        // neither code nor markdown, `.fankeel/docs.json` is the only committed
        // file under the state directory and `.json` is not in `CODE_EXT`, and
        // `.fankeel/map.md` is git-ignored, so no subject reached `code` or
        // `markdown` through here in the first place.
        if (hit[1].endsWith('/')) continue;
        if (hit[1] === docs.STATE_DIR || hit[1].startsWith(docs.STATE_DIR + '/')) continue;
        const found = resolveRef(root, rel, hit[1]);
        if (found === null) {
            // Only a path written out in full can be unbuilt. A placeholder one
            // is missing here for the ordinary reason that this is not the tree
            // it was written about, and reading it as an unfinished plan would
            // hold that plan open forever.
            if (direct && roots && roots.has(hit[1].split('/')[0])) unbuilt.add(hit[1]);
            continue;
        }
        note(found);
    }

    // The third place a document names a path, and until now the only one
    // nothing read: `LINK` wants brackets and `CODE` wants a span that opens and
    // closes on one line, and a fenced block gives neither. Measured here on
    // 2026-08-31: twenty pages named a script nowhere else, and twenty-one of
    // those mentions had no `source_of_truth` tag putting them back — including
    // three skill pages whose entire regex-visible subject was nothing at all.
    //
    // Tokens rather than a regex over the whole block, because a fence holds
    // commands rather than prose: `node lib/badge.js --check` is three words and
    // one of them is the path.
    //
    // Mermaid blocks are skipped. `diagramsIn` already reads those as the
    // inventories they are, and read a second time here a graph naming thirteen
    // modules would make all thirteen the subject of the page drawing it — which
    // is `LANDMARK` territory for every one of them.
    //
    // Resolved or dropped, and never added to `unbuilt`: a fence is where the
    // examples live, and a path in one that does not resolve is far more often
    // somebody else's tree or a shell line than a file this document is waiting
    // for. Holding a plan open on one of those would never end.
    let fenced = null;
    for (const line of text.split(/\r?\n/)) {
        const fence = FENCE_LINE.exec(line);
        if (fenced === null) {
            if (fence) fenced = { run: fence[1], mermaid: MERMAID_FENCE.test(line) };
            continue;
        }
        // A closer is the same character, at least as long as the opener, and
        // carries no info string. Everything else is content — which is the only
        // way a block quoting another block keeps what it quotes. This file's own
        // plans are that shape, and a bare toggle read the inner opener as the
        // outer closer and dropped everything between them.
        if (fence && fence[1][0] === fenced.run[0] && fence[1].length >= fenced.run.length
            && line.replace(FENCE_LINE, '').trim() === '') { fenced = null; continue; }
        if (fenced.mermaid) continue;
        for (const word of line.split(/\s+/)) {
            // The full stop goes with the brackets and quotes: a fence holds
            // comments as well as commands, and `PATHISH` swallows a trailing
            // stop into the capture, which then resolves to nothing.
            const token = word.replace(/^[`'"([]+/, '').replace(/[`'",;:.)\]]+$/, '');
            if (!token) continue;
            const hit = PATHISH.exec(token) || PATHISH.exec(token.replace(PLACEHOLDER, ''));
            if (!hit) continue;
            const found = resolveRef(root, rel, hit[1]);
            if (found !== null && found !== rel && isCode(found)) code.add(found);
        }
    }

    // A `source_of_truth` entry naming code is the document declaring its
    // subject. One naming markdown is the deferral `defers` reads, and it is
    // left to it — the two never collide, because a page cannot defer to a `.js`
    // and cannot take a `.md` as a code subject.
    // Snapshotted before the frontmatter merges in, which is the whole point of
    // keeping it: a page that writes the path out has said something about the
    // file, and a page that only tags it has not. Both are subjects; they are
    // not both evidence, and `overlaps` orders on the difference.
    const body = [...code];

    for (const target of declaredPaths(root, rel, contract)) if (isCode(target)) code.add(target);

    return { code: [...code], markdown: [...markdown], unbuilt: [...unbuilt], body };
}

// The paths a document's `source_of_truth` names, resolved and in order. It is a
// comma list because a page has more than one subject; `generated-by` is stripped
// first, that being the same field carrying a promise about who writes the file
// rather than a claim about what it describes.
function declaredPaths(root, rel, contract) {
    const raw = (contract && contract.source) || '';
    const out = [];
    for (const entry of raw.split(',')) {
        const s = entry.trim().replace(/^generated-by\s+/i, '');
        if (!s) continue;
        const found = resolveRef(root, rel, s);
        if (found && found !== rel && !out.includes(found)) out.push(found);
    }
    return out;
}

// The entries `declaredPaths` could not resolve. It drops them silently, which
// is right for its own job — a page deferring to another page, or saying it has
// no upstream, is not naming a path and never was. It is wrong as the only
// outcome: a typo in a path and a legitimate sentence are then the same silence.
function unresolvedRefs(root, rel, contract) {
    const raw = (contract && contract.source) || '';
    const out = [];
    for (const entry of raw.split(',')) {
        const s = entry.trim().replace(/^generated-by\s+/i, '');
        if (!s) continue;
        if (!resolveRef(root, rel, s) && !out.includes(s)) out.push(s);
    }
    return out;
}

// --- diagrams ---------------------------------------------------------------

// Every mermaid block in a document, with the line it starts on and the source
// filenames named inside it. Filenames only: node ids, labels and arrows are the
// diagram's own business, and a token with a code extension on it is the one
// thing that can be checked against a directory listing.
function diagramsIn(text) {
    if (!text) return [];
    const lines = text.split(/\r?\n/);
    const out = [];
    let open = null;
    for (let i = 0; i < lines.length; i++) {
        if (open === null) {
            if (MERMAID_FENCE.test(lines[i])) open = { line: i + 1, names: new Set() };
            continue;
        }
        if (FENCE_END.test(lines[i])) {
            if (open.names.size) out.push(open);
            open = null;
            continue;
        }
        const found = lines[i].match(/[A-Za-z0-9_][\w.-]*\.[A-Za-z0-9]+/g) || [];
        for (const name of found) if (isCode(name)) open.names.add(name);
    }
    return out;
}

// --- generated flow regions --------------------------------------------------

// A region between a `flow:<name>` opening comment and its `/flow` closer is
// lib/flows.js's output, pasted into the page by `scripts/flows.js gen`. It is
// checked by drawing it again rather than by reading it: whatever it says, the
// only question is whether it is what the code draws today. `hand` marks a
// diagram somebody drew and keeps, and is never compared. A name lib/flows.js
// does not draw is said as such — running gen would not fix it.
function staleFlows(text) {
    const have = flows.regionsIn(text || '');
    if (!have.some((r) => r.name !== 'hand')) return [];
    const unknown = have.filter((r) => r.name !== 'hand' && !flows.FLOW_NAMES.includes(r.name));
    if (unknown.length) return unknown.map((r) => ({ line: r.line, name: r.name, unknown: true }));
    const want = flows.regionsIn(flows.renderRegions(text));
    const out = [];
    have.forEach((r, i) => {
        if (r.name === 'hand') return;
        if (!want[i] || want[i].body !== r.body) out.push({ line: r.line, name: r.name, unknown: false });
    });
    return out;
}

// The lines a generated region covers, opening comment to closer. A fence in
// there is what lib/flows.js draws from code data (stages, plugin.json,
// agents), not what a directory holds, so the inventory check leaves it to
// `staleFlows`.
function generatedSpans(text) {
    return flows.regionsIn(text || '').filter((r) => r.name !== 'hand')
        .map((r) => ({ from: r.line, to: r.line + String(r.body).split(/\r?\n/).length + 1 }));
}

// --- reading in batches ------------------------------------------------------

// The reading half of `/fankeel-audit`, split so a large repository is read
// whole rather than cut off: one batch per bucket, at most BATCH_PAGES pages
// each. Archive, fixture and todo pages are not read — an archive may be out
// of date by design, a fixture describes nothing and a todo entry is dated by
// its own stamp — and the root signposts are one batch of their own, `.`.
const BATCH_PAGES = 40;

// The tree to read by: the project's own docs.json if it declared one, else
// the preset `detect()` infers, and which of the two it was — sweep()'s
// return value reports `implied`; batches() only needs the tree.
function resolveTree(root) {
    const declared = docs.read(root);
    const implied = declared.tree ? null : docs.detect(root);
    return { tree: declared.tree || (implied ? docs.normalise(docs.PRESETS[implied]) : null), implied };
}

// A README.md is the page a directory's reader opens first, filed or not
// (TODO audit-3). One in a directory no bucket covers is read as `reference`,
// in a batch named for that directory; one a bucket covers keeps that
// bucket's role. It carries no frontmatter — GitHub renders a block on a
// README as a stray table — so its date is git's, and sweep() counts it
// neither `unfiled` nor `undeclared` (lib/onboard.js's unfiled count still does).
const isReadme = (rel) => path.posix.basename(rel) === 'README.md';
function readmeBucket(tree, rel) {
    if (!tree || !rel.includes('/') || !isReadme(rel) || docs.bucketOf(tree, rel)) return null;
    return { path: path.posix.dirname(rel), role: 'reference' };
}

function batches(root) {
    const listed = trackedFiles(root);
    if (!listed) return [];
    const tree = resolveTree(root).tree;
    const groups = new Map();
    for (const rel of listed.files.filter(isMarkdown)) {
        const b = docs.isSignpost(rel) ? { path: '.', role: 'reference' }
            : tree ? docs.bucketOf(tree, rel) || readmeBucket(tree, rel)
                : { path: rel.includes('/') ? rel.split('/')[0] : '.', role: 'reference' };
        if (!b || ['archive', 'fixture', 'todo', 'data'].includes(b.role)) continue;
        if (!groups.has(b.path)) groups.set(b.path, []);
        groups.get(b.path).push(rel);
    }
    const out = [];
    for (const bucket of [...groups.keys()].sort()) {
        const pages = groups.get(bucket).sort();
        const of = Math.ceil(pages.length / BATCH_PAGES);
        for (let i = 0; i < of; i++) out.push({ bucket, part: i + 1, of, pages: pages.slice(i * BATCH_PAGES, (i + 1) * BATCH_PAGES) });
    }
    return out;
}

function batchesReport(list) {
    const pages = list.reduce((n, b) => n + b.pages.length, 0);
    return ['fankeel docs-audit — ' + list.length + ' reading batches, ' + pages + ' pages, at most ' + BATCH_PAGES + ' each', '']
        .concat(list.map((b, i) => (i + 1) + '. ' + b.bucket + ' ' + b.part + '/' + b.of + ' — ' + b.pages.length + (b.pages.length === 1 ? ' page' : ' pages')))
        .join('\n');
}

// What `orient`'s todo: block reads to say how long since the last audit, and
// the proposals a user turned down at an earlier audit's gate (TODO
// audit-13). Committed, like docs.json: it is the project's, not this
// machine's. Both writers read the file first and keep the other's field —
// `recordRun` overwrote the whole object before there was a second field.
const REJECT_KINDS = ['cut', 'merge', 'move', 'rule'];
const auditFile = (root) => path.join(root, '.fankeel', 'audit.json');

function readAudit(root) {
    try {
        const parsed = JSON.parse(fs.readFileSync(auditFile(root), 'utf8'));
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
        return {};
    }
}

function writeAudit(root, data) {
    const file = auditFile(root);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
    return file;
}

// A merge names two pages, `<a>,<b>`, and either order is the same proposal.
const rejectKey = (kind, target) => kind + '\u0000' + (kind === 'merge'
    ? String(target).split(',').map((s) => s.trim()).sort().join(',')
    : String(target).trim());

function recordRun(root, at) {
    const data = readAudit(root);
    data.last = new Date(at).toISOString().slice(0, 10);
    return writeAudit(root, data);
}

function rejectRun(root, { target, kind, why }, at) {
    const data = readAudit(root);
    const rejected = Array.isArray(data.rejected) ? data.rejected : [];
    const key = rejectKey(kind, target);
    if (rejected.some((e) => e && rejectKey(e.kind, e.target) === key)) return { added: false, file: auditFile(root) };
    rejected.push({ target: String(target).trim(), kind, date: new Date(at).toISOString().slice(0, 10), why: why || '' });
    data.rejected = rejected;
    return { added: true, file: writeAudit(root, data) };
}

// TODO audit-15 (claude-cookbook-borrow.md:110): what the last run found, so
// this run's report opens with what is still there, what went and what is
// new. A finding's id is its target with line numbers taken out, so a page
// whose claim moved two lines is the same finding; a second finding on the
// same bare target is told apart by `#2`. A reviewer's brief carries the
// last ids, and its reply says `seen <id> fixed` or `seen <id> still`: an id
// the run did not find again and no reply named is `doubt`, never resolved.
const FOUND_LINE = /^(.+?)\s+—\s+(.+)$/;
const SEEN_LINE = /^seen\s+([0-9a-f]{8})\s+(fixed|still)\b/;
const bareTarget = (target) => String(target).trim().replace(/:\d+(?:-\d+)?/g, '');

function findingId(target) {
    return require('node:crypto').createHash('sha1').update(bareTarget(target)).digest('hex').slice(0, 8);
}

function parseFound(text) {
    const found = [];
    const seen = {};
    const count = new Map();
    for (const raw of String(text).split(/\r?\n/)) {
        const line = raw.trim().replace(/^-\s+/, '');
        if (!line) continue;
        const s = SEEN_LINE.exec(line);
        if (s) {
            seen[s[1]] = s[2];
            continue;
        }
        const f = FOUND_LINE.exec(line);
        if (!f) continue;
        const target = f[1].trim();
        const n = (count.get(bareTarget(target)) || 0) + 1;
        count.set(bareTarget(target), n);
        found.push({ id: findingId(n === 1 ? target : target + '#' + n), target, what: f[2].trim() });
    }
    return { found, seen };
}

function diffFindings(prior, found, seen) {
    const open = (Array.isArray(prior) ? prior : []).filter((p) => p && p.id && p.state !== 'resolved');
    const before = new Set(open.map((p) => p.id));
    const now = new Set(found.map((f) => f.id));
    const known = found.filter((f) => before.has(f.id));
    const fresh = found.filter((f) => !before.has(f.id));
    const resolved = [];
    const doubt = [];
    for (const p of open) {
        if (now.has(p.id)) continue;
        if (seen[p.id] === 'fixed') resolved.push(p);
        else if (seen[p.id] === 'still') known.push(p);
        else doubt.push(p);
    }
    return { known, resolved, fresh, doubt };
}

// The resolved are kept one run, so the next report can say they went; the
// run after drops them.
function recordFindings(root, text, at) {
    const data = readAudit(root);
    const prior = Array.isArray(data.findings) ? data.findings : [];
    const { found, seen } = parseFound(text);
    const d = diffFindings(prior, found, seen);
    const date = new Date(at).toISOString().slice(0, 10);
    const firstOf = new Map(prior.filter((p) => p && p.id).map((p) => [p.id, p.first]));
    const keep = (f, state) => ({ id: f.id, target: f.target, what: f.what, state, first: firstOf.get(f.id) || date });
    const since = typeof data.findingsAt === 'string' ? data.findingsAt : null;
    data.findings = [
        ...d.known.map((f) => keep(f, 'open')),
        ...d.fresh.map((f) => keep(f, 'open')),
        ...d.doubt.map((f) => keep(f, 'doubt')),
        ...d.resolved.map((f) => keep(f, 'resolved')),
    ];
    data.findingsAt = date;
    writeAudit(root, data);
    return Object.assign(d, { since });
}

function findingsReport(d) {
    const row = (f, tag) => '  ' + f.id + ' ' + f.target + ' — ' + f.what + (tag ? ' (' + tag + ')' : '');
    return [
        'findings against ' + (d.since ? 'the run of ' + d.since : 'no earlier run') + ':',
        'known: ' + (d.known.length + d.doubt.length),
        ...d.known.map((f) => row(f)),
        ...d.doubt.map((f) => row(f, 'doubt — no reply named it')),
        'resolved: ' + d.resolved.length,
        ...d.resolved.map((f) => row(f)),
        'new: ' + d.fresh.length,
        ...d.fresh.map((f) => row(f)),
    ].join('\n');
}

function lastFindings(root) {
    const all = readAudit(root).findings;
    const open = (Array.isArray(all) ? all : []).filter((f) => f && f.id && f.state !== 'resolved');
    return open.length ? open.map((f) => f.id + ' ' + f.target + ' — ' + f.what).join('\n') : 'no findings recorded';
}

// --- the sweep --------------------------------------------------------------

function sweep(root, since, now, settled = LANDED_QUIET) {
    const listed = trackedFiles(root);
    if (!listed) return null;

    // A repository that never declared a tree still has one — `docs/plans` means
    // what it says whether or not anybody wrote it down. Falling back to the
    // shape on disk is what stops the first run on an unconfigured project
    // reporting every plan as a reference document that has fallen behind.
    const declared = docs.read(root);
    const { tree, implied } = resolveTree(root);
    const error = declared.error;
    const files = listed.files;
    const markdown = files.filter(isMarkdown);
    const dates = dateSource(root);

    // Proposals a user already turned down (TODO audit-13). A merge, move or
    // cut candidate the record names is left out below, and counted, so the
    // report can say how many were rather than look cleaner than it is.
    const prior = readAudit(root).rejected;
    const turnedDown = new Set((Array.isArray(prior) ? prior : [])
        .filter((e) => e && REJECT_KINDS.includes(e.kind) && e.target)
        .map((e) => rejectKey(e.kind, e.target)));
    let rejectedEarlier = 0;
    const offered = (kind, target) => {
        if (!turnedDown.has(rejectKey(kind, target))) return true;
        rejectedEarlier++;
        return false;
    };
    const docRoot = (tree ? tree.index : 'docs/README.md').split('/')[0];

    // A markdown file outside every bucket has no declared role, and guessing
    // `reference` for it is not a safe default — it is the loudest possible one.
    // A real project keeps its plans in `工作區/plans/` deliberately, outside
    // `docs/`; grading them as reference documents produced twelve drift
    // findings in one run, every one of them a plan doing exactly its job.
    //
    // The fallback survives only where there is no tree at all. With nothing
    // filed anywhere, treating markdown as reference is the only reading
    // available, and a project in that state wants the checks more than it wants
    // the precision.
    const roleOf = (rel) => docs.roleOf(tree, rel) || (readmeBucket(tree, rel) || {}).role || (tree ? null : 'reference');
    const roots = new Set(files.map((f) => f.split('/')[0]));
    const points = new Map();
    const bodies = new Map();
    const contracts = new Map();
    for (const rel of markdown) {
        const text = readFile(root, rel);
        bodies.set(rel, text);
        const contract = docs.contractOf(text);
        contracts.set(rel, contract);
        points.set(rel, pointsAt(root, rel, roots, contract));
    }

    // A document's own declaration beats anything inferred about it. `roleOf`
    // is the project's filing decision and applies to a whole directory;
    // frontmatter is per file and a person wrote it deliberately.
    const claims = (rel) => docs.claimsCurrent(contracts.get(rel)) && !docs.isGenerated(contracts.get(rel));
    const current = (rel) => roleOf(rel) === 'reference' && claims(rel);

    // When a document says when it was last read, that is the date. git mtime
    // says somebody touched the file, which a whitespace fix also does.
    const verifiedOrTouched = (rel) => {
        const c = contracts.get(rel);
        return (c && c.verified) || dates.at(rel);
    };

    // 1. Drift. A reference document whose subject moved under it.
    //
    // This is the finding worth the fortnight. Every link in the page can
    // resolve and every symbol can exist while the page describes behaviour that
    // was replaced a month ago, and no amount of checking references will ever
    // catch it. What can be seen mechanically is the shape of it: the code
    // changed after the document last did, and the gap is wide enough that it
    // was not one commit sweeping both.
    const drift = [];
    for (const rel of markdown) {
        if (!current(rel)) continue;
        const docAt = verifiedOrTouched(rel);
        if (!docAt) continue;
        let worst = null;
        for (const target of points.get(rel).code) {
            const at = dates.at(target);
            if (!at || at <= docAt) continue;
            const gap = daysBetween(at, docAt);
            if (gap < since) continue;
            if (!worst || gap > worst.gap) worst = { target, gap, at };
        }
        if (worst) {
            const c = contracts.get(rel);
            drift.push({
                file: rel, target: worst.target, gap: worst.gap,
                docAge: daysBetween(now, docAt),
                declared: Boolean(c && c.verified),
                // Neither side is assumed guilty: the page could be stale, or
                // the code could have departed from what it correctly
                // described. These are what actually happened to the target
                // after the page's own date, for a reader to judge from.
                subjects: subjectsSince(root, worst.target, docAt),
            });
        }
    }
    drift.sort((a, b) => b.gap - a.gap);

    // 2. Pairs worth reading against each other.
    //
    // Contradiction is a reading, not a computation, and this makes no attempt
    // at one. It narrows: two reference documents describing the same source
    // file are where a contradiction can live, and the shortlist is short enough
    // to actually read. Ordered by how much they overlap, because two pages
    // sharing five files disagree in more interesting ways than two sharing one.
    // Two documents describing one file is only a defect when neither of them
    // defers. A `source_of_truth` naming the other page, or naming a generator,
    // is that deferral written down — and once it is written down there is
    // nothing left to read against anything.
    const defers = (a, b) => {
        const ca = contracts.get(a);
        const cb = contracts.get(b);
        if (docs.isGenerated(ca) || docs.isGenerated(cb)) return true;
        // Resolved rather than matched as a substring: the field is a list, and
        // `docs/a.md` is a substring of `docs/a.md.bak`.
        return declaredPaths(root, a, ca).includes(b) || declaredPaths(root, b, cb).includes(a);
    };

    // The denominator. A pairs list with no rows under it reads as a tree with
    // nothing to read against itself, and it is just as often a tree the scan
    // could not see into: a page naming no code at all can never appear above,
    // however much it describes.
    const byTarget = new Map();
    const pool = { pages: 0, silent: 0 };
    for (const rel of markdown) {
        if (!current(rel)) continue;
        // A signpost shares a file with everything it links to and describes
        // none of them, so every pair it forms is one nobody would read. Out of
        // the denominator too: a page that cannot be in the list is not part of
        // what the list was drawn from.
        if (docs.isSignpost(rel)) continue;
        pool.pages++;
        const named = points.get(rel).code;
        if (!named.length) pool.silent++;
        for (const target of named) {
            if (!byTarget.has(target)) byTarget.set(target, []);
            byTarget.get(target).push(rel);
        }
    }
    // 1 when the page writes the path out where a reader meets it, 0 when the
    // only mention is the frontmatter tag. Summed over both sides of a pair and
    // over every file it shares, so it is a count of evidence rather than a
    // flag. Memoised because a page in four pairs would otherwise rebuild it
    // four times.
    const bodyPaths = new Map();
    const namedInBody = (rel, target) => {
        if (!bodyPaths.has(rel)) bodyPaths.set(rel, new Set(points.get(rel).body));
        return bodyPaths.get(rel).has(target) ? 1 : 0;
    };

    const pairs = new Map();
    for (const [target, holders] of byTarget) {
        if (holders.length < 2) continue;
        // A file half the documentation mentions is common ground, not a
        // subject. `api/entrypoint.sh` named in five pages produced ten pairs on
        // the first real run, none of which two people would ever read against
        // each other — and they crowded out the pair that shared four files.
        if (holders.length > LANDMARK) continue;
        for (let i = 0; i < holders.length; i++) {
            for (let j = i + 1; j < holders.length; j++) {
                if (defers(holders[i], holders[j])) continue;
                const key = holders[i] + '\u0000' + holders[j];
                if (!pairs.has(key)) pairs.set(key, { a: holders[i], b: holders[j], shared: [], body: 0 });
                const pair = pairs.get(key);
                pair.shared.push(target);
                pair.body += namedInBody(pair.a, target) + namedInBody(pair.b, target);
            }
        }
    }
    // Shared count first, as it always was: two pages sharing five files
    // disagree in more interesting ways than two sharing one. What is new is the
    // tie, which twenty-one of this repository's twenty-eight pairs sat in — it
    // broke alphabetically, so the cap kept whichever pairs sorted early rather
    // than whichever had something written in them to read against each other.
    const overlaps = [...pairs.values()].sort((x, y) => y.shared.length - x.shared.length
        || y.body - x.body
        || (x.a < y.a ? -1 : x.a > y.a ? 1 : 0))
        .filter((p) => offered('merge', p.a + ',' + p.b));

    // 3. Plans whose work has landed.
    //
    // A plan stops being true the moment it succeeds, and nothing about it
    // changes to say so — which is why the next person reads it as current. The
    // signal that it landed is that everything it named now exists, or git has
    // seen it deleted, and nobody has touched it since. Reported as a candidate and never moved: `land`
    // archives plans, and only after asking.
    const landed = [];
    const gone = deletedPaths(root);
    for (const rel of markdown) {
        if (docs.roleOf(tree, rel) !== 'plan') continue;
        // A plan that declares itself `design-intent` is a prompt for work not
        // yet done, and the files it names are what it tells the reader to go
        // read — on disk from day one, not because the plan succeeded. `kind`
        // is what `landed` newly reads; role alone already decides drift.
        if (contracts.get(rel).kind === 'intent') continue;
        const at = dates.at(rel);
        if (!at || daysBetween(now, at) < settled) continue;
        const { code: named, unbuilt } = points.get(rel);
        // `unbuilt` still means "not on disk now". What changes is how this reads
        // it: a path git has seen deleted is the plan's work done, not its work
        // waiting, so only a path that never existed holds the plan open.
        if (!named.length || unbuilt.some((p) => !gone.has(p))) continue;
        if (!offered('move', rel)) continue;
        landed.push({ file: rel, age: daysBetween(now, at), named: named.length });
    }
    landed.sort((a, b) => b.age - a.age);

    // 4. The index.
    //
    // The index is a README of title and path, maintained by hand, which means
    // it is the one document guaranteed to fall behind — every new page has to
    // be remembered into it. Both directions are checked: entries pointing at
    // nothing, and documents the index never learned about.
    //
    // Archived documents are not expected in it. An index of current material
    // that also lists everything retired is an index that stopped distinguishing
    // the two, which was the point of having an archive. A fixture is left out
    // for the same reason one step further along: it is a test's own input, the
    // raw evidence a report cites rather than a page about the system, and an
    // index carrying every handoff dump beside the documents has stopped
    // telling documents and data apart.
    // A todo entry is left out for the same reason: it is one deferred thing, not a page about the system.
    // Only when the documentation directory exists. A project with no `docs/` at
    // all has not forgotten to write an index; it has not started keeping
    // documents there, and saying otherwise is a finding about nothing.
    const hasDocRoot = fs.existsSync(path.join(root, docRoot));
    const indexRel = tree && hasDocRoot ? tree.index : null;
    const index = { path: indexRel, exists: false, dead: [], missing: [] };
    if (indexRel) {
        const text = readFile(root, indexRel);
        index.exists = text !== null;
        if (text !== null) {
            const linked = new Set();
            LINK.lastIndex = 0;
            let m;
            while ((m = LINK.exec(text)) !== null) {
                if (external(m[1])) continue;
                const target = resolveRef(root, indexRel, m[1]);
                if (target === null) index.dead.push(m[1]);
                else linked.add(target);
            }
            for (const rel of markdown) {
                if (rel === indexRel) continue;
                if (rel.split('/')[0] !== docRoot) continue;
                const role = docs.roleOf(tree, rel);
                if (['archive', 'fixture', 'todo', 'data'].includes(role)) continue;
                if (!linked.has(rel)) index.missing.push(rel);
            }
        }
    }

    // 5. Documents nothing points at — but only where there is no index.
    //
    // Where there is one this is the same finding as "missing from the index",
    // and the worse wording of it: an index is a markdown file like any other, so
    // anything it fails to list is unreachable by definition. Two names for one
    // problem is how a report starts looking longer than it is.
    //
    // Archives, fixtures and todo entries are left out for the reasons the index check above
    // gives. This branch runs only where no index has been written, so on this
    // repository it is the empty list either way — but the check is not scoped
    // to this repository, and a project with fixtures and no index yet would
    // otherwise be told its test inputs are pages the tree has lost.
    const pointedTo = new Set();
    for (const rel of markdown) for (const target of points.get(rel).markdown) pointedTo.add(target);
    const orphans = index.exists ? [] : markdown.filter((rel) => rel.split('/')[0] === docRoot
        && rel !== indexRel
        && !pointedTo.has(rel)
        && !['archive', 'fixture', 'todo', 'data'].includes(docs.roleOf(tree, rel))
        && offered('cut', rel));

    // 6. Code nothing describes. Top level only: a directory with no reference
    // document naming anything inside it is a part of the system documentation
    // never reached, and going deeper turns a useful sentence into a list of
    // every leaf folder.
    const described = new Set();
    for (const rel of markdown) {
        if (roleOf(rel) !== 'reference') continue;
        for (const target of points.get(rel).code) described.add(target.split('/')[0]);
    }

    // 9. Markdown nobody filed. One line: the fix is a bucket in docs.json, not
    // twenty edits, and naming twenty files at somebody obscures that.
    const unfiled = docs.unfiledOf(tree, markdown).filter((rel) => !readmeBucket(tree, rel));
    const codeDirs = new Set(files.filter((f) => isCode(f) && f.includes('/')).map((f) => f.split('/')[0]));
    const uncovered = [...codeDirs].filter((d) => !described.has(d)).sort();

    // 7. Diagrams that have stopped listing what is there.
    //
    // The check is deliberately narrow. A graph drawing three interesting things
    // out of a directory is not an inventory and is left alone; a graph naming
    // most of a directory is claiming to be one, and then the files it does not
    // name are a claim that they do not exist.
    const dirFiles = new Map();
    for (const f of files) {
        if (!isCode(f) || !f.includes('/')) continue;
        const cut = f.lastIndexOf('/');
        const dir = f.slice(0, cut);
        if (!dirFiles.has(dir)) dirFiles.set(dir, new Set());
        dirFiles.get(dir).add(f.slice(cut + 1));
    }
    let diagrams = [];
    for (const rel of markdown) {
        if (!current(rel)) continue;
        const spans = generatedSpans(bodies.get(rel));
        for (const graph of diagramsIn(bodies.get(rel))) {
            if (spans.some((s) => graph.line > s.from && graph.line < s.to)) continue;
            for (const [dir, all] of dirFiles) {
                if (all.size < DIAGRAM_SMALL) continue;
                let named = 0;
                for (const name of all) if (graph.names.has(name)) named++;
                if (named < DIAGRAM_MIN || named / all.size < DIAGRAM_SHARE) continue;
                const missing = [...all].filter((n) => !graph.names.has(n)).sort();
                if (!missing.length) continue;
                diagrams.push({ file: rel, line: graph.line, dir, named, total: all.size, missing });
            }
        }
    }
    // A name missing from half the directories one diagram covers is that
    // diagram's convention, not an omission. Counted per document, because two
    // documents can draw the same tree to different depths.
    const byDoc = new Map();
    for (const d of diagrams) {
        if (!byDoc.has(d.file)) byDoc.set(d.file, []);
        byDoc.get(d.file).push(d);
    }
    for (const group of byDoc.values()) {
        const seen = new Map();
        for (const d of group) for (const name of d.missing) seen.set(name, (seen.get(name) || 0) + 1);
        for (const d of group) {
            d.missing = d.missing.filter((name) => !BOILERPLATE.has(name)
                && !(group.length > 1 && seen.get(name) / group.length >= CONVENTION_SHARE));
        }
    }
    diagrams = diagrams.filter((d) => d.missing.length);
    diagrams.sort((a, b) => b.missing.length - a.missing.length);

    // 7b. Generated flow regions that no longer match what lib/flows.js draws.
    // Current reference pages only, as above: a plan or a record quoting a
    // region is quoting what it was on that day.
    const flowRegions = [];
    for (const rel of markdown) {
        if (!current(rel)) continue;
        for (const s of staleFlows(bodies.get(rel))) flowRegions.push({ file: rel, ...s });
    }

    // 8. Documents that never said what they are.
    //
    // Context rather than a defect, and reported as one line rather than a list:
    // a project that has not adopted the convention does not want every page
    // named at it, it wants to be told the convention exists. Once adopted, the
    // line disappears and the checks above get sharper.
    // Root files are excluded. `README.md` and `CLAUDE.md` are the front door
    // rather than pages in a tree, and GitHub renders a frontmatter block on a
    // README as a stray table at the top of the page.
    //
    // `TODO.md` is excluded for the opposite reason: it is not a claim about the
    // code that could quietly stop being true, it is a list `scripts/todo-check.js`
    // re-verifies in full on every run — every link resolving, every entry inside
    // the cap, every entry under one of the three headings. A `last_verified`
    // there would be a date somebody has to remember to bump standing in for a
    // check that already runs continuously.
    const undeclared = markdown.filter((rel) => rel.includes('/')
        && !isReadme(rel)
        && roleOf(rel) === 'reference'
        && !(contracts.get(rel) || {}).declared);

    // Reference pages only. A report's `source_of_truth` is a paragraph about
    // how that day's measurement was taken, which docs/documents.md's role table
    // calls legitimate, and a decision record's may say it has no upstream at
    // all. Scoping to the one role that claims to describe the code as it is now
    // is what keeps this line short enough that somebody reads it.
    const unresolved = [];
    for (const rel of markdown) {
        if (roleOf(rel) !== 'reference') continue;
        for (const s of unresolvedRefs(root, rel, contracts.get(rel))) unresolved.push({ page: rel, entry: s });
    }

    // An index of 182 documents that lists 73 of them is a navigation page, not
    // a manifest, and reporting the other 109 as missing is the check misreading
    // what it is looking at. Below this share it says so once instead.
    const inIndex = markdown.length - index.missing.length - 1;
    index.navigation = Boolean(indexRel && index.exists && markdown.length > INDEX_MANIFEST_MIN
        && inIndex / markdown.length < INDEX_MANIFEST_SHARE);

    return {
        tree, error, since, implied, markdown: markdown.length, dates: dates.kind,
        drift, overlaps, pool, landed, index, orphans, uncovered, diagrams, flows: flowRegions,
        undeclared: undeclared.length, declaredOf: markdown.length, unresolved,
        unfiled: unfiled.length, rejectedEarlier,
    };
}

// --- the report -------------------------------------------------------------


function report(r) {
    if (!r) return 'fankeel docs-audit: nothing readable under this directory.';

    const lines = [];
    lines.push('fankeel docs-audit — ' + r.markdown + ' markdown files, tree: '
        + (r.tree ? r.tree.preset + (r.implied ? ' (implied by the directories, not declared)' : '') : 'none declared')
        + ', window: ' + r.since + ' days'
        + (r.dates === 'mtime' ? ', dates from mtime (no git history here)' : ''));
    if (r.error) lines.push('  ' + r.error + ' — falling back to root files only.');

    lines.push(...section(plural(r.drift.length, 'reference document has', 'reference documents have')
        + ' fallen behind the code they describe — page stale, or the code departed from it:',
    r.drift.map((d) => d.file + '  (' + (d.declared ? 'verified' : 'last touched') + ' ' + d.docAge + 'd ago; '
        + d.target + ' changed ' + d.gap + 'd after it)'
        + (d.subjects.length ? d.subjects.map((s) => '\n    - ' + s).join('') : '\n    - no commit subject found for it'))));

    lines.push(...section(plural(r.landed.length, 'plan looks', 'plans look') + ' landed — everything named exists or git has seen it deleted:',
        r.landed.map((p) => p.file + '  (' + p.named + ' files, untouched ' + p.age + 'd)')));

    if (r.index.path) {
        if (!r.index.exists) {
            lines.push('');
            lines.push('The index is declared but not written: ' + r.index.path);
        } else {
            lines.push(...section(plural(r.index.dead.length, 'index entry points', 'index entries point') + ' at nothing:',
                r.index.dead));
            if (r.index.navigation) {
                lines.push('');
                lines.push(r.index.path + ' links ' + (r.markdown - r.index.missing.length - 1)
                    + ' of ' + r.markdown + ' documents — a navigation page rather than a manifest,');
                lines.push('  so the rest are not reported as missing. Nothing is wrong with that; it');
                lines.push('  only means this check cannot tell you what is unreachable.');
            } else {
                lines.push(...section(plural(r.index.missing.length, 'document is', 'documents are') + ' missing from ' + r.index.path + ':',
                    r.index.missing));
            }
        }
    }

    lines.push(...section(plural(r.overlaps.length, 'pair', 'pairs') + ' describe the same code — read these against each other'
        + (r.overlaps.length > MAX_PAIRS ? ', strongest first' : '') + ':',
    r.overlaps.map((p) => p.a + '  ×  ' + p.b + '  (' + p.shared.slice(0, 3).join(', ')
        + (p.shared.length > 3 ? ' +' + (p.shared.length - 3) : '') + ')'), MAX_PAIRS));

    // Printed whether or not there were pairs, and outside the section for that
    // reason: `section` renders nothing over an empty list, so the one case that
    // most needs the denominator is the one that would not have got it.
    //
    // It sits here rather than with the advisories at the foot because it
    // qualifies the list directly above it, and forty lines later it is a
    // different sentence. What that costs is the line below.
    const beforeFootnote = lines.length;
    if (r.pool && r.pool.pages) {
        lines.push('');
        lines.push('Drawn from ' + plural(r.pool.pages, 'page', 'pages') + ' claiming to be current, '
            + r.pool.silent + ' of which name no code at all.');
        lines.push('  A page names code by linking it, by writing it in a code span or a');
        lines.push('  fenced block, or by declaring it in source_of_truth.');
    }
    const footnote = lines.length - beforeFootnote;

    lines.push(...section(plural(r.orphans.length, 'document is', 'documents are') + ' linked from nowhere:', r.orphans));

    // Context, not a defect. Several of these are legitimate on any given day —
    // a page saying it is the index, or that it is the prompt with no upstream —
    // so a run printing none would mean the field had fallen out of use rather
    // than got cleaner. What the line is for is the one with a typo in it, which
    // is indistinguishable from the legitimate ones while both are silent.
    const unresolved = r.unresolved || [];
    const unresolvedPages = new Set(unresolved.map((u) => u.page)).size;
    lines.push(...section(plural(unresolved.length, 'source_of_truth entry in', 'source_of_truth entries in')
        + ' ' + plural(unresolvedPages, 'reference document resolves', 'reference documents resolve')
        + ' to no file:',
    unresolved.map((u) => u.page + '  ' + u.entry)));

    lines.push(...section(plural(r.diagrams.length, 'diagram lists a directory and has', 'diagrams list a directory and have') + ' fallen behind it:',
        r.diagrams.map((d) => d.file + ':' + d.line + '  names ' + d.named + ' of ' + d.total + ' in ' + d.dir
            + '/ — missing ' + d.missing.slice(0, 4).join(', ')
            + (d.missing.length > 4 ? ' +' + (d.missing.length - 4) : ''))));

    const stale = r.flows || [];
    lines.push(...section(plural(stale.length, 'generated flow region has', 'generated flow regions have')
        + ' drifted from lib/flows.js:',
    stale.map((f) => 'flow region ' + f.file + ':' + f.line + ' ' + f.name + (f.unknown
        ? ' is not one of ' + flows.FLOW_NAMES.join(', ')
        : ' is stale — run node scripts/flows.js gen ' + f.file))));

    lines.push(...section(plural(r.uncovered.length, 'directory has', 'directories have') + ' no reference document naming anything inside:',
        r.uncovered));

    // Decided before the advisories below, which are footnotes rather than
    // findings: a sweep that found nothing still found nothing, whatever else
    // there is to say about how the tree is filed. The pairs denominator is one
    // of those footnotes even though it is printed above, so it comes back out.
    const said = lines.length - footnote;
    const quiet = said === 1 || (r.error && said === 2);

    if (r.unfiled) {
        lines.push('');
        lines.push(plural(r.unfiled, 'markdown file sits', 'markdown files sit')
            + ' outside every bucket in the tree, so nothing above checked them.');
        lines.push('  Give them a bucket in .fankeel/docs.json if they are documentation.');
    }

    // One line, not a list. A project that has not adopted the convention wants
    // to hear that it exists, not to have every page named at it.
    if (r.undeclared) {
        lines.push('');
        lines.push(plural(r.undeclared, 'reference document has', 'reference documents have')
            + ' no frontmatter contract, so their dates come from git rather than from anyone');
        lines.push('  saying they read it: status / last_verified / source_of_truth. Declaring them');
        lines.push('  narrows every check above.');
    }

    // TODO audit-13: candidates left out because a user turned them down at
    // an earlier audit's gate. Said in both endings, so a run that went quiet
    // only because of the record still says so.
    const earlier = r.rejectedEarlier ? ['', 'rejected earlier: ' + r.rejectedEarlier] : [];

    if (quiet) {
        lines.push('');
        lines.push('Nothing drifted, nothing stranded, nothing missing from the index, no diagram behind its directory.');
        lines.push('Whether the prose is true is still the reading only you can do.');
        lines.push(...earlier);
        return lines.join('\n');
    }

    lines.push('');
    lines.push('Drift, landed plans, a broken index, a diagram behind its directory and a');
    lines.push('stale flow region are');
    lines.push('defects. Pairs, orphans, uncovered directories, unresolved source_of_truth');
    lines.push('entries and the undeclared count are context — a pair sharing a file is');
    lines.push('where a contradiction could live, not evidence that one does.');
    lines.push(...earlier);
    return lines.join('\n');
}

// What makes the run fail. Drift, landed plans, a broken index, a diagram
// that has stopped listing its directory and a stale flow region are all
// things that are wrong. Pairs,
// orphans, uncovered directories, unresolved source_of_truth entries and the
// undeclared count are context, and a
// command that always exits non-zero has an exit code that means nothing.
function defects(r) {
    if (!r) return 1;
    return r.drift.length + r.landed.length + r.index.dead.length
        + (r.index.navigation ? 0 : r.index.missing.length)
        + r.diagrams.length + (r.flows || []).length
        + (r.index.path && !r.index.exists ? 1 : 0);
}

// A declared flag given no value comes back `true` rather than a string, so the
// default is restored by type; `strict: false` keeps an unknown flag silent. A
// `--since` that is not a number still leaves the default, and is still consumed
// rather than becoming something else's argument.
function parseArgs(argv) {
    // `--since` is the one flag here that validated before it consumed: a token
    // that did not parse as a number was never its value, and stayed in the
    // stream to be read as whatever else it was. parseArgs validates nothing and
    // would swallow it, so the flag is dropped before it can -- `--since --root
    // x` has to keep meaning x, not audit the working directory in silence.
    // Only where `--since` is being read as a flag at all: after a flag that
    // takes a value it is that value, however odd a window it makes, and
    // dropping it there would hand `--root --since` the working directory in
    // place of the directory that was asked for.
    const TAKES_VALUE = new Set(['--root', '--since', '--batch', '--reject', '--kind', '--why', '--found']);
    const args = [];
    for (let i = 0; i < argv.length; i++) {
        const next = parseInt(argv[i + 1], 10);
        const readAsFlag = !TAKES_VALUE.has(argv[i - 1]);
        if (readAsFlag && argv[i] === '--since' && !(Number.isFinite(next) && next >= 0)) continue;
        args.push(argv[i]);
    }

    const { values } = parseArgv({
        args,
        strict: false,
        allowPositionals: true,
        options: {
            root: { type: 'string' }, since: { type: 'string' }, quiet: { type: 'boolean' },
            batches: { type: 'boolean' }, batch: { type: 'string' }, record: { type: 'boolean' },
            reject: { type: 'string' }, kind: { type: 'string' }, why: { type: 'string' },
            found: { type: 'string' }, findings: { type: 'boolean' },
        },
    });
    const n = parseInt(values.since, 10);
    // An explicit `--since` sets both, so `--since 0` still forces every check
    // to report and stays the way to see what the two windows are holding back.
    // Only the defaults differ, because only the defaults were ever one number
    // answering two questions.
    const given = Number.isFinite(n) && n >= 0;
    return {
        root: resolveRoot(values.root),
        since: given ? n : DEFAULT_SINCE,
        settled: given ? n : LANDED_QUIET,
        quiet: Boolean(values.quiet),
        batches: Boolean(values.batches),
        batch: /^\d+$/.test(String(values.batch)) && Number(values.batch) > 0 ? Number(values.batch) : null,
        record: Boolean(values.record),
        // `--reject` given with no value comes back `true`; '' is refused in main().
        reject: values.reject === undefined ? null : (typeof values.reject === 'string' ? values.reject : ''),
        kind: typeof values.kind === 'string' ? values.kind : '',
        why: typeof values.why === 'string' ? values.why : '',
        // `--found` given with no value comes back `true`; '' is refused in main().
        found: values.found === undefined ? null : (typeof values.found === 'string' ? values.found : ''),
        findings: Boolean(values.findings),
    };
}

function main(argv, now) {
    const { root, since, settled, quiet, batches: listing, batch, record, reject, kind, why, found, findings } = parseArgs(argv);
    const at = typeof now === 'number' ? now : Date.now();
    // Not a run: it writes one rejected proposal and stops, so no sweep and no --record.
    if (reject !== null) {
        if (!reject.trim() || !REJECT_KINDS.includes(kind)) {
            return { text: 'docs-audit: --reject <target> --kind ' + REJECT_KINDS.join('|') + ' [--why <text>]', code: 2 };
        }
        const done = rejectRun(root, { target: reject, kind, why }, at);
        return { text: (done.added ? 'rejected: ' : 'already rejected: ') + kind + ' ' + reject.trim(), code: 0 };
    }
    // Not a run either: --findings prints the last run's open ids for the
    // briefs, --found records this run's at its end and prints the lists.
    if (findings) return { text: lastFindings(root), code: 0 };
    if (found !== null) {
        let text = null;
        try {
            text = found === '-' ? fs.readFileSync(0, 'utf8') : (found ? fs.readFileSync(path.resolve(found), 'utf8') : null);
        } catch (e) {
            return { text: 'docs-audit: --found ' + found + ': ' + e.message, code: 2 };
        }
        if (text === null) return { text: 'docs-audit: --found <file|-> — one `<target> — <what>` per line, then the `seen <id> fixed|still` replies', code: 2 };
        return { text: findingsReport(recordFindings(root, text, at)), code: 0 };
    }
    if (listing || batch !== null) {
        const list = batches(root);
        if (listing) return { text: batchesReport(list), code: 0 };
        const one = list[batch - 1];
        if (!one) return { text: 'docs-audit: no batch ' + batch + ' — there are ' + list.length, code: 2 };
        return { text: one.pages.join('\n'), code: 0 };
    }
    const r = sweep(root, since, at, settled);
    if (record && r) recordRun(root, at);
    const bad = defects(r) > 0;
    const text = report(r);
    return { text: quiet && !bad ? '' : text, code: bad ? 1 : 0 };
}

if (require.main === module) {
    const { text, code } = main(process.argv.slice(2));
    if (text) process.stdout.write(text + '\n');
    process.exit(code);
}

module.exports = { sweep, report, main, parseArgs, defects, pointsAt, DEFAULT_SINCE, batches, recordRun, readAudit, writeAudit, rejectRun, BATCH_PAGES, staleFlows, findingId, parseFound, diffFindings, recordFindings, findingsReport, lastFindings };
