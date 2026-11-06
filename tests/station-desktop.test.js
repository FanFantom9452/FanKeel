'use strict';
// lib/desktop.js and lib/live.js for the station's accounts
// (docs/90-agent/plans/2026-11-06-station-accounts.md Task 1): Claude Desktop's
// per-account list read by directory alone, a session file read for its title,
// and the account a config dir is signed in to.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const desktop = require('../lib/desktop.js');
const live = require('../lib/live.js');
const tmp = require('./tmp.js');

const ACC_C = 'cccccccc-0000-4000-8000-00000000000c';
const ACC_D = 'dddddddd-0000-4000-8000-00000000000d';
const ORG = '0e0e0e0e-0000-4000-8000-0000000000ee';

function deskRoot() {
    const root = tmp('fankeel-desktop-');
    const put = (account, id, body) => {
        const dir = path.join(root, account, ORG);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, id + '.json'), JSON.stringify(Object.assign({ sessionId: id }, body)));
    };
    put(ACC_C, 'local_x', { cliSessionId: 'cli-x', cwd: 'D:\\work\\x', title: '記帳語音輸入的錯字', model: 'claude-opus-5-5', lastActivityAt: 1792019652972, isArchived: false });
    put(ACC_D, 'local_y', { title: 'other' });
    fs.writeFileSync(path.join(root, ACC_D, ORG, 'notes.txt'), 'not a session');
    return root;
}

test('index maps each local_<id> to the account folder it sits under, from readdir alone', () => {
    const idx = desktop.index([deskRoot()]);
    assert.deepEqual([...idx.keys()].sort(), ['local_x', 'local_y']);
    assert.equal(idx.get('local_x').account, ACC_C);
    assert.equal(idx.get('local_y').account, ACC_D);
    assert.ok(idx.get('local_x').file.endsWith(path.join(ACC_C, ORG, 'local_x.json')));
});

test('index of nothing, or of a root that is not there, is empty', () => {
    assert.equal(desktop.index([]).size, 0);
    assert.equal(desktop.index([path.join(tmp('fankeel-desktop-none-'), 'missing')]).size, 0);
    assert.equal(desktop.index(undefined).size, 0);
});

test('readSession takes the fields the station reads, and null from a file that does not parse', () => {
    const root = deskRoot();
    const got = desktop.readSession(desktop.index([root]).get('local_x').file);
    assert.deepEqual(got, { title: '記帳語音輸入的錯字', cwd: 'D:\\work\\x', model: 'claude-opus-5-5', cliSessionId: 'cli-x', lastActivityAt: 1792019652972, isArchived: false });
    const bad = path.join(root, 'bad.json');
    fs.writeFileSync(bad, '{not json');
    assert.equal(desktop.readSession(bad), null);
});

test('readSession reads isArchived only as a strict true and lastActivityAt only as a finite number', () => {
    const dir = tmp('fankeel-desktop-');
    const a = path.join(dir, 'a.json');
    fs.writeFileSync(a, JSON.stringify({ isArchived: true, lastActivityAt: 'yesterday' }));
    const got = desktop.readSession(a);
    assert.equal(got.isArchived, true);
    assert.equal(got.lastActivityAt, null);
    const b = path.join(dir, 'b.json');
    fs.writeFileSync(b, JSON.stringify({ isArchived: 'true' }));
    assert.equal(desktop.readSession(b).isArchived, false);
});

test('defaultRoots finds both Windows layouts under LOCALAPPDATA, and nothing without it', () => {
    const local = tmp('fankeel-localappdata-');
    const a = path.join(local, 'Claude-Data', 'claude_pzs8sxrjxfjjc', 'claude-code-sessions');
    const b = path.join(local, 'Packages', 'Claude_pzs8sxrjxfjjc', 'LocalCache', 'Roaming', 'Claude', 'claude-code-sessions');
    fs.mkdirSync(a, { recursive: true });
    fs.mkdirSync(b, { recursive: true });
    fs.mkdirSync(path.join(local, 'Claude-Data', 'claude_empty'), { recursive: true });
    assert.deepEqual(desktop.defaultRoots({ LOCALAPPDATA: local }).sort(), [a, b].sort());
    assert.deepEqual(desktop.defaultRoots({}), []);
});

test('runningSessions keeps hostSessionId, empty when the file has none', () => {
    const cfg = tmp('fankeel-live-host-');
    fs.mkdirSync(path.join(cfg, 'sessions'));
    fs.writeFileSync(path.join(cfg, 'sessions', '1.json'), JSON.stringify({ pid: process.pid, sessionId: 's-desk', hostSessionId: 'local_x', entrypoint: 'claude-desktop' }));
    fs.writeFileSync(path.join(cfg, 'sessions', '2.json'), JSON.stringify({ pid: process.pid, sessionId: 's-cli', entrypoint: 'cli' }));
    const by = Object.fromEntries(live.runningSessions(cfg).map((r) => [r.sessionId, r.hostSessionId]));
    assert.deepEqual(by, { 's-desk': 'local_x', 's-cli': '' });
});

test('accountOf reads oauthAccount.accountUuid from the dir own .claude.json', () => {
    const cfg = tmp('fankeel-acct-');
    const home = tmp('fankeel-acct-home-');
    fs.writeFileSync(path.join(cfg, '.claude.json'), JSON.stringify({ oauthAccount: { accountUuid: ACC_C, emailAddress: 'x@y' } }));
    assert.equal(live.accountOf(cfg, home), ACC_C);
});

test('accountOf falls back to the home .claude.json only for the default .claude dir', () => {
    const home = tmp('fankeel-acct-home-');
    fs.mkdirSync(path.join(home, '.claude'));
    fs.writeFileSync(path.join(home, '.claude.json'), JSON.stringify({ oauthAccount: { accountUuid: ACC_D } }));
    assert.equal(live.accountOf(path.join(home, '.claude'), home), ACC_D);
    const other = tmp('fankeel-acct-other-');
    assert.equal(live.accountOf(other, home), null, 'another dir does not borrow the home file');
    fs.writeFileSync(path.join(other, '.claude.json'), '{broken');
    assert.equal(live.accountOf(other, home), null);
    assert.equal(live.accountOf('', home), null);
});
