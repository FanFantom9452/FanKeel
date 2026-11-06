'use strict';
// skills-7: a docs/90-agent/reference/*.md path named in a SKILL.md has to exist, or skills-check fails.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { REQUIRED_CORE, referencePages, missingPages } = require('../lib/skills.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'skills-check.js');

function runCli(dir) {
  try {
    return { out: execFileSync(process.execPath, [SCRIPT, '--root', dir], { encoding: 'utf8' }), code: 0 };
  } catch (e) {
    return { out: e.stdout, code: e.status };
  }
}

// A tree naming every core script once through the <plugin>/ prefix, plus one extra line.
function tree(extraLine) {
  const dir = tmp('fankeel-skillrefs-');
  fs.mkdirSync(path.join(dir, 'scripts'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'skills', 'one'), { recursive: true });
  const lines = [];
  for (const name of REQUIRED_CORE) {
    fs.writeFileSync(path.join(dir, 'scripts', name), name === 'map.js' ? "// '--print' writes to stdout.\n" : '');
    lines.push('Run `<plugin>/scripts/' + name + '`.');
  }
  fs.writeFileSync(path.join(dir, 'skills', 'one', 'SKILL.md'), '# one\n\n' + lines.join('\n') + '\n' + extraLine + '\n');
  return dir;
}

test('referencePages finds a bare path and a markdown link, with their lines', () => {
  const text = 'a\nSee docs/90-agent/reference/model-choice.md.\n[x](../../docs/90-agent/reference/rationale-plan.md)\nnone <page>.md\n';
  assert.deepEqual(referencePages(text, 'skills/one/SKILL.md'), [
    { path: 'docs/90-agent/reference/model-choice.md', file: 'skills/one/SKILL.md', line: 2 },
    { path: 'docs/90-agent/reference/rationale-plan.md', file: 'skills/one/SKILL.md', line: 3 },
  ]);
});

test('missingPages reports only the pages exists() denies, as failing findings', () => {
  const pages = [
    { path: 'docs/90-agent/reference/here.md', file: 's', line: 1 },
    { path: 'docs/90-agent/reference/gone.md', file: 's', line: 2 },
  ];
  assert.deepEqual(missingPages(pages, (p) => p.endsWith('here.md')), [
    { tag: 'missing-reference', file: 's', line: 2, fail: true, what: 'docs/90-agent/reference/gone.md is named here and does not exist' },
  ]);
});

test('skills-check exits 1 on a reference page that does not exist, 0 once it does @slow', () => {
  const dir = tree('Details: docs/90-agent/reference/model-choice.md');
  const bad = runCli(dir);
  assert.equal(bad.code, 1);
  assert.match(bad.out, /missing-reference: skills\/one\/SKILL\.md:\d+  docs\/90-agent\/reference\/model-choice\.md is named here and does not exist/);
  fs.mkdirSync(path.join(dir, 'docs', '90-agent', 'reference'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'docs', '90-agent', 'reference', 'model-choice.md'), '# m\n');
  const good = runCli(dir);
  assert.equal(good.code, 0, good.out);
});
