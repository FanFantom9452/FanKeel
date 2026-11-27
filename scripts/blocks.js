#!/usr/bin/env node
'use strict';
// scripts/blocks.js: the page ↔ block ↔ route ↔ test table, generated from
// the source rather than written by hand (design 2026-11-27-station-v3 §10).
//
//   node scripts/blocks.js [--root <dir>] [--json]
//   node scripts/blocks.js [--root <dir>] --affected <page>
//   node scripts/blocks.js [--root <dir>] --range <a>..<b>
//
// `--affected` prints the page's covers whose block its source no longer has
// (`gone:`): a test guarding a removed or renamed block. It exits 1 when there
// is one. `--range` does that for every page whose `src` the range's changed
// paths reach (`pagesTouched`, lib/shots.js), as verify-map.js picks features.
//
// A page is a `.fankeel/render.json` page with `src`. Its blocks are the
// literal `data-block` attributes in the tracked files its `src` globs match;
// its routes are the `/station/…` literals passed as the first argument of a
// call (`fetch`, `getJson`, `usePoll`) in those files, and a block's routes
// are the ones named in the file that renders it. Its tests are the tracked
// test files whose header — the leading comments, blank lines and
// 'use strict' — carries `// covers: <page>#<block>`. A file with a line over
// GENERATED_LINE characters is a bundle and is not read; it is listed.
const fs = require('node:fs');
const path = require('node:path');
const { parseArgsOrExit } = require('../lib/cli.js');
const { execFileSync } = require('node:child_process');
const { loadTargets, pagesTouched } = require('../lib/shots.js');
const { trackedFiles } = require('../lib/tracked.js');

