'use strict';

// First-use onboarding, the cheap half: is this project's filing in a state a
// later stage can read as true? Three checks that list files and never read a
// page's body — docs/90-agent/plans/2026-09-30-init-design.md §1. The two
// expensive ones, docs-check and drift, are `full` in scripts/onboard.js,
// because they live in scripts/ and nothing under lib/ reaches into scripts/.
//
// Measured 09-30 on this repository: docs.read 0.4 ms, layoutBlock 1.1 ms,
// the listing and roleOf 27 ms — cheap enough for `task.js start`.

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const docs = require('./docs.js');
const { layoutBlock } = require('./map.js');
const profile = require('./profile.js');
const { readObject } = require('./json.js');
const registry = require('./registry.js');

const NAMES = { docsJson: 'docs.json', unfiled: 'unfiled', tree: 'tree' };

function docsJsonCheck(declared) {
    if (declared.tree) return { pass: true, evidence: '.fankeel/docs.json, ' + declared.tree.buckets.length + ' buckets' };
    return { pass: false, evidence: declared.error || '.fankeel/docs.json missing' };
}

function unfiledCheck(root) {
    const n = docs.unfiledCount(root);
    if (n === null) return { pass: false, evidence: 'nothing under ' + root + ' could be listed' };
    return { pass: n === 0, evidence: n + ' markdown file' + (n === 1 ? '' : 's') + ' in no bucket' };
}

// `layoutBlock`'s own verdict: null is no tree of three rows or more in any
// signpost, and `unfilled` is the rows with a path and nothing after it.
function treeCheck(root, tree) {
    const block = layoutBlock(root, tree);
    if (!block) return { pass: false, evidence: 'no directory tree of 3 rows or more in CLAUDE.md, AGENTS.md or README.md' };
    return { pass: block.unfilled === 0, evidence: block.file + ': ' + block.total + ' rows, ' + block.unfilled + ' with no responsibility' };
}

// The three tree checks `--full` adds. Each is one row, and each looks at the
// filing, not at a page's body.
const UNDECLARED_KINDS = ['records', 'judgements'];

function tracked(root) {
    const r = spawnSync('git', ['ls-files', '-z'], { windowsHide: true, cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });
    return r.status === 0 ? r.stdout.split('\0').filter(Boolean) : null;
}

// A bucket the profile declares and the disk does not have.
function bucketsExistCheck(root, declared) {
    if (!declared.tree) return { pass: true, evidence: 'no docs.json to read buckets from' };
    const missing = declared.tree.buckets.filter((b) => !fs.existsSync(path.join(root, b.path))).map((b) => b.path);
    return { pass: missing.length === 0, evidence: missing.length ? 'declared but not on disk: ' + missing.join(', ') : declared.tree.buckets.length + ' declared buckets all exist' };
}

// records and judgements get written to a fallback directory when no bucket
// names them (bucketFor); a directory there that docs.json does not declare is filed nowhere.
function undeclaredDirsCheck(root) {
    const found = UNDECLARED_KINDS.map((k) => docs.bucketFor(root, k))
        .filter((b) => !b.declared && fs.existsSync(path.join(root, b.rel))).map((b) => b.rel);
    return { pass: found.length === 0, evidence: found.length ? 'on disk, not declared in docs.json: ' + found.join(', ') : 'no undeclared records or judgements directory' };
}

