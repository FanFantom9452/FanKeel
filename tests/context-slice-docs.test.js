'use strict';
// The pages that describe context.md say what slice() does, and which stages
// run their stage agent on opus
// (docs/90-agent/plans/2026-11-12-survey-module-miss-design.md §3, §5).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const flat = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8').replace(/\s+/g, ' ');

test('subagents.md describes the stamp, slice() and every stage cap, and survey on opus twice', () => {
    const s = flat('docs/90-agent/reference/subagents.md');
    assert.match(s, /- <fact> — <path:line> @ <sha> \[<stage>\]/);
    assert.match(s, /`slice\(entries, \{ stage, paths \}\)` in `lib\/facts\.js`/);
    assert.match(s, /survey 2,000, design 2,000, plan 1,200, build 600, verify 800, audit 600, land 200/);
    assert.equal((s.match(/`model: opus` for `survey`, `design` and `plan`/g) || []).length, 2);
});

test('the design guide\'s fact row names the stage stamp', () => {
    assert.match(flat('docs/01-guide/design.md'), /\| 4\. 記事實 \| `context\.js add` 記下事實與 `path:line`、commit，行尾自動蓋上當下的站名/);
});
