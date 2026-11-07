'use strict';

// lib/gatepage.js (docs/90-agent/todo/phone-html-2.md): the files a design gate's
// HTML page loads, as a paired phone may be shown them through the station.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const gp = require('../lib/gatepage.js');
const tmp = require('./tmp.js');

function project() {
    const root = tmp('fankeel-gatepage-');
    const put = (rel, text) => {
        const f = path.join(root, rel);
        fs.mkdirSync(path.dirname(f), { recursive: true });
        fs.writeFileSync(f, text);
    };
    put('.fankeel/build/m/mockup.html', '<p>x</p>');
    put('.fankeel/build/m/shot.png', 'png');
    put('.fankeel/build/m/notes.md', 'x');
    put('.fankeel/build/m/app.js', '1');
    put('assets/site.css', 'p{}');
    put('assets/app.js', '1');
    put('.git/x.css', 'p{}');
    put('node_modules/a/a.css', 'p{}');
    put('.fankeel/profile.json', '{}');
    put('.fankeel/other.css', 'p{}');
    return root;
}

test('pageFile: pages and images under .fankeel/build, stylesheets anywhere else that is not hidden', () => {
    const root = project();
    const ok = (rel, type) => {
        const got = gp.pageFile(root, rel);
        assert.ok(got, rel);
        assert.equal(got.type, type, rel);
        assert.equal(fs.readFileSync(got.file, 'utf8').length > 0, true);
    };
    ok('.fankeel/build/m/mockup.html', 'text/html; charset=utf-8');
    ok('.fankeel/build/m/shot.png', 'image/png');
    ok('assets/site.css', 'text/css; charset=utf-8');
});

test('pageFile: nothing else is shown — no script, no note, no hidden or vendored stylesheet, no way out of the root', () => {
    const root = project();
    for (const rel of [
        '.fankeel/build/m/notes.md', '.fankeel/build/m/app.js', 'assets/app.js', '.git/x.css', 'node_modules/a/a.css',
        '.fankeel/profile.json', '.fankeel/other.css', '../x.css', '/etc/x.css', 'assets\site.css', 'assets/site.css\0', 'assets/missing.css', '', 'assets',
    ]) assert.equal(gp.pageFile(root, rel), null, JSON.stringify(rel));
});

test('parseRoute and pagePath are each other\'s inverse, with each path segment encoded', () => {
    const id = 'ffffffff-8888-4888-8888-888888888881';
    const rel = '.fankeel/build/2026 11/mock up.html';
    const url = gp.pagePath(id, rel);
    assert.equal(url, '/station/page/' + id + '/.fankeel/build/2026%2011/mock%20up.html');
    assert.deepEqual(gp.parseRoute(url), { id, rel });
    assert.equal(gp.parseRoute('/station/page/' + id), null);
    assert.equal(gp.parseRoute('/station/shot/' + id + '.png'), null);
    assert.equal(gp.parseRoute('/station/page/' + id + '/%E0%A4%A'), null);
});

test('rewriteLinks: a loopback url with .fankeel/build in its path becomes the station route; any other url is left alone', () => {
    const id = 'ffffffff-8888-4888-8888-888888888881';
    const route = '/station/page/' + id + '/.fankeel/build/m/mockup.html';
    assert.equal(gp.rewriteLinks('open http://127.0.0.1:7819/.fankeel/build/m/mockup.html now', id), 'open ' + route + ' now');
    assert.equal(gp.rewriteLinks('see http://localhost:7819/x/y/.fankeel/build/m/mockup.html.', id), 'see ' + route + '.');
    assert.equal(gp.rewriteLinks('(http://127.0.0.1:7819/.fankeel/build/m/mockup.html)', id), '(' + route + ')');
    for (const same of ['http://127.0.0.1:7819/mockup.html', 'https://example.com/.fankeel/build/m/mockup.html', 'no link at all']) {
        assert.equal(gp.rewriteLinks(same, id), same);
    }
});

test('mockupHref: only an .html page under .fankeel/build; CSP is the no-script policy', () => {
    const id = 'ffffffff-8888-4888-8888-888888888881';
    assert.equal(gp.mockupHref(id, '.fankeel/build/m/mockup.html'), '/station/page/' + id + '/.fankeel/build/m/mockup.html');
    assert.equal(gp.mockupHref(id, 'docs/design.md'), null);
    assert.equal(gp.mockupHref(id, ''), null);
    assert.equal(gp.CSP, "script-src 'none'");
});
