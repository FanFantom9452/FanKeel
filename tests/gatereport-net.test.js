'use strict';
// audit-12（docs/90-agent/todo/audit-12.md）：lib/gatereport.js 讀 verify gate 時不開任何網路連線，
// 連同它背景排版的 ERD。lib/schema-redline.js 換成固定回答（它有自己的 spy，tests/schema-redline.test.js:190），
// gatereport 與 erd 在 spy 底下重新載入。spy 先對自己開一條連線證明接得到，拿掉註冊時不會假綠。
const test = require('node:test');
const assert = require('node:assert/strict');
const net = require('node:net');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const profile = require('../lib/profile.js');

const SHOP = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'erd', 'shop.json'), 'utf8'));
const col = (type, nullable) => ({ type, nullable, default: null });
const RED_FILE = require.resolve('../lib/schema-redline.js');
require.cache[RED_FILE] = { id: RED_FILE, filename: RED_FILE, loaded: true, children: [], paths: [], exports: {
    redline: () => ({ path: 'db/schema.jsonl', base: '', stale: false, staleWhy: null, tables: SHOP, added: [], removed: [],
        changed: [{ kind: 'column', schema: 'public', table: 'orders', column: 'total', from: col('integer', false), to: col('numeric(12,2)', false) }] }),
} };
const TASK = '.fankeel/build/task-20260911T100000';
const DATA = { stage: 'verify', started: '2026-09-11T10:00:00.000Z', moves: [['verify', 1]] };

function seeded() {
    const r = tmp('fankeel-gatereport-net-');
    const env = Object.assign({}, process.env, {
        GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.invalid', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.invalid',
        GIT_AUTHOR_DATE: '2026-09-11T09:00:00Z', GIT_COMMITTER_DATE: '2026-09-11T09:00:00Z',
    });
    const git = (...args) => execFileSync('git', ['-c', 'commit.gpgsign=false', ...args], { cwd: r, env, windowsHide: true, encoding: 'utf8' }).trim();
    git('init', '-q');
    fs.writeFileSync(path.join(r, 'a.txt'), 'a\n');
    git('add', 'a.txt');
    git('commit', '-q', '-m', 'base');
    fs.mkdirSync(path.dirname(profile.projectFile(r)), { recursive: true });
    fs.writeFileSync(profile.projectFile(r), JSON.stringify({ 'schema.snapshot': 'db/schema.jsonl' }) + '\n');
    const dir = path.join(r, TASK);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'verify.md'), '- the gate reads offline — held\nthen AskUserQuestion\n');
    return r;
}
function spy() {
    const calls = [];
    const saved = { proto: net.Socket.prototype.connect, connect: net.connect, createConnection: net.createConnection };
    net.Socket.prototype.connect = function (...a) { calls.push('Socket.connect'); return saved.proto.apply(this, a); };
    net.connect = (...a) => { calls.push('net.connect'); return saved.connect(...a); };
    net.createConnection = (...a) => { calls.push('net.createConnection'); return saved.createConnection(...a); };
    const restore = () => {
        net.Socket.prototype.connect = saved.proto;
        net.connect = saved.connect;
        net.createConnection = saved.createConnection;
    };
    return { calls, restore };
}
function canary(calls) {
    for (const open of [() => net.connect({ host: '127.0.0.1', port: 9 }), () => net.createConnection({ host: '127.0.0.1', port: 9 }),
        () => new net.Socket().connect({ host: '127.0.0.1', port: 9 })]) {
        const s = open();
        s.on('error', () => {});
        s.destroy();
    }
    assert.ok(calls.includes('net.connect') && calls.includes('net.createConnection') && calls.includes('Socket.connect'),
        'the spy saw ' + JSON.stringify(calls) + '; with a registration removed it would be blind');
    calls.length = 0;
}

test('lib/gatereport.js reads a verify gate and lays its ERD out without opening a socket', async () => {
    const r = seeded();
    const { calls, restore } = spy();
    try {
        canary(calls);
        for (const f of ['gatereport.js', 'erd.js']) delete require.cache[require.resolve('../lib/' + f)];
        const { read, erdSettled } = require('../lib/gatereport.js');
        const first = read(r, DATA).parts;
        assert.deepEqual(first.redline.rows.map((x) => x.key), ['public.orders']);
        assert.equal(first.erd.pending, true);
        await erdSettled();
        const erd = read(r, DATA).parts.erd;
        assert.equal(erd.open, 'public');
        assert.match(erd.schemas.find((s) => s.schema === 'public').svg, /^<svg /);
        assert.deepEqual(calls, []);
    } finally {
        restore();
    }
    const NET = /require\(\s*['"](node:)?(net|http|https|http2|tls|dgram)['"]\s*\)/;
    const DRIVER = /require\(\s*['"](pg|postgres|mysql2?|sqlite3|better-sqlite3|mssql|tedious|oracledb|mongodb)['"]\s*\)/;
    const src = fs.readFileSync(path.join(__dirname, '..', 'lib', 'gatereport.js'), 'utf8');
    assert.ok(!NET.test(src) && !DRIVER.test(src), 'lib/gatereport.js requires a network or database module');
});
