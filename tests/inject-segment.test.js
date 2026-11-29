'use strict';

// R4 (docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §1): design
// injects only the rules of the segment design.md has reached. The segment is
// read off the markers lib/situation.js already parses: no `confirmed:` →
// situation; `confirmed:` and neither `direction:` nor `mockup: none|one` →
// direction; a direction and no mockup-review.md → drawing; after that →
// review. Each segment's own part is measured the way tests/inject-caps.test.js
// measures the whole stage, and the bytes each one saves against today are
// pinned below.

const test = require('node:test');
const assert = require('node:assert/strict');

const { rulesFor, byName, designSegment, DESIGN_SEGMENTS, DESIGN_SEGMENT_RULES, FULL_ROUTE } = require('../lib/stages.js');
const { render, blockParts, STAGE_CAP } = require('../lib/render.js');
const profileLib = require('../lib/profile.js');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { handoffPath } = require('../lib/handoff.js');

const NOW = Date.parse('2026-08-21T12:00:00.000Z');
const PROFILES = [true, false, 'cited'].flatMap((archive) => [false, 'opus'].map((mockup) => ({
    values: { 'land.integration': 'merge', 'land.push': false, 'land.archivePlan': archive, guard: 'ask', 'dispatch.floor': 'sonnet', 'judge.model': 'fable', 'design.mockup': mockup },
    sources: {}, unreadable: [],
})));
const MINE = {
    sessionId: 'aaaaaaaa-0000-4000-8000-000000000001',
    data: { task: 'rework the colour ramp', claims: ['statusline.ps1', 'statusline.sh'], stage: 'design', class: 'architectural', route: FULL_ROUTE.slice(), active: true, started: new Date(NOW - 2 * 3600e3).toISOString(), updated: new Date(NOW - 60e3).toISOString() },
};

const SITUATION = ['# design', '', '## Situation', '', 'who: the PM', 'Q1 what is late'].join('\n');
const CONFIRMED = SITUATION + '\nconfirmed: yes, that is it';
const SKETCHES = CONFIRMED + '\nmockup: sketches 4 layout · phone no — 使用者：「先看四個方向」';
const DIRECTION = SKETCHES + '\ndirection: A list — 使用者：「A」（sketch-A.html）';
const ONE = CONFIRMED + '\nmockup: one · phone no — 使用者：「直接畫一張」';
const NONE = CONFIRMED + '\nmockup: none — 使用者：「這次不畫」';

test('designSegment reads the segment off design.md\'s markers, in order', () => {
    assert.deepEqual(DESIGN_SEGMENTS, ['situation', 'direction', 'drawing', 'review']);
    assert.equal(designSegment(null, false), 'situation', 'no design.md yet');
    assert.equal(designSegment('# design\n', false), 'situation', 'no ## Situation');
    assert.equal(designSegment(SITUATION, false), 'situation', 'no confirmed:');
    assert.equal(designSegment(CONFIRMED, false), 'direction');
    assert.equal(designSegment(SKETCHES, false), 'direction', 'sketches drawn, no direction: picked yet');
    assert.equal(designSegment(DIRECTION, false), 'drawing');
    assert.equal(designSegment(ONE, false), 'drawing');
    assert.equal(designSegment(NONE, false), 'drawing');
    assert.equal(designSegment(DIRECTION, true), 'review');
    assert.equal(designSegment(NONE, true), 'review');
    assert.equal(designSegment(SITUATION, true), 'situation', 'a review file does not skip an unconfirmed situation');
});

const ON = { 'design.mockup': 'opus' };
const at = (segment) => rulesFor('design', { designSegment: segment }, ON);
const has = (rules, opening) => rules.some((r) => r.startsWith(opening));

test('each segment carries its own rules and not the others\'', () => {
    assert.ok(has(at('situation'), '`## Situation` confirmed'));
    assert.ok(!has(at('situation'), 'Output:'));
    assert.ok(!has(at('situation'), 'Mockup first'));
    assert.ok(has(at('direction'), 'Mockup first'));
    assert.ok(!has(at('direction'), '`## Situation` confirmed'));
    assert.ok(!has(at('direction'), 'Name what would prove it done'));
    assert.ok(has(at('drawing'), 'Mockup first'));
    assert.ok(has(at('drawing'), 'Output:'));
    assert.ok(has(at('review'), 'Output:'));
    assert.ok(has(at('review'), 'Check the approach against'));
    assert.ok(!has(at('review'), 'Mockup first'));
    for (const segment of DESIGN_SEGMENTS) assert.ok(has(at(segment), 'Read the fankeel-design skill on entry:'), segment + ' lost the skill pointer');
});

test('every design rule belongs to at least one segment', () => {
    for (const rule of byName('design').rules) {
        assert.ok(DESIGN_SEGMENTS.some((s) => DESIGN_SEGMENT_RULES[s].rules.some((p) => rule.startsWith(p))), 'no segment carries: ' + rule);
    }
    assert.ok(DESIGN_SEGMENTS.some((s) => DESIGN_SEGMENT_RULES[s].mockup), 'no segment carries the mockup rule');
});

