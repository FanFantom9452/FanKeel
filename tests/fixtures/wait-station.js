#!/usr/bin/env node
'use strict';
// A real station (scripts/station.js serve) holding one real registry of two live sessions, one waiting
// on the other, for shooting the neighbour-wait marks (docs/90-agent/plans/2026-11-16-neighbour-notify-design.md §D):
//
//   node tests/fixtures/wait-station.js [--port 28894] [--idle 10]    then shoot /#/live and /m#/
//
//   A  design stage, `waitingFor` B with a live pid (this process): wait-mark on its row and card.
//   B  land stage, the one A waits on: waited-mark ("有 1 個 session 在等你") naming A.
// Both are active and live (Claude Code's sessions/<pid>.json in the scratch config dir, as
// tests/fixtures/mobile-station.js does it); nothing leaves the machine. Exits after --idle minutes with
// no request (10 by default; 0 never), and removes its scratch dir.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { serve } = require('../../scripts/station.js');

const argPort = process.argv.indexOf('--port');
const PORT = argPort > 0 ? Number(process.argv[argPort + 1]) : 28894;
const IDLE_MIN = require('./idle-arg.js').idleMinutes(process.argv);
const A = 'aaaaaaaa-0000-4000-8000-0000000000a1';
const B = 'bbbbbbbb-0000-4000-8000-0000000000b2';
const ago = (m) => new Date(Date.now() - m * 60e3).toISOString();

function seed(base) {
    const cfg = path.join(base, 'cfg');
    const root = path.join(base, 'proj');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(root)]: ago(120) }) + '\n');
    const entry = (id, over) => fs.writeFileSync(path.join(root, '.fankeel', 'sessions', id + '.json'), JSON.stringify(Object.assign({
        claims: [], active: true, started: ago(120), updated: ago(1), configDir: cfg, project: root,
    }, over), null, 2) + '\n');
    entry(A, { task: '鄰座等待與通知', stage: 'design', route: ['survey', 'design', 'plan', 'build', 'verify', 'land'],
        waitingFor: { session: B, why: '修 suite 紅燈 tests/x.test.js', since: ago(9), pid: process.pid } });
    entry(B, { task: '參照 Lauren Tan〈All Code Is Slop〉演講', stage: 'land', route: ['build', 'verify', 'land'] });
    // lib/live.js keeps the sessions/<pid>.json whose pid runs: this process, once per session.
    [A, B].forEach((id, i) => fs.writeFileSync(path.join(cfg, 'sessions', (process.pid + i) + '.json'),
        JSON.stringify({ pid: process.pid, sessionId: id, cwd: root, entrypoint: 'cli', status: 'busy', startedAt: Date.now() - 120 * 60e3 })));
    return { cfg, root };
}

async function main() {
    const base = fs.mkdtempSync(path.join(os.tmpdir(), 'fankeel-wait-fixture-'));
    const { cfg, root } = seed(base);
    process.chdir(root);
    const s = await serve({ configDir: cfg, port: PORT, portWasExplicit: true, idleMs: IDLE_MIN * 60e3, exitOnIdle: true, open: false });
    process.on('exit', () => { try { fs.rmSync(base, { recursive: true, force: true }); } catch (e) { /* a held file; tmp-clean gets it */ } });
    const stop = () => { s.close(); process.exit(0); };
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
    const url = new URL(s.url);
    process.stdout.write('http://127.0.0.1:' + url.port + '/#/live\nhttp://127.0.0.1:' + url.port + '/m#/\n');
}

main().catch((e) => { process.stderr.write(String(e && e.stack || e) + '\n'); process.exit(1); });
