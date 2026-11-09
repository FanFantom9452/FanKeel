'use strict';
// skills/fankeel-design/rules/saas.md: rules for a SaaS product's screens.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const FILE = path.join(__dirname, '..', 'skills', 'fankeel-design', 'rules', 'saas.md');
const COVERED = [/sortable/, /filter/i, /bulk/i, /column/i, /step/i, /valid/i, /password/i, /recovery/i, /expir/i, /invoice/i, /seat/i, /cancel/i, /danger/i, /sidebar/i, /breadcrumb/i, /search/i, /palette/i, /notification/i, /toast|success message/i, /dark/i, /density/i, /600/, /rows-per-page/, /URL/, /factor/i, /sign-in/, /sign-up/, /billing/i];
const DRAW_ONLY = [/top bar/, /plan change/];

test('saas has Draw and Review, every rule tagged', () => {
    const text = fs.readFileSync(FILE, 'utf8');
    assert.match(text, /^## Draw$/m);
    assert.match(text, /^## Review$/m);
    const bullets = text.split('\n').filter((l) => l.startsWith('- '));
    assert.equal(bullets.length, 168);
    for (const b of bullets) assert.match(b, /\[[a-z0-9-]+\]\s*$/, 'untagged: ' + b);
});

test('every covered topic appears in both Draw and Review', () => {
    const [draw, review] = fs.readFileSync(FILE, 'utf8').split(/^## Review$/m);
    for (const re of COVERED) {
        assert.match(draw, re, 'Draw lacks ' + re);
        assert.match(review, re, 'Review lacks ' + re);
    }
    for (const re of DRAW_ONLY) assert.match(draw, re, 'Draw lacks ' + re);
});

test('saas says the sidebar rules win over the five-item cap', () => {
    const text = fs.readFileSync(FILE, 'utf8');
    assert.match(text, /five-item cap applies to horizontal bars/);
    assert.doesNotMatch(text, /five or more items/);
    assert.match(text, /five items or fewer/);
});

test('saas media-query edges are scoped to width, heights have their own edges', () => {
    const text = fs.readFileSync(FILE, 'utf8');
    const l = text.split('\n').find((x) => /^- Do all .*media queries/.test(x));
    assert.match(l, /width media queries/);
    assert.match(l, /480/);
    assert.match(l, /900/);
    assert.doesNotMatch(text, /Do all media queries/);
});

test('saas compact nav keeps four items plus a labelled More sheet, in Draw and Review', () => {
    const ls = fs.readFileSync(FILE, 'utf8').split('\n').filter((x) => x.startsWith('- '));
    const draw = ls.find((x) => /`compact` is the single-column/.test(x));
    assert.match(draw, /More/);
    assert.match(draw, /four/);
    assert.match(ls.find((x) => /more than 5 items/.test(x)), /More/);
});
