'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const CSS = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'station.css'), 'utf8');

test('the keel header styles the page title, the serve icon and hides the language codes', () => {
    assert.match(CSS, /:root\[data-style=keel\] \.mast \.ptitle\{/);
    assert.match(CSS, /:root\[data-style=keel\] :is\(\.srv,#servedown\) \.dot\{/);
    assert.match(CSS, /:root\[data-style=keel\] :is\(\.srv\.down,#servedown\)\{color:var\(--down\)\}/);
    // #servedown is index.html's own pill with no .srv class: it must still be the square in the right group.
    assert.match(CSS, /:root\[data-style=keel\] :is\(\.srv,#servedown\)\{[^}]*order:3/);
    // Language and theme are one frame: the theme half has no left edge, so the language ring's right side is the one hairline between.
    assert.match(CSS, /:root\[data-style=keel\] header\.mast \.langsw\{border-radius:8px 0 0 8px\}/);
    assert.match(CSS, /:root\[data-style=keel\] header\.mast \.appear\{margin-left:-8px;[^}]*box-shadow:inset 0 1px 0 var\(--rule\),inset -1px 0 0 var\(--rule\),inset 0 -1px 0 var\(--rule\)\}/);
    assert.match(CSS, /:root\[data-style=keel\] \.langpop [^{]*i\{display:none\}/);
});

test('at phone width the keel mast hides the wordmark so the page title keeps its room', () => {
    assert.match(CSS, /@media \(max-width:480px\)\{\s*:root\[data-style=keel\] \.mast \.brand b\{display:none\}/);
});

test('at 305px the page title gets its own row and the language/theme frames close', () => {
    assert.match(CSS, /@media \(max-width:480px\)\{[^@]*:root\[data-style=keel\] \.mast \.crumbs\{order:7;flex:1 1 100%\}/);
    assert.match(CSS, /@media \(max-width:599px\)\{[^@]*header\.mast \.appear\{[^}]*border-radius:8px/);
    assert.match(CSS, /@media \(max-width:599px\)\{[^@]*header\.mast \.langsw\{border-radius:8px\}/);
});
