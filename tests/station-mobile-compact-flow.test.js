'use strict';
// mobile-compact design §2, §3 and §5 (.fankeel/build/task-20261103T191422/design.md): a gate card
// opens the answer sheet, 送出 waits 5 s with 復原 before POST /answer, the camera page has a way back
// (cancel-pair) and a tap focuses once only on a camera that can, and the detail head is one line.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const P = require('../assets/station/mobile.js');
const mobile = require('../lib/mobile.js');

const NOW = Date.parse('2026-11-04T03:02:00.000Z');
const Q = [{ question: '核准這份 design？', multiSelect: false, options: [{ label: '核准', description: '照 mockup 改' }, { label: '改 mockup', description: '再調' }] }];
const row = (o) => Object.assign({
    sessionId: 's', task: 't', project: '', stage: 'build', route: ['survey', 'build'], state: 'live', updated: NOW - 60e3,
    ended: null, cost: null, agentCost: null, stages: [], pending: null, gateAt: null, claims: [], notes: [],
}, o);
const M = mobile.mobileModel({ registries: [{ root: '/ws/fankeel', profiles: {}, sessions: [
    row({ sessionId: 'g1', task: '等你一', pending: { questions: Q, at: Date.now() - 60e3, until: Date.now() + 600e3 } })] }] }, Date.now(), 'h');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.js'), 'utf8');
const reply = (status, body) => Promise.resolve({
    status, ok: status >= 200 && status < 300,
    json: () => Promise.resolve(body), text: () => Promise.resolve(typeof body === 'string' ? body : JSON.stringify(body)),
});
const settle = () => new Promise((r) => setTimeout(r, 30));
const tap = (attrs, extra) => {
    const el = Object.assign({ getAttribute: (a) => (Object.prototype.hasOwnProperty.call(attrs, a) ? attrs[a] : null) }, extra);
    el.closest = () => el;
    return { target: el, clientX: 30, clientY: 60, preventDefault() {} };
};

// The page in a context of its own, its one-second timers held until a test runs them.
function boot(o) {
    const app = { innerHTML: '' };
    const calls = [];
    const timers = [];
    const on = {};
    const doc = {
        getElementById: (id) => (id === 'app' ? app : null), documentElement: {}, body: { insertAdjacentHTML() {} },
        addEventListener: (type, fn) => { (on[type] = on[type] || []).push(fn); },
        querySelector: (s) => (o.query ? o.query(s) : null), createElement: () => ({ setAttribute() {}, play() {} }), visibilityState: 'visible',
    };
    const win = Object.assign({
        document: doc, location: { hash: o.hash || '' },
        navigator: { language: 'zh-TW', userAgent: 'Mozilla/5.0 (Linux; Android 10; K) Chrome/141.0 Mobile Safari/537.36' },
        localStorage: { getItem: () => null, setItem() {} },
        addEventListener() {}, setInterval() {}, URLSearchParams,
        setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; }, clearTimeout() {},
        fetch: (url, init) => { calls.push({ url, init: init || {} }); return o.fetch(url, init || {}); },
    }, o.win);
    vm.runInNewContext(SRC, { window: win });
    const fire = (type, e) => { (on[type] || []).forEach((fn) => fn(e)); return e; };
    const second = () => timers.splice(0).filter((x) => x.ms === 1000).forEach((x) => x.fn());
    return { app, calls, win, fire, second, posts: () => calls.filter((c) => c.url === '/answer').length };
}
const routed = (url) => (url === '/station/mobile.json' ? reply(200, M) : reply(201, ''));
// The sheet's form as answer() reads it: data-id, .gc-st, .cta, the picked radio.
const sheetForm = (id) => {
    const say = { textContent: '' };
    const input = { name: 'q0', value: '核准', checked: true, getAttribute: () => null };
    return { id: 'gate-card', say, getAttribute: (a) => (a === 'data-id' ? id : null),
        querySelector: (s) => (s === '.gc-st' ? say : s === '.cta' ? { disabled: false } : null), querySelectorAll: () => [input] };
};
const submit = (target) => ({ target, preventDefault() {} });

