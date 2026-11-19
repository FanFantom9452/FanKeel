#!/usr/bin/env node
'use strict';

// What already exists in this repository, worked out on the spot.
//
// The survey stage used to carry a rule saying "search for something that
// already does this before you build it". That is the kind of instruction that
// gets agreed with and skipped, which is the whole reason components get built
// twice. This produces an artifact instead: run it, and the stage rule requires
// quoting what came back.
//
// Nothing is stored. A written index is a file that disagrees with the code
// three months later, and a stale index is worse than none — it is read with
// confidence. This walks the working tree on every run, so it cannot go out of
// date.
//
// The file list comes from `git ls-files --cached --others --exclude-standard`,
// which is how node_modules, build output and everything else already excluded
// stays excluded without a second ignore list to maintain. Not tracked files
// only: a file written this session and never committed is in the list, because
// a scanner blind to the work in progress is the confident wrong answer this
// plugin exists to prevent. `lib/tracked.js` carries the case that proved it.

const fs = require('node:fs');
const path = require('node:path');

const { trackedFiles, MAX_WALK_FILES, SKIP_EXT } = require('../lib/tracked.js');
const { human, plural, section } = require('../lib/report.js');
const { resolveRoot, readSession, claimsOf } = require('../lib/registry.js');
const { dirFor } = require('../lib/handoff.js');
const ledger = require('../lib/ledger.js');
const docsTree = require('../lib/docs.js');
const { execFileSync } = require('node:child_process');
const { mapBehind, mapBehindLines, MAP_BEHIND_MAX } = require('../lib/map.js');
const { considerationsProblem } = require('../lib/considerations.js');
const { requireGraph, affected: affectedBy } = require('../lib/requires.js');

// The default, not the law. `--max N` and `--all` move it, because a report that
// silently stops at 25 answers a different question than the one that was asked —
// and on a large repository the tail it cuts is where the answer usually is.
const DEFAULT_MAX = 25;
const MAX_FILE_BYTES = 512 * 1024;

// The roles a default scan leaves out: the four whose pages record a moment
// rather than the present, the same four `todo-check` refuses a link into.
// Measured 2026-09-23 over 74 surveys: archive 1.5% of the characters read,
// plans, decisions and reports 4.9% together. Each comes back by name.
const EXCLUDED_ROLES = ['archive', 'plan', 'decision', 'report'];

// The printed report's own ceiling. On 2026-09-23, 6 of 44 runs went past
// it, and every character printed stays in the context of whoever ran it.
// `--all` lifts it with the per-section cap.
const MAX_OUTPUT_CHARS = 8000;

function capOutput(text, limit) {
    if (text.length <= limit) return text;
    const cut = text.slice(0, limit);
    const at = cut.lastIndexOf('\n');
    const kept = at > 0 ? cut.slice(0, at) : cut;
    const n = (v) => v.toLocaleString('en-US');
    return kept + '\n\n... output cut at ' + n(kept.length) + ' of ' + n(text.length) + ' characters.'
        + ' Narrow it: --root <subdirectory>, or a more specific term; --all prints it whole.';
}

