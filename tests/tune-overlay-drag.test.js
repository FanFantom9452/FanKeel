'use strict';
// tune-10: the toolbar goes where its logo is dragged and stays there across a
// reload, and a click on an element while a note has focus puts @<block> at
// the caret. The pure halves (barAt, mentionAt) are called here, and a note
// carrying mentions goes to `tune.js serve` and back out of `tune.js wait`
// whole. The drag, the reload and the click in a real browser are checked by
// the DevTools probe in the plan (2026-11-17-station-react-s4-guard-tune.md).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn, spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { barAt, mentionAt, itemsOf, NOTE_MAX, SPOT } = require('../assets/tune/overlay.js');

const CLI = path.join(__dirname, '..', 'scripts', 'tune.js');

test('barAt keeps the whole toolbar inside the viewport, in whole pixels', () => {
    assert.deepEqual(barAt({ x: 100.4, y: 50.6 }, [300, 48], [1280, 800]), { x: 100, y: 51 });
    assert.deepEqual(barAt({ x: -40, y: 900 }, [300, 48], [1280, 800]), { x: 0, y: 752 });
    assert.deepEqual(barAt({ x: 1200, y: 10 }, [300, 48], [1280, 800]), { x: 980, y: 10 });
    assert.deepEqual(barAt({ x: 10, y: 10 }, [2000, 900], [1280, 800]), { x: 0, y: 0 });
});

test('barAt reads nothing from a missing or broken spot, and a size it cannot read is zero', () => {
    assert.equal(barAt(null, [300, 48], [1280, 800]), null);
    assert.equal(barAt({ x: 'a', y: 1 }, [300, 48], [1280, 800]), null);
    assert.equal(barAt({ x: 1 }, [300, 48], [1280, 800]), null);
    assert.deepEqual(barAt({ x: 5, y: 5 }, [NaN, undefined], [1280, 800]), { x: 5, y: 5 });
    assert.equal(SPOT, 'fk-live-bar-at');
});

test('mentionAt puts @<block> at the caret, spaced from the words around it', () => {
    assert.deepEqual(mentionAt('', 0, 0, 'hero'), { text: '@hero ', caret: 6 });
    assert.deepEqual(mentionAt('改這裡', 3, 3, 'hero'), { text: '改這裡 @hero ', caret: 10 });
    assert.deepEqual(mentionAt('把 和 對齊', 2, 2, 'card'), { text: '把 @card 和 對齊', caret: 8 });
    assert.deepEqual(mentionAt('ab', 99, 99, 'x'), { text: 'ab @x ', caret: 6 });
});

test('mentionAt replaces a selection, and gives up past the note limit', () => {
    assert.deepEqual(mentionAt('改成 XX 吧', 3, 5, 'hero'), { text: '改成 @hero 吧', caret: 8 });
    assert.equal(mentionAt('a'.repeat(NOTE_MAX - 2), NOTE_MAX - 2, NOTE_MAX - 2, 'hero'), null);
});

test('itemsOf sends the note with its mentions in it, and every mentioned block', () => {
    const p = (block, selector) => ({ block, selector, classes: [], text: '' });
    const got = itemsOf([{ note: '@hero 改短，跟 @card 對齊', picks: [p('hero', 's1'), p('card', 's2')] }]);
    assert.equal(got[0].note, '@hero 改短，跟 @card 對齊');
    assert.deepEqual(got[0].blocks, ['hero', 'card']);
});

const PAGE = '<!DOCTYPE html><html><body><section data-block="hero">Welcome</section><section data-block="card">Card</section></body></html>\n';

function startServer(t, cwd) {
    return new Promise((resolve, reject) => {
        const child = spawn(process.execPath, [CLI, 'serve', 'site', '--port', '0'], { cwd });
        t.after(() => child.kill());
        let out = '';
        child.stdout.on('data', (d) => {
            out += d;
            if (out.includes('\n')) resolve(out.trim());
        });
        child.on('exit', (code) => reject(new Error('tune serve exited ' + code)));
    });
}

function post(url, body) {
    return new Promise((resolve, reject) => {
        const req = http.request(url, { method: 'POST', agent: false, headers: { 'content-type': 'application/json' } }, (res) => {
            let text = '';
            res.on('data', (d) => { text += d; });
            res.on('end', () => resolve({ status: res.statusCode, text }));
        });
        req.on('error', reject);
        req.end(JSON.stringify(body));
    });
}

test('a note with mentions comes out of tune.js wait with them in place @slow', async (t) => {
    const cwd = tmp('fankeel-tune-mention-');
    fs.mkdirSync(path.join(cwd, 'site'));
    fs.writeFileSync(path.join(cwd, 'site', 'page.html'), PAGE);
    const base = await startServer(t, cwd);
    const note = '@hero 標題改短，跟 @card 對齊';
    const items = [{ note, block: 'hero', blocks: ['hero', 'card'], selector: 'section:nth-of-type(1)', selectors: ['section:nth-of-type(1)', 'section:nth-of-type(2)'], classes: [], text: 'Welcome' }];
    const made = await post(base + '__live/request', { page: '/page.html', items });
    assert.equal(made.status, 200, made.text);
    const waited = spawnSync(process.execPath, [CLI, 'wait', '--timeout', '5'], { cwd, encoding: 'utf8' });
    assert.equal(waited.status, 0, waited.stderr);
    const job = JSON.parse(waited.stdout);
    assert.equal(job.note, note);
    assert.equal(job.items[0].note, note);
});
