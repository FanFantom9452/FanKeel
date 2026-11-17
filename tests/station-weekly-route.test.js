'use strict';
// serve's weekly routes (docs/90-agent/plans/2026-10-27-weekly-skill-design.md,
// 監控站整合): GET /station/weekly lists the archive under
// <configDir>/fankeel/weekly/, newest end date first; GET
// /station/weekly/<until>.html answers one archived report exactly as it is on
// disk: no weekly-nav and no reply editor (station-react cutover). The v2 週報 page draws both.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const registry = require('../lib/registry.js');
const ws = require('../lib/weekly-store.js');
const { serve } = require('../scripts/station.js');
const tmp = require('./tmp.js');

const RANGES = [['2025-12-20', '2025-12-26'], ['2025-12-27', '2026-01-02'], ['2026-01-03', '2026-01-09']];
const page = (until) => '<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><style>body{margin:0}</style></head>'
    + '<body class="wk-report"><h1>工作週報 ' + until + '</h1></body></html>';

function fixture(empty) {
    const base = tmp('fankeel-weekly-route-');
    const cfg = path.join(base, 'cfg');
    const r1 = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(r1);
    if (!empty) {
        for (const [since, until] of RANGES) {
            ws.save(cfg, until, {
                json: { since, until, generated: until + 'T18:00:00.000Z', projects: ['fankeel'], counts: { done: 2, ongoing: 1 }, events: [], carry: [], next: [] },
                html: page(until),
            });
        }
    }
    return { cfg, r1 };
}
const get = (url) => new Promise((resolve, reject) => {
    http.get(url, (res) => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { text += c; });
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text }));
    }).on('error', reject);
});
async function served(fn, empty) {
    const f = fixture(empty);
    const s = await serve({ configDir: f.cfg, roots: [f.r1], port: 0, idleMs: 60e3, open: false });
    try {
        await fn(s, f);
    } finally {
        s.close();
    }
}

test('the list route answers the archive, newest end date first', () => served(async (s, f) => {
    const res = await get(s.url + 'station/weekly');
    assert.equal(res.status, 200);
    assert.match(res.headers['content-type'], /application\/json/);
    assert.equal(res.headers['cache-control'], 'no-store');
    const body = JSON.parse(res.text);
    assert.deepEqual(body.reports.map((r) => r.until), ['2026-01-09', '2026-01-02', '2025-12-26']);
    assert.deepEqual(body.reports, JSON.parse(JSON.stringify(ws.list(f.cfg))));
}));

test('with nothing archived the list is empty, not an error', () => served(async (s) => {
    const res = await get(s.url + 'station/weekly');
    assert.equal(res.status, 200);
    assert.deepEqual(JSON.parse(res.text), { reports: [] });
}, true));

test('a report is served as archived, with no weekly-nav and no reply editor: the v2 週報 page draws both around the iframe', () => served(async (s, f) => {
    const res = await get(s.url + 'station/weekly/2026-01-02.html');
    assert.equal(res.status, 200);
    assert.match(res.headers['content-type'], /text\/html/);
    assert.match(res.headers['content-security-policy'], /default-src 'none'/);
    assert.doesNotMatch(res.text, /weekly-nav/);
    assert.doesNotMatch(res.text, /wk-reply/);
    const disk = fs.readFileSync(ws.htmlPath(f.cfg, '2026-01-02'), 'utf8');
    assert.equal(disk, page('2026-01-02'));
    assert.equal(res.text, disk);
}));

test('an end date with no report, or a name that is not a date, is a 404', () => served(async (s) => {
    for (const p of ['station/weekly/2026-01-05.html', 'station/weekly/latest.html', 'station/weekly/..%2F..%2Froots.json', 'station/weekly/2026-1-2.html']) {
        assert.equal((await get(s.url + p)).status, 404, p);
    }
}));

test('a date-shaped name with only its json archived and no html file is a 404', () => served(async (s, f) => {
    const until = '2026-01-16';
    const saved = ws.save(f.cfg, until, {
        json: { since: '2026-01-10', until, generated: until + 'T18:00:00.000Z', projects: ['fankeel'], counts: { done: 0, ongoing: 0 }, events: [], carry: [], next: [] },
        html: page(until),
    });
    fs.unlinkSync(saved.html);
    assert.ok(fs.existsSync(saved.json), 'the json stays');
    assert.equal((await get(s.url + 'station/weekly/' + until + '.html')).status, 404);
}));

test('the questions block is left out of the served report and stays in the archive', () => served(async (s, f) => {
    const block = '<section class="qs" data-block="questions"><h2>q</h2>\n<p>one?</p>\n</section>';
    const html = page('2026-01-09').replace('</body>', block + '</body>');
    ws.save(f.cfg, '2026-01-09', { json: { since: '2026-01-03', until: '2026-01-09', generated: '2026-01-09T18:00:00.000Z', projects: [], counts: {}, events: [], carry: [], next: [] }, html });
    const res = await get(s.url + 'station/weekly/2026-01-09.html');
    assert.doesNotMatch(res.text, /data-block="questions"/);
    assert.equal(res.text, page('2026-01-09'));
    assert.match(fs.readFileSync(ws.htmlPath(f.cfg, '2026-01-09'), 'utf8'), /data-block="questions"/);
    const plain = await get(s.url + 'station/weekly/2026-01-02.html');
    assert.equal(plain.text, page('2026-01-02'));
}));
