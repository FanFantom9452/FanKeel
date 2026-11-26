'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const tmp = require('./tmp.js');

const {
  scan, report, main, projectSlug, memoryDir, parseArgs, indexEntries, citations, lastCommit,
  wikiLinks, wordSet, jaccard, similarPairs, SIMILAR,
  words, paragraphs, scanRules, rulesReport, RULE_CAP,
} = require('../scripts/memory-check.js');

function tmpProject() {
  return tmp('fankeel-memcheck-project-');
}
function tmpConfig() {
  return tmp('fankeel-memcheck-config-');
}
function initGit(root) {
  cp.execFileSync('git', ['init', '-q'], { cwd: root });
  cp.execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: root });
  cp.execFileSync('git', ['config', 'user.name', 'Test'], { cwd: root });
}
function commitAll(root, msg) {
  cp.execFileSync('git', ['add', '-A'], { cwd: root });
  cp.execFileSync('git', ['commit', '-q', '-m', msg], { cwd: root });
}
function seedNote(dir, name, body) {
  fs.writeFileSync(path.join(dir, name),
    '---\nname: ' + name.replace(/\.md$/, '') + '\ndescription: x\nmetadata:\n  type: reference\n---\n\n' + body + '\n');
}

test('projectSlug replaces :, \\ and / each with -', () => {
  assert.equal(projectSlug('F:\\ymlab\\fankeel'), 'F--ymlab-fankeel');
});

// Claude Code's own directory names, read off ~/.claude/projects on
// 2026-09-24: `F--ymlab-EMU3000-Web`, `F--ymlab-fankeel--claude-worktrees-...`.
// Every character that is not a letter or a digit becomes `-`, not only the
// three path separators.
test('projectSlug turns every character that is not a letter or digit into -', () => {
  assert.equal(projectSlug('F:\\ymlab\\EMU3000_Web'), 'F--ymlab-EMU3000-Web');
  assert.equal(projectSlug('F:\\ymlab\\fankeel\\.claude\\worktrees\\x'), 'F--ymlab-fankeel--claude-worktrees-x');
});

test('memoryDir composes configDir/projects/<slug>/memory', () => {
  const configDir = tmpConfig();
  const root = 'F:\\ymlab\\fankeel';
  assert.equal(memoryDir(configDir, root), path.join(configDir, 'projects', 'F--ymlab-fankeel', 'memory'));
});

test('scan() says there is nothing to check when the project has no memory yet', () => {
  const result = scan(tmpProject(), tmpConfig());
  assert.equal(result.present, false);
  assert.match(report(result), /nothing to check/);
});

test('scan() reports a memory entry citing a repo path that does not exist', () => {
  const root = tmpProject();
  fs.mkdirSync(path.join(root, 'lib'), { recursive: true });
  fs.writeFileSync(path.join(root, 'lib', 'real.js'), 'module.exports = {};\n');
  const configDir = tmpConfig();
  const dir = memoryDir(configDir, root);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'MEMORY.md'), '- [A note](a-note.md) — a hook\n');
  seedNote(dir, 'a-note.md', 'See `lib/ghost.js` for the thing.');
  const result = scan(root, configDir);
  assert.ok(result.findings.some((f) => f.tag === 'dead' && f.what.includes('lib/ghost.js')));
});

test('scan() does not report a path whose first segment this project never tracks', () => {
  const root = tmpProject();
  fs.mkdirSync(path.join(root, 'lib'), { recursive: true });
  fs.writeFileSync(path.join(root, 'lib', 'real.js'), '');
  const configDir = tmpConfig();
  const dir = memoryDir(configDir, root);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'MEMORY.md'), '- [B note](b-note.md) — a hook\n');
  seedNote(dir, 'b-note.md', 'See `SomeOtherProject/file.js`.');
  const result = scan(root, configDir);
  assert.equal(result.findings.filter((f) => f.tag === 'dead').length, 0);
});

