'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');

const mkTmp = require('./tmp.js');
const WAIT = path.join(__dirname, '..', 'scripts', 'wait.js');

const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const THEIRS = 'bbbbbbbb-0000-4000-8000-000000000002';

const ago = (ms) => new Date(Date.now() - ms).toISOString();

function seed(root, sessionId, over) {
  const dir = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  const data = Object.assign({
    task: 'first task',
    claims: [],
    stage: 'build',
    active: true,
    started: ago(2 * 3600e3),
    updated: ago(60e3),
  }, over);
  fs.writeFileSync(path.join(dir, sessionId + '.json'), JSON.stringify(data, null, 2) + '\n');
}

// An empty config directory: liveness cannot be measured from it, so every
// active claim counts as live (lib/live.js isLive) and only `active: false`
// lets go — which is what these tests drive.
const env = () => Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: mkTmp('fankeel-wait-cfg-') });
const args = (root, extra) => [WAIT, '--root', root, '--session', MINE, '--path', 'web/a.js', '--poll', '200'].concat(extra);

test('a live neighbour holding the file is still held at --max, exit 3, with the clear command', () => {
  const root = mkTmp('fankeel-wait-');
  seed(root, MINE, {});
  seed(root, THEIRS, { claims: ['web/a.js'] });
  const r = spawnSync(process.execPath, args(root, ['--max', '1']), { encoding: 'utf8', env: env() });
  assert.equal(r.status, 3, r.stdout + r.stderr);
  assert.match(r.stdout, /wait: web\/a\.js still held by first task @ build after \d+ s/);
  assert.match(r.stdout, new RegExp('task\\.js clear ' + THEIRS + ' --force --session ' + MINE));
});

test('the wait ends, exit 0, once the holder stands down mid-wait', async () => {
  const root = mkTmp('fankeel-wait-');
  seed(root, MINE, {});
  seed(root, THEIRS, { claims: ['web/a.js'] });
  const child = spawn(process.execPath, args(root, ['--max', '20']), { env: env() });
  let out = '';
  child.stdout.on('data', (d) => { out += d; });
  setTimeout(() => seed(root, THEIRS, { claims: ['web/a.js'], active: false }), 600);
  const code = await new Promise((resolve) => child.on('exit', resolve));
  assert.equal(code, 0, out);
  assert.match(out, /wait: web\/a\.js is free — first task is down/);
});

test('a file nobody holds is free at once', () => {
  const root = mkTmp('fankeel-wait-');
  seed(root, MINE, {});
  seed(root, THEIRS, { claims: ['web/b.js'] });
  const r = spawnSync(process.execPath, args(root, ['--max', '5']), { encoding: 'utf8', env: env() });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /wait: web\/a\.js is free/);
});

test('no --path is a usage error, exit 2', () => {
  const r = spawnSync(process.execPath, [WAIT, '--session', MINE], { encoding: 'utf8' });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /usage: wait\.js --path <rel> --session <id>/);
});
