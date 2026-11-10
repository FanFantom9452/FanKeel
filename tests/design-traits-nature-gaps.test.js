'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { traits } = require('../lib/designtraits.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'design-traits.js');

test('nature: SaaS is read like nature: saas', () => {
    const dir = tmp('traits-case-');
    fs.mkdirSync(path.join(dir, 'docs'));
    fs.writeFileSync(path.join(dir, 'docs', 'users.md'), '# users\n\nnature: SaaS\n');
    assert.ok(traits(dir, {}).some((t) => t.name === 'saas'));
});

test('--nature followed by another flag is an error', () => {
    const r = spawnSync(process.execPath, [SCRIPT, '--nature', '--saas'], { encoding: 'utf8' });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /--nature needs a value\./);
});