test('scan() never reports a .fankeel/ citation, even when .fankeel is tracked @slow', () => {
  const root = tmpProject();
  fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
  fs.writeFileSync(path.join(root, '.fankeel', 'docs.json'), '{}');
  initGit(root);
  commitAll(root, 'seed');
  const configDir = tmpConfig();
  const dir = memoryDir(configDir, root);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'MEMORY.md'), '- [C note](c-note.md) — a hook\n');
  seedNote(dir, 'c-note.md', 'See `.fankeel/build/some-plan/scratch.md`.');
  const result = scan(root, configDir);
  assert.equal(result.findings.filter((f) => f.tag === 'dead').length, 0);
});

test('scan() reports a memory entry citing a line past the end of the file', () => {
  const root = tmpProject();
  fs.mkdirSync(path.join(root, 'lib'), { recursive: true });
  fs.writeFileSync(path.join(root, 'lib', 'real.js'), 'line1\nline2\nline3\n');
  const configDir = tmpConfig();
  const dir = memoryDir(configDir, root);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'MEMORY.md'), '- [D note](d-note.md) — a hook\n');
  seedNote(dir, 'd-note.md', 'See `lib/real.js:99`.');
  const result = scan(root, configDir);
  assert.ok(result.findings.some((f) => f.tag === 'past-end' && f.what.includes('lib/real.js:99')));
});

test('scan() reports the index and the directory when they disagree, both directions', () => {
  const root = tmpProject();
  const configDir = tmpConfig();
  const dir = memoryDir(configDir, root);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'MEMORY.md'), '- [E note](e-note.md) — a hook\n');
  // e-note.md is never written: the index links a file missing on disk.
  seedNote(dir, 'f-note.md', 'body with no citations');
  // f-note.md exists on disk but MEMORY.md never links it.
  const result = scan(root, configDir);
  assert.ok(result.findings.some((f) => f.tag === 'index' && f.what.includes('e-note.md')));
  assert.ok(result.findings.some((f) => f.tag === 'index' && f.what.includes('f-note.md')));
});

test('main() exits non-zero when findings exist, zero when the memory is clean', () => {
  const root = tmpProject();
  fs.mkdirSync(path.join(root, 'lib'), { recursive: true });
  fs.writeFileSync(path.join(root, 'lib', 'real.js'), 'ok\n');
  const configDir = tmpConfig();
  const dir = memoryDir(configDir, root);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'MEMORY.md'), '- [Z note](z-note.md) — a hook\n');
  seedNote(dir, 'z-note.md', 'All good, see `lib/real.js`.');
  const clean = main(['--root', root, '--config-dir', configDir]);
  assert.equal(clean.code, 0);

  seedNote(dir, 'z-note.md', 'See `lib/ghost.js`.');
  const dirty = main(['--root', root, '--config-dir', configDir]);
  assert.equal(dirty.code, 1);
});

test('parseArgs resolves --root and --config-dir to absolute paths and reads --quiet', () => {
  const root = tmpProject();
  const configDir = tmpConfig();
  const parsed = parseArgs(['--root', root, '--config-dir', configDir, '--quiet']);
  assert.equal(parsed.root, path.resolve(root));
  assert.equal(parsed.configDir, path.resolve(configDir));
  assert.equal(parsed.quiet, true);
});

test('indexEntries lists bare same-directory .md links and skips a nested or external one', () => {
  const text = [
    '- [A](a-note.md) — one',
    '- [External](https://example.com/x.md) — ignored',
    '- [Nested](sub/dir.md) — ignored, not bare',
    '- [B](b-note.md) — two',
  ].join('\n');
  assert.deepEqual(indexEntries(text), ['a-note.md', 'b-note.md']);
});

test('citations extracts a path or path:line for a tracked root, skipping an untracked root and .fankeel', () => {
  const roots = new Set(['lib']);
  const text = [
    'See `lib/real.js` and `lib/real.js:12` for detail.',
    'A directory mention `docs/` is not a citation.',
    'Outside this project: `SomeOtherProject/file.js`.',
    'Runtime state: `.fankeel/build/plan/scratch.md`.',
  ].join('\n');
  assert.deepEqual(citations(text, roots), [
    { ref: 'lib/real.js', wanted: null },
    { ref: 'lib/real.js', wanted: 12 },
  ]);
});

