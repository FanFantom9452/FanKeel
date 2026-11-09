'use strict';
// A page built from the station's real stylesheets, laid out by scripts/render.js
// at a viewport, with one function run inside it. The station's rendered pages
// need a server and fixtures; a layout question about one block does not, so a
// test hands this its markup and reads back what the page measured.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const tmp = require('./tmp.js');

const ASSETS = path.join(__dirname, '..', 'assets', 'station');
const RENDER = path.join(__dirname, '..', 'scripts', 'render.js');

// o.measure is the source text of a function. It runs once, synchronously, at
// the end of <body>: stylesheets in <head> block scripts, so layout is current.
// Its result is stored URI-encoded in a <script id="probe-out"> that render.js's
// DOM dump (render.html) carries back.
function probe(o) {
    const dir = tmp('fankeel-probe-');
    const sheets = (o.css || []).map((f) => '<link rel="stylesheet" href="' + pathToFileURL(path.join(ASSETS, f)).href + '">').join('');
    const run = '<script>(function () { var out; try { out = (' + (o.measure || 'function () { return null; }') + ')(); }'
        + ' catch (e) { out = { error: String(e) }; }'
        + ' var s = document.createElement("script"); s.type = "application/json"; s.id = "probe-out";'
        + ' s.textContent = encodeURIComponent(JSON.stringify(out === undefined ? null : out));'
        + ' document.body.appendChild(s); })();</script>';
    const html = '<!doctype html><html lang="zh-Hant" data-style="keel"' + (o.theme ? ' data-theme="' + o.theme + '"' : '') + '><head><meta charset="utf-8">'
        + sheets + '</head><body' + (o.bodyClass ? ' class="' + o.bodyClass + '"' : '') + '>' + o.body + run + '</body></html>';
    const file = path.join(dir, 'page.html');
    fs.writeFileSync(file, html);
    const r = spawnSync(process.execPath, [RENDER, file, '--layout', '--viewport', o.viewport || '1600,1000', '--out', dir],
        { encoding: 'utf8', windowsHide: true, timeout: 120000 });
    if (r.status !== 0) throw new Error('render.js exited ' + r.status + ': ' + r.stderr + r.stdout);
    const dom = fs.readFileSync(path.join(dir, 'render.html'), 'utf8');
    const m = /<script[^>]*id="probe-out"[^>]*>([\s\S]*?)<\/script>/.exec(dom);
    return {
        layout: JSON.parse(fs.readFileSync(path.join(dir, 'render.layout.json'), 'utf8')),
        out: m ? JSON.parse(decodeURIComponent(m[1])) : null,
    };
}

module.exports = { probe };
