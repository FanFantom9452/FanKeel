'use strict';
// docs-24 (docs/90-agent/todo/docs-24.md): users.md cites hooks/pane-status.ts and hooks/pane-svg.ts by line,
// each citation with the text it points at, and docs-check reports none of them as moved. `--role reference`
// asks about pages only, so the docs tier is not run from inside a test.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');

test('docs-check prints no moved: line for docs/02-architecture/users.md @docs', () => {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'docs-check.js'), '--role', 'reference', '--root', ROOT], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  assert.match(r.stdout, /^fankeel docs-check — /m, 'docs-check did not run: ' + r.stderr);
  const moved = r.stdout.split('\n').map((l) => l.trim()).filter((l) => l.startsWith('moved: docs/02-architecture/users.md'));
  assert.deepEqual(moved, []);
});
