'use strict';
// The cross-machine move manual names every kind of state's way across and
// quotes the one command that exists.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');

test('migrate.md has front matter and the three ways across', () => {
    const doc = read('docs/01-guide/migrate.md');
    assert.match(doc, /^status: current$/m);
    assert.match(doc, /^last_verified: \d{4}-\d{2}-\d{2}$/m);
    assert.match(doc, /^## 靠 git$/m);
    assert.match(doc, /^## 靠 ZIP$/m);
    assert.match(doc, /^## 在新機重建$/m);
    assert.match(doc, /^## 絕不可搬$/m);
    assert.match(doc, /^## 搬完仍要手動做$/m);
});

test('migrate.md names the never-copy files and the plan command', () => {
    const doc = read('docs/01-guide/migrate.md');
    for (const name of ['remote.json', 'peers.json', '.credentials.json', 'serve.json', 'sensitive.txt']) {
        assert.ok(doc.includes('`' + name + '`'), name);
    }
    assert.ok(doc.includes('node <plugin>/scripts/migrate.js plan --root <r> [--config-dir <c>]'));
    assert.ok(doc.includes('2.1.223'));
});

test('docs/README.md indexes migrate.md', () => {
    assert.match(read('docs/README.md'), /\]\(01-guide\/migrate\.md\)/);
});
