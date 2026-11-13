'use strict';

// lib/seen.js and scripts/seen.js: the analysed-sources index. The design is
// Summary 三 of docs/90-agent/judgements/2026-11-13-analysed-sources-index.md.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const docs = require('../lib/docs.js');
const audit = require('../scripts/docs-audit.js');
const seen = require('../lib/seen.js');
const { KINDS, normalize, parseSources } = require('../lib/seen.js');
const { main } = require('../scripts/seen.js');

// [raw, kind, key, at]. The first six forms have occurred in judgements; the
// rest are the ones the design expects next.
const TABLE = [
    ['https://www.youtube.com/live/ZZ19zhYnDKY', 'video', 'youtube.com/watch?v=ZZ19zhYnDKY', null],
    ['https://vt.tiktok.com/ZSpN3Uqeb/', 'video', 'vt.tiktok.com/ZSpN3Uqeb', null],
    ['https://www.tiktok.com/@janm_ux/video/7702490324710542614', 'video', 'tiktok.com/@janm_ux/video/7702490324710542614', null],
    ['https://www.tiktok.com/@ux_snacks?_r=1&_t=ZS-9B78SK4Dfnx', 'account', 'tiktok.com/@ux_snacks', null],
    ['https://x.com/karpathy/status/2015883857489522876', 'article', 'x.com/karpathy/status/2015883857489522876', null],
    ['https://arxiv.org/abs/2401.01234', 'article', 'arxiv.org/abs/2401.01234', null],
    ['youtube.com/watch?v=ZZ19zhYnDKY', 'video', 'youtube.com/watch?v=ZZ19zhYnDKY', null],
    ['youtu.be/ZZ19zhYnDKY', 'video', 'youtube.com/watch?v=ZZ19zhYnDKY', null],
    ['https://m.youtube.com/watch?v=ZZ19zhYnDKY&t=42s&si=abc', 'video', 'youtube.com/watch?v=ZZ19zhYnDKY', null],
    ['https://www.youtube.com/shorts/ZZ19zhYnDKY', 'video', 'youtube.com/watch?v=ZZ19zhYnDKY', null],
    ['https://www.youtube.com/@SomeChannel', 'account', 'youtube.com/@somechannel', null],
    ['https://www.tiktok.com/@UX_Snacks/photo/7702490324710542614?is_from_webapp=1', 'video', 'tiktok.com/@ux_snacks/photo/7702490324710542614', null],
    ['https://mobile.twitter.com/karpathy/status/2015883857489522876', 'article', 'x.com/karpathy/status/2015883857489522876', null],
    ['https://arxiv.org/pdf/2401.01234v2', 'article', 'arxiv.org/abs/2401.01234', null],
    ['https://zed.dev/blog/delta-public-beta/?utm_source=news&b=2&a=1#top', 'article', 'zed.dev/blog/delta-public-beta?a=1&b=2', null],
    ['（https://zed.dev/blog/delta-public-beta）。', 'article', 'zed.dev/blog/delta-public-beta', null],
    ['https://github.com/MattPocock/Skills.git', 'github', 'mattpocock/skills', null],
    ['github.com/mattpocock/skills/tree/main/skills', 'github', 'mattpocock/skills', null],
    ['github.com/mattpocock/skills/issues/12', 'github', 'mattpocock/skills', null],
    ['GoogleChrome/modern-web-guidance@4dd9683', 'github', 'googlechrome/modern-web-guidance', '4dd9683'],
    ['tiktok.com/@ux_snacks@2026-10-26', 'account', 'tiktok.com/@ux_snacks', '2026-10-26'],
];

test('every way of writing one source normalises to one key', () => {
    for (const [raw, kind, key, at] of TABLE) {
        const got = normalize(raw);
        assert.deepEqual([got.kind, got.key, got.at], [kind, key, at], raw);
        assert.ok(KINDS.includes(got.kind), raw);
    }
});

