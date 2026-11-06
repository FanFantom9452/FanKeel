'use strict';

// task-3: `route --session S "a,b"` read the flag as the route; every verb whose
// words are not prose now takes known flags straight after it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const { splitAroundVerb } = require('../lib/argv.js');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const FLAGS = { session: 'session', root: 'root', task: 'task' };
const VERBS = new Set(['route', 'note', 'next', 'task', 'take', 'stage']);

test('a known flag pair straight after the verb moves into the head', () => {
  assert.deepEqual(splitAroundVerb(['route', '--session', 'S', 'a,b'], FLAGS, VERBS), {
    head: ['--session', 'S'],
    verb: 'route',
    text: ['a,b'],
  });
});

test('--flag=value straight after the verb moves too, and trailing flags still peel', () => {
  assert.deepEqual(splitAroundVerb(['route', '--session=S', 'a,b', '--root', 'w'], FLAGS, VERBS), {
    head: ['--root', 'w', '--session=S'],
    verb: 'route',
    text: ['a,b'],
  });
});

test('note, next, task and take keep a flag-shaped first word as their text', () => {
  for (const verb of ['note', 'next', 'task', 'take']) {
    assert.deepEqual(splitAroundVerb([verb, '--root=x', 'rest'], FLAGS, VERBS), {
      head: [],
      verb,
      text: ['--root=x', 'rest'],
    });
  }
});

test('an unknown flag after the verb is left where it is', () => {
  assert.deepEqual(splitAroundVerb(['route', '--bogus', 'a,b'], FLAGS, VERBS), {
    head: [],
    verb: 'route',
    text: ['--bogus', 'a,b'],
  });
});

test('a known flag whose value is a verb is left for the caller to refuse', () => {
  assert.deepEqual(splitAroundVerb(['route', '--session', 'stage'], FLAGS, VERBS), {
    head: [],
    verb: 'route',
    text: ['--session', 'stage'],
  });
});

test('task.js route accepts --session straight after the subcommand', () => {
  const dir = tmp('fankeel-routeflag-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  const A = 'aaaaaaaa-7777-4777-8777-777777777777';
  const cfg = path.join(dir, 'cfg');
  const script = path.join(__dirname, '..', 'scripts', 'task.js');
  const env = Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg });
  const run = (args) => execFileSync(process.execPath, [script, ...args, '--root', dir, '--claude-dir', cfg],
    { encoding: 'utf8', cwd: dir, env });
  run(['start', '--task', 'x', '--route', 'build,land', '--session', A]);
  const out = run(['route', '--session', A, 'build,verify,land']);
  assert.match(out, /build.*verify.*land/);
  assert.deepEqual(registry.readSession(dir, A).route, ['build', 'verify', 'land']);
});
