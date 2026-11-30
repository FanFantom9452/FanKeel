'use strict';
// R23 (design 2026-11-29-handoff-sweep): a session with no transcript gets its
// detail from focusOf (scripts/station.js, the /station/detail/<id>.js fallback),
// which copied fields one by one and dropped `history`, so the gate page drew no
// past gates there. focusOf is stubbed and serializeDetail spied on, so this holds
// the hand-off itself, whatever lib/station.js does with the field.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const registry = require('../lib/registry.js');
const station = require('../lib/station.js');
const { serve } = require('../scripts/station.js');
const tmp = require('./tmp.js');

const SID = 'efefefef-6666-4666-8666-666666666666';
const ROWS = [{ at: '2026-11-29T10:00:00.000Z', stage: 'design', header: 'Design', question: 'Design -> Plan?', picked: 'Go', by: 'user', report: null }];

const get = (url) => new Promise((resolve, reject) => {
    http.get(url, { agent: false }, (res) => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { text += c; });
        res.on('end', () => resolve({ status: res.statusCode, text }));
    }).on('error', reject);
});

test('the no-transcript detail fallback hands focusOf\'s history to serializeDetail', async () => {
    const base = tmp('fankeel-detail-history-');
    const cfg = path.join(base, 'cfg');
    const root = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    registry.ensureLayout(root);
    registry.writeSession(root, SID, { active: false, task: 'history fixture', stage: 'plan', route: ['design', 'plan', 'build'],
        started: '2026-11-29T09:00:00.000Z', configDir: cfg });
    const realFocus = station.focusOf;
    const realSer = station.serializeDetail;
    let seen = null;
    station.focusOf = (...a) => {
        const got = realFocus(...a);
        if (got && got.detail) got.detail.history = ROWS;
        return got;
    };
    station.serializeDetail = (x) => {
        if (x && x.sessionId === SID) seen = x;
        return realSer(x);
    };
    const prev = process.cwd();
    process.chdir(root);
    const s = await serve({ configDir: cfg, roots: [root], port: 0, idleMs: 60e3, open: false });
    try {
        const r = await get(s.url + 'station/detail/' + SID + '.js');
        assert.equal(r.status, 200, r.text);
        assert.ok(seen, 'serializeDetail was not called for the session');
        assert.deepEqual(seen.history, ROWS);
    } finally {
        s.close();
        process.chdir(prev);
        station.focusOf = realFocus;
        station.serializeDetail = realSer;
    }
});
