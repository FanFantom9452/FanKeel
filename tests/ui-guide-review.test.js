'use strict';
// design-9: every one of the ten leading rules has a recorded verdict for the phone page and the desktop station.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PAGE = path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'ui-guide.md');
const END = /(已修正|不適用（[^）]+）|未修正，轉 [a-z]+-\d+)\s*$/;

test('ui-guide review: ten rows, each cell ends in a verdict', () => {
    const text = fs.readFileSync(PAGE, 'utf8');
    const at = text.indexOf('\n## 審查結果');
    assert.ok(at >= 0, 'no 審查結果 section');
    const rows = text.slice(at).split('\n').filter(l => /^\| (\d+) \|/.test(l));
    assert.deepEqual(rows.map(l => Number(/^\| (\d+) \|/.exec(l)[1])), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    for (const row of rows) {
        const cells = row.split('|').slice(1, -1).map(c => c.trim());
        assert.equal(cells.length, 4, row);
        assert.match(cells[2], END, 'phone: ' + row);
        assert.match(cells[3], END, 'desktop: ' + row);
    }
});
