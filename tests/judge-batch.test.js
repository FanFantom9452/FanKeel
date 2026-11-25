'use strict';

// ask-5 (docs/90-agent/todo/ask-5.md; judgement
// 2026-11-25-orca-parallel-agents.md:209, §9 :220-222): N briefs recorded in
// one session give N judgements, N pages and N index rows, `judge.js open`
// run again leaves the entry alone, and record commits nothing, so the batch
// lands as one commit made after the last record.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'judge.js');
const SKILL = path.join(__dirname, '..', 'skills', 'fankeel-ask', 'SKILL.md');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const TOPICS = [
    ['repo-a', 'https://github.com/owner/repo-a'],
    ['article-b', 'https://example.com/article-b'],
    ['video-c', 'https://www.youtube.com/watch?v=c'],
];

const git = (root, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: root, encoding: 'utf8' });

function seed() {
    const root = tmp('fankeel-judge-batch-');
    registry.ensureLayout(root);
    fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'docs', 'README.md'), '# docs\n\n## Judgements\n\n| question | record |\n|---|---|\n\n## Roles\n');
    git(root, ['init', '-q']);
    git(root, ['add', 'docs/README.md']);
    git(root, ['commit', '-q', '-m', 'seed']);
    registry.writeSession(root, A, { task: '', stage: 'ask', route: ['ask'], active: true, claims: [],
        started: new Date().toISOString(), updated: new Date().toISOString() });
    TOPICS.forEach(([slug, url], i) => {
        fs.writeFileSync(path.join(root, (i + 1) + '-' + slug + '-brief.md'), 'sources: ' + url + '\n\n# Is ' + slug + ' worth borrowing?\n');
        fs.writeFileSync(path.join(root, (i + 1) + '-' + slug + '-answer.md'), 'pick: no ' + slug + '\nwhy: x\n\n## 白話\n\n不借 ' + slug + '。\n');
    });
    return root;
}

function run(root, args) {
    const env = { ...process.env, CLAUDE_CONFIG_DIR: tmp('fankeel-judge-batch-cfg-') };
    try {
        return { out: execFileSync(process.execPath, [SCRIPT, ...args, '--root', root], { encoding: 'utf8', cwd: root, env }), code: 0 };
    } catch (e) {
        return { out: String(e.stdout || '') + String(e.stderr || ''), code: e.status };
    }
}

test('three briefs recorded in one session give three judgements, three pages and three index rows, and no commit', () => {
    const root = seed();
    assert.match(run(root, ['open', '--session', A]).out, /is active — nothing opened/);
    TOPICS.forEach(([slug], i) => {
        const r = run(root, ['record', '--session', A, '--brief', path.join(root, (i + 1) + '-' + slug + '-brief.md'),
            '--answer', path.join(root, (i + 1) + '-' + slug + '-answer.md'), '--slug', slug]);
        assert.equal(r.code, 0, r.out);
        assert.match(r.out, /^index row: /m);
    });
    const files = fs.readdirSync(path.join(root, 'docs', 'judgements'));
    assert.equal(files.filter((f) => f.endsWith('.md')).length, 3);
    assert.equal(files.filter((f) => f.endsWith('.html')).length, 3);
    for (const [slug] of TOPICS) assert.ok(files.some((f) => f.endsWith('-' + slug + '.md')), slug);
    const index = fs.readFileSync(path.join(root, 'docs', 'README.md'), 'utf8');
    assert.equal(index.split('\n').filter((l) => /^\| Is .+ worth borrowing\? \| \[judgements\//.test(l)).length, 3);
    assert.equal(git(root, ['rev-list', '--count', 'HEAD']).trim(), '1', 'record made a commit');
    const status = git(root, ['status', '--porcelain']);
    assert.match(status, /^ M docs\/README\.md$/m);
    assert.match(status, /^\?\? docs\/judgements\/$/m);
});

test('the ask skill takes several questions: open once, a brief and a judge each, record per brief, one commit after the last', () => {
    const t = fs.readFileSync(SKILL, 'utf8').replace(/\s+/g, ' ');
    assert.match(t, /## Several questions at once/);
    assert.match(t, /sources on one topic stay one brief/);
    assert.match(t, /Step 1: `judge\.js open` once, then one brief per question/);
    assert.match(t, /Step 2: every judge in one response/);
    assert.match(t, /Step 3: `record` per brief with its own `--slug`/);
    assert.match(t, /`record` commits nothing; after the last, one commit carries every record, page and index row/);
    assert.doesNotMatch(t, /One-shot means one/);
    assert.doesNotMatch(t, /It interrupts; it does not run alongside/);
});
