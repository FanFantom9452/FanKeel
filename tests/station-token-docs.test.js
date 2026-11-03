'use strict';
// token-composition design: the station reference says where 按 token 數 vs
// 按 USD, 每輪成本, the dispatch bar and the account names come from.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const md = fs.readFileSync(path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'station.md'), 'utf8');

test('the session page section names turn-cost, its data and the dispatch bar', () => {
    const at = md.indexOf('### The session page');
    const end = md.indexOf('\n### ', at + 5);
    const part = md.slice(at, end);
    for (const s of ['`turn-cost`', '`points[].usd`', '`compacts`', '`.sv-disp`', 'VERSION 12']) assert.ok(part.includes(s), s);
});

test('花費\'s 總覽 paragraph names token-vs-usd, its source and station.accounts', () => {
    for (const s of ['`token-vs-usd`', '`days` rows', '`station.accounts`', '`scope=machine`', '`tokenUsd`']) assert.ok(md.includes(s), s);
});