const SOURCE = /\.(?:[cm]?[jt]sx?|html|vue|svelte)$/i;
const TEST = /\.(?:test|spec)\.[cm]?[jt]sx?$/i;
const GENERATED_LINE = 2000;
// `data-block="x"`, `='x'`, `={"x"}`, `={'x'}`, `={`x`}`; not `[data-block=…]`,
// which is a selector naming a block rather than rendering one.
const BLOCK = /(?<![[\w-])data-block=(?:"([^"]+)"|'([^']+)'|\{\s*(?:"([^"]+)"|'([^']+)'|`([^`$]+)`)\s*\})/g;
const BRACE = /(?<![[\w-])data-block=\{/g;
// A call — not a method, so `url.startsWith('/station/…')` in a server is not
// a fetch — whose first argument is a `/station/` literal, possibly wrapped
// in parentheses.
const ROUTE = /(?<![.\w$])[A-Za-z_$][\w$]*\s*(?:<[^<>()]*>)?\(\s*(?:\(\s*)*(?:"(\/station\/[^"\n]*)"|'(\/station\/[^'\n]*)'|`(\/station\/[^`]*)`)(\s*\+)?/g;
const COVERS = /^\s*(?:\/\/|\/\*+|\*|#)\s*covers:\s*(.*?)\s*(?:\*\/)?\s*$/;
const HEADER = /^\s*(?:$|\/\/|\/\*|\*|#!|['"]use strict['"];?\s*$)/;
const ITEM = /^([A-Za-z0-9_-]+)#([^#]+)$/;

const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
const lineAt = (text, i) => text.slice(0, i).split('\n').length;

function load(root) {
    return loadTargets(path.join(root, '.fankeel', 'render.json'));
}

function readText(root, rel) {
    try {
        return fs.readFileSync(path.join(root, rel), 'utf8');
    } catch (e) {
        if (e.code === 'ENOENT') return null;
        throw e;
    }
}

function scanSource(text) {
    const blocks = [];
    const routes = [];
    let braced = 0;
    for (const m of text.matchAll(BLOCK)) {
        if (m[3] || m[4] || m[5]) braced++;
        blocks.push({ name: m[1] || m[2] || m[3] || m[4] || m[5], line: lineAt(text, m.index) });
    }
    const dynamic = [...text.matchAll(BRACE)].length - braced;
    for (const m of text.matchAll(ROUTE)) {
        let route = (m[1] || m[2] || m[3]).replace(/\$\{[^}]*\}/g, '*');
        const q = route.indexOf('?');
        if (q >= 0) route = route.slice(0, q);
        else if (m[4] && route.endsWith('/')) route += '*';
        routes.push({ route, line: lineAt(text, m.index) });
    }
    return { blocks, routes, dynamic };
}

function coversOf(text) {
    const out = [];
    const lines = String(text).split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
        const m = COVERS.exec(lines[i]);
        if (m) {
            for (const item of m[1].split(/[\s,]+/).filter(Boolean)) out.push({ item, line: i + 1 });
            continue;
        }
        if (!HEADER.test(lines[i])) break;
    }
    return out;
}

function table(root, targets) {
    const found = trackedFiles(root);
    const files = found ? found.files.map((f) => String(f).replace(/\\/g, '/')) : [];
    const warnings = [];
    if (!found) warnings.push('could not list the tracked files under ' + root + ', so no page was read');
    else {
        if (found.truncated) warnings.push('the file list was cut short, so some files were not read');
        if (found.unlistable) warnings.push(found.unlistable + ' director' + (found.unlistable === 1 ? 'y' : 'ies') + ' could not be listed, so files in them were not read');
    }
    const skipped = [];
    const scans = new Map();
    const scanOf = (rel) => {
        if (scans.has(rel)) return scans.get(rel);
        const text = readText(root, rel);
        if (text === null) warnings.push('tracked file not on disk: ' + rel);
        let s = null;
        if (text !== null && text.split('\n').some((l) => l.length > GENERATED_LINE)) {
            skipped.push(rel);
        } else if (text !== null) {
            s = scanSource(text);
            if (s.dynamic) warnings.push(rel + ': ' + s.dynamic + ' data-block value' + (s.dynamic === 1 ? '' : 's') + ' built at run time, not read');
        }
        scans.set(rel, s);
        return s;
    };
    // One match per distinct glob: render.json repeats the same globs on
    // most pages, and matchesGlob compiles its pattern on every call.
    const sources = files.filter((f) => SOURCE.test(f) && !TEST.test(f));
    const hits = new Map();
    const hitsOf = (g) => {
        if (!hits.has(g)) hits.set(g, new Set(sources.filter((f) => path.posix.matchesGlob(f, g))));
        return hits.get(g);
    };
    const pages = [];
    for (const [name, globs] of targets.src) {
        const page = { page: name, blocks: [], routes: [], covers: [] };
        const byBlock = new Map();
        const byRoute = new Map();
        for (const rel of sources) {
            if (!globs.some((g) => hitsOf(g).has(rel))) continue;
            const s = scanOf(rel);
            if (!s) continue;
            for (const r of s.routes) {
                if (!byRoute.has(r.route)) {
                    byRoute.set(r.route, { route: r.route, where: [] });
                    page.routes.push(byRoute.get(r.route));
                }
                byRoute.get(r.route).where.push(rel + ':' + r.line);
            }
            const here = [...new Set(s.routes.map((r) => r.route))];
            for (const b of s.blocks) {
                if (!byBlock.has(b.name)) {
                    byBlock.set(b.name, { block: b.name, where: [], routes: [], tests: [] });
                    page.blocks.push(byBlock.get(b.name));
                }
                const row = byBlock.get(b.name);
                row.where.push(rel + ':' + b.line);
                for (const r of here) if (!row.routes.includes(r)) row.routes.push(r);
            }
        }
        pages.push(page);
    }
    const byName = new Map(pages.map((p) => [p.page, p]));
    for (const rel of files) {
        if (!TEST.test(rel)) continue;
        const text = readText(root, rel);
        if (text === null) {
            warnings.push('tracked file not on disk: ' + rel);
            continue;
        }
        for (const c of coversOf(text)) {
            const at = rel + ':' + c.line;
            const m = ITEM.exec(c.item);
            if (!m) {
                warnings.push(at + ': covers "' + c.item + '" is not <page>#<block>');
                continue;
            }
            const page = byName.get(m[1]);
            if (!page) {
                warnings.push(at + ': covers names page "' + m[1] + '", which has no src in render.json');
                continue;
            }
            page.covers.push({ block: m[2], test: at });
            const row = page.blocks.find((b) => b.block === m[2]);
            if (row) row.tests.push(at);
        }
    }
    return { pages, warnings, skipped };
}

function tableText(model) {
    const sum = (key) => model.pages.reduce((n, p) => n + p[key].length, 0);
    const cell = (list) => (list.length ? list.join(', ') : '—');
    const out = ['fankeel blocks — ' + plural(model.pages.length, 'page') + ', ' + plural(sum('blocks'), 'block')
        + ', ' + plural(sum('routes'), 'route') + ', ' + plural(sum('covers'), 'cover')];
    out.push('| page | block | where | routes | tests |', '|---|---|---|---|---|');
    for (const p of model.pages) {
        if (!p.blocks.length) out.push('| ' + p.page + ' | — | — | ' + cell(p.routes.map((r) => r.route)) + ' | — |');
        for (const b of p.blocks) out.push('| ' + p.page + ' | ' + b.block + ' | ' + cell(b.where) + ' | ' + cell(b.routes) + ' | ' + cell(b.tests) + ' |');
    }
    for (const w of model.warnings) out.push('warn: ' + w);
    if (model.skipped.length) {
        out.push('skipped: ' + plural(model.skipped.length, 'generated file') + ' (a line over ' + GENERATED_LINE + ' characters): ' + model.skipped.join(', '));
    }
    return out.join('\n');
}

function affected(model, page) {
    const p = model.pages.find((x) => x.page === page);
    if (!p) return null;
    const have = new Set(p.blocks.map((b) => b.block));
    return {
        page,
        gone: p.covers.filter((c) => !have.has(c.block)),
        guards: p.covers.filter((c) => have.has(c.block)),
        unguarded: p.blocks.filter((b) => !b.tests.length).map((b) => b.block),
    };
}

function affectedText(a) {
    const out = ['fankeel blocks --affected ' + a.page + ' — ' + a.gone.length + ' gone, ' + a.guards.length + ' guarded, ' + a.unguarded.length + ' unguarded'];
    for (const c of a.gone) out.push('gone: ' + a.page + '#' + c.block + ' — ' + c.test);
    for (const c of a.guards) out.push('guards: ' + a.page + '#' + c.block + ' — ' + c.test);
    if (a.unguarded.length) out.push('unguarded: ' + a.unguarded.map((b) => a.page + '#' + b).join(', '));
    if (a.gone.length) out.push('', 'A gone: test covers a block this page no longer renders: point its covers: line at the new name, or retire the test.');
    return out.join('\n');
}

function main(argv) {
    const { values } = parseArgsOrExit('blocks', argv, {
        root: { type: 'string' }, json: { type: 'boolean' }, affected: { type: 'string' }, range: { type: 'string' },
    });
    const root = path.resolve(values.root || process.cwd());
    const asked = values.affected !== undefined || values.range !== undefined;
    const loaded = load(root);
    if (!loaded) return { text: 'fankeel blocks: no .fankeel/render.json under ' + root + ', so there are no pages to read.', code: asked ? 2 : 0 };
    if (loaded.refusal) return { text: 'fankeel blocks: ' + loaded.refusal, code: 2 };
    const model = table(root, loaded.targets);
    if (values.affected !== undefined) {
        const a = affected(model, values.affected);
        if (!a) return { text: 'fankeel blocks: render.json has no page "' + values.affected + '" with a src; it has ' + model.pages.map((p) => p.page).join(', '), code: 2 };
        return { text: affectedText(a), code: a.gone.length ? 1 : 0 };
    }
    if (values.range !== undefined) {
        let changed;
        try {
            changed = execFileSync('git', ['diff', '--name-only', '--relative', values.range],
                { windowsHide: true, cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split(/\r?\n/).filter(Boolean);
        } catch (e) {
            return { text: 'fankeel blocks: git could not read ' + values.range, code: 2 };
        }
        const pages = pagesTouched(loaded.targets, changed);
        if (!pages.length) return { text: 'fankeel blocks --range ' + values.range + " — no render.json page's src reaches the changed paths", code: 0 };
        const all = pages.map((p) => affected(model, p));
        return { text: all.map(affectedText).join('\n\n'), code: all.some((a) => a.gone.length) ? 1 : 0 };
    }
    if (values.json) return { text: JSON.stringify(model, null, 2), code: 0 };
    return { text: tableText(model), code: 0 };
}

if (require.main === module) {
    const r = main(process.argv.slice(2));
    process.stdout.write(r.text + '\n');
    process.exitCode = r.code;
}

module.exports = { load, scanSource, coversOf, table, tableText, affected, affectedText, main, GENERATED_LINE };