test('lastCommit reads the committer date of the last commit touching a path, and null otherwise @slow', () => {
  const root = tmpProject();
  initGit(root);
  fs.mkdirSync(path.join(root, 'lib'), { recursive: true });
  fs.writeFileSync(path.join(root, 'lib', 'thing.js'), 'v1\n');
  commitAll(root, 'add thing.js');
  const at = lastCommit(root, 'lib/thing.js');
  assert.equal(typeof at, 'number');
  assert.ok(Number.isFinite(at));
  assert.equal(lastCommit(root, 'lib/never-committed.js'), null);
});

test('scan() flags a memory entry whose modified predates the last commit to a path it cites @slow', () => {
  const root = tmpProject();
  initGit(root);
  fs.mkdirSync(path.join(root, 'lib'), { recursive: true });
  fs.writeFileSync(path.join(root, 'lib', 'thing.js'), 'v1\n');
  commitAll(root, 'add thing.js');
  const configDir = tmpConfig();
  const dir = memoryDir(configDir, root);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'MEMORY.md'), '- [G note](g-note.md) — a hook\n');
  fs.writeFileSync(path.join(dir, 'g-note.md'),
    '---\nname: g-note\ndescription: x\nmetadata:\n  type: reference\n  modified: 2020-01-01T00:00:00.000Z\n---\n\nSee `lib/thing.js`.\n');
  const result = scan(root, configDir);
  assert.ok(result.stale.some((s) => s.what.includes('lib/thing.js')));
  assert.equal(result.findings.length, 0, 'a stale citation is not a failing finding');
});

test('scan() does not flag a memory entry modified after the path it cites @slow', () => {
  const root = tmpProject();
  initGit(root);
  fs.mkdirSync(path.join(root, 'lib'), { recursive: true });
  fs.writeFileSync(path.join(root, 'lib', 'thing.js'), 'v1\n');
  commitAll(root, 'add thing.js');
  const configDir = tmpConfig();
  const dir = memoryDir(configDir, root);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'MEMORY.md'), '- [H note](h-note.md) — a hook\n');
  const future = new Date(Date.now() + 3600e3).toISOString();
  fs.writeFileSync(path.join(dir, 'h-note.md'),
    '---\nname: h-note\ndescription: x\nmetadata:\n  type: reference\n  modified: ' + future + '\n---\n\nSee `lib/thing.js`.\n');
  const result = scan(root, configDir);
  assert.equal(result.stale.length, 0);
});

test('report() counts stale entries, not the citations they carry @slow', () => {
  const root = tmpProject();
  initGit(root);
  fs.mkdirSync(path.join(root, 'lib'), { recursive: true });
  fs.writeFileSync(path.join(root, 'lib', 'thing.js'), 'v1\n');
  fs.writeFileSync(path.join(root, 'lib', 'other.js'), 'v1\n');
  commitAll(root, 'add two files');
  const configDir = tmpConfig();
  const dir = memoryDir(configDir, root);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'MEMORY.md'), '- [K note](k-note.md) — a hook\n- [M note](m-note.md) — a hook\n');
  fs.writeFileSync(path.join(dir, 'k-note.md'),
    '---\nname: k-note\ndescription: x\nmetadata:\n  type: reference\n  modified: 2020-01-01T00:00:00.000Z\n---\n\nSee `lib/thing.js` and `lib/other.js`.\n');
  fs.writeFileSync(path.join(dir, 'm-note.md'),
    '---\nname: m-note\ndescription: x\nmetadata:\n  type: reference\n  modified: 2020-01-01T00:00:00.000Z\n---\n\nSee `lib/thing.js`.\n');
  const result = scan(root, configDir);
  assert.equal(result.stale.length, 3);
  assert.match(report(result), /^2 entries cite a file changed since they were written, 3 citations:$/m);
});

