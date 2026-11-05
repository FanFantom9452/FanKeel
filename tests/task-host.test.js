'use strict';

// `start` records the Claude Desktop host id so a neighbour can be messaged;
// only a `local_…` value counts (lib/live.js liveHostId).

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const SESSION = 'aaaaaaaa-1111-2222-3333-444444444444';

function hostAfterStart(value) {
    const d = tmp('fankeel-task-host-');
    const cfg = path.join(d, 'cfg');
    const env = Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg });
    delete env.CLAUDE_CODE_HOST_SESSION_ID;
    if (value !== undefined) env.CLAUDE_CODE_HOST_SESSION_ID = value;
    execFileSync(process.execPath, [TASK, 'start', '--task', 'probe', '--session', SESSION, '--root', d, '--claude-dir', cfg],
        { encoding: 'utf8', cwd: d, env });
    return registry.readSession(d, SESSION).host;
}

test('start records the host id when CLAUDE_CODE_HOST_SESSION_ID is local_…', () => {
    assert.equal(hostAfterStart('local_abc'), 'local_abc');
});

test('start records no host when the variable is unset', () => {
    assert.equal(hostAfterStart(undefined), undefined);
});

test('start records no host when the variable is not local_…', () => {
    assert.equal(hostAfterStart('cli_abc'), undefined);
});
