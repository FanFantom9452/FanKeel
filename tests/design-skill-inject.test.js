'use strict';

// profile-7 (docs/90-agent/todo/profile-7.md): no hook or lib file reads
// design.skill except lib/profile.js, which defines it, so the design skill
// must not say an injected rule lists it. The design stage reads it itself.
// Step 3 of the design skill moved to mockup.md (station-v3 J), so the
// sentence is looked up in whichever of the two files holds it.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { designSkillText } = require('./design-skill-text.js');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'skills', 'fankeel-design');
const PAGE = path.join(ROOT, 'docs', '90-agent', 'reference', 'profile-keys.md');
const KEY = /['"`]design\.skill['"`]/;
const SENTENCE = '`design.skill` is a list or a single name';

// `<file>:<line>` of every line holding `needle`, in SKILL.md and then mockup.md.
function holders(needle) {
    const hits = [];
    for (const name of ['SKILL.md', 'mockup.md']) {
        const file = path.join(DIR, name);
        if (!fs.existsSync(file)) continue;
        fs.readFileSync(file, 'utf8').split(/\r?\n/).forEach((l, i) => {
            if (l.includes(needle)) hits.push(name + ':' + (i + 1));
        });
    }
    return hits;
}

test('the design skill reads design.skill from task.js profile show, not from an injection', () => {
    const text = designSkillText(ROOT).replace(/\s+/g, ' ');
    assert.doesNotMatch(text, /injected mockup rule/);
    assert.match(text, /`design\.skill` is a list or a single name; every entry when the profile sets it \(read it from `node <plugin>\/scripts\/task\.js profile show`\)/);
});

test('profile-keys.md cites the line that names design.skill, in SKILL.md or mockup.md', () => {
    const hits = holders(SENTENCE);
    assert.equal(hits.length, 1, 'the design skill holds the design.skill sentence once: ' + hits.join(', '));
    const row = fs.readFileSync(PAGE, 'utf8').split(/\r?\n/).find((l) => l.startsWith('| `design.skill` |'));
    assert.ok(row, 'profile-keys.md has no design.skill row');
    assert.ok(row.includes('`skills/fankeel-design/' + hits[0] + '`'), 'the row cites ' + hits[0] + ': ' + row);
});

test('no hook and no lib file but lib/profile.js names design.skill, so nothing injects it', () => {
    const found = [];
    for (const dir of ['hooks', 'lib']) {
        for (const name of fs.readdirSync(path.join(ROOT, dir))) {
            if (!/\.(js|ts)$/.test(name) || (dir === 'lib' && name === 'profile.js')) continue;
            if (KEY.test(fs.readFileSync(path.join(ROOT, dir, name), 'utf8'))) found.push(dir + '/' + name);
        }
    }
    assert.deepEqual(found, [], 'a file now reads design.skill: say so in skills/fankeel-design/mockup.md');
});
