'use strict';

// Where documents live, and — the part that matters — which of them are allowed
// to be out of date.
//
// A checker that treats every markdown file the same is a checker nobody keeps.
// An archive is *supposed* to reference code that no longer exists; that is what
// an archive is. Shout about it and the real finding, a dead path in a document
// that claims to describe the current system, arrives buried in a hundred lines
// nobody reads to the end.
//
// So a bucket is a path plus a role, and the role decides what gets checked. The
// tree itself is the project's business: it lives in `.fankeel/docs.json`, which
// is version-controlled — `.fankeel/.gitignore` excludes only `sessions/`, and
// this is exactly the kind of thing that exception was left open for.

const fs = require('node:fs');
const path = require('node:path');

// Seven roles, by how long a document is meant to stay true.
//
//   reference  describes the system as it is now. Must match the code. A dead
//              path here is a bug, and the one this whole thing exists to find.
//   decision   why something is the way it is. Written once, not maintained. It
//              may name code that has since gone; that is the record being
//              honest about when it was made.
//   plan       what is about to be done. Stops being true the moment it lands,
//              which is the failure everybody has and nobody notices.
//   report     a dated snapshot — an audit, a benchmark, a meeting. Never edited
//              after the day it describes.
//   archive    retired. Kept so history survives, checked only for one thing:
//              that nothing current still points at it.
//   fixture    a test's own input. Describes nothing about the system, so it
//              cannot drift from it — checked only for the two things every
//              role gets: a link that resolves, a line that is still there.
//   todo       one TODO entry, a file under the project's entry folder
//              (lib/todo.js). Current, but a record of work rather than a
//              description of the system: checked like a fixture — links and
//              cited lines — never for symbols or `last_verified`, because its
//              date is its own `stamp` and todo-check reads that.
//   data       raw data — exports, recordings, source files — not a document.
//              Never checked, never counted unfiled, and lib/map.js marks it as raw data
//              — docs/90-agent/plans/2026-09-30-init-design.md §2a.
const ROLES = ['reference', 'decision', 'plan', 'report', 'archive', 'fixture', 'todo', 'data'];

// Who a bucket is written for. `human`: short, in the user's language, with
// pictures, and read by the user at land. `agent`: dense, cites `path:line`,
// and docs-check reads it mechanically. Optional — a bucket without one says
// nothing about its reader, which is every tree declared before 2026-09-26.
const AUDIENCES = ['human', 'agent'];

// Three shapes: two taken from real repositories rather than invented, and a third that files by reader.
//
// `flat` is a project with one docs directory and a numbered series in it. It is
// what a project that has not needed more looks like, and forcing six empty
// directories on it makes filing feel like paperwork — which is how documents
// end up at the repository root instead.
//
// `phased` is a project whose documentation has outgrown one directory and
// separated by lifecycle. The numbers are a reading order, and `99-archive` last
// is not decoration: it is the bucket you must not read as current.
const PRESETS = {
    flat: {
        preset: 'flat',
        index: 'docs/README.md',
        buckets: [
            { path: 'docs', role: 'reference', depth: 1 },
            { path: 'docs/plans', role: 'plan' },
            { path: 'docs/decisions', role: 'decision' },
            { path: 'docs/reports', role: 'report' },
            { path: 'docs/archive', role: 'archive' },
        ],
    },
    phased: {
        preset: 'phased',
        index: 'docs/README.md',
        buckets: [
            { path: 'docs/01-vision', role: 'reference' },
            { path: 'docs/02-business', role: 'reference' },
            { path: 'docs/03-prd', role: 'reference' },
            { path: 'docs/04-architecture', role: 'reference' },
            { path: 'docs/04-architecture/adr', role: 'decision' },
            { path: 'docs/05-design', role: 'reference' },
            { path: 'docs/06-quality', role: 'report' },
            { path: 'docs/plans', role: 'plan' },
            { path: 'docs/meetings', role: 'report' },
            { path: 'docs/99-archive', role: 'archive' },
        ],
    },
    // `audience` is the third, from the 2026-09-26 design: the folders a person
    // reads are numbered to the front, and everything written for an agent sits
    // under one folder behind them. It is the first option survey offers a
    // project with no docs.json.
    audience: {
        preset: 'audience',
        index: 'docs/README.md',
        buckets: [
            { path: 'docs/01-guide', role: 'reference', audience: 'human' },
            { path: 'docs/02-architecture', role: 'reference', audience: 'human' },
            { path: 'docs/03-decisions', role: 'decision', audience: 'human' },
            { path: 'docs/90-agent/plans', role: 'plan', audience: 'agent' },
            { path: 'docs/90-agent/reference', role: 'reference', audience: 'agent' },
            { path: 'docs/90-agent/reports', role: 'report', audience: 'agent' },
            { path: 'docs/99-archive', role: 'archive' },
        ],
    },
};

