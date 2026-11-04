'use strict';

// 2026-11-04 judgement H1, the user's answer: chat.jsonl only while attached.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const tmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'budget.js');
const MINE = 'aaaaaaaa-0000-4000-8000-00000000a77a';

function seed(root) {
  const dir = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  const now = new Date().toISOString();
  fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify({ task: 'x', stage: 'build', active: true, started: now, updated: now }) + '\n');
}

const phoneDir = (root) => path.join(root, '.fankeel', 'station', 'phone', MINE);

function pre(root) {
  execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ hook_event_name: 'PreToolUse', session_id: MINE, tool_name: 'Read', tool_use_id: 't1', tool_input: { file_path: 'a.js' }, cwd: root }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
  });
}

test('no phone attached: no chat.jsonl line', () => {
  const root = tmp('fankeel-budget-attach-');
  seed(root);
  pre(root);
  assert.equal(fs.existsSync(path.join(phoneDir(root), 'chat.jsonl')), false);
});

test('a phone attached: the step is written', () => {
  const root = tmp('fankeel-budget-attach-');
  seed(root);
  fs.mkdirSync(phoneDir(root), { recursive: true });
  fs.writeFileSync(path.join(phoneDir(root), 'attach.json'), '{}\n');
  pre(root);
  const lines = fs.readFileSync(path.join(phoneDir(root), 'chat.jsonl'), 'utf8').trim().split('\n');
  assert.equal(JSON.parse(lines[lines.length - 1]).role, 'tool');
});
