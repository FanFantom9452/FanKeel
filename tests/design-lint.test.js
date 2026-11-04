'use strict';
// scripts/design-lint.js: fails a mockup on the excluded styles a stylesheet
// or markup shows; each rule is proved on the catalogue's own sample.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { lint, RULES } = require('../scripts/design-lint.js');

const ROOT = path.join(__dirname, '..');
const SCRIPT = path.join(ROOT, 'scripts', 'design-lint.js');
const EXCLUDE = JSON.parse(fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-design', 'catalog', 'exclude.json'), 'utf8'));
const page = (e) => '<style>' + e.css.replace(/%%/g, '.s') + '</style><div class="s">' + e.html + '</div>';
const CLEAN = `<style>
:root{--bg:#f7f7f5;--ink:#1c1c1a;--muted:#5c5c58;--primary:#2b4c7e;--accent:#c2410c}
body{margin:0;background:var(--bg);color:var(--ink);font-family:"Segoe UI",system-ui,sans-serif;font-size:16px;line-height:1.5}
h1{font-size:40px;font-weight:650;margin:0 0 12px}
p{max-width:65ch}
.btn{background:var(--primary);color:var(--bg);border-radius:6px;padding:10px 16px;transition:transform .2s ease-out}
.badge{color:var(--accent)}
code{font-family:Consolas,monospace;font-size:14px}
.menu{position:fixed;box-shadow:0 8px 24px rgba(28,28,26,.18)}
td{border-bottom:1px solid #dcdcd6}
</style>
<h1>Release notes</h1><p>Three fixes landed this week.</p><a class="btn" href="#">Read the changes</a><span class="badge">New</span><code>scripts/task.js</code>`;

test('every exclusion with a rule fails on its own sample, with that rule', () => {
    const ruled = EXCLUDE.items.filter((e) => e.check !== 'review');
    assert.equal(ruled.length, 15);
    for (const e of ruled) {
        const hits = lint(page(e), EXCLUDE).map((h) => h.rule);
        assert.ok(hits.includes(e.check), e.id + ' expected ' + e.check + ', got ' + hits.join(' '));
    }
});

test('every check names a rule that exists, or review', () => {
    for (const e of EXCLUDE.items) assert.ok(e.check === 'review' || RULES[e.check], e.id + ': ' + e.check);
});

test('a page drawn to the guide is clean', () => {
    assert.deepEqual(lint(CLEAN, EXCLUDE), []);
});

const rulesOf = (css, body) => lint('<style>' + css + '</style>' + (body || ''), EXCLUDE).map((h) => h.rule);

test('small-text fails under 12px and passes at 12px', () => {
    assert.ok(rulesOf('p{font-size:11px}').includes('small-text'));
    assert.ok(!rulesOf('p{font-size:12px}').includes('small-text'));
});

test('cjk-heading-leading fails a Chinese h1 under 1.3, and passes English-only or 1.35', () => {
    const zh = '<h1>自動化你的日常工作</h1>';
    const hits = (css, body) => rulesOf(css, body).filter((r) => r === 'cjk-heading-leading');
    assert.equal(hits('h1{line-height:1.1}', zh).length, 1);
    assert.equal(hits('h1{line-height:1.1}', '<h1>Release notes</h1>').length, 0);
    assert.equal(hits('h1{line-height:1.35}', zh).length, 0);
});

const cjkHits = (css, body) => rulesOf(css, body).filter((r) => r === 'cjk-heading-leading').length;
const ZH = '<h1>自動化你的日常工作</h1>';

test('cjk-heading-leading reads the font shorthand ratio, and px after the slash against its size', () => {
    assert.equal(cjkHits('h1{font:700 24px/1.1 sans-serif}', ZH), 1);
    assert.equal(cjkHits('h1{font:700 24px/26px sans-serif}', ZH), 1);
    assert.equal(cjkHits('h1{font:700 24px/1.5 sans-serif}', ZH), 0);
    assert.equal(cjkHits('h1{font:700 24px/36px sans-serif}', ZH), 0);
});

test('cjk-heading-leading catches h1.hero and h1:hover, not a class under a heading or a paragraph', () => {
    assert.equal(cjkHits('h1.hero{line-height:1.1}', ZH), 1);
    assert.equal(cjkHits('h1:hover{line-height:1.1}', ZH), 1);
    assert.equal(cjkHits('.card h2{line-height:1.1}', ZH), 1);
    assert.equal(cjkHits('h2 .x{line-height:1.1}', ZH), 0);
    assert.equal(cjkHits('p{line-height:1.1}', ZH), 0);
    assert.equal(cjkHits('h1-x{line-height:1.1}', ZH), 0);
});

test('cjk-heading-leading reads percent and em line-heights', () => {
    assert.equal(cjkHits('h1{line-height:110%}', ZH), 1);
    assert.equal(cjkHits('h1{line-height:1.1em}', ZH), 1);
    assert.equal(cjkHits('h1{line-height:150%}', ZH), 0);
    assert.equal(cjkHits('h1{line-height:1.5em}', ZH), 0);
});

test('cjk-heading-leading reads an inline style on a heading element only', () => {
    assert.equal(cjkHits('', '<h1 style="line-height:1.1">自動化你的日常工作</h1>'), 1);
    assert.equal(cjkHits('', '<h1 style="line-height:1.5">自動化你的日常工作</h1>'), 0);
    assert.equal(cjkHits('', '<p style="line-height:1.1">自動化你的日常工作</p>'), 0);
    assert.equal(cjkHits('', '<h1 style="line-height:1.1">Release notes</h1>'), 0);
});

test('pure-bw fails on #fff and #000 and passes on #fafafa', () => {
    assert.ok(rulesOf('p{color:#000}').includes('pure-bw'));
    assert.ok(rulesOf('p{background:#fff}').includes('pure-bw'));
    assert.ok(!rulesOf('p{color:#fafafa;background:#111}').includes('pure-bw'));
});

test('transition-all fails on transition:all and passes on a named property', () => {
    assert.ok(rulesOf('a{transition:all .2s}').includes('transition-all'));
    assert.ok(!rulesOf('a{transition:transform .2s}').includes('transition-all'));
});

test('filler fails on visible placeholder copy and passes when the word is only in a class or style', () => {
    assert.ok(rulesOf('', '<p>Welcome to Acme</p>').includes('filler'));
    assert.ok(rulesOf('', '<p>Lorem ipsum dolor</p>').includes('filler'));
    assert.ok(!rulesOf('.acme{color:red}', '<p class="acme" title="acme">Release notes</p>').includes('filler'));
});

test('one element with a hover or pseudo-element on the accent is clean; two elements still fail', () => {
    const one = '<style>:root{--accent:#c2410c}.btn{color:var(--accent)}.btn:hover{color:var(--accent-600)}.btn::before{border-color:var(--accent)}</style>';
    assert.deepEqual(lint(one, EXCLUDE).map((h) => h.rule), []);
    const two = '<style>:root{--accent:#c2410c}.a{color:var(--accent)}.b:hover{color:var(--accent-600)}</style>';
    assert.deepEqual(lint(two, EXCLUDE).map((h) => h.rule), ['accent-overuse', 'accent-overuse']);
});

test('a comma inside :not() does not split the element', () => {
    const html = '<style>:root{--accent:#c2410c}.btn:not(.a, .b){color:var(--accent)}</style>';
    assert.deepEqual(lint(html, EXCLUDE).map((h) => h.rule), []);
});

test('a selector list of two accent users counts the two bases', () => {
    const html = '<style>:root{--accent:#c2410c}.a:hover, .b{color:var(--accent)}</style>';
    assert.deepEqual(lint(html, EXCLUDE).map((h) => h.rule), ['accent-overuse', 'accent-overuse']);
});

test('the accent token on two elements fails, on one it passes', () => {
    const one = '<style>:root{--accent:#c2410c}.a{color:var(--accent)}</style>';
    const two = '<style>:root{--accent:#c2410c}.a{color:var(--accent)}.b{border-color:var(--accent-600)}</style>';
    assert.deepEqual(lint(one, EXCLUDE), []);
    assert.deepEqual(lint(two, EXCLUDE).map((h) => h.rule), ['accent-overuse', 'accent-overuse']);
});

test('a purple gradient in rgb() or hsl() hits purple-gradient, a blue-green one does not', () => {
    const g = (c) => '<style>.a{background:linear-gradient(90deg,' + c + ')}</style>';
    const rules = (c) => lint(g(c), EXCLUDE).map((h) => h.rule);
    assert.deepEqual(rules('rgb(124,58,237),rgb(255,255,255)'), ['purple-gradient']);
    assert.deepEqual(rules('rgba(124,58,237,.8),#eee'), ['purple-gradient']);
    assert.deepEqual(rules('hsl(270,70%,50%),#eee'), ['purple-gradient']);
    assert.deepEqual(rules('hsla(270,70%,50%,.5),#eee'), ['purple-gradient']);
    assert.deepEqual(rules('rgb(20,120,160),#eee'), []);
});

test('the command exits 1 naming the rule and catalogue id, 0 on a clean page', () => {
    const dir = tmp('design-lint-');
    const bad = path.join(dir, 'bad.html');
    const good = path.join(dir, 'good.html');
    fs.writeFileSync(bad, '<style>b{background-clip:text}</style><b>x</b>');
    fs.writeFileSync(good, CLEAN);
    const r = spawnSync(process.execPath, [SCRIPT, bad], { encoding: 'utf8' });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /^gradient-text {2}ex-colour-gradient-text {2}b$/m);
    const g = spawnSync(process.execPath, [SCRIPT, good], { encoding: 'utf8' });
    assert.equal(g.status, 0, g.stdout);
    assert.match(g.stdout, /design-lint: clean/);
});

