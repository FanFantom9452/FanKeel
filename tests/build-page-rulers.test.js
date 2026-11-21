'use strict';
// render-9: a page task's dispatch carries the render probe's rulers before
// any code is written, and the implementer returns the probe's findings.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const flat = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\s+/g, ' ');

test('the build skill hands a page task the a11y probe\'s numbers and its self-run command', () => {
    const t = flat('skills/fankeel-build/SKILL.md');
    const probe = fs.readFileSync(path.join(ROOT, 'lib', 'probes', 'a11y.js'), 'utf8');
    const tap = /const TAP = (\d+);/.exec(probe)[1];
    const gap = /const GAP = (\d+);/.exec(probe)[1];
    assert.ok(t.includes('the render probe\'s rulers'), 'the where-it-fits line names the rulers');
    assert.ok(t.includes('every control ' + tap + 'x' + tap + 'px, ' + gap + 'px apart'), 'rulers drifted from lib/probes/a11y.js');
    assert.match(t, /measured with `mobile: false` at 412 and 1280 wide/);
    assert.match(t, /`a11y <width>: <n> findings` line per width/);
    assert.match(t, /render\.js <page> --viewport <width>,900 --a11y --out \.fankeel\/build\/render\/self/);
    assert.match(t, /`a11y <width>: unreached — <why>`/);
});

test('the three incident asides that paid for the rulers stay out of the reviewer prompt', () => {
    const t = flat('skills/fankeel-build/SKILL.md');
    assert.doesNotMatch(t, /2026-11-10: verify found/);
    assert.doesNotMatch(t, /2026-11-03: a warn-mode/);
    assert.doesNotMatch(t, /2026-11-06: two verify rounds/);
});
