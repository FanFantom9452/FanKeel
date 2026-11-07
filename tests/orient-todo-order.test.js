'use strict';
// test-19: the todo: block's edit order, claude.md: and folder mode, split out of tests/orient.test.js.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const orient = require('../scripts/orient.js');
const tmp = require('./tmp.js');
const { human } = require('../lib/report.js');
const { OVERLAPS } = require('../scripts/orient.js');
const SCRIPT = path.join(__dirname, '..', 'scripts', 'orient.js');

// A workspace is built rather than pointed at, because the interesting cases are
// the ones a real directory does not happen to have: a project that is not a
// repository next to one that is, and a root that is neither.
function workspace(tree) {
  const root = tmp('fankeel-orient-');
  for (const [rel, body] of Object.entries(tree)) {
    const full = path.join(root, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, body);
  }
  return root;
}

const run = (args, cwd) =>
  execFileSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', cwd: cwd || process.cwd() });

// The cap sat in front of `existsSync`, so a target past the fortieth was
// neither listed nor found: it went into a count and nothing else. The test
// above makes its claim inside the cap only, which is where a silent loss goes
// unnoticed for as long as nobody names forty-one things.
const many = (n) => {
  const tree = {};
  for (let i = 0; i < n; i++) tree['p' + String(i).padStart(2, '0') + '/a.js'] = 'x';
  return tree;
};

// A glob that misses is one mistake, not two hundred of them: past a point the
// count is the answer and the names are noise. Cut with the table's own
// MAX_ROWS rather than a second number, and said in the sentence every other
// capped list here uses. Safe to cut where the table is not, because the caller
// typed these and still has them.
const ghosts = (n) => Array.from({ length: n }, (_, i) => 'ghost' + String(i).padStart(2, '0'));

// `/fankeel init` offers TODO.md entries as menu options, and AskUserQuestion
// holds at most 4. This is the block that says which ones — ordered by
// git-blame time, an entry per line rewritten and re-committed so the order is
// not a coincidence of file position.
function initGit(dir) {
  const opts = { cwd: dir, stdio: ['ignore', 'ignore', 'ignore'] };
  execFileSync('git', ['init', '-q'], opts);
  execFileSync('git', ['config', 'user.email', 't@example.com'], opts);
  execFileSync('git', ['config', 'user.name', 'test'], opts);
  return opts;
}

function commitTodo(dir, opts, body, when) {
  fs.writeFileSync(path.join(dir, 'TODO.md'), body);
  const env = Object.assign({}, process.env, { GIT_AUTHOR_DATE: when, GIT_COMMITTER_DATE: when });
  execFileSync('git', ['add', '-A'], Object.assign({}, opts, { env }));
  execFileSync('git', ['commit', '-qm', 'todo'], Object.assign({}, opts, { env }));
}

// What `now` a reading of the todo: block is taken at. `scan` stamps
// `Date.now()`; these fix it so a stamp and a date land on known days.
const reportAt = (root, y, m, d) => {
  const r = orient.scan(root, []);
  r.now = new Date(y, m - 1, d, 12, 0, 0).getTime();
  return orient.report(r);
};

// An entry's blame range must stop at its own last line, not run on into
// whatever the file happens to hold next. The line right after the last
// `## Needs a decision` entry is a blank line and then the `## Waiting`
// heading — neither is a continuation of that entry, and a span that reached
// past the entry's own lines would read an edit to either of them as an edit
// to the entry.
test('editing only the heading after the last entry does not touch that entry\'s edit time', () => {
  const root = workspace({});
  const opts = initGit(root);
  const body = [
    '## Ready',
    '',
    '## Needs a decision',
    '- Entry one',
    '- Entry two',
    '- Entry three',
    '- Entry four',
    '- Entry five',
    '',
    '## Blocked',
  ].join('\n') + '\n';
  commitTodo(root, opts, body, '2026-01-01T00:00:00Z');

  // A real edit, to a real entry, in the middle of the list — not the first
  // and not the last, so nothing about its position could explain it sorting
  // first on its own.
  const bodyV2 = body.replace('- Entry two', '- Entry two edited');
  commitTodo(root, opts, bodyV2, '2026-01-02T00:00:00Z');

  // Only the heading right after the last entry changes — Entry five's own
  // bullet line is untouched. A span that leaked past Entry five's own line
  // would pick this commit up as an edit to Entry five and — being later than
  // Entry two's — put Entry five first instead.
  const bodyV3 = bodyV2.replace('## Blocked', '##  Blocked');
  commitTodo(root, opts, bodyV3, '2026-01-03T00:00:00Z');

  const out = run(['--root', root]);
  const lines = out.split(/\r?\n/);
  const idx = lines.findIndex((l) => /Needs a decision 5/.test(l));
  assert.match(lines[idx + 1], /Entry two edited/,
    'the last entry picked up an edit to the heading that follows it: ' + lines[idx + 1]);
});

