'use strict';

// Where the completions page lives is the project's call: `completions` in
// .fankeel/docs.json, with the old hard-coded page as the fallback.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const lib = require('../lib/todo.js');
const check = require('../scripts/todo-check.js');
const tmp = require('./tmp.js');

const put = (dir, rel, text) => {
  fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
  fs.writeFileSync(path.join(dir, rel), text);
};

// red when: completionsPage ignores docs.json's `completions` field and returns the constant.
test('completionsPage returns the docs.json completions field', () => {
  const dir = tmp('fankeel-compage-');
  put(dir, '.fankeel/docs.json', JSON.stringify({ completions: 'docs/agent/completions.md' }));
  assert.equal(lib.completionsPage(dir), 'docs/agent/completions.md');
});

// red when: the fallback is dropped (absent field returns undefined/empty).
test('completionsPage falls back to the default without a field or a config', () => {
  const dir = tmp('fankeel-compage-');
  assert.equal(lib.completionsPage(dir), lib.COMPLETIONS_PAGE);
  put(dir, '.fankeel/docs.json', JSON.stringify({ buckets: [] }));
  assert.equal(lib.completionsPage(dir), lib.COMPLETIONS_PAGE);
});

// red when: todo-check.js reads or names the constant page instead of completionsPage(base).
test('todo-check reads a record from, and names, the overridden page', () => {
  const dir = tmp('fankeel-compage-');
  const opts = { cwd: dir, stdio: ['ignore', 'ignore', 'ignore'] };
  execFileSync('git', ['init', '-q'], opts);
  execFileSync('git', ['config', 'user.email', 't@example.com'], opts);
  execFileSync('git', ['config', 'user.name', 'test'], opts);
  put(dir, '.fankeel/docs.json', JSON.stringify({ completions: 'docs/agent/completions.md' }));
  put(dir, 'TODO.md', '# TODO\n\n## Ready\n\n- Ship the export button to the toolbar.\n');
  execFileSync('git', ['add', '-A'], opts);
  execFileSync('git', ['commit', '-qm', 'todo'], opts);
  const file = path.join(dir, 'TODO.md');
  fs.writeFileSync(file, '# TODO\n\n## Ready\n\n- Something else entirely, unrelated words here.\n');
  const flagged = check.check(file);
  assert.deepEqual(flagged.problems.map((p) => p.kind), ['undocumented deletion']);
  assert.match(flagged.problems[0].detail, /docs\/agent\/completions\.md/);
  put(dir, 'docs/agent/completions.md',
    '# c\n\n- original: Ship the export button to the toolbar.\n  disposition: done\n  sha: abc1234\n');
  assert.deepEqual(check.check(file).problems.map((p) => p.kind), []);
});
