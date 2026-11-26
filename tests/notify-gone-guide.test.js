'use strict';
// notify-1: the user guide no longer tells anyone to set up ntfy. notify-3 (2026-11-26
// patrol §5): profile.md says what notify.push sends, through whom, and where its keys live.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (page) => fs.readFileSync(path.join(__dirname, '..', 'docs', '01-guide', page), 'utf8');

for (const page of ['station.md', 'tailscale-setup.md', 'what-runs.md']) {
    test('docs/01-guide/' + page + ' names no ntfy and no notify.* key', () => {
        assert.doesNotMatch(read(page), /ntfy|notify\.(server|topic|gate|stage|end)/i);
    });
}

test('docs/01-guide/profile.md explains notify.push and no longer calls every notify.* key gone', () => {
    const text = read('profile.md');
    assert.ok(text.includes('| `notify.push` |'), 'no table row');
    assert.match(text, /`notify\.push` 是 2026-11-26/);
    assert.match(text, /只有那一題的題目/);
    assert.match(text, /Apple/);
    assert.match(text, /RFC 8291/);
    assert.match(text, /`fankeel\/push\.json`/);
    assert.match(text, /profile set notify\.push on --default/);
    assert.doesNotMatch(text, /舊的 `notify\.\*` 鍵/);
});
