'use strict';

// ask-4 A10, A11, A13 (docs/90-agent/todo/ask-4.md; judgement 108:172-177):
// an image filed beside its judgement — a bare file name — is drawn as <img>;
// a path with a slash, a scheme or a data URI stays what it was; the page
// still opens from disk with nothing inlined.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');
const { mdToHtml, pageOf } = require('../lib/judgepage.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'judge.js');
const NAME = '2026-11-23-ramp';
const IMAGES = '## Images\n\n'
    + '- ![圖 1](' + NAME + '-img-1.png) — 設定頁的錯誤訊息 — 31f404f6:277\n'
    + '- [圖 2](../../../.fankeel/build/ask/1-ramp/1-ramp-img-2.png) — 只存這台電腦 — 31f404f6:277\n';
const RECORD = '---\njudged: x\n---\n\n# Which ramp?\n\n## Question\n\nwhich?\n\n' + IMAGES + '\n## Answer\n\npick: a\nwhy: x\n';

test('a bare file name in ![..](..) is drawn as <img>, with no ! left over', () => {
    const html = mdToHtml('- ![圖 1](' + NAME + '-img-1.png) — 錯誤訊息\n');
    assert.ok(html.includes('<li><img src="' + NAME + '-img-1.png" alt="圖 1" loading="lazy"> — 錯誤訊息</li>'), html);
    assert.ok(!html.includes('!<'), html);
});

test('a path with a slash stays a link, and a local image is a plain link', () => {
    const html = mdToHtml('![圖 3](img/x-img-3.png) and [圖 2](../../../.fankeel/build/ask/1-ramp/1-ramp-img-2.png)\n');
    assert.ok(!html.includes('<img'), html);
    assert.ok(html.includes('<a href="img/x-img-3.png">圖 3</a>'), html);
    assert.ok(html.includes('<a href="../../../.fankeel/build/ask/1-ramp/1-ramp-img-2.png">圖 2</a>'), html);
});

test('no scheme and no data URI becomes an image or a link', () => {
    const html = mdToHtml('![a](data:image/png;base64,AAAA) ![b](javascript:alert(1)) ![c](https:x.png)\n');
    assert.ok(!html.includes('<img'), html);
    assert.ok(!/href="(data|javascript):/i.test(html), html);
    assert.ok(!html.includes('src="data:'), html);
});

test('an image inside a code span is left as code', () => {
    const html = mdToHtml('寫成 `![圖 k](<判決檔名>-img-<k>.<ext>)` 這樣\n');
    assert.ok(!html.includes('<img'), html);
    assert.ok(html.includes('<code>!'), html);
});

test('alt text and file name reach the tag escaped', () => {
    const html = mdToHtml('![a"<b>](x&y-img-1.png)\n');
    assert.ok(html.includes('<img src="x&amp;y-img-1.png" alt="a&quot;&lt;b&gt;" loading="lazy">'), html);
    assert.ok(!html.includes('<b>'), html);
});

test('pageOf draws the ## Images list and stays self-contained', async () => {
    const html = await pageOf(RECORD, {});
    assert.ok(html.includes('<img src="' + NAME + '-img-1.png" alt="圖 1"'), 'the tracked image is not drawn');
    assert.ok(html.includes('<a href="../../../.fankeel/build/ask/1-ramp/1-ramp-img-2.png">圖 2</a>'), 'the local image is not a link');
    assert.ok(!html.includes('data:image'), 'an image was inlined');
    assert.ok(!/<script|<link|src="http/i.test(html), 'the page reaches outside itself');
    assert.match(html, /main img\{max-width:100%/);
});

test('judge.js html redraws a filed record with its image', () => {
    const root = tmp('fankeel-judgepage-img-');
    registry.ensureLayout(root);
    const dir = path.join(root, 'docs', 'judgements');
    fs.mkdirSync(dir, { recursive: true });
    const md = path.join(dir, NAME + '.md');
    fs.writeFileSync(md, RECORD);
    fs.writeFileSync(path.join(dir, NAME + '-img-1.png'), 'png');
    execFileSync(process.execPath, [SCRIPT, 'html', md, '--root', root], { encoding: 'utf8' });
    const page = fs.readFileSync(md.replace(/\.md$/, '.html'), 'utf8');
    assert.ok(page.includes('<img src="' + NAME + '-img-1.png" alt="圖 1"'), page.slice(0, 400));
});
