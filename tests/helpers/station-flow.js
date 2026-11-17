'use strict';
// A station with one held gate, and the browser drive of a page of it
// (test-23). Fixture shape follows tests/station-answer.test.js.
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const registry = require('../../lib/registry.js');
const { pendingPath } = require('../../lib/handoff.js');
const tmp = require('../tmp.js');

const SID = 'eeeeeeee-7777-4777-8777-777777777777';
const Q = [{ question: '進 verify 嗎？', header: 'build', multiSelect: false, options: [{ label: '進 verify', description: 'a' }, { label: '暫停', description: 'b' }] }];
const RENDER = path.join(__dirname, '..', '..', 'scripts', 'render.js');

function fixture(until) {
    const base = tmp('fankeel-station-flow-');
    const cfg = path.join(base, 'cfg');
    const r1 = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(r1);
    const data = { task: 't', stage: 'build', route: ['survey', 'build'], active: true, claims: [],
        started: '2026-09-11T10:00:00.000Z', updated: new Date().toISOString(), gateAt: Date.now(), configDir: cfg };
    registry.writeSession(r1, SID, data);
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(r1)]: '2026-09-11T10:00:00.000Z' }) + '\n');
    const file = pendingPath(r1, data, 'build');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ questions: Q, at: Date.now(), until }));
    return { cfg, r1, data, SID, Q };
}

function drive(url, steps, dir) {
    const file = path.join(dir, 'steps.json');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(steps));
    // Not spawnSync: the station under test runs in this process, and a blocked
    // event loop would leave the browser with a page that never answers.
    return new Promise((resolve) => {
        const child = spawn(process.execPath, [RENDER, url, '--act', file, '--out', path.join(dir, 'out'), '--size', '1000,800'], { windowsHide: true });
        let stdout = '';
        let stderr = '';
        child.stdout.on('data', (d) => { stdout += d; });
        child.stderr.on('data', (d) => { stderr += d; });
        const timer = setTimeout(() => child.kill(), 120000);
        child.on('close', (status) => {
            clearTimeout(timer);
            resolve({ status, stdout, stderr });
        });
    });
}

module.exports = { fixture, drive, SID, Q };