// red when: the scan page loses its way back
test('the camera page carries data-action="cancel-pair" and data-action="focus"', () => {
    const html = P.screen(null, null, NOW, { mode: 'pair', camera: true });
    assert.match(html, /data-block="m-pair-camera"/);
    assert.match(html, /<button type="button" class="pcam-bk" data-action="cancel-pair" aria-label="取消配對，回到上一頁">/);
    assert.match(html, /<button type="button" class="pcam-tap" data-action="focus"/);
    const code = P.screen(null, null, NOW, { mode: 'pair', camera: false, manual: true, say: '配對碼是 8 個英文字母或數字' });
    assert.match(code, /data-block="m-pair-code"/);
    assert.match(code, /data-action="cancel-pair"/, 'no camera: the code page is the first page and goes back the same way');
    assert.equal((code.match(/<i><\/i>/g) || []).length, 8);
    assert.match(code, /<p class="pcode-err" id="pcode-err" role="alert">配對碼是 8 個英文字母或數字<\/p><button type="submit" class="cta" data-action="pair">/);
    assert.match(P.screen(null, null, NOW, { mode: 'pair', camera: true, manual: true }), /<button type="button" class="pcode-bk" data-act="scan">/);
    const off = P.screen(null, null, NOW, { mode: 'off', host: 'ymlab-pc' });
    assert.match(off, /data-block="m-offline".*<span class="tsx" role="status">.*Tailscale 未連線.*data-act="retry".*data-act="repair"/);
});

// red when: focusAt asks a camera that cannot single-shot, or asks one that can more than once
test('focusAt: no single-shot, no call; single-shot, one call at the point, then back to continuous', async () => {
    const track = (caps) => ({ calls: [], getCapabilities: () => caps, applyConstraints(c) { this.calls.push(c); return Promise.resolve(); } });
    const plain = track({ focusMode: ['continuous', 'manual'] });
    assert.equal(P.focusAt(plain, 0.5, 0.5), null);
    assert.equal(plain.calls.length, 0);
    const can = track({ focusMode: ['continuous', 'single-shot'], pointsOfInterest: true });
    await P.focusAt(can, 0.25, 0.75);
    assert.deepEqual(can.calls, [{ advanced: [{ focusMode: 'single-shot', pointsOfInterest: [{ x: 0.25, y: 0.75 }] }] }, { advanced: [{ focusMode: 'continuous' }] }]);
    assert.equal(P.focusAt({}, 0, 0), null, 'no getCapabilities');
});

// red when: a tap on the camera page skips focusAt or focuses a camera that cannot
for (const [name, modes, want] of [['without single-shot', ['continuous'], 0], ['with single-shot', ['continuous', 'single-shot'], 1]]) {
    test('boot: a tap on the camera ' + name + ' asks single-shot focus ' + want + ' time(s)', async () => {
        const calls = [];
        const t = { getCapabilities: () => ({ focusMode: modes }), applyConstraints: (c) => { calls.push(c); return Promise.resolve(); }, stop() {} };
        const stream = { getTracks: () => [t], getVideoTracks: () => [t] };
        const tapBox = { insertBefore() {}, firstChild: null };
        const capBox = { textContent: '' };
        const page = boot({
            fetch: () => reply(401, 'pair this phone first'),
            query: (s) => (s === '.pcam-tap' ? tapBox : s === '.pcam-cap' ? capBox : null),
            win: {
                BarcodeDetector: function () { this.detect = () => Promise.resolve([]); },
                navigator: { language: 'zh-TW', userAgent: 'Android Chrome', mediaDevices: { getUserMedia: () => Promise.resolve(stream) } },
            },
        });
        await settle();
        assert.match(page.app.innerHTML, /data-block="m-pair-camera"/);
        // red when: 點畫面重新對焦 shows on a camera that cannot single-shot, or hides on one that can
        assert.equal(capBox.textContent, want ? '點畫面重新對焦' : '');
        page.fire('click', tap({ 'data-action': 'focus' }, { getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }) }));
        await settle();
        assert.equal(calls.filter((c) => c.advanced[0].focusMode === 'single-shot').length, want);
    });
}