test('wikiLinks reads [[name]], [[name|label]] and [[name#part]], and not a markdown link', () => {
  assert.deepEqual(wikiLinks('see [[a-b]] and [[c|label]] and [[ d#part ]] but not [x](y.md)'), ['a-b', 'c', 'd']);
  assert.deepEqual(wikiLinks('no links here'), []);
});

test('scan() follows a [[name]] link between memory files and reports one that resolves to nothing', () => {
  const root = tmpProject();
  const configDir = tmpConfig();
  const dir = memoryDir(configDir, root);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'MEMORY.md'),
    '- [P note](p-note.md) — a hook\n- [Q note](q-note.md) — a hook\n- [R file](r-file.md) — a hook\n');
  seedNote(dir, 'p-note.md', 'Before this, see [[q-note]] and [[r-alias]].');
  seedNote(dir, 'q-note.md', 'And see [[gone-note]] too.');
  fs.writeFileSync(path.join(dir, 'r-file.md'),
    '---\nname: r-alias\ndescription: x\nmetadata:\n  type: reference\n---\n\nNamed apart from its file.\n');
  const result = scan(root, configDir);
  assert.deepEqual(result.findings.filter((f) => f.tag === 'dead').map((f) => f.what),
    ['q-note.md links [[gone-note]], which is no memory file here']);
  assert.equal(main(['--root', root, '--config-dir', configDir]).code, 1);
});

test('jaccard is shared words over all words, and 0 for two empty sets', () => {
  assert.equal(jaccard(new Set(['a', 'b']), new Set(['b', 'c'])), 1 / 3);
  assert.equal(jaccard(new Set(), new Set()), 0);
});

test('wordSet takes name, description and body, not the rest of the frontmatter', () => {
  const words = wordSet('---\nname: chrome-path\ndescription: the browser\nmetadata:\n  type: reference\n  originSessionId: abc123\n---\n\nRun it on Edge. 中文\n');
  for (const w of ['chrome', 'path', 'the', 'browser', 'run', 'edge', '中', '文']) assert.ok(words.has(w), w);
  for (const w of ['reference', 'originsessionid', 'abc123', 'metadata', 'it', 'on']) assert.ok(!words.has(w), w);
});

test('scan() lists two memory files on one subject as a similar pair, and it does not fail the run', () => {
  const root = tmpProject();
  const configDir = tmpConfig();
  const dir = memoryDir(configDir, root);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'MEMORY.md'), [
    '- [Chrome path](chrome-path.md) — a hook',
    '- [Chrome path again](chrome-path-again.md) — a hook',
    '- [Reply in Chinese](reply-chinese.md) — a hook',
    '',
  ].join('\n'));
  seedNote(dir, 'chrome-path.md', 'Run the suite with FANKEEL_BROWSER set to the full chrome.exe path, or the render tests fail on Edge.');
  seedNote(dir, 'chrome-path-again.md', 'Set FANKEEL_BROWSER to the full chrome.exe path before running the suite, or the render tests fail on Edge.');
  seedNote(dir, 'reply-chinese.md', 'Reply to the user in Traditional Chinese in every gate question and recap.');
  const result = scan(root, configDir);
  assert.equal(result.similar.length, 1);
  assert.deepEqual([result.similar[0].name, result.similar[0].other].sort(), ['chrome-path-again.md', 'chrome-path.md']);
  assert.ok(result.similar[0].ratio >= SIMILAR);
  assert.match(report(result), /^1 pair of memory files reads as one subject — a merge for the slimmer to propose:$/m);
  assert.equal(main(['--root', root, '--config-dir', configDir]).code, 0);
});

test('similarPairs keeps a pair at or above the threshold and drops one below it', () => {
  const files = [
    { name: 'a.md', words: new Set(['x', 'y', 'z']) },
    { name: 'b.md', words: new Set(['x', 'y', 'w']) },
    { name: 'c.md', words: new Set(['q']) },
  ];
  assert.deepEqual(similarPairs(files, 0.5).map((p) => [p.name, p.other]), [['a.md', 'b.md']]);
  assert.deepEqual(similarPairs(files, 0.6), []);
});

