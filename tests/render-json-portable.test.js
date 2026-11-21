'use strict';
// render-10（TODO 全表盤點 2026-11-21，F 組）：.fankeel/render.json 是 repo 裡的檔，
// 換到 worktree 或別台機器的 checkout 也要拍得到同一頁。所以任何 url 或 start 指令裡
// 都不能有磁碟路徑——磁碟代號加冒號再接分隔符，原樣或百分比編碼（F:\、F:/、F%3A%5C）。
// files 格不帶 project，交給 Files.tsx 取最近更新的 session 的專案。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const REPO = path.join(__dirname, '..');
const FILE = path.join(REPO, '.fankeel', 'render.json');
const text = () => fs.readFileSync(FILE, 'utf8');
const json = () => JSON.parse(text());

// 前面不是字母的單一字母、冒號（或 %3A）、再接 \ / %5C %2F：抓得到 F:\ 與 F%3A%5C，抓不到 http:// 與 html:not(。
const DRIVE = /(^|[^A-Za-z])[A-Za-z](?::|%3A)(?:\\|\/|%5C|%2F)/i;

function urlsOf(t) {
    const out = [];
    for (const p of t.pages) {
        out.push([p.name, p.url]);
        for (const [s, u] of Object.entries(p.states || {})) out.push([p.name + '__' + s, u]);
    }
    for (const o of t.origins || []) out.push(['origin ' + o.origin, String(o.start || '')]);
    return out;
}

test('the drive pattern catches a Windows path in a url, raw or encoded, and not an origin or a selector', () => {
    for (const bad of ['project=F%3A%5Cymlab%5Cfankeel', 'project=c%3a%2fwork', 'F:\\ymlab\\fankeel', 'file:///D:/x', 'C:/Users/x']) assert.match(bad, DRIVE, bad);
    for (const ok of ['http://127.0.0.1:28888/#/files?path=package.json&mode=content', 'html:not(.dark)', '../assets/station-v2/index.html', 'node scripts/station.js serve --detach']) assert.doesNotMatch(ok, DRIVE, ok);
});

test('no render.json url or start command names a disk path, so the file means the same in any checkout', () => {
    for (const [name, url] of urlsOf(json())) assert.doesNotMatch(url, DRIVE, name + ': ' + url);
});

test('render.json does not carry this checkout\'s own path in any form', () => {
    const t = text();
    for (const form of [REPO, encodeURIComponent(REPO), REPO.split(path.sep).join('/'), JSON.stringify(REPO).slice(1, -1)]) {
        assert.ok(!t.includes(form), 'render.json holds ' + form);
    }
});

test('the files cell opens package.json in content mode and leaves the project to the page', () => {
    const p = json().pages.find((x) => x.name === 'files');
    assert.ok(p, 'no files cell');
    const q = new URLSearchParams(p.url.split('#/files?')[1] || '');
    assert.equal(q.get('path'), 'package.json');
    assert.equal(q.get('mode'), 'content');
    assert.equal(q.get('project'), null, 'files names a project: ' + q.get('project'));
    assert.equal(p.ready, '.cm-content .cm-line');
});
