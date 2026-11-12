'use strict';
// Patrol 11-13: before /fankeel asks which task, the todo: block lists every
// entry under every heading, not only the three it offers and the timings.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const orient = require('../scripts/orient.js');
const tmp = require('./tmp.js');
const SCRIPT = path.join(__dirname, '..', 'scripts', 'orient.js');

const run = (args, cwd) =>
  execFileSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', cwd: cwd || process.cwd() });

function gitTodo(body) {
  const root = tmp('fankeel-orient-groups-');
  const opts = { cwd: root, stdio: ['ignore', 'ignore', 'ignore'] };
  execFileSync('git', ['init', '-q'], opts);
  execFileSync('git', ['config', 'user.email', 't@example.com'], opts);
  execFileSync('git', ['config', 'user.name', 'test'], opts);
  fs.writeFileSync(path.join(root, 'TODO.md'), body);
  execFileSync('git', ['add', '-A'], opts);
  execFileSync('git', ['commit', '-qm', 'todo'], opts);
  return root;
}

const reportAt = (root, y, m, d) => {
  const r = orient.scan(root, []);
  r.now = new Date(y, m - 1, d, 12, 0, 0).getTime();
  return orient.report(r);
};

// The lines under `every entry, by heading:`, up to the first line that is not
// indented four or more.
const blockOf = (out) => {
  const lines = out.split(/\r?\n/);
  const at = lines.indexOf('  every entry, by heading:');
  assert.notEqual(at, -1, out);
  const rest = lines.slice(at + 1);
  const end = rest.findIndex((l) => !/^ {4}/.test(l));
  return end === -1 ? rest : rest.slice(0, end);
};

const BODY = [
  '## Ready', '- Ready one', '',
  '## Needs a decision', '- Need one', '- Need two', '- Need three', '- Need four', '- Need five', '',
  '## Blocked', '', '### an overflow seen', 'after: an overflow is observed. 09-01.', '', '- Blocked one', '',
  '## Watch', '', '### a demand appears', 'if: someone asks for it. 09-01.', '', '- Watch one', '- Watch two',
].join('\n') + '\n';

test('the todo: block ends on every entry under every heading, past the three it offers', () => {
  const root = gitTodo(BODY);
  assert.deepEqual(blockOf(reportAt(root, 2026, 9, 3)), [
    '    Ready 1',
    '      Ready one',
    '    Needs a decision 5',
    '      Need one',
    '      Need two',
    '      Need three',
    '      Need four',
    '      Need five',
    '    Blocked 1',
    '      Blocked one — an overflow seen',
    '    Watch 2',
    '      Watch one — a demand appears',
    '      Watch two — a demand appears',
  ]);
});

test('the offer lines above the full list are unchanged', () => {
  const root = gitTodo(BODY);
  const out = reportAt(root, 2026, 9, 3);
  assert.match(out, /Needs a decision 5 — newest 3 by last edit, offer these:/);
  assert.match(out, /and 2 more, not listed — Other takes one by name/);
  assert.ok(out.indexOf('  every entry, by heading:') > out.indexOf('  patrol: '), 'the full list comes after the patrol line');
});

test('an entry past the width is cut with an ellipsis, timing title included', () => {
  const long = 'x'.repeat(120);
  const root = gitTodo('## Ready\n\n## Needs a decision\n- ' + long + '\n');
  const block = blockOf(reportAt(root, 2026, 9, 3));
  assert.equal(block[1], '      ' + 'x'.repeat(99) + '…');
});

test('folder mode lists Needs a decision as [id] title and does not repeat Ready', () => {
  const dir = tmp('fankeel-orient-groups-folder-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'docs', 'a.md'), '# a\n');
  const todo = require('../lib/todo.js');
  todo.add(dir, { label: 'rdy', title: '可以做', description: 'ready one', state: 'ready' });
  for (const t of ['決定一', '決定二', '決定三', '決定四']) {
    todo.add(dir, { label: 'need', title: t, description: 'needs ' + t, state: 'decision' });
  }
  execFileSync('git', ['init', '-q'], { cwd: dir });
  const block = blockOf(run(['--root', dir], dir));
  assert.equal(block[0], '    Needs a decision 4');
  for (const t of ['決定一', '決定二', '決定三', '決定四']) {
    assert.ok(block.some((l) => /^ {6}\[need-\d+\] /.test(l) && l.endsWith(t)), t + ' missing: ' + block.join('\n'));
  }
  assert.ok(!block.some((l) => /^ {4}Ready /.test(l)), 'Ready is listed above, not again');
});

test('a TODO with no entries prints no full list', () => {
  const root = gitTodo('# TODO\n\n## Ready\n\n## Needs a decision\n');
  assert.doesNotMatch(reportAt(root, 2026, 9, 3), /every entry, by heading/);
});