test('display keeps a repo\'s case and the @ suffix; the key does neither', () => {
    assert.deepEqual(normalize('https://github.com/GoogleChrome/modern-web-guidance@4dd9683'),
        { kind: 'github', key: 'googlechrome/modern-web-guidance', display: 'GoogleChrome/modern-web-guidance@4dd9683', at: '4dd9683' });
    assert.equal(normalize('tiktok.com/@ux_snacks@2026-10-26').display, 'tiktok.com/@ux_snacks@2026-10-26');
});

test('only a final @ counts, a sha only on a repo and a date only on an address', () => {
    assert.equal(normalize('tiktok.com/@ux_snacks').at, null);
    assert.equal(normalize('owner/name@2026-10-26').at, null);
    const addr = normalize('example.com/page@abcdef1');
    assert.equal(addr.at, null);
    assert.equal(addr.key, 'example.com/page@abcdef1');
});

test('parseSources splits on a comma and a space; an empty line is no sources', () => {
    assert.deepEqual(parseSources(''), []);
    assert.deepEqual(parseSources('sources: GoogleChrome/modern-web-guidance@4dd9683, youtube.com/watch?v=ZZ19zhYnDKY, tiktok.com/@ux_snacks@2026-10-26, zed.dev/blog/delta-public-beta')
        .map((s) => s.display), ['GoogleChrome/modern-web-guidance@4dd9683', 'youtube.com/watch?v=ZZ19zhYnDKY', 'tiktok.com/@ux_snacks@2026-10-26', 'zed.dev/blog/delta-public-beta']);
});

const J = 'docs/90-agent/judgements/';
function fixture() {
    const root = tmp('fankeel-seen-');
    const put = (rel, body) => {
        const f = path.join(root, ...rel.split('/'));
        fs.mkdirSync(path.dirname(f), { recursive: true });
        fs.writeFileSync(f, body);
    };
    const judgement = (date, h1, sources, pick) => '---\njudged: ' + date + 'T10:00:00.000Z\nmodel: fable\n'
        + (sources ? 'sources: ' + sources + '\n' : '') + '---\n\n# ' + h1 + '\n\n## Question\n\nq\n\n## Answer\n\npick: ' + pick + '\n';
    put(J + '2026-11-08-ux-snacks-deep-extract.md', judgement('2026-11-08', '@ux_snacks 深度提取', 'tiktok.com/@ux_snacks@2026-10-26', 'take the rules'));
    put(J + '2026-11-08-janm-ux-design-skills.md', judgement('2026-11-08', 'janm', 'tiktok.com/@janm_ux/video/7702490324710542614', 'no'));
    put(J + '2026-11-13-ai-engineer-summit-2026.md', judgement('2026-11-13', 'summit', 'youtube.com/watch?v=ZZ19zhYnDKY', 'cite-check first'));
    put(J + '2026-11-13-video-five-repos.md', judgement('2026-11-13', 'five repos', 'GoogleChrome/modern-web-guidance@4dd9683, shadcn/improve', 'take two'));
    put(J + '2026-11-13-video-five-repos.html', '<html></html>\n');
    put(J + '2026-11-10-tiktok-ux-by-project-type.md', judgement('2026-11-10', 'TikTok UX by project type', '', 'split by nature'));
    put('docs/03-decisions/2026-09-24-skill-repos.md', '# skill repos\n');
    return { root, put, read: (rel) => fs.readFileSync(path.join(root, ...rel.split('/')), 'utf8') };
}

