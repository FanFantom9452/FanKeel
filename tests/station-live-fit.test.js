'use strict';
// station-layout-1: home and live reported "live-page y" at 1600x1000, the
// block's scroll height above its client height.
const test = require('node:test');
const assert = require('node:assert/strict');
const { page } = require('./station-module.js');
const { findBrowser } = require('../scripts/render.js');
const { probe } = require('./station-probe.js');

const skip = findBrowser() ? false : 'no Chromium-family browser on this machine';
const NOW = Date.parse('2026-10-22T09:00:00.000Z');
const iso = (min) => new Date(NOW - min * 60000).toISOString();
const row = (o) => Object.assign({ root: 'F:\\w', project: 'app', pkey: 'F:\\w/app', route: ['survey', 'design', 'plan', 'build', 'land'], stage: 'plan', state: 'live',
    started: iso(120), updated: iso(5), usd: 1.5, agentUsd: 2.25, model: 'claude-opus-4-1', gateAt: null, stages: [], days: null }, o);
const SESSIONS = [
    row({ id: 'aaaaaaaa-0001', task: 'Wait task', gateAt: iso(3) }),
    row({ id: 'bbbbbbbb-0002', task: 'Run task' }),
    row({ id: 'eeeeeeee-0005', task: 'Stale task', state: 'stale', updated: iso(300) }),
    row({ id: 'ffffffff-0006', task: 'Ended task', state: 'down', gateAt: iso(9) }),
];
const MEASURE = 'function () { var b = document.querySelector("[data-block=live-page]");'
    + ' return { sh: b.scrollHeight, ch: b.clientHeight, peeks: document.querySelectorAll(".sx-pk").length }; }';

test('the live page block does not scroll past its own box at 1600x1000 @slow', { skip }, () => {
    const { win } = page(['tip.js', 'live-page.js'], {});
    const html = win.FK_LIVE.page({ sessions: SESSIONS }, { names: { 'F:\\w/app': 'w / app' }, now: NOW });
    const got = probe({ body: '<div class="shell"><main class="page" id="page">' + html + '</main></div>', css: ['station.css', 'tip.css', 'live-page.css'], measure: MEASURE });
    assert.ok(got.out.peeks > 0, 'the fixture draws rows with a peek each');
    assert.ok(!got.layout.overflow.includes('live-page y'), JSON.stringify(got.layout) + ' ' + JSON.stringify(got.out));
    assert.ok(got.out.sh <= got.out.ch + 1, 'scrollHeight ' + got.out.sh + ' over clientHeight ' + got.out.ch);
});

// station-a11y-1: the probe listed a.hm-lv|a.hm-lv 0px apart; rows are 26px high (over WCAG 2.5.8's 24px), the probe wants 8px between neighbours.
test('adjacent live rows are 8px apart @slow', { skip }, () => {
    const { win } = page(['tip.js', 'live-page.js'], {});
    const two = [row({ id: 'bbbbbbbb-0002', task: 'Run one' }), row({ id: 'cccccccc-0003', task: 'Run two' })];
    const html = win.FK_LIVE.page({ sessions: two }, { names: { 'F:\\w/app': 'w / app' }, now: NOW });
    const m = 'function () { var r = document.querySelectorAll(".hm-lv.sxr"), g = [];'
        + ' for (var i = 1; i < r.length; i++) g.push(Math.round(r[i].getBoundingClientRect().top - r[i - 1].getBoundingClientRect().bottom)); return g; }';
    const got = probe({ body: '<div class="shell"><main class="page" id="page">' + html + '</main></div>', css: ['station.css', 'tip.css', 'live-page.css'], measure: m });
    assert.ok(got.out.length > 0, 'the fixture draws two rows');
    assert.deepEqual(got.out, [8]);
});
