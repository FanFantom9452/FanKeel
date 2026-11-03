'use strict';
// mobile-compact design §1 and §2 (.fankeel/build/task-20261103T191422/design.md): on the home and
// 等你 lists a gate card is one button (data-action="open-gate") with no answer on it, the answer
// sheet it opens lists every option's description, and the 等你 badge, the header counts and the
// group counts all come from one list, so two numbers for the same thing always agree.
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../assets/station/mobile.js');
const mobile = require('../lib/mobile.js');

const NOW = Date.parse('2026-11-04T03:02:00.000Z');
const Q = [{ question: '核准這份 design？', multiSelect: false, options: [
    { label: '核准，進 plan (Recommended)', description: '照 mockup 改三個檔' },
    { label: '改 mockup', description: '回 design 再調一輪' }] }];
const row = (o) => Object.assign({
    sessionId: 's', task: 't', project: '', stage: 'build', route: ['survey', 'build'], state: 'live', updated: NOW - 60e3,
    ended: null, cost: null, agentCost: null, stages: [], pending: null, gateAt: null, claims: [], notes: [],
}, o);
const model = (sessions) => ({ registries: [{ root: '/ws/fankeel', profiles: {}, sessions }] });
const held = { questions: Q, at: NOW - 60e3, until: NOW + 600e3 };
// Two live gates, one idle session, one stopped session still holding its gate.
const M = mobile.mobileModel(model([
    row({ sessionId: 'g1', task: '等你一', pending: held }),
    row({ sessionId: 'g2', task: '等你二', stage: 'design', pending: held }),
    row({ sessionId: 'run1', task: '停一下' }),
    row({ sessionId: 'down1', task: '停了在等', state: 'down', pending: held }),
]), NOW, 'h');
const APP = (extra) => Object.assign({ mode: 'app', open: {} }, extra);
const home = (ui) => P.screen(M, P.parseRoute('#/'), NOW, APP(ui));
const ask = (ui) => P.screen(M, P.parseRoute('#/ask'), NOW, APP(ui));
const cards = (html) => html.match(/<div class="qkw" data-row="[^"]*">[\s\S]*?<\/button><\/div>/g) || [];
const groupN = (html, name) => {
    const m = new RegExp('data-block="' + name + '"><p class="gh">[\\s\\S]*?<span class="n">(\\d+)</span>').exec(html);
    return m ? Number(m[1]) : 0;
};
const sumN = (html, cls) => {
    const m = new RegExp('<span class="' + cls + '"><b>(\\d+)</b>').exec(html);
    return m ? Number(m[1]) : 0;
};

// red when: a list gate card grows an option button or loses data-action="open-gate"
test('home and 等你: every gate card is one open-gate button with no answer on it', () => {
    for (const html of [home(), ask()]) {
        const list = cards(html);
        assert.equal(list.length, 3, 'g1, g2 and down1');
        for (const c of list) {
            assert.equal((c.match(/<button\b/g) || []).length, 1, c);
            assert.match(c, /<button type="button" class="qk qb" data-action="open-gate" data-id="[^"]+" aria-haspopup="dialog"/);
            assert.doesNotMatch(c, /class="opt"|<input|<form/);
            assert.match(c, /2 個選項 ›/);
            assert.match(c, /<span class="qk-q">.*核准這份 design？/);
        }
        assert.doesNotMatch(html, /class="opt"/);
        assert.doesNotMatch(html, /data-block="m-ask-sheet"/);
    }
});

// red when: the sheet drops an option's description or loses its close and its send
test('{gate: id}: the m-ask-sheet lists every option with its full description, a close and a send', () => {
    for (const html of [home({ gate: 'g1' }), ask({ gate: 'g1' })]) {
        const sheet = html.slice(html.indexOf('data-block="m-ask-sheet"'));
        assert.ok(sheet.length > 30, 'the sheet is drawn');
        assert.match(sheet, /<span class="opt-d">照 mockup 改三個檔<\/span>/);
        assert.match(sheet, /<span class="opt-d">回 design 再調一輪<\/span>/);
        assert.match(sheet, /<form class="qsh-f gopts" id="gate-card" data-id="g1" aria-labelledby="qsh-t">/);
        assert.match(sheet, /data-act="gate-x"/);
        assert.match(sheet, /<button type="submit" class="cta" data-action="answer">送出答案<\/button>/);
        assert.match(sheet, /id="gc-own0" data-own="0"/);
    }
    assert.doesNotMatch(home({ gate: 'nope' }), /m-ask-sheet/);
});

