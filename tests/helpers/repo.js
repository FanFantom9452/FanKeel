'use strict';
// A git repository for a test, copied from a template this test file builds
// once per kind (test-25). Building one is init plus three configs, 537 ms;
// copying the template is 23 ms. And the real git binary rather than Git for
// Windows' cmd\git.exe wrapper, which starts a second process to run it:
// 42 ms a call against 57-59 (docs/90-agent/judgements/2026-11-17-suite-speed-runtime.md §五).
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('../tmp.js');

// FANKEEL_TEST_GIT first, for a machine whose git lives elsewhere; then the
// two places Git for Windows puts its binary; then whatever PATH says.
function findGit(env = process.env, platform = process.platform, exists = fs.existsSync) {
  if (env.FANKEEL_TEST_GIT) return env.FANKEEL_TEST_GIT;
  if (platform !== 'win32') return 'git';
  const roots = [env.ProgramW6432, env.ProgramFiles, 'C:\\Program Files'].filter(Boolean);
  for (const root of roots) {
    for (const sub of ['ucrt64', 'mingw64']) {
      const file = path.win32.join(root, 'Git', sub, 'bin', 'git.exe');
      if (exists(file)) return file;
    }
  }
  return 'git';
}

const GIT = findGit();
// Leading PATH, so the bare `git` the test files still spawn, and the git the
// scripts under test spawn, are the binary too. Each test file is its own
// process, so this reaches no other file.
if (path.isAbsolute(GIT)) process.env.PATH = path.dirname(GIT) + path.delimiter + (process.env.PATH || '');

// Settings that only ever start extra processes or prompt: carried in the
// environment instead of a `git config` call each.
const QUIET = [['gc.auto', '0'], ['maintenance.auto', 'false'], ['commit.gpgsign', 'false'], ['tag.gpgsign', 'false']];

function gitEnv(extra) {
  const env = Object.assign({}, process.env, { GIT_CONFIG_COUNT: String(QUIET.length) });
  QUIET.forEach(([key, value], i) => {
    env['GIT_CONFIG_KEY_' + i] = key;
    env['GIT_CONFIG_VALUE_' + i] = value;
  });
  return Object.assign(env, extra || {});
}

function git(dir, args, env) {
  return execFileSync(GIT, args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: gitEnv(env) }).trim();
}

// What the old per-test `git config` calls wrote, written once into the
// template's own config, so every copy carries it.
const IDENTITY = '[user]\n\tname = test\n\temail = test@example.invalid\n[commit]\n\tgpgsign = false\n';

const templates = new Map();
let built = 0;

function template(opts) {
  const branch = opts.branch || 'main';
  const message = opts.commit === true ? 'init' : (opts.commit || null);
  const files = opts.files || {};
  const key = JSON.stringify([branch, message, files]);
  if (templates.has(key)) return templates.get(key);
  const dir = tmp('fankeel-repo-tpl-');
  git(dir, ['init', '-q', '-b', branch]);
  fs.appendFileSync(path.join(dir, '.git', 'config'), IDENTITY);
  for (const [name, body] of Object.entries(files)) {
    const full = path.join(dir, name);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, body);
  }
  if (Object.keys(files).length) git(dir, ['add', '-A']);
  if (message) git(dir, ['commit', '-q', '--allow-empty', '-m', message]);
  built += 1;
  templates.set(key, dir);
  return dir;
}

// Copies the template's entries into dir, beside whatever dir already holds:
// the tests write their files first and add them after, as they did with init.
function init(dir, opts = {}) {
  const tpl = template(opts);
  fs.mkdirSync(dir, { recursive: true });
  for (const name of fs.readdirSync(tpl)) {
    fs.cpSync(path.join(tpl, name), path.join(dir, name), { recursive: true, preserveTimestamps: true });
  }
  return dir;
}

module.exports = { GIT, findGit, gitEnv, git, init, builds: () => built };
