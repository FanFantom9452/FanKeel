'use strict';

// `task.js start` names a project whose open TODO entries predate the
// 現在／缺什麼／不補會怎樣 format, and says nothing about one that has them.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const lib = require('../lib/todo.js');
const { acceptHash } = require('../lib/todolint.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const B = 'bbbbbbbb-1111-2222-3333-444444444444';
const GAP = '現在：有 A。缺什麼：沒有 B。不補會怎樣：C 壞掉。';
const BODY = '## 要做的\n\n- 做 B\n\n## 驗收\n\n- B 存在\n\n## 不算完成\n\n- 只有 A\n';

function run(dir, args) {
  const cfg = path.join(dir, 'cfg');
  try {
    return execFileSync(process.execPath, [SCRIPT, ...args, '--root', dir, '--claude-dir', cfg],
      { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
  } catch (e) {
    return String(e.stdout || '') + String(e.stderr || '');
  }
}

function project(entry) {
  const dir = tmp('fankeel-task-upgrade-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'),
    JSON.stringify({ preset: 'flat', buckets: [{ path: 'docs/todo', role: 'todo' }] }));
  lib.add(dir, entry);
  return dir;
}

test('start prints an upgrade: line for a project with an old-format open entry', () => {
  const dir = project({ label: 'old', title: 'one', description: 'first', state: 'ready' });
  const out = run(dir, ['start', '--session', A, '--task', 'look']);
  assert.match(out, /^upgrade: .* — 1 open TODO entries lack .*upgrade\.js$/m);
});

test('start prints no upgrade: line for a project whose entries are in the new format', () => {
  const dir = project({ label: 'fine', title: '對象｜狀態', description: GAP, state: 'ready', body: BODY, accept: acceptHash(BODY) });
  assert.doesNotMatch(run(dir, ['start', '--session', B, '--task', 'look']), /^upgrade:/m);
});
