'use strict';
// test-21: the 細節 button on the phone's gate card, as a tap drives it; and the fixture has an option long enough to show it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { boot, target, settle } = require('./mobile-dom.js');

const NOW = Date.now();
const HOME = { host: 'h', at: NOW, gates: [], tasks: [], done: [] };

test('a tap opens the option detail and says so; a second tap closes it', async () => {
    const rest = { hidden: true };
    const page = boot('#/', { home: HOME, one: {}, elements: { 'gc-d0-0': rest } });
    await settle();
    const el = target({ 'data-act': 'dt', 'data-dt': 'gc-d0-0', 'aria-expanded': 'false' });
    page.fire('click', { target: el });
    assert.equal(el.attrs['aria-expanded'], 'true');
    assert.equal(rest.hidden, false);
    page.fire('click', { target: el });
    assert.equal(el.attrs['aria-expanded'], 'false');
    assert.equal(rest.hidden, true);
});

test('the shooting fixture holds an option whose folded rest passes 60 characters', () => {
    const src = fs.readFileSync(path.join(__dirname, 'fixtures', 'mobile-station.js'), 'utf8');
    const longest = [...src.matchAll(/description: '([^']*)'/g)].map((m) => {
        const i = m[1].search(/[；。]/);
        return i < 0 ? 0 : Array.from(m[1].slice(i + 1).trim()).length;
    }).sort((a, b) => b - a)[0] || 0;
    assert.ok(longest > 60, 'longest folded rest is ' + longest);
});
