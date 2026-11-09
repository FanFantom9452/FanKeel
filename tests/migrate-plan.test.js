'use strict';
// scripts/migrate.js plan and lib/slug.js
// (docs/90-agent/judgements/2026-11-08-whole-project-migrate.md §三).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { projectSlug } = require('../lib/slug.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'migrate.js');
const ID = '11111111-2222-3333-4444-555555555555';

test('projectSlug turns every non-alphanumeric character into -', () => {
  assert.equal(projectSlug('F:\\ymlab\\fankeel'), 'F--ymlab-fankeel');
  assert.equal(projectSlug('/home/u/a.b_c'), '-home-u-a-b-c');
});

function put(base, rel, text) {
  const file = path.join(base, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

function listing(base) {
  const out = [];
  (function walk(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full); else out.push(path.relative(base, full) + ':' + fs.statSync(full).size);
    }
  })(base);
  return out.sort();
}

function fixture() {
  const root = tmp('fankeel-migrate-root-');
  const cfg = tmp('fankeel-migrate-cfg-');
  put(root, '.fankeel/sessions/' + ID + '.json', JSON.stringify({
    task: 't', active: false, configDir: 'X:\\nope\\.claude', started: '2026-01-01T00:00:00Z', sessions: [ID],
  }));
  put(root, '.fankeel/build/task-20260101T000000/handoff.md', 'handoff\n');
  put(root, '.fankeel/station/x.js', 'x\n');
  put(root, '.fankeel/tmp/x', 'x\n');
  put(cfg, 'projects/other-slug/' + ID + '.jsonl', '{"type":"user"}\n');
  put(cfg, 'projects/' + projectSlug(root) + '/memory/MEMORY.md', '- note\n');
  return { root, cfg };
}

function plan(root, cfg) {
  return spawnSync(process.execPath, [SCRIPT, 'plan', '--root', root, '--config-dir', cfg], { encoding: 'utf8' });
}

test('plan lists the entry, its build directory, its transcript under another slug and the memory', () => {
  const { root, cfg } = fixture();
  const r = plan(root, cfg);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, new RegExp('^plan: slug ' + projectSlug(root) + '$', 'm'));
  assert.match(r.stdout, new RegExp('^session ' + ID + ' configDir: rewrite$', 'm'));
  assert.match(r.stdout, /^build task-20260101T000000 1 files 8 bytes$/m);
  assert.match(r.stdout, new RegExp('^transcript ' + ID + ' projects/other-slug/' + ID + '\\.jsonl$', 'm'));
  assert.match(r.stdout, new RegExp('^memory projects/' + projectSlug(root) + '/memory 1 files$', 'm'));
  assert.match(r.stdout, /^total 3 files \d+ bytes$/m);
});

test('plan never lists station/ or tmp/ and writes nothing', () => {
  const { root, cfg } = fixture();
  const before = [listing(root), listing(cfg)];
  const r = plan(root, cfg);
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotMatch(r.stdout, /station\//);
  assert.doesNotMatch(r.stdout, /(^|[ /])tmp(\/|$)/m);
  assert.deepEqual([listing(root), listing(cfg)], before);
});

test('plan without --root, or any other verb, exits 2 with the usage line', () => {
  const none = spawnSync(process.execPath, [SCRIPT, 'plan'], { encoding: 'utf8' });
  assert.equal(none.status, 2);
  assert.match(none.stderr, /usage: migrate\.js plan --root <r> \[--config-dir <c>\]/);
  const other = spawnSync(process.execPath, [SCRIPT, 'frobnicate', '--root', '.'], { encoding: 'utf8' });
  assert.equal(other.status, 2);
});

test('plan prints an unreadable line before total when a session json is corrupt', () => {
  const { root, cfg } = fixture();
  put(root, '.fankeel/sessions/99999999-2222-3333-4444-555555555555.json', '{not json');
  const r = plan(root, cfg);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^unreadable 1\ntotal /m);
});
