'use strict';

// The project's map, generated rather than written.
//
// Every stage before this existed started from the files the task named and
// inferred the rest, which works on a project built last week and fails on one
// stitched together from two systems. The thing that was missing is not a
// summary of the codebase — it is the project's own navigation, read: what the
// signpost file points at, and which of the documents are claiming to describe
// what exists as against what is meant to exist.
//
// It is generated because a hand-written map is the exact failure the
// documentation sweep exists to catch, and it is a file because a subagent
// should be handed a path rather than a paste.

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const docs = require('./docs.js');
const report = require('./report.js');
const requires = require('./requires.js');
const { readText } = require('./json.js');
const { trackedFiles } = require('./tracked.js');

// A nav table longer than this is not being read as a table. The count of what
// was dropped is still printed — a silent cap reads as "that is all there is".
const MAX_NAV = 24;
const MAX_WIDTH = 160;
// Per status bucket. Same reasoning; the total is printed either way.
const MAX_PAGES = 30;

// In the order Claude Code itself prefers them.
const SIGNPOSTS = ['CLAUDE.md', 'AGENTS.md', 'README.md'];

// The map is a standalone file, read on its own — `hooks/brief.js` hands its
// path to a subagent, which has nothing else. A `<plugin>` placeholder is
// defined in the injected block and nowhere here, so a command carrying one
// is a command nobody can paste. Forward slashes, because on Windows the raw
// form makes a pasted command half backslash and half slash.
//
// `render.js` imports this constant rather than keeping a copy. The other way
// round costs the edge: this file loads three modules and `render.js` brings
// five more — context, overlap, registry, stages and itself — none of which
// building a map needs. A third file holding one line is worse again.
//
// Callers take it from here, so there is one definition to change.
const PLUGIN_ROOT = path.join(__dirname, '..').replace(/\\/g, '/');

// The first markdown table of at least three rows. Extracted here because
// orient.js wants the same thing for a different reason, and two copies of one
// extractor is two answers to "what is this project's map".
function firstTable(lines, maxRows, maxWidth) {
    const start = lines.findIndex((l) => /^\s*\|.*\|\s*$/.test(l));
    if (start === -1) return [];
    const out = [];
    for (let i = start; i < lines.length && out.length < maxRows; i++) {
        if (!/^\s*\|/.test(lines[i])) break;
        out.push(lines[i]);
    }
    // A one-row table is a formatting accident, not a map.
    if (out.length < 3) return [];
    return out.map((l) => l.slice(0, maxWidth));
}

// Two patterns, because they answer different questions and conflating them
// counts a continuation line as a directory. Measured 2026-08-29 across 185
// README.md and CLAUDE.md files — every project under one workspace plus 36
// third-party plugins: 43 carry a tree, every one drawn with these characters,
// and not one written as a bullet list.
//
// MEMBER decides whether a line belongs to the block; a bare `│` holding a
// subtree open is part of the tree. ROW decides whether it is an entry worth
// counting, and — this is the part that took running it to find — where the
// block starts.
//
// Counting with MEMBER reported 45 trees where counting with ROW reports 43, and
// would have called every `│   ` line a directory with no responsibility. Worse,
// *seeking* with MEMBER found the wrong block entirely in three of 43 real files:
//
//   MeetPM/README.md:93     summary.json├─ push.mjs ──POST /meetings──▶ ...
//   XiaoMi.../README.md:124     ├─ Step 1: 待派工服務單處理 (已關閉)
//   esp32s3.../docs/README.md:368  ├─ XH711 Sensor Configuration
//
// All three draw a flow diagram with a single dash, above a real directory tree
// at :109, :222 and :459. Seeking MEMBER lands in the diagram, the block ends
// with too few rows, and the file is abandoned. Seeking ROW — two dashes, which
// is what a directory tree uses and a flow diagram does not — returns all 43.
const MEMBER = /[├└│]/;
const ROW = /[├└]──/;

// Three is the floor for the same reason `firstTable` uses three: one or two
// lines is a fragment of a diagram, not a map of a project.
const MIN_ROWS = 3;

