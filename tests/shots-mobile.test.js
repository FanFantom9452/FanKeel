'use strict';
// design-entry-gate §6 (docs/90-agent/plans/2026-11-19-design-entry-gate-design.md):
// mobileDeclared(root) reads <root>/.fankeel/render.json and returns the
// narrowest page width that is 480 or less, or null. It is the width the
// phone question offers, never the answer to it: Trovara's 412 twin is a
// check build runs, not a phone layout the user asked for.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { mobileDeclared } = require('../lib/shots.js');

const conf = (pages) => JSON.stringify({ pages, roles: [{ name: 'guest' }] });
const page = (name, extra) => Object.assign({ name, url: 'http://127.0.0.1:9/' + name }, extra);

function root(text) {
    const dir = tmp('shots-mobile-');
    if (text !== undefined) {
        fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
        fs.writeFileSync(path.join(dir, '.fankeel', 'render.json'), text);
    }
    return dir;
}

test('a wide page plus a 412 twin gives 412, a number and not a yes', () => {
    const got = mobileDeclared(root(conf([page('home', { viewport: '1600,1000' }), page('home-412', { viewport: '412,900' })])));
    assert.equal(got, 412);
    assert.equal(typeof got, 'number');
});

test('the narrowest of several narrow pages wins, and 480 itself counts', () => {
    assert.equal(mobileDeclared(root(conf([page('a', { viewport: '480,900' }), page('b', { viewport: '390,844' }), page('c', { viewport: '412,900' })]))), 390);
    assert.equal(mobileDeclared(root(conf([page('edge', { viewport: '480,900' })]))), 480);
});

test('no viewport, or only wider ones, gives null', () => {
    assert.equal(mobileDeclared(root(conf([page('home')]))), null);
    assert.equal(mobileDeclared(root(conf([page('narrow-desktop', { viewport: '481,900' }), page('wide', { viewport: '1600,1000' })]))), null);
    assert.equal(mobileDeclared(root(conf([page('themed', { theme: 'light' })]))), null);
});

test('no render.json, or an empty, broken or invalid one, gives null and does not throw', () => {
    assert.equal(mobileDeclared(root()), null);
    for (const bad of ['', 'not json', '{}', conf([page('x', { viewport: 'wide' })])]) {
        assert.equal(mobileDeclared(root(bad)), null, JSON.stringify(bad));
    }
    assert.equal(mobileDeclared(undefined), null);
});