// Top-level rows only: a row starting in column 0, its first word the name.
function treeNames(block) {
    return new Set(block.lines.filter((l) => /^[├└]──/.test(l))
        .map((l) => l.replace(/^[├└]──\s*/, '').split(/\s+/)[0].replace(/`/g, '').replace(/\/$/, '')));
}

function untrackedInTreeCheck(root, files, block) {
    if (!files) return { pass: true, evidence: 'not a git repository' };
    if (!block) return { pass: true, evidence: 'no directory tree to compare' };
    const listed = treeNames(block);
    // Dot entries (.fankeel, .gitignore) and the file holding the tree are not drawn in a tree.
    const missing = [...new Set(files.map((f) => f.split('/')[0]))].filter((n) => !listed.has(n) && !n.startsWith('.') && n !== block.file);
    return { pass: missing.length === 0, evidence: missing.length ? block.file + ' tree does not list: ' + missing.join(', ') : block.file + ' tree lists every top-level tracked entry' };
}

// Information, never a fail: a tracked file in a docs bucket that is not markdown.
function nonMarkdownInfo(files, declared) {
    if (!files || !declared.tree) return null;
    const hits = [];
    for (const b of declared.tree.buckets) {
        if (b.role === 'data' || b.role === 'fixture') continue;
        for (const f of files) if (f.startsWith(b.path + '/') && !/\.md$/i.test(f)) hits.push(f);
    }
    return hits.length ? { pass: true, info: true, evidence: hits.length + ' tracked non-markdown file' + (hits.length === 1 ? '' : 's') + ' in docs buckets: ' + hits.slice(0, 5).join(', ') + (hits.length > 5 ? ', ...' : '') } : null;
}

function treeChecks(root) {
    const declared = docs.read(root);
    const files = tracked(root);
    const out = {
        bucketsExist: bucketsExistCheck(root, declared),
        undeclaredDirs: undeclaredDirsCheck(root),
        treeListing: untrackedInTreeCheck(root, files, layoutBlock(root, declared.tree, { uncapped: true })),
    };
    const info = nonMarkdownInfo(files, declared);
    if (info) out.nonMarkdown = info;
    return out;
}

// `init.skip` true answers `skipped` and reads nothing else, unless
// `opts.force` — scripts/onboard.js, run by hand, always checks.
function cheap(root, configDir, opts) {
    const skip = profile.read(root, configDir).values['init.skip'] === true;
    if (skip && !(opts && opts.force)) return { skip, skipped: true, docsJson: null, unfiled: null, tree: null, failing: [] };
    const declared = docs.read(root);
    const out = { skip, skipped: false, docsJson: docsJsonCheck(declared), unfiled: unfiledCheck(root), tree: treeCheck(root, declared.tree) };
    out.failing = Object.keys(NAMES).filter((k) => !out[k].pass).map((k) => NAMES[k] + ' — ' + out[k].evidence);
    return out;
}

// init-5 (docs/90-agent/todo/init-5.md, judgement 2026-11-27
// constraint-sink-video): the task tier drafted from what the project
// already runs. <root>/package.json and each first-level <root>/*/package.json;
// a script named lint or typecheck, or starting check:, and none whose name
// holds format or fix — test and build are not checks (rejudge :237). A
// project whose .fankeel/suite.json already holds a non-empty task drafts
// nothing. Python's ruff and mypy are not read in this version.
const SUITE_JSON = path.join('.fankeel', 'suite.json');

function isCheckName(name) {
    return (name === 'lint' || name === 'typecheck' || name.startsWith('check:')) && !/format|fix/.test(name);
}

function packageDirs(root) {
    const out = fs.existsSync(path.join(root, 'package.json')) ? ['.'] : [];
    let entries = [];
    try {
        entries = fs.readdirSync(root, { withFileTypes: true });
    } catch (e) {
        return out;
    }
    const dirs = entries.filter((d) => d.isDirectory() && !d.name.startsWith('.') && d.name !== 'node_modules').map((d) => d.name).sort();
    for (const d of dirs) if (fs.existsSync(path.join(root, d, 'package.json'))) out.push(d);
    return out;
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// The 1-based line of `"<name>":` at or after the "scripts" line; 0 when not found.
function lineOf(lines, name) {
    const from = Math.max(lines.findIndex((l) => /"scripts"\s*:/.test(l)), 0);
    const re = new RegExp(escapeRe(JSON.stringify(name)) + '\\s*:');
    for (let i = from; i < lines.length; i++) if (re.test(lines[i])) return i + 1;
    return 0;
}

// `skipped`, when given, collects the package.json files that did not parse.
function taskCandidates(root, skipped) {
    const current = readObject(path.join(root, SUITE_JSON));
    if (current && Array.isArray(current.task) && current.task.length) return [];
    const out = [];
    for (const dir of packageDirs(root)) {
        const rel = dir === '.' ? 'package.json' : dir + '/package.json';
        let text;
        try {
            text = fs.readFileSync(path.join(root, rel), 'utf8');
        } catch (e) {
            continue;
        }
        if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
        let pkg;
        try {
            pkg = JSON.parse(text);
        } catch (e) {
            if (skipped) skipped.push(rel);
            continue;
        }
        const scripts = pkg && pkg.scripts && typeof pkg.scripts === 'object' ? pkg.scripts : {};
        const lines = text.split(/\r?\n/);
        for (const name of Object.keys(scripts)) {
            if (!isCheckName(name) || typeof scripts[name] !== 'string' || !scripts[name].trim()) continue;
            out.push({ dir, run: 'npm run ' + name, at: rel + ':' + lineOf(lines, name) });
        }
    }
    return out;
}

function candidateLine(c) {
    return 'suite task ' + c.dir + ' — ' + c.run + ' — ' + c.at;
}

// The approved draft into .fankeel/suite.json, by inserting text: every
// other key keeps its bytes (init-5 完成條件 2, daily 一字不變). A missing
// file becomes one holding only task; an empty `"task": []` is filled in
// place; a file that does not parse, or a task key that is not an empty
// list, is refused with nothing written.
function writeTask(root) {
    const entries = taskCandidates(root);
    const nothing = (why) => ({ ok: false, text: 'suite task: nothing to write — ' + why });
    if (!entries.length) return nothing('no lint, typecheck or check:* script, or .fankeel/suite.json already has a task tier');
    const file = path.join(root, SUITE_JSON);
    const items = entries.map((e) => '    { "dir": ' + JSON.stringify(e.dir) + ', "run": ' + JSON.stringify(e.run) + ' }');
    const block = '"task": [\n' + items.join(',\n') + '\n  ]';
    let text = null;
    try {
        text = fs.readFileSync(file, 'utf8');
    } catch (e) {
        if (e.code !== 'ENOENT') return nothing('.fankeel/suite.json could not be read — ' + e.message);
    }
    let next;
    if (text === null) {
        next = '{\n  ' + block + '\n}\n';
    } else {
        let raw;
        try {
            raw = JSON.parse(text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text);
        } catch (e) {
            return nothing('.fankeel/suite.json does not parse');
        }
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return nothing('.fankeel/suite.json is not an object');
        const empty = /"task"\s*:\s*\[\s*\]/;
        if (Object.prototype.hasOwnProperty.call(raw, 'task')) {
            if (!empty.test(text)) return nothing('.fankeel/suite.json has a task key that is not an empty list');
            next = text.replace(empty, block);
        } else {
            const end = text.lastIndexOf('}');
            const head = text.slice(0, end).replace(/\s*$/, '');
            next = head + (Object.keys(raw).length ? ',' : '') + '\n  ' + block + '\n' + text.slice(end);
        }
        try {
            JSON.parse(next.charCodeAt(0) === 0xFEFF ? next.slice(1) : next);
        } catch (e) {
            return nothing('the merged .fankeel/suite.json would not parse');
        }
    }
    fs.mkdirSync(path.dirname(file), { recursive: true });
    registry.writeAtomic(file, next);
    return { ok: true, text: 'suite task: wrote ' + entries.length + ' entr' + (entries.length === 1 ? 'y' : 'ies') + ' to .fankeel/suite.json; no other key changed' };
}

module.exports = { cheap, treeChecks, NAMES, taskCandidates, candidateLine, writeTask };
