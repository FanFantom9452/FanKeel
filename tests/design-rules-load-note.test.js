'use strict';
// design-15: saas.md and app.md say what loads when --nature landing is given without operate.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RULES = path.join(__dirname, '..', 'skills', 'fankeel-design', 'rules');

for (const name of ['saas', 'app']) {
  test(name + '.md names the --nature landing --saas case', () => {
    const text = fs.readFileSync(path.join(RULES, name + '.md'), 'utf8');
    assert.match(text, /--nature landing --saas/);
    if (name === 'app') assert.match(text, /does not load it/);
    else assert.match(text, /without `operate`/);
  });
}
