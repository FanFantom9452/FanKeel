'use strict';
// skills/fankeel-stall/SKILL.md (docs/99-archive/2026-11-15-stall-watch-design.md §6):
// the model can reach it — Remote Control may deliver /fankeel-stall as plain
// text — and it proposes rather than acts. Also the land skill's
// **Processes.** paragraph naming what land.js clean now closes and lists (§7).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const SKILL = read('skills/fankeel-stall/SKILL.md');
const FRONT = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(SKILL);
const BODY = FRONT ? SKILL.slice(FRONT[0].length).replace(/\s+/g, ' ') : '';

test('fankeel-stall has frontmatter and no disable-model-invocation', () => {
    assert.ok(FRONT, 'no frontmatter');
    assert.doesNotMatch(SKILL, /disable-model-invocation/);
    assert.match(FRONT[1], /^name: fankeel-stall$/m);
    assert.match(FRONT[1], /^status: current$/m);
    assert.match(FRONT[1], /^last_verified: 2026-11-25$/m);
    assert.match(FRONT[1], /^source_of_truth: scripts\/stall\.js/m);
});

test('its description routes /fankeel-stall and the spoken asks', () => {
    const description = /^description: (.*)$/m.exec(FRONT[1])[1];
    for (const phrase of ['/fankeel-stall', '幫我查卡頓', '電腦好卡', 'Use for']) {
        assert.ok(description.includes(phrase), 'description lacks ' + phrase);
    }
});

test('the steps run in order: watch status, snap, report, one sonnet reader, SendUserFile', () => {
    const order = [
        'scripts/stall.js watch status',
        'scripts/stall.js snap',
        'scripts/stall.js report --since 2h',
        '`fankeel:fankeel-reader` with `model: "sonnet"`',
        '`SendUserFile`',
    ];
    let at = -1;
    for (const step of order) {
        const i = BODY.indexOf(step);
        assert.ok(i > at, step + ' is missing or out of order');
        at = i;
    }
    assert.equal(BODY.split('fankeel:fankeel-reader').length - 1, 1, 'one reader, named once');
});

test('a missing or stale watchdog is the first line of the answer, with the install command', () => {
    assert.match(BODY, /`watch: not installed`, or a line starts `stale:`, the first line of your answer says so/);
    assert.match(BODY, /`node <plugin>\/scripts\/stall\.js watch install`/);
});

test('nothing is ended, paused or changed without the user\'s yes, and one at a time', () => {
    assert.match(BODY, /happens only after the user says yes to that one action in this conversation, and one at a time/);
    assert.match(BODY, /A suggestion the user has not answered stays a suggestion\./);
});

test('the land skill names the tune.js serve kind and the plugin-only left line', () => {
    // Anchored at line start: an earlier sentence cross-refers to "(**Processes.** below)".
    const para = /^\*\*Processes\.\*\*[\s\S]*?\n\n/m.exec(read('skills/fankeel-land/SKILL.md'))[0].replace(/\s+/g, ' ');
    assert.match(para, /and every `tune\.js serve` naming its build directory, `closed <pid> <command>` each/);
    assert.match(para, /naming the repository or only the plugin as `left <pid> <age> <command>`/);
    assert.match(para, /\(`\(shared station\)` on a station, `\(tune serve\)` on a tune serve\)/);
});
