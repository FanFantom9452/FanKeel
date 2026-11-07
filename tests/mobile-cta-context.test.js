'use strict';

// design-12: ui-guide rules 1 and 4 on the phone page — at most one solid .cta
// on a screen, and a spend figure never stands alone.
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../assets/station/mobile.js');

const NOW = new Date(2026, 10, 8, 11, 2).getTime();
const APP = (o) => Object.assign({ mode: 'app' }, o);
const Q = [{ question: '核准這份 design？', header: 'design', multiSelect: false, options: [{ label: '核准 (Recommended)', description: 'a' }, { label: '改', description: 'b' }] }];
const row = (id, state) => ({ id, root: '/w', task: 'task ' + id, project: 'proj', stage: 'build', route: [], gate: state === 'gate', updated: NOW, state, attached: false, background: [], last: null });
const HOME = { host: 'sh-pro6000', at: NOW, gates: [], tasks: [row('aaaaaaaa-1', 'running')], done: [] };
const sess = (state, extra) => Object.assign({ id: 'aaaaaaaa-2', root: '/w', task: 't', project: 'proj', stage: 'design', route: [], state, attached: false, waiting: null, chat: [], gate: null, background: [], at: NOW }, extra);
const solid = (html) => (html.match(/class="cta"/g) || []).length;

test('the machine sheet with two unpaired computers open has one solid button, the first form\'s', () => {
    const M = Object.assign({}, HOME, { machines: [
        { name: 'h', state: 'on', me: true, n: 1 },
        { name: 'far', state: 'unpaired', url: 'https://far.ts.net:8443' },
        { name: 'lab', state: 'unpaired', url: 'https://lab.ts.net:8443' }] });
    const html = P.screen(M, P.parseRoute('#/'), NOW, APP({ sheet: true, open: { 'mm:far': true, 'mm:lab': true } }));
    assert.equal(solid(html), 1);
    assert.match(html, /<form class="mm-pair" data-peer-form="far\.ts\.net">[\s\S]*?<button type="submit" class="cta">/);
    assert.match(html, /<form class="mm-pair" data-peer-form="lab\.ts\.net">[\s\S]*?<button type="submit" class="ghost">/);
});

test('no phone screen carries more than one solid button', () => {
    const screens = {
        home: P.screen(HOME, P.parseRoute('#/'), NOW, APP()),
        rc: P.screen(HOME, P.parseRoute('#/rc'), NOW, APP()),
        done: P.screen(HOME, P.parseRoute('#/done'), NOW, APP()),
        running: P.screen(HOME, P.parseRoute('#/s/aaaaaaaa-2'), NOW, APP(), sess('running')),
        gate: P.screen(HOME, P.parseRoute('#/s/aaaaaaaa-2'), NOW, APP({ gate: 'aaaaaaaa-2' }), sess('gate', { gate: { questions: Q, since: NOW - 60e3, until: NOW + 240e3 } })),
        pair: P.screen(null, P.parseRoute('#/'), NOW, { mode: 'pair', manual: true }),
        off: P.screen(null, P.parseRoute('#/'), NOW, { mode: 'off', host: 'sh-pro6000' }),
    };
    for (const k of Object.keys(screens)) assert.ok(solid(screens[k]) <= 1, k + ' has ' + solid(screens[k]) + ' solid buttons');
    assert.equal(solid(screens.running), 1);
    assert.equal(solid(screens.gate), 1);
});

test('the plan pane prints each finished stage\'s spend with its share of the session\'s', () => {
    const M = Object.assign({}, HOME, { done: [
        { id: 'aaaaaaaa-2', root: '/w', task: 't', project: 'proj', stage: 'survey', route: [], kind: 'stage', at: NOW - 3 * 3600e3, usd: 1.5 },
        { id: 'aaaaaaaa-2', root: '/w', task: 't', project: 'proj', stage: 'design', route: [], kind: 'stage', at: NOW - 3600e3, usd: 4.5 }] });
    const html = P.screen(M, P.parseRoute('#/s/aaaaaaaa-2/plan'), NOW, APP(), sess('running', { route: ['survey', 'design', 'plan'] }));
    assert.match(html, /<b class="usd">\$1\.50 · 25%<\/b>/);
    assert.match(html, /<b class="usd">\$4\.50 · 75%<\/b>/);
});

test('the done list prints a stage\'s spend with its share of that day\'s stages; a finished task\'s total stands as the total it is', () => {
    const at = NOW - 3600e3;
    const M = Object.assign({}, HOME, { done: [
        { id: 'aaaaaaaa-3', root: '/w', task: 'one', project: 'proj', stage: 'build', route: [], kind: 'stage', at, usd: 1 },
        { id: 'aaaaaaaa-4', root: '/w', task: 'two', project: 'proj', stage: 'verify', route: [], kind: 'stage', at, usd: 3 },
        { id: 'aaaaaaaa-5', root: '/w', task: 'three', project: 'proj', stage: 'land', route: [], kind: 'end', at, usd: 9.99, stages: 6 }] });
    const html = P.screen(M, P.parseRoute('#/done'), NOW, APP());
    assert.match(html, /<span class="usd">\$1\.00 · 25%<\/span>/);
    assert.match(html, /<span class="usd">\$3\.00 · 75%<\/span>/);
    assert.match(html, /<span class="usd">\$9\.99<\/span>/);
});
