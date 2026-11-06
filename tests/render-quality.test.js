'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { renderShips } = require('../lib/ledger.js');
const { renderFileRefusal } = require('../lib/shots.js');
const tmp = require('./tmp.js');

const read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8').replace(/\s+/g, ' ');
const AGENT = read('agents', 'fankeel-render-reviewer.md');

test('a render return ships only with disposition: ship and quality: ship', () => {
    assert.equal(renderShips('disposition: ship\nquality: ship\n'), true);
    assert.equal(renderShips('\ndisposition: ship\n\nquality: ship\nkeep: x'), true);
    assert.equal(renderShips('disposition: ship\n'), false);
    assert.equal(renderShips('disposition: ship\nquality: polish\n- 1\n'), false);
    assert.equal(renderShips('disposition: fix\nquality: ship\n'), false);
});

test('--render refuses a return with no quality line, naming the line', () => {
    const dir = tmp('fankeel-quality-');
    const bare = path.join(dir, 'bare.md');
    fs.writeFileSync(bare, 'disposition: ship\n');
    assert.match(renderFileRefusal(bare), /`quality: ship`/);
    const full = path.join(dir, 'full.md');
    fs.writeFileSync(full, 'disposition: ship\nquality: ship\n');
    assert.equal(renderFileRefusal(full), null);
});

test('the reviewer names the three conclusions, the five-fix cap and what it judges against', () => {
    assert.match(AGENT, /`quality: ship`, `quality: polish` or `quality: rework`/);
    assert.match(AGENT, /at most 5 fixes/);
    assert.match(AGENT, /applied once and checked once more/);
    assert.match(AGENT, /`rework` is put to the user before anything is changed/);
    assert.match(AGENT, /a look the ask names is never an objection/i);
    assert.match(AGENT, /skills\/fankeel-design\/design-guide\.md/);
    assert.match(AGENT, /`check: "review"`/);
    assert.match(AGENT, /Every role's row of `index\.json` then carries `layout`/);
});

test('build and verify say the render return passes only with `quality: ship`; the verdict refusal names it', () => {
    for (const s of ['fankeel-build', 'fankeel-verify']) assert.match(read('skills', s, 'SKILL.md'), /`quality: ship`/, s);
    assert.match(read('skills', 'fankeel-build', 'SKILL.md'), /`polish` included, goes back to the implementer/);
    assert.match(require('../lib/shots.js').verdictRefusal({ pages: ['p'], hits: ['h'] }, '--render <file>'), /`quality: ship`/);
});
