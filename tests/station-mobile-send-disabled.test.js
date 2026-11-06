'use strict';
// The answer sheet's send button is disabled until every question has an answer, and the browser
// lays the disabled button out differently from the enabled one.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { spawnSync } = require('node:child_process');
const P = require('../assets/station/mobile.js');
const { findBrowser } = require('../scripts/render.js');
const tmp = require('./tmp.js');

const NO_BROWSER = findBrowser() ? false : 'no Chromium-family browser on this machine';
const PLAIN = [{ question: 'Q1', multiSelect: false, options: [{ label: 'A', description: 'a' }, { label: 'B', description: 'b' }] }];
const REC = [{ question: 'Q1', multiSelect: false, options: [{ label: 'A (Recommended)', description: 'a' }, { label: 'B', description: 'b' }] }];
const btn = (html) => /<button type="submit" class="cta" data-action="answer"([^>]*)>/.exec(html)[1];

test('gateForm: no option ticked, the send button is disabled', () => {
    assert.match(btn(P.gateForm('g1', PLAIN, {})), /\bdisabled\b/);
});

test('gateForm: a recommended option is pre-ticked, so the send button is enabled', () => {
    assert.doesNotMatch(btn(P.gateForm('g1', REC, {})), /disabled/);
});

test('gateSync: ticking an option enables the button, an empty own-answer box disables it again', () => {
    const el = (name, value, checked, own) => ({ name, value, checked, getAttribute: (k) => (k === 'data-own' ? own : null) });
    const send = { disabled: true };
    const inputs = [el('q0', 'A', false, null), el('q0', '__other', false, null), el('', '', false, '0')];
    const form = { querySelectorAll: () => inputs, querySelector: () => send };
    P.gateSync(form, PLAIN);
    assert.equal(send.disabled, true);
    inputs[0].checked = true;
    P.gateSync(form, PLAIN);
    assert.equal(send.disabled, false);
    inputs[0].checked = false;
    inputs[1].checked = true;
    P.gateSync(form, PLAIN);
    assert.equal(send.disabled, true, '__other ticked with no text is no answer');
    inputs[2].value = '自己的答案';
    P.gateSync(form, PLAIN);
    assert.equal(send.disabled, false);
});

test('the browser lays the disabled send button out differently from the enabled one @slow', { skip: NO_BROWSER }, () => {
    const dir = tmp('fankeel-send-disabled-');
    const css = (f) => '<link rel="stylesheet" href="' + pathToFileURL(path.join(__dirname, '..', 'assets', 'station', f)) + '">';
    const page = '<!DOCTYPE html><html data-style="keel"><head><meta charset="utf-8">' + css('station.css') + css('mobile.css') + '</head><body class="m">'
        + P.gateForm('off', PLAIN, {}) + P.gateForm('on', REC, {}) + '<pre id="o"></pre><script>'
        + 'var b = document.querySelectorAll(".cta"), s = function (e) { var c = getComputedStyle(e); return c.backgroundColor + "~" + c.color + "~" + e.disabled; };'
        + 'document.getElementById("o").textContent = "R@" + s(b[0]) + "@" + s(b[1]) + "@";'
        + '</script></body></html>\n';
    const file = path.join(dir, 'p.html');
    fs.writeFileSync(file, page);
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'render.js'), file, '--out', path.join(dir, 'out'), '--viewport', '412,800'], { encoding: 'utf8', windowsHide: true, timeout: 90000 });
    assert.equal(r.status, 0, r.stderr);
    const dom = fs.readFileSync(r.stdout.trim().split('\n')[1], 'utf8');
    const m = /R@([^@]*)@([^@]*)@/.exec(dom);
    assert.ok(m, 'the page measured itself');
    const [offBg, offInk, offDis] = m[1].split('~');
    const [onBg, onInk, onDis] = m[2].split('~');
    assert.equal(offDis, 'true');
    assert.equal(onDis, 'false');
    assert.notEqual(offBg, onBg, 'disabled background differs from enabled');
    assert.notEqual(offInk, onInk, 'disabled text colour differs from enabled');
});

