'use strict';
// gate-report §2 (docs/99-archive/2026-11-28-gate-report-design.md): lib/mdhtml.js is the one
// md→HTML renderer. mdToHtml moved here from lib/judgepage.js unchanged; reportHtml draws a gate report.
const test = require('node:test');
const assert = require('node:assert/strict');
const mdhtml = require('../lib/mdhtml.js');
const judgepage = require('../lib/judgepage.js');

test('judgepage draws through lib/mdhtml.js: one mdToHtml, the same output', () => {
    assert.equal(judgepage.mdToHtml, mdhtml.mdToHtml);
    assert.equal(mdhtml.mdToHtml('# T\n\n- one\n- `two`\n'), '<h1>T</h1>\n<ul><li>one</li><li><code>two</code></li></ul>');
    assert.equal(mdhtml.esc('<a href="x">&\''), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;');
    assert.equal(mdhtml.inline('**b** [ok](docs/x.md)'), '<strong>b</strong> <a href="docs/x.md">ok</a>');
});

// task-20261127T211413's own survey (.fankeel/build/task-20261127T211413/survey.md), which has no `##`:
// its path:line list, its modules: list (60 entries there; one pattern here), its field lines, its
// reads: block and the gate block it ends in. Lines copied as written, a few cut for length.
const SURVEY = [
    '# Survey：gate 只印 station 連結＋共用報告渲染器；Pane SVG build 進度條',
    '',
    '結論：要改的地方兩份判決都已點名，行號在 worktree HEAD da80d83d1 上重新核對過，全部對得上。',
    '',
    '> fankeel map — 3829 markdown files, 51 planned, not built, 963 retired, 1316 undeclared（snapshot of HEAD da80d83d1）',
    '',
    '- scripts/await.js:366 — handoff 行叫主控「print this path」，md 路徑就是從這裡印出來的。',
    '- scripts/await.js:409-415 — `pageLine` 只在 probe 通時印 `page:`，從來不印 `phone:`。',
    '- lib/stages.js:891-892、:900、:939 — `LINK_RULE`、`REPORT_RULE`、`SURVEY_LINKS_RULE` 與「Print a returned path」。',
    '- lib/gatereport.js:502 — server 回 `text`，也就是 md 原文；整條路上沒有 md 轉 HTML。',
    '- hooks/pane-svg.ts:104 `well()`、hooks/pane-bar.ts:38 `DIM=#585858`、hooks/pane-status.ts:577 `DONE=#87af5f` — ctx/5h/7d 長條用的就是這些現成零件和顏色。',
    '- 歷史讀者（1 位，sonnet）：7555eb21c 加入 `station.link`，2e8fbaa92 加入 `mdToHtml`。',
    '',
    ...Array.from({ length: 60 }, (_, k) => '- modules: lib/m' + k + '.js — not checked'),
    '',
    'planned, not built: station v3 計畫組（docs/90-agent/plans/2026-11-27-station-v3-*.md，status: design-intent）。',
    'not found: buildprogress，「station 沒開」這句字串也沒有找到。',
    'unknown: 手機 `/m` 的 gate 頁沒讀；沒有在瀏覽器實際看過畫面。',
    'class: architectural — 這次改的是每一站主控都照著做的 gate 輸出規則。',
    'route: unchanged（已經是七站）',
    '',
    'reads:',
    'docs/90-agent/judgements/2026-11-27-gate-station-only.md — 要改的地方與渲染器的補件順序',
    '.fankeel/build/task-20261127T211413/context.md — 本 task 已記下的事實',
    '',
    '```json gate',
    '{ "questions": [] }',
    '```',
    '',
].join('\n');
const sections = (html) => html.match(/<section id="r-\d+">/g) || [];

test('a survey with no ## is cut by its shapes: the path:line list, the modules: list, the field lines and reads:', () => {
    const got = mdhtml.reportHtml(SURVEY);
    assert.equal(got.truncated, false);
    assert.ok(got.html.includes('href="#/files?path=scripts%2Fawait.js&mode=content&line=409"'));
    assert.ok(got.html.includes('<a class="md-ref" href="#/files?path=scripts%2Fawait.js&mode=content&line=409">scripts/await.js:409-415</a>'));
    assert.ok(got.html.includes('href="#/files?path=lib%2Fstages.js&mode=content&line=900">:900</a>'), 'a 、:n after a path:line opens the same file');
    assert.ok(sections(got.html).length >= 3);
    assert.deepEqual(got.toc.map((t) => t.title), ['檔案位置', 'modules', 'planned, not built 等 5 項', 'reads']);
    assert.equal(got.toc.length, sections(got.html).length);
    for (const t of got.toc) assert.ok(got.html.includes('<section id="' + t.id + '">'), t.id);
    assert.ok(!got.html.includes('json gate') && !got.html.includes('"questions"'));
    assert.match(got.html, /<dl class="md-kv"><div><dt>planned, not built<\/dt><dd>/);
    assert.match(got.html, /<h2>Survey：gate 只印/);
    assert.match(got.html, /<blockquote><p>fankeel map — /);
});

test('a same-key list over 20 entries folds into one details; 20 or fewer stay open', () => {
    const got = mdhtml.reportHtml(SURVEY);
    assert.equal((got.html.match(/<details/g) || []).length, 1);
    const fold = /<details class="md-fold">[\s\S]*?<\/details>/.exec(got.html)[0];
    assert.equal(fold.match(/<li>/g).length, 60);
    assert.match(fold, /<summary>modules · 60 項<\/summary>/);
    assert.match(fold, /<li>lib\/m0\.js — not checked<\/li>/);
    const open = mdhtml.reportHtml(Array.from({ length: 20 }, (_, k) => '- modules: m' + k).join('\n'));
    assert.ok(!open.html.includes('<details'));
    assert.match(open.html, /<h4>modules<\/h4><ul class="md-keyed"><li>m0<\/li>/);
});

test('lists nest one level, any deeper indent joins that level; an indented line continues its item', () => {
    assert.equal(mdhtml.reportHtml('- a\n  - b\n    - c\n- d\n  more of d\n').html,
        '<ul><li>a<ul><li>b</li><li>c</li></ul></li><li>d more of d</li></ul>');
    assert.equal(mdhtml.reportHtml('1. one\n2. two\n').html, '<ol><li>one</li><li>two</li></ol>');
});

test('tables scroll in their own box, quotes and code keep their shape, and markup is escaped', () => {
    const got = mdhtml.reportHtml('| a | b |\n|---|---|\n| 1 | lib/x.js:2 |\n\n> quoted\n> twice\n\n```js\nif (a < b) x();\n```\n\n<script>alert(1)</script> [ok](docs/x.md) [bad](javascript:alert(1))\n').html;
    assert.match(got, /<div class="md-table" role="region" tabindex="0" aria-label="表格：a、b"><table><thead><tr><th>a<\/th><th>b<\/th><\/tr><\/thead><tbody><tr><td>1<\/td><td><a class="md-ref" href="#\/files\?path=lib%2Fx\.js&mode=content&line=2">lib\/x\.js:2<\/a><\/td><\/tr><\/tbody><\/table><\/div>/);
    assert.match(got, /<blockquote><p>quoted<br>twice<\/p><\/blockquote>/);
    assert.match(got, /<pre><code>if \(a &lt; b\) x\(\);<\/code><\/pre>/);
    assert.ok(!got.includes('<script>'));
    assert.match(got, /<a href="docs\/x\.md">ok<\/a>/);
    assert.ok(!/href="javascript:/i.test(got));
});

// A browser strips leading C0 controls and spaces, and tabs/newlines anywhere, before it reads the
// scheme, so `\x02javascript:` runs as javascript: unless the href is refused here.
const SMUGGLED = ['\x02javascript:alert(1)', '\x1fjavascript:alert(1)', '\x7fjavascript:alert(1)', ' javascript:alert(1)', '\tjavascript:alert(1)', 'java\tscript:alert(1)'];
const runsScript = (html) => /href="[\x00-\x20\x7f]*j[\x00-\x20\x7f]*a[\x00-\x20\x7f]*v[\x00-\x20\x7f]*a[\x00-\x20\x7f]*s[\x00-\x20\x7f]*c[\x00-\x20\x7f]*r[\x00-\x20\x7f]*i[\x00-\x20\x7f]*p[\x00-\x20\x7f]*t/i.test(html);

test('inline: an href led by a control char or whitespace, or a scheme split by a tab, stays escaped text', () => {
    for (const href of SMUGGLED) {
        const got = mdhtml.inline('[x](' + href + ') <b>');
        assert.ok(!runsScript(got), JSON.stringify(href) + ' -> ' + got);
        assert.ok(got.includes('[x]('), JSON.stringify(href) + ' -> ' + got);
        assert.ok(got.includes('&lt;b&gt;'));
    }
    assert.equal(mdhtml.inline('[ok](docs/x.md) [w](https://x.y/)'), '<a href="docs/x.md">ok</a> <a href="https://x.y/">w</a>');
});

test('reportHtml: an href led by a control char or whitespace, or a scheme split by a tab, stays escaped text', () => {
    for (const href of SMUGGLED) {
        const got = mdhtml.reportHtml('[x](' + href + ') <b>\n').html;
        assert.ok(!runsScript(got), JSON.stringify(href) + ' -> ' + got);
        assert.ok(got.includes('[x]('), JSON.stringify(href) + ' -> ' + got);
        assert.ok(got.includes('&lt;b&gt;'));
    }
    assert.equal(mdhtml.reportHtml('[ok](docs/x.md) [w](https://x.y/)\n').html, '<p><a href="docs/x.md">ok</a> <a href="https://x.y/">w</a></p>');
});

test('only a path with a slash and a line links; a code span links too; a url, a bare file name and a clock do not', () => {
    const got = mdhtml.reportHtml('`lib/a.js:3` and Files.tsx:2 at 12:30, https://x.io/docs/a.md:4\n').html;
    assert.equal((got.match(/<a /g) || []).length, 1);
    assert.ok(got.includes('<code><a class="md-ref" href="#/files?path=lib%2Fa.js&mode=content&line=3">lib/a.js:3</a></code>'));
});

test('a code span inside a link label or inside bold keeps both markups; a code path in a label does not nest a second link', () => {
    assert.equal(mdhtml.reportHtml('see [`lib/a.js`](docs/x.md) and **`x`**\n').html,
        '<p>see <a href="docs/x.md"><code>lib/a.js</code></a> and <strong><code>x</code></strong></p>');
    const got = mdhtml.reportHtml('[`lib/a.js:3`](docs/x.md) [`y`](javascript:alert(1))\n').html;
    assert.equal((got.match(/<a /g) || []).length, 1);
    assert.ok(got.includes('<a href="docs/x.md"><code>lib/a.js:3</code></a>'));
    assert.ok(!/href="javascript:/i.test(got));
    assert.equal(mdhtml.reportHtml('`a **b** c`\n').html, '<p><code>a **b** c</code></p>');
});

test('the lines under a bare key stop at a heading or a fence, which keep their own shape and toc entry', () => {
    const got = mdhtml.reportHtml('reads:\ndocs/a.md\n## Next\ntext\n');
    assert.deepEqual(got.toc, [{ id: 'r-1', title: 'Next' }]);
    assert.ok(got.html.startsWith('<h4>reads</h4><ul><li>docs/a.md</li></ul>\n<section id="r-1">\n<h3>Next</h3>'));
    assert.equal(mdhtml.reportHtml('reads:\ndocs/a.md\n```\nx < y\n```\n').html,
        '<section id="r-1">\n<h4>reads</h4><ul><li>docs/a.md</li></ul>\n</section>\n<pre><code>x &lt; y</code></pre>');
});

test('field lines need a lowercase or CJK key and a space after the colon; prose with a colon stays a paragraph', () => {
    assert.equal(mdhtml.reportHtml('class: small — one file\n要求: 每個任務留一份紀錄。\n').html,
        '<section id="r-1">\n<dl class="md-kv"><div><dt>class</dt><dd>small — one file</dd></div><div><dt>要求</dt><dd>每個任務留一份紀錄。</dd></div></dl>\n</section>');
    assert.equal(mdhtml.reportHtml('Add a tab: it reads the file.\n').html, '<p>Add a tab: it reads the file.</p>');
});

test('with ## headings the toc is the ## headings, each opening a section; what comes before stays outside', () => {
    const got = mdhtml.reportHtml('# T\n\nlead\n\n## One\n\ntext\n\n### Sub\n\n## Two `x`\n\n- lib/a.js:1 — x\n');
    assert.deepEqual(got.toc, [{ id: 'r-1', title: 'One' }, { id: 'r-2', title: 'Two x' }]);
    assert.ok(got.html.startsWith('<h2>T</h2>\n<p>lead</p>\n<section id="r-1">\n<h3>One</h3>'));
    assert.match(got.html, /<h4>Sub<\/h4>\n<\/section>\n<section id="r-2">/);
    assert.equal(sections(got.html).length, 2);
});

test('the gate block that ends a report is dropped; an empty report draws nothing', () => {
    const got = mdhtml.reportHtml('body\n\n```json gate\n{"questions":[]}\n```\nthen AskUserQuestion\n');
    assert.equal(got.html, '<p>body</p>');
    assert.deepEqual(mdhtml.reportHtml(''), { html: '', toc: [], truncated: false });
});

test('a 120 KB report draws to at most 100 KB, ends in the cut line, and its toc still points at its sections', () => {
    const md = 'reads:\nx — y\n\n' + Array.from({ length: 2100 }, (_, k) => '- lib/a' + k + '.js:' + (k + 1) + ' — ' + 'x'.repeat(40)).join('\n') + '\n';
    assert.ok(Buffer.byteLength(md) >= 120 * 1024);
    const got = mdhtml.reportHtml(md);
    assert.equal(got.truncated, true);
    assert.ok(Buffer.byteLength(got.html) <= mdhtml.REPORT_MAX, Buffer.byteLength(got.html) + ' B');
    assert.equal(mdhtml.REPORT_MAX, 102400);
    assert.ok(got.html.endsWith('<p class="md-cut">已截斷，全文見原稿</p>'));
    assert.ok(got.html.includes('line=500"'), 'the cut keeps the longest prefix that fits, not one block or none');
    assert.equal(got.toc.length, sections(got.html).length);
    for (const t of got.toc) assert.ok(got.html.includes('<section id="' + t.id + '">'), t.id);
});

// render-17 (docs/90-agent/todo/render-17.md): images are drawn before links, and a [x](..) in an
// image's alt or src used to be rewritten by the link pass. That put an a href, and with it a quote,
// into the img tag: `![[x](y.png)](x/onerror=alert//)` drew an img whose onerror ran when y.png failed
// to load. Attribute names are read with the quoted values blanked, the way a browser splits them.
const attrs = (tag) => [...tag.replace(/"[^"]*"/g, '""').matchAll(/[\s/]([a-z-]+)=/g)].map((m) => m[1]);
test('an image whose alt or src holds [x](..) keeps src, alt and loading only: no a href, no onerror attribute', () => {
    for (const md of ['![[x](y.png)](x/onerror=alert//)', '![a](x[y) ](q/onerror=alert//)']) {
        const out = mdhtml.mdToHtml(md);
        const tag = out.match(/<img[^>]*>/)[0];
        assert.deepEqual(attrs(tag), ['src', 'alt', 'loading'], md + ' drew ' + out);
        assert.doesNotMatch(out, /<a\s/, md + ' drew ' + out);
    }
    assert.equal(mdhtml.mdToHtml('![[x](y.png)](x/onerror=alert//)'),
        '<p><img src="y.png" alt="&#91;x" loading="lazy">](x/onerror=alert//)</p>');
    assert.equal(mdhtml.mdToHtml('![**a](b.png) x**'), '<p><img src="b.png" alt="&#42;&#42;a" loading="lazy"> x**</p>');
});

test('an image beside a link, and an image inside a link label, draw as before', () => {
    assert.equal(mdhtml.mdToHtml('![a](b.png) and [t](docs/a.md)'),
        '<p><img src="b.png" alt="a" loading="lazy"> and <a href="docs/a.md">t</a></p>');
    assert.equal(mdhtml.mdToHtml('[![a](b.png)](docs/x.md)'),
        '<p><a href="docs/x.md"><img src="b.png" alt="a" loading="lazy"></a></p>');
});
