'use strict';
// Station real text is never set under 11px; glyph and unit-suffix rules are exempt.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const DIR = path.join(__dirname, '..', 'assets', 'station');
const lastCompound = (s) => s.trim().split(/\s*[\s>+~]\s*/).pop();
const ALLOW = [
    { test: (s) => /::(after|before)\s*$/.test(s), reason: 'pseudo-element glyph (e.g. the ▶ marker)' },
    { test: (s) => /^[\w-]*\.caret$/.test(lastCompound(s)), reason: 'caret glyph' },
    { test: (s) => /^[\w-]*\.u$/.test(lastCompound(s)), reason: 'unit suffix beside a reading' },
];

test('no station css rule sets real text under 11px', () => {
    const bad = [];
    for (const f of fs.readdirSync(DIR).filter((n) => n.endsWith('.css'))) {
        const css = fs.readFileSync(path.join(DIR, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
            const size = /(?:^|[;\s])font-size:\s*(\d+(?:\.\d+)?)px/.exec(m[2])
                || /(?:^|[;\s])font:\s*(?:[^;]*?\s)?(\d+(?:\.\d+)?)px(?=[\s/;]|$)/.exec(m[2]);
            if (!size || parseFloat(size[1]) >= 11) continue;
            const sels = m[1].split(',').map((s) => s.trim());
            if (sels.every((s) => ALLOW.some((a) => a.test(s)))) continue;
            bad.push(`${f}: ${m[1].trim()} ${size[1]}px`);
        }
    }
    assert.deepEqual(bad, []);
});
