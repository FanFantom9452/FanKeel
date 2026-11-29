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
