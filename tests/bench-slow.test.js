'use strict';
// test-24: the bench role shards (tests/bench-judge.js roleShard) sit in a
// describe named @slow, so the fast run skips them while land's whole run
// still runs every shard.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const SHARD = /require\('node:test'\)\.describe\('([^']*)', \(\) => require\('\.\/bench-judge\.js'\)\.roleShard\('(\w+)', (\d+), (\d+)\)\);/g;
const FILES = fs.readdirSync(__dirname).filter((f) => /^bench-role-[\w-]+\.test\.js$/.test(f)).sort();

test('every roleShard call sits in a describe named roles/<role> shard <i> of <n> @slow, one per bench-role file', () => {
  assert.equal(FILES.length, 10);
  for (const f of FILES) {
    const text = fs.readFileSync(path.join(__dirname, f), 'utf8');
    assert.equal((text.match(/roleShard\(/g) || []).length, 1, f);
    const wrapped = [...text.matchAll(SHARD)];
    assert.equal(wrapped.length, 1, f + ": roleShard is not inside require('node:test').describe('… @slow', …)");
    const [, title, role, part, parts] = wrapped[0];
    assert.equal(title, 'roles/' + role + ' shard ' + part + ' of ' + parts + ' @slow', f);
  }
});

test("each role's shards cover 1..n once, and npm test's glob, with no skip pattern, picks up every bench-role file", () => {
  const byRole = new Map();
  for (const f of FILES) {
    for (const [, , role, part, parts] of fs.readFileSync(path.join(__dirname, f), 'utf8').matchAll(SHARD)) {
      if (!byRole.has(role)) byRole.set(role, { parts: Number(parts), seen: [] });
      assert.equal(byRole.get(role).parts, Number(parts), role);
      byRole.get(role).seen.push(Number(part));
    }
  }
  assert.deepEqual([...byRole.keys()].sort(), ['implementer', 'mover', 'mutator', 'reader']);
  for (const [role, r] of byRole) assert.deepEqual(r.seen.sort(), Array.from({ length: r.parts }, (_, i) => i + 1), role);
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.match(pkg.scripts.test, /"tests\/\*\.test\.js"$/);
  assert.doesNotMatch(pkg.scripts.test, /skip-pattern/);
  assert.match(pkg.scripts['test:fast'], /--test-skip-pattern=@slow/);
});

test("node --test with test:fast's skip pattern runs nothing of a shard file", () => {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(process.execPath, ['--test', '--test-skip-pattern=@slow', '--test-reporter=tap', path.join('tests', 'bench-role-reader-2.test.js')], { cwd: ROOT, env, encoding: 'utf8', timeout: 60000, windowsHide: true });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  // node counts the file itself as one passing test; a shard that ran would add a suite and its tests.
  assert.match(r.stdout, /^# tests 1$/m);
  assert.match(r.stdout, /^# suites 0$/m);
  assert.match(r.stdout, /^# pass 1$/m);
});
