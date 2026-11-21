#!/usr/bin/env node
'use strict';

// The thin shell over lib/skills.js: fail-closed because a scan that names
// nothing is treated as the extractor having broken rather than a quiet tree
// (`classify()`'s own `empty-scan`, not judged again here).
//
//   node skills-check.js [--root <dir>]
//
// Two places are scanned for a script or flag mention: every `skills/**/
// SKILL.md`, and `lib/stages.js` — the same two lib/skills.js's own header
// names as what a skill or a stage rule can point at. What each script
// accepts is read off its own source in scripts/, the same three shapes
// `acceptedFlags()` already knows.

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs: parseArgv } = require('node:util');

const { REQUIRED_CORE, references, acceptedFlags, classify, referencePages, missingPages } = require('../lib/skills.js');
const { resolveRoot } = require('../lib/registry.js');
const { posix } = require('../lib/tracked.js');

// Shape from scripts/docs-check.js:561-573: `strict: false` keeps an unknown
// flag silent, `allowPositionals: true` leaves a bare argument unrejected.
function parseArgs(argv) {
    const { values } = parseArgv({
        args: argv,
        strict: false,
        allowPositionals: true,
        options: { root: { type: 'string' } },
    });
    return { root: resolveRoot(values.root) };
}

// skills/**/SKILL.md, walked by hand — this tree is shallow enough that a
// hand-rolled walk is cheaper than a dependency, and it is the same bargain
// scripts/survey.js already makes. An unreadable directory is not here, not a
// crash: a fresh `--root` with no skills/ yet is a real state to scan.
function walkSkillMd(dir) {
    let names;
    try {
        names = fs.readdirSync(dir, { recursive: true });
    } catch (e) {
        return [];
    }
    return names.filter((n) => path.basename(n) === 'SKILL.md').map((n) => path.join(dir, n));
}

// The two places a script or flag can be named. Order does not matter to
// `classify()` — every finding it returns already carries its own file and
// line — but `lib/stages.js` is scanned last so a skill's citation is what a
// reader sees first in the printed findings for the common case of one file
// naming a script twice.
function scanTargets(root) {
    const files = walkSkillMd(path.join(root, 'skills'));
    const stagesFile = path.join(root, 'lib', 'stages.js');
    if (fs.existsSync(stagesFile)) files.push(stagesFile);
    return files;
}

