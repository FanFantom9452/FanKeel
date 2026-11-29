'use strict';

// 2026-11-29 patrol §3 (group C2): once group C caps the injected block in
// three byte parts — header 360, ALWAYS 880, a stage's own rules 1750, block
// 2990 (HEADER_CAP, ALWAYS_CAP, STAGE_CAP, BLOCK_CAP in lib/render.js) — the
// label and the pages that still said "chars" or 2400 say the new numbers.

const test = require('node:test');
const assert = require('node:assert/strict');

const { report } = require('../scripts/input-check.js');
const { BLOCK_CAP } = require('../lib/render.js');

test('input-check labels the injected block and each stage in bytes, against the 2990 cap', () => {
  assert.equal(BLOCK_CAP, 2990);
  const text = report({
    root: '/r',
    sources: [{ bytes: 10, tokens: 3, kind: 'project', file: 'CLAUDE.md', findings: [] }],
    blocks: { cap: BLOCK_CAP, sizes: { survey: 2810, land: 2711 } },
  });
  assert.match(text, /^  injected on every prompt \(hook block, sample entry; cap 2,990 bytes\):$/m);
  assert.match(text, /^    survey   2,810 bytes$/m);
  assert.match(text, /^    land     2,711 bytes$/m);
  assert.doesNotMatch(text, /chars/);
});

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const flat = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\s+/g, ' ');

test('registry.md, subagents.md and the fankeel skill state the three-part cap, not 2400 or a budget', () => {
  const registry = flat('docs/90-agent/reference/registry.md');
  const subagents = flat('docs/90-agent/reference/subagents.md');
  const skill = flat('skills/fankeel/SKILL.md');
  for (const text of [registry, subagents]) {
    for (const n of ['360', '880', '1750', '2990']) assert.ok(text.includes(n), 'a page dropped ' + n);
  }
  assert.ok(skill.includes('2990') || skill.includes('2,990'), 'the fankeel skill dropped the 2990 block cap');
  for (const text of [registry, subagents, skill]) {
    assert.doesNotMatch(text, /capped at 2400 characters|2400-character cap|its byte budget/);
  }
});
