'use strict';
// NOTICE.md carries the licences of the icons fankeel copied
// (docs/90-agent/judgements/2026-11-10-homelab-diagram-polish-rejudge.md, task 1).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const NOTICE = path.join(ROOT, 'NOTICE.md');

// vendor/ is skipped: every file there ships beside its own licence file.
function walk(dir, out) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) { if (e.name !== 'vendor') walk(p, out); }
        else if (/\.(js|css|html)$/.test(e.name)) out.push(p);
    }
    return out;
}

test('NOTICE.md carries Lucide\'s ISC notice and the Feather MIT notice whole', () => {
    const text = fs.readFileSync(NOTICE, 'utf8');
    assert.match(text, /Copyright \(c\) 2026 Lucide Icons and Contributors/);
    assert.match(text, /provided that the above\s+copyright notice and this permission notice appear in all copies\./);
    assert.match(text, /Copyright \(c\) 2013-present Cole Bemis/);
    assert.match(text, /The above copyright notice and this permission notice shall be included in all\s+copies or substantial portions of the Software\./);
});

test('every file that says it holds Lucide icons is named in NOTICE.md', () => {
    const text = fs.readFileSync(NOTICE, 'utf8');
    const files = [...walk(path.join(ROOT, 'lib'), []), ...walk(path.join(ROOT, 'assets'), [])]
        .filter((f) => /Lucide/.test(fs.readFileSync(f, 'utf8')))
        .map((f) => path.relative(ROOT, f).split(path.sep).join('/'));
    assert.ok(files.includes('lib/board-look.js'), 'board-look.js names its source');
    for (const f of files) assert.ok(text.includes('`' + f + '`'), f + ' is not in NOTICE.md');
});
