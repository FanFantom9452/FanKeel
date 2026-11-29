'use strict';

// docs/90-agent/plans/2026-11-29-todo-patrol-design.md §3 and
// docs/90-agent/judgements/2026-11-29-inject-cap.md: the per-prompt block is
// capped in three parts, each with an owner — the header (lib/render.js),
// ALWAYS (lib/stages.js, every stage pays it) and a stage's own rules and
// output shape (that stage). A part over its cap is cut, never raised.

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const { render, blockParts, blockSizes, bytesAtReference, HEADER_CAP, ALWAYS_CAP, STAGE_CAP, BLOCK_CAP } = require('../lib/render.js');
const { NAMES, FULL_ROUTE } = require('../lib/stages.js');
const profileLib = require('../lib/profile.js');

const ROOT = path.join(__dirname, '..');
const NOW = Date.parse('2026-08-21T12:00:00.000Z');
const PROFILES = [true, false, 'cited'].flatMap((archive) => [false, 'opus'].map((mockup) => ({
  values: { 'land.integration': 'merge', 'land.push': false, 'land.archivePlan': archive, guard: 'ask', 'dispatch.floor': 'sonnet', 'judge.model': 'fable', 'design.mockup': mockup },
  sources: {}, unreadable: [],
})));
const mine = (stage) => ({
  sessionId: 'aaaaaaaa-0000-4000-8000-000000000001',
  data: { task: 'rework the colour ramp', claims: ['statusline.ps1', 'statusline.sh'], stage, class: 'architectural', route: FULL_ROUTE.slice(), active: true, started: new Date(NOW - 2 * 3600e3).toISOString(), updated: new Date(NOW - 60e3).toISOString() },
});
const block = (stage, profile) => render({ mine: mine(stage), others: [], now: NOW, profile });

test('the three caps are 360, 880 and 1750 bytes, and the block cap is their sum', () => {
  assert.equal(HEADER_CAP, 360);
  assert.equal(ALWAYS_CAP, 880);
  assert.equal(STAGE_CAP, 1750);
  assert.equal(BLOCK_CAP, HEADER_CAP + ALWAYS_CAP + STAGE_CAP);
  assert.equal(BLOCK_CAP, 2990);
});

test('the three parts add up to the whole block, at every stage and profile', () => {
  for (const stage of NAMES) {
    for (const profile of PROFILES) {
      const out = block(stage, profile);
      const p = blockParts(out);
      assert.ok(p, stage + ' has no parts');
      assert.equal(p.header + p.always + p.own, bytesAtReference(out), stage);
    }
  }
});

test('every stage keeps each part under its own cap, and the message names whose part to cut', (t) => {
  for (const stage of NAMES) {
    const worst = { header: 0, always: 0, own: 0 };
    for (const profile of PROFILES) {
      const p = blockParts(block(stage, profile));
      for (const k of Object.keys(worst)) worst[k] = Math.max(worst[k], p[k]);
    }
    t.diagnostic(stage.padEnd(7) + 'header ' + worst.header + '/' + HEADER_CAP + '  ALWAYS ' + worst.always + '/' + ALWAYS_CAP + '  own ' + worst.own + '/' + STAGE_CAP);
    assert.ok(worst.header <= HEADER_CAP, stage + ' header is ' + worst.header + ' of ' + HEADER_CAP + ' bytes — shorten the header in lib/render.js; do not raise HEADER_CAP');
    assert.ok(worst.always <= ALWAYS_CAP, stage + ' ALWAYS is ' + worst.always + ' of ' + ALWAYS_CAP + ' bytes — shorten ALWAYS in lib/stages.js; do not raise ALWAYS_CAP');
    assert.ok(worst.own <= STAGE_CAP, stage + '\'s own rules and output shape are ' + worst.own + ' of ' + STAGE_CAP + ' bytes — cut a ' + stage + ' rule in lib/stages.js; do not raise STAGE_CAP');
  }
});

// The land block measured 2661 characters against the old 2640 under this
// project's own profile (scripts/input-check.js, 2026-11-29 survey).
test('land fits the block cap under the sample profiles and under this project\'s own profile', () => {
  for (const profile of PROFILES.concat([profileLib.read(ROOT, null)])) {
    const land = blockSizes(profile, '/r', NOW).land;
    assert.ok(land <= BLOCK_CAP, 'land is ' + land + ' of ' + BLOCK_CAP + ' bytes');
  }
});

test('a part over its cap reads as over: an own part padded past STAGE_CAP', () => {
  const out = block('land', PROFILES[0]);
  const padded = out + '\n  - ' + 'x'.repeat(STAGE_CAP);
  assert.ok(blockParts(padded).own > STAGE_CAP);
  assert.equal(blockParts(padded).header, blockParts(out).header);
  assert.equal(blockParts(padded).always, blockParts(out).always);
});

test('a block with no stage rules, or a controller\'s, has no parts', () => {
  assert.equal(blockParts('FANKEEL ACTIVE — x @ survey'), null);
  const controlled = { values: { 'stage.agents': ['survey'] }, sources: {}, unreadable: [] };
  assert.equal(blockParts(render({ mine: mine('survey'), others: [], now: NOW, root: '/r', profile: controlled })), null);
});

// 2026-11-29 verify: the header held 360 only for a 23-character name. A
// name is cut by bytes where the header prints it (TASK_BYTES), so an 80-letter
// English name and a CJK one cost no more than the sample.
const named = (stage, task) => ({ sessionId: mine(stage).sessionId, data: Object.assign({}, mine(stage).data, { task }) });
const LONG_NAMES = ['an extremely long english task name '.repeat(3).slice(0, 80), '盤點全部待辦並逐條判定後再討論工作流相關條目'.repeat(2), '盤點'.repeat(40)];

test('a long English or CJK task name keeps the header under HEADER_CAP at every stage', () => {
  for (const task of LONG_NAMES) {
    for (const stage of NAMES) {
      for (const profile of PROFILES) {
        const p = blockParts(render({ mine: named(stage, task), others: [], now: NOW, profile }));
        assert.ok(p.header <= HEADER_CAP, stage + ' header with ' + Array.from(task).length + '-char name is ' + p.header + ' of ' + HEADER_CAP);
      }
    }
  }
});

test('the longest neighbour name is cut to TASK_BYTES on its line, the same as the header\'s', () => {
  const { TASK_BYTES } = require('../lib/render.js');
  for (const task of LONG_NAMES) {
    const other = { sessionId: 'bbbbbbbb-0000-4000-8000-000000000002', data: Object.assign({}, mine('build').data, { task, claims: ['other.ts'] }) };
    const out = render({ mine: named('build', task), others: [other], now: NOW, profile: PROFILES[0] });
    const head = /^FANKEEL ACTIVE — (.*) @ build/m.exec(out)[1];
    const line = /^ {2}- (.*) @ build/m.exec(out.split('also in progress:')[1].trim().replace(/^/, '  '))[1];
    for (const shown of [head, line]) {
      assert.ok(Buffer.byteLength(shown, 'utf8') <= TASK_BYTES, shown);
      assert.ok(shown.endsWith('…'), shown);
    }
  }
});

test('a name that fits TASK_BYTES is left whole', () => {
  const { TASK_BYTES } = require('../lib/render.js');
  const exact = '盤'.repeat(Math.floor(TASK_BYTES / 3));
  assert.match(render({ mine: named('survey', exact), others: [], now: NOW }), new RegExp('^FANKEEL ACTIVE — ' + exact + ' @ survey', 'm'));
});
