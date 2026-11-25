#!/usr/bin/env node
'use strict';
// scripts/mockup-match.js (mockup-2, design §8): does every pressable thing a
// mockup draws have a pressable counterpart on the real screen, block by block?
//
//   node scripts/mockup-match.js --pair <name> --mockup <dom.html> --survey <survey.md> [--map <json>]
//   node scripts/mockup-match.js --pair <name> --mockup <dom.html> --real <dom.html> [--map <json>]
//   node scripts/mockup-match.js --pair <name> --mockup <dom.html> --page <render.json page> [--map <json>]
//
// `--mockup` is the mockup's DOM after its own script ran — the `render.html`
// render.js writes beside the mockup's shot (fankeel-render-reviewer step 2) —
// because a mockup draws its rows from script and its source holds them only
// inside strings. <script> bodies are dropped before reading, so a block that is
// only there is "not in the mockup" (exit 2). The map, `.fankeel/mockup-match.json`
// (`--map`), names per pair every mockup `data-block`: in `blocks`, compared, or
// in `skip`, named and not compared; any other is `<block>: not in map`, a gap
// (design §8), so nothing is guessed. In `blocks`, which real block it is: `real.pane:
// "picks"` is the Pane's survey picks, drawn from `--survey` through parseSurvey
// (hooks/pane-survey.ts) and the Pane's own row builder (hooks/pane-status.ts
// pickRows); `real.block` is a `data-block` of a page's DOM, from `--real` or
// from `--page`, which runs render.js on that render.json page. A row is the
// outermost `row` element in the block; it is pressable when it or anything in
// it carries data-action or data-open; a Pane row when any segment has a press.
// One line per gap and exit 1; `mockup-match: <pair> — ok, …` and exit 0.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { parseArgsOrExit } = require('../lib/cli.js');

const ROOT = path.join(__dirname, '..');
const OPTIONS = {
    pair: { type: 'string' }, mockup: { type: 'string' }, survey: { type: 'string' }, real: { type: 'string' },
    page: { type: 'string' }, map: { type: 'string' },
    // Accepted and ignored, as render.js does.
    session: { type: 'string' },
};
const PRESS = /<[A-Za-z][\w-]*\b[^>]*\sdata-(?:action|open)\s*=/;
const PANE_INNER = 40;
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const usage = (message) => Object.assign(new Error(message), { usage: true });

// The markup with every <script>…</script> and <!-- … --> taken out.
function bare(html) {
    return String(html).replace(/<script\b[\s\S]*?<\/script\s*>/gi, '').replace(/<!--[\s\S]*?-->/g, '');
}

// [start, end) of the element whose open tag begins at `start`, counting open
// and close tags of its own name; null when it never closes.
function elementAt(html, start) {
    const tag = /^<([A-Za-z][\w-]*)/.exec(html.slice(start));
    if (!tag) return null;
    const re = new RegExp('<(/?)' + esc(tag[1]) + '\\b[^>]*>', 'gi');
    re.lastIndex = start;
    let depth = 0;
    let m;
    while ((m = re.exec(html))) {
        if (!m[1] && m[0].endsWith('/>')) continue;
        depth += m[1] ? -1 : 1;
        if (depth === 0) return [start, re.lastIndex];
    }
    return null;
}

// The first element outside any script carrying data-block="<name>", as text; null when none.
function blockOf(html, name) {
    const src = bare(html);
    const hit = new RegExp('data-block\\s*=\\s*["\']' + esc(name) + '["\']').exec(src);
    if (!hit) return null;
    const r = elementAt(src, src.lastIndexOf('<', hit.index));
    return r ? src.slice(r[0], r[1]) : null;
}

// Every distinct data-block name outside any script, in document order.
function blockNames(html) {
    const out = [];
    for (const m of bare(html).matchAll(/\sdata-block\s*=\s*["']([^"']+)["']/g)) if (!out.includes(m[1])) out.push(m[1]);
    return out;
}

// The outermost <tag> elements inside a block, in order, each `{ pressable }`.
function rowsIn(block, tag) {
    const out = [];
    const re = new RegExp('<' + esc(tag) + '\\b', 'gi');
    re.lastIndex = 1;
    let m;
    while ((m = re.exec(block))) {
        const r = elementAt(block, m.index);
        if (!r) break;
        out.push({ pressable: PRESS.test(block.slice(r[0], r[1])) });
        re.lastIndex = r[1];
    }
    return out;
}

// One block's gaps. A `list` block's mockup rows are samples: real row n is held
// to mockup row n, or to the last one past its end, and only an empty side is a
// count gap. Any other block is held row by row and its row count must match.
function compare(name, mock, real, list) {
    const gaps = [];
    if (list ? !mock.length !== !real.length : mock.length !== real.length) gaps.push(name + ': mockup ' + mock.length + ' rows, real ' + real.length);
    if (!mock.length) return gaps;
    const n = list ? real.length : Math.min(mock.length, real.length);
    for (let i = 0; i < n; i++) {
        if (mock[Math.min(i, mock.length - 1)].pressable && !real[i].pressable) gaps.push(name + ' row ' + (i + 1) + ': mockup pressable, real not');
    }
    return gaps;
}

