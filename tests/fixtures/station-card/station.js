#!/usr/bin/env node
'use strict';
// One session whose records directory holds tests/fixtures/station-card/card.md (the handoff-sweep
// 共用介面 card shape), so the work page draws the new task card, and an open verify gate, so the
// card's 還欠 gate link can be walked. .fankeel/render.json page work-card:
//   node tests/fixtures/station-card/station.js [--port 28901] [--idle 10]
// Prints the session id and the url. Ctrl+C stops it and removes the scratch dir.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const registry = require('../../../lib/registry.js');
const handoff = require('../../../lib/handoff.js');
const { serve } = require('../../../scripts/station.js');

const argPort = process.argv.indexOf('--port');
const PORT = argPort > 0 ? Number(process.argv[argPort + 1]) : 28901;
const IDLE_MIN = require('../idle-arg.js').idleMinutes(process.argv);
const ID = 'ca4d0000-0000-4000-8000-000000000001';
// lib/gatepage.js taskRecordOf reads <records>/task-<recordStamp(started)>.
const STARTED = '2026-10-30T09:00:00.000Z';
// Two more sessions, for render.json work-card `states`: EMPTY's card.md lists no promises and nothing owed, ERROR's card.md cannot be read.
const EMPTY = 'ca4d0000-0000-4000-8000-000000000002';
const ERROR = 'ca4d0000-0000-4000-8000-000000000003';

function seed(base) {
    const cfg = path.join(base, 'cfg');
    const root = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    registry.ensureLayout(root);
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(root)]: new Date().toISOString() }) + '\n');
    // Declared, so the records path does not hang on tree detection (lib/docs.js bucketFor).
    fs.writeFileSync(path.join(root, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [{ path: 'docs/90-agent/records', role: 'report' }] }) + '\n');
    const rec = path.join(root, 'docs', '90-agent', 'records', 'task-20261030T090000');
    fs.mkdirSync(rec, { recursive: true });
    fs.copyFileSync(path.join(__dirname, 'card.md'), path.join(rec, 'card.md'));
    fs.writeFileSync(path.join(rec, 'verify.md'), '# VERIFY 報告\n\n- 卡頭寫狀態 — held\n');
    const data = { active: true, task: '畫面驗證用：任務卡方向 A', project: 'fixture-card', stage: 'verify',
        route: ['survey', 'design', 'plan', 'build', 'verify', 'land'], claims: [], started: STARTED, updated: new Date().toISOString(),
        moves: [['design', 1], ['verify', 1]], configDir: cfg };
    registry.writeSession(root, ID, data);
    // An open verify gate, as tests/fixtures/focus-station.js held() writes it: the card's 還欠 "gate" link opens a Gate tab only when one is open.
    const gateAt = Date.now() - 60e3;
    const questions = [{ header: 'Verify → Land', question: '驗證通過了，要進 land 嗎？', multiSelect: false,
        options: [{ label: '進 land', description: '合併並收尾' }, { label: '回 build', description: '還有地方要修' }, { label: '先暫停', description: '之後再決定' }] }];
    fs.mkdirSync(handoff.dirFor(root, data), { recursive: true });
    fs.writeFileSync(handoff.pendingPath(root, data, 'verify'), JSON.stringify({ questions, until: Date.now() + 24 * 3600e3, at: gateAt }) + '\n');
    registry.writeSession(root, ID, Object.assign(data, { gateAt }));
    for (const [id, started, task, bad] of [[EMPTY, '2026-10-30T09:10:00.000Z', '畫面驗證用：沒有承諾', false], [ERROR, '2026-10-30T09:20:00.000Z', '畫面驗證用：卡讀不到', true]]) {
        const d = Object.assign({}, data, { task, started });
        delete d.gateAt;
        const r = path.join(root, 'docs', '90-agent', 'records', 'task-' + started.replace(/[-:]/g, '').slice(0, 15));
        fs.mkdirSync(path.join(r, ...(bad ? ['card.md'] : [])), { recursive: true });
        fs.writeFileSync(path.join(r, 'verify.md'), '# VERIFY 報告\n');
        if (!bad) fs.copyFileSync(path.join(__dirname, 'card-empty.md'), path.join(r, 'card.md'));
        registry.writeSession(root, id, d);
    }
    // A live claude process for the session, as tests/fixtures/focus-station.js writes them.
    fs.writeFileSync(path.join(cfg, 'sessions', process.pid + '.json'), JSON.stringify({ pid: process.pid, sessionId: ID, cwd: root, entrypoint: 'cli', status: 'busy', startedAt: Date.now() - 10 * 60e3 }));
    return { cfg, root };
}

function tailscaleRun() {
    const status = { BackendState: 'Running', Self: { DNSName: 'office.fake.ts.net.' }, Peer: {} };
    return (args) => (args.join(' ') === 'status --json' ? { status: 0, stdout: JSON.stringify(status), stderr: '' } : { status: 0, stdout: '{}', stderr: '' });
}

async function main() {
    const base = fs.mkdtempSync(path.join(os.tmpdir(), 'fankeel-card-fixture-'));
    const { cfg, root } = seed(base);
    process.chdir(base);
    const s = await serve({ configDir: cfg, roots: [root], port: PORT, portWasExplicit: true, idleMs: IDLE_MIN * 60e3, exitOnIdle: true, open: false, tailscaleRun: tailscaleRun(), probeGet: async () => ({ status: 401 }) });
    // exit, not stop: the idle timer calls process.exit itself.
    process.on('exit', () => { try { fs.rmSync(base, { recursive: true, force: true }); } catch (e) { /* tmp-clean gets it */ } });
    const stop = () => { s.close(); process.exit(0); };
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
    process.stdout.write(ID + '\n' + s.url + '\n');
}

main().catch((e) => { process.stderr.write(String(e && e.stack || e) + '\n'); process.exit(1); });
