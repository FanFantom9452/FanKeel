'use strict';
// design-9: the @ux_snacks UI guide lives in the repo at one fixed path, indexed, with its ten leading principles.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const PAGE = path.join(ROOT, 'docs', '90-agent', 'reference', 'ui-guide.md');

test('ui-guide: frontmatter names its status, date and sources', () => {
    const text = fs.readFileSync(PAGE, 'utf8');
    assert.match(text, /^---\nstatus: current\nlast_verified: \d{4}-\d{2}-\d{2}\nsource_of_truth: [^\n]*station-ui\/src\/components\/Mobile\.tsx/);
});

test('ui-guide: the ten leading principles are numbered 1 to 10', () => {
    const text = fs.readFileSync(PAGE, 'utf8');
    assert.match(text, /^## 最常出現的 10 條原則$/m);
    for (let n = 1; n <= 10; n++) assert.match(text, new RegExp('^' + n + '\\. \\*\\*', 'm'), 'principle ' + n);
});

test('ui-guide: docs/README.md indexes it', () => {
    const readme = fs.readFileSync(path.join(ROOT, 'docs', 'README.md'), 'utf8');
    assert.match(readme, /\]\(90-agent\/reference\/ui-guide\.md\)/);
});
