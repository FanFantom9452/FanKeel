'use strict';

// 版型截圖集的 HTML 畫廊：依類別分組，一張卡一筆。純靜態、無 script（station CSP 擋 script；inline style 同 html.js 可用）。
// 跑法：node skeletons-html.js --out <dir> [--raw <dir>]（或設環境變數 SKELETONS_OUT、SKELETONS_RAW）
const fs = require('node:fs');
const path = require('node:path');

function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const CSS = `
body { font: 14px/1.5 system-ui, "Noto Sans TC", sans-serif; margin: 0; color: #1d2421; background: #f7f8f7; }
header { background: #fff; border-bottom: 1px solid #d8ddda; padding: 12px 16px; }
h1 { font-size: 18px; margin: 0 0 4px; }
h2 { font-size: 16px; margin: 24px 16px 8px; }
.sub { margin: 0; color: #59635e; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; padding: 0 16px; }
.card { background: #fff; border: 1px solid #d8ddda; border-radius: 8px; overflow: hidden; }
.card img { display: block; width: 100%; height: 170px; object-fit: cover; object-position: top; background: #eef1ef; }
.card div { padding: 8px 10px; }
.card b { display: block; }
.meta { color: #59635e; font-size: 12px; }
.card p { margin: 4px 0 0; }
.card .rv { color: #3b4540; }
details { margin: 24px 16px; }
summary { cursor: pointer; font-weight: 600; }
details li { margin: 6px 0; }
`;

function card(r, ext) {
    const e = (ext && ext[r.id]) || 'png';
    return '<article class="card"><img loading="lazy" src="skeletons/' + esc(r.id) + '.' + e + '" alt="' + esc(r.product) + '">' +
        '<div><b><a href="' + esc(r.url) + '">' + esc(r.product) + '</a></b>' +
        '<span class="meta">' + esc(r.license) + '　' + esc(r.shotAt) + '</span>' +
        '<p>' + esc(r.seen) + '</p>' + (r.review ? '<p class="rv">' + esc(r.review) + '</p>' : '') + '</div></article>';
}

function dropped(r) {
    return '<li><b>' + esc(r.category) + '</b> <a href="' + esc(r.url) + '">' + esc(r.product) + '</a>：' + esc(r.excludeReason || '') + '</li>';
}

function page(rows, opts) {
    const names = (opts && opts.names) || {};
    const ext = (opts && opts.ext) || {};
    const out = rows.filter((r) => r.verdict === 'exclude');
    const kept = rows.filter((r) => r.verdict !== 'exclude');
    const cats = [...new Set(kept.map((r) => r.category))].sort((a, b) => a - b);
    const body = cats.map((c) => {
        const mine = kept.filter((r) => r.category === c);
        return '<h2>' + esc(c) + '. ' + esc(names[c] || '') + '（' + mine.length + '）</h2>\n<section class="grid">' +
            mine.map((r) => card(r, ext)).join('\n') + '</section>';
    }).join('\n');
    return '<!doctype html>\n<html lang="zh-Hant">\n<head>\n<meta charset="utf-8">\n' +
        '<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>版型截圖集</title>\n' +
        '<style>' + CSS + '</style>\n</head>\n<body>\n<header><h1>版型截圖集</h1>' +
        '<p class="sub">保留 ' + kept.length + ' 張，分 ' + cats.length + ' 類；排除 ' + out.length + ' 張收在最下方。程式生成（skeletons-html.js），不要手改。</p></header>\n' +
        body + (out.length ? '\n<details><summary>已排除 ' + out.length + ' 張（不重拍；原因如下）</summary><ul>\n' +
            out.map(dropped).join('\n') + '</ul></details>' : '') + '\n</body>\n</html>\n';
}

function arg(name, def) {
    const i = process.argv.indexOf('--' + name);
    return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : def;
}

function main() {
    const root = path.resolve(__dirname, '..', '..', '..', '..');
    const out = arg('out', process.env.SKELETONS_OUT);
    if (!out) {
        console.error('usage: node skeletons-html.js --out <dir> [--raw <dir>]  (or env SKELETONS_OUT / SKELETONS_RAW)');
        process.exit(1);
    }
    const raw = arg('raw', process.env.SKELETONS_RAW || path.join(root, '.fankeel', 'tmp', 'design-skeletons', 'raw'));
    const rows = fs.readFileSync(path.join(__dirname, 'skeletons.jsonl'), 'utf8').trim().split(/\r?\n/).map((l) => JSON.parse(l));
    const names = {};
    for (const l of fs.readFileSync(path.join(__dirname, 'skeletons.md'), 'utf8').split(/\r?\n/)) {
        const h = /^##\s+(\d+)\.\s*(.+?)\s*$/.exec(l);
        if (h) names[Number(h[1])] = h[2];
    }
    fs.mkdirSync(path.join(out, 'skeletons'), { recursive: true });
    const ext = {};
    for (const r of rows.filter((x) => x.verdict !== 'exclude')) {
        const thumb = r.thumb && path.join(root, r.thumb);
        const src = thumb && fs.existsSync(thumb) ? thumb : path.join(raw, r.file);
        if (!fs.existsSync(src)) continue;
        ext[r.id] = path.extname(src).slice(1);
        fs.copyFileSync(src, path.join(out, 'skeletons', r.id + '.' + ext[r.id]));
    }
    fs.writeFileSync(path.join(out, 'skeletons.html'), page(rows, { names, ext }));
    console.log('wrote ' + path.join(out, 'skeletons.html') + ' (' + rows.length + ' rows, ' + Object.keys(ext).length + ' images)');
}

if (require.main === module) main();

module.exports = { page };
