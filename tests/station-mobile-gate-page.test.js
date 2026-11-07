'use strict';

// phone-html-2: the phone draws the station's route for a gate's mockup page as
// a link in the chat, and as a button on the 關卡 pane.
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../assets/station/mobile.js');

const NOW = new Date(2026, 10, 8, 11, 2).getTime();
const ID = 'aaaaaaaa-2';
const PAGE = '/station/page/' + ID + '/.fankeel/build/m/mockup.html';
const Q = [{ question: '核准這份 design？', header: 'design', multiSelect: false, options: [{ label: '核准 (Recommended)', description: 'a' }, { label: '改', description: 'b' }] }];
const HOME = { host: 'sh-pro6000', at: NOW, gates: [], tasks: [], done: [] };
const APP = { mode: 'app' };
const gate = (page, chat) => ({ id: ID, root: '/w', task: 't', project: 'proj', stage: 'design', route: [], state: 'gate', attached: false, waiting: null,
    chat: chat || [], gate: { questions: Q, since: NOW - 60e3, until: NOW + 240e3, page }, background: [], at: NOW });

test('the chat turns the station route for a page into a link that opens in a new tab', () => {
    const html = P.screen(HOME, P.parseRoute('#/s/' + ID), NOW, APP, gate(PAGE, [{ role: 'assistant', text: '開 ' + PAGE + ' 看', at: NOW }]));
    assert.match(html, /開 <a class="pg-link" href="\/station\/page\/aaaaaaaa-2\/\.fankeel\/build\/m\/mockup\.html" target="_blank" rel="noopener">\/station\/page\/aaaaaaaa-2\/\.fankeel\/build\/m\/mockup\.html<\/a> 看/);
});

test('a path that merely looks like the route inside a word, or a script, is not made a link', () => {
    const html = P.screen(HOME, P.parseRoute('#/s/' + ID), NOW, APP, gate(null, [{ role: 'assistant', text: 'x/station/page/a/b.html and <script>1</script>', at: NOW }]));
    assert.doesNotMatch(html, /pg-link/);
    assert.doesNotMatch(html, /<script>/);
});

test('the 關卡 pane lists the page links its questions and option notes carry, each clickable, once', () => {
    const g = gate(null);
    g.gate.questions = [{ question: '看 ' + PAGE + ' 再答', header: 'design', multiSelect: false, options: [{ label: '核准', description: '圖在 ' + PAGE }, { label: '改', description: 'b' }] }];
    const html = P.screen(HOME, P.parseRoute('#/s/' + ID + '/gate'), NOW, APP, g);
    assert.match(html, /<p class="gt-links"><a class="pg-link" href="\/station\/page\/aaaaaaaa-2\/\.fankeel\/build\/m\/mockup\.html" target="_blank" rel="noopener">mockup\.html<\/a><\/p>/);
    assert.equal((html.match(/class="pg-link"/g) || []).length, 1);
    assert.doesNotMatch(P.screen(HOME, P.parseRoute('#/s/' + ID + '/gate'), NOW, APP, gate(null)), /gt-links/);
});

test('the 關卡 pane opens the mockup page from a button named for the file; with no page there is no button', () => {
    const withPage = P.screen(HOME, P.parseRoute('#/s/' + ID + '/gate'), NOW, APP, gate(PAGE));
    assert.match(withPage, /<a class="ghost" href="\/station\/page\/aaaaaaaa-2\/\.fankeel\/build\/m\/mockup\.html" target="_blank" rel="noopener">[\s\S]*?mockup\.html<\/a>/);
    assert.ok(withPage.indexOf('class="ghost"') < withPage.indexOf('class="ov-end"'), 'the button sits above 去答');
    assert.doesNotMatch(P.screen(HOME, P.parseRoute('#/s/' + ID + '/gate'), NOW, APP, gate(null)), /class="ghost"/);
});

const chatHtml = (text) => P.screen(HOME, P.parseRoute('#/s/' + ID), NOW, APP, gate(null, [{ role: 'assistant', text, at: NOW }]));
const LINK = '/station/page/aaaaaaaa-2/m/y.html';

test('a sentence-ending dot or comma stays outside the chat link', () => {
    assert.match(chatHtml('see ' + LINK + '.'), new RegExp('href="' + LINK + '" target="_blank" rel="noopener">' + LINK + '</a>\\.'));
    assert.match(chatHtml('see ' + LINK + ', ok'), new RegExp('href="' + LINK + '" [^>]*>' + LINK + '</a>, ok'));
});

test('a quote or paren after the chat link never enters its href or text', () => {
    const html = chatHtml('("see ' + LINK + '")');
    assert.match(html, new RegExp('href="' + LINK + '" [^>]*>' + LINK + '</a>&quot;\\)'));
    assert.doesNotMatch(html, /href="[^"]*&quot;/);
});

test('an ampersand in a chat link is escaped in href and text', () => {
    const html = chatHtml('see ' + LINK + '?a=1&b=2 ok');
    assert.match(html, /href="[^"]*\?a=1&amp;b=2"[^>]*>[^<]*\?a=1&amp;b=2<\/a> ok/);
});

test('the 關卡 pane escapes & in a question URL: link href and text', () => {
    const g = gate(null);
    g.gate.questions = [{ question: '看 /station/page/aaaaaaaa-2/m/a&b.html 再答', header: 'd', multiSelect: false, options: [{ label: 'x', description: 'y' }] }];
    const html = P.screen(HOME, P.parseRoute('#/s/' + ID + '/gate'), NOW, APP, g);
    assert.match(html, /<a class="pg-link" href="\/station\/page\/aaaaaaaa-2\/m\/a&amp;b\.html"[^>]*>a&amp;b\.html<\/a>/);
});

test('the 關卡 mockup button escapes & and a quote in the page name: href and text', () => {
    const html = P.screen(HOME, P.parseRoute('#/s/' + ID + '/gate'), NOW, APP, gate('/station/page/aaaaaaaa-2/m/a&b"c.html'));
    assert.match(html, /<a class="ghost" href="\/station\/page\/aaaaaaaa-2\/m\/a&amp;b&quot;c\.html"[^>]*>[\s\S]*?a&amp;b&quot;c\.html<\/a>/);
});

test('the 關卡 mockup button is skipped when the question text already links the same page', () => {
    const g = gate(PAGE);
    g.gate.questions = [{ question: '看 ' + PAGE + ' 再答', header: 'design', multiSelect: false, options: [{ label: '核准', description: 'a' }, { label: '改', description: 'b' }] }];
    const html = P.screen(HOME, P.parseRoute('#/s/' + ID + '/gate'), NOW, APP, g);
    assert.equal((html.match(/class="pg-link"/g) || []).length, 1);
    assert.doesNotMatch(html, /class="ghost"/);
});