// The other direction of the same boundary: a continuation line is part of
// its entry, and an edit to only that line — the bullet line itself untouched
// — has to be enough to move the entry to the front on its own.
test('an edit to a continuation line alone moves its entry to first', () => {
  const root = workspace({});
  const opts = initGit(root);
  const body = [
    '## Ready',
    '',
    '## Needs a decision',
    '- Entry one',
    '- Entry two',
    '  continues here',
    '- Entry three',
    '- Entry four',
    '- Entry five',
    '',
    '## Blocked',
  ].join('\n') + '\n';
  commitTodo(root, opts, body, '2026-01-01T00:00:00Z');

  const bodyV2 = body.replace('  continues here', '  continues here, now edited');
  commitTodo(root, opts, bodyV2, '2026-01-02T00:00:00Z');

  const out = run(['--root', root]);
  const lines = out.split(/\r?\n/);
  const idx = lines.findIndex((l) => /Needs a decision 5/.test(l));
  assert.match(lines[idx + 1], /Entry two.*continues here, now edited/);
});

// The tie-break itself, pinned by identity rather than by "some 4 of 5". Five
// entries in one commit are one tie all the way down, so the order is decided
// entirely by "later in the file first" — flip that comparison and this shows
// the four earliest instead of the four latest.
test('a tie keeps the entry later in the file first, all the way down the shown list', () => {
  const root = workspace({});
  const opts = initGit(root);
  const body = [
    '## Ready',
    '',
    '## Needs a decision',
    '- Entry one',
    '- Entry two',
    '- Entry three',
    '- Entry four',
    '- Entry five',
    '',
    '## Blocked',
  ].join('\n') + '\n';
  commitTodo(root, opts, body, '2026-01-01T00:00:00Z');

  const out = run(['--root', root]);
  const lines = out.split(/\r?\n/);
  const idx = lines.findIndex((l) => /Needs a decision 5/.test(l));
  const shown = lines.slice(idx + 1, idx + 4).map((l) => l.trim());
  assert.deepEqual(shown, ['Entry five', 'Entry four', 'Entry three']);
  assert.match(out, /and 2 more, not listed — Other takes one by name/);
});

// Uncommitted lines count as newest regardless of what blame's own timestamp
// for them says — not merely "newer than everything already tested", which a
// past-dated fixture cannot tell apart from git blame's own habit of stamping
// an uncommitted line with the real wall-clock time it was run at. The commits
// here are dated after any real clock this suite runs on, so only the special
// case — not a coincidence of dates — can put the uncommitted edit first.
test('an uncommitted edit outranks even a commit dated in the future', () => {
  const root = workspace({});
  const opts = initGit(root);
  const body = [
    '## Ready',
    '',
    '## Needs a decision',
    '- Entry one original text',
    '- Entry two',
    '- Entry three',
    '- Entry four',
    '- Entry five',
    '',
    '## Blocked',
  ].join('\n') + '\n';
  commitTodo(root, opts, body, '2030-01-01T00:00:00Z');

  // Entry one has the lowest line number of the five, so on a tie it would
  // sort last, not first. Only being newer gets it to the front.
  const edited = body.replace('- Entry one original text', '- Entry one edited, not committed');
  fs.writeFileSync(path.join(root, 'TODO.md'), edited);

  const out = run(['--root', root]);
  const lines = out.split(/\r?\n/);
  const idx = lines.findIndex((l) => /Needs a decision 5/.test(l));
  assert.match(lines[idx + 1], /Entry one edited, not committed/);
});

