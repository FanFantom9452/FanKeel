'use strict';
// The stage skills no longer say how to record a fact, the brief header says
// it only when context.md already holds one, and the leave-stage warning only
// when the stage left nothing. So every stage entry says the whole command,
// facts or none. docs/90-agent/plans/2026-11-04-skill-slim.md, Task 16.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const registry = require('../lib/registry.js');
const { contextPath } = require('../lib/handoff.js');
const tmp = require('./tmp.js');
const { answerGate } = require('./gate-answered.js');

const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const LINE = /context.js add "<fact>" --at <path:line> --session [0-9a-f-]{36}/;

function run(dir, args) {
  answerGate(dir, args);
  const cfg = path.join(dir, 'cfg');
  return execFileSync(process.execPath, [SCRIPT, ...args, '--root', dir, '--claude-dir', cfg],
    { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
}

for (const facts of [false, true]) {
  test('stage survey and stage build print the whole context.js add command when context.md ' + (facts ? 'lists a fact' : 'is empty'), () => {
    const dir = tmp('fankeel-entry-ctx-');
    run(dir, ['start', '--session', A, '--task', 'x', '--route', 'survey,design,build']);
    const file = contextPath(dir, registry.readSession(dir, A));
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, facts ? '- a fact — lib/a.js:1 @ abc1234\n' : '');
    for (const stage of ['survey', 'build']) {
      const out = run(dir, ['stage', stage, '--session', A]);
      assert.match(out, LINE, stage);
      assert.ok(out.includes('--session ' + A), stage);
    }
  });
}