// TODO dedup-1: paragraphs of the plugin's own rule text, compared across
// files (semantic-dedup-rules.md:229-237).
const TABLE = [
  '| Class | Route | What it means |',
  '|---|---|---|',
  '| fix | survey, build, verify, land | a defect with a known cause and a test that reproduces it |',
  '| feature | survey, design, plan, build, verify, land | new behaviour the user can see |',
].join('\n');

function seedRules(root, files) {
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), text);
  }
}

test('words is the word split wordSet uses, on any text', () => {
  assert.deepEqual([...words('Run it on Edge. 中文')].sort(), ['edge', 'run', '中', '文'].sort());
});

test('paragraphs splits markdown on blank lines and skips frontmatter, fences and short ones', () => {
  const text = '---\nname: x\ndescription: ' + 'long '.repeat(30) + '\n---\n\n# Title\n\n' + TABLE
    + '\n\n```js\n' + 'const x = 1; '.repeat(10) + '\n```\n\nshort line\n';
  const out = paragraphs('skills/one/SKILL.md', text);
  assert.equal(out.length, 1);
  assert.equal(out[0].line, 8);
  assert.match(out[0].text, /^\| Class \| Route/);
});

test('paragraphs joins the string literals of consecutive hook lines and skips comments', () => {
  const text = [
    "// don't read this comment as a string; it's long enough to count if it were one at all",
    "const msg = 'The return cap was reached: the agent stopped before its report, ' +",
    "    'so read its transcript rather than dispatching it again.';",
    '',
    "const short = 'x';",
  ].join('\n');
  const out = paragraphs('hooks/h.js', text);
  assert.deepEqual(out.map((p) => p.line), [2]);
  assert.match(out[0].text, /^The return cap was reached: .*dispatching it again\.$/);
});

test('paragraphs reads no module specifier as rule text: require, import and export-from lines end a paragraph', () => {
  const text = [
    "const fs = require('node:fs');",
    "const { readObject } = require('../lib/json.js');",
    "const registry = require('../lib/registry.js');",
    "export { say } from './pane-lang.ts'",
    "import { str, list } from '../lib/station/panes/shared/rendering/pane-bar-with-a-long-module-path.ts'",
    "import type { Paint } from '../lib/station/panes/shared/rendering/pane-paint-with-a-long-module-path.ts'",
    "const msg = 'The return cap was reached: the agent stopped before its report, ' +",
    "    'so read its transcript rather than dispatching it again.';",
  ].join('\n');
  const out = paragraphs('hooks/h.js', text);
  assert.deepEqual(out.map((p) => p.line), [7]);
  assert.match(out[0].text, /^The return cap was reached: .*dispatching it again\.$/);
});

test('scanRules lists no pair for two hooks that import the same modules', () => {
  const root = tmpProject();
  const imports = ['node:fs', 'node:path', '../lib/registry.js', '../lib/hook.js', '../lib/handoff.js', '../lib/json.js', '../lib/usage.js', '../lib/agentfile.js']
    .map((m, i) => 'const m' + i + " = require('" + m + "');").join('\n') + '\n';
  seedRules(root, { 'hooks/a.js': imports, 'hooks/b.js': imports });
  const r = scanRules(root);
  assert.equal(r.paragraphs, 0);
  assert.equal(r.over, 0);
});

test('scanRules lists one table said in two skills, never a pair inside one file, and --rules does not fail', () => {
  const root = tmpProject();
  seedRules(root, {
    'skills/one/SKILL.md': '# One\n\n' + TABLE + '\n',
    'skills/two/SKILL.md': '# Two\n\n' + TABLE + '\n',
    'agents/a.md': '# A\n\n' + TABLE + '\n',
    'hooks/h.js': "const s = 'A sentence about something else entirely, long enough to be a paragraph of its own here.';\n",
  });
  const r = scanRules(root);
  assert.equal(r.files, 4);
  assert.equal(r.paragraphs, 4);
  assert.equal(r.over, 3);
  assert.ok(r.pairs.every((p) => p.a.file !== p.b.file));
  assert.match(rulesReport(r), /^ {2}[0-9a-f]{10} 1\.00 skills\/one\/SKILL\.md:3 × skills\/two\/SKILL\.md:3$/m);
  assert.equal(main(['--root', root, '--rules']).code, 0);
});