const hitsOf = (rule) => (css, body) => rulesOf(css, body).filter((r) => r === rule).length;
const bodyHits = hitsOf('cjk-body-leading');
const trackHits = hitsOf('cjk-negative-tracking');
const ZP = '<p>一句話說明這個流程怎麼運作。</p>';

test('cjk-body-leading fails body, p and li under 1.7 on a Chinese page, and passes 1.7 and 1.8', () => {
    assert.equal(bodyHits('p{line-height:1.5}', ZP), 1);
    assert.equal(bodyHits('body{line-height:1.5}', ZP), 1);
    assert.equal(bodyHits('li{line-height:1.5}', ZP), 1);
    assert.equal(bodyHits('p{line-height:1.7}', ZP), 0);
    assert.equal(bodyHits('p{line-height:1.8}', ZP), 0);
    assert.equal(bodyHits('p{font:14px/1.4 sans-serif}', ZP), 1);
    assert.equal(bodyHits('p{margin:0}', ZP), 0);
});

test('cjk-body-leading skips an English-only page', () => {
    assert.equal(bodyHits('p{line-height:1.5}', '<p>Three fixes landed.</p>'), 0);
});

test('cjk-body-leading follows the last compound: p.lead, .card p and p:hover count, p .x does not', () => {
    assert.equal(bodyHits('p.lead{line-height:1.5}', ZP), 1);
    assert.equal(bodyHits('.card p{line-height:1.5}', ZP), 1);
    assert.equal(bodyHits('p:hover{line-height:1.5}', ZP), 1);
    assert.equal(bodyHits('p .x{line-height:1.5}', ZP), 0);
    assert.equal(bodyHits('h1{line-height:1.5}', ZP), 0);
});

