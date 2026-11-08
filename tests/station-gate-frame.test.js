'use strict';
// The gate page's frame, /f/<id>/gate (assets/station/gate-frame.js; design
// 2026-10-21-station-redesign §5): a head with no tabs, the report station.js
// drew in the main column, the question in a sticky side column; an option
// shows its label, its description opens on click, number keys pick, and an
// open dialog or a focused field swallows the keys. FK_FOCUS.page in
// assets/station/focus-page.js calls frame() with { session, gate, tasks, reportHtml, shellsHtml }.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { page, stringsLeft } = require('./station-module.js');

const SID = 'dddddddd-4444-4444-8444-444444444444';
const S = { id: SID, task: 'Gate frame', project: 'fankeel', pkey: 'F:\\ws/fankeel', state: 'live', stage: 'plan',
    route: ['survey', 'design', 'plan', 'build', 'land'], gateAt: Date.parse('2026-10-20T10:00:00.000Z') };
const GATE = { stage: 'plan', gate: { next: 'build the twelve tasks', questions: [{ question: 'Go to build?', header: 'plan', options: [
    { label: 'build (Recommended)', description: 'Approve the plan and start build.' },
    { label: 'rewrite', description: 'Send the plan back.' },
    { label: 'pause', description: '' }] }] } };
const REPORT = '<section class="panel pv gv gr" data-block="gate-report">REPORT</section>';
const SHELLS = '<section data-block="focus-shells">SHELLS</section>';
const boot = () => page(['gate-frame.js'], { sessions: [S] }).M['gate-frame.js'];
const args = (extra) => Object.assign({ session: S, gate: GATE, tasks: [], reportHtml: REPORT, shellsHtml: SHELLS }, extra);
// A key event; `inField` puts its target inside a text field, which only
// the frame's own field selector finds.
const FIELD = 'input,textarea,select,[contenteditable]';
const key = (k, o) => Object.assign({ key: k, target: { closest: (sel) => (o && o.inField && sel === FIELD ? {} : null) }, preventDefault() {} }, o && o.mods);
const quiet = { querySelector: () => null };
const dialogOpen = { querySelector: (sel) => (sel === 'dialog[open]' ? {} : null) };

test('the frame is the whole tab: head without tabs, the shells, then the report beside the question', () => {
    const html = boot().frame(args());
    assert.ok(html.startsWith('<main class="fm gt-frame" data-block="gate-frame">'));
    assert.ok(html.endsWith('</main>'));
    assert.ok(!html.includes('role="tablist"') && !html.includes('subtabs'), 'no tabs');
    assert.ok(html.includes('<a class="gh-link" href="/#/s/' + SID + '"'));
    assert.ok(html.indexOf('data-block="gate-head"') < html.indexOf(SHELLS));
    assert.ok(html.indexOf(SHELLS) < html.indexOf('data-block="gate-question"'));
    assert.ok(html.indexOf('data-block="gate-question"') < html.indexOf('data-block="gate-reading"'));
    assert.ok(html.indexOf('data-block="gate-main"') < html.indexOf(REPORT));
    assert.ok(html.includes('<span class="of">3/5</span>'));
});

test('an option shows its label, the recommended one marked, and its description under it', () => {
    const html = boot().frame(args());
    assert.match(html, /<li data-gq="0-1" class="is-rec"><label class="gs-hit"><input class="gs-in" type="radio" name="gq0" value="1" data-gq-in="0">[\s\S]*?<span class="gt-l">build<span class="gt-rec">建議<\/span><\/span><\/label>/);
    assert.ok(!html.includes('(Recommended)'));
    assert.ok(html.includes('<p class="gt-d gs-lead">Approve the plan and start build.</p>'));
    assert.ok(html.includes('<h2 class="gt-q" id="gq-q">Go to build?</h2>'));
    assert.ok(html.includes('build the twelve tasks'));
    assert.ok(!html.includes('gq-opts') && !html.includes('class="gq-l"'), 'no station.css boxed-card classes');
});

test('a number key picks; the pick survives the repaint and belongs to this session only', () => {
    const G = boot();
    G.frame(args());
    assert.equal(G.onKey(key('2'), quiet), true);
    assert.match(G.frame(args()), /name="gq0" value="2" data-gq-in="0" checked/);
    const other = G.frame(args({ session: Object.assign({}, S, { id: 'eeeeeeee-5555-4555-8555-555555555555' }) }));
    assert.ok(!other.includes(' checked'));
});

