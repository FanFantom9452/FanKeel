'use strict';
// The gate's mockup page for a paired phone (docs/90-agent/todo/phone-html-2.md):
// the files an HTML page under .fankeel/build/ loads, served by the station at
// /station/page/<session>/<path from the project root> so a phone on the
// tailnet can open what tune.js serves on 127.0.0.1 only. The path after the
// session is the project-relative one, so a relative `href="../../assets/x.css"`
// in the page resolves to the same file it does on disk.
const fs = require('node:fs');
const path = require('node:path');

// View only: no script runs in these pages. That is also why they carry no tune
// overlay, and why a mockup's own code never runs with a paired phone's cookie.
const CSP = "script-src 'none'";
const TYPES = {
    '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
    '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
    '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2',
};
const ROUTE = /^\/station\/page\/([0-9A-Za-z-]+)\/(.+)$/;
const BUILD_URL = /https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\/(?:[^\s"'<>`)\]]*?\/)?(\.fankeel\/build\/[^\s"'<>`)\]]+)/g;

function within(base, file) {
    const r = path.relative(base, file);
    return r !== '' && r !== '..' && !r.startsWith('..' + path.sep) && !path.isAbsolute(r);
}

// The file a request for `rel` may read, or null. Under .fankeel/build/ any
// of TYPES; elsewhere in the project only a stylesheet, and not one in a hidden
// directory or node_modules. A symlink that leads out of the root is out.
function pageFile(root, rel) {
    if (typeof rel !== 'string' || !rel || rel.includes('\0') || rel.includes('\\')) return null;
    const base = path.resolve(root);
    const file = path.resolve(base, rel);
    if (!within(base, file)) return null;
    const type = TYPES[path.extname(file).toLowerCase()];
    if (!type) return null;
    const parts = path.relative(base, file).split(path.sep);
    const build = parts[0] === '.fankeel' && parts[1] === 'build';
    const hidden = parts.some((p) => p.startsWith('.') || p === 'node_modules');
    // A judgement's page (scripts/judge.js record) sits beside its record in a
    // directory named judgements, wherever the project's docs bucket puts it.
    const judged = type === TYPES['.html'] && parts.length > 1 && parts[parts.length - 2] === 'judgements' && !hidden;
    if (!build && !judged && (type !== TYPES['.css'] || hidden)) return null;
    let real;
    try {
        real = fs.realpathSync(file);
        if (!fs.statSync(real).isFile() || !within(fs.realpathSync(base), real)) return null;
    } catch (e) {
        return null;
    }
    return { file: real, type };
}

function pagePath(id, rel) {
    return '/station/page/' + encodeURIComponent(id) + '/' + String(rel).split('/').map(encodeURIComponent).join('/');
}

// The route a file is served at, relative to the root the station serves from,
// or null where the file is the root itself, outside it or on another drive:
// a route that climbs out is one `pageFile` refuses, so none is printed.
function routeOf(root, file) {
    const r = path.relative(path.resolve(root), path.resolve(file));
    if (!within(path.resolve(root), path.resolve(file))) return null;
    return r.split(path.sep).join('/');
}

function parseRoute(pathname) {
    const m = ROUTE.exec(String(pathname || ''));
    if (!m) return null;
    try {
        return { id: m[1], rel: decodeURIComponent(m[2]) };
    } catch (e) {
        return null;
    }
}

// Chat and gate text names a page by the url tune.js printed. When that url's
// path holds .fankeel/build/ it names a file the station can serve; the rest
// of the text, and any url that does not, is left as written.
function rewriteLinks(text, id) {
    return String(text).replace(BUILD_URL, (all, rel) => {
        const m = /^(.*?)([.,;:!?]*)$/.exec(rel);
        let clean = m[1];
        try {
            clean = decodeURIComponent(clean);
        } catch (e) {
            clean = m[1];
        }
        return pagePath(id, clean) + m[2];
    });
}

// The design report's `spec:` page, as the route that serves it.
function mockupHref(id, spec) {
    return /^\.fankeel\/build\/.+\.html$/.test(String(spec || '')) ? pagePath(id, spec) : null;
}

module.exports = { CSP, pageFile, pagePath, parseRoute, rewriteLinks, mockupHref, routeOf };
