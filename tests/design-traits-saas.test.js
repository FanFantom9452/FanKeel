'use strict';
// lib/designtraits.js and scripts/design-traits.js: the saas module.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { traits } = require('../lib/designtraits.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'design-traits.js');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'traits-saas-'));

test('saas comes after operate only when asked for', () => {
    const dir = tmp();
    assert.deepEqual(traits(dir, { surface: 'operate', saas: true }).map((t) => t.name), ['operate', 'saas', 'a11y', 'data-extremes']);
    assert.deepEqual(traits(dir, { surface: 'operate' }).map((t) => t.name), ['operate', 'a11y', 'data-extremes']);
});

test('--saas prints the module path, and that file exists', () => {
    const out = execFileSync(process.execPath, [SCRIPT, '--project', tmp(), '--saas'], { encoding: 'utf8' });
    const line = out.split('\n').map((l) => l.split('\t')).find((l) => l[0] === 'saas');
    assert.ok(line, out);
    assert.equal(line[2], '--saas');
    assert.ok(fs.existsSync(line[1]), line[1]);
});

test('the design skill names --saas', () => {
    const file = path.join(__dirname, '..', 'skills', 'fankeel-design', 'SKILL.md');
    assert.match(fs.readFileSync(file, 'utf8'), /--saas/);
});
