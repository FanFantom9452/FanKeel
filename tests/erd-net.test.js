'use strict';
// audit-12（docs/90-agent/todo/audit-12.md）：lib/erd.js 畫圖時不開任何網路連線。spy 先對自己開一條
// 連線證明它接得到，再在 spy 底下重新載入 erd.js、畫一張有連線與一張退成格線的圖；
// 拿掉 spy 的任何一個註冊，自我檢查那一步就紅，不會假綠。寫法照 tests/schema-redline.test.js:190。
const test = require('node:test');
const assert = require('node:assert/strict');
const net = require('node:net');
const fs = require('node:fs');
const path = require('node:path');

const SHOP = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'erd', 'shop.json'), 'utf8'));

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
// 自我檢查：三個入口各開一條，立刻關掉，不等回應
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

test('lib/erd.js loads and draws without opening a socket, and requires no network or database module', async () => {
    const { calls, restore } = spy();
    try {
        canary(calls);
        delete require.cache[require.resolve('../lib/erd.js')];
        const erd = require('../lib/erd.js');
        const r = await erd.renderErd(SHOP, { schema: 'public', highlight: ['public.orders'] });
        assert.equal(r.tables, 4);
        assert.match(r.svg, /^<svg /);
        const grid = await erd.renderErd(SHOP, { schema: 'public', highlight: [], maxExpand: 1 });
        assert.equal(grid.fallback, true);
        assert.equal(erd.foreignKeys(Object.values(SHOP).filter((t) => t.schema === 'public')).length, 3);
        assert.deepEqual(calls, []);
    } finally {
        restore();
    }
    const NET = /require\(\s*['"](node:)?(net|http|https|http2|tls|dgram)['"]\s*\)/;
    const DRIVER = /require\(\s*['"](pg|postgres|mysql2?|sqlite3|better-sqlite3|mssql|tedious|oracledb|mongodb)['"]\s*\)/;
    const src = fs.readFileSync(path.join(__dirname, '..', 'lib', 'erd.js'), 'utf8');
    assert.ok(!NET.test(src) && !DRIVER.test(src), 'lib/erd.js requires a network or database module');
});