// Anything at the repository root that is not in a bucket. These are read by
// everyone and everything, so they are reference whether or not the project ever
// declares a tree.
const ROOT_REFERENCE = ['README.md', 'CLAUDE.md', 'AGENTS.md', 'TODO.md', 'CONTRIBUTING.md', 'NOTICE.md', 'LICENSE.md'];

const CONFIG = ['.fankeel', 'docs.json'];
// Everything under it is runtime: the registry, the generated map, one plan's
// ledger. None of it is committed, so nothing in it is ever a document's claim.
const STATE_DIR = CONFIG[0];

function configPath(root) {
    return path.join(root, ...CONFIG);
}

// A tree that does not parse is not a reason to fail. The caller is running a
// check, and refusing to run one because its configuration has a stray comma
// helps nobody — say which file, fall back, carry on.
function read(root) {
    const file = configPath(root);
    let raw;
    try {
        raw = fs.readFileSync(file, 'utf8');
    } catch (e) {
        return { tree: null, error: null };
    }
    let data;
    try {
        data = JSON.parse(raw.replace(/^﻿/, ''));
    } catch (e) {
        return { tree: null, error: file + ' does not parse as JSON' };
    }
    const tree = normalise(data);
    if (!tree) return { tree: null, error: file + ' has no usable buckets' };
    return { tree, error: null };
}

