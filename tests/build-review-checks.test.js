'use strict';

// TODO build-22: verify twice sent back what build's review missed — a stale
// skills/registry.json after a SKILL.md edit, and ellipsis-cut text with no
// title. Both checks are written into the review, and this pins the sentences.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\s+/g, ' ');
const BUILD = 'skills/fankeel-build/SKILL.md';
const REVIEWER = 'agents/fankeel-reviewer.md';

for (const rel of [BUILD, REVIEWER]) {
  test(rel + ' sends a diff touching a SKILL.md, or a task that ran docs-moved.js, through the stage-registry test', () => {
    const text = read(rel);
    assert.match(text, /touches a `skills\/\*\/SKILL\.md`, or its task ran `docs-moved\.js`/);
    assert.match(text, /`node --test tests\/stage-registry\.test\.js`/);
    assert.match(text, /`node scripts\/stage-registry\.js`/);
  });

  test(rel + ' asks every truncate, text-ellipsis or line-clamp element for a title or a wrap', () => {
    const text = read(rel);
    assert.match(text, /`truncate`, `text-ellipsis` or `line-clamp`/);
    assert.match(text, /carries a `title` with the full text, or the text wraps/);
  });
}

test('the build review names the stress probe that lists cut text with no title, and the probe exists', () => {
  assert.match(read(BUILD), /`cutNoTitle` \(`lib\/probes\/stress\.js`\)/);
  assert.match(fs.readFileSync(path.join(ROOT, 'lib', 'probes', 'stress.js'), 'utf8'), /function cutNoTitle\(/);
});