test('a key is swallowed by an open dialog, a focused field, a modifier, or a number past the options', () => {
    const G = boot();
    G.frame(args());
    assert.equal(G.pickable(key('1'), quiet), true);
    assert.equal(G.pickable(key('1'), dialogOpen), false);
    assert.equal(G.pickable(key('1', { inField: true }), quiet), false);
    assert.equal(G.pickable(key('1', { mods: { ctrlKey: true } }), quiet), false);
    assert.equal(G.onKey(key('1'), dialogOpen), false);
    assert.equal(G.onKey(key('4'), quiet), false);
    assert.equal(G.onKey(key('x'), quiet), false);
    assert.ok(!G.frame(args()).includes(' checked'));
});

test('without a question the frame says so, and the page never sends an answer', () => {
    const html = boot().frame(args({ gate: null, shellsHtml: '' }));
    assert.ok(html.includes('報告裡沒有讀得出的 gate 問題'));
    assert.ok(!html.includes('data-gq='));
    const src = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'gate-frame.js'), 'utf8');
    assert.doesNotMatch(src, /fetch\(|XMLHttpRequest|sendBeacon/);
});

test('every string has English, and the frame has its rules in gate-frame.css', () => {
    assert.deepEqual(stringsLeft('gate-frame.js', boot().EN), []);
    const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'gate-frame.css'), 'utf8');
    for (const name of ['.gt-frame', '.gt-grid', '.gt-pin', 'position:sticky', '.gq-pick', '.gt-d', '.gt-more', 'prefers-reduced-motion']) assert.ok(css.includes(name), name);
});

// A document the frame listens on: its handlers by event type, one <li> per
// option with the parts paint() touches, the status line, and a dialog that
// can be open.
function fakeDoc(n) {
    const part = () => ({ attrs: {}, hidden: true, setAttribute(k, v) { this.attrs[k] = v; } });
    const lis = Array.from({ length: n }, (_, i) => {
        const cls = new Set(), parts = { '[data-gq-more]': part(), '.gt-d': part(), '[data-gq-pick]': part() };
        return { cls, parts, getAttribute: (a) => (a === 'data-gq' ? String(i + 1) : null),
            classList: { toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)) }, querySelector: (sel) => parts[sel] || null };
    });
    const D = { lis, on: {}, dialog: false, line: { textContent: '' } };
    D.addEventListener = (type, fn) => { D.on[type] = fn; };
    D.querySelectorAll = (sel) => (sel === '[data-gq]' ? lis : []);
    D.querySelector = (sel) => (sel === 'dialog[open]' && D.dialog ? {} : null);
    D.getElementById = (id) => (id === 'gq-line' ? D.line : null);
    return D;
}
const listening = () => { const G = boot(), D = fakeDoc(3); G.listen(D); G.frame(args()); return { G, D }; };

test('a new gate in the same session starts with no pick; the same gate keeps it', () => {
    const G = boot();
    G.frame(args());
    G.pick(0, 2);
    const asked = (q, stage) => ({ stage, gate: Object.assign({}, GATE.gate, { questions: [Object.assign({}, GATE.gate.questions[0], { question: q })] }) });
    assert.ok(!G.frame(args({ gate: asked('Go to land?', 'plan') })).includes(' checked'), 'new question');
    assert.ok(!G.frame(args({ gate: asked('Go to build?', 'build') })).includes(' checked'), 'new stage');
    assert.match(G.frame(args()), /name="gq0" value="2" data-gq-in="0" checked/);
});

test('the options render no further than the nine a number key can pick', () => {
    const options = Array.from({ length: 11 }, (_, i) => ({ label: 'o' + (i + 1), description: '' }));
    const html = boot().frame(args({ gate: { stage: 'plan', gate: { questions: [{ question: 'Which?', options }] } } }));
    assert.ok(html.includes('data-gq="0-9"'));
    assert.ok(!html.includes('data-gq="0-10"'));
});

