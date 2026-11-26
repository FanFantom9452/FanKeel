'use strict';

// profile-7 (docs/90-agent/todo/profile-7.md): no hook or lib file reads
// design.skill except lib/profile.js, which defines it, so the design skill
// must not say an injected rule lists it. The design stage reads it itself.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const SKILL = path.join(ROOT, 'skills', 'fankeel-design', 'SKILL.md');
const KEY = /['"`]design\.skill['"`]/;

test('the design skill reads design.skill from task.js profile show, not from an injection', () => {
    const text = fs.readFileSync(SKILL, 'utf8').replace(/\s+/g, ' ');
    assert.doesNotMatch(text, /injected mockup rule/);
    assert.match(text, /`design\.skill` is a list or a single name; every entry when the profile sets it \(read it from `node <plugin>\/scripts\/task\.js profile show`\)/);
});

test('line 165, which profile-keys.md cites, still names design.skill', () => {
    const lines = fs.readFileSync(SKILL, 'utf8').split(/\r?\n/);
    assert.match(lines[164], /`design\.skill`/);
});

test('no hook and no lib file but lib/profile.js names design.skill, so nothing injects it', () => {
    const found = [];
    for (const dir of ['hooks', 'lib']) {
        for (const name of fs.readdirSync(path.join(ROOT, dir))) {
            if (!/\.(js|ts)$/.test(name) || (dir === 'lib' && name === 'profile.js')) continue;
            if (KEY.test(fs.readFileSync(path.join(ROOT, dir, name), 'utf8'))) found.push(dir + '/' + name);
        }
    }
    assert.deepEqual(found, [], 'a file now reads design.skill: say so in skills/fankeel-design/SKILL.md');
});
