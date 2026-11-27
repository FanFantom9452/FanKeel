'use strict';

// docs/90-agent/todo/design-23.md：來源去向表的 HTML 頁，依來源、層、狀態篩選。
// 資料內嵌在頁裡，file:// 直接開；build.js 在這支存在時呼叫 page(rows)。
// 語料的文字只當資料：表格一律用 textContent 填，不當 HTML。

function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function select(rows, key, label) {
    const values = [...new Set(rows.map((r) => r[key]))].sort();
    return '<label>' + label + ' <select data-key="' + key + '"><option value="">全部</option>' +
        values.map((v) => '<option>' + esc(v) + '</option>').join('') + '</select></label>';
}

const CSS = `
body { font: 14px/1.5 system-ui, "Noto Sans TC", sans-serif; margin: 0; color: #1d2421; background: #f7f8f7; }
header { position: sticky; top: 0; background: #fff; border-bottom: 1px solid #d8ddda; padding: 12px 16px; z-index: 1; }
h1 { font-size: 18px; margin: 0 0 4px; }
.sub { margin: 0 0 8px; color: #59635e; }
.filters { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
select, input { font: inherit; padding: 4px 8px; border: 1px solid #b9c2bd; border-radius: 6px; background: #fff; }
#count { color: #59635e; }
table { border-collapse: collapse; width: 100%; }
th, td { text-align: left; vertical-align: top; padding: 6px 8px; border-bottom: 1px solid #e3e7e5; }
th { background: #eef1ef; font-weight: 600; }
td:nth-child(6) { max-width: 40em; }
td:nth-child(1), td:nth-child(7) { font-family: ui-monospace, Consolas, monospace; font-size: 12px; word-break: break-all; }
tr.source td { background: #f1f5ff; }
td[data-state="已收進"] { color: #1f6f3f; }
td[data-state="排除"] { color: #8a3b2e; }
td[data-state="待決"] { color: #8a6200; font-weight: 600; }
td[data-state="沒讀到"] { color: #5b5f80; }
`;

const CLIENT = `
const rows = JSON.parse(document.getElementById('data').textContent);
const body = document.getElementById('rows');
const count = document.getElementById('count');
const controls = Array.from(document.querySelectorAll('[data-key]'));
const COLS = ['id', 'source', 'state', 'layer', 'trigger', 'text', 'where', 'note'];
function draw() {
  const want = {};
  for (const c of controls) if (c.value) want[c.dataset.key] = c.value;
  const q = (want.q || '').toLowerCase();
  const hit = rows.filter((r) => ['source', 'layer', 'state'].every((k) => !want[k] || r[k] === want[k])
    && (!q || COLS.some((k) => String(r[k]).toLowerCase().includes(q))));
  body.replaceChildren(...hit.map((r) => {
    const tr = document.createElement('tr');
    tr.className = r.kind;
    for (const k of COLS) {
      const td = document.createElement('td');
      td.textContent = r[k];
      if (k === 'state') td.dataset.state = r[k];
      tr.append(td);
    }
    return tr;
  }));
  const by = {};
  for (const r of hit) by[r.state] = (by[r.state] || 0) + 1;
  count.textContent = hit.length + ' 列　' + Object.entries(by).map(([k, v]) => k + ' ' + v).join('　');
}
for (const c of controls) c.addEventListener('input', draw);
draw();
`;

function page(rows) {
    const data = JSON.stringify(rows).replace(/</g, '\\u003c');
    return '<!doctype html>\n<html lang="zh-Hant">\n<head>\n<meta charset="utf-8">\n' +
        '<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>設計來源去向表</title>\n' +
        '<style>' + CSS + '</style>\n</head>\n<body>\n<header>\n<h1>設計來源去向表</h1>\n' +
        '<p class="sub">程式生成（design-sources/build.js），不要手改。共 ' + rows.length + ' 列，一列一條規則或一個來源。</p>\n' +
        '<div class="filters">' + select(rows, 'source', '來源') + select(rows, 'layer', '層') + select(rows, 'state', '狀態') +
        '<label>找字 <input type="search" data-key="q"></label><span id="count"></span></div>\n</header>\n' +
        '<table>\n<thead><tr><th>id</th><th>來源</th><th>狀態</th><th>層</th><th>觸發</th><th>內文</th><th>在哪</th><th>備註</th></tr></thead>\n' +
        '<tbody id="rows"></tbody>\n</table>\n' +
        '<script type="application/json" id="data">' + data + '</script>\n<script>' + CLIENT + '</script>\n</body>\n</html>\n';
}

module.exports = { page };