// Buckets are sorted longest path first so `docs/04-architecture/adr` wins over
// `docs/04-architecture`. Without that the more specific rule never fires and
// every decision record gets checked as reference — the precise mistake this
// module exists to avoid.
function normalise(data) {
    if (!data || typeof data !== 'object') return null;
    const buckets = [];
    for (const b of Array.isArray(data.buckets) ? data.buckets : []) {
        if (!b || typeof b !== 'object') continue;
        const p = String(b.path || '').replace(/\\/g, '/').replace(/^\.\//, '').replace(/\/+$/, '');
        if (!p || p.startsWith('/') || p.includes('..')) continue;
        if (!ROLES.includes(b.role)) continue;
        const bucket = { path: p, role: b.role };
        if (Number.isInteger(b.depth) && b.depth > 0) bucket.depth = b.depth;
        if (AUDIENCES.includes(b.audience)) bucket.audience = b.audience;
        buckets.push(bucket);
    }
    if (!buckets.length) return null;
    buckets.sort((a, b) => b.path.length - a.path.length || (a.path < b.path ? -1 : 1));

    const index = typeof data.index === 'string' && data.index.trim()
        ? data.index.replace(/\\/g, '/').replace(/^\.\//, '')
        : 'docs/README.md';

    // Where the directory tree lives, when the structural search in lib/map.js
    // gets it wrong — a file whose first box-drawing block is a diagram of
    // something else, or a README with a tree its author does not want lifted.
    //
    // An override, never a copy: the responsibility text stays in the README and
    // exists nowhere else, so there is no second version of it to disagree.
    // Validated the way `index` is, and dropped whole when neither half is usable
    // rather than half-kept, because a pointer with no file is not a pointer.
    const layoutIn = data.layout && typeof data.layout === 'object' ? data.layout : null;
    const layout = {};
    if (layoutIn && typeof layoutIn.file === 'string') {
        const file = layoutIn.file.replace(/\\/g, '/').replace(/^\.\//, '').trim();
        if (file) layout.file = file;
    }
    if (layoutIn && typeof layoutIn.heading === 'string') {
        const heading = layoutIn.heading.trim();
        if (heading) layout.heading = heading;
    }

    const out = { preset: typeof data.preset === 'string' ? data.preset : 'custom', index, buckets };
    if (layout.file || layout.heading) out.layout = layout;
    // Same validation as lib/todo.js completionsPage: a page inside the project, or nothing.
    if (typeof data.completions === 'string') {
        const c = data.completions.replace(/\\/g, '/').replace(/^\.\//, '');
        if (c && !c.startsWith('/') && !c.includes('..')) out.completions = c;
    }
    return out;
}

function write(root, tree) {
    const file = configPath(root);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const ignore = path.join(root, '.fankeel', '.gitignore');
    if (!fs.existsSync(ignore)) fs.writeFileSync(ignore, 'sessions/\n');
    fs.writeFileSync(file, JSON.stringify(tree, null, 2) + '\n');
    return file;
}

// The role a file falls under, or null for a markdown file in no bucket at all.
// Null is a finding rather than a default: an undeclared document is one nobody
// decided the lifetime of, and those are the ones that rot.
//
// `depth` exists for the flat shape, where `docs` is reference but `docs/plans`
// is not. Without it the parent bucket would swallow every subdirectory that has
// no bucket of its own.
function roleOf(tree, rel) {
    const p = String(rel || '').replace(/\\/g, '/').replace(/^\.\//, '');
    if (!p) return null;
    if (isSignpost(p)) return 'reference';
    if (!tree) return null;

    for (const b of tree.buckets) {
        // A bucket may name one file (`PRODUCT.md`): that path is filed by being it.
        if (p === b.path) return b.role;
        if (!p.startsWith(b.path + '/')) continue;
        if (b.depth) {
            const rest = p.slice(b.path.length + 1);
            if (rest.split('/').length > b.depth) continue;
        }
        return b.role;
    }
    return null;
}

// The bucket a file is filed under, or null — `roleOf`'s walk, returning the
// bucket rather than its role, and without the signpost case: a root file is
// reference by being a signpost, not by sitting in a bucket.
function bucketOf(tree, rel) {
    const p = String(rel || '').replace(/\\/g, '/').replace(/^\.\//, '');
    if (!p || !tree) return null;
    for (const b of tree.buckets) {
        if (p === b.path) return b;
        if (!p.startsWith(b.path + '/')) continue;
        if (b.depth && p.slice(b.path.length + 1).split('/').length > b.depth) continue;
        return b;
    }
    return null;
}

// Markdown in no bucket, the list `scripts/docs-audit.js` reports as unfiled.
// With no tree at all nothing is unfiled: docs-audit reads every page as
// reference there. An unclaimed file under STATE_DIR is a setting, not a page.
function unfiledOf(tree, markdown) {
    if (!tree) return [];
    return markdown.filter((rel) => roleOf(tree, rel) === null && !rel.startsWith(STATE_DIR + '/'));
}

// The same count over a project on disk: the tree it declared, else the preset
// `detect()` infers — docs-audit's `resolveTree`. Lists files the way every
// checker does (`lib/tracked.js`, git or the walk), and reads no page's body.
// Null when nothing under `root` could be listed.
function unfiledCount(root) {
    const listed = require('./tracked.js').trackedFiles(root);
    if (!listed) return null;
    const declared = read(root).tree;
    const implied = declared ? null : detect(root);
    const tree = declared || (implied ? normalise(PRESETS[implied]) : null);
    return unfiledOf(tree, listed.files.filter((p) => p.toLowerCase().endsWith('.md'))).length;
}

// Where records and judgements go. A project that declares a bucket whose path
// ends in `kind` gets that path. One that does not gets the path its tree shape
// implies, with `row` as the docs.json line that would make it declared: only an
// audience tree has a docs/90-agent to put them under, and creating that folder
// in any other project would impose a shape it did not choose.
function bucketFor(projectRoot, kind) {
    const { tree } = read(projectRoot);
    const hit = tree && tree.buckets.find((b) => b.path.split('/').pop() === kind);
    if (hit) return { rel: hit.path, declared: true, row: null };
    const rel = (detect(projectRoot) === 'audience' ? 'docs/90-agent/' : 'docs/') + kind;
    return { rel, declared: false, row: { path: rel, role: 'report' } };
}

// A fallback warning, said once per distinct message per process on stderr.
const warned = new Set();
function warnOnce(msg) {
    if (warned.has(msg)) return;
    warned.add(msg);
    process.stderr.write(msg + '\n');
}

// Which projects a task reaches, so the docs tree can be read from the project
// rather than from wherever the session happens to be open. It is handed the
// declared `project` first and the observed `claims` after it, because a task
// that starts in one repository and reaches into another needs both trees, in
// the order it touched them.
//
// This is the other half of the registry living at the workspace. One registry
// covers five repositories so that two sessions can see each other; a docs tree
// belongs to one repository and is version-controlled with the documents it
// describes. The first path segment joins them: `Waypoint/web/Card.jsx` and a
// bare `Waypoint` both name the same tree.
//
// Which of those an entry is gets decided by asking the filesystem, not by
// looking for a slash. `project` arrives as a bare directory name, and a bare
// name that exists is a repository rather than a file loose at the workspace
// root — a loose file still puts the registry root in the list, because that is
// the only project there is for it.
//
// This is also where a record written before `project` existed gets its tree
// back. Such a record has no project to declare, so the entry above it is empty
// and skipped, and the first segment of its claims — which is where the old
// `scope` field's value now lives — reaches the same statSync it always did.
// That check is the reason the recovery is here and not in a normaliser: a pure
// function of the record has no root to test the segment against.
function projectRootsFor(registryRoot, paths, onWarn) {
    const out = [];
    const seen = new Set();
    const warn = (given, why) => { if (onWarn) onWarn('project ' + given + ' ' + why + '; using ' + registryRoot); };
    const add = (rel) => {
        const full = rel ? path.join(registryRoot, rel) : registryRoot;
        if (seen.has(full)) return;
        seen.add(full);
        out.push(full);
    };
    // record-6: `.fankeel/projects.json` beside the registry (lib/projects.js)
    // names projects outright, outside the registry's folder included. Read
    // once per call; with no file it is null and nothing below changes.
    const projectList = require('./projects.js');
    const listed = Array.isArray(paths) && paths.length ? projectList.readProjects(registryRoot) : null;
    for (const entry of Array.isArray(paths) ? paths : []) {
        if (typeof entry !== 'string' || !entry.trim()) continue;
        const row = listed && projectList.rowFor(listed, entry);
        if (row) {
            if (!seen.has(row.path)) { seen.add(row.path); out.push(row.path); }
            continue;
        }
        let p = entry.replace(/\\/g, '/').replace(/^\.\//, '');
        // An absolute path is the registry root's relative path when it is under
        // it, compared whole: `R2` is not under `R` because it starts with `R`.
        if (path.isAbsolute(entry) || /^[A-Za-z]:\//.test(p)) {
            const r = path.relative(registryRoot, entry).replace(/\\/g, '/');
            if (r === '..' || r.startsWith('../') || path.isAbsolute(r) || /^[A-Za-z]:\//.test(r)) { warn(entry, 'outside ' + registryRoot); continue; }
            p = r;
        }
        if (p.includes('..')) { warn(entry, 'outside ' + registryRoot); continue; }
        const head = p.split('/')[0];
        if (!head) { add(null); continue; }
        try {
            if (fs.statSync(path.join(registryRoot, head)).isDirectory()) add(head);
            else add(null);
        } catch (e) {
            warn(entry, 'not found');
            add(null);
        }
    }
    return out;
}

// Which preset a repository already looks like, so the question at Start can be
// "this one?" rather than "which of these?". Counting directories that exist
// rather than files in them: an empty `99-archive` still says which shape the
// author had in mind.
function detect(root) {
    const has = (rel) => {
        try {
            return fs.statSync(path.join(root, rel)).isDirectory();
        } catch (e) {
            return false;
        }
    };
    if (has('docs/90-agent')) return 'audience';
    let phased = 0;
    for (const b of PRESETS.phased.buckets) if (has(b.path)) phased++;
    if (phased >= 3) return 'phased';
    if (has('docs')) return 'flat';
    return null;
}


// --- what a document says about itself --------------------------------------

// A role is the project's filing decision: everything under `docs/plans/` is a
// plan. A **contract** is the document's own, declared in its frontmatter, and it
// is the stronger of the two because it is per-file and a human wrote it on
// purpose.
//
//   status: current | design-intent | superseded-by <path> | archived | generated
//   last_verified: YYYY-MM-DD
//   source_of_truth: <path>[, <path>...]   or   generated-by <script>
//
// Taken from a real repository of 121 documents where all three appear on every
// single one, and where the reason is written down: documentation rots because
// nothing forces it to stay true, so the cheap place to spend is the gate at
// which a document is created, not the audit three months later. That project
// measured the alternative — 62 contradictions found, four closed in a quarter.
//
// Every key is optional and a project that has declared none is not broken. It
// gets the weaker inference instead: a modification date, which says somebody
// touched the file rather than that somebody read it and it was true.
//
// The three that matter, and why:
//
//   `last_verified` is a claim; git mtime is a side effect. A whitespace fix
//   moves mtime and verifies nothing, and that is not a rare case — it is most
//   commits. When a document declares the date, use it.
//
//   `status: design-intent` is the missing word. A page describing what a system
//   is *meant* to become is not drifting when the code does not match it; it is
//   doing its job. Without somewhere to say that, the roadmap gets written into
//   an architecture page and then read as a description of what exists.
//
//   `source_of_truth` does two things, told apart by what the entry names, and
//   it is a comma list because a page usually has more than one subject. An
//   entry naming **code** is the page declaring what it is about — often the
//   only place it says so, since a page that shows its scripts in fenced blocks
//   names them nowhere a link or a code span can be read. An entry naming
//   **another document** settles a pair: two pages describing one file is only
//   a defect when neither of them defers to the other. Nothing collides, because
//   a page cannot defer to a `.js` and cannot take a `.md` as a code subject.

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?(?:\n|$)/;

// Enough of a YAML reader for `key: value`, which is all a frontmatter block is.
// A real parser would be a dependency, and this plugin has none.
function frontmatter(text) {
    const m = FRONTMATTER.exec(String(text || ''));
    if (!m) return null;
    const out = {};
    let parent = null;
    for (const line of m[1].split(/\r?\n/)) {
        const kv = /^([A-Za-z][\w-]*)\s*:\s*(.*)$/.exec(line);
        if (kv) {
            const key = kv[1].toLowerCase();
            const value = kv[2].trim().replace(/^["']|["']$/g, '');
            out[key] = value;
            // A top-level key with nothing after the colon is a parent whose
            // fields sit indented on the lines under it — `metadata:` for the
            // memory frontmatter this exists to read. Any other top-level
            // line, blank value or not, closes it.
            parent = value === '' ? key : null;
            continue;
        }
        const nested = parent && /^\s+([A-Za-z][\w-]*)\s*:\s*(.*)$/.exec(line);
        if (nested) {
            out[parent + '.' + nested[1].toLowerCase()] = nested[2].trim().replace(/^["']|["']$/g, '');
        }
    }
    return out;
}

// Four kinds, because four is what the checks actually branch on. The words
// people write are more varied than that and the variety carries no information
// a checker can use — `定案` and `current` are the same instruction.
//
// Unrecognised is `current`, deliberately. A status nobody here knows is far more
// likely to be a synonym for "this is live" than a licence to stop checking, and
// being wrong towards checking is the safe direction.
const STATUS_KINDS = [
    [/^(design[- ]?intent|draft|草稿|planned|proposed|wip)/i, 'intent'],
    [/^(archived?|superseded|deprecated|historical|obsolete|retired|merged[- ]into|replaced)/i, 'retired'],
    [/^(generated|generated[- ]by)/i, 'generated'],
];

function statusKind(status) {
    const s = String(status || '').trim();
    if (!s) return null;
    for (const [re, kind] of STATUS_KINDS) if (re.test(s)) return kind;
    return 'current';
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

function verifiedAt(value) {
    const m = ISO_DATE.exec(String(value || '').trim());
    if (!m) return null;
    const at = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    return Number.isFinite(at) ? at : null;
}

// Never throws and never guesses. A document with no frontmatter returns
// `declared: false` and every field null, which is the "infer it" path.
function contractOf(text) {
    const fm = frontmatter(text);
    if (!fm) return { declared: false, status: null, kind: null, verified: null, source: null };
    const status = fm.status || null;
    return {
        declared: Boolean(fm.status || fm.last_verified || fm.source_of_truth),
        status,
        kind: statusKind(status),
        verified: verifiedAt(fm.last_verified),
        source: fm.source_of_truth || null,
    };
}

// Every `source_of_truth` entry across `files` (markdown, relative paths),
// collected into which pages name it — the reverse of reading one page's own
// contract. `generated-by` is stripped the same way `declaredPaths` in
// scripts/docs-audit.js strips it: a promise about who writes the file, not a
// claim about what the page describes.
function sourcesOf(root, files) {
    const out = {};
    for (const rel of files) {
        let text;
        try {
            text = fs.readFileSync(path.join(root, rel), 'utf8');
        } catch (e) {
            continue;
        }
        const c = contractOf(text);
        if (!c.source) continue;
        for (const entry of c.source.split(',')) {
            const trimmed = entry.trim();
            // `generated-by <script>` names the page's own generator, not
            // something the page is claiming to describe — the opposite
            // direction from a plain `source_of_truth` entry, so it names no
            // source here at all.
            if (/^generated-by\s+/i.test(trimmed)) continue;
            const s = trimmed.replace(/\\/g, '/');
            if (!s) continue;
            if (!out[s]) out[s] = [];
            if (!out[s].includes(rel)) out[s].push(rel);
        }
    }
    for (const key of Object.keys(out)) out[key].sort();
    return out;
}

// A decision marked `binding: true` changes how code is written from then on;
// one that only explains why something was done is not. At most seven stand at
// once, so the map can list every one; a replaced one carries `superseded_by`
// and stops counting. docs/plans/2026-09-26-station-redesign-design.md §9.
const BINDING_CAP = 7;
function isBinding(text) {
    const fm = frontmatter(text);
    return Boolean(fm) && String(fm.binding || '').trim() === 'true' && !fm.superseded_by;
}
// Every decision-role page under `files` (relative paths) that is binding now.
function bindingOf(root, tree, files) {
    return files.filter((rel) => roleOf(tree, rel) === 'decision').filter((rel) => {
        try {
            return isBinding(fs.readFileSync(path.join(root, rel), 'utf8'));
        } catch (e) {
            return false;
        }
    }).sort();
}

// Whether this document is claiming to describe the system as it is right now.
// Only those can drift: intent has not happened yet, retired is not claiming
// anything, and generated is rewritten by a script rather than maintained.
const claimsCurrent = (c) => !c || !c.declared || c.kind === null || c.kind === 'current';

// A source_of_truth naming a generator is a promise that nobody edits the file
// by hand, which makes its age meaningless.
const isGenerated = (c) => Boolean(c && (c.kind === 'generated' || /generated[- ]by/i.test(c.source || '')));

// The root files above, told apart from every other reference page. They point
// at what they link to rather than describing it — a `TODO.md` bullet names the
// file it is short of, and a `README.md` row names the directory it is sending
// somebody to. That is still worth checking for drift, which is why `roleOf`
// calls them reference; it is not worth reading one against another page, which
// is what the pairs pool uses this for.
const isSignpost = (rel) => {
    const p = String(rel || '').replace(/\\/g, '/').replace(/^\.\//, '');
    return Boolean(p) && !p.includes('/') && ROOT_REFERENCE.includes(p);
};

module.exports = {
    PRESETS, STATE_DIR, read, write, normalise, roleOf, bucketOf, unfiledOf, unfiledCount, detect, frontmatter, projectRootsFor, warnOnce, bucketFor,
    contractOf, statusKind, verifiedAt, claimsCurrent, isGenerated, isSignpost,
    BINDING_CAP, isBinding, bindingOf, sourcesOf,
};
