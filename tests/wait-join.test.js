'use strict';
// wait-1: the neighbour waiter's two ends, joined. scripts/wait.js --for
// writes `waitingFor` on the waiter's own entry; the holder reads it back
// through registry.waitersOn, in task.js down's refusal (scripts/task.js:1422)
// and on every prompt (hooks/inject.js:347). tests/wait.test.js and
// tests/task-waiters.test.js test each end on its own, the second on a
// hand-written waitingFor; this one feeds the holder what wait.js wrote.
// task.js show prints no waiter line, so down and the prompt stand in for it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const mkTmp = require('./tmp.js');

const ROOT = path.join(__dirname, '..');
const WAIT = path.join(ROOT, 'scripts', 'wait.js');
const TASK = path.join(ROOT, 'scripts', 'task.js');
const HOOK = path.join(ROOT, 'hooks', 'inject.js');
const WAITER = 'aaaaaaaa-0000-4000-8000-000000000001';
const HOLDER = 'bbbbbbbb-0000-4000-8000-000000000002';

const ago = (ms) => new Date(Date.now() - ms).toISOString();
function seed(root, sessionId, over) {
  const dir = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  const data = Object.assign({ task: 'first task', claims: [], stage: 'build', active: true, started: ago(2 * 3600e3), updated: ago(60e3) }, over);
  fs.writeFileSync(path.join(dir, sessionId + '.json'), JSON.stringify(data, null, 2) + '\n');
}
// The entry is written by rename; a read that meets the rename mid-way is a miss, not a failure.
function waitingForOf(root, id) {
  try { return JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', id + '.json'), 'utf8')).waitingFor || null; } catch { return null; }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

test('what wait.js --for writes is what the holder\'s down refusal and every prompt print', async () => {
  const root = mkTmp('fankeel-wait-join-');
  // An empty config dir: liveness cannot be read, so both entries count as live.
  const cfg = mkTmp('fankeel-wait-join-cfg-');
  const env = Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg, FANKEEL_SERVE: 'off' });
  seed(root, WAITER, { task: 'waits on the red', stage: 'land' });
  seed(root, HOLDER, { task: 'owns the red test' });
  const child = spawn(process.execPath, [WAIT, '--root', root, '--session', WAITER, '--for', HOLDER,
    '--why', 'tests/a.test.js red', '--poll', '200', '--max', '30'], { env });
  let out = '';
  child.stdout.on('data', (d) => { out += d; });
  const exited = new Promise((resolve) => child.on('exit', resolve));
  try {
    let written = null;
    for (let i = 0; i < 100 && !written; i++) {
      await sleep(100);
      written = waitingForOf(root, WAITER);
    }
    assert.ok(written, 'wait.js never wrote waitingFor: ' + out);
    let refusal = null;
    try {
      execFileSync(process.execPath, [TASK, 'down', '--session', HOLDER, '--root', root, '--claude-dir', cfg],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env });
    } catch (e) { refusal = String(e.stdout); }
    assert.ok(refusal !== null, 'down stood the holder down while a waiter waited');
    assert.match(refusal, /fankeel — not stood down\. 有 1 個 session 在等你：aaaaaaaa tests\/a\.test\.js red/);
    const prompt = execFileSync(process.execPath, [HOOK], { input: JSON.stringify({ session_id: HOLDER, cwd: root }), encoding: 'utf8', env });
    assert.match(prompt, /有 1 個 session 在等你：aaaaaaaa tests\/a\.test\.js red/);
  } finally {
    seed(root, HOLDER, { task: 'owns the red test', active: false });
  }
  const code = await Promise.race([exited, sleep(15000).then(() => { child.kill(); return 'killed'; })]);
  assert.equal(code, 0, out);
  assert.match(out, /wait: owns the red test \(bbbbbbbb\) is down — rerun the suite/);
  assert.equal(waitingForOf(root, WAITER), null, 'wait.js left waitingFor behind');
});