// One pattern per language, capturing the declared name. Deliberately shallow:
// the point is to notice that something with that name exists, not to parse the
// language. A missed declaration costs one line of a report; a parser costs a
// dependency and a maintenance burden.
//
// Adding a language is adding a row. Extension lists must stay disjoint, because
// the first row whose list contains the extension wins.
const JS_PATTERNS = [
    // The alternation, not `\s*\*?\s+`: that form needs whitespace after the
    // star and so misses every plain `function foo`.
    /^\s*(?:export\s+)?(?:async\s+)?function(?:\s*\*\s*|\s+)([A-Za-z_$][\w$]*)/,
    /^\s*(?:export\s+)?(?:abstract\s+)?class\s+([A-Za-z_$][\w$]*)/,
    /^\s*(?:export\s+)?(?:interface|type|enum)\s+([A-Za-z_$][\w$]*)/,
    /^\s*(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\(|function|[A-Za-z_$][\w$]*\s*=>)/,
    // `UPPER_SNAKE` only. The pattern above takes a const whose value is a
    // function, which leaves every module-level data constant invisible in a
    // language this scanner otherwise reads completely — `CLASSES` and
    // `LINE_MAX` in this repository both scanned as nothing matched, which in a
    // tool that reports a miss as a finding is a wrong answer and not a thin one.
    //
    // Not every `const`: the filter narrows by naming case, not by scope,
    // because nothing line-based can see scope. A `const LOCAL_MAX = 5` inside
    // a function is reported, and that is accepted rather than overlooked — a
    // name shouted in capitals is a constant a reader plausibly came looking
    // for, and the noise the narrowing was for is the ordinary lowercase
    // local. A module-level data constant in camelCase still stays invisible,
    // and that is the price of the line above.
    /^\s*(?:export\s+)?const\s+([A-Z][A-Z0-9_]*)\s*=/,
];

const DECLARATIONS = [
    // `.vue` and `.svelte` are here for their script block. The component itself
    // is the file, so the filename section is what actually finds it.
    { ext: ['.js', '.mjs', '.cjs', '.ts', '.mts', '.cts', '.tsx', '.jsx', '.vue', '.svelte'], patterns: JS_PATTERNS },
    { ext: ['.ps1', '.psm1'], patterns: [/^\s*function\s+([A-Za-z_][\w-]*)/i] },
    { ext: ['.py'], patterns: [
        /^\s*def\s+([A-Za-z_]\w*)/,
        /^\s*class\s+([A-Za-z_]\w*)/,
    ] },
    { ext: ['.sh', '.bash'], patterns: [
        /^\s*(?:function\s+)?([A-Za-z_]\w*)\s*\(\)\s*\{/,
    ] },
    { ext: ['.go'], patterns: [
        // The optional group is the receiver, so methods are found by their own
        // name rather than by the type they hang off.
        /^\s*func\s+(?:\([^)]*\)\s*)?([A-Za-z_]\w*)/,
        /^\s*type\s+([A-Za-z_]\w*)/,
    ] },
    { ext: ['.rs'], patterns: [
        /^\s*(?:pub(?:\([^)]*\))?\s+)?(?:async\s+)?(?:unsafe\s+)?fn\s+([A-Za-z_]\w*)/,
        /^\s*(?:pub(?:\([^)]*\))?\s+)?(?:struct|enum|trait|type|union)\s+([A-Za-z_]\w*)/,
    ] },
    { ext: ['.cs', '.java', '.kt', '.swift'], patterns: [
        /^\s*(?:[\w@]+\s+)*?(?:class|interface|enum|record|struct|protocol|object)\s+([A-Za-z_]\w*)/,
        // A visibility keyword is required for methods. Without one this matches
        // every `if (`, `for (` and bare call in the file.
        /^\s*(?:public|private|protected|internal|open|override|fileprivate)\s+[\w<>\[\],.?\s]*?([A-Za-z_]\w*)\s*\(/,
        /^\s*(?:fun|func)\s+([A-Za-z_]\w*)/,
    ] },
    { ext: ['.rb'], patterns: [
        /^\s*def\s+(?:self\.)?([A-Za-z_]\w*[?!]?)/,
        /^\s*(?:class|module)\s+([A-Za-z_]\w*)/,
    ] },
    // Stylesheets earn a row because a duplicated button style is the same
    // failure as a duplicated component, and nothing else here would see it.
    { ext: ['.css', '.scss', '.sass', '.less'], patterns: [
        /^\s*\.([A-Za-z_-][\w-]*)/,
        /^\s*(--[A-Za-z][\w-]*)\s*:/,
        /^\s*@(?:mixin|function)\s+([\w-]+)/,
    ] },
    { ext: ['.md'], patterns: [/^(#{1,3})\s+(.+?)\s*$/] },
];

function declPatterns(file) {
    const ext = path.extname(file).toLowerCase();
    const hit = DECLARATIONS.find((d) => d.ext.includes(ext));
    return hit ? hit.patterns : null;
}

const isDoc = (file) => path.extname(file).toLowerCase() === '.md';

// git reports a nested repository as one entry and never descends into it, in
// either of two forms: a trailing slash when it is untracked, and a bare
// directory name when it is a submodule.
//
// One function because there were two, and they drifted: the scan skipped the
// stat for an entry carrying a declaration extension, the tree never did, and a
// submodule named `vendor.js` came out a file in the header and a repository in
// the tree below it.
//
// Asked only of entries that could be one. Statting all of them ran 3.3x slower
// on a 6,500-file repository, and spent it on the majority the scan never opens:
// an entry carrying a file extension that no declaration pattern claims is a
// file, and the stat only confirms it. What is left is the two shapes a subtree
// actually takes — extensionless, `sub`, or named like something the scan reads,
// `vendor.js` — and those are rare enough to pay for.
//
// The ones that are left are exactly the ones the read loop stats again for
// their size, so it is handed the answer through `sizes` rather than asking
// twice. Without that the survivors put the scan back over the budget on a
// repository that is mostly code.
function isSubtree(root, rel, sizes) {
    if (rel.endsWith('/')) return true;
    if (path.extname(rel) && !declPatterns(rel)) return false;
    let st;
    try {
        st = fs.statSync(path.join(root, rel));
    } catch (e) {
        // A stat that failed is not evidence of a directory — git lists an entry
        // the disk no longer has, and a staged file since deleted is the shipped
        // test's own case.
        return false;
    }
    if (st.isDirectory()) return true;
    if (sizes) sizes.set(rel, st.size);
    return false;
}


// Substring, case-insensitive, against the declared name and the path both. A
// looser match would fill the report with noise, and a report nobody finishes
// reading is a report nobody acts on.
function matches(terms, ...fields) {
    if (!terms.length) return true;
    const hay = fields.join(' ').toLowerCase();
    return terms.some((t) => hay.includes(t));
}

function scan(root, terms, opts) {
    // `null` from `trackedFiles` means nothing readable, and a root whose only
    // subtree could not be listed is nothing readable — every other caller wants
    // that answer and two of them are gates. This one wants to say *why*, so it
    // asks for the counts separately and rebuilds the empty result around them.
    //
    // Both counts, not just the one. A root of nothing but archives and images
    // is as empty in the return as a locked one, and rebuilding for only
    // `unlistable` left it reported as "nothing readable under that root — no
    // repository, and no files", over a directory that has files and says so.
    const stats = {};
    const tracked = trackedFiles(root, { stats }) || (stats.unlistable || stats.skippedExt
        ? { files: [], repos: [], walked: true, truncated: false, unlistable: stats.unlistable, skippedExt: stats.skippedExt }
        : null);
    if (tracked === null) return null;
    const { files: listed, repos, walked, truncated, unlistable, skippedExt } = tracked;

    // Retired pages are read as current when a search returns them beside the
    // live ones, and a plan, a decision or a report is the same mistake one
    // step earlier, so those four roles are out of the scan unless asked for.
    // Counted, never silently subtracted: the header says how many and where.
    // No docs.json means no tree, `roleOf` answers null, and nothing is dropped.
    const { tree } = docsTree.read(root);
    const include = new Set(opts && Array.isArray(opts.include) ? opts.include : []);
    if (opts && opts.archive) include.add('archive');
    const excluded = { count: 0, buckets: [], roles: {} };
    const entries = [];
    for (const entry of listed) {
        const rel = String(entry).replace(/\\/g, '/');
        const role = tree ? docsTree.roleOf(tree, rel) : null;
        if (role && EXCLUDED_ROLES.includes(role) && !include.has(role)) {
            excluded.count++;
            excluded.roles[role] = (excluded.roles[role] || 0) + 1;
            const bucket = tree.buckets.find((b) => b.role === role && rel.startsWith(b.path + '/'));
            if (bucket && !excluded.buckets.includes(bucket.path)) excluded.buckets.push(bucket.path);
            continue;
        }
        entries.push(entry);
    }

    // A nested repository has no extension, so it used to fall through to
    // `noPattern` — an entire unread repository counted as one file of an
    // unknown type, which is the exact understatement these counters were added
    // to remove.
    //
    // Split here rather than in the loop so the header, the name matches and the
    // read loop all agree on what is a file.
    const nested = [];
    const files = [];
    const sizes = new Map();
    for (const entry of entries) {
        if (isSubtree(root, entry, sizes)) nested.push(entry);
        else files.push(entry);
    }

    const decls = [];
    const docs = [];
    const named = files.filter((f) => terms.length && matches(terms, f));

    // Six ways the tree is never opened, every one of them silent until now. A
    // scan that skipped half the tree and a scan that genuinely found nothing
    // read the same, and the stage rule can only key on what the report says.
    //
    // `nested` and `unlistable` are subtrees rather than files, so they are
    // counted apart from the per-file kinds: a `sub/` entry inside `noPattern`
    // reported an unread repository as one file with an unknown extension.
    //
    // Two of them hold paths rather than a number, and it is the same two the
    // stage rule dispatches a reader over: a file with no pattern can be opened
    // by hand, and a nested repository can be surveyed on its own root. The
    // other four name nothing a reader could act on, so they stay counts.
    const skipped = {
        unreadable: 0,
        oversize: 0,
        noPattern: [],
        skipExt: skippedExt || 0,
        nested,
        unlistable: unlistable || 0,
    };

    for (const file of files) {
        const patterns = declPatterns(file);
        if (!patterns) { skipped.noPattern.push(file); continue; }
        const full = path.join(root, file);
        let text;
        try {
            // The split already stat'd every entry that reaches here, so the
            // size is asked for rather than taken again.
            const size = sizes.has(file) ? sizes.get(file) : fs.statSync(full).size;
            if (size > MAX_FILE_BYTES) { skipped.oversize++; continue; }
            text = fs.readFileSync(full, 'utf8');
        } catch (e) {
            skipped.unreadable++;
            continue;
        }
        const lines = text.split(/\r?\n/);
        for (let i = 0; i < lines.length; i++) {
            for (const re of patterns) {
                const m = re.exec(lines[i]);
                if (!m) continue;
                if (isDoc(file)) {
                    const heading = m[2];
                    if (matches(terms, heading, file)) {
                        docs.push({ file, line: i + 1, text: m[1] + ' ' + heading });
                    }
                } else if (matches(terms, m[1], file)) {
                    decls.push({
                        file,
                        line: i + 1,
                        text: lines[i].trim().slice(0, 100),
                        // Whether the declared name carries the term, or only the
                        // path it lives in. Both are worth reporting and only one
                        // is the answer to the question that was asked.
                        named: matches(terms, m[1]),
                    });
                }
                break;
            }
        }
    }

    // Name matches first. Everything in a file whose path matches still gets
    // listed — seeing what else lives in `share.py` is how a duplicate
    // implementation turns up — but path order alone put boilerplate above the
    // answer. Measured on a real repository searching for "share": 204
    // declarations, 62 of them matching on path only, and six `def upgrade():`
    // from migration files holding places in the first 25 while real API
    // functions sat below the cap.
    //
    // This does not fix the cap itself. 142 named matches still do not fit in
    // 25, and test functions rank alongside the implementation they test.
    //
    // Sort is stable, so file order survives inside each group.
    decls.sort((a, b) => (b.named ? 1 : 0) - (a.named ? 1 : 0));

    // `total` is the file count, not the entry count: a nested repository is a
    // subtree, it is reported as one on the `skipped:` line, and counting it
    // here as well would have the header disagree with the split below it.
    // `files` stays the whole list because the tree section prints the subtrees
    // as their own rows.
    //
    // `nested` is not returned on its own. It was, read by nothing, while
    // `report` used `skipped.nested` and `treeLines` worked it out again — which
    // is where the two answers to "is this a subtree" came from.
    return { total: files.length, files: entries, repos, walked, truncated, decls, docs, named, skipped, excluded };
}

// `slice(0, Infinity)` is the whole array and `length > Infinity` is false, so
// `--all` needs no special case here.
// The tier above M is not decoration: a real project measured on 2026-08-29 had
// a three-gigabyte data directory, and without it the tree said `3071.0M` — four
// digits of megabyte on the one line whose job is to say what reading a place
// costs, which is a number a reader converts by hand or skips.
//

// The shape of the tree rather than what is declared in it — for the case the
// scanner cannot serve, which is a project big enough that no set of search terms
// tells you where anything lives.
//
// One line per directory carrying its full path, then its files under it.
// Indenting by depth was the alternative and it drops rungs: a directory holding
// no files of its own has no line for its children to hang under, so the level
// vanishes and the reader is never told.
//
// This is the one section costing a stat per file, and it runs only when asked.
function treeLines(root, files, max) {
    const dirs = new Map();
    // A nested repository is a fact about the tree worth printing, and splitting
    // a trailing slash on the last slash would otherwise produce a file with no
    // name. Same test as the scan's, so the header and the tree cannot disagree
    // about which entries are files.
    const opaque = [];
    let total = 0;
    for (const rel of files) {
        if (isSubtree(root, rel)) { opaque.push(rel); continue; }
        const cut = rel.lastIndexOf('/');
        const dir = cut === -1 ? '.' : rel.slice(0, cut);
        let size = 0;
        try {
            size = fs.statSync(path.join(root, rel)).size;
        } catch (e) {
            size = 0;
        }
        total += size;
        if (!dirs.has(dir)) dirs.set(dir, []);
        dirs.get(dir).push({ name: rel.slice(cut + 1), size });
    }

    const out = ['tree — ' + plural(files.length - opaque.length, 'file', 'files') + ', ' + human(total), ''];
    for (const dir of [...dirs.keys()].sort()) {
        const list = dirs.get(dir);
        const bytes = list.reduce((sum, f) => sum + f.size, 0);
        out.push('  ' + (dir === '.' ? './' : dir + '/') + '   ' + plural(list.length, 'file', 'files') + '  ' + human(bytes));
        for (const f of list.slice(0, max)) out.push('    ' + f.name + '  ' + human(f.size));
        if (list.length > max) out.push('    ... and ' + (list.length - max) + ' more, not listed');
    }
    for (const rel of opaque.sort()) out.push('  ' + rel + '   a repository of its own, not descended into');
    out.push('');
    return out;
}

function report(result, terms, opts) {
    const max = (opts && opts.max) || DEFAULT_MAX;
    if (result === null) {
        return 'fankeel survey: nothing readable under that root — no repository, and no files.\n'
             + 'Search by hand and say what you searched for.';
    }
    const { total, repos, walked, truncated, decls, docs, named, skipped, excluded } = result;
    const head = terms.length
        ? 'fankeel survey — ' + total + ' files, matching: ' + terms.join(', ')
        : 'fankeel survey — ' + total + ' files, everything declared';

    // Where the list came from, always. Two sources cover different things —
    // git knows the project's own ignore rules, a walk only knows a fixed list —
    // and a report that hides which one it used invites its coverage to be
    // trusted further than it should be.
    const source = [];
    if (!walked) source.push('git');
    else {
        if (repos.length) source.push('git in ' + repos.join(', '));
        source.push('a directory walk elsewhere (dot-directories, dependencies and build output skipped)');
    }
    const note = ['source: ' + source.join('; ')];
    if (max !== DEFAULT_MAX) note.push('cap: ' + (max === Infinity ? 'none' : max + ' per section'));
    if (truncated) {
        note.push('the walk stopped at its ' + MAX_WALK_FILES + ' ceiling — narrow it with --root before trusting this.');
    }
    // What was in the tree and never opened. The header counts the files that
    // reached the scan, which is neither the tree nor the coverage: three of
    // these kinds are inside it and three never entered it. The gap used to be
    // invisible either way.
    //
    // Comma-joined, so no member may contain a comma of its own: one that does
    // stops the line reading as a list and turns a single count into what looks
    // like two.
    const skips = [];
    if (skipped) {
        if (skipped.unreadable) skips.push(skipped.unreadable + ' unreadable');
        if (skipped.oversize) skips.push(skipped.oversize + ' over the size cap');
        if (skipped.noPattern.length) skips.push(skipped.noPattern.length + ' with no pattern for their extension');
        // Walk mode only — inside a repository a `.png` in the tree is there on
        // purpose. The count matters because it is large: eleven thousand on the
        // first real run, against a `source:` note that named only directories.
        if (skipped.skipExt) skips.push(skipped.skipExt + (skipped.skipExt === 1 ? ' document or binary' : ' documents and binaries') + ' dropped by extension');
        // Whole subtrees. Said as subtrees, because a count of one here is not a
        // file and reading it as one understates the gap by however much is
        // under it.
        if (skipped.nested.length) skips.push(skipped.nested.length + (skipped.nested.length === 1 ? ' nested repository' : ' nested repositories') + ' not descended into');
        if (skipped.unlistable) skips.push(skipped.unlistable + (skipped.unlistable === 1 ? ' directory' : ' directories') + ' that could not be listed');
    }
    if (skips.length) note.push('skipped: ' + skips.join(', '));
    if (excluded && excluded.count) {
        const roles = excluded.roles;
        const parts = EXCLUDED_ROLES.filter((r) => roles[r]).map((r) => roles[r] + ' ' + r + (roles[r] === 1 ? ' file' : ' files'));
        note.push('excluded: ' + parts.join(', ') + ' under ' + excluded.buckets.join(', ')
            + ' — pass --include-role <role,...> to include');
    }

    // The split is said out loud rather than left for the reader to infer from
    // the ordering. A section that silently mixes two kinds of match is a
    // section whose tail gets read as though it answered the question.
    const namedCount = decls.filter((d) => d.named).length;
    const declTitle = namedCount && namedCount < decls.length
        ? 'declarations:  (' + namedCount + ' by name, then ' + (decls.length - namedCount) + ' more in files that match)'
        : 'declarations:';

    const lines = [head, ...note, ''];
    lines.push(...section('files whose name matches:', named, max));
    lines.push(...section(declTitle, decls.map((d) => d.file + ':' + d.line + '  ' + d.text), max));
    lines.push(...section('documentation:', docs.map((d) => d.file + ':' + d.line + '  ' + d.text), max));

    // The half of the `skipped:` line something can be done about, named. The
    // stage rule sends one reader at these with the list, and a list is what a
    // count is not — `4 with no pattern for their extension` says nothing about
    // which four. Capped like every other section, so an over-cap skip list is
    // itself visible rather than being the second silent loss.
    //
    // Binaries come off it. Inside a repository nothing drops a tracked `.png`,
    // so `assets/logo.png` reached `noPattern` and got listed here — under a
    // title whose whole job is the split between what a reader can act on and
    // what it cannot. It stays in the count on the `skipped:` line; it is only
    // not an instruction.
    if (skipped) {
        lines.push(...section('skipped, and openable by hand:', [
            ...skipped.noPattern.filter((f) => !SKIP_EXT.has(path.extname(f).toLowerCase())),
            ...skipped.nested.map((d) => d + '  (a repository of its own)'),
        ], max));
    }

    if (opts && opts.tree && opts.root) lines.push(...treeLines(opts.root, result.files, max));

    if (!named.length && !decls.length && !docs.length) {
        lines.push(terms.length
            ? 'Nothing matched. Either it does not exist yet, or it is called something else —'
            : 'Nothing declared that this can see.');
        if (terms.length) lines.push('try a synonym before concluding it is new.');
    } else {
        lines.push('Quote the lines you checked. "Nothing matched" is a finding too, and');
        lines.push('says which terms were tried.');
    }
    return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

// --root takes a value, so the value has to be consumed with the flag. Filtering
// on the leading dashes alone left the path itself in the term list, where it
// showed up in the report header and could match against a file path.
//
// This is the one parser here still written out by hand; the other eight in
// `scripts/` use `node:util`. Non-strict `parseArgs` turns any dash-leading
// argument into a flag, and a search term is arbitrary user text — `survey.js
// -Force` has to stay a term.
//
// It was not the only script with that problem, though this comment claimed so
// for a while and was read as the reason not to look. `task.js note` and `next`
// take the user's own words positionally too, and lost every one that began
// with a dash; they filter the argv against their own flag table now rather
// than swapping parsers. `ledger.js complete` and `ruling` are the same shape.
function parseArgs(argv) {
    let root = process.cwd();
    let max = DEFAULT_MAX;
    let tree = false;
    let archive = false;
    let affected = null;
    let checkReport = null;
    let neighbours = null;
    let miss = false;
    let session = '';
    const include = [];
    const terms = [];
    for (let i = 0; i < argv.length; i++) {
        if (argv[i] === '--root') {
            if (argv[i + 1]) {
                root = resolveRoot(argv[++i]);
            }
            continue;
        }
        // A value that is not a positive number leaves the default in place rather
        // than erroring, and is still consumed so it cannot become a search term.
        // The note block names the cap only when it differs from the default, so a
        // mistyped value reads as an ordinary run rather than as an error — the
        // trade for never failing a scan over an argument.
        if (argv[i] === '--max') {
            const n = parseInt(argv[i + 1], 10);
            if (argv[i + 1] !== undefined) i++;
            if (Number.isFinite(n) && n > 0) max = n;
            continue;
        }
        if (argv[i] === '--all') { max = Infinity; continue; }
        if (argv[i] === '--tree') { tree = true; continue; }
        if (argv[i] === '--archive') { archive = true; continue; }
        if (argv[i] === '--include-role') {
            if (argv[i + 1] !== undefined) {
                for (const r of String(argv[++i]).split(',')) {
                    const role = r.trim().toLowerCase();
                    if (role && !include.includes(role)) include.push(role);
                }
            }
            continue;
        }
        // Takes its value with it, as `--root` does: left alone the path would
        // be read as a search term. A flag with no value stays `''`, so the
        // report can say what is missing rather than quietly running a scan.
        if (argv[i] === '--affected') {
            affected = argv[i + 1] !== undefined ? String(argv[++i]) : '';
            continue;
        }
        if (argv[i] === '--check-report') {
            checkReport = argv[i + 1] !== undefined ? String(argv[++i]) : '';
            continue;
        }
        // Every positional after it is a path, not a search term: one call
        // takes all of a survey's findings so requireGraph is built once.
        if (argv[i] === '--neighbours') { neighbours = []; continue; }
        if (argv[i] === '--miss') { miss = true; continue; }
        if (argv[i] === '--session') {
            session = argv[i + 1] !== undefined ? String(argv[++i]) : '';
            continue;
        }
        if (argv[i].startsWith('--')) continue;
        if (neighbours) { neighbours.push(String(argv[i])); continue; }
        const term = String(argv[i]).toLowerCase().trim();
        if (term && !terms.includes(term)) terms.push(term);
    }
    return { root, terms, max, tree, archive, include, affected, checkReport, neighbours, miss, session };
}

// Who requires one file, straight away: the non-test files and the tests, each
// with the lines that do it. The sections ignore the per-section cap unless
// `--max` was given, because a half list of who a change breaks answers a
// different question; the output ceiling still bounds the whole.
function affectedReport(root, target, max) {
    if (!target) return 'fankeel survey: --affected needs a file, repository-relative or absolute.';
    const found = trackedFiles(root);
    if (!found) return 'fankeel survey: nothing readable under that root — no repository, and no files.';
    const files = found.files.map((f) => String(f).replace(/\\/g, '/'));
    const rel = path.relative(root, path.resolve(root, target)).split(path.sep).join('/');
    if (!/\.js$/i.test(rel) || !files.includes(rel)) {
        return 'fankeel survey: ' + rel + ' is not a tracked .js file under this root. This reads `git ls-files`; check the path.';
    }
    const hit = affectedBy(requireGraph(root, files), rel);
    const rows = (list) => {
        const byFile = new Map();
        for (const e of list) byFile.set(e.from, [...(byFile.get(e.from) || []), e.line]);
        return [...byFile.entries()].map(([from, lines]) => from + ':' + lines.join(','));
    };
    const fileRows = rows(hit.files);
    const testRows = rows(hit.tests);
    const cap = max === DEFAULT_MAX ? Infinity : max;
    const out = ['fankeel survey --affected ' + rel + ' — ' + plural(fileRows.length, 'file', 'files')
        + ' and ' + plural(testRows.length, 'test', 'tests') + ' require it directly'];
    out.push(...section('files:', fileRows, cap));
    out.push(...section('tests:', testRows, cap));
    if (!fileRows.length && !testRows.length) {
        out.push('', 'Nothing requires it by a relative path. A caller through a package name or a string built at run time is not seen here.');
    } else {
        out.push('', 'Direct requirers only; open one of them and run this again to follow a change further.');
    }
    return out.join('\n');
}

// Where a page that names a file lives, for --neighbours. Not docs/90-agent:
// records and plans name every file a task touched, and are not its modules.
const MENTION_DIRS = ['skills/', 'agents/', 'docs/01-guide/'];
const NEIGHBOURS_MAX = 20;

// Every target's direct requirers (tests left out: a test is not a module the
// survey owes a verdict on) and every .md under MENTION_DIRS naming it, the
// graph built once for all of them. A name two tracked files share is matched
// with its directory, so `render.js` does not pull in every page about the other.
function neighboursOf(root, targets) {
    const found = trackedFiles(root);
    if (!found) return null;
    const files = found.files.map((f) => String(f).replace(/\\/g, '/'));
    const known = new Set(files);
    const asked = targets.map((t) => path.relative(root, path.resolve(root, t)).split(path.sep).join('/'));
    const rels = asked.filter((r) => known.has(r));
    const untracked = asked.filter((r) => !known.has(r));
    const edges = requireGraph(root, files);
    const pages = files.filter((f) => /\.md$/i.test(f) && MENTION_DIRS.some((d) => f.startsWith(d)));
    const texts = new Map();
    const textOf = (f) => {
        if (!texts.has(f)) {
            let t = '';
            // A tracked page deleted from the work tree names nothing; any
            // other failure would read as "no mention" and drop a neighbour.
            try { t = fs.readFileSync(path.join(root, f), 'utf8'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
            texts.set(f, t);
        }
        return texts.get(f);
    };
    // Bounded on both sides, so `a.js` is not found inside `data.js`, `a.json`,
    // `a.js-old` or `a.js.map`; a sentence-ending `.` or `,` still counts.
    const names = (text, name) => new RegExp('(?<![A-Za-z0-9_-])' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-z0-9_-]|\\.[A-Za-z0-9])').test(text);
    const seen = new Set(rels);
    const rows = [];
    const add = (p) => { if (!seen.has(p)) { seen.add(p); rows.push(p); } };
    for (const rel of rels) {
        for (const e of affectedBy(edges, rel).files) add(e.from);
        const base = path.posix.basename(rel);
        const name = files.filter((f) => path.posix.basename(f) === base).length > 1 ? rel.split('/').slice(-2).join('/') : base;
        for (const p of pages) if (names(textOf(p), name)) add(p);
    }
    // `rows` is what --neighbours prints; `all` is what --check-report demands.
    return { rels, untracked, rows: rows.slice(0, NEIGHBOURS_MAX), more: Math.max(0, rows.length - NEIGHBOURS_MAX), all: rows };
}

// The `modules:` draft a survey report pastes under its findings.
function neighboursReport(root, targets) {
    if (!targets.length) return 'fankeel survey: --neighbours needs at least one file.';
    const n = neighboursOf(root, targets);
    if (!n) return 'fankeel survey: nothing readable under that root — no repository, and no files.';
    const out = ['fankeel survey --neighbours ' + n.rels.join(', ') + ' — ' + plural(n.rows.length + n.more, 'neighbour', 'neighbours')];
    for (const rel of n.untracked) out.push('not tracked, skipped: ' + rel);
    for (const p of n.rows) out.push('- modules: ' + p + ' — not checked');
    if (n.more) out.push('- modules: +' + n.more + ' more — not checked');
    return out.join('\n');
}

// Paths a survey never has to name: tests, agent records, the archive and the
// task's own workspace (design §1).
const MISS_SKIP = ['tests/', 'docs/90-agent/', 'docs/99-archive/', '.fankeel/'];

// Every lap of one stage's report in the task's directory, joined: a survey
// run twice named files in either.
function stageReports(dir, stage) {
    let names;
    try { names = fs.readdirSync(dir); } catch (e) { return ''; }
    const re = new RegExp('^' + stage + '(?:-\\d+)?\\.md$');
    return names.filter((n) => re.test(n)).sort()
        .map((n) => fs.readFileSync(path.join(dir, n), 'utf8')).join('\n');
}

// When git first saw `rel` added, in milliseconds, or null for a file it never
// committed: one that did not exist when the task started. Throws when git
// cannot read history, which is not the same answer as "never committed".
function addedAt(root, rel) {
    const out = execFileSync('git', ['log', '--diff-filter=A', '--format=%ct', '--', rel], { cwd: root, encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
    const times = out.split(/\r?\n/).filter(Boolean);
    return times.length ? Number(times[times.length - 1]) * 1000 : null;
}

// Every range this task's build ledgers recorded for its tasks and fixes. The
// plan range is left out: writing the plan is not build work, and in a shared
// checkout its A..B diff carries neighbours' commits. The ledger is found
// through its plan file: a claimed path, or one the task's plan report names,
// since a long build pushes the plan out of the 60 claims.
function recordedRanges(root, data, dir) {
    const named = stageReports(dir, 'plan').match(/[^\s`'"()[\]]+\.md\b/g) || [];
    const prefix = ledger.header('');
    const ranges = [];
    for (const plan of new Set([...claimsOf(data), ...named])) {
        let text;
        try { text = fs.readFileSync(ledger.ledgerPath(root, plan), 'utf8'); } catch (e) { continue; }
        const first = text.split(/\r?\n/)[0];
        if (!first.startsWith(prefix) || path.resolve(root, first.slice(prefix.length)) !== path.resolve(root, plan)) continue;
        ranges.push(...ledger.completions(text).map((r) => r.range), ...ledger.fixes(text).map((r) => r.range));
    }
    return [...new Set(ranges.filter(Boolean))];
}

// The files this task changed — its claims, and what the ranges its build
// ledger recorded actually landed, because claims miss files written by Bash
// or by a worktree implementer — that existed when it started, that no `- `
// line of its survey names, and that design.md did not add at its gate. A
// `read at design:` path stays in the count — design caught it, the survey
// still missed it — and a second line names those.
// Prints only; audit quotes the line.
function missReport(root, sessionId) {
    if (!sessionId) return 'fankeel survey: --miss needs --session <id>.';
    const data = readSession(root, sessionId);
    if (!data) return 'fankeel survey: no task for session ' + sessionId + ' under ' + root;
    const dir = dirFor(root, data);
    const survey = dir ? stageReports(dir, 'survey') : '';
    if (!survey) return 'survey-miss: no survey report in ' + (dir || root) + ' — nothing to count against';
    const listed = survey.split(/\r?\n/).filter((l) => l.startsWith('- '));
    const design = stageReports(dir, 'design').split(/\r?\n/);
    const pathsOn = (label) => design
        .map((l) => new RegExp('^' + label + ':(.*)$').exec(l.trim())).filter(Boolean)
        .flatMap((m) => m[1].replace(/`/g, '').split(/[,\s]+/)).filter(Boolean);
    const atGate = pathsOn('added at gate');
    const atDesign = pathsOn('read at design');
    const changed = new Set(claimsOf(data));
    const unreadable = [];
    for (const range of recordedRanges(root, data, dir)) {
        try {
            const out = execFileSync('git', ['-c', 'core.quotepath=off', 'diff', '--name-only', range], { cwd: root, encoding: 'utf8', windowsHide: true, maxBuffer: 32 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
            for (const f of out.split(/\r?\n/).filter(Boolean)) changed.add(f);
        } catch (e) {
            unreadable.push(range);
        }
    }
    const started = Date.parse(data.started);
    let missed;
    try {
        missed = [...changed]
            .filter((p) => !MISS_SKIP.some((d) => p.startsWith(d)))
            .filter((p) => !atGate.includes(p))
            .filter((p) => !listed.some((l) => l.includes(p)))
            .filter((p) => { const t = addedAt(root, p); return t !== null && t <= started; });
    } catch (e) {
        // Dropping every file git could not date would print 0, which reads as a clean survey.
        return 'survey-miss: unknown — git could not read history';
    }
    const caught = missed.filter((p) => atDesign.includes(p));
    // A range git cannot read is named: dropped silently, the count would read as complete.
    return 'survey-miss: ' + missed.length + (missed.length ? ' — ' + missed.join(', ') : '')
        + (caught.length ? '\nof which read at design: ' + caught.length + ' — ' + caught.join(', ') : '')
        + (unreadable.length ? '\nnot counted, git could not read: ' + unreadable.join(', ') : '');
}

// The stage reads the map before the code, so a map far behind HEAD is
// rebuilt here rather than read: scripts/map.js is the only writer.
function mapNote(root) {
    const b = mapBehind(root);
    if (!b || b.count === 0) return [];
    if (b.count > MAP_BEHIND_MAX) {
        execFileSync(process.execPath, [path.join(__dirname, 'map.js'), '--root', root], { windowsHide: true, stdio: 'ignore' });
        return ['map: was ' + b.count + ' commits behind HEAD (past ' + MAP_BEHIND_MAX + ') — rebuilt .fankeel/map.md', ''];
    }
    return [...mapBehindLines(root), ''];
}

// A finding line opens on one or more paths, `- lib/x.js:12 — …`, `* x.js:3:5`,
// `- a.js:12,15`, `- a.js:12–20`, `- a.js, b.js — …`, `- a.js. Then …`; a
// modules line is `- modules: <path> — <verdict>`. Backticks and `**` are
// dropped before either is read. A bullet the pattern misses is a finding whose
// neighbours go unasked; one it takes wrongly (`- 1.5 seconds`) names no
// tracked file, and neighboursOf skips it.
const SPOT = '[^\\s:,]+\\.[A-Za-z0-9]+(?::\\d+(?:[-–]\\d+)?(?:[,:]\\d+(?:[-–]\\d+)?)*)?';
const FINDING = new RegExp('^[-*] (?!modules:)(' + SPOT + '(?:,\\s*' + SPOT + ')*)(?=[\\s:]|[,.;](?:\\s|$)|$)');
const FINDING_PATH = /[^\s:,]+\.[A-Za-z0-9]+/g;
const MODULE = /^- modules: (\S+) — /;

// The survey gate's last check: the report owes its considerations row, and a
// `modules:` line for every neighbour of every finding's path.
function checkReportText(file, root) {
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch { process.exitCode = 1; return 'fankeel survey: no report at ' + file; }
    const problem = considerationsProblem(text);
    if (problem) { process.exitCode = 1; return 'fankeel survey: ' + problem; }
    const lines = text.split('```json gate')[0].split(/\r?\n/).map((l) => l.replace(/`|\*\*/g, '').trim());
    const findings = lines.map((l) => FINDING.exec(l)).filter(Boolean).flatMap((m) => m[1].match(FINDING_PATH));
    const listed = new Set(lines.map((l) => MODULE.exec(l)).filter(Boolean).map((m) => m[1]));
    const n = findings.length ? neighboursOf(root, findings) : null;
    // Run from the wrong directory every finding is untracked, and an empty
    // neighbour list would pass the report for the wrong reason. Only a path
    // with a `/` is sure to be one: a bare `1.5` or `v1.2` is prose.
    if (findings.some((f) => f.includes('/')) && (!n || !n.rels.length)) {
        process.exitCode = 1;
        return 'fankeel survey: modules: none of the findings is a tracked file under ' + root + ' — run from the repository root or pass --root';
    }
    const lacking = n ? n.all.filter((p) => !listed.has(p)) : [];
    if (lacking.length) {
        process.exitCode = 1;
        return 'fankeel survey: modules: lacks ' + lacking.join(', ') + ' — add `- modules: <path> — not checked`, or its verdict, for each (survey.js --neighbours prints them)';
    }
    return 'fankeel survey: report has its considerations row' + (n && n.rels.length ? ' and a modules: line for every neighbour' : '');
}

function main(argv) {
    const { root, terms, max, tree, archive, include, affected, checkReport, neighbours, miss, session } = parseArgs(argv);
    if (checkReport !== null) return checkReportText(checkReport, root);
    if (neighbours !== null) return neighboursReport(root, neighbours);
    if (miss) return missReport(root, session);
    const note = affected !== null ? '' : mapNote(root).join('\n');
    const text = affected !== null
        ? affectedReport(root, affected, max)
        : report(scan(root, terms, { archive, include }), terms, { max, tree, root });
    const full = note ? note + '\n' + text : text;
    return max === Infinity ? full : capOutput(full, MAX_OUTPUT_CHARS);
}

if (require.main === module) {
    process.stdout.write(main(process.argv.slice(2)) + '\n');
}

module.exports = { scan, report, parseArgs, trackedFiles, isSubtree, treeLines, capOutput };
