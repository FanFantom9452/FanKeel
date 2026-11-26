'use strict';

// ask-6 (docs/90-agent/todo/ask-6.md; judgement
// 2026-11-25-orca-parallel-agents.md:159, :210): the judgements one session
// files for one task get one comparison page — a card per judgement with its
// question, its pick: verbatim, its plain words and whether it asks a person —
// each linking its own page.
const test = require('node:test');
const assert = require('node:assert/strict');
const { cardOf, batchPageOf } = require('../lib/judgepage.js');

const ENT = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&amp;': '&' };
const unesc = (s) => s.replace(/&lt;|&gt;|&quot;|&#39;|&amp;/g, (e) => ENT[e]);
const cardsIn = (html) => (html.match(/data-block="card"/g) || []).length;
const picksIn = (html) => [...html.matchAll(/data-pick="([^"]*)"/g)].map((m) => unesc(m[1]));
const RECORD = '---\njudged: 2026-11-26T01:00:00.000Z\nagent: fankeel-judge\nsession: s\n---\n\n# Is a worth it?\n\n## Question\n\npick: quoted in the brief\n\n## Answer\n\npick: take a & keep <b>\nwhy: x\n\n## 白話\n\n選 a。\n\n第二段。\n';

test('cardOf reads the pick after ## Answer verbatim, the first plain paragraph and the ask-human count', () => {
    const c = cardOf(RECORD, '../2026-11-26-a.html');
    assert.equal(c.question, 'Is a worth it?');
    assert.equal(c.pick, 'take a & keep <b>');
    assert.equal(c.plain, '選 a。');
    assert.equal(c.human, 0);
    assert.equal(c.href, '../2026-11-26-a.html');
});

test('cardOf with no 白話 leaves plain empty', () => {
    const c = cardOf(RECORD.replace(/## 白話[\s\S]*$/, ''), '../x.html');
    assert.equal(c.plain, '');
    assert.equal(c.pick, 'take a & keep <b>');
});

test('batchPageOf draws one card per judgement, each pick escaped and equal once unescaped, each linking its page', () => {
    const cards = [cardOf(RECORD, '../a.html'), cardOf(RECORD.replace('take a & keep <b>', 'no b'), '../b.html')];
    const html = batchPageOf(cards, { title: '這批判決' });
    assert.equal(cardsIn(html), 2);
    assert.deepEqual(picksIn(html), ['take a & keep <b>', 'no b']);
    assert.match(html, /<a href="\.\.\/a\.html">Is a worth it\?<\/a>/);
    assert.match(html, /<a href="\.\.\/b\.html">/);
    assert.match(html, /<title>這批判決<\/title>/);
    assert.doesNotMatch(html, /<script|<link |src="http/);
});
