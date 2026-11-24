'use strict';
// docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md §6 (audit-14): the
// audit skill's residue section says residue.js also deletes, and links the
// guide page that documents both flags.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const AUDIT = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-audit', 'SKILL.md'), 'utf8');

test('the residue section names --sweep, --dry-run and scanners.md', () => {
    const at = AUDIT.indexOf('\n### The one that is not about documents');
    const next = AUDIT.indexOf('\n### An environment nothing can rebuild or run');
    assert.ok(at > 0 && next > at, 'residue section not found');
    const sec = AUDIT.slice(at, next);
    assert.match(sec, /`--sweep` deletes/);
    assert.match(sec, /`--dry-run` only lists/);
    assert.match(sec, /land runs it/);
    assert.match(sec, /\]\(\.\.\/\.\.\/docs\/01-guide\/scanners\.md\)/);
    assert.ok(fs.existsSync(path.join(ROOT, 'docs', '01-guide', 'scanners.md')), 'link target missing');
});