test('gen writes four-section page, newest first; --check is green until a judgement changes', () => {
    const { root, put, read } = fixture();
    assert.equal(main(['gen', '--check', '--root', root]).code, 1, 'no page yet is a stale page');
    assert.equal(main(['gen', '--root', root]).code, 0);
    const page = read(seen.PAGE);
    assert.match(page, /^---\nstatus: generated\nsource_of_truth: generated-by scripts\/seen\.js\n---\n/);
    assert.match(page, /^# 看過的外部來源$/m);
    assert.deepEqual(page.match(/^## .+$/gm), ['## GitHub 專案', '## 影片', '## 帳號、頻道與清單'], 'an empty section is not printed');
    assert.match(page, /^\| 來源 \| 第一次看 \| 最近一次看 \| 涵蓋到 \| 結論一句 \| 備註 \| 紀錄 \|$/m);
    assert.match(page, /\| \[tiktok\.com\/@ux_snacks\]\(https:\/\/tiktok\.com\/@ux_snacks\) \| 2026-11-08 \| 2026-11-08 \| 2026-10-26 \| take the rules \|  \| \[2026-11-08\]\(\.\.\/judgements\/2026-11-08-ux-snacks-deep-extract\.md\) \|/);
    assert.match(page, /\[GoogleChrome\/modern-web-guidance\]\(https:\/\/github\.com\/GoogleChrome\/modern-web-guidance\) \| 2026-11-13 \| 2026-11-13 \| 4dd9683 \|/);
    assert.ok(page.indexOf('ZZ19zhYnDKY') < page.indexOf('janm_ux'), 'newest first within 影片');
    assert.equal(main(['gen', '--check', '--root', root]).code, 0);
    fs.writeFileSync(path.join(root, ...seen.PAGE.split('/')), page.replace(/\n/g, '\r\n'));
    assert.equal(main(['gen', '--check', '--root', root]).code, 0, 'CRLF from a Windows checkout is the same page');
    put(J + '2026-11-14-new.md', '---\njudged: 2026-11-14T00:00:00.000Z\nsources: zed.dev/blog/delta-public-beta\n---\n\n# new\n');
    const stale = main(['gen', '--check', '--root', root]);
    assert.equal(stale.code, 1);
    assert.match(stale.text, /run node scripts\/seen\.js gen/);
});

test('find: every spelling hits one row; an account lists its videos, a video falls back to its account', () => {
    const { root } = fixture();
    const yt = main(['find', 'youtu.be/ZZ19zhYnDKY', '--root', root]);
    assert.equal(yt.code, 0);
    assert.match(yt.text, /^  2026-11-13  docs\/90-agent\/judgements\/2026-11-13-ai-engineer-summit-2026\.md$/m);
    assert.match(main(['find', 'https://www.youtube.com/live/ZZ19zhYnDKY?si=x', '--root', root]).text, /ai-engineer-summit-2026/);
    assert.match(main(['find', 'https://github.com/googlechrome/modern-web-guidance', '--root', root]).text,
        /^GoogleChrome\/modern-web-guidance — GitHub 專案 — 第一次看 2026-11-13，最近一次看 2026-11-13，看到 4dd9683$/m);
    assert.match(main(['find', 'tiktok.com/@ux_snacks/video/1', '--root', root]).text,
        /^tiktok\.com\/@ux_snacks — 帳號、頻道與清單 — .*，涵蓋到 2026-10-26$/m);
    assert.match(main(['find', 'tiktok.com/@janm_ux', '--root', root]).text, /tiktok\.com\/@janm_ux\/video\/7702490324710542614/);
    const none = main(['find', 'youtube.com/watch?v=nope', '--root', root]);
    assert.equal(none.code, 1);
    assert.match(none.text, /^not seen: youtube\.com\/watch\?v=nope$/m);
    assert.match(none.text, /^near: youtube\.com\/watch\?v=ZZ19zhYnDKY/m);
});

test('add, note and backfill write the side file and one frontmatter line, and gen draws them', () => {
    const { root, read } = fixture();
    const decision = 'docs/03-decisions/2026-09-24-skill-repos.md';
    assert.equal(main(['add', 'github.com/mattpocock/skills', '--judgement', decision, '--root', root]).code, 0);
    assert.equal(main(['add', '--kind', 'video', '--title', 'pstack 影片摘要', '--judgement', J + '2026-11-13-video-five-repos.md', '--root', root]).code, 0);
    assert.equal(main(['add', '--title', 'x', '--judgement', J + '2026-11-13-video-five-repos.md', '--root', root]).code, 2, 'a title with no --kind');
    assert.equal(main(['note', 'https://www.tiktok.com/@ux_snacks?_r=1', '184 篇讀 183 篇', '--root', root]).code, 0);
    const target = J + '2026-11-10-tiktok-ux-by-project-type.md';
    const before = read(target);
    const out = main(['backfill', target, 'https://www.tiktok.com/@uxerflow?_r=1&_t=x', 'tiktok.com/@ux_snacks', '--root', root]);
    assert.match(out.text, /sources: tiktok\.com\/@uxerflow, tiktok\.com\/@ux_snacks/);
    assert.equal(read(target).replace(/^sources: .*\n/m, ''), before, 'only the one line is new');
    main(['backfill', target, 'tiktok.com/@uxerflow@2026-11-09', '--root', root]);
    assert.match(read(target), /^sources: tiktok\.com\/@uxerflow@2026-11-09, tiktok\.com\/@ux_snacks$/m);
    main(['gen', '--root', root]);
    const page = read(seen.PAGE);
    assert.match(page, /\[mattpocock\/skills\]\(https:\/\/github\.com\/mattpocock\/skills\) \| 2026-09-24 .*\[2026-09-24\]\(\.\.\/\.\.\/03-decisions\/2026-09-24-skill-repos\.md\)/);
    assert.match(page, /^\| pstack 影片摘要 \|/m);
    assert.match(page, /184 篇讀 183 篇/);
    assert.match(page, /tiktok\.com\/@ux_snacks\)[^\n]*\[2026-11-10\][^\n]*\[2026-11-08\]/, 'records newest first');
    assert.match(main(['find', 'github.com/mattpocock/skills', '--root', root]).text, /^  2026-09-24  docs\/03-decisions\/2026-09-24-skill-repos\.md$/m);
});

test('a corrupt side file stops gen, add and note with code 1 and is left as it was', () => {
    const { root } = fixture();
    const file = path.join(root, ...seen.SIDE.split('/'));
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const broken = '{"entries": [{"source": "x.com/a"';
    fs.writeFileSync(file, broken);
    const j = J + '2026-11-13-video-five-repos.md';
    for (const argv of [['gen'], ['add', 'github.com/mattpocock/skills', '--judgement', j], ['note', 'github.com/mattpocock/skills', 'hi']]) {
        const r = main(argv.concat('--root', root));
        assert.equal(r.code, 1, argv[0]);
        assert.match(r.text, /cannot be read as JSON/);
        assert.equal(fs.readFileSync(file, 'utf8'), broken, argv[0] + ' left the file alone');
    }
});

test('candidates names judgements with no sources: line by url, topic and the TikTok page', () => {
    const { root, put } = fixture();
    put(J + '2026-11-08-zed-delta-vs-fankeel.md', '---\njudged: 2026-11-08T03:43:14.433Z\n---\n\n# Zed Delta\n\n## Question\n\nhttps://zed.dev/blog/delta-public-beta and http://localhost:3000\n');
    put(J + '2026-11-09-ux-dose-extract.md', '---\njudged: 2026-11-09T00:00:00.000Z\n---\n\n# dose\n\n## Question\n\nq\n');
    put('docs/90-agent/reference/tiktok-sources.md', '| @ux_dose | [x](../judgements/2026-11-09-ux-dose-extract.md) |\n');
    const text = main(['candidates', '--root', root]).text;
    assert.match(text, /^docs\/90-agent\/judgements\/2026-11-08-zed-delta-vs-fankeel\.md — url — https:\/\/zed\.dev\/blog\/delta-public-beta$/m);
    assert.match(text, /^docs\/90-agent\/judgements\/2026-11-10-tiktok-ux-by-project-type\.md — topic$/m);
    assert.match(text, /2026-11-09-ux-dose-extract\.md — tiktok-sources$/m);
    assert.doesNotMatch(text, /ux-snacks-deep-extract/, 'a judgement with sources: is done');
});

test('docs-audit leaves the generated page out of drift and still names a hand-kept twin', () => {
    const root = tmp('fankeel-seen-audit-');
    const NOW = Date.UTC(2026, 10, 14, 12);
    const put = (rel, body, age) => {
        const f = path.join(root, ...rel.split('/'));
        fs.mkdirSync(path.dirname(f), { recursive: true });
        fs.writeFileSync(f, body);
        const at = (NOW - age * 864e5) / 1000;
        fs.utimesSync(f, at, at);
    };
    put('docs/seen.md', seen.render([]) + 'see `lib/badge.js`\n', 60);
    put('docs/hand.md', '# 手寫\n\nsee `lib/badge.js`\n', 60);
    put('lib/badge.js', 'x\n', 3);
    docs.write(root, docs.PRESETS.flat);
    assert.deepEqual(audit.sweep(root, 14, NOW).drift.map((d) => d.file), ['docs/hand.md']);
});

test('render rewrites a path:line citation in a pick so docs-check cannot read it', () => {
    const row = { key: 'github.com/a/b', kind: 'github', name: 'github.com/a/b', title: null, first: '2026-11-10', last: '2026-11-10',
        at: null, pick: 'see `lib/a.js:59-72` and lib/b.js:7', note: '', records: [] };
    const text = seen.render([row]);
    assert.doesNotMatch(text, /\.js:\d/);
    assert.match(text, /lib\/a\.js 第59-72行/);
    assert.match(text, /lib\/b\.js 第7行/);
});

test('fankeel-ask tells a brief to declare sources: and run seen.js find first', () => {
    const skill = fs.readFileSync(path.join(__dirname, '..', 'skills', 'fankeel-ask', 'SKILL.md'), 'utf8');
    assert.match(skill, /one `sources:` line/);
    assert.match(skill, /scripts\/seen\.js find/);
    assert.match(skill, /TikTok or YouTube account/);
});

// The real repository: the committed page matches what gen draws, the two
// lookups survey-7 names both answer, and the hand-kept TikTok page is gone
// with every fact of its four rows on seen.md.
const REPO = path.join(__dirname, '..');

test('the committed seen.md is current — when this is red, run node scripts/seen.js gen', () => {
    const r = main(['gen', '--check', '--root', REPO]);
    assert.equal(r.code, 0, r.text);
});

test('the two lookups survey-7 names print their record and its date', () => {
    const gh = main(['find', 'github.com/mattpocock/skills', '--root', REPO]);
    assert.equal(gh.code, 0, gh.text);
    assert.match(gh.text, /^  2026-09-24  docs\/03-decisions\/2026-09-24-skill-repos\.md$/m);
    const yt = main(['find', 'youtu.be/ZZ19zhYnDKY', '--root', REPO]);
    assert.equal(yt.code, 0, yt.text);
    assert.match(yt.text, /^  2026-11-13  docs\/90-agent\/judgements\/2026-11-13-ai-engineer-summit-2026\.md$/m);
});

test('every fact of the four TikTok rows is on seen.md, and tiktok-sources.md is gone', () => {
    const page = fs.readFileSync(path.join(REPO, ...seen.PAGE.split('/')), 'utf8');
    for (const fact of [
        'tiktok.com/@ux_snacks', '2026-10-26', '2026-11-04 至 11-08', '184 篇讀 183 篇', '2026-05-03', '368 條規則', 'ui-guide.md', '.fankeel/tmp/ux_snacks/',
        'tiktok.com/@uxerflow', '標示 353、抓到 327', '只讀貼文說明文字', '.fankeel/build/ask/',
        'tiktok.com/@ux_dose', '全部 100 篇公開輪播', '多為轉貼', '.playwright-mcp/ux_dose-corpus.json',
        'tiktok.com/@janm_ux/video/7702490324710542614', '三個 Claude 設計 skill',
    ]) assert.ok(page.includes(fact), fact);
    assert.equal(fs.existsSync(path.join(REPO, 'docs', '90-agent', 'reference', 'tiktok-sources.md')), false);
    const index = fs.readFileSync(path.join(REPO, 'docs', 'README.md'), 'utf8');
    assert.ok(!index.includes('tiktok-sources.md'), 'docs/README.md still links tiktok-sources.md');
    assert.ok(index.includes('](90-agent/reference/seen.md)'), 'docs/README.md has no seen.md row');
});
