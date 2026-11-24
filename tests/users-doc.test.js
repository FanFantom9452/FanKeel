'use strict';
// docs/90-agent/plans/2026-11-03-saas-user-map-design.md §1 and §8: fankeel's
// own user map is the example of the format survey writes, and its roles are
// exactly the roles .fankeel/render.json shoots.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const HEADER = '| role | the problem it comes to solve | the three things it sees first | most frequent task: entry → steps → done (steps) | cannot see or do |';

test('docs/02-architecture/users.md is a user map whose roles are render.json\'s', () => {
    const text = fs.readFileSync(path.join(ROOT, 'docs', '02-architecture', 'users.md'), 'utf8');
    assert.match(text, /^status: current$/m);
    assert.ok(text.includes('\n## Frame\n') && text.includes('\n## Roles\n'), 'no Frame or Roles section');
    assert.ok(text.includes(HEADER), 'no roles table header');
    const table = text.slice(text.indexOf(HEADER)).split('\n\n')[0].split('\n').slice(2).filter((l) => l.startsWith('| '));
    const declared = JSON.parse(fs.readFileSync(path.join(ROOT, '.fankeel', 'render.json'), 'utf8')).roles.map((r) => r.name);
    assert.deepEqual(table.map((l) => l.split('|')[1].trim()), declared);
    assert.match(text, /^roles ↔ render\.json: match$/m);
});

test('the pipeline page says where the map is written, confirmed and read', () => {
    const text = fs.readFileSync(path.join(ROOT, 'docs', '02-architecture', 'pipeline.md'), 'utf8');
    const survey = text.slice(text.indexOf('\n### survey\n'), text.indexOf('\n### design\n'));
    const design = text.slice(text.indexOf('\n### design\n'), text.indexOf('\n### plan\n'));
    assert.match(survey, /`users\.md`/);
    assert.match(survey, /confirm/);
    assert.match(design, /flow before screens/i);
    assert.match(design, /`data-roles`/);
});
