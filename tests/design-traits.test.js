'use strict';
// lib/designtraits.js: which rule modules a mockup loads, from the project.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { traits } = require('../lib/designtraits.js');

function project(files) {
    const dir = tmp('traits-');
    for (const [rel, body] of Object.entries(files)) {
        fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
        fs.writeFileSync(path.join(dir, rel), body);
    }
    return dir;
}
const phone = JSON.stringify({ pages: [{ name: 'm', url: 'http://127.0.0.1:9/m', viewport: '390,844' }], roles: [{ name: 'guest' }] });
const names = (list) => list.map((t) => t.name);

test('a phone in render.json and an operate surface load operate, mobile-web and the two always-on modules', () => {
    const dir = project({ '.fankeel/render.json': phone });
    assert.deepEqual(names(traits(dir, { surface: 'operate' })), ['operate', 'mobile-web', 'a11y', 'data-extremes']);
});

test('a bare project loads only a11y and data-extremes', () => {
    assert.deepEqual(names(traits(project({}), {})), ['a11y', 'data-extremes']);
});

test('a user map under docs/ means operate when no surface is given; another surface overrides it', () => {
    const dir = project({ 'docs/01-guide/users.md': '# users\n' });
    assert.deepEqual(names(traits(dir, {})), ['operate', 'a11y', 'data-extremes']);
    assert.deepEqual(names(traits(dir, { surface: 'persuade' })), ['a11y', 'data-extremes']);
});

test('a users.md declaring kind: loads screen-jobs after operate; one with no kind: does not', () => {
    const dir = project({ 'docs/01-guide/users.md': '# users\n\n## Screens\n\n- Billing — kind: pricing\n' });
    assert.deepEqual(names(traits(dir, {})), ['operate', 'screen-jobs', 'a11y', 'data-extremes']);
    assert.equal(traits(dir, {}).find((t) => t.name === 'screen-jobs').why, 'users.md declares kind:');
    const none = project({ 'docs/01-guide/users.md': '# users\n' });
    assert.deepEqual(names(traits(none, {})), ['operate', 'a11y', 'data-extremes']);
    assert.deepEqual(names(traits(project({}), {})), ['a11y', 'data-extremes']);
});

test('--motion adds motion, and the script prints name, module path and reason per line', () => {
    const dir = project({});
    const out = execFileSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'design-traits.js'), '--project', dir, '--motion'], { encoding: 'utf8' });
    const lines = out.trim().split('\n').map((l) => l.split('\t'));
    assert.deepEqual(lines.map((l) => l[0]), ['motion', 'a11y', 'data-extremes']);
    assert.match(lines[0][1], /rules[\\/]motion\.md$/);
    assert.equal(lines[0][2], '--motion');
});