test('scanRules lists at most RULE_CAP pairs and counts the rest', () => {
  const root = tmpProject();
  const files = {};
  for (let i = 0; i < 6; i++) files['skills/s' + i + '/SKILL.md'] = TABLE + '\n';
  seedRules(root, files);
  const r = scanRules(root);
  assert.equal(r.over, 15);
  assert.equal(r.pairs.length, RULE_CAP);
  assert.equal(r.more, 15 - RULE_CAP);
  assert.match(rulesReport(r), /^15 pairs at or above it, 0 judged earlier, 3 more not listed:$/m);
});

test('a pair judged deliberate is not listed again until one side changes', () => {
  const root = tmpProject();
  seedRules(root, { 'skills/one/SKILL.md': '# One\n\n' + TABLE + '\n', 'skills/two/SKILL.md': '# Two\n\n' + TABLE + '\n' });
  const [pair] = scanRules(root).pairs;
  const out = main(['--root', root, '--judged', pair.key, '--why', 'the router repeats it on purpose'], Date.parse('2026-11-25T00:00:00Z'));
  assert.deepEqual(out, { text: 'judged: ' + pair.key, code: 0 });
  const again = scanRules(root);
  assert.equal(again.pairs.length, 0);
  assert.equal(again.judgedEarlier, 1);
  const data = JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'audit.json'), 'utf8'));
  assert.deepEqual(data.judged, [{
    key: pair.key, a: 'skills/one/SKILL.md:3', b: 'skills/two/SKILL.md:3',
    why: 'the router repeats it on purpose', date: '2026-11-25',
  }]);
  assert.equal(main(['--root', root, '--judged', pair.key, '--why', 'x']).text, 'already judged: ' + pair.key);
  assert.equal(main(['--root', root, '--judged', 'ffffffffff']).code, 2);
  assert.equal(main(['--root', root, '--judged']).code, 2);
  seedRules(root, { 'skills/two/SKILL.md': '# Two\n\n' + TABLE + ' and one more cell\n' });
  assert.equal(scanRules(root).pairs.length, 1);
});

test('an invalid --threshold is refused with exit 2 naming the flag', () => {
  const root = tmpProject();
  for (const bad of ['abc', '0', '2', '0.4x']) {
    const out = main(['--root', root, '--rules', '--threshold', bad]);
    assert.equal(out.code, 2, bad);
    assert.match(out.text, /--threshold/, bad);
  }
  assert.equal(main(['--root', root, '--rules', '--threshold', '0.5']).code, 0);
});

// dedup-1 item 5: one memory at a time against the plugin, three labels.
test('the slimmer compares each memory with the plugin and labels it absorbed, overridden or wrong', () => {
  const { proposals } = require('../scripts/rejected.js');
  const text = fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-slimmer.md'), 'utf8').replace(/\s+/g, ' ');
  const job = text.slice(text.indexOf('## Job'), text.indexOf('## Return'));
  const ret = text.slice(text.indexOf('## Return'), text.indexOf('## Refuse'));
  assert.match(job, /compare each memory file with the plugin, one entry at a time/);
  for (const label of ['`absorbed`', '`overridden`', '`wrong`']) assert.ok(job.includes(label), label);
  assert.ok(job.includes('`needs approval: delete <path> — absorbed by <path:line>`'), 'absorbed shape');
  assert.ok(ret.includes('`overrides: <path> — <path:line>`'), 'overrides shape');
  assert.ok(ret.includes('`plugin wrong: <path:line> — <path>`'), 'plugin wrong shape');
  const got = proposals('needs approval: delete memory/url-own-line.md — absorbed by skills/fankeel/SKILL.md:300');
  assert.deepEqual(got.map((p) => [p.kind, p.target]), [['delete', 'memory/url-own-line.md']]);
});
