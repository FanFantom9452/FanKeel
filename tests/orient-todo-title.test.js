'use strict';
// todo-gap §3: in folder mode the todo: block's Needs a decision offer lines
// read `[id] title`, the way Ready does, and no longer cut the description.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const tmp = require('./tmp.js');
const SCRIPT = path.join(__dirname, '..', 'scripts', 'orient.js');

const DESC = '現在：DESC-MARK 這段只該出現在條目檔裡。 缺什麼：orient 不該印它。 不補會怎樣：offer 行又長又看不懂。';

function project(titles) {
  const dir = tmp('fankeel-orient-todo-title-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  titles.forEach((title, i) => {
    const lines = ['---', 'label: need'].concat(title ? ['title: ' + title] : [])
      .concat(['description: ' + DESC.replace('DESC-MARK', 'DESC-MARK-' + (i + 1)), 'state: decision', '---', '', '要做成：一個決定。', '']);
    fs.writeFileSync(path.join(dir, 'docs', 'todo', 'need-' + (i + 1) + '.md'), lines.join('\n'));
  });
  execFileSync('git', ['init', '-q'], { cwd: dir });
  return dir;
}

const offerLines = (out) => {
  const lines = out.split(/\r?\n/);
  const at = lines.findIndex((l) => /^ {2}Needs a decision \d+ — newest/.test(l));
  assert.notEqual(at, -1, out);
  const rest = lines.slice(at + 1);
  const end = rest.findIndex((l) => !/^ {4}\S/.test(l));
  return (end === -1 ? rest : rest.slice(0, end)).filter((l) => !/^ {4}and \d+ more/.test(l));
};

test('folder mode offers Needs a decision as [id] title, never the description', () => {
  const dir = project(['決定｜選哪一個', '決定｜要不要做']);
  const out = execFileSync(process.execPath, [SCRIPT, '--root', dir], { encoding: 'utf8', cwd: dir });
  assert.deepEqual(offerLines(out).sort(), ['    [need-1] 決定｜選哪一個', '    [need-2] 決定｜要不要做']);
  assert.doesNotMatch(out, /DESC-MARK/, 'the description is not printed anywhere in the block');
});

test('an entry file with no title falls back to its text', () => {
  const dir = project(['']);
  const out = execFileSync(process.execPath, [SCRIPT, '--root', dir], { encoding: 'utf8', cwd: dir });
  const [line] = offerLines(out);
  assert.match(line, /^ {4}\[need-1\] 〔need〕現在：DESC-MARK-1/, 'the bullet text, label first');
});
