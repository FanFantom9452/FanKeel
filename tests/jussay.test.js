'use strict';
// lib/jussay.js — whether this computer has JUSSAY (docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md §13),
// and scripts/station.js putting the answer on phone.json and mobile.json.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const jussay = require('../lib/jussay.js');

const has = (...paths) => (p) => paths.includes(p);

test('a jussay executable in a PATH directory counts; the first directory that has it wins', () => {
    const env = { PATH: '/usr/bin:/opt/jussay/bin:/home/u/bin' };
    assert.deepEqual(jussay.detect(env, has('/opt/jussay/bin/jussay', '/home/u/bin/jussay'), 'linux'), { installed: true, at: '/opt/jussay/bin/jussay' });
});

test('on Windows PATH (or Path) splits on ; and jussay.exe, .cmd or .bat counts', () => {
    const env = { Path: 'C:\\Windows;C:\\Tools\\Jussay' };
    assert.deepEqual(jussay.detect(env, has('C:\\Tools\\Jussay\\jussay.cmd'), 'win32'), { installed: true, at: 'C:\\Tools\\Jussay\\jussay.cmd' });
});

test('JUSSAY_HOME naming a path that exists counts before PATH is looked at', () => {
    const env = { JUSSAY_HOME: 'D:\\apps\\jussay', PATH: '' };
    assert.deepEqual(jussay.detect(env, has('D:\\apps\\jussay'), 'win32'), { installed: true, at: 'D:\\apps\\jussay' });
});

test('JUSSAY_HOME naming a missing path, and no jussay on PATH, is not installed', () => {
    const env = { JUSSAY_HOME: 'D:\\gone', PATH: 'C:\\Windows' };
    assert.deepEqual(jussay.detect(env, has(), 'win32'), { installed: false, at: null });
    assert.deepEqual(jussay.detect({}, has(), 'linux'), { installed: false, at: null });
});

test('installed() looks once per TTL and again after it; a check that throws is null, not false, and is not remembered', () => {
    jussay.forget();
    let n = 0;
    const look = () => { n++; return { installed: true, at: 'x' }; };
    assert.equal(jussay.installed(1000, look), true);
    assert.equal(jussay.installed(1000 + jussay.TTL - 1, look), true);
    assert.equal(n, 1);
    assert.equal(jussay.installed(1000 + jussay.TTL, look), true);
    assert.equal(n, 2);
    jussay.forget();
    assert.equal(jussay.installed(5000, () => { throw new Error('EPERM'); }), null);
    assert.equal(jussay.installed(5001, () => ({ installed: false, at: null })), false, 'a null is not remembered: 重新偵測 JUSSAY looks again');
    jussay.forget();
});

test('scripts/station.js puts the flag on phone.json and mobile.json, both through lib/jussay.js', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'station.js'), 'utf8');
    const handler = (route) => {
        const at = src.indexOf("url.pathname === '" + route + "'");
        assert.ok(at > 0, route);
        const rest = src.slice(at);
        return rest.slice(0, rest.search(/\r?\n {8}\}\r?\n/));
    };
    assert.match(src, /const jussay = require\('\.\.\/lib\/jussay\.js'\);/);
    assert.match(handler('/station/phone.json'), /got\.jussay = jussay\.installed\(\);/);
    assert.match(handler('/station/mobile.json'), /body\.jussay = jussay\.installed\(\);/);
});

test('the station reference names the jussay key of phone.json and of mobile.json', () => {
    const doc = fs.readFileSync(path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'station.md'), 'utf8');
    assert.match(doc, /`phone\.json` also carries `jussay`: `true` when/);
    assert.match(doc, /`lib\/jussay\.js:\d+`, `function installed\(now = Date\.now\(\), look = detect\) \{`/);
    assert.match(doc, /`mobile\.json` carries the same `jussay`/);
});
