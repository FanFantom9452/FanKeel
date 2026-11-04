'use strict';
// Station real text is never set under 11px; glyph and unit-suffix rules are exempt.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const DIR = path.join(__dirname, '..', 'assets', 'station');
const lastCompound = (s) => s.trim().split(/\s*[\s>+~]\s*/).pop();
// A ::before/::after rule is a glyph only while its content string holds no letter or digit.
const pseudoText = (body) => {
    const c = /(?:^|[;\s])content:\s*("[^"]*"|'[^']*'|(?:attr|counters?)\()/.exec(body);
    return !!c && (/^(?:attr|counters?)\(/.test(c[1]) || /[\p{L}\p{N}]/u.test(c[1]));
};
const ALLOW = [
    { test: (s, body) => /::(after|before)\s*$/.test(s) && !pseudoText(body), reason: 'pseudo-element glyph (e.g. the ▶ marker)' },
    { test: (s) => /^[\w-]*\.caret$/.test(lastCompound(s)), reason: 'caret glyph' },
    { test: (s) => /^[\w-]*\.u$/.test(lastCompound(s)), reason: 'unit suffix beside a reading' },
];

function underFloor(css, label) {
    const bad = [];
    css = css.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        const size = /(?:^|[;\s])font-size:\s*(\d+(?:\.\d+)?)px/.exec(m[2])
            || /(?:^|[;\s])font:\s*(?:[^;]*?\s)?(\d+(?:\.\d+)?)px(?=[\s/;]|$)/.exec(m[2]);
        if (!size || parseFloat(size[1]) >= 11) continue;
        const sels = m[1].split(',').map((x) => x.trim());
        if (sels.every((x) => ALLOW.some((a) => a.test(x, m[2])))) continue;
        bad.push(`${label}: ${m[1].trim()} ${size[1]}px`);
    }
    return bad;
}

test('no station css rule sets real text under 11px', () => {
    const bad = [];
    for (const f of fs.readdirSync(DIR).filter((n) => n.endsWith('.css'))) {
        bad.push(...underFloor(fs.readFileSync(path.join(DIR, f), 'utf8'), f));
    }
    assert.deepEqual(bad, []);
});

test('floor exemption holds only for glyph and unit rules', () => {
    assert.equal(underFloor('a::before{content:"Beta";font-size:9px}', 'x').length, 1);
    assert.equal(underFloor('a::before{content:"▶";font-size:9px}', 'x').length, 0);
    assert.equal(underFloor('a::after{font-size:9px}', 'x').length, 0);
    assert.equal(underFloor('.u{font-size:9px}', 'x').length, 0);
});

test('floor exemption does not cover content:attr() or counter() text', () => {
    assert.equal(underFloor('.x::before{content:attr(data-x);font-size:10px}', 'x').length, 1);
    assert.equal(underFloor('.x::after{content:counter(n);font-size:10px}', 'x').length, 1);
    assert.equal(underFloor('.x::after{content:counters(n, ".");font-size:10px}', 'x').length, 1);
    assert.equal(underFloor('.x::before{content:"▶";font-size:10px}', 'x').length, 0);
});
