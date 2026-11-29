'use strict';

// skills/registry.json is generated, the way .fankeel/map.md is — the
// equivalent of a stale frontmatter date is a committed file that no longer
// matches what buildRegistry() produces from the current lib/stages.js and
// the current skills/fankeel-<stage>/SKILL.md files. Regenerating and
// deep-equalling the committed file is what makes that mechanical rather
// than something a reviewer has to notice by eye.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { buildRegistry } = require('../lib/stage-registry.js');
const { NAMES } = require('../lib/stages.js');

const ROOT = path.join(__dirname, '..');
const REGISTRY = path.join(ROOT, 'skills', 'registry.json');

test('skills/registry.json is exactly what regenerating it produces', () => {
  const committed = JSON.parse(fs.readFileSync(REGISTRY, 'utf8'));
  const fresh = buildRegistry(ROOT);
  assert.deepEqual(committed, fresh,
    'skills/registry.json is stale — a rule, a Done when sentence, or a budget changed without regenerating it (run: node scripts/stage-registry.js)');
});

test('every stage fits its own budget, and the set is the canonical seven', () => {
  const { stages } = buildRegistry(ROOT);
  assert.deepEqual(stages.map((s) => s.name), NAMES);
  for (const s of stages) {
    assert.ok(s.prompt_bytes <= s.prompt_byte_budget,
      s.name + ' spends ' + s.prompt_bytes + ' bytes against a ' + s.prompt_byte_budget + '-byte budget');
  }
});

// A cap test that cannot fail is not a test. The hand-written budget the old
// version lowered to 1 is gone (2026-11-29 patrol §3); blockParts is what the
// registry measures with, so an own part padded past STAGE_CAP has to read as
// over it.
test('a part over its cap actually fails the check it exists for', () => {
  const { blockParts, STAGE_CAP } = require('../lib/render.js');
  const { stages } = buildRegistry(ROOT);
  assert.ok(stages.every((s) => s.prompt_parts.own <= STAGE_CAP));
  assert.ok(blockParts('stage rules:\n  - Never end a stage silently or x\n  - a\n  - b\n  - c\n  - ' + 'x'.repeat(STAGE_CAP)).own > STAGE_CAP);
});
