'use strict';
// render-gate §2: which changed files draw a screen. `ui` and `maybe` are both
// reviewed; `maybe` is an ambiguous .js/.ts with no evidence either way, kept
// apart so the false-positive rate on a real tree can be counted.
const fs = require('node:fs');
const path = require('node:path');

const UI_EXT = /\.(html?|css|scss|sass|less|jsx|tsx|vue|svelte|astro|ejs|hbs|njk|pug|liquid|png|jpe?g|gif|webp|svg|ico|avif|woff2?|ttf|otf)$/i;
const SCRIPT_EXT = /\.(m?[jt]s|c[jt]s)$/i;
const NON_UI = /(^|\/)(docs?|tests?|__tests__|spec|e2e|\.github|\.gitea|\.fankeel|node_modules)\/|\.(test|spec)\.[cm]?[jt]sx?$/i;
const EVIDENCE = [
    /\bdocument\s*\./, /\bwindow\s*\./, /\.innerHTML\b/, /\bcreateElement\s*\(/,
    /from\s+['"](?:react|preact|vue|svelte|solid-js|lit|@angular\/[\w-]+)['"]/,
    /require\(\s*['"](?:react|preact|vue|svelte|solid-js|lit)['"]\s*\)/,
];

function kindOf(rel, text, o) {
    const opts = o || {};
    const f = String(rel).replace(/\\/g, '/');
    if ((opts.untraced || []).some((g) => path.posix.matchesGlob(f, g)) || NON_UI.test(f)) return 'skip';
    if (UI_EXT.test(f)) return 'ui';
    if (!SCRIPT_EXT.test(f)) return 'skip';
    if ((opts.scriptRefs && opts.scriptRefs.has(path.posix.basename(f))) || EVIDENCE.some((re) => re.test(text || ''))) return 'ui';
    return 'maybe';
}

// Only "not there / not a file" reads as no text; EACCES and the like surface, since a file we cannot read must not quietly become `maybe`.
const ABSENT = new Set(['ENOENT', 'EISDIR', 'ENOTDIR']);

function readText(file) {
    try { return fs.readFileSync(file, 'utf8'); } catch (e) {
        if (ABSENT.has(e.code)) return '';
        throw e;
    }
}

// The file names `<script src>` points at, from the .html files in `dir` and its parent.
function scriptRefs(dir) {
    const refs = new Set();
    for (const d of [dir, path.dirname(dir)]) {
        let names;
        try { names = fs.readdirSync(d).filter((n) => /\.html?$/i.test(n)); } catch (e) { if (ABSENT.has(e.code)) continue; throw e; }
        for (const n of names) {
            for (const m of readText(path.join(d, n)).matchAll(/<script\b[^>]*\ssrc=["']([^"']+)["']/gi)) refs.add(path.posix.basename(m[1].split(/[?#]/)[0]));
        }
    }
    return refs;
}

module.exports = { kindOf, readText, scriptRefs };
