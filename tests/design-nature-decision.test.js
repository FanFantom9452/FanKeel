'use strict';
// docs/03-decisions/2026-11-10-design-rules-by-nature.md and its pointers.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');

test('the decision names the modules and nature:, and the 11-09 page points to it', () => {
    const page = read('docs/03-decisions/2026-11-10-design-rules-by-nature.md');
    assert.match(page, /^status: decision$/m);
    for (const re of [/universal\.md/, /landing\.md/, /app\.md/, /`nature:`/, /Native conventions/]) assert.match(page, re);
    assert.match(read('docs/03-decisions/2026-11-09-saas-webapp-design-rules.md'), /2026-11-10-design-rules-by-nature\.md/);
    assert.match(read('docs/03-decisions/2026-11-09-saas-webapp-design-rules.md'), /不做（11-10 起以畫圖規則收進 app\.md）/);
    assert.match(read('docs/README.md'), /03-decisions\/2026-11-10-design-rules-by-nature\.md/);
});