// A `.js` scan target's own comments talk *about* the shape a script mention
// takes — `lib/stages.js` explains its token substitution by showing
// `<plugin>/scripts/x.js` as a stand-in for any of them — and that stand-in
// reads to the SCRIPT regex exactly like a real citation of a script named
// `x.js`. Blanked rather than dropped, the same reason `docs-check.js` blanks
// a fenced block instead of removing it: every finding is reported as a line
// number, and cutting lines would move every one of them after the comment.
// A trailing comment survives, because this tree's style is a comment on its
// own line, and a narrower filter that also caught those would risk blanking
// a real reference sitting in prose after code on the same line.
function withoutLineComments(text) {
    return text.split('\n').map((line) => (/^\s*\/\//.test(line) ? '' : line)).join('\n');
}

// A SKILL.md's frontmatter `source_of_truth:` line states where truth lives —
// a citation, not prose telling a reader to run something — so the `<plugin>/`
// prefix has no meaning there and a bare mention inside it is not the wrong
// shape of a reference; it is a different kind of line. It still has to count
// for discovery (a required core script named only in frontmatter must not
// read as core-dropped), so the block is scanned on its own, with every
// script found in it forced `bare: false`, and blanked out of the copy the
// rest of the file is scanned from so nothing there is counted twice. Blanked
// rather than cut, the same reason `withoutLineComments` above blanks instead
// of removing: findings are reported as line numbers.
const FRONTMATTER = /^---\r?\n[\s\S]*?\r?\n---\r?(?:\n|$)/;

function splitFrontmatter(text) {
    const m = FRONTMATTER.exec(text);
    if (!m) return { body: text, frontmatter: null };
    const block = m[0];
    const rest = text.slice(block.length);
    return {
        body: block.replace(/[^\n]/g, '') + rest,
        frontmatter: block + rest.replace(/[^\n]/g, ''),
    };
}

// The `<plugin>` rules live once, as PLUGIN_PATH in lib/stages.js, which
// lib/render.js prints into every stage agent's brief, and skills/fankeel/SKILL.md says word for word in `## Script paths`.
// Ten SKILL.md files carried them in four wordings before (2026-11-04), so a
// copy is refused rather than compared.
const ONE_PATH = 'One path, never a search';

function onePathFindings(file, text) {
    const at = text.split('\n').findIndex((l) => l.includes(ONE_PATH));
    if (at === -1) return [];
    return [{ tag: 'one-path', file, line: at + 1, fail: true, what: 'carries its own <plugin> rules; PLUGIN_PATH in lib/stages.js is the one copy' }];
}

function run(root) {
    const files = scanTargets(root);
    const refs = { scripts: [], flags: [] };
    const onePath = [];
    const pages = [];
    for (const file of files) {
        const rel = posix(path.relative(root, file));
        const text = fs.readFileSync(file, 'utf8');
        if (file.endsWith('.js')) {
            const found = references(withoutLineComments(text), rel);
            refs.scripts.push(...found.scripts);
            refs.flags.push(...found.flags);
            continue;
        }
        const { body, frontmatter } = splitFrontmatter(text);
        onePath.push(...onePathFindings(rel, text));
        pages.push(...referencePages(text, rel));
        const found = references(body, rel);
        refs.scripts.push(...found.scripts);
        refs.flags.push(...found.flags);
        if (frontmatter) {
            const fm = references(frontmatter, rel);
            refs.scripts.push(...fm.scripts.map((s) => Object.assign({}, s, { bare: false })));
            refs.flags.push(...fm.flags);
        }
    }

    const scriptsDir = path.join(root, 'scripts');
    let names = [];
    try {
        names = fs.readdirSync(scriptsDir).filter((n) => n.endsWith('.js'));
    } catch (e) {
        names = [];
    }
    const present = new Set(names);

    const accepted = new Map();
    for (const name of present) {
        accepted.set(name, acceptedFlags(fs.readFileSync(path.join(scriptsDir, name), 'utf8')));
    }
    // render.js adds one boolean option per probe at runtime, so its source never spells them.
    if (accepted.has('render.js')) {
        const probesDir = path.join(root, 'lib', 'probes');
        let probes = [];
        try {
            probes = fs.readdirSync(probesDir).filter((n) => n.endsWith('.js'));
        } catch (e) {
            probes = [];
        }
        for (const n of probes) {
            const m = fs.readFileSync(path.join(probesDir, n), 'utf8').match(/\bflag:\s*'([a-z][a-z0-9-]*)'/);
            if (m) accepted.get('render.js').add('--' + m[1]);
        }
    }

    const findings = classify({ refs, present, accepted, core: REQUIRED_CORE })
        .concat(onePath, missingPages(pages, (p) => fs.existsSync(path.join(root, p))));
    return { findings, scanned: { skills: files.length, scripts: present.size } };
}

function main(argv) {
    const { root } = parseArgs(argv);
    const { findings } = run(root);

    // exit code 由 fail 為真的 findings 決定，形狀照 scripts/docs-check.js:575-588。
    // empty-scan 是 classify() 回來的其中一條，不是這裡另外判的——同一件事判兩次，零個
    // 引用就會印出兩行說同一件事，而互相矛盾的報告比沒有報告更難用。
    const bad = findings.some((f) => f.fail);
    for (const f of findings) console.log(f.tag + ': ' + f.file + ':' + f.line + '  ' + f.what);
    process.exit(bad ? 1 : 0);
}

if (require.main === module) {
    main(process.argv.slice(2));
}

module.exports = { parseArgs, run };
