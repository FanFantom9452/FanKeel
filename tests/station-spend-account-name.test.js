'use strict';
// design §3 / F3: an account nobody named reads `週<wd> <hm> 重置的帳號`. accountsOf itself is checked by
// station-ui/src/lib/spend.test.ts (vitest); this checks the source dropped the old name and that the
// committed bundle the station serves it from was rebuilt after it. Since the redesign the Spend page is
// the 回顧 page's spend tab (Review.tsx → SpendTab), which src/lazy/review.tsx puts in review.js, not app.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

test('spend.ts names an unnamed account by the weekday and time it resets', () => {
    const src = read('station-ui/src/lib/spend.ts');
    assert.ok(src.includes('`週${WD[a.wd] ?? a.wd} ${a.hm} 重置的帳號`'), 'the unnamed-account template is in spend.ts');
    assert.ok(!src.includes("a.hm + ' 帳號'"), 'the old `HH:MM 帳號` name is gone');
    assert.ok(src.includes("name: '未知帳號', fallback: '未知帳號'"), '未知帳號 is unchanged');
});

test('the committed station bundle carries the new name, not the old one', () => {
    const js = read('assets/station-v2/review.js');
    assert.match(js, /\.hm\} 重置的帳號`/, 'rebuild with: npm --prefix station-ui run build');
    assert.doesNotMatch(js, /\.hm\+` 帳號`/, 'review.js still names an account `HH:MM 帳號`; rebuild it');
});