// The page booted on a gate screen: #gate-card holds a 自己寫 box, its radio and the send button, so the
// real document listeners (typed, gateChanged) and writeMarks run against the same fake form.
const vm = require('node:vm');
const NOW = Date.now();
const ID = 'aaaaaaaa-5';
const settle = () => new Promise((r) => setTimeout(r, 30));
const reply = (body) => Promise.resolve({ status: 200, ok: true, json: () => Promise.resolve(body), text: () => Promise.resolve('') });
function bootGate() {
    const on = { doc: {}, win: {} };
    const listen = (where) => (type, fn) => { (on[where][type] = on[where][type] || []).push(fn); };
    const send = { disabled: true };
    const radio = { name: 'q0', value: '__other', checked: false };
    const own = { name: '', value: '', id: 'gc-own0', style: {}, getAttribute: (a) => (a === 'data-own' ? '0' : null) };
    radio.closest = (s) => (s === '#gate-card' ? form : null);
    const label = { querySelector: (s) => (s === 'input[value="__other"]' ? radio : null) };
    const form = { getAttribute: (a) => (a === 'data-id' ? ID : null), querySelectorAll: () => [radio, own], querySelector: () => send };
    own.closest = (s) => (s === 'label' ? label : s === '#gate-card' ? form : null);
    const app = { innerHTML: '' };
    const doc = {
        getElementById: (id) => (id === 'app' ? app : null), documentElement: {}, body: { insertAdjacentHTML() {} }, addEventListener: listen('doc'),
        querySelector: (s) => (s === '#gc-own0' ? own : s === '.gc-dg' && app.innerHTML.includes('class="gc-dg"') ? {} : null), visibilityState: 'visible',
    };
    const one = { id: ID, root: '/w', task: 't5', project: 'proj', stage: 'survey', route: ['survey', 'design'], state: 'gate', attached: false,
        waiting: null, chat: [], gate: { questions: PLAIN, until: NOW + 760e3 }, diagrams: [{ line: 3, code: 'flowchart TD\n  A["Start"] --> B["Done"]' }], background: [], at: NOW, holdUntil: null, context: null, limits: null };
    const draws = [];
    const win = {
        document: doc, location: { hash: '#/s/' + ID }, navigator: { language: 'zh-TW', userAgent: 'Mozilla/5.0 (Linux; Android 10; K) Chrome/141.0 Mobile Safari/537.36' },
        localStorage: { getItem: () => null, setItem() {} }, addEventListener: listen('win'), setInterval() {}, setTimeout, URLSearchParams,
        fetch: (url, o) => (o && o.method === 'POST' ? Promise.resolve({ status: 200, ok: true, text: () => Promise.resolve('u/1.png') })
            : reply(url === '/station/mobile.json' ? { host: 'h', at: NOW, device: null, gates: [], tasks: [], stopped: [], done: [] } : one)),
        FK_DIAGRAM: { fence: () => '<figure class="dg"></figure>', draw: (r, o) => draws.push(o) },
    };
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.js'), 'utf8'), { window: win });
    return { send, own, radio, draws, fire: (type, e) => (on.doc[type] || []).forEach((fn) => fn(e)) };
}

test('typing in the own-answer box enables the send button through the document input listener', async () => {
    const page = bootGate();
    await settle();
    page.own.value = '自己的答案';
    page.fire('input', { target: page.own, type: 'input' });
    assert.equal(page.send.disabled, false);
});

test('a diagram mark written into the own-answer box enables the send button', async () => {
    const page = bootGate();
    await settle();
    page.draws[page.draws.length - 1].onMark([{ fig: 0, id: 'A', label: 'Start' }]);
    assert.equal(page.send.disabled, false);
});

test('ticking the own-answer radio enables the send button through the document change listener', async () => {
    const page = bootGate();
    await settle();
    page.own.value = '自己的答案';
    page.radio.checked = true;
    page.fire('change', { target: page.radio, type: 'change' });
    assert.equal(page.send.disabled, false);
});

test('a photo uploaded into the own-answer box enables the send button', async () => {
    const page = bootGate();
    await settle();
    const pic = { files: [{ type: 'image/png' }], id: 'x', getAttribute: (a) => (a === 'data-pic' ? '' : null), closest: (s) => (s === 'fieldset' ? { querySelector: () => page.own } : null) };
    page.fire('change', { target: pic, type: 'change' });
    await settle();
    assert.equal(page.own.value, '[圖片] u/1.png');
    assert.equal(page.send.disabled, false);
});
