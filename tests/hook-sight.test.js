'use strict';

// station-accounts: the real hooks, run the way Claude Code runs them, must
// leave the pid and the account in the registry entry — the unit tests of
// `touch` and `sightOf` stay green if a hook stops passing `live.sightOf()`.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');

const HOOKS = path.join(__dirname, '..', 'hooks');
const SID = 'aaaaaaaa-0000-4000-8000-000000000001';
const PID = '424242';
const ACCOUNT = '1e4feb89-0000-4000-8000-00000000abcd';

process.env.FANKEEL_GIT_TIMEOUT = '30000';

function seed() {
    const root = tmp('fankeel-sight-hook-root-');
    registry.ensureLayout(root);
    const now = new Date().toISOString();
    registry.writeSession(root, SID, {
        task: 'sight', stage: 'build', route: ['survey', 'build', 'verify', 'land'], active: true, started: now, updated: now,
    });
    const cfg = tmp('fankeel-sight-hook-cfg-');
    fs.writeFileSync(path.join(cfg, '.claude.json'), JSON.stringify({ oauthAccount: { accountUuid: ACCOUNT } }));
    fs.mkdirSync(path.join(cfg, 'sessions'));
    fs.writeFileSync(path.join(cfg, 'sessions', PID + '.abc.key'), '');
    const jsonl = path.join(tmp('fankeel-sight-hook-tx-'), 's.jsonl');
    fs.writeFileSync(jsonl, '');
    return { root, cfg, jsonl };
}

function run(hook, t, payload) {
    const env = Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: t.cfg, CLAUDE_PID: PID, FANKEEL_SERVE: 'off' });
    delete env.CLAUDE_CODE_HOST_SESSION_ID;
    delete env.CLAUDE_CODE_ACCOUNT_UUID;
    execFileSync(process.execPath, [path.join(HOOKS, hook)], {
        input: JSON.stringify(Object.assign({ session_id: SID, cwd: t.root, transcript_path: t.jsonl }, payload)),
        encoding: 'utf8',
        env,
    });
    return registry.readAll(t.root).entries.find((e) => e.sessionId === SID).data;
}

test('the prompt hook leaves the CLAUDE_PID pid and the config dir account in the registry entry', () => {
    const t = seed();
    const data = run('inject.js', t, { prompt: 'build it' });
    assert.equal(data.pid, Number(PID));
    assert.equal(data.account, ACCOUNT);
    assert.equal(data.key, PID + '.abc.key');
});

test('the gate-answer hook leaves the CLAUDE_PID pid and the config dir account in the registry entry', () => {
    const t = seed();
    const data = run('resume.js', t, { tool_name: 'AskUserQuestion' });
    assert.equal(data.pid, Number(PID));
    assert.equal(data.account, ACCOUNT);
});

test('the prompt and gate-answer hooks leave the payload transcript_path on the entry', () => {
    const t = seed();
    assert.equal(run('inject.js', t, { prompt: 'build it' }).transcript, t.jsonl);
    const elsewhere = path.join(path.dirname(t.jsonl), 'moved.jsonl');
    assert.equal(run('resume.js', t, { tool_name: 'AskUserQuestion', transcript_path: elsewhere }).transcript, elsewhere);
});