// The Pane's survey picks from a survey.md's text, one `{ pressable }` a pick.
async function paneRows(text) {
    const { parseSurvey } = await import(pathToFileURL(path.join(ROOT, 'hooks', 'pane-survey.ts')).href);
    const { pickRows } = await import(pathToFileURL(path.join(ROOT, 'hooks', 'pane-status.ts')).href);
    return pickRows(parseSurvey(text), PANE_INNER).map((rows) => ({ pressable: rows.some((r) => r.segs.some((s) => !!s.press)) }));
}

// A render.json page's live DOM through scripts/render.js, with its viewport and
// ready selector, dumped to .fankeel/build/mockup-match/<page>/render.html.
function pageDom(name, renderJson) {
    const conf = JSON.parse(fs.readFileSync(renderJson, 'utf8'));
    const page = (conf.pages || []).find((p) => p.name === name);
    if (!page) throw usage('--page: no page ' + name + ' in ' + renderJson);
    const out = path.resolve('.fankeel', 'build', 'mockup-match', name);
    const url = /^https?:\/\//.test(page.url) ? page.url : path.resolve(path.dirname(renderJson), page.url);
    const args = [path.join(ROOT, 'scripts', 'render.js'), url, '--out', out];
    if (page.viewport) args.push('--viewport', page.viewport);
    if (page.ready) args.push('--ready', page.ready);
    const r = spawnSync(process.execPath, args, { encoding: 'utf8', windowsHide: true, timeout: 600000 });
    if (r.status !== 0) throw new Error('render.js ' + name + ': ' + String(r.stderr || (r.error && r.error.message) || r.status).trim());
    return fs.readFileSync(path.join(out, 'render.html'), 'utf8');
}

// Every gap of one pair. `real` is `{ survey }` for a Pane block, `{ html }` for a page block.
async function match(pair, mockHtml, real) {
    const named = new Set([...pair.blocks.map((b) => b.mockup), ...(pair.skip || [])]);
    const gaps = blockNames(mockHtml).filter((n) => !named.has(n)).map((n) => n + ': not in map');
    for (const b of pair.blocks) {
        const block = blockOf(mockHtml, b.mockup);
        if (block === null) throw usage(b.mockup + ': not in the mockup — give its DOM after script (render.js render.html), not its source');
        const mock = rowsIn(block, b.row);
        let got;
        if (b.real.pane === 'picks') {
            if (real.survey === undefined) throw usage(pair.name + ': the Pane side needs --survey <survey.md>');
            got = await paneRows(real.survey);
        } else {
            if (real.html === undefined) throw usage(pair.name + ': a page side needs --real <dom.html> or --page <name>');
            const r = blockOf(real.html, b.real.block);
            got = r === null ? [] : rowsIn(r, b.real.row || b.row);
        }
        gaps.push(...compare(b.mockup, mock, got, !!b.list));
    }
    return gaps;
}

async function main() {
    const { values: a } = parseArgsOrExit('mockup-match', process.argv.slice(2), OPTIONS);
    const map = JSON.parse(fs.readFileSync(path.resolve(a.map || path.join('.fankeel', 'mockup-match.json')), 'utf8'));
    const pairs = map.pairs || [];
    const pair = pairs.find((p) => p.name === a.pair);
    if (!pair) throw usage('--pair names one of: ' + pairs.map((p) => p.name).join(', '));
    const mockFile = a.mockup || pair.mockup;
    if (!mockFile) throw usage('--mockup <dom.html> is missing');
    const real = {};
    if (a.survey) real.survey = fs.readFileSync(path.resolve(a.survey), 'utf8');
    if (a.real) real.html = fs.readFileSync(path.resolve(a.real), 'utf8');
    else if (a.page) real.html = pageDom(a.page, path.resolve('.fankeel', 'render.json'));
    const gaps = await match(pair, fs.readFileSync(path.resolve(mockFile), 'utf8'), real);
    for (const g of gaps) process.stdout.write(g + '\n');
    if (gaps.length) return 1;
    process.stdout.write('mockup-match: ' + pair.name + ' — ok, ' + pair.blocks.length + ' blocks, every mockup pressable has a real one\n');
    return 0;
}

if (require.main === module) {
    main().then((code) => { process.exitCode = code; }, (e) => {
        process.stderr.write('mockup-match: ' + e.message + '\n');
        process.exitCode = e.usage || e.code === 'ENOENT' ? 2 : 1;
    });
}
module.exports = { bare, blockOf, blockNames, rowsIn, compare, match };
