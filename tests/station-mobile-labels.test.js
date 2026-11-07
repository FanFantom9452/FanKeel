'use strict';
// design-9, guide rule 2: a primary button says the verb and what it does, not a bare verb.
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../assets/station/mobile.js');

const NOW = new Date(2026, 10, 7, 9, 0).getTime();

test('labels: the pairing button says what it pairs', () => {
    const html = P.screen(null, null, NOW, { mode: 'pair', camera: false, manual: true });
    assert.match(html, /class="cta" data-action="pair">配對這支手機<\/button>/);
});

test('labels: the offline retry says what it retries', () => {
    const html = P.screen(null, null, NOW, { mode: 'off', host: 'ymlab-pc' });
    assert.match(html, /data-act="retry">[\s\S]*重試連線<\/button>/);
});
