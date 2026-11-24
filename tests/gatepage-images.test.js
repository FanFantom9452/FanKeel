'use strict';

// ask-4 A12 (docs/90-agent/todo/ask-4.md; judgement 108:176): the phone page
// serves an image filed beside a judgement, `<name>-img-<n>.<png|jpg|jpeg|webp|gif>`,
// and nothing else new; the local copy is served by the .fankeel/build route,
// reached from the judgement page's relative link.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const gp = require('../lib/gatepage.js');
const tmp = require('./tmp.js');

const SERVED = [
    ['docs/90-agent/judgements/2026-11-23-x-img-1.png', 'image/png'],
    ['docs/90-agent/judgements/2026-11-23-x-2-img-2.jpg', 'image/jpeg'],
    ['docs/90-agent/judgements/2026-11-23-x-img-3.jpeg', 'image/jpeg'],
    ['docs/90-agent/judgements/2026-11-23-x-img-4.webp', 'image/webp'],
    ['docs/90-agent/judgements/2026-11-23-x-img-12.gif', 'image/gif'],
    ['docs/judgements/2026-11-23-y-img-1.PNG', 'image/png'],
    ['docs/90-agent/judgements/2026-11-23-x.html', 'text/html; charset=utf-8'],
    ['.fankeel/build/ask/1-ramp/1-ramp-img-2.png', 'image/png'],
];
const REFUSED = [
    'docs/90-agent/judgements/2026-11-23-x.png',
    'docs/90-agent/judgements/2026-11-23-x-img-1.svg',
    'docs/90-agent/judgements/2026-11-23-x-img-a.png',
    'docs/90-agent/judgements/sub/2026-11-23-x-img-1.png',
    'docs/90-agent/other/2026-11-23-x-img-1.png',
    '.hidden/judgements/2026-11-23-x-img-1.png',
    'node_modules/judgements/2026-11-23-x-img-1.png',
];

function project() {
    const root = tmp('fankeel-gatepage-img-');
    for (const rel of SERVED.map((s) => s[0]).concat(REFUSED)) {
        const f = path.join(root, rel);
        fs.mkdirSync(path.dirname(f), { recursive: true });
        fs.writeFileSync(f, 'img');
    }
    return root;
}

test('a judgement\'s own image is served with its type, beside the html that already was', () => {
    const root = project();
    for (const [rel, type] of SERVED) {
        const got = gp.pageFile(root, rel);
        assert.ok(got, rel);
        assert.equal(got.type, type, rel);
    }
});

test('no other image in or near judgements is served: no plain name, no svg, no sub-directory, nothing hidden', () => {
    const root = project();
    for (const rel of REFUSED) assert.equal(gp.pageFile(root, rel), null, rel);
});

test('the judgement page\'s relative link to the local copy lands on a file the build route serves', () => {
    const root = project();
    const rel = path.posix.join('docs/90-agent/judgements', '../../../.fankeel/build/ask/1-ramp/1-ramp-img-2.png');
    assert.equal(rel, '.fankeel/build/ask/1-ramp/1-ramp-img-2.png');
    const id = 'ffffffff-8888-4888-8888-888888888881';
    assert.deepEqual(gp.parseRoute(gp.pagePath(id, rel)), { id, rel });
    assert.equal(gp.pageFile(root, rel).type, 'image/png');
});
