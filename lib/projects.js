'use strict';
// `.fankeel/projects.json`: the project list a registry may keep beside it,
// one per workspace (docs/90-agent/todo/record-6.md;
// docs/90-agent/judgements/2026-11-13-home-repo-followup.md §五). Each row
// names a project, where it is — an absolute path outside the registry's
// folder included — what it is for, its kind and its remote.
//
// Optional, and the default is its absence: with no file, `readProjects` is
// null and every caller does exactly what it did before the list existed.
// A name on the list wins over a directory of the same name under the root.
//
// This file never requires lib/docs.js: docs.js requires it.
const fs = require('node:fs');
const path = require('node:path');

const slash = (p) => String(p).replace(/\\/g, '/');
const norm = (p) => {
    const r = slash(path.resolve(p)).replace(/\/+$/, '');
    return process.platform === 'win32' ? r.toLowerCase() : r;
};
const isDir = (p) => {
    try { return fs.statSync(p).isDirectory(); } catch (e) { return false; }
};

function listPath(registryRoot) {
    return path.join(registryRoot, '.fankeel', 'projects.json');
}

// A file that does not parse reads as no file: a broken list must not
// refuse a start that a missing one would have let through.
function readProjects(registryRoot) {
    if (!registryRoot) return null;
    let raw;
    try { raw = fs.readFileSync(listPath(registryRoot), 'utf8'); } catch (e) { return null; }
    let o;
    try { o = JSON.parse(raw.replace(/^\uFEFF/, '')); } catch (e) { return null; }
    if (!o || !Array.isArray(o.projects)) return null;
    return o.projects
        .filter((r) => r && typeof r.name === 'string' && r.name.trim() && typeof r.path === 'string' && r.path.trim())
        .map((r) => ({
            name: r.name.trim(),
            path: path.resolve(registryRoot, r.path.trim()),
            purpose: typeof r.purpose === 'string' ? r.purpose : '',
            kind: typeof r.kind === 'string' ? r.kind : '',
            remote: typeof r.remote === 'string' && r.remote.trim() ? r.remote.trim() : null,
        }));
}

// The row an entry means: an absolute path at or under a row's path, or a
// relative value whose first segment is a row's name — `name/src/a.js` is
// that project, the way a claim's first segment is under the root.
function rowFor(list, entry) {
    if (!Array.isArray(list) || typeof entry !== 'string' || !entry.trim()) return null;
    const e = slash(entry.trim()).replace(/^\.\//, '').replace(/\/+$/, '');
    if (path.isAbsolute(entry) || /^[A-Za-z]:\//.test(e)) {
        const n = norm(e);
        return list.find((r) => {
            const p = norm(r.path);
            return n === p || n.startsWith(p + '/');
        }) || null;
    }
    const head = e.split('/')[0].toLowerCase();
    return list.find((r) => r.name.toLowerCase() === head) || null;
}

function distance(a, b) {
    const row = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
        let prev = row[0];
        row[0] = i;
        for (let j = 1; j <= b.length; j++) {
            const keep = row[j];
            row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
            prev = keep;
        }
    }
    return row[b.length];
}

function closest(name, names) {
    const want = String(name || '').toLowerCase();
    let best = null;
    let bestD = Infinity;
    for (const n of new Set(names || [])) {
        const d = distance(want, String(n).toLowerCase());
        if (d < bestD) { best = n; bestD = d; }
    }
    return best;
}

function diskNames(registryRoot) {
    try {
        return fs.readdirSync(registryRoot, { withFileTypes: true })
            .filter((d) => d.isDirectory() && !d.name.startsWith('.') && d.name !== 'node_modules')
            .map((d) => d.name)
            .sort();
    } catch (e) {
        return [];
    }
}

// docs-17: a project under this registry that keeps a registry of its own.
// A session opened inside the project joins that one (lib/registry.js
// findStateRoot, the nearest `.fankeel/sessions/`), a session opened here
// joins this one, and neither sees the other's sessions. Said, never refused.
function twoRegistries(registryRoot, projectRoot) {
    if (!registryRoot || !projectRoot) return null;
    const reg = path.resolve(registryRoot);
    const proj = path.resolve(projectRoot);
    const rel = path.relative(reg, proj);
    if (!rel || rel === '..' || rel.startsWith('..' + path.sep) || path.isAbsolute(rel)) return null;
    if (!isDir(path.join(proj, '.fankeel', 'sessions'))) return null;
    return 'two registries: ' + slash(path.join(reg, '.fankeel', 'sessions')) + ' (this task) and '
        + slash(path.join(proj, '.fankeel', 'sessions')) + ' — 兩邊的 session 互相看不到; a session opened inside '
        + slash(proj) + ' joins that one';
}

module.exports = { listPath, readProjects, rowFor, closest, diskNames, twoRegistries };