// red when: open-gate stops opening the sheet, or 送出 posts before the 5 s or posts after 復原
test('boot: open-gate opens the sheet; 送出 shows m-undo and posts after five seconds; 復原 posts nothing', async () => {
    const page = boot({ hash: '#/ask', fetch: routed });
    await settle();
    assert.doesNotMatch(page.app.innerHTML, /m-ask-sheet/);
    page.fire('click', tap({ 'data-action': 'open-gate', 'data-id': 'g1' }));
    assert.match(page.app.innerHTML, /data-block="m-ask-sheet"/);
    page.fire('submit', submit(sheetForm('g1')));
    assert.doesNotMatch(page.app.innerHTML, /m-ask-sheet/, 'the sheet closes on 送出');
    assert.match(page.app.innerHTML, /data-block="m-undo".*已送出<b>「核准」<\/b>給 等你一.*5 秒/);
    for (let i = 0; i < 4; i++) page.second();
    assert.equal(page.posts(), 0, 'nothing goes inside the five seconds');
    page.second();
    assert.equal(page.posts(), 1);
    assert.match(String(page.calls.filter((c) => c.url === '/answer')[0].init.body), /id=g1/);

    const back = boot({ hash: '#/ask', fetch: routed });
    await settle();
    back.fire('click', tap({ 'data-action': 'open-gate', 'data-id': 'g1' }));
    back.fire('submit', submit(sheetForm('g1')));
    back.second();
    back.fire('click', tap({ 'data-act': 'undo' }));
    assert.match(back.app.innerHTML, /data-block="m-ask-sheet"/, '復原 opens the sheet again');
    assert.doesNotMatch(back.app.innerHTML, /m-undo/);
    for (let i = 0; i < 6; i++) back.second();
    assert.equal(back.posts(), 0);
    back.fire('click', tap({ 'data-act': 'gate-x' }));
    assert.doesNotMatch(back.app.innerHTML, /m-ask-sheet/);
});

// red when: the detail head stops being one line with usage in the corner and chip panes
test('the detail head: back, one-line title, NN% 用量 over a 3px bar, chip panes; a gate shows its card, not a form', () => {
    const sess = (state, extra) => Object.assign({ id: 'g1', root: '/w', task: '修改 mobile 手機頁畫面設計', project: 'fankeel', stage: 'design', route: [], state, attached: false, waiting: null, chat: [], gate: null, background: [], at: NOW,
        context: { tokens: 380000, at: 350000, window: 1000000 }, limits: null }, extra);
    const R = P.parseRoute('#/s/g1');
    const html = P.screen(M, R, NOW, { mode: 'app', open: {} }, sess('gate', { gate: { questions: Q, since: NOW - 60e3, until: NOW + 600e3 } }));
    assert.match(html, /<div class="dt-top" data-block="m-detail-head"><header class="ch-h dh"><a class="bk"/);
    assert.match(html, /<button type="button" class="tku" data-act="fold" data-key="tk" aria-expanded="false" aria-controls="tkx"[^>]*><b>.*38%<\/b><span>用量<\/span><\/button><span class="tkl" aria-hidden="true">/);
    assert.match(html, /<nav class="mf pc" aria-label="[^"]+" data-block="m-pane-tabs"><a href="#\/s\/g1\/talk" aria-current="true"><span class="chip">/);
    assert.match(html, /<div class="cv" data-block="m-detail-cv"/);
    assert.match(html, /<button type="button" class="gk" data-action="open-gate" data-id="g1"/);
    assert.doesNotMatch(html, /id="gate-card"|id="composer"/);
    const open = P.screen(M, R, NOW, { mode: 'app', open: {}, gate: 'g1' }, sess('gate', { gate: { questions: Q, since: NOW - 60e3, until: NOW + 600e3 } }));
    assert.match(open, /data-block="m-ask-sheet".*<span class="opt-d">照 mockup 改<\/span>/);
    const held = P.screen(M, R, NOW, { mode: 'app', open: {}, mic: true }, sess('holding', { attached: true }));
    assert.match(held, /<form class="cmp" id="composer" data-block="m-detail-att">/);
});

