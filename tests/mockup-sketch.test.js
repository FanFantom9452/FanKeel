'use strict';

// docs/90-agent/plans/2026-11-19-design-entry-gate-design.md §8: a prompt
// opening `direction sketch:` gets the sketch branch of the mockup agent —
// only the layout layer that direction.md's `## Sketch reading` lists, drawn
// without `## Use`, static, one lint and one render shot, no reviewer, and
// the url returned. The full mockup's flow is unchanged.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const RAW = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-mockup.md'), 'utf8');
const flat = (s) => s.replace(/\s+/g, ' ');
const section = (heading) => {
    const parts = RAW.split('\n' + heading + '\n');
    assert.ok(parts[1], 'agents/fankeel-mockup.md has a ' + heading + ' section');
    return flat(parts[1].split('\n## ')[0]);
};

test('the sketch section sits before ## Before drawing and says it overrides what follows', () => {
    const at = RAW.indexOf('\n## Direction sketch\n');
    assert.ok(at > 0, 'agents/fankeel-mockup.md has a ## Direction sketch section');
    assert.ok(at < RAW.indexOf('\n## Before drawing\n'), '## Direction sketch comes before ## Before drawing');
    const body = section('## Direction sketch');
    assert.ok(body.includes('A prompt whose first line begins `direction sketch:`'));
    assert.ok(body.includes('everything after this section gives way to these rules'));
});

test('a sketch reads only what direction.md ## Sketch reading lists, and that section exists', () => {
    const body = section('## Direction sketch');
    assert.ok(body.includes('`<plugin>/skills/fankeel-design/direction.md`'));
    assert.ok(body.includes('Read only what the `## Sketch reading` table of `direction.md` lists'));
    assert.ok(body.includes('Open no catalogue entry and load no skill'));
    const direction = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-design', 'direction.md'), 'utf8');
    assert.match(direction, /\n## Sketch reading\n/);
});

test('a sketch is drawn without ## Use, static, first screen only, no phone frame', () => {
    const body = section('## Direction sketch');
    assert.ok(body.includes('Draw it without `## Use`'));
    assert.ok(body.includes('no `<script>`, no `data-block`, no `data-state` siblings — no empty, loading or error state'));
    assert.ok(body.includes('no phone frame'));
    assert.ok(body.includes('A sketch ignores `also draw a phone frame`'));
    assert.ok(body.includes('`layout` grain draws the first screen only'));
    assert.ok(body.includes("The prompt's `grain:` line picks the grain; with none it is `layout`"));
    assert.ok(body.includes('the main-operation screen too — draw it as a second frame'));
    assert.ok(body.includes('A prompt with an `add to: <path>` line adds that'));
    assert.ok(body.includes('changes nothing in the first'));
});

test('a sketch runs the lint and one render shot, dispatches no review and is never tuned', () => {
    const body = section('## Direction sketch');
    assert.ok(body.includes('one render shot (step 3) and the lint (step 4)'));
    assert.ok(body.includes('take no second shot'));
    assert.ok(body.includes('It dispatches no review: no `fankeel:fankeel-render-reviewer`, no module reviewer'));
    assert.ok(body.includes('It is never tuned'));
});

test('the ## Use rule, the review section and the return each make way for the sketch', () => {
    assert.ok(flat(RAW).includes('except a direction sketch, which draws from the prompt\'s `Q` lines'));
    assert.ok(flat(RAW).includes('return one line asking for it and draw nothing'));
    assert.ok(section('## Review it yourself').includes('A direction sketch dispatches no review'));
    assert.ok(section('## Return').includes('A direction sketch returns the served url'));
    const desc = /\ndescription: (.*)\n/.exec(RAW)[1];
    assert.ok(desc.includes('a `direction sketch:` prompt gets a static, unreviewed layout sketch'));
});