test('cjk-body-leading reads an inline style on p, li and body only', () => {
    assert.equal(bodyHits('', '<p style="line-height:1.4">一句話說明。</p>'), 1);
    assert.equal(bodyHits('', '<li style="line-height:1.4">一句話說明。</li>'), 1);
    assert.equal(bodyHits('', '<body style="line-height:1.4">一句話說明。</body>'), 1);
    assert.equal(bodyHits('', '<p style="line-height:1.8">一句話說明。</p>'), 0);
    assert.equal(bodyHits('', '<h1 style="line-height:1.4">一句話說明。</h1>'), 0);
});

test('cjk-negative-tracking fails a negative letter-spacing on a Chinese page, not 0 or positive', () => {
    assert.equal(trackHits('h1{letter-spacing:-0.02em}', ZH), 1);
    assert.equal(trackHits('p{letter-spacing:-1px}', ZP), 1);
    assert.equal(trackHits('h1{letter-spacing:0}', ZH), 0);
    assert.equal(trackHits('h1{letter-spacing:0.02em}', ZH), 0);
    assert.equal(trackHits('h1{letter-spacing:normal}', ZH), 0);
    assert.equal(trackHits('h1{letter-spacing:-0.02em}', '<h1>Release notes</h1>'), 0);
});

test('cjk-negative-tracking reads an inline style', () => {
    assert.equal(trackHits('', '<h1 style="letter-spacing:-0.02em">自動化你的日常工作</h1>'), 1);
    assert.equal(trackHits('', '<h1 style="letter-spacing:0.02em">自動化你的日常工作</h1>'), 0);
});

test('cjk leading rules read !important values', () => {
    assert.equal(bodyHits('p{line-height:1.5 !important}', ZP), 1);
    assert.equal(cjkHits('h1{line-height:1.2 !important}', ZH), 1);
    assert.equal(bodyHits('p{line-height:1.8 !important}', ZP), 0);
});

test('cjk leading takes the last declaration, including the font shorthand', () => {
    assert.equal(bodyHits('p{line-height:1.8;font:14px/1.4 x}', ZP), 1);
    assert.equal(bodyHits('p{font:14px/1.4 x;line-height:1.8}', ZP), 0);
    assert.equal(bodyHits('p{line-height:1.5;font:14px x}', ZP), 0);
    assert.equal(bodyHits('p{font-size:10px;font:20px/30px x}', ZP), 1);
    assert.equal(bodyHits('p{font:20px/30px x;font-size:10px}', ZP), 0);
});

test('cjk leading reads rem lengths and skips calc()', () => {
    assert.equal(bodyHits('p{font-size:1rem;line-height:1.5rem}', ZP), 1);
    assert.equal(bodyHits('p{font-size:1rem;line-height:1.8rem}', ZP), 0);
    assert.equal(bodyHits('p{font:1rem/1.4 x}', ZP), 1);
    assert.equal(bodyHits('p{font-size:16px;line-height:calc(1rem + 2px)}', ZP), 0);
    assert.equal(bodyHits('p{line-height:calc(1.2)}', ZP), 0);
});