test('no segment, an unknown one, or another stage: the rules as they were', () => {
    const full = rulesFor('design', {}, ON);
    for (const rule of byName('design').rules) assert.ok(full.includes(rule), rule);
    assert.deepEqual(rulesFor('design', { designSegment: 'nonsense' }, ON), full);
    assert.deepEqual(rulesFor('design', { designSegment: 'constructor' }, ON), full);
    assert.deepEqual(rulesFor('plan', { designSegment: 'situation' }, ON), rulesFor('plan', {}, ON));
});

test('the build handoff rule rides every segment, so a controlled build still gets its file', () => {
    const subs = (segment) => ({ next: 'build', designHandoff: '.fankeel/build/task-x/design.md', designSegment: segment });
    for (const segment of DESIGN_SEGMENTS) {
        assert.ok(rulesFor('design', subs(segment), { 'stage.agents': ['build'] }).some((r) => r.startsWith('Before the gate, Write the approved output shape')), segment);
    }
});

// Today's design own part, worst over PROFILES, minus the rule lines a segment
// drops — each one `  - <rule>\n` in the block, which the loop checks is there.
const FEWER = { situation: 659, direction: 562, drawing: 65, review: 227 };

test('every segment\'s own part fits STAGE_CAP and is smaller than today\'s, by the pinned bytes', (t) => {
    let today = 0;
    const worst = {};
    for (const profile of PROFILES) {
        const out = render({ mine: MINE, others: [], now: NOW, profile });
        const own = blockParts(out).own;
        today = Math.max(today, own);
        const lines = out.split('\n');
        const subs = { next: 'plan', designMockupClause: profileLib.mockupClause(profile.values) };
        const full = rulesFor('design', subs, profile.values);
        for (const segment of DESIGN_SEGMENTS) {
            const kept = rulesFor('design', Object.assign({ designSegment: segment }, subs), profile.values);
            const dropped = full.filter((r) => !kept.includes(r));
            for (const r of dropped) assert.ok(lines.includes('  - ' + r), 'not a line of the block: ' + r);
            const size = own - dropped.reduce((n, r) => n + Buffer.byteLength('  - ' + r + '\n', 'utf8'), 0);
            worst[segment] = Math.max(worst[segment] || 0, size);
        }
    }
    for (const segment of DESIGN_SEGMENTS) {
        t.diagnostic('design ' + segment.padEnd(9) + 'own ' + worst[segment] + '/' + STAGE_CAP + ', ' + (today - worst[segment]) + ' fewer than today\'s ' + today);
        assert.ok(worst[segment] <= STAGE_CAP, 'design ' + segment + ' own part is ' + worst[segment] + ' of ' + STAGE_CAP);
        assert.ok(worst[segment] < today, 'design ' + segment + ' is no smaller than the whole stage');
        assert.equal(today - worst[segment], FEWER[segment], 'design ' + segment + ' saves ' + (today - worst[segment]) + ' bytes; update FEWER only alongside the rule change that moved it');
    }
});

// The per-turn injection: render with a root reads the task's design.md and
// the mockup-review.md beside it, and the block carries that segment's rules.
test('render with a root injects the segment design.md has reached', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fankeel-segment-'));
    try {
        const data = Object.assign({}, MINE.data, { moves: [['survey', 1], ['design', 2]] });
        const file = handoffPath(root, data, 'design');
        fs.mkdirSync(path.dirname(file), { recursive: true });
        const block = () => render({ mine: { sessionId: MINE.sessionId, data }, others: [], now: NOW, root, profile: PROFILES[1] });
        const line = (out, opening) => out.split('\n').some((l) => l.startsWith('  - ' + opening));

        let out = block();
        assert.ok(line(out, '`## Situation` confirmed'), 'no design.md: the situation rule');
        assert.ok(!line(out, 'Output: the approach'), 'no design.md: no Output rule yet');

        fs.writeFileSync(file, SITUATION);
        out = block();
        assert.ok(line(out, '`## Situation` confirmed'));
        assert.ok(!line(out, 'Mockup first'));

        fs.writeFileSync(file, CONFIRMED);
        out = block();
        assert.ok(line(out, 'Mockup first'), 'confirmed: the direction segment');
        assert.ok(!line(out, '`## Situation` confirmed'));
        assert.ok(!line(out, 'Output: the approach'));

        fs.writeFileSync(file, NONE);
        out = block();
        assert.ok(line(out, 'Output: the approach'), 'mockup: none: the drawing segment carries the gate rules');
        assert.ok(line(out, 'Mockup first'));

        fs.writeFileSync(path.join(path.dirname(file), 'mockup-review.md'), 'ship\n');
        out = block();
        assert.ok(line(out, 'Output: the approach'), 'review file: the review segment');
        assert.ok(line(out, 'Check the approach against'));
        assert.ok(!line(out, 'Mockup first'));
        assert.ok(blockParts(out).own <= STAGE_CAP);
    } finally {
        fs.rmSync(root, { recursive: true, force: true });
    }
});