// Rows of tree carried into the map. Deliberately not MAX_NAV, which is 24 and
// sized for the rows of a navigation table: measured over the same 43 trees the
// row count is 16 at the median, 30 at the third quartile, 48 at the ninetieth
// and 87 at the largest, so 24 would silently cut 13 of 43. Fifty cuts two, and
// nothing between fifty and eighty-seven buys a third. Fifty rows is roughly
// three kilobytes on a map that is two, which is the trade this whole design is:
// three kilobytes read once against a quarter of a million tokens of reading
// files to guess the same thing.
const MAX_TREE = 50;

// And a backstop on what actually gets printed, because `MAX_TREE` counts rows
// and a `│` holding a subtree open is not one. Fifty rows drew 66 lines on the
// worst of 51 real trees — Trovara, a ratio of 1.32, where the median is 1.00 —
// so a hundred bites none of them. Without it the block is bounded only by how
// many continuation lines somebody's tree happens to carry, which is no bound.
const MAX_TREE_LINES = 100;

// Which file, then which heading, then the block — and none of the three reads
// the heading's words. A keyword list of "Structure", "Directory", "Layout" would
// have missed 23 Chinese headings and 9 English ones that are ordinary sentences
// ("What lives where", "Files it writes"). Structure does not care what language
// the project is written in, which is the whole reason to use it.
function layoutBlock(root, declared, opts) {
    const want = (declared && declared.layout) || {};
    const candidates = want.file ? [want.file] : SIGNPOSTS;

    for (const name of candidates) {
        const text = readText(path.join(root, name));
        if (text === null) continue;
        const lines = text.split(/\r?\n/).map((l) => l.replace(/\s+$/, ''));

        let first = -1;
        if (want.heading) {
            // Declared: the first box line after that heading, and no other.
            const at = lines.findIndex((l) => /^#{1,6}\s/.test(l)
                && l.replace(/^#{1,6}\s*/, '').trim() === want.heading);
            if (at === -1) continue;
            for (let i = at + 1; i < lines.length; i++) {
                if (/^#{1,6}\s/.test(lines[i])) break;
                if (ROW.test(lines[i])) { first = i; break; }
            }
        } else {
            first = lines.findIndex((l) => ROW.test(l));
        }
        if (first === -1) continue;

        // Contiguous from there. A gap of more than two non-member lines ends the
        // block, which is what separates a project's one tree from the second and
        // third diagrams further down the page. Measured over the 43: the largest
        // gap inside a tree is 0 in forty of them and 2 in three, and none has a
        // gap above 2 — so this threshold cuts nothing short in the whole sample.
        //
        // `total` keeps counting past the cap so the map can say what it left
        // out. A truncation nobody is told about is the failure `MAX_PAGES`
        // already avoids with its "... and N more".
        const out = [];
        let rows = 0;
        let total = 0;
        let gap = 0;
        for (let i = first; i < lines.length; i++) {
            if (/^#{1,6}\s/.test(lines[i])) break;
            if (/^\s*```/.test(lines[i])) break;
            const isRow = ROW.test(lines[i]);
            const room = (opts && opts.uncapped) || (rows < MAX_TREE && out.length < MAX_TREE_LINES);
            if (MEMBER.test(lines[i])) {
                gap = 0;
                if (isRow) total += 1;
                if (room) { if (isRow) rows += 1; out.push(lines[i]); }
                continue;
            }
            if (++gap > 2) break;
            if (room) out.push(lines[i]);
        }
        while (out.length && !MEMBER.test(out[out.length - 1])) out.pop();
        if (total < MIN_ROWS) continue;

        let heading = want.heading || '';
        if (!heading) {
            for (let i = first - 1; i >= 0; i--) {
                if (/^#{1,6}\s/.test(lines[i])) { heading = lines[i].replace(/^#{1,6}\s*/, '').trim(); break; }
            }
        }

        // A row with a path and nothing after it. 163 of 1,000 rows measured were
        // like this, spread across 31 of the 43 trees — partly described is the
        // normal state, so this counts rather than refuses. ROW rather than
        // MEMBER: a `│` holding a subtree open has no path and is not a row that
        // could have been filled in.
        let unfilled = 0;
        for (const l of out) {
            if (!ROW.test(l)) continue;
            const after = l.replace(/^.*[├└]──\s*/, '');
            if (after.trim().split(/\s+/).length < 2) unfilled += 1;
        }

        return {
            file: name,
            heading,
            lines: out.map((l) => l.slice(0, MAX_WIDTH)),
            rows,
            total,
            unfilled,
        };
    }
    return null;
}

function signpost(root) {
    for (const name of SIGNPOSTS) {
        const text = readText(path.join(root, name));
        if (text === null) continue;
        const lines = text.split(/\r?\n/).map((l) => l.replace(/\s+$/, ''));
        const shown = firstTable(lines, MAX_NAV, MAX_WIDTH);
        // The count of what was dropped is still printed, the promise
        // `lib/map.js:22-23` makes and `firstTable()` alone cannot keep: it is
        // capped at MAX_NAV and never told how much more there was. Uncapped
        // only when the cap was actually hit — the ordinary case, a table
        // inside MAX_NAV rows, costs nothing extra.
        const full = shown.length === MAX_NAV ? firstTable(lines, Infinity, MAX_WIDTH) : shown;
        return { name, lines: shown, dropped: full.length - shown.length };
    }
    return null;
}

// Every markdown file under the root, repo-relative, forward-slashed — the same
// list docs-check and docs-audit read. Three tools counting three different
// numbers is how an abandoned worktree ended up filed as this project's intent:
// the map said 75 documents where docs-check said 30, and six of the difference
// were sitting under `.claude/worktrees/` being read as design intent.
//
// The walk this replaced was here so that a project which is not a repository
// still gets a map. `trackedFiles` is git first and a walk second, so that reason
// is still met — and met better, because its walk skips every dot-directory
// rather than a fixed list of nine names.
function markdownUnder(root) {
    const found = trackedFiles(root);
    if (!found) return [];
    return found.files.filter((rel) => /\.md$/i.test(rel)).sort();
}

function pagesByStatus(root) {
    const out = { current: [], intent: [], retired: [], generated: [], undeclared: [] };
    const tree = docs.read(root).tree;
    for (const rel of markdownUnder(root)) {
        const text = readText(path.join(root, rel));
        if (text === null) continue;
        // The front door is not a page in a tree, and `undeclared` reads as an
        // invitation to sign one — which for these two the project has already
        // ruled out: GitHub renders a frontmatter block on a README as a stray
        // table at the top of it, and `scripts/todo-check.js` re-verifies
        // TODO.md in full on every run, so a `last_verified` there is a date
        // somebody must remember to bump standing in for a check that already
        // runs. `scripts/docs-audit.js` has excluded them since it learned the
        // word; this did not, and the difference was age rather than intent —
        // `pagesByStatus` predates `isSignpost`. One word, two behaviours, is
        // the defect naming them apart was meant to close.
        //
        // Counted, not dropped: `documents:` is these buckets added up, so a
        // `continue` here would quietly subtract two from a line that claims to
        // be every markdown file. `roleOf` already grades a signpost
        // `reference`, and `current` is the bucket that is counted but never listed.
        if (docs.isSignpost(rel)) {
            out.current.push(rel);
            continue;
        }
        // An archive is retired by where it sits, not by what its frontmatter
        // still says. Archiving is a move rather than an edit, so on 2026-09-11
        // twenty-four pages under `docs/archive/` still read `current` or
        // `design-intent` — and the four of the second kind were listed as
        // planned, not built, the section survey is told to read first.
        if (docs.roleOf(tree, rel) === 'archive') {
            out.retired.push(rel);
            continue;
        }
        // Raw data is not a page anyone declares a contract on
        // (docs/90-agent/plans/2026-09-30-init-design.md §2a): counted as
        // current, the bucket counted and never listed.
        if (docs.roleOf(tree, rel) === 'data') {
            out.current.push(rel);
            continue;
        }
        const contract = docs.contractOf(text);
        // A fixture is a test's own input and carries no contract by design —
        // `docs-check` skips its symbols and its scaffold's paths for the same
        // reason — so a bare one is not undeclared. `current` is the bucket
        // counted but never listed, which is where a page making no claim goes.
        // A todo entry carries its own frontmatter and no status, for the same reason.
        if (!contract.declared && ['fixture', 'todo'].includes(docs.roleOf(tree, rel))) {
            out.current.push(rel);
            continue;
        }
        if (!contract.declared) {
            out.undeclared.push(rel);
            continue;
        }
        if (docs.isGenerated(contract)) out.generated.push(rel);
        else if (contract.kind === 'intent') out.intent.push(rel);
        else if (contract.kind === 'retired') out.retired.push(rel);
        else out.current.push(rel);
    }
    return out;
}

// A capped list plus an honest tail. Never a silent truncation.
function listing(items) {
    const shown = items.slice(0, MAX_PAGES).map((i) => '  ' + i);
    if (items.length > MAX_PAGES) shown.push('  ... and ' + (items.length - MAX_PAGES) + ' more, not listed');
    return shown;
}

// The first path segment, or `.` for a file with no slash — `TODO.md` and
// `lib/map.js` both reach here, and a file with no slash has no directory to
// cross into.
function topDir(rel) {
    const i = rel.indexOf('/');
    return i === -1 ? '.' : rel.slice(0, i);
}

// The longest files by line count — where a reader's time goes, which
// "most required" does not say. A file holding a NUL byte is binary.
function largest(root, files, n = 5) {
    const rows = [];
    for (const rel of files) {
        const text = readText(path.join(root, rel));
        if (text === null || text.includes('\0')) continue;
        rows.push([rel, text.split('\n').length - 1]);
    }
    return rows
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, n)
        .map(([rel, lines]) => rel + ' — ' + lines + ' lines');
}

// Who points at what, and where those edges cross a top-level directory —
// the one question the tree above answers with a location and never with a
// reason. Built from `requires.js`'s edges rather than from the tree, because
// a file's place in the tree says nothing about who reaches into it.
function orientation(root) {
    const found = trackedFiles(root);
    if (!found) return [];
    const edges = requires.requireGraph(root, found.files);
    if (!edges.length) return [];

    const counts = new Map();
    for (const e of edges) counts.set(e.to, (counts.get(e.to) || 0) + 1);
    const top = [...counts.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 5)
        .map(([file, n]) => file + ' — required by ' + n);

    const dirs = new Map();
    for (const e of edges) {
        const a = topDir(e.from);
        const b = topDir(e.to);
        if (a === b) continue;
        const key = a + ' -> ' + b;
        dirs.set(key, (dirs.get(key) || 0) + 1);
    }
    const crossing = [...dirs.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([key, n]) => key + '  ' + n);

    // Leaves first: a file many others require is read before the ones that
    // build on it. Test helpers such as tests/tmp.js are required too; they
    // are left out because a test file is not something to read first.
    const order = [...counts.entries()]
        .filter(([file]) => !file.startsWith('tests/'))
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([file, n], i) => (i + 1) + '. ' + file + '  (required by ' + n + ')');

    const loops = requires.cycles(edges).map((group) => group.join(' <-> '));
    const cyclesBlock = loops.length ? report.section('import cycles:', loops) : ['', 'import cycles: none'];

    return [
        ...report.section('most required:', top),
        ...report.section('largest:', largest(root, found.files)),
        ...report.section('directories:', crossing),
        ...report.section('reading order — most required first:', order),
        ...cyclesBlock,
    ];
}

// The map is written only at land, so it must say which commit it describes.
function headHash(root) {
    try {
        const out = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: root, windowsHide: true, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
        return out || 'unknown';
    } catch { return 'unknown'; }
}

// How far the map is behind the repository. The map names the commit it
// describes (`generated at HEAD <short hash>`); past MAP_BEHIND_MAX commits
// since, survey rebuilds it instead of reading a stale one with confidence.
const MAP_BEHIND_MAX = 10;
const LISTED = 5;

function mapBehind(root) {
    let text;
    try { text = fs.readFileSync(path.join(root, '.fankeel', 'map.md'), 'utf8'); } catch { return null; }
    const m = /^generated at HEAD ([0-9a-f]{4,40})\s*$/m.exec(text);
    if (!m) return null;
    let out;
    try {
        out = execFileSync('git', ['log', '--oneline', '--no-decorate', m[1] + '..HEAD'], { cwd: root, windowsHide: true, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    } catch { return null; }
    const log = out ? out.split(/\r?\n/) : [];
    return { hash: m[1], count: log.length, log };
}

function mapBehindLines(root) {
    const b = mapBehind(root);
    if (!b || b.count === 0) return [];
    const lines = ['map: generated at HEAD ' + b.hash + ', ' + b.count + ' commit' + (b.count === 1 ? '' : 's') + ' behind HEAD'];
    for (const l of b.log.slice(0, LISTED)) lines.push('  ' + l);
    if (b.count > LISTED) lines.push('  ... and ' + (b.count - LISTED) + ' more');
    if (b.count > MAP_BEHIND_MAX) lines.push('map: more than ' + MAP_BEHIND_MAX + ' behind — survey rebuilds it');
    return lines;
}

function buildMap(root) {
    const lines = [
        '---',
        'status: generated',
        'source_of_truth: generated-by scripts/map.js',
        '---',
        '',
        '# ' + path.basename(path.resolve(root)) + ' — map',
        '',
        'Generated. Do not edit; re-run `node scripts/map.js` instead.',
        'generated at HEAD ' + headHash(root),
        '',
    ];

    const sign = signpost(root);
    if (!sign) {
        lines.push('read first: nothing — no CLAUDE.md, AGENTS.md or README.md at the root.');
    } else if (!sign.lines.length) {
        lines.push('read first: ' + sign.name + ' — no navigation table in it.');
    } else {
        lines.push('read first: ' + sign.name);
        lines.push('');
        for (const l of sign.lines) lines.push(l);
        if (sign.dropped) lines.push('  ... and ' + sign.dropped + ' more, not listed');
    }

    // `read` returns { tree, error } rather than the tree, and both halves are
    // worth saying. A docs.json that does not parse is the kind of fact a map
    // exists to carry: it reads as "nothing declared" everywhere else, so the
    // project looks unfiled rather than broken.
    let declared = { tree: null, error: null };
    try {
        declared = docs.read(root) || declared;
    } catch (e) { /* a project with no declaration is the normal case */ }
    lines.push('');
    if (declared.error) {
        lines.push('filing: ' + declared.error);
    } else if (!declared.tree || !declared.tree.buckets.length) {
        lines.push('filing: nothing declared. `.fankeel/docs.json` would say which directory holds what.');
    } else {
        lines.push('filing: index: ' + declared.tree.index);
        for (const b of declared.tree.buckets) lines.push('  ' + b.path + ' — ' + b.role + (b.role === 'data' ? ' (raw data, not documents)' : ''));
    }

    // What each directory is for — the one question orient, the scanner and the
    // status buckets all leave unanswered, and the reason a session reads files
    // until it can guess.
    const layout = layoutBlock(root, declared.tree);
    lines.push('');
    if (!layout) {
        // A declaration narrows the search to one file, so the signposts are the
        // wrong thing to name when it comes back empty: a project whose README
        // holds a good tree and whose docs.json misspells the filename would be
        // told no tree was found in three files none of which were opened. A
        // confident sentence pointing the wrong way is what this section exists
        // to prevent, so it must not be how this section fails.
        const want = (declared.tree && declared.tree.layout) || null;
        if (want && want.file) {
            lines.push('no directory tree in ' + want.file
                + (want.heading ? ' under ' + want.heading : '')
                + ', which .fankeel/docs.json names. Nothing else was searched.');
        } else if (want && want.heading) {
            lines.push('no directory tree under ' + want.heading
                + ', the heading .fankeel/docs.json names, in ' + SIGNPOSTS.join(', ') + '.');
        } else {
            lines.push('no directory tree found in ' + SIGNPOSTS.join(', ') + '.');
        }
        lines.push('  `node ' + PLUGIN_ROOT + '/scripts/layout.js` prints a skeleton to fill in.');
    } else {
        lines.push('tree — ' + layout.total + ' rows from ' + layout.file
            + ', under ' + (layout.heading || 'no heading')
            + (layout.rows < layout.total ? ', ' + layout.rows + ' shown' : '')
            + (layout.unfilled ? ', ' + layout.unfilled + ' with no responsibility' : ''));
        for (const l of layout.lines) lines.push('  ' + l);
    }

    const orient = orientation(root);
    if (orient.length) {
        lines.push('');
        lines.push('orientation:');
        for (const l of orient) lines.push(l);
    }

    const by = pagesByStatus(root);
    const total = Object.keys(by).reduce((n, k) => n + by[k].length, 0);
    // Every status counted, so the figures add up to the line's own total and a
    // page's status is never inferred from which list it failed to appear in.
    const counts = [['current', by.current], ['planned', by.intent], ['retired', by.retired],
        ['generated', by.generated], ['undeclared', by.undeclared]]
        .filter(([, list]) => list.length)
        .map(([word, list]) => list.length + ' ' + word);
    lines.push('');
    lines.push('documents: ' + total + ' markdown files' + (counts.length ? ' — ' + counts.join(', ') : ''));

    // An archive bucket is retired whole, so it is one line rather than a page a
    // line — which is also what stops `MAX_PAGES` cutting the section: on
    // 2026-09-11 it held 59 pages and showed 30. A retired page outside every
    // archive bucket is still named.
    const tree = declared.tree;
    const archives = tree ? tree.buckets.filter((b) => b.role === 'archive').map((b) => b.path) : [];
    const whole = new Map();
    const loose = [];
    for (const rel of by.retired) {
        const bucket = docs.roleOf(tree, rel) === 'archive'
            ? archives.filter((p) => rel.startsWith(p + '/')).sort((a, b) => b.length - a.length)[0]
            : undefined;
        if (bucket) whole.set(bucket, (whole.get(bucket) || 0) + 1);
        else loose.push(rel);
    }

    // True only when no list below is cut and nothing counted goes unlisted:
    // `generated` is counted above and never named, so it rules the sentence
    // out as surely as a cut list does.
    const cut = [by.intent, loose, by.undeclared].some((list) => list.length > MAX_PAGES);
    if (!cut && !by.generated.length) lines.push('a page named nowhere below is current.');

    // The section nothing else in this plugin produces, and the reason the map
    // exists: a page describing what the system is meant to become, read as
    // intent rather than as a description that has drifted.
    if (by.intent.length) {
        lines.push('');
        lines.push('planned, not built — ' + by.intent.length + ':');
        for (const l of listing(by.intent)) lines.push(l);
    }
    // The decisions that change how code is written now. Read at design's step
    // 5 with the rest of this file; never injected into any block.
    const binding = docs.bindingOf(root, tree, markdownUnder(root));
    if (binding.length) {
        lines.push('');
        lines.push('binding decisions — ' + binding.length + ':');
        for (const l of listing(binding)) lines.push(l);
    }
    if (by.retired.length) {
        lines.push('');
        lines.push('retired, do not follow — ' + by.retired.length + ':');
        for (const [bucket, n] of whole) lines.push('  ' + bucket + ' — ' + n + ', the whole archive bucket');
        for (const l of listing(loose)) lines.push(l);
    }
    if (by.undeclared.length) {
        lines.push('');
        lines.push('undeclared — ' + by.undeclared.length + ', dated by git rather than by anyone reading them:');
        for (const l of listing(by.undeclared)) lines.push(l);
    }

    lines.push('');
    return lines.join('\n');
}

module.exports = { firstTable, signpost, layoutBlock, pagesByStatus, markdownUnder, buildMap, headHash, largest, mapBehind, mapBehindLines, MAP_BEHIND_MAX, PLUGIN_ROOT };
