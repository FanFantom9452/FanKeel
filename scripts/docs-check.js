#!/usr/bin/env node
'use strict';

// What the documents claim, checked against what is there.
//
//   node docs-check.js [--root <dir>] [--role reference,plan] [--quiet]
//
// This reports only what can be decided mechanically: a path that no longer
// exists, a `file:line` past the end of the file, a `file:line` whose page
// quoted what it meant to point at and no longer finds it there, a symbol
// nothing declares, a link to a document that has gone. Whether two documents
// contradict each other, or whether a page is merely out of date in its prose,
// is not mechanical, and a script that guessed at it would produce findings
// nobody could act on. That judgement belongs to the `audit` stage; this gives
// it the facts to start from.
//
// The role a document holds decides what is checked, which is the whole reason
// the tree is declared. An archive that names deleted code is an archive doing
// its job. A reference page that does the same is the bug this exists to find,
// and it arrives unread if the two are reported alike.

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs: parseArgv } = require('node:util');
const { spawnSync } = require('node:child_process');

const docs = require('../lib/docs.js');
const { section, plural } = require('../lib/report.js');
const { trackedFiles } = require('../lib/tracked.js');
const { resolveRoot } = require('../lib/registry.js');
const { PATHISH, resolveRef, external, quoteBeside } = require('../lib/refs.js');

const MAX_FINDINGS = 200;

// A markdown link or an inline-code span is where a document names something in
// the repository. Prose that merely mentions a filename is deliberately not
// matched: `see the registry` is not a claim that can go stale, and treating it
// as one is how a checker starts crying wolf.
const LINK = /\[[^\]]*\]\(([^)\s#]+)(#[^)\s]*)?\)/g;
const CODE = /`([^`\n]{2,120})`/g;

// A link inside a fenced code block is a quotation, not a reference. A plan
// shows the code it is asking for, and a test fixture in that code can carry a
// markdown link on purpose — read as a claim, a plan describing a link test
// fails the very check it is planning.
//
// The lines are blanked rather than removed, because every finding here is
// reported as `path:line` and dropping lines would move every number after the
// block. Only links are read from the blanked copy: a `path:line` or a symbol
// named inside a block is still a claim the document is making.
// `openedAt` is the line of a fence nobody closed, or 0. CommonMark runs such a
// block to the end of the document, so blanking it is correct — and it would
// then swallow every link below it without saying so, which is the one failure
// this scanner must never have. The caller reports it.
function withoutFences(text) {
    const out = [];
    let fence = null;
    let openedAt = 0;
    const lines = String(text).split('\n');
    for (let i = 0; i < lines.length; i++) {
        const open = /^\s*(```+|~~~+)/.exec(lines[i]);
        if (fence === null) {
            if (open) {
                fence = open[1];
                openedAt = i + 1;
            }
            out.push(open ? '' : lines[i]);
            continue;
        }
        // Closed by a run of the same character at least as long as the opener,
        // which is the CommonMark rule and the reason the opener is kept whole
        // rather than counted.
        if (open && open[1][0] === fence[0] && open[1].length >= fence.length) {
            fence = null;
            openedAt = 0;
        }
        out.push('');
    }
    return { text: out.join('\n'), openedAt };
}