// N24/N27: `claude.md:` names a CLAUDE.md at the project root or the config
// directory, with its size; `overlap:` names an installed plugin's skill
// that already covers a fankeel stage. Both read `CLAUDE_CONFIG_DIR` the
// way `lib/live.js` already does, so a fixture config directory keeps
// either from depending on what happens to be installed on the machine
// running the suite — other tests in this file that spawn the script
// without setting `CLAUDE_CONFIG_DIR` may now print an `overlap:` block of
// their own on a machine that has superpowers installed, which is fine:
// none of them assert its absence, only this one does, and it isolates
// itself.
test('claude.md: and overlap: read the config directory, and print neither when it holds neither', () => {
  const root = workspace({ 'alpha/a.js': 'x' });

  const cfg = tmp('fankeel-cfg-claude-');
  fs.writeFileSync(path.join(cfg, 'CLAUDE.md'), '# notes\n');
  const pluginRoot = tmp('fankeel-plugin-superpowers-');
  fs.mkdirSync(path.join(pluginRoot, 'skills', 'brainstorming'), { recursive: true });
  fs.writeFileSync(path.join(pluginRoot, 'skills', 'brainstorming', 'SKILL.md'), '# brainstorming\n');
  fs.mkdirSync(path.join(cfg, 'plugins'), { recursive: true });
  fs.writeFileSync(path.join(cfg, 'plugins', 'installed_plugins.json'), JSON.stringify({
    version: 1,
    plugins: {
      'superpowers@anthropics': [{
        scope: 'user', installPath: pluginRoot, version: '1.0.0',
        installedAt: '2026-01-01T00:00:00Z', lastUpdated: '2026-01-01T00:00:00Z', gitCommitSha: 'abc123',
      }],
    },
  }));

  const withEnv = Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg });
  const withPlugin = execFileSync(process.execPath, [SCRIPT, '--root', root], { encoding: 'utf8', env: withEnv });
  assert.match(withPlugin, /^claude\.md:$/m);
  assert.match(withPlugin, /^overlap:$/m);
  assert.match(withPlugin, /superpowers:brainstorming → design/);

  // N24, split into its two halves. `startsWith`/`endsWith` rather than a
  // regex, because the CLAUDE.md path is a Windows tmp path full of
  // backslashes that a RegExp would read as escapes. The expected path and
  // size both come from what this fixture actually wrote and `fs.statSync`
  // actually measured, not a guessed byte count.
  const claudeMdPath = path.join(cfg, 'CLAUDE.md');
  const claudeMdSize = fs.statSync(claudeMdPath).size;
  const withPluginLines = withPlugin.split(/\r?\n/);
  const claudeRow = withPluginLines[withPluginLines.findIndex((l) => l === 'claude.md:') + 1];
  assert.ok(claudeRow.startsWith('  ' + claudeMdPath),
    'claude.md: row should carry the file\'s path, got: ' + JSON.stringify(claudeRow));
  assert.ok(claudeRow.endsWith(human(claudeMdSize)),
    'claude.md: row should carry the size human() would print, got: ' + JSON.stringify(claudeRow));

  // N27. The fixture installed only brainstorming's SKILL.md, so it is the
  // only OVERLAPS row with anywhere to be found; the other five must not be
  // named even though their plugin ("superpowers") is the same one that is
  // installed.
  const notInstalled = OVERLAPS.filter((o) => o.skill !== 'brainstorming');
  for (const o of notInstalled) {
    assert.ok(!withPlugin.includes(o.plugin + ':' + o.skill + ' →'),
      'overlap: should not name ' + o.skill + ', which the fixture never installed');
  }

  const empty = tmp('fankeel-cfg-empty-');
  const emptyEnv = Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: empty });
  const withoutEither = execFileSync(process.execPath, [SCRIPT, '--root', root], { encoding: 'utf8', env: emptyEnv });
  assert.doesNotMatch(withoutEither, /^claude\.md:$/m);
  assert.doesNotMatch(withoutEither, /^overlap:$/m);
});

// .fankeel/audit.json is what /fankeel-audit leaves behind (docs-audit.js
// --record). Past 14 days the todo: block says how long; up to it, nothing.
test('the todo: block says how many days since the last audit once it is past 14, and nothing before', () => {
  const root = workspace({ '.fankeel/audit.json': JSON.stringify({ last: '2026-09-01' }) + '\n' });
  const opts = initGit(root);
  commitTodo(root, opts, '## Ready\n\n## Needs a decision\n\n## Blocked\n', '2026-09-01T00:00:00Z');
  assert.match(reportAt(root, 2026, 9, 16), /^ {2}audit: 15 天未跑$/m);
  assert.doesNotMatch(reportAt(root, 2026, 9, 14), /audit:/);
  assert.doesNotMatch(reportAt(root, 2026, 9, 15), /audit:/, '14 days is not more than 14');
});

test('the todo: block says when TODO.md cannot be read instead of vanishing', () => {
  const root = workspace({ 'a.js': 'x' });
  fs.mkdirSync(path.join(root, '.git'), { recursive: true });
  fs.mkdirSync(path.join(root, 'TODO.md'));
  const out = run(['--root', root]);
  assert.match(out, /^todo: TODO\.md$/m);
  assert.match(out, /^  unreadable — .*EISDIR/m);
});

test('folder mode prints each Ready entry as [id] title under the Ready count', () => {
  const dir = workspace({
    '.fankeel/docs.json': JSON.stringify({ buckets: [
      { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }),
    'docs/a.md': '# a\n',
  });
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  require('../lib/todo.js').add(dir, { label: 'demo', title: '示範標題', description: 'demo one', state: 'ready' });
  execFileSync('git', ['init', '-q'], { cwd: dir });
  const out = run(['--root', dir], dir);
  assert.match(out, /^ {2}Ready 1$/m);
  assert.match(out, /^ {4}\[demo-1\] 示範標題$/m);
});
