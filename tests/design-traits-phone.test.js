'use strict';
// judgement 2026-11-19-patrol-user-feedback, 第 4 條: design.phone true loads
// mobile-web without a phone page in render.json, and the design skill
// settles the width in order — declared phone, then the key, then one question.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { traits } = require('../lib/designtraits.js');

const ROOT = path.join(__dirname, '..');

function project(files) {
    const dir = tmp('traits-phone-');
    for (const [rel, body] of Object.entries(files)) {
        fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
        fs.writeFileSync(path.join(dir, rel), body);
    }
    return dir;
}
const phone = JSON.stringify({ pages: [{ name: 'm', url: 'http://127.0.0.1:9/m', viewport: '390,844' }], roles: [{ name: 'guest' }] });
const key = (v) => JSON.stringify({ 'design.phone': v });
const names = (list) => list.map((t) => t.name);

test('design.phone true loads mobile-web with no phone page in render.json', () => {
    const got = traits(project({ '.fankeel/profile.json': key(true) }), {});
    assert.deepEqual(names(got), ['mobile-web', 'universal', 'a11y', 'data-extremes']);
    assert.equal(got.find((t) => t.name === 'mobile-web').why, 'design.phone: true');
});

test('design.phone false or unset loads no mobile-web, and a phone in render.json still does', () => {
    assert.deepEqual(names(traits(project({ '.fankeel/profile.json': key(false) }), {})), ['universal', 'a11y', 'data-extremes']);
    assert.deepEqual(names(traits(project({}), {})), ['universal', 'a11y', 'data-extremes']);
    const got = traits(project({ '.fankeel/render.json': phone, '.fankeel/profile.json': key(false) }), {});
    assert.deepEqual(names(got), ['mobile-web', 'universal', 'a11y', 'data-extremes']);
    assert.equal(got.find((t) => t.name === 'mobile-web').why, '.fankeel/render.json declares a phone');
});

test('the design skill takes a declared phone first, then design.phone, then asks once and writes it back', () => {
    const text = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-design', 'SKILL.md'), 'utf8');
    const flat = text.replace(/\s+/g, ' ');
    const at = flat.indexOf('**Widths follow the project.**');
    const block = flat.slice(at, flat.indexOf('The path goes on the `spec:` line', at));
    const keyAt = block.indexOf('`design.phone`');
    assert.ok(keyAt > 0, 'the Widths block names design.phone');
    assert.ok(block.indexOf('mobileDeclared') < keyAt, 'render.json is read before the key');
    assert.ok(block.indexOf('`kind: phone-home`') < keyAt, 'kind: phone-home is read before the key');
    assert.match(block, /ask the user once/);
    assert.match(block, /`node <plugin>\/scripts\/task\.js profile set design\.phone <true\|false>`/);
});

test('the lines profile-keys.md cites for design.phone still name it', () => {
    assert.match(fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-design', 'SKILL.md'), 'utf8').split(/\r?\n/)[179], /`design\.phone`/);
    assert.match(fs.readFileSync(path.join(ROOT, 'lib', 'designtraits.js'), 'utf8').split(/\r?\n/)[64], /'design\.phone'/);
    assert.match(fs.readFileSync(path.join(ROOT, 'docs', '90-agent', 'reference', 'profile-keys.md'), 'utf8'),
        /^\| `design\.phone` \| `lib\/designtraits\.js:65`、`skills\/fankeel-design\/SKILL\.md:180` \|/m);
});