// A declaration this repository makes somewhere. Deliberately shallow, the same
// bargain survey.js makes: the goal is to notice a name exists, not to parse
// six languages.
const DECL = [
    /(?:^|\s)(?:export\s+)?(?:async\s+)?function(?:\s*\*\s*|\s+)([A-Za-z_$][\w$]*)/g,
    /(?:^|\s)(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/g,
    /(?:^|\s)(?:export\s+)?class\s+([A-Za-z_$][\w$]*)/g,
    /(?:^|\s)def\s+([A-Za-z_][\w]*)/g,
    /(?:^|\s)(?:type|interface|struct|enum)\s+([A-Za-z_][\w]*)/g,
    /(?:^|\s)function\s+([A-Za-z-][\w-]*)\s*\{/g,     // PowerShell
];

const CODE_EXT = new Set([
    '.js', '.ts', '.tsx', '.jsx', '.mjs', '.cjs', '.py', '.sh', '.ps1',
    '.go', '.rs', '.rb', '.java', '.cs', '.vue', '.svelte', '.php', '.kt', '.swift',
]);

const isMarkdown = (p) => p.toLowerCase().endsWith('.md');

const { readText } = require('../lib/json.js');
const readFile = (root, rel) => readText(path.join(root, rel));

// Every symbol the repository declares, gathered once, name to every file
// that declares it. `docs-for` needs the files; the orphan check inside
// `checkDoc` only ever calls `.has(name)`, which a Map answers exactly as the
// Set it replaces did.
function declaredSymbols(root, files) {
    const names = new Map();
    for (const rel of files) {
        if (!CODE_EXT.has(path.extname(rel).toLowerCase())) continue;
        const text = readFile(root, rel);
        if (text === null) continue;
        for (const re of DECL) {
            re.lastIndex = 0;
            let m;
            while ((m = re.exec(text)) !== null) {
                const list = names.get(m[1]) || [];
                if (!list.includes(rel)) list.push(rel);
                names.set(m[1], list);
            }
        }
    }
    return names;
}

// What owns `target` (its `source_of_truth`) and what mentions it (a
// backtick-quoted `name()` whose declaration lives in `target`). Neither is a
// finding — `docs-check` reports nothing new here — it is a lookup for a
// stage agent about to edit a file, wanting to know which pages read it as
// reference before writing anything.
function docsFor(root, target) {
    const result = trackedFiles(root);
    if (!result) return null;
    const files = result.files;
    const rel = String(target || '').replace(/\\/g, '/').replace(/^\.\//, '');
    const markdown = files.filter(isMarkdown);
    const owner = (docs.sourcesOf(root, markdown)[rel] || []).slice();
    const symbols = declaredSymbols(root, files);
    const names = new Set();
    for (const [name, declaredIn] of symbols) if (declaredIn.includes(rel)) names.add(name);
    const mentions = [];
    for (const page of markdown) {
        const text = readFile(root, page);
        if (text === null) continue;
        CODE.lastIndex = 0;
        let m;
        let hit = false;
        while (!hit && (m = CODE.exec(text)) !== null) {
            const call = /^([A-Za-z_$][\w$]{2,})\(\)$/.exec(m[1].trim());
            if (call && names.has(call[1])) hit = true;
        }
        if (hit) mentions.push(page);
    }
    return { rel, owner, mentions: mentions.sort() };
}

function reportDocsFor(result) {
    if (!result) return 'fankeel docs-check: nothing readable under this directory.';
    const lines = ['fankeel docs-check docs-for ' + result.rel];
    lines.push(...section(plural(result.owner.length, 'page names it', 'pages name it') + ' in source_of_truth:', result.owner));
    lines.push(...section(plural(result.mentions.length, 'page mentions', 'pages mention') + ' a symbol it declares:', result.mentions));
    if (!result.owner.length && !result.mentions.length) lines.push('', 'No page names it and no page mentions a symbol it declares.');
    return lines.join('\n');
}

// A declared flag given no value comes back `true` rather than a string, same
// as `parseArgs` above; `positionals[0]` is the path, read positionally
// rather than as a flag.
function parseDocsForArgs(argv) {
    const { values, positionals } = parseArgv({
        args: argv, strict: false, allowPositionals: true, options: { root: { type: 'string' } },
    });
    return { root: resolveRoot(values.root), target: positionals[0] };
}

const LINES = new Map();
function linesOf(root, rel) {
    const key = root + '\0' + rel;
    if (!LINES.has(key)) {
        const text = readFile(root, rel);
        // A file ending in a newline splits into a trailing empty element that
        // is not a line. Counting it let a reference to the line after the last
        // one pass, and made every "ends at N" one too many.
        const l = text === null ? null : text.split('\n');
        if (l !== null && l.length && l[l.length - 1] === '') l.pop();
        LINES.set(key, l);
    }
    return LINES.get(key);
}

function lineCount(root, rel) {
    const l = linesOf(root, rel);
    return l === null ? null : l.length;
}

// A link's `#fragment` into another `.md` file, checked the way GitHub slugs
// a heading: lowercase, punctuation dropped (CJK and other letters and
// digits kept, along with `-` and `_`), each space becoming its own `-` —
// not collapsed, which is why `docs/documents.md:301`'s own citation carries
// a double hyphen (an em dash between two words drops, leaving both spaces
// around it) — and a heading repeated in the same document getting `-1`,
// `-2` in the order it appears. Heading markup — backticks, a link's own
// `[text](url)`, emphasis — is reduced to its text first, so a heading like
// `` `todo-check.js` — whether `TODO.md` is still an index `` slugs the same
// as the plain words would.
const HEADINGS = new Map();
function headingSlugs(root, rel) {
    const key = root + '\0' + rel;
    if (HEADINGS.has(key)) return HEADINGS.get(key);
    const text = readFile(root, rel);
    const slugs = new Set();
    if (text !== null) {
        const blanked = withoutFences(text).text;
        const seen = new Map();
        for (const line of blanked.split('\n')) {
            // record.js files each task record under an `<a id>` of its own.
            const a = /^<a id="([^"]+)"><\/a>\s*$/.exec(line);
            if (a) { slugs.add(a[1]); continue; }
            const h = /^#{1,6}\s+(.*)$/.exec(line);
            if (!h) continue;
            const raw = h[1].replace(/\s+#+\s*$/, '').trim();
            // A code span keeps its underscores; outside one, only an
            // underscore run that opens or closes emphasis goes. `*` needs no
            // rule of its own: it is punctuation, and the filter drops it.
            const stripped = raw
                .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
                .split(/(`+[^`]*`+)/)
                .map((part, i) => (i % 2 ? part.replace(/`/g, '')
                    : part.replace(/(^|[^\p{L}\p{N}])(_{1,3})(?=\S)(.+?)(?<=\S)\2(?![\p{L}\p{N}])/gu, '$1$3')))
                .join('');
            const slug = stripped.toLowerCase().replace(/ /g, '-').replace(/[^\p{L}\p{N}_-]/gu, '');
            const n = seen.get(slug) || 0;
            seen.set(slug, n + 1);
            slugs.add(n === 0 ? slug : slug + '-' + n);
        }
    }
    HEADINGS.set(key, slugs);
    return slugs;
}

