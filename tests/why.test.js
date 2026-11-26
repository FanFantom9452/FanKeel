'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const docsearch = require('../lib/docsearch.js');
const { why, format, whyAcross, groupsOf, filesOf, formatFiles } =require('../scripts/why.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'why.js');
const TASK = 'task-20260105T010101';

function put(dir, rel, text) {
    const file = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
}

function git(dir, args) {
    return execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' });
}

// One page per kind, a TODO hit only by its file name, an ask brief, and a
// commit carrying Fankeel-Task with its records directory present. Built once
// per file and copied for each test (test-26): a build was three git starts,
// a copy is none. The copy keeps mtimes, which order the rows.
let template = null;
function seed() {
    if (!template) {
        const dir = tmp('fankeel-why-tpl-');
        put(dir, '.fankeel/docs.json', JSON.stringify({ buckets: [
            { path: 'docs/reference', role: 'reference' },
            { path: 'docs/decisions', role: 'decision' },
            { path: 'docs/archive', role: 'archive' },
            { path: 'docs/todo', role: 'todo' },
            { path: 'docs/judgements', role: 'report' },
            { path: 'docs/records', role: 'report' },
        ] }));
        put(dir, 'docs/decisions/2026-01-02-pick-colour.md', '# Pick colour\n\nWe chose warm.\nBecause of the pane-12 complaint.\nIt was cheaper.\n');
        put(dir, 'docs/archive/2026-01-05-pane-plan.md', '# Pane plan\n\npane-12 is dropped.\n');
        put(dir, 'docs/todo/pane-12.md', '---\nlabel: pane\ndone:\n  at: 2026-01-06\n  sha: abc1234\n---\n\n# Pane web button\n\nNot doing it.\n');
        put(dir, 'docs/reference/pane.md', '# Pane\n\nSee pane-12 for history.\n');
        put(dir, 'docs/judgements/2026-01-03-pane.md', '---\njudged: 2026-01-03T00:00:00.000Z\n---\n\n# Pane judgement\n\nKeep pane-12 out.\n');
        put(dir, 'docs/records/' + TASK + '/survey.md', '# survey\n\nnothing here\n');
        put(dir, '.fankeel/build/ask/3-pane-brief.md', '# brief\n\nWhy was pane-12 dropped?\n');
        git(dir, ['init', '-q']);
        git(dir, ['add', '-A']);
        git(dir, ['commit', '-q', '-m', 'docs: drop pane-12\n\nFankeel-Task: ' + TASK]);
        template = dir;
    }
    const dir = tmp('fankeel-why-');
    fs.cpSync(template, dir, { recursive: true, preserveTimestamps: true });
    return dir;
}

const row = (rows, where) => rows.find((r) => r.where.startsWith(where));

// The tests that only read why(seed(), ['pane-12']) share one call: why() starts
// git twice per call, and these five asked the same question of the same tree.
// None of them changes the rows or the tree.
let shared = null;
function pane12() {
    if (!shared) {
        const dir = seed();
        shared = { dir, rows: why(dir, ['pane-12']) };
    }
    return shared;
}

test('every term must appear in the page: two terms keep only the page holding both', () => {
    const dir = seed();
    const rows = why(dir, ['pane-12', 'cheaper']);
    assert.deepEqual(rows.map((r) => r.where), ['docs/decisions/2026-01-02-pick-colour.md:4']);
});

test('a hit line carries the line above and the line below, and a page kind for each bucket', () => {
    const { rows } = pane12();
    const decision = row(rows, 'docs/decisions/');
    assert.equal(decision.kind, '決策');
    assert.equal(decision.text, 'Because of the pane-12 complaint.');
    assert.deepEqual(decision.around, ['We chose warm.', 'It was cheaper.']);
    assert.equal(row(rows, 'docs/archive/').kind, '封存');
    assert.equal(row(rows, 'docs/judgements/').kind, '判決');
    assert.equal(row(rows, 'docs/reference/').kind, '現行');
    assert.equal(row(rows, '.fankeel/build/ask/').kind, 'brief');
});

test('a page matched only by its path shows line 1 and its title, no context, and a TODO links its done sha', () => {
    const todo = row(pane12().rows, 'docs/todo/');
    assert.equal(todo.where, 'docs/todo/pane-12.md:1');
    assert.equal(todo.text, 'Pane web button');
    assert.deepEqual(todo.around, []);
    assert.equal(todo.link, '→ abc1234');
});

test('a commit whose message holds the term is a row, linked to its records directory', () => {
    const commit = pane12().rows.find((r) => r.kind === 'commit');
    assert.ok(commit, 'no commit row');
    assert.equal(commit.text, 'docs: drop pane-12');
    assert.equal(commit.link, '→ docs/records/' + TASK + '/');
});

test('rows run newest first, and a term that is a tracked path reads its git log', () => {
    const { dir, rows } = pane12();
    const at = (where) => rows.findIndex((r) => r.where.startsWith(where));
    assert.ok(at('docs/archive/') < at('docs/judgements/'));
    assert.ok(at('docs/judgements/') < at('docs/decisions/'));
    const byPath = why(dir, ['docs/archive/2026-01-05-pane-plan.md']);
    assert.ok(byPath.some((r) => r.kind === 'commit' && r.text === 'docs: drop pane-12'));
});

test('format prints the head, the rows with indented context, how many were left out, and what was not read', () => {
    const { rows } = pane12();
    const out = format(['pane-12'], rows, 2).split('\n');
    assert.equal(out[0], 'why: pane-12 — 最新在前；現行以外都是當時的紀錄');
    assert.ok(out.includes('還有 ' + (rows.length - 2) + ' 筆沒列'));
    assert.equal(out[out.length - 1], '沒掃的：聊天裡的決定');
    const full = format(['pane-12'], rows, 20);
    assert.match(full, /\n {4}We chose warm\.\n/);
    assert.ok(!full.includes('筆沒列'));
});

test('the station default still searches reference and decision pages only', () => {
    const dir = seed();
    const rels = docsearch.pagesOf(dir).map((p) => p.rel).sort();
    assert.deepEqual(rels, ['docs/decisions/2026-01-02-pick-colour.md', 'docs/reference/pane.md']);
});

test('the command prints the rows for --project and refuses no terms', () => {
    const dir = seed();
    const out = execFileSync(process.execPath, [SCRIPT, 'pane-12', '--project', dir], { encoding: 'utf8' });
    assert.match(out, /^why: pane-12 /);
    assert.match(out, /決策 {2}docs\/decisions\/2026-01-02-pick-colour\.md:4 {2}Because of the pane-12 complaint\./);
    let code = 0;
    try { execFileSync(process.execPath, [SCRIPT, '--project', dir], { encoding: 'utf8' }); } catch (e) { code = e.status; }
    assert.equal(code, 1);
});

test('a failed git call is named on the closing line instead of reading as no hits', () => {
    const dir = tmp('fankeel-why-nogit-');
    put(dir, '.fankeel/docs.json', JSON.stringify({ buckets: [{ path: 'docs/decisions', role: 'decision' }] }));
    put(dir, 'docs/x.md', '# x\n');
    const rows = why(dir, ['zzz-nothing']);
    assert.equal(rows.length, 0);
    assert.ok(rows.notes.length > 0);
    const out = format(['zzz-nothing'], rows, 20).split('\n');
    assert.match(out[out.length - 1], /^沒掃的：git 紀錄（.+）、聊天裡的決定$/);
});

test('a bare directory word still gets its commit-message search, only a tracked file is a path', () => {
    const dir = seed();
    git(dir, ['commit', '-q', '--allow-empty', '-m', 'docs: reword the docs tone']);
    const rows = why(dir, ['docs']);
    assert.ok(rows.some((r) => r.kind === 'commit' && r.text === 'docs: reword the docs tone'));
    assert.deepEqual(rows.notes, []);
});

test('a page over the size cap is named on the closing line, not skipped silently', () => {
    const dir = tmp('fankeel-why-big-');
    put(dir, '.fankeel/docs.json', JSON.stringify({ buckets: [{ path: 'docs/decisions', role: 'decision' }] }));
    put(dir, 'docs/decisions/2026-01-02-huge.md', '# Huge\n\npane-12 here\n' + 'x'.repeat(520 * 1024));
    const rows = why(dir, ['pane-12']);
    assert.equal(rows.filter((r) => r.page).length, 0);
    const out = format(['pane-12'], rows, 20).split('\n');
    assert.match(out[out.length - 1], /^沒掃的：.*2026-01-02-huge\.md.*聊天裡的決定$/);
});

// survey-7: a source written any way hits the same judgement, through lib/seen.js.
test('a term written as a link hits a sources: line and a body link to the same repo, however each is written', () => {
    const dir = seed();
    put(dir, 'docs/judgements/2026-01-07-skills.md', '---\njudged: 2026-01-07T00:00:00.000Z\nsources: mattpocock/skills@abc1234\n---\n\n# Skills repo\n\nRead it.\n');
    put(dir, 'docs/decisions/2026-01-08-borrow.md', '# Borrow\n\nFrom https://github.com/MattPocock/skills/tree/main we take one rule.\n');
    const seen = {};
    for (const term of ['https://github.com/MattPocock/skills.git', 'github.com/mattpocock/skills/', 'github.com/mattpocock/skills']) {
        seen[term] = why(dir, [term]);
        const wheres = seen[term].filter((r) => r.page).map((r) => r.where.split(':')[0]).sort();
        assert.deepEqual(wheres, ['docs/decisions/2026-01-08-borrow.md', 'docs/judgements/2026-01-07-skills.md'], term);
    }
    const judged = seen['https://github.com/MattPocock/skills.git'].find((r) => r.where.startsWith('docs/judgements/2026-01-07'));
    assert.equal(judged.where, 'docs/judgements/2026-01-07-skills.md:3');
});

test('a word that is not a link still matches by substring only', () => {
    const dir = seed();
    put(dir, 'docs/decisions/2026-01-08-borrow.md', '# Borrow\n\nFrom https://github.com/MattPocock/skills/tree/main we take one rule.\n');
    assert.deepEqual(why(dir, ['skills.git']).filter((r) => r.page), []);
    assert.equal(why(dir, ['mattpocock']).filter((r) => r.page).length, 1);
});

// judge-8: a judgement a later one corrected says so on its row.
test('a page with superseded_by: carries the newer file name, and format prints the mark at the row end', () => {
    const dir = seed();
    put(dir, 'docs/judgements/2026-01-04-pane-old.md', '---\njudged: 2026-01-04T00:00:00.000Z\nsuperseded_by: 2026-01-09-pane-again.md\n---\n\n# Old pane\n\npane-12 stays.\n');
    const rows = why(dir, ['pane-12']);
    const old = row(rows, 'docs/judgements/2026-01-04-pane-old.md');
    assert.equal(old.superseded, '2026-01-09-pane-again');
    assert.equal(row(rows, 'docs/judgements/2026-01-03-pane.md').superseded, null);
    const lines = format(['pane-12'], rows, 50).split('\n');
    const line = lines.find((l) => l.includes('2026-01-04-pane-old.md'));
    assert.ok(line.endsWith('  （已被 2026-01-09-pane-again 修正）'), line);
    assert.ok(!lines.find((l) => l.includes('2026-01-03-pane.md')).includes('已被'));
});

test('superseded_by: written in backticks, as a relative path or with backslashes still names the bare file', () => {
    const dir = seed();
    put(dir, 'docs/judgements/2026-01-05-tick.md', '---\nsuperseded_by: `docs/judgements/2026-01-09-tick-again.md`\n---\n\n# Tick\n\npane-12 here.\n');
    put(dir, 'docs/judgements/2026-01-05-rel.md', '---\nsuperseded_by: ../x/2026-01-09-a.md\n---\n\n# Rel\n\npane-12 here.\n');
    put(dir, 'docs/judgements/2026-01-05-back.md', '---\nsuperseded_by: docs\\judgements\\2026-01-09-b.md\n---\n\n# Back\n\npane-12 here.\n');
    const rows = why(dir, ['pane-12']);
    assert.equal(row(rows, 'docs/judgements/2026-01-05-tick.md').superseded, '2026-01-09-tick-again');
    assert.equal(row(rows, 'docs/judgements/2026-01-05-rel.md').superseded, '2026-01-09-a');
    assert.equal(row(rows, 'docs/judgements/2026-01-05-back.md').superseded, '2026-01-09-b');
});

test('a link term hits a deeper link under it on any host, not only a github repo', () => {
    const dir = seed();
    put(dir, 'docs/decisions/2026-01-08-docs.md', '# Docs\n\nSee http://www.example.com/docs/page for the rule.\n');
    const rows = why(dir, ['https://example.com/docs']).filter((r) => r.page);
    assert.deepEqual(rows.map((r) => r.where), ['docs/decisions/2026-01-08-docs.md:3']);
});

// why-2: --projects searches every project on the registry's list that keeps
// a .fankeel/docs.json, and each row names its project.
function workspace() {
    const reg = tmp('fankeel-why-reg-');
    fs.mkdirSync(path.join(reg, '.fankeel', 'sessions'), { recursive: true });
    const alpha = seed();
    const beta = tmp('fankeel-why-beta-');
    put(beta, '.fankeel/docs.json', JSON.stringify({ buckets: [{ path: 'docs/decisions', role: 'decision' }] }));
    put(beta, 'docs/decisions/2026-02-01-pane.md', '# Beta pane\n\npane-12 came back here.\n');
    const bare = tmp('fankeel-why-bare-');
    put(bare, 'docs/notes.md', 'pane-12\n');
    put(reg, '.fankeel/projects.json', JSON.stringify({ projects: [
        { name: 'alpha', path: alpha },
        { name: 'beta', path: beta },
        { name: 'bare', path: bare },
    ] }));
    return { reg, alpha, beta, bare };
}

test('--projects lists the hits of every listed project with a docs.json, each row naming its project', () => {
    const { reg } = workspace();
    const rows = whyAcross(reg, ['pane-12']);
    assert.ok(rows.some((r) => r.project === 'alpha' && r.where === 'docs/decisions/2026-01-02-pick-colour.md:4'));
    assert.ok(rows.some((r) => r.project === 'beta' && r.where === 'docs/decisions/2026-02-01-pane.md:3'));
    assert.ok(rows.every((r) => r.project === 'alpha' || r.project === 'beta'));
    assert.ok(rows.skipped.includes('bare（沒有 .fankeel/docs.json）'));
    for (let i = 1; i < rows.length; i++) assert.ok(rows[i - 1].date >= rows[i].date, 'newest first');
    const out = format(['pane-12'], rows, 50).split('\n');
    assert.ok(out.includes('2026-02-01  決策  beta  docs/decisions/2026-02-01-pane.md:3  pane-12 came back here.'), out.join('\n'));
    assert.match(out[out.length - 1], /bare（沒有 \.fankeel\/docs\.json）/);
});

test('without --projects, or with no project list, the output is what one project prints', () => {
    const alpha = seed();
    fs.mkdirSync(path.join(alpha, '.fankeel', 'sessions'), { recursive: true });
    const one = execFileSync(process.execPath, [SCRIPT, 'pane-12', '--project', alpha], { encoding: 'utf8' });
    assert.equal(one, format(['pane-12'], why(alpha, ['pane-12']), 20) + '\n');
    assert.equal(whyAcross(alpha, ['pane-12']), null);
    const noList = execFileSync(process.execPath, [SCRIPT, 'pane-12', '--project', alpha, '--projects'], { encoding: 'utf8' });
    assert.equal(noList, one);
});

test('the command reads the list beside the registry it finds from --project', () => {
    const { reg } = workspace();
    const out = execFileSync(process.execPath, [SCRIPT, 'pane-12', '--project', reg, '--projects'], { encoding: 'utf8' });
    assert.match(out, /決策 {2}beta {2}docs\/decisions\/2026-02-01-pane\.md:3 {2}pane-12 came back here\./);
    assert.match(out, /決策 {2}alpha {2}docs\/decisions\/2026-01-02-pick-colour\.md:4 {2}Because of the pane-12 complaint\./);
});

// why-3 (judgement 2026-11-26-qmd-local-search.md:249): commas join the names
// one thing goes by; every group still has to be hit.
test('a,b hits a page holding either alias, and two separate terms need both', () => {
    const dir = seed();
    put(dir, 'docs/decisions/2026-01-10-zh.md', '# 中文頁\n\n這裡講搜尋。\n');
    put(dir, 'docs/decisions/2026-01-11-en.md', '# English page\n\nThis is about search.\n');
    const pages = (terms) => why(dir, terms).filter((r) => r.page).map((r) => r.where.split(':')[0]).sort();
    assert.deepEqual(pages(['search,搜尋']), ['docs/decisions/2026-01-10-zh.md', 'docs/decisions/2026-01-11-en.md']);
    assert.deepEqual(pages(['search', '搜尋']), []);
    const zh = why(dir, ['search,搜尋']).find((r) => r.where.startsWith('docs/decisions/2026-01-10-zh.md'));
    assert.equal(zh.where, 'docs/decisions/2026-01-10-zh.md:3');
});

test('groupsOf splits on commas, trims, drops empty aliases and empty groups', () => {
    assert.deepEqual(groupsOf(['Search, 搜尋', ',', 'scope']).map((g) => g.terms), [['search', '搜尋'], ['scope']]);
    assert.deepEqual(groupsOf(['Search,搜尋'])[0].raw, ['Search', '搜尋']);
});

test('the commit side needs one alias of every group, and an alias is matched literally', () => {
    const dir = seed();
    git(dir, ['commit', '-q', '--allow-empty', '-m', 'docs: 搜尋 scope narrowed']);
    git(dir, ['commit', '-q', '--allow-empty', '-m', 'docs: search a.b only']);
    git(dir, ['commit', '-q', '--allow-empty', '-m', 'docs: axb typo']);
    const commits = (terms) => why(dir, terms).filter((r) => r.kind === 'commit').map((r) => r.text).sort();
    assert.deepEqual(commits(['search,搜尋', 'scope,a.b']), ['docs: search a.b only', 'docs: 搜尋 scope narrowed']);
    assert.deepEqual(commits(['search,搜尋', 'narrowed']), ['docs: 搜尋 scope narrowed']);
    assert.deepEqual(commits(['a.b']), ['docs: search a.b only']);
});

test('the command refuses terms that are only commas', () => {
    const dir = seed();
    let code = 0;
    try { execFileSync(process.execPath, [SCRIPT, ',', '--project', dir], { encoding: 'utf8' }); } catch (e) { code = e.status; }
    assert.equal(code, 1);
});

// why-4 (judgement 2026-11-26-qmd-local-search.md:250): one row per file,
// ranked by groups hit, then title or pick: hit, then hit lines, then date.
test('--files ranks a page whose title holds the term above a newer page that names it once', () => {
    const dir = seed();
    put(dir, 'docs/decisions/2026-01-01-graphify.md', '# Graphify trial\n\npick: remove graphify\n');
    put(dir, 'docs/decisions/2026-01-20-later.md', '# Later\n\nIn passing, graphify came up.\n');
    const rows = filesOf(dir, ['graphify']);
    assert.deepEqual(rows.map((r) => r.path), ['docs/decisions/2026-01-01-graphify.md', 'docs/decisions/2026-01-20-later.md']);
    assert.deepEqual(rows[0], { path: 'docs/decisions/2026-01-01-graphify.md', hit: 1, of: 1, title: true, lines: 2, date: '2026-01-01' });
    assert.equal(rows[1].title, false);
});

test('--files lists a page that hits some groups under one that hits all, in five columns', () => {
    const dir = seed();
    put(dir, 'docs/decisions/2026-01-12-both.md', '# Both\n\nscope of grep.\n');
    put(dir, 'docs/decisions/2026-01-13-one.md', '# One\n\ngrep grep grep.\n');
    const rows = filesOf(dir, ['grep,ripgrep', 'scope,範圍']);
    assert.deepEqual(rows.map((r) => [r.path, r.hit]), [['docs/decisions/2026-01-12-both.md', 2], ['docs/decisions/2026-01-13-one.md', 1]]);
    const out = formatFiles(['grep,ripgrep', 'scope,範圍'], rows, 20).split('\n');
    assert.match(out[0], /^why --files: grep,ripgrep scope,範圍 — /);
    assert.equal(out[1], 'docs/decisions/2026-01-12-both.md  2/2  n  1  2026-01-12');
    assert.equal(out[2], 'docs/decisions/2026-01-13-one.md  1/2  n  1  2026-01-13');
    assert.match(out[out.length - 1], /^沒掃的：.*git 紀錄（--files 只列檔/);
});

test('the command prints --files rows, and refuses --files with --projects', () => {
    const dir = seed();
    const out = execFileSync(process.execPath, [SCRIPT, '--files', 'pane-12', '--project', dir], { encoding: 'utf8' });
    assert.match(out, /^why --files: pane-12 /);
    assert.match(out, /\ndocs\/todo\/pane-12\.md {2}1\/1 {2}y {2}0 {2}/);
    let code = 0;
    try { execFileSync(process.execPath, [SCRIPT, '--files', 'pane-12', '--project', dir, '--projects'], { encoding: 'utf8' }); } catch (e) { code = e.status; }
    assert.equal(code, 1);
});

// judge-10 (judgement 2026-11-26-qmd-local-search.md:251): asked about a
// judgement's path, why.js lists the later ones whose related: names it.
test('a judgement path lists the judgements whose related: names it; none (…) names nothing', () => {
    const dir = seed();
    put(dir, 'docs/judgements/2026-01-10-cites.md', '---\njudged: 2026-01-10T00:00:00.000Z\nrelated: docs/judgements/2026-01-03-pane.md, 2026-01-01-other.md\n---\n\n# Cites\n');
    put(dir, 'docs/judgements/2026-01-11-none.md', '---\njudged: 2026-01-11T00:00:00.000Z\nrelated: none (2026-01-03-pane 面板)\n---\n\n# None\n');
    put(dir, 'docs/judgements/2026-01-12-bare.md', '---\nrelated: `2026-01-03-pane`\n---\n\n# Bare\n');
    const rows = why(dir, ['docs/judgements/2026-01-03-pane.md']);
    assert.deepEqual(rows.citedBy.map((c) => c.where), ['docs/judgements/2026-01-12-bare.md', 'docs/judgements/2026-01-10-cites.md']);
    const out = format(['docs/judgements/2026-01-03-pane.md'], rows, 20).split('\n');
    const at = out.indexOf('後來引用它的判決：');
    assert.ok(at > 0, out.join('\n'));
    assert.equal(out[at + 1], '    2026-01-12  docs/judgements/2026-01-12-bare.md');
    assert.equal(out[at + 2], '    2026-01-10  docs/judgements/2026-01-10-cites.md');
    assert.match(out[out.length - 1], /^沒掃的：/);
    assert.equal(why(dir, ['pane-12']).citedBy, undefined);
    assert.equal(why(dir, ['docs/archive/2026-01-05-pane-plan.md']).citedBy, undefined);
});
