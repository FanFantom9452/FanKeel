'use strict';
// gate-report §2 (docs/90-agent/plans/2026-11-28-gate-report-design.md): lib/mdhtml.js is the one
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
