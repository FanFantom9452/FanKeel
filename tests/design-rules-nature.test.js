'use strict';
// skills/fankeel-design/rules/universal.md, landing.md, app.md: the rules
// loaded by project nature (docs/90-agent/plans/2026-11-10-design-rules-by-nature-design.md).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RULES = path.join(__dirname, '..', 'skills', 'fankeel-design', 'rules');
const read = (m) => fs.readFileSync(path.join(RULES, m + '.md'), 'utf8');
const bullets = (text) => text.split('\n').filter((l) => l.startsWith('- '));
const half = (text, name) => text.split('## ' + name + '\n')[1].split(/\n## /)[0];

test('each module says when it loads, that older modules win, and has Draw and Review', () => {
    for (const [m, min] of [['universal', [16, 10]], ['landing', [12, 8]], ['app', [14, 8]]]) {
        const text = read(m);
        assert.match(text, new RegExp('Loaded by a mockup when `scripts/design-traits.js` returns `' + m + '`'), m);
        assert.match(text, /the older module wins/, m);
        assert.ok(bullets(half(text, 'Draw')).length >= min[0], m + ' Draw');
        assert.ok(bullets(half(text, 'Review')).length >= min[1], m + ' Review');
    }
});

test('universal carries the shared topics, each from a TikTok account', () => {
    const text = read('universal');
    for (const re of [/scale of 4 and 8/, /outer radius minus/, /one solid primary button/, /verb and its object/, /five states/, /skeleton/, /Undo/, /names the thing being deleted/, /#121212/, /icon set/]) assert.match(text, re);
    for (const b of bullets(text)) assert.match(b, /\[(ux-snacks|ux-dose|uxerflow)\]\s*$/, b);
});

test('landing hands pricing order to screen-jobs and keeps one motion moment', () => {
    const text = read('landing');
    assert.match(text, /rules\/screen-jobs\.md/);
    for (const re of [/real product/, /before the sign-up form/, /recommended/, /one signature moment/]) assert.match(text, re);
});

test('app defers touch mechanics to mobile-web and carries native conventions', () => {
    const text = read('app');
    assert.match(text, /rules\/mobile-web\.md/);
    assert.match(text, /^### Native conventions$/m);
    for (const re of [/44pt/, /48dp/, /system back/, /Not now/, /one question per screen/]) assert.match(text, re);
    assert.match(half(text, 'Review'), /native or like a ported web page/);
});
