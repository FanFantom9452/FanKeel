'use strict';
// design 2026-11-08-gate-board-design §1, §2: the gate page splits a stem into a small meta row and
// the decision heading (an old stem with no decision falls back to the task title), and a
// description into its consequence and the rest, which folds behind 細節 past 60 characters.
const test = require('node:test');
const assert = require('node:assert/strict');
const { page, stringsLeft } = require('./station-module.js');

const boot = () => page(['gate-frame.js'], { sessions: [] }).M['gate-frame.js'];
const plain = (o) => JSON.parse(JSON.stringify(o));

test('the stem splits where the session\'s task title ends', () => {
    assert.deepEqual(plain(boot().stemParts('Audit -> Land | fankeel : 教授 11-01 功能，修完再進 Land？', '教授 11-01 功能')),
        { from: 'Audit', to: 'Land', project: 'fankeel', task: '教授 11-01 功能', decision: '修完再進 Land？' });
    assert.equal(boot().stemParts('Survey -> Plan | fankeel : TODO 全表盤點 — 47 條已逐條看過，要進 Plan 嗎？', 'TODO 全表盤點').decision,
        '47 條已逐條看過，要進 Plan 嗎？');
});

test('without the task title the first ， ends the task; an old stem has no decision', () => {
    const G = boot();
    assert.deepEqual(plain(G.stemParts('Plan -> Build | fankeel : 盤點，進 build？', '')),
        { from: 'Plan', to: 'Build', project: 'fankeel', task: '盤點', decision: '進 build？' });
    assert.equal(G.stemParts('Plan -> Build | fankeel : 盤點', '盤點').decision, '');
    assert.equal(G.stemParts('Plan -> Build | fankeel : 盤點二期，進 build？', '盤點').task, '盤點二期', 'a title that only prefixes a longer word does not split it');
    assert.deepEqual(plain(G.stemParts('Go to build?', 'x')), { from: '', to: '', project: '', task: '', decision: 'Go to build?' });
});

test('stemHtml puts the move, project and task in the meta row and the decision in the heading', () => {
    const G = boot();
    const html = G.stemHtml(G.stemParts('Audit -> Land | fankeel : 教授，修完再進？', '教授'), 'gq-q');
    assert.ok(html.startsWith('<div class="gs-stem" data-block="gate-stem"><p class="gt-meta gs-meta">'));
    assert.match(html, />Audit<\/span><span class="gs-arw" aria-label="到">→<\/span><span class="gt-st"[^>]*>Land<\/span>/);
    assert.match(html, /<span>fankeel<\/span><span class="sep" aria-hidden="true">·<\/span><span class="gs-tt">教授<\/span><\/p>/);
    assert.ok(html.endsWith('<h2 class="gt-q" id="gq-q">修完再進？</h2></div>'));
    assert.match(G.stemHtml(G.stemParts('Plan -> Build | fankeel : 盤點', '盤點'), 'q', 'h3'), /<h3 class="gt-q" id="q">盤點<\/h3>/);
    assert.ok(!G.stemHtml(G.stemParts('Plan -> Build | fankeel : 盤點', '盤點'), 'q').includes('gs-tt'));
    assert.equal(G.stemHtml(G.stemParts('Go to build?', ''), 'q'), '<div class="gs-stem" data-block="gate-stem"><h2 class="gt-q" id="q">Go to build?</h2></div>');
});

test('a description splits at the first ；or 。, and only a rest past 60 characters folds', () => {
    const G = boot();
    assert.deepEqual(plain(G.descParts('先修 10 處；清單見報告。')), { lead: '先修 10 處', rest: '清單見報告。', fold: false });
    assert.deepEqual(plain(G.descParts('Approve the plan.')), { lead: 'Approve the plan.', rest: '', fold: false });
    assert.deepEqual(plain(G.descParts('批准計畫。之後進 build；再驗。')), { lead: '批准計畫', rest: '之後進 build；再驗。', fold: false });
    assert.equal(G.descParts('後果；' + '字'.repeat(61)).fold, true);
    assert.equal(G.descParts('後果；' + '字'.repeat(60)).fold, false);
});

test('descHtml: the lead at body ink, the rest folded behind 細節 until opened', () => {
    const G = boot();
    assert.equal(G.descHtml('', 'd', false), '');
    assert.equal(G.descHtml('只有一句', 'd', false), '<div class="gs-desc" data-block="gate-desc"><p class="gt-d gs-lead">只有一句</p></div>');
    const long = '後果；' + '字'.repeat(61);
    const shut = G.descHtml(long, 'gq-d-0-1', false);
    assert.match(shut, /<p class="gs-rest" id="gq-d-0-1" hidden>/);
    assert.match(shut, /<button type="button" class="gs-dt" data-dt="gq-d-0-1" aria-expanded="false" aria-controls="gq-d-0-1">細節/);
    const open = G.descHtml(long, 'gq-d-0-1', true);
    assert.match(open, /<p class="gs-rest" id="gq-d-0-1">/);
    assert.match(open, /aria-expanded="true"/);
    assert.ok(!G.descHtml('後果；短的', 'd', false).includes('gs-dt'), 'a short rest shows without a button');
});

test('every new string has English', () => {
    assert.deepEqual(stringsLeft('gate-frame.js', boot().EN), []);
});