const flat = (s) => s.replace(/\s+/g, ' ').trim();

// Every 1-based line number of `target` whose flattened text holds the
// flattened `needle`, shared by both places that ask where a quote went.
const linesHolding = (lines, needle) =>
    lines.map((l, i) => (flat(l).includes(flat(needle)) ? i + 1 : null)).filter((n) => n !== null);

// One document's claims. `role` decides which of them are worth making.
function checkDoc(root, rel, role, symbols, roots) {
    const text = readFile(root, rel);
    if (text === null) return [];
    const out = [];
    const lines = text.split('\n');

    // Archive is checked for one thing only, and not here: that nothing current
    // points *at* it. What it points at itself is history. Data is not a
    // document at all.
    if (role === 'archive' || role === 'report' || role === 'data') return out;

    // A decision record is written once and rewritten when it changes — never
    // appended to. A paragraph announcing it supersedes one above leaves both
    // on the page, and a reader has to work out which is current (the 2026-10-09
    // review counted four on one page, with every superseded paragraph still
    // there). The fix is to fold the current decision in; this names the lines.
    if (role === 'decision') {
        lines.forEach((l, i) => {
            if (/^\*?\(?\s*(Superseded\b|已取代)/.test(l)) {
                out.push({ file: rel, line: i + 1, tag: 'superseded', what: 'a decision page is rewritten, not appended: this paragraph supersedes one above — fold it in' });
            }
        });
    }

    const lineOf = (index) => text.slice(0, index).split('\n').length;

    // Same line count, different offsets — so links are numbered against the
    // copy they were found in.
    const fenced = withoutFences(text);
    const linkText = fenced.text;
    const linkLineOf = (index) => linkText.slice(0, index).split('\n').length;

    // Everything below an unclosed fence is blanked, so saying nothing here would
    // turn a check that found nothing into a check that looked at nothing — the
    // exact shape this scanner exists to catch everywhere else.
    if (fenced.openedAt) {
        out.push({
            file: rel, line: fenced.openedAt, tag: 'open-fence',
            what: 'a code fence is never closed, so no link below this line was checked',
        });
    }

    LINK.lastIndex = 0;
    let m;
    while ((m = LINK.exec(linkText)) !== null) {
        const ref = m[1];
        const fragment = m[2];
        if (external(ref)) continue;
        const target = resolveRef(root, rel, ref);
        if (target === null) {
            out.push({ file: rel, line: linkLineOf(m.index), tag: 'gone', what: 'links to ' + ref + (fragment || '') });
            continue;
        }
        if (fragment && isMarkdown(target) && !headingSlugs(root, target).has(fragment.slice(1))) {
            out.push({ file: rel, line: linkLineOf(m.index), tag: 'gone', what: 'links to ' + ref + fragment });
        }
    }

    CODE.lastIndex = 0;
    while ((m = CODE.exec(text)) !== null) {
        const span = m[1].trim();
        // A trailing slash makes it a shape, not a file. `.fankeel/sessions/`
        // is a directory this software creates in someone else's workspace at
        // run time, and `docs/archive/` is a convention a project may not have
        // filled yet. Neither is a claim that the path is here, and this
        // repository's own SKILL.md was the first thing reported for it — the
        // checker's own author writing the sentence the checker misreads.
        if (span.endsWith('/')) continue;
        const hit = PATHISH.exec(span);
        if (!hit) continue;
        const ref = hit[1];
        // The trailing slash above covers `.fankeel/sessions/` and misses
        // `.fankeel/map.md`, which is generated and git-ignored. Six of this
        // repository's own documents named it, and every one was reported the
        // moment it was cloned somewhere the file had never been generated.
        // A check that passes only in the working tree it was written in is a
        // check nobody can trust anywhere else, so the whole state directory is
        // runtime: naming a path in it says where the software writes, not that
        // the path is here.
        if (ref === docs.STATE_DIR || ref.startsWith(docs.STATE_DIR + '/')) continue;
        const wanted = hit[2] ? parseInt(hit[2], 10) : null;
        const wantedEnd = hit[3] ? parseInt(hit[3], 10) : null;
        const found = resolveRef(root, rel, ref);
        if (found === null) {
            // Only when the first segment is something this repository has. A
            // path rooted somewhere that does not exist here is an example, and
            // an example is not a claim.
            //
            // Never for a plan or a decision, and for opposite reasons that
            // land in the same place. A plan names files that do not exist yet;
            // a decision names files that existed when it was written. Neither
            // is a broken reference, and both were reported as one on the first
            // real run — a month-old plan for `shared/repositories.py` that was
            // never built, and this repository's own decision record for naming
            // a `.fankeel/memory/` that was considered and rejected.
            //
            // Never for a fixture either: it is a test's own input, and a path
            // it names may exist only inside the scaffold its own test builds —
            // `evals/one-call-not-agent/prompt.md` naming `lib/thing.js`, which
            // this tree never has, is exactly that.
            //
            // Nor for a done todo entry: it names the files of the day it
            // closed, which is the record being honest about its date.
            //
            // Links are still checked in all three. A document nobody can
            // navigate is broken whatever its role; what it says about code is
            // history, or somebody else's tree.
            if (role !== 'plan' && role !== 'decision' && role !== 'fixture' && (role !== 'todo' || openTodo(text)) && roots.has(ref.split('/')[0])) {
                out.push({ file: rel, line: lineOf(m.index), tag: 'gone', what: 'names ' + ref });
            }
            continue;
        }
        if (wanted !== null) {
            const n = lineCount(root, found);
            // A range holds a block, not one line: `found + ':' + wanted`
            // grows a `-wantedEnd` suffix everywhere this citation is named.
            const label = found + ':' + wanted + (wantedEnd ? '-' + wantedEnd : '');
            if (wantedEnd !== null && wanted > wantedEnd) {
                out.push({ file: rel, line: lineOf(m.index), tag: 'past-end', what: label + ' — the range starts after it ends' });
            } else if (n !== null && (wantedEnd || wanted) > n) {
                out.push({ file: rel, line: lineOf(m.index), tag: 'past-end', what: label + ' but the file ends at ' + n });
            } else if (role === 'reference' || (role === 'todo' && openTodo(text))) {
                // Reference pages and open todo entries. A plan cites lines it
                // is about to change, a decision or a closed entry the lines of
                // the day it was written; each is the role working, as with `gone`.
                const quote = quoteBeside(text, m.index + m[0].length);
                const target = linesOf(root, found);
                if (quote === null) {
                    out.push({ file: rel, line: lineOf(m.index), tag: 'unquoted', what: label + ' carries no quote, so nothing checks the ' + (wantedEnd ? 'range' : 'line') });
                } else if (target && wantedEnd === null && !flat(target[wanted - 1] || '').includes(flat(quote))) {
                    const at = linesHolding(target, quote);
                    // One hit is where it went. Two is ambiguous and stays
                    // ambiguous — reporting a guessed line is the thing the
                    // 09-05 decision was right about.
                    out.push({ file: rel, line: lineOf(m.index), tag: 'moved',
                        what: label + ' does not hold `' + quote + '`'
                            + (at.length === 1 ? ' — it is at :' + at[0] : '') });
                } else if (target && wantedEnd !== null) {
                    // A range citation holds a block, so the quote only has to
                    // land on one line inside N..M, not on N itself.
                    let inRange = false;
                    for (let i = wanted; i <= wantedEnd; i++) {
                        if (flat(target[i - 1] || '').includes(flat(quote))) { inRange = true; break; }
                    }
                    if (!inRange) {
                        const at = linesHolding(target, quote);
                        // Reported only where there is exactly one place to send
                        // it, the same reasoning that keeps a two-hit single line
                        // ambiguous rather than guessed. Zero or several
                        // candidates leave the range unverified rather than wrong.
                        if (at.length === 1) {
                            const span = wantedEnd - wanted;
                            out.push({ file: rel, line: lineOf(m.index), tag: 'moved',
                                what: label + ' does not hold `' + quote + '` — it is at :' + at[0]
                                    + ', try :' + at[0] + '-' + (at[0] + span) });
                        } else {
                            out.push({ file: rel, line: lineOf(m.index), tag: 'unquoted',
                                what: label + ' does not hold `' + quote + '` anywhere in the range' });
                        }
                    }
                }
            }
        }
    }

    // Symbols are checked in reference documents only. A decision record naming
    // a function that was later renamed is not wrong — it is a record of the day
    // it was written, and rewriting it to match would destroy the only thing it
    // was for.
    if (role === 'reference' || (role === 'todo' && openTodo(text))) {
        CODE.lastIndex = 0;
        while ((m = CODE.exec(text)) !== null) {
            const span = m[1].trim();
            const call = /^([A-Za-z_$][\w$]{2,})\(\)$/.exec(span);
            if (!call) continue;
            if (!symbols.has(call[1])) {
                out.push({ file: rel, line: lineOf(m.index), tag: 'orphan', what: call[1] + '() is not declared anywhere' });
            }
        }
    }

    void lines;
    return out;
}

function scan(root, roles) {
    const result = trackedFiles(root);
    if (!result) return null;

    const { tree, error } = docs.read(root);
    const files = result.files;
    const roots = new Set(files.map((f) => f.split('/')[0]));
    const markdown = files.filter(isMarkdown);
    const symbols = declaredSymbols(root, files);

    // Where documentation is expected to live, so "filed nowhere" can mean
    // something. A README beside code is not misfiled; a page under docs/ that
    // no bucket claims is.
    const docRoot = (tree ? tree.index : 'docs/README.md').split('/')[0];

    const findings = [];
    const counts = {};
    const unfiled = [];
    const archived = new Set(
        tree ? markdown.filter((f) => docs.roleOf(tree, f) === 'archive') : [],
    );

    for (const rel of markdown) {
        const declared = docs.roleOf(tree, rel);
        // Guessing `reference` is the loudest default, not a safe one: a project
        // keeping plans outside `docs/` on purpose gets every one of them graded
        // as a claim about the present. So it is the fallback only where there is
        // no tree at all — that project wants the checks more than the precision.
        // docs/documents.md, *Filing, and what happens when you do not*, has it.
        const role = declared || (tree ? null : 'reference');
        if (!declared && rel.split('/')[0] === docRoot) unfiled.push(rel);
        if (!role) continue;
        counts[role] = (counts[role] || 0) + 1;
        for (const f of checkDoc(root, rel, role, symbols, roots).concat(require('../lib/plain.js').proseFindings(rel, readFile(root, rel), role, (docs.bucketOf(tree, rel) || {}).audience))) findings.push(Object.assign({ role }, f));
    }

    // The one thing an archive is checked for, and it is checked from the other
    // side: a current document pointing into the archive is quietly telling its
    // reader that retired material is current.
    if (archived.size) {
        for (const rel of markdown) {
            const role = docs.roleOf(tree, rel);
            if (role !== 'reference') continue;
            const text = readFile(root, rel);
            if (text === null) continue;
            const linkText = withoutFences(text).text;
            LINK.lastIndex = 0;
            let m;
            while ((m = LINK.exec(linkText)) !== null) {
                if (external(m[1])) continue;
                const target = resolveRef(root, rel, m[1]);
                if (target && archived.has(target)) {
                    findings.push({
                        role, file: rel, line: linkText.slice(0, m.index).split('\n').length,
                        tag: 'into-archive', what: 'points at retired ' + target,
                    });
                }
            }
        }
    }

    // Seven binding decisions at most. The eighth and after, in filename order,
    // are the findings, so the fix — `superseded_by` on the one each replaces —
    // is named where it is needed.
    const binding = docs.bindingOf(root, tree, markdown);
    for (const rel of binding.slice(docs.BINDING_CAP)) {
        findings.push({
            role: 'decision', file: rel, line: 1, tag: 'binding',
            what: binding.length + ' binding decisions, at most ' + docs.BINDING_CAP + ' — give the one this replaces superseded_by',
        });
    }

    const unquoted = findings.filter((f) => f.tag === 'unquoted')
        .map((f) => f.file + ':' + f.line + '  ' + f.what);
    const failing = findings.filter((f) => f.tag !== 'unquoted');

    const wanted = roles && roles.length ? roles : null;
    const kept = wanted ? failing.filter((f) => wanted.includes(f.role)) : failing;

    return {
        tree, error, counts, unfiled,
        markdown: markdown.length,
        findings: kept,
        unquoted,
    };
}

const ORDER = ['open-fence', 'gone', 'past-end', 'moved', 'orphan', 'into-archive', 'binding', 'long-sentence', 'bare-code'];

function report(result) {
    if (!result) return 'fankeel docs-check: nothing readable under this directory.';

    const lines = [];
    const shape = result.tree ? result.tree.preset : 'none declared';
    lines.push('fankeel docs-check — ' + result.markdown + ' markdown files, tree: ' + shape);
    if (result.error) lines.push('  ' + result.error + ' — falling back to root files only.');

    const roles = Object.keys(result.counts).sort();
    if (roles.length) lines.push('  ' + roles.map((r) => result.counts[r] + ' ' + r).join(', '));

    // Said before the findings, because an unfiled document is the one whose
    // lifetime nobody decided, and those are the ones that rot unnoticed.
    lines.push(...section(result.unfiled.length + ' in no bucket — nobody has said how long these stay true:',
        result.unfiled, 20));

    lines.push(...section(result.unquoted.length + ' cited with no quote — the line number is not checked:',
        result.unquoted, 20));

    const findings = result.findings.slice()
        .sort((a, b) => ORDER.indexOf(a.tag) - ORDER.indexOf(b.tag) || (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line));

    if (!findings.length) {
        lines.push('');
        lines.push('Every reference resolves. Whether the prose is still true is not something');
        lines.push('this can see — that is the reading you still have to do.');
        return lines.join('\n');
    }

    lines.push(...section(findings.length + (findings.length === 1 ? ' reference that no longer resolves:' : ' references that no longer resolve:'),
        findings.map((f) => f.tag + ': ' + f.file + ':' + f.line + '  ' + f.what + '  [' + f.role + ']'), MAX_FINDINGS));

    lines.push('');
    lines.push('These are facts, not judgements. A document can have every link working');
    lines.push('and still describe a system that no longer exists.');
    return lines.join('\n');
}

// A declared flag given no value comes back `true` rather than a string, so the
// default is restored by type; `strict: false` keeps an unknown flag silent. A
// repeated `--role` is the last one, which is what the hand-written loop did.
function parseArgs(argv) {
    const { values } = parseArgv({
        args: argv,
        strict: false,
        allowPositionals: true,
        options: { root: { type: 'string' }, role: { type: 'string' }, quiet: { type: 'boolean' } },
    });
    return {
        root: resolveRoot(values.root),
        roles: typeof values.role === 'string' ? values.role.split(',').map((r) => r.trim()).filter(Boolean) : [],
        quiet: Boolean(values.quiet),
    };
}

// suite-8 (2026-11-18): the tests that read the live docs tree carry @docs
// and leave suite.js --fast; .fankeel/suite.json's docs tier holds them.
// Where the tree declares that tier, docs-check runs it through
// `suite.js --docs` — a child, so it waits on the machine's suite lock like
// any run — and answers its last line and whether it was green. No tier, or
// a suite.json that does not parse, runs nothing: null.
function docsTier(root) {
    const decl = require('../lib/suite.js').declared(root);
    if (!decl || decl.error || !decl.docs.length) return null;
    const r = spawnSync(process.execPath, [path.join(__dirname, 'suite.js'), '--docs', '--tree', root], { cwd: root, encoding: 'utf8', windowsHide: true, maxBuffer: 64 * 1024 * 1024 });
    const line = String(r.stdout || '').trim().split('\n').pop() || 'suite: --docs printed nothing (exit ' + r.status + ')';
    return { line, ok: r.status === 0 };
}

function main(argv) {
    if (argv[0] === 'docs-for') {
        const { root, target } = parseDocsForArgs(argv.slice(1));
        if (!target) return { text: 'fankeel docs-check: usage: docs-check.js docs-for <path> [--root <dir>]', code: 2 };
        return { text: reportDocsFor(docsFor(root, target)), code: 0 };
    }
    const { root, roles, quiet } = parseArgs(argv);
    const result = scan(root, roles);
    // suite-8: a --role run asks about those documents only, so it runs no tests.
    const tier = result && !roles.length ? docsTier(root) : null;
    // audit-16 / R24: pointers in source comments. On Trovara the scan stayed
    // within the 2 s that a check run before every land may add (the figure is
    // on TODO audit-16). Printed and never counted in `bad`, because the fix
    // is the next edit to that code, not this land.
    const commentRefs = result && !roles.length ? require('./comment-refs.js') : null;
    const comments = commentRefs ? commentRefs.advisory(commentRefs.scan(root)) : '';
    const text = report(result) + comments + (tier ? '\n\n' + tier.line : '');
    // Non-zero when something does not resolve or the docs tier is red, so a
    // stage rule that runs this cannot pass by not reading the output.
    const bad = !result || result.findings.length > 0 || (tier !== null && !tier.ok);
    return { text: quiet && !bad ? '' : text, code: bad ? 1 : 0 };
}

// docs-check-1 (2026-10-02): an open todo entry — any state but `done` — names
// the tree as it is today, so it is checked as a reference page is: a path
// that is gone, a symbol nothing declares, a cited line that no longer holds
// its quote. A done entry keeps the files of the day it closed.
function openTodo(text) {
    const head = /^---\r?\n([\s\S]*?)\r?\n---/.exec(String(text));
    return !head || !/^state:\s*done\s*$/m.test(head[1]);
}

// One file's failing findings, checked as a file of `role`, for `todo.js new`
// to ask before an entry is filed. The file need not be tracked yet; the
// symbols and the roots are the repository's.
function checkFile(root, rel, role) {
    const result = trackedFiles(root);
    const files = result ? result.files : [];
    const roots = new Set(files.map((f) => f.split('/')[0]));
    return checkDoc(root, rel, role, declaredSymbols(root, files), roots).filter((f) => f.tag !== 'unquoted');
}

if (require.main === module) {
    const { text, code } = main(process.argv.slice(2));
    if (text) process.stdout.write(text + '\n');
    process.exit(code);
}

module.exports = {
    scan, report, parseArgs, resolveRef, LINK, CODE, PATHISH, external, readFile, isMarkdown, lineCount,
    docsFor, reportDocsFor, parseDocsForArgs, declaredSymbols, checkFile,
};