// red when: the badge, the header or a group counts from a list of its own
test('the 等你 badge equals mobileModel\'s gates; the header counts equal the group counts', () => {
    assert.equal(M.gates.length, 3);
    for (const html of [home(), ask(), P.screen(M, P.parseRoute('#/done'), NOW, APP())]) {
        const badge = /<b class="tab-n"[^>]*>(\d+)<\/b>/.exec(html);
        assert.ok(badge, 'a badge while something waits');
        assert.equal(Number(badge[1]), M.gates.length);
        assert.match(html, /data-block="m-tab-badge"/);
    }
    const h = home();
    assert.equal(sumN(h, 'a'), groupN(h, 'm-home-ask') + groupN(h, 'm-home-gone'));
    assert.equal(sumN(h, 'a'), 3);
    assert.equal(sumN(h, 'r'), groupN(h, 'm-row-compact'));
    assert.equal(sumN(h, 'i'), groupN(h, 'm-home-idle'));
    assert.equal(sumN(h, 'i'), 1);
    const none = P.screen(Object.assign({}, M, { tasks: [], stopped: [], gates: [] }), P.parseRoute('#/'), NOW, APP());
    assert.doesNotMatch(none, /class="tab-n"/, 'no badge at 0');
});

// red when: a session row stops being the one-line compact row with a 48px expander
test('a session row is the compact row: title line, project · stage · state line, the expander only with more', () => {
    const live = mobile.mobileModel(model([row({ sessionId: 'r', task: '修改 mobile 手機頁畫面設計', project: 'fankeel', updated: NOW - 5e3 })]), NOW, 'h');
    live.tasks[0].state = 'running';
    const plain = P.screen(live, P.parseRoute('#/'), NOW, APP());
    assert.match(plain, /<div class="cr go" data-row="h\/r"><a class="cr-a" href="#\/s\/r"><span class="cr-b"><span class="cr-1"><span class="cr-t">修改 mobile 手機頁畫面設計<\/span><time>/);
    assert.match(plain, /<span class="cr-2"><span class="av"[^>]*>[^<]*<\/span><span class="pj">fankeel<\/span><span class="sep">·<\/span>/);
    assert.match(plain, /<span class="cr-go" aria-hidden="true">/);
    assert.doesNotMatch(plain, /sc-tog|class="sc /);
    live.tasks[0].last = { role: 'desktop', text: '跑測試', at: NOW };
    const more = P.screen(live, P.parseRoute('#/'), NOW, APP());
    assert.match(more, /<button type="button" class="cr-x" data-act="fold" data-key="sc:r" aria-expanded="false"/);
    assert.match(P.screen(live, P.parseRoute('#/'), NOW, APP({ open: { 'sc:r': true } })), /<div class="cr-more"><p class="sm-last">/);
});

// red when: the 等你 empty state loses its why or its way to the running list
test('等你 with nothing waiting: the empty block says why and links to what runs', () => {
    const live = mobile.mobileModel(model([row({ sessionId: 'r' })]), NOW, 'h');
    live.tasks[0].state = 'running';
    const html = P.screen(live, P.parseRoute('#/ask'), NOW, APP());
    assert.match(html, /<div class="empty" data-block="m-ask-empty"><h2>沒有在等你答的<\/h2><p>/);
    assert.match(html, /<a class="ghost" href="#\/">看 1 個在跑的<\/a>/);
});

// red when: the undo toast stops naming what was sent or loses 復原
test('{undo}: the m-undo toast names the answer and the task, counts down, and offers 復原', () => {
    const html = home({ undo: { label: '核准，進 plan', task: '等你一', s: 5 } });
    assert.match(html, /<div class="ut" role="status" data-block="m-undo">.*已送出<b>「核准，進 plan」<\/b>給 等你一.*<span class="ut-s">5 秒<\/span><button type="button" data-act="undo">復原<\/button><\/div>/);
    assert.doesNotMatch(home(), /m-undo/);
});

// red when: the machine sheet loses 全部, the 正在看 mark, switch-machine or 新增電腦
test('the machine sheet: 全部, one row a paired computer with the one being looked at marked, then 新增電腦', () => {
    const two = Object.assign({}, M, { machines: [
        { name: 'h', state: 'on', me: true, n: 4 },
        { name: 'lab', state: 'on', paired: NOW - 864e5, n: 2 },
        { name: 'far', state: 'unpaired', url: 'https://far.ts.net:8443' }] });
    const html = P.screen(two, P.parseRoute('#/?m=lab'), NOW, APP({ sheet: true }));
    assert.match(html, /<section class="rs mms" role="dialog" aria-modal="true" aria-labelledby="mms-t" data-block="m-machine-sheet">/);
    assert.match(html, /<a class="cr-a" href="#\/" data-action="switch-machine"[^>]*><span class="cr-b"><span class="cr-1"><span class="mms-allt">全部<\/span>/);
    assert.match(html, /<div class="cr cur"><a class="cr-a" href="#\/\?m=lab" data-action="switch-machine" aria-current="true"/);
    assert.match(html, /<span class="mms-cur">.*正在看<\/span>/);
    assert.equal((html.match(/data-action="switch-machine"/g) || []).length, 3);
    assert.match(html, /<button type="button" class="cr-a mms-new" data-act="repair">.*新增電腦.*掃桌機測站上的 QR，或輸入配對碼/);
    assert.match(html, /<div class="cr up">.*far.*data-act="fold" data-key="mm:far"/);
    assert.match(P.screen(two, P.parseRoute('#/'), NOW, APP({ sheet: true, open: { 'mm:far': true } })), /<form class="mm-pair" data-peer-form="far.ts.net">/);
    assert.match(html, /<a class="rs-row" href="\/\?full=1#\/settings">/);
});
