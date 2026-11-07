'use strict';

// design-10: the desktop station draws a loading shape, not a line of text.
// skel() is the one place that writes it; every class it emits has a rule in
// session-talk.css; the 對話 tab's first-page wait is a skeleton whose
// screen-reader label is still the old sentence.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// session-talk.js reads its escape helper from window.FK_KIT; node has no window.
global.window = { FK_KIT: { esc: String, icon: () => '', tokens: String } };
const M = require('../assets/station/session-talk.js');
const CSS = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'session-talk.css'), 'utf8');

test('skel(): a status region with the label hidden from sight and bars hidden from readers', () => {
    for (const kind of ['talk', 'detail', 'inline']) {
        const h = M.skel('讀取中…', kind);
        assert.match(h, /role="status" aria-busy="true"/, kind);
        assert.ok(h.includes('<span class="skl-vh">讀取中…</span>'), kind);
        assert.match(h, /<span class="skl-b [^"]*" aria-hidden="true"><\/span>/, kind);
        assert.doesNotMatch(h, /<p[ >]/, kind + ': no <p> around block bars');
    }
    assert.match(M.skel('x', 'talk'), /skl-turn skl-user/);
    assert.match(M.skel('x', 'talk'), /skl-turn skl-claude/);
    assert.match(M.skel('x', 'detail'), /skl-card/);
    assert.match(M.skel('x', 'inline'), /^<span class="skl skl-in"/);
});

test('every class skel() emits has a rule in session-talk.css', () => {
    const seen = new Set();
    for (const kind of ['talk', 'detail', 'inline']) {
        for (const m of M.skel('x', kind).matchAll(/class="([^"]+)"/g)) m[1].split(/\s+/).forEach((c) => seen.add(c));
    }
    assert.ok(seen.size >= 10, [...seen].join(' '));
    for (const c of seen) assert.ok(CSS.includes('.' + c), c + ' has no rule');
    assert.match(CSS, /@keyframes skl\{/);
    assert.match(CSS, /prefers-reduced-motion:reduce\)\{[^}]*\.skl-b\{animation:none\}/);
});

test('the 對話 tab before its first page is a talk skeleton that still says 讀取中…', () => {
    for (const held of [undefined, { turns: [], total: null, state: 'loading' }]) {
        const h = M.html('abc', held, {});
        assert.match(h, /class="skl"/);
        assert.match(h, /skl-turn skl-user/);
        assert.ok(h.includes('讀取中…'), 'label kept for readers');
        assert.doesNotMatch(h, /<p class="tally">讀取中…<\/p>/);
    }
});

test('a page already held keeps its inline 讀取中… tail, not a skeleton', () => {
    const h = M.html('abc', { total: 9, state: 'loading', counts: {}, turns: [{ kind: 'user', at: '2026-10-01T10:00:00.000Z', text: 'q' }] }, {});
    assert.ok(h.includes('<span>讀取中…</span>'));
});

test('a skeleton inside an open stage row spans the bar columns, not the dot column', () => {
    // .rd-b is a five-column grid; a bare .skl lands in column 1 (14px) and its
    // cards collapse to narrow boxes. It takes the span .rd-ch takes.
    assert.match(CSS, /\.rd-b>\.skl\{grid-column:3\/5\}/);
});
