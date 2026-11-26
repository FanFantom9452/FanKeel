'use strict';

// guard-22: only hooks/guard.js refuses the tool call when it fails —
// its three PreToolUse entries in .claude-plugin/plugin.json carry
// "onFailure": "block", and no other hook sets onFailure at all
// (user's answer at the 2026-11-26 patrol gate: 只有 guard 擋下).
// docs/90-agent/reference/enforcement.md, ## 守門 hook 當掉時, says so.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude-plugin', 'plugin.json'), 'utf8'));

function entries() {
  const out = [];
  for (const [event, groups] of Object.entries(manifest.hooks)) {
    for (const g of groups) {
      for (const h of g.hooks) out.push({ event, matcher: g.matcher || '', hook: h });
    }
  }
  return out;
}

const isGuard = (e) => String(e.hook.command).includes('hooks/guard.js');

test('every guard.js entry in plugin.json blocks on failure', () => {
  const guard = entries().filter(isGuard);
  assert.deepEqual(guard.map((e) => e.event + ' ' + e.matcher), [
    'PreToolUse Edit|Write|NotebookEdit',
    'PreToolUse Bash|PowerShell',
    'PreToolUse Agent|Task',
  ]);
  for (const e of guard) assert.equal(e.hook.onFailure, 'block', e.matcher + ': guard.js has no "onFailure": "block"');
});

test('no other hook sets onFailure', () => {
  const others = entries().filter((e) => !isGuard(e) && Object.hasOwn(e.hook, 'onFailure'));
  assert.deepEqual(others.map((e) => e.event + ' ' + e.hook.command), []);
});

test('enforcement.md records the decision', () => {
  const page = fs.readFileSync(path.join(ROOT, 'docs', '90-agent', 'reference', 'enforcement.md'), 'utf8');
  const at = page.indexOf('## 守門 hook 當掉時');
  assert.ok(at >= 0, 'enforcement.md has no ## 守門 hook 當掉時 section');
  const section = page.slice(at);
  for (const word of ['hooks/guard.js', '"onFailure": "block"', '2.1.295', 'tests/guard-onfailure.test.js']) {
    assert.ok(section.includes(word), 'the section does not name ' + word);
  }
});
