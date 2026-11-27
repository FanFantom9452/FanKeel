'use strict';
// lib/designtraits.js: the nature: line in users.md, and --nature.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { traits } = require('../lib/designtraits.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'design-traits.js');
function project(files) {
    const dir = tmp('traits-nature-');
    for (const [rel, body] of Object.entries(files)) {
        fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
        fs.writeFileSync(path.join(dir, rel), body);
    }
    return dir;
}
const map = (line) => ({ 'docs/01-guide/users.md': '# users\n\n' + line + '\n' });
const phone = JSON.stringify({ pages: [{ name: 'm', url: 'http://127.0.0.1:9/m', viewport: '390,844' }], roles: [{ name: 'guest' }] });
const names = (list) => list.map((t) => t.name);

test('nature: landing loads landing and universal, not operate, saas or app', () => {
    assert.deepEqual(names(traits(project(map('nature: landing')), {})), ['landing', 'universal', 'a11y', 'data-extremes']);
});

test('nature: saas loads operate then saas; a persuade surface swaps both for landing', () => {
    const dir = project(map('nature: saas'));
    assert.deepEqual(names(traits(dir, {})), ['operate', 'saas', 'universal', 'a11y', 'data-extremes']);
    assert.deepEqual(names(traits(dir, { surface: 'persuade' })), ['landing', 'universal', 'a11y', 'data-extremes']);
});

test('nature: app with --phone loads app and mobile-web; a phone in render.json alone does not', () => {
    const dir = project({ ...map('nature: app'), '.fankeel/render.json': phone });
    assert.deepEqual(names(traits(dir, { phone: true })), ['operate', 'mobile-web', 'app', 'universal', 'a11y', 'data-extremes']);
    assert.deepEqual(names(traits(dir, {})), ['operate', 'app', 'universal', 'a11y', 'data-extremes']);
});

test('a mixed nature defaults to operate and names the line as the reason', () => {
    const t = traits(project(map('nature: saas, landing')), {});
    assert.deepEqual(names(t), ['operate', 'saas', 'universal', 'a11y', 'data-extremes']);
    assert.equal(t[0].why, 'nature: saas, landing');
});

test('a map with no nature: line loads what it loaded before, plus universal', () => {
    assert.deepEqual(names(traits(project(map('')), {})), ['operate', 'universal', 'a11y', 'data-extremes']);
});

// Unknown words are an error now (design-22); tests/designtraits.test.js
// pins that. This one keeps the override itself.
test('--nature overrides the map', () => {
    const dir = project(map('nature: saas'));
    const out = execFileSync(process.execPath, [SCRIPT, '--project', dir, '--nature', 'landing'], { encoding: 'utf8' });
    assert.deepEqual(out.trim().split('\n').map((l) => l.split('\t')[0]), ['landing', 'universal', 'a11y', 'data-extremes']);
});

test('nature: app on a persuade surface does not load app', () => {
    const dir = project(map('nature: app'));
    assert.deepEqual(names(traits(dir, { surface: 'persuade' })), ['landing', 'universal', 'a11y', 'data-extremes']);
});

test('--saas loads saas whatever the nature: line says', () => {
    for (const line of ['nature: tool', 'nature: landing']) {
        assert.ok(names(traits(project(map(line)), { saas: true })).includes('saas'), line);
    }
});