// red when: the composer's mic, send or attach-in-field drop below 48px
test('the composer controls are 48px: mic, send, the field\'s gmic, the textarea', () => {
    const css = require('fs').readFileSync(require('path').join(__dirname, '..', 'assets', 'station', 'mobile.css'), 'utf8');
    assert.match(css, /\[data-block="m-detail-att"\] \.mic,body\.m \[data-block="m-detail-att"\] \.send\{width:48px;height:48px\}/);
    assert.match(css, /\[data-block="m-detail-att"\] \.cmp-row\.v2\{grid-template-columns:48px minmax\(0,1fr\) 48px/);
    assert.match(css, /\[data-block="m-detail-att"\] \.cmp-field \.gmic\{width:48px;height:48px/);
    assert.match(css, /\[data-block="m-detail-att"\] textarea\{min-height:48px/);
});

// red when: a poll that fails inside the 5 s hold throws in the timer chain, so the answer is never sent
test('boot: the station going offline during the 5 s hold still sends the answer', async () => {
    let down = false;
    const page = boot({ hash: '#/ask', fetch: (url) => (down && url === '/station/mobile.json' ? Promise.reject(new Error('lost')) : routed(url)) });
    await settle();
    page.fire('click', tap({ 'data-action': 'open-gate', 'data-id': 'g1' }));
    page.fire('submit', submit(sheetForm('g1')));
    down = true;
    page.fire('click', tap({ 'data-act': 'retry' }));
    await settle();
    assert.match(page.app.innerHTML, /data-block="m-offline"/);
    for (let i = 0; i < 5; i++) page.second();
    assert.equal(page.posts(), 1, 'the answer goes out although the page is offline');
});

// red when: a 401 during the 5 s hold (the poll finds the phone unpaired) drops the held answer
test('boot: a 401 from the station during the 5 s hold still sends the answer', async () => {
    let unpaired = false;
    const page = boot({ hash: '#/ask', fetch: (url) => (unpaired && url === '/station/mobile.json' ? reply(401, 'pair this phone first') : routed(url)) });
    await settle();
    page.fire('click', tap({ 'data-action': 'open-gate', 'data-id': 'g1' }));
    page.fire('submit', submit(sheetForm('g1')));
    unpaired = true;
    page.fire('click', tap({ 'data-act': 'retry' }));
    await settle();
    assert.match(page.app.innerHTML, /data-block="m-pair/);
    for (let i = 0; i < 5; i++) page.second();
    assert.equal(page.posts(), 1, 'the answer goes out although the phone is sent to re-pair');
});

// red when: answering a second gate inside the hold drops the first answer
test('boot: a second answer inside the hold does not lose the first', async () => {
    const two = mobile.mobileModel({ registries: [{ root: '/ws/fankeel', profiles: {}, sessions: ['g1', 'g2'].map((id) =>
        row({ sessionId: id, task: '等你 ' + id, pending: { questions: Q, at: Date.now() - 60e3, until: Date.now() + 600e3 } })) }] }, Date.now(), 'h');
    const page = boot({ hash: '#/ask', fetch: (url) => (url === '/station/mobile.json' ? reply(200, two) : reply(201, '')) });
    await settle();
    page.fire('click', tap({ 'data-action': 'open-gate', 'data-id': 'g1' }));
    page.fire('submit', submit(sheetForm('g1')));
    page.second();
    page.fire('click', tap({ 'data-action': 'open-gate', 'data-id': 'g2' }));
    page.fire('submit', submit(sheetForm('g2')));
    for (let i = 0; i < 6; i++) page.second();
    await settle();
    const ids = page.calls.filter((c) => c.url === '/answer').map((c) => String(c.init.body).match(/id=(g\d)/)[1]).sort();
    assert.deepEqual(ids, ['g1', 'g2']);
});

// red when: a refused or lost POST /answer leaves the sheet closed with no reason on its line
for (const [name, fetch, want] of [
    ['refused', (url) => (url === '/answer' ? reply(409, 'gate closed') : routed(url)), /測站沒收下（409）：gate closed/],
    ['lost', (url) => (url === '/answer' ? Promise.reject(new Error('lost')) : routed(url)), /沒送到：可以再按一次/],
]) {
    test('boot: a ' + name + ' answer opens the sheet again with the reason on its line', async () => {
        const line = { textContent: '' };
        const page = boot({ hash: '#/ask', fetch: (url) => fetch(url), query: (s) => (s === '#gate-card .gc-st' ? line : null) });
        await settle();
        page.fire('click', tap({ 'data-action': 'open-gate', 'data-id': 'g1' }));
        page.fire('submit', submit(sheetForm('g1')));
        for (let i = 0; i < 5; i++) page.second();
        await settle();
        assert.equal(page.posts(), 1);
        assert.match(page.app.innerHTML, /data-block="m-ask-sheet"/);
        assert.doesNotMatch(page.app.innerHTML, /m-undo/);
        assert.match(line.textContent, want);
    });
}