test('the task title is three lines at most, with a button for the whole of it and touch-ready link rules', () => {
    const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'gate-frame.css'), 'utf8');
    assert.doesNotMatch(css, /\.gt-task\{[^}]*white-space:nowrap/);
    assert.match(css, /\.gt-frame \.gt-task \.gh-link\{[^}]*-webkit-line-clamp:3/);
    assert.match(css, /\.gt-frame \.gt-task\.is-full \.gh-link\{[^}]*-webkit-line-clamp:unset/);
    assert.match(css, /\.gh-link\{[^}]*touch-action:manipulation/);
    assert.match(css, /\.gh-link:active\{/);
    assert.match(css, /@media \(hover:hover\) and \(pointer:fine\)\{[^@]*\.gh-link:hover\{/);
    assert.doesNotMatch(css, /(^|\n)\.gh-link:hover/);
    assert.match(css, /\.gt-task-more:active\{/);
    const html = boot().frame(args());
    assert.match(html, /<h1 class="gt-task" data-block="gate-task"><a class="gh-link" href="[^"]*" title="Gate frame&#10;/);
    assert.match(html, /<button type="button" class="gt-task-more" data-gt-more aria-expanded="false" hidden>看完整標題<\/button><\/h1>/);
});

test('the title button shows only where the clamp cut the title, and a click toggles the whole title', () => {
    const { G, D } = listening();
    const mk = (scroll, client) => {
        const cls = new Set();
        const btn = { hidden: true, attrs: {}, textContent: '看完整標題', setAttribute(k, v) { this.attrs[k] = v; } };
        const h = { classList: { toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)), contains: (c) => cls.has(c) },
            querySelector: (s) => (s === '.gh-link' ? { scrollHeight: scroll, clientHeight: client } : s === '[data-gt-more]' ? btn : null) };
        btn.closest = (s) => (s === '.gt-task' ? h : null);
        return { h, btn, cls };
    };
    const cut = mk(120, 60), whole = mk(60, 60);
    G.diagrams({ querySelectorAll: (s) => (s === '.gt-task' ? [cut.h, whole.h] : []) });
    assert.equal(cut.btn.hidden, false);
    assert.equal(whole.btn.hidden, true);
    D.on.click({ target: { closest: (s) => (s === '[data-gt-more]' ? cut.btn : null) } });
    assert.ok(cut.cls.has('is-full'));
    assert.equal(cut.btn.attrs['aria-expanded'], 'true');
    assert.equal(cut.btn.textContent, '收回標題');
    D.on.click({ target: { closest: (s) => (s === '[data-gt-more]' ? cut.btn : null) } });
    assert.ok(!cut.cls.has('is-full'));
    assert.equal(cut.btn.attrs['aria-expanded'], 'false');
    assert.equal(cut.btn.textContent, '看完整標題');
});

test('a window resize re-measures the title, so the button follows a rotation', () => {
    const p = page(['gate-frame.js'], { sessions: [S] }), handlers = {};
    p.win.addEventListener = (type, fn) => { handlers[type] = fn; };
    const G = p.M['gate-frame.js'], D = fakeDoc(3);
    const link = { scrollHeight: 120, clientHeight: 120 };
    const btn = { hidden: true, attrs: {}, textContent: '看完整標題', setAttribute(k, v) { this.attrs[k] = v; } };
    const h = { classList: { toggle() {}, contains: () => false }, querySelector: (s) => (s === '.gh-link' ? link : s === '[data-gt-more]' ? btn : null) };
    btn.closest = (s) => (s === '.gt-task' ? h : null);
    D.querySelectorAll = (s) => (s === '.gt-task' ? [h] : []);
    G.listen(D);
    G.frame(args());
    assert.equal(typeof handlers.resize, 'function');
    handlers.resize();
    assert.equal(btn.hidden, true);
    link.scrollHeight = 200; link.clientHeight = 60;
    handlers.resize();
    assert.equal(btn.hidden, false);
    link.scrollHeight = 60;
    handlers.resize();
    assert.equal(btn.hidden, true);
});

test('station.css applies .btn:hover only where a pointer can hover, and gives a pressed state to the rest', () => {
    const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'station.css'), 'utf8');
    assert.doesNotMatch(css, /(^|\n)\.btn:hover\{/);
    assert.match(css, /@media \(hover:hover\) and \(pointer:fine\)\{\.btn:hover\{color:var\(--ink\);background:var\(--wash\)\}\}/);
    assert.match(css, /\n\.btn:active\{[^}]*background:var\(--wash\)/);
});
