'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8').replace(/\s+/g, ' ');
const { designSkillText } = require('./design-skill-text.js');
const designFlat = () => designSkillText(path.join(__dirname, '..')).replace(/\s+/g, ' ');

test('design dispatches the render reviewer on the mockup before the gate', () => {
    const skill = designFlat();
    const at = skill.indexOf('subagent_type: fankeel:fankeel-render-reviewer');
    assert.ok(at > 0, 'design names the render reviewer');
    assert.ok(at < skill.indexOf('One way through the gate.'), 'before the gate paragraph');
    assert.match(skill, /`quality: <ship\|polish\|rework> — <file>`/);
});

test('design suggests a seed once when render.json declares none, and never blocks build on it', () => {
    const skill = designFlat();
    assert.match(skill, /`render\.json` declares no seed, suggest one once/);
    assert.match(skill, /it never blocks build/);
});

test('the bad-mockup fixture breaks two named review rules that exclude.json holds', () => {
    const html = fs.readFileSync(path.join(__dirname, 'fixtures', 'render-quality-bad.html'), 'utf8');
    assert.match(html, /<!-- breaks: ex-layout-centred-hero ex-layout-all-centred -->/);
    const ids = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'skills', 'fankeel-design', 'catalog', 'exclude.json'), 'utf8')).items.filter((i) => i.check === 'review').map((i) => i.id);
    for (const id of ['ex-layout-centred-hero', 'ex-layout-all-centred']) assert.ok(ids.includes(id), id);
});
