'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseTargets, cells, pagesReached } = require('../lib/shots.js');
const tmp = require('./tmp.js');

const conf = (page, extra) => JSON.stringify(Object.assign({ pages: [Object.assign({ name: 'home', url: 'http://x/' }, page)], roles: [{ name: 'guest' }] }, extra));

test('untraced, ready, act and states are read; a bad one is refused naming the page', () => {
    const t = parseTargets(conf({ ready: '#app', act: [{ click: '#b' }], states: { empty: 'http://x/e', error: 'http://x/r' } }, { untraced: ['lib/**'] }));
    assert.deepEqual(t.untraced, ['lib/**']);
    const out = cells(t, '.');
    assert.equal(out[0].ready, '#app');
    assert.deepEqual(out[0].act, [{ kind: 'click', sel: '#b' }]);
    assert.deepEqual(out.map((c) => [c.page, c.state, c.url]), [['home', undefined, 'http://x/'], ['home__empty', 'empty', 'http://x/e'], ['home__error', 'error', 'http://x/r']]);
    assert.throws(() => parseTargets(conf({ states: { sad: 'http://x/' } })), /states/);
    assert.throws(() => parseTargets(conf({ ready: 5 })), /ready/);
    assert.throws(() => parseTargets(conf({}, { untraced: 'lib' })), /untraced/);
    assert.deepEqual(parseTargets(conf({})).untraced, []);
});

function project(files) {
    const dir = tmp('fankeel-rjk-');
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'render.json'), conf({ src: ['site/**'] }, { untraced: ['lib/**'] }));
    for (const f of files) {
        fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
        fs.writeFileSync(path.join(dir, f), 'module.exports = 1');
    }
    return dir;
}
const reach = (dir, files) => pagesReached(files.map((f) => path.join(dir, f)), dir);

test('pagesReached: a src hit names the page, an unlisted script is a detected UI', () => {
    const dir = project(['site/a.css', 'other/b.js']);
    assert.deepEqual(reach(dir, ['site/a.css']).pages, ['home']);
    assert.deepEqual(reach(dir, ['other/b.js']).pages, ['(detected UI)']);
});

test('pagesReached: untraced and non-UI files reach nothing', () => {
    const dir = project(['lib/c.js', 'notes.md']);
    assert.deepEqual(reach(dir, ['lib/c.js', 'notes.md']).pages, []);
});

test('pagesReached: no render.json above means nothing is reached', () => {
    const dir = tmp('fankeel-rjk-');
    fs.writeFileSync(path.join(dir, 'x.js'), 'document.title');
    assert.deepEqual(reach(dir, ['x.js']), { pages: [], hits: [] });
});

test('an act given as a steps file path is read against the render.json directory; a missing one is a render.json error naming the page', () => {
    const dir = tmp('fankeel-act-file-');
    fs.writeFileSync(path.join(dir, 'steps.json'), JSON.stringify([{ click: '#b' }]));
    assert.deepEqual(cells(parseTargets(conf({ act: 'steps.json' })), dir)[0].act, [{ kind: 'click', sel: '#b' }]);
    assert.throws(() => cells(parseTargets(conf({ act: 'gone.json' })), dir), /^Error: render.json: .*"home".*gone.json/);
});
