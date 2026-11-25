'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const { findCites, checkReport, format, parseArgs } = require('../scripts/cite-check.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'cite-check.js');

function git(cwd, ...args) {
    return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

// Two commits: the first is the tree the reader read, the second changes
// lib/b.js line 2 after it.
function repo() {
    const dir = tmp('fankeel-cite-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.mkdirSync(path.join(dir, 'lib'));
    fs.writeFileSync(path.join(dir, 'lib', 'a.js'), "'use strict';\nfunction alpha() {\n    return 1;\n}\nmodule.exports = { alpha };\n");
    fs.writeFileSync(path.join(dir, 'lib', 'b.js'), 'const x = 1;\nconst y = 2;\nmodule.exports = { x, y };\n');
    git(dir, 'add', '.');
    git(dir, 'commit', '-qm', 'read here');
    const read = git(dir, 'rev-parse', '--short', 'HEAD');
    fs.writeFileSync(path.join(dir, 'lib', 'b.js'), 'const x = 1;\nconst y = 3;\nmodule.exports = { x, y };\n');
    git(dir, 'commit', '-qam', 'changed after');
    return { dir, read };
}

function run(dir, file) {
    const r = spawnSync(process.execPath, [SCRIPT, '--root', dir, file], { encoding: 'utf8' });
    return { code: r.status, stdout: r.stdout, stderr: r.stderr };
}

const right = (sha) => [
    '- `lib/a.js:2` @' + sha + ' `function alpha() {` opens it. EXTRACTED',
    '- `lib/a.js:3-4` @' + sha + ' `return 1;` is the body. EXTRACTED',
    '- `lib/b.js:1` @' + sha + ' `const x = 1;` EXTRACTED',
];
// One of each kind: past the end, a quote not on its line, a line changed after the sha.
const planted = (sha) => [
    '- `lib/a.js:9` @' + sha + ' `return 1;` EXTRACTED',
    '- `lib/a.js:5` @' + sha + ' `function beta()` EXTRACTED',
    '- `lib/b.js:2` @' + sha + ' `const y = 2;` EXTRACTED',
];

test('three planted wrong citations among three right ones: exactly those three are named, exit 1', () => {
    const { dir, read } = repo();
    const file = path.join(dir, 'report.md');
    fs.writeFileSync(file, right(read).concat(planted(read)).join('\n') + '\n');
    const r = run(dir, file);
    assert.equal(r.code, 1, r.stderr);
    const out = r.stdout.trim().split('\n');
    assert.equal(out[0], 'cite-check: 6 citations, 3 match, 3 do not');
    assert.equal(out.length, 4, r.stdout);
    assert.match(out[1], /^ {2}lib\/a\.js:9 @[0-9a-f]{7} — past end of file: lib\/a\.js has 5 lines$/);
    assert.match(out[2], /^ {2}lib\/a\.js:5 @[0-9a-f]{7} — quote not on line 5: `function beta\(\)`$/);
    assert.match(out[3], /^ {2}lib\/b\.js:2 @[0-9a-f]{7} — changed since [0-9a-f]{7}: line 2 now reads `const y = 3;`$/);
});

test('a report whose citations are all right exits 0', () => {
    const { dir, read } = repo();
    const file = path.join(dir, 'report.md');
    fs.writeFileSync(file, right(read).join('\n') + '\n');
    const r = run(dir, file);
    assert.equal(r.code, 0, r.stdout + r.stderr);
    assert.equal(r.stdout, 'cite-check: 3 citations, 3 match, 0 do not\n');
});

test('findCites: a citation with its sha and quote; absolute paths, URLs and a code span later in the sentence are not read as one', () => {
    const text = [
        '`lib/refs.js:30` @ce8a705 `function resolveRef(root, fromRel, ref) {`',
        'see F:/ymlab/fankeel/lib/refs.js:54 and http://127.0.0.1:11434/x.js:3',
        'scripts/commit.js:184-186 runs `worktree remove`',
        'no shared list (todo/security-1.md:2026-10-16 note)',
    ].join('\n');
    assert.deepEqual(findCites(text), [
        { path: 'lib/refs.js', line: 30, end: 30, sha: 'ce8a705', quote: 'function resolveRef(root, fromRel, ref) {', label: 'lib/refs.js:30' },
        { path: 'scripts/commit.js', line: 184, end: 186, sha: null, quote: null, label: 'scripts/commit.js:184-186' },
    ]);
});

test('checkReport: a sha the repository does not have is named, not read as a missing file', () => {
    const { dir } = repo();
    const r = checkReport('`lib/a.js:2` @deadbee `function alpha() {`', { root: dir });
    assert.equal(r.length, 1);
    assert.equal(r[0].why, 'unknown commit deadbee');
    assert.equal(format([]), 'cite-check: 0 citations, 0 match, 0 do not\n');
});

test('checkReport: a shortened path resolves only when exactly one file ends in those segments', () => {
    const { dir } = repo();
    for (const f of ['a/todo/x.md', 'b/todo/x.md', 'a/only/y.md']) {
        fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
        fs.writeFileSync(path.join(dir, f), 'one\n');
    }
    git(dir, 'add', '.');
    git(dir, 'commit', '-qm', 'tails');
    const sha = git(dir, 'rev-parse', '--short', 'HEAD');
    const r = checkReport('`todo/x.md:1` @' + sha + ' `one`\n\n`only/y.md:1` @' + sha + ' `one`\n', { root: dir });
    assert.equal(r.length, 2);
    assert.equal(r[0].cite.path, 'todo/x.md');
    assert.equal(r[0].why, 'no such file at ' + sha);
    assert.equal(r[1].cite.path, 'only/y.md');
    assert.equal(r[1].why, null);
});

test('parseArgs: a file or -, and no commit git would read as an option', () => {
    assert.equal(parseArgs(['r.md']).file, 'r.md');
    assert.equal(parseArgs(['-']).file, '-');
    assert.equal(parseArgs(['--sha', 'abc1234', '--at', 'HEAD', 'r.md']).at, 'HEAD');
    assert.ok(parseArgs([]).error, 'no file');
    assert.ok(parseArgs(['--bogus', 'r.md']).error, 'an unknown flag');
    assert.ok(parseArgs(['--at', '--output=x', 'r.md']).error, 'an --at starting with -');
});

const FIX = path.join(__dirname, 'fixtures', 'cite-check');
const ROOT = path.join(__dirname, '..');

// real-NN.txt: a header (sha:, source:, one `wrong: <label> — <why>` line per
// citation the reader got wrong, or `wrong: none`), a line `---`, then the
// reader's return verbatim.
function fixture(name) {
    const raw = fs.readFileSync(path.join(FIX, name), 'utf8').replace(/\r\n/g, '\n');
    const cut = raw.indexOf('\n---\n');
    const head = raw.slice(0, cut).split('\n');
    const field = (k) => head.filter((l) => l.startsWith(k + ': ')).map((l) => l.slice(k.length + 2));
    const wrong = field('wrong').filter((w) => w !== 'none').map((w) => w.split(' — ')[0]);
    return { name, sha: field('sha')[0], wrong, text: raw.slice(cut + 5) };
}

test('20 real reader returns, frozen at the commit each was read at: at most 2 citations flagged that the reader got right', (t) => {
    const names = fs.readdirSync(FIX).filter((n) => /^real-\d\d\.txt$/.test(n)).sort();
    assert.equal(names.length, 20);
    const all = names.map(fixture);
    for (const f of all) assert.match(f.sha || '', /^[0-9a-f]{40}$/, f.name);
    // A release clone may not carry these commits; the commit is the evidence, so without it there is nothing to check.
    const missing = all.filter((f) => spawnSync('git', ['cat-file', '-e', f.sha + '^{commit}'], { cwd: ROOT }).status !== 0);
    if (missing.length) {
        t.skip(missing.length + ' fixture commits are not in this clone: ' + missing.map((f) => f.name).join(', '));
        return;
    }
    const falsePositive = [];
    for (const f of all) {
        const results = checkReport(f.text, { root: ROOT, sha: f.sha, at: f.sha });
        assert.ok(results.length >= 1, f.name + ' holds no citation of this tree');
        for (const w of f.wrong) assert.ok(results.some((r) => r.why && r.cite.label === w), f.name + ': ' + w + ' is labelled wrong and not flagged');
        for (const r of results) if (r.why && !f.wrong.includes(r.cite.label)) falsePositive.push(f.name + ' ' + r.cite.label + ' — ' + r.why);
    }
    assert.ok(falsePositive.length <= 2, falsePositive.length + ' false positives:\n' + falsePositive.join('\n'));
});

test('the reader file shows the citation shape cite-check reads, and its example is a true line', () => {
    const reader = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-reader.md'), 'utf8').replace(/\r\n/g, '\n');
    const ret = reader.split('\n## Return\n')[1];
    assert.ok(ret, 'agents/fankeel-reader.md has no ## Return');
    assert.match(ret.replace(/\s+/g, ' '), /short sha/);
    assert.match(ret, /scripts\/cite-check\.js/);
    const cite = findCites(ret).find((c) => c.label === 'lib/refs.js:30');
    assert.ok(cite, 'the Return section shows no lib/refs.js:30 example');
    assert.match(cite.sha || '', /^[0-9a-f]{7}$/);
    assert.equal(cite.quote, 'function resolveRef(root, fromRel, ref) {');
    const line30 = fs.readFileSync(path.join(ROOT, 'lib', 'refs.js'), 'utf8').split(/\r?\n/)[29];
    assert.ok(line30.includes(cite.quote), 'lib/refs.js:30 no longer reads ' + cite.quote);
});

const { checkRetro, turnsFrom } = require('../scripts/cite-check.js');
const bundle = require('../lib/bundle.js');

// retro-3: a retro's `evidence: turn <n> — "…"` lines checked against turn n
// of the same transcript, numbered as conversation.js --tools --format jsonl
// prints them (judgement 2026-11-25-claude-cookbook-borrow.md:107).
function transcript() {
    const dir = tmp('fankeel-cite-retro-');
    const at = '2026-11-25T10:00:00.000Z';
    const rows = [
        { type: 'user', timestamp: at, message: { content: '把收工的程序關掉' } },
        { type: 'assistant', timestamp: at, message: { id: 'm1', model: 'claude-opus', content: [{ type: 'text', text: '我先看 land.js 的 procLines' }] } },
        { type: 'assistant', timestamp: at, message: { id: 'm2', model: 'claude-opus', content: [{ type: 'tool_use', id: 't1', name: 'Read', input: { file_path: 'scripts/land.js' } }] } },
        { type: 'user', timestamp: at, message: { content: '不對，chrome 也要關' } },
    ];
    const file = path.join(dir, 'sid.jsonl');
    fs.writeFileSync(file, rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
    return { dir, file };
}

const RETURN = [
    'retro: sid — 4 turns read, 3 hunks',
    'evidence: turn 4 — "chrome 也要關" · facet: 其他流程',
    '--- a/skills/fankeel-land/SKILL.md',
    'evidence: turn 1 — "chrome 也要關" · facet: 其他流程',
    'evidence: turn 2 — "這句沒有人說過" · facet: 鬼打牆',
    'evidence: turn 1 — "收工…關掉" · facet: 其他流程',
].join('\n');

test('checkRetro names the quote in another turn and the quote in none, and passes an elided one', () => {
    const turns = turnsFrom({ transcript: transcript().file });
    assert.equal(turns.length, 4);
    const r = checkRetro(RETURN, turns);
    assert.deepEqual(r.map((x) => [x.line, x.turn, x.why]), [
        [2, 4, null],
        [4, 1, 'in turn 4, not 1'],
        [5, 2, 'in no turn'],
        [6, 1, null],
    ]);
});

test('--retro over a bundle exits 1 and prints one line per wrong quote @slow', () => {
    const { dir, file } = transcript();
    const gz = path.join(dir, 'b.jsonl.gz');
    fs.writeFileSync(gz, bundle.pack(['sid'], [{ rel: 'sid.jsonl', file }], [], {}));
    const ret = path.join(dir, 'retro.md');
    fs.writeFileSync(ret, RETURN + '\n');
    const r = spawnSync(process.execPath, [SCRIPT, '--retro', ret, '--bundle', gz], { encoding: 'utf8' });
    assert.equal(r.status, 1, r.stderr);
    assert.deepEqual(r.stdout.trim().split('\n'), [
        'cite-check: 4 evidence lines, 2 match, 2 do not',
        '  line 4 turn 1 — in turn 4, not 1: "chrome 也要關"',
        '  line 5 turn 2 — in no turn: "這句沒有人說過"',
    ]);
});

test('--retro needs exactly one of --bundle and --transcript, and --part only with --bundle', () => {
    assert.ok(parseArgs(['--retro', 'r.md']).error);
    assert.ok(parseArgs(['--retro', 'r.md', '--bundle', 'b', '--transcript', 't']).error);
    assert.ok(parseArgs(['--retro', 'r.md', '--transcript', 't', '--part', 'p']).error);
    assert.equal(parseArgs(['--retro', '-', '--bundle', 'b']).retro, '-');
    assert.ok(parseArgs(['r.md', '--bundle', 'b']).error, 'a reader check takes no transcript');
});

// The land skill: the retro step runs it (retro-3), §2a names the release
// title (land-22), the Processes paragraph names the claude tree (land-21).
test('the land skill runs cite-check --retro before the 改進建議 question and names the release title', () => {
    const skill = fs.readFileSync(path.join(__dirname, '..', 'skills', 'fankeel-land', 'SKILL.md'), 'utf8');
    assert.match(skill, /cite-check\.js --retro <scratch>\/retro\.md --bundle <path>/);
    assert.ok(skill.indexOf('cite-check.js --retro') < skill.indexOf('改進建議'), 'checked before the question');
    assert.match(skill, /subject is `chore: <x\.y\.z>`/);
    assert.match(skill, /every process under this session's claude process/);
});
