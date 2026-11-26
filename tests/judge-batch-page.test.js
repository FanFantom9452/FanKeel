'use strict';

// ask-6 (docs/90-agent/todo/ask-6.md; judgement
// 2026-11-25-orca-parallel-agents.md:159, :210): the judgements one session
// files for one task get one comparison page — a card per judgement with its
// question, its pick: verbatim, its plain words and whether it asks a person —
// each linking its own page.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');
const { cardOf, batchPageOf } = require('../lib/judgepage.js');

const ENT = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&amp;': '&' };
const unesc = (s) => s.replace(/&lt;|&gt;|&quot;|&#39;|&amp;/g, (e) => ENT[e]);
const cardsIn = (html) => (html.match(/data-block="card"/g) || []).length;
const picksIn = (html) => [...html.matchAll(/data-pick="([^"]*)"/g)].map((m) => unesc(m[1]));
const RECORD = '---\njudged: 2026-11-26T01:00:00.000Z\nagent: fankeel-judge\nsession: s\n---\n\n# Is a worth it?\n\n## Question\n\npick: quoted in the brief\n\n## Answer\n\npick: take a & keep <b>\nwhy: x\n\n## 白話\n\n選 a。\n\n第二段。\n';
const PICK_LINE = /^pick:[ \t]*(.+)$/m;

test('cardOf reads the pick after ## Answer verbatim, the first plain paragraph and the ask-human count', () => {
    const c = cardOf(RECORD, '../2026-11-26-a.html');
    assert.equal(c.question, 'Is a worth it?');
    assert.equal(c.pick, 'take a & keep <b>');
    assert.equal(c.plain, '選 a。');
    assert.equal(c.human, 0);
    assert.equal(c.href, '../2026-11-26-a.html');
});

test('cardOf with no 白話 leaves plain empty', () => {
    const c = cardOf(RECORD.replace(/## 白話[\s\S]*$/, ''), '../x.html');
    assert.equal(c.plain, '');
    assert.equal(c.pick, 'take a & keep <b>');
});

test('batchPageOf draws one card per judgement, each pick escaped and equal once unescaped, each linking its page', () => {
    const cards = [cardOf(RECORD, '../a.html'), cardOf(RECORD.replace('take a & keep <b>', 'no b'), '../b.html'),
        cardOf(RECORD.replace('take a & keep <b>', 'say "hi"'), '../c.html')];
    const html = batchPageOf(cards, { title: '這批判決' });
    assert.equal(cardsIn(html), 3);
    assert.deepEqual(picksIn(html), ['take a & keep <b>', 'no b', 'say "hi"']);
    // picksIn unescapes, so only the raw html shows a pick left unescaped.
    assert.doesNotMatch(html, /keep <b>/);
    assert.ok(html.includes('data-pick="take a &amp; keep &lt;b&gt;"'));
    assert.ok(html.includes('data-pick="say &quot;hi&quot;"'));
    assert.match(html, /<a href="\.\.\/a\.html">Is a worth it\?<\/a>/);
    assert.match(html, /<a href="\.\.\/b\.html">/);
    assert.match(html, /<title>這批判決<\/title>/);
    assert.doesNotMatch(html, /<script|<link |src="http/);
});

const SCRIPT = path.join(__dirname, '..', 'scripts', 'judge.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const B = 'bbbbbbbb-1111-2222-3333-444444444444';
const TOPICS = ['repo-a', 'article-b', 'video-c'];

function seed() {
    const root = tmp('fankeel-judge-batch-page-');
    registry.ensureLayout(root);
    fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'docs', 'README.md'), '# docs\n\n## Judgements\n\n| question | record |\n|---|---|\n');
    for (const s of [A, B]) {
        registry.writeSession(root, s, { task: '', stage: 'ask', route: ['ask'], active: true, claims: [],
            started: new Date().toISOString(), updated: new Date().toISOString() });
    }
    TOPICS.forEach((slug, i) => {
        fs.writeFileSync(path.join(root, (i + 1) + '-' + slug + '-brief.md'), '# Is ' + slug + ' worth borrowing?\n');
        fs.writeFileSync(path.join(root, (i + 1) + '-' + slug + '-answer.md'), 'pick: no ' + slug + ' & keep `x`\nwhy: x\n\n## 白話\n\n不借 ' + slug + '。\n');
    });
    return root;
}

function run(root, args) {
    const env = { ...process.env, CLAUDE_CONFIG_DIR: tmp('fankeel-judge-batch-page-cfg-') };
    try {
        return { out: execFileSync(process.execPath, [SCRIPT, ...args, '--root', root], { encoding: 'utf8', cwd: root, env }), code: 0 };
    } catch (e) {
        return { out: String(e.stdout || '') + String(e.stderr || ''), code: e.status };
    }
}

const record = (root, session, i) => run(root, ['record', '--session', session,
    '--brief', path.join(root, (i + 1) + '-' + TOPICS[i] + '-brief.md'),
    '--answer', path.join(root, (i + 1) + '-' + TOPICS[i] + '-answer.md'), '--slug', TOPICS[i]]);
const batchLine = (out) => (/^batch: (.+)$/m.exec(out) || [])[1];

test('three records in one session print a batch page whose three picks equal each judgement file\'s pick: line verbatim', () => {
    const root = seed();
    const first = record(root, A, 0);
    assert.equal(first.code, 0, first.out);
    assert.equal(batchLine(first.out), undefined, 'one judgement is not a batch');
    assert.equal(record(root, A, 1).code, 0);
    const last = record(root, A, 2);
    assert.equal(last.code, 0, last.out);
    const page = batchLine(last.out);
    assert.ok(page && fs.existsSync(page), last.out);
    assert.equal(path.basename(path.dirname(page)), 'batches');
    assert.ok(last.out.indexOf('batch: ') < last.out.indexOf('\nreply:'), 'batch: sits above the reply block');
    const html = fs.readFileSync(page, 'utf8');
    assert.equal(cardsIn(html), 3);
    const dir = path.join(root, 'docs', 'judgements');
    const want = TOPICS.map((slug) => {
        const md = fs.readFileSync(path.join(dir, fs.readdirSync(dir).find((f) => f.endsWith('-' + slug + '.md'))), 'utf8');
        return PICK_LINE.exec(md.slice(md.search(/^## Answer/m)))[1].trim();
    });
    assert.deepEqual(picksIn(html), want);
    for (const [, href] of html.matchAll(/<a href="([^"]+)"/g)) assert.ok(fs.existsSync(path.join(path.dirname(page), href)), href);
    assert.equal(fs.readdirSync(dir).filter((f) => f.endsWith('.html')).length, 3, 'the bucket still holds one page per judgement');
});

test('a judgement another session filed stays off this session\'s batch page', () => {
    const root = seed();
    record(root, A, 0);
    const other = record(root, B, 1);
    assert.equal(batchLine(other.out), undefined, other.out);
    const mine = record(root, A, 2);
    const html = fs.readFileSync(batchLine(mine.out), 'utf8');
    assert.equal(cardsIn(html), 2);
    assert.doesNotMatch(html, /article-b/);
});

// F2's entry screen `new:judge-batch`: the batch page is a file under the
// judgements bucket and served nowhere, so this writes one batchPageOf draws —
// a card that asks a person, one with no 白話, one long pick — where
// .fankeel/render.json shoots it as `judge-batch` and `judge-batch-412`
// (the same pattern as pane-todo, tests/pane-todo-press.test.js:214).
test('writes the judge-batch page render.json names, at desktop width and at 412', () => {
    const root = path.join(__dirname, '..');
    const conf = JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'render.json'), 'utf8'));
    const page = conf.pages.find((x) => x.name === 'judge-batch');
    const twin = conf.pages.find((x) => x.name === 'judge-batch-412');
    assert.ok(page && twin, 'render.json has judge-batch and its 412 twin');
    assert.equal(page.url, 'build/judge-batch/index.html');
    assert.deepEqual([twin.url, twin.viewport, twin.ready], [page.url, '412,900', page.ready]);
    assert.deepEqual(twin.src, page.src);
    const human = RECORD.replace('why: x\n', 'why: x\nask human:\n  - q: 要不要先問 a 的作者？\n    option: 要 (assumed)\n    option: 不要\n');
    const cards = [
        cardOf(human, '../2026-11-26-repo-a.html'),
        cardOf(RECORD.replace(/## 白話[\s\S]*$/, ''), '../2026-11-26-article-b.html'),
        cardOf(RECORD.replace('take a & keep <b>', 'no video-c, keep scripts/judge.js record as it is and draw the page from lib/judgepage.js batchPageOf'), '../2026-11-26-video-c.html'),
    ];
    assert.equal(cards[0].human, 1);
    const css = fs.readFileSync(path.join(root, 'assets', 'station', 'station.css'), 'utf8');
    const html = batchPageOf(cards, { title: '這批判決：3 題（2026-11-26）', stationCss: css });
    const file = path.resolve(path.join(root, '.fankeel'), page.url);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, html);
    assert.equal(cardsIn(fs.readFileSync(file, 'utf8')), 3);
    assert.match(html, /要問你 1 題/);
    assert.match(html, /沒有白話/);
    const { parseTargets, cells } = require('../lib/shots.js');
    const got = cells(parseTargets(JSON.stringify(conf)), path.join(root, '.fankeel')).map((c) => c.page);
    for (const name of ['judge-batch', 'judge-batch-412']) assert.ok(got.includes(name), name + ' is a cell');
});

test('BATCH_CSS keeps the link tall, the question column wide and the short cells on one line', () => {
    const html = batchPageOf([cardOf(RECORD, '../a.html'), cardOf(RECORD.replace(/## 白話[\s\S]*$/, ''), '../b.html')], {});
    assert.match(html, /\.batch td\.q a\{[^}]*display:block/);
    assert.match(html, /\.batch td\.q a\{[^}]*min-height:44px/);
    assert.match(html, /\.batch td\.q\{min-width:14em\}/);
    assert.match(html, /\.batch td\.nw\{white-space:nowrap\}/);
    assert.match(html, /<td class="nw" data-label="問你">/);
    assert.match(html, /<td data-label="白話" class="nw"><span class="n">沒有白話/);
});

test('the ask skill names the batch: line record prints', () => {
    const skill = fs.readFileSync(path.join(__dirname, '..', 'skills', 'fankeel-ask', 'SKILL.md'), 'utf8');
    assert.match(skill, /`batch: <path>`/);
});
