'use strict';
// token-composition design §5: the five token-kind colours, re-stepped so the
// five pass the dataviz validator in both themes, at the three places
// station.css sets them — light (:root), dark by the system's preference, and
// dark by the theme switch. station.js's KIND_COLOR names the variables only.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'station.css'), 'utf8');
const LIGHT = { 't-in': '#116bb5', 't-out': '#cf6139', 't-cr': '#118e7d', 't-cw1h': '#66339c', 't-cw': '#b570af' };
const DARK = { 't-in': '#4495ea', 't-out': '#dd6d45', 't-cr': '#1ea381', 't-cw1h': '#6e53c5', 't-cw': '#b576c3' };
// The body of the first rule opening with `head`, up to its first `}`.
function block(head) {
    const at = css.indexOf(head);
    assert.ok(at >= 0, head);
    return css.slice(at + head.length, css.indexOf('}', at));
}
const value = (body, name) => (new RegExp('--' + name + ':(#[0-9a-f]{6})').exec(body) || [])[1];

test('the light theme sets the five new kind colours', () => {
    const body = block(':root{');
    for (const [k, v] of Object.entries(LIGHT)) assert.equal(value(body, k), v, k);
});

test('the system-dark block and the theme-switch dark block both set the five new dark colours', () => {
    for (const head of ['@media(prefers-color-scheme:dark){:root:not([data-theme=light]){', ':root[data-theme=dark]{']) {
        const body = block(head);
        for (const [k, v] of Object.entries(DARK)) assert.equal(value(body, k), v, head + ' ' + k);
    }
});

test('no old kind colour is left in station.css', () => {
    for (const old of ['#246099', '#5e8dbe', '#2f5f92', '#9bbbdd', '#8bbcef', '#5b90c7', '#3b74ad', '#32669a']) assert.ok(!css.includes(old), old);
});
