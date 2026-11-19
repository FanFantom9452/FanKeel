'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawn, spawnSync } = require('node:child_process');

const guard = require('../lib/guard.js');
const mkTmp = require('./tmp.js');
const HOOK = path.join(__dirname, '..', 'hooks', 'guard.js');

const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const THEIRS = 'bbbbbbbb-0000-4000-8000-000000000002';
const THIRD = 'cccccccc-0000-4000-8000-000000000003';

const ago = (ms) => new Date(Date.now() - ms).toISOString();
const tmp = () => mkTmp('fankeel-guard-');

function seed(root, sessionId, over) {
  const dir = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  const data = Object.assign({
    task: 'rework the colour ramp',
    claims: ['statusline.ps1'],
    stage: 'build',
    active: true,
    started: ago(2 * 3600e3),
    updated: ago(60e3),
  }, over);
  fs.writeFileSync(path.join(dir, sessionId + '.json'), JSON.stringify(data, null, 2) + '\n');
  return data;
}

// The official Claude Code registry, which is the only thing liveness is
// measured from: one file per pid, carrying the session that pid is running.
// Written into a temp CLAUDE_CONFIG_DIR so nothing here depends on which
// sessions happen to be open on the machine running the tests.
function seedLive(pairs) {
  const cfg = tmp();
  const dir = path.join(cfg, 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  for (const [pid, sessionId] of pairs) {
    fs.writeFileSync(path.join(dir, pid + '.json'), JSON.stringify({ pid, sessionId }) + '\n');
  }
  return cfg;
}

// A pid that has certainly exited: `spawnSync` returned, so the process it
// named is gone — unless the OS has already handed that number to another
// process, which a full parallel suite made happen once (2026-09-19, 39efee9,
// 1563/1564). So each candidate is checked the way `running()` in
// lib/live.js checks it, and redrawn until one is free.
function deadPid(next = () => spawnSync(process.execPath, ['-e', '0']).pid) {
  for (let i = 0; i < 20; i++) {
    const pid = next();
    try { process.kill(pid, 0); } catch (e) { return pid; }
  }
  throw new Error('deadPid: 20 candidates in a row were still running');
}

test('deadPid skips a candidate that is still running', () => {
  const gone = spawnSync(process.execPath, ['-e', '0']).pid;
  const queue = [process.pid, gone];
  assert.equal(deadPid(() => queue.shift()), gone,
    'process.pid is running, so the helper must pass over it to the next candidate');
});

// A pid that is certainly running. This process is `MINE` by definition, and
// the other sessions need pids of their own — a pid is the only handle
// `readLive` has, so there is nothing to fake and a real child is the cheapest
// way to own one.
const sleepers = [];
function livePid() {
  const child = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 120e3)'], { stdio: 'ignore' });
  child.unref();
  sleepers.push(child);
  return child.pid;
}
test.after(() => { for (const child of sleepers) child.kill(); });

const LIVE = seedLive([[process.pid, MINE], [livePid(), THEIRS]]);

// The real hook, driven the way Claude Code drives it. Both directories are set
// explicitly rather than inherited: a stray CLAUDE_PROJECT_DIR would send the
// hook off to read a different repository's registry, and the real
// CLAUDE_CONFIG_DIR would make every liveness answer depend on the machine.
function run(root, payload, cfg) {
  const env = Object.assign({}, process.env, {
    CLAUDE_PROJECT_DIR: root,
    CLAUDE_CONFIG_DIR: cfg || LIVE,
  });
  return execFileSync(process.execPath, [HOOK], {
    input: typeof payload === 'string' ? payload : JSON.stringify(payload),
    encoding: 'utf8',
    env,
  });
}

const edit = (root, file, tool) => ({
  session_id: MINE,
  cwd: root,
  tool_name: tool || 'Edit',
  tool_input: tool === 'NotebookEdit' ? { notebook_path: file } : { file_path: file },
});

const decisionOf = (out) => JSON.parse(out).hookSpecificOutput.permissionDecision;
const reasonOf = (out) => JSON.parse(out).hookSpecificOutput.permissionDecisionReason;

// ---- the hook, end to end ------------------------------------------------

test('a session with no entry is not guarded', () => {
  const root = tmp();
  assert.equal(run(root, edit(root, path.join(root, 'statusline.ps1'))), '');
});

test('an active session that said nothing about the guard is asked', () => {
  const root = tmp();
  seed(root, MINE, { claims: ['README.md'] });
  seed(root, THEIRS, { task: 'retune the ramp', claims: ['statusline.ps1'] });
  assert.equal(decisionOf(run(root, edit(root, path.join(root, 'statusline.ps1')))), 'ask');
});

test('guard: "off" is the way out, and it is a stored value', () => {
  const root = tmp();
  seed(root, MINE, { guard: 'off', claims: ['README.md'] });
  seed(root, THEIRS, { task: 'retune the ramp', claims: ['statusline.ps1'] });
  assert.equal(run(root, edit(root, path.join(root, 'statusline.ps1'))), '');
});

test('a guarded session editing a file nobody else claimed is not stopped', () => {
  const root = tmp();
  seed(root, MINE, { guard: 'ask', claims: ['README.md'] });
  seed(root, THEIRS, { task: 'retune the ramp', claims: ['statusline.ps1'] });
  assert.equal(run(root, edit(root, path.join(root, 'README.md'))), '');
});

test('another live session’s file is put in front of the user', () => {
  const root = tmp();
  seed(root, MINE, { guard: 'ask', claims: ['README.md'] });
  seed(root, THEIRS, { task: 'retune the 5h ramp', stage: 'verify', claims: ['statusline.ps1'] });
  const out = run(root, edit(root, path.join(root, 'statusline.ps1')));
  assert.equal(decisionOf(out), 'ask');
  const reason = reasonOf(out);
  assert.match(reason, /statusline\.ps1 is claimed by another live session/);
  assert.match(reason, /retune the 5h ramp @ verify/);
});

test('guard: "deny" refuses outright', () => {
  const root = tmp();
  seed(root, MINE, { guard: 'deny', claims: ['README.md'] });
  seed(root, THEIRS, { claims: ['statusline.ps1'] });
  assert.equal(decisionOf(run(root, edit(root, path.join(root, 'statusline.ps1')))), 'deny');
});

test('a bare guard: true asks rather than denies', () => {
  const root = tmp();
  seed(root, MINE, { guard: true, claims: ['README.md'] });
  seed(root, THEIRS, { claims: ['statusline.ps1'] });
  assert.equal(decisionOf(run(root, edit(root, path.join(root, 'statusline.ps1')))), 'ask');
});

// The entry is identical in both halves and only the pid behind it differs,
// which is the whole point: age said nothing and the process says everything.
test('a claim whose process is gone does not block, and the same claim from a live one does', () => {
  const root = tmp();
  seed(root, MINE, { guard: 'deny', claims: ['README.md'] });
  seed(root, THEIRS, { claims: ['statusline.ps1'] });
  const file = path.join(root, 'statusline.ps1');

  const gone = seedLive([[process.pid, MINE], [deadPid(), THEIRS]]);
  assert.equal(run(root, edit(root, file), gone), '',
    'the pid exited, so nothing is behind that claim');

  assert.equal(decisionOf(run(root, edit(root, file))), 'deny',
    'the same claim, from a pid that is still running');
});

test('when liveness cannot be measured, every active claim blocks', () => {
  const root = tmp();
  seed(root, MINE, { guard: 'deny', claims: ['README.md'] });
  seed(root, THEIRS, { claims: ['statusline.ps1'] });
  // This session's own id is absent from the directory being read, so that
  // directory is not the one this machine uses and every answer from it would
  // be wrong in the dangerous direction. Unknown warns rather than suppresses,
  // even over a pid that is certainly gone.
  const blind = seedLive([[deadPid(), THEIRS]]);
  assert.equal(decisionOf(run(root, edit(root, path.join(root, 'statusline.ps1')), blind)), 'deny');
});

// Regression guard: nothing here checks `updated` any more, and this proves it
// by seeding the field with the exact value the old 12h staleness cutoff would
// have refused — `ago(20 * 3600e3)`, the old fixture for "a stale claim warns
// but never blocks". If an age filter ever gets reintroduced beside the
// liveness check, this is the test that catches it; every other seed in this
// file leaves `updated` at its fresh default, so none of them would notice.
test('an old claim from a running session still blocks — age is not the test any more', () => {
  const root = tmp();
  seed(root, MINE, { guard: 'deny', claims: ['README.md'] });
  seed(root, THEIRS, { claims: ['statusline.ps1'], updated: ago(20 * 3600e3) });
  assert.equal(decisionOf(run(root, edit(root, path.join(root, 'statusline.ps1')))), 'deny');
});

test('a stood-down claim does not block', () => {
  const root = tmp();
  seed(root, MINE, { guard: 'deny', claims: ['README.md'] });
  seed(root, THEIRS, { claims: ['statusline.ps1'], active: false });
  assert.equal(run(root, edit(root, path.join(root, 'statusline.ps1'))), '');
});

test('when both hold the file, the older claim holds and the newer yields', () => {
  const early = tmp();
  seed(early, MINE, { guard: 'deny', claims: ['statusline.ps1'], started: ago(5 * 3600e3) });
  seed(early, THEIRS, { claims: ['statusline.ps1'], started: ago(1 * 3600e3) });
  assert.equal(run(early, edit(early, path.join(early, 'statusline.ps1'))), '',
    'the older claim is mine, so nothing stops me');

  const late = tmp();
  seed(late, MINE, { guard: 'deny', claims: ['statusline.ps1'], started: ago(1 * 3600e3) });
  seed(late, THEIRS, { claims: ['statusline.ps1'], started: ago(5 * 3600e3) });
  assert.equal(decisionOf(run(late, edit(late, path.join(late, 'statusline.ps1')))), 'deny',
    'they claimed it first, so I yield');
});

test('a file outside the project root is none of its business', () => {
  const root = tmp();
  const elsewhere = tmp();
  seed(root, MINE, { guard: 'deny', claims: ['statusline.ps1'] });
  seed(root, THEIRS, { claims: ['statusline.ps1'], started: ago(9 * 3600e3) });
  assert.equal(run(root, edit(root, path.join(elsewhere, 'statusline.ps1'))), '');
});

test('a bare directory claim covers what is under it', () => {
  const root = tmp();
  seed(root, MINE, { guard: 'deny', claims: ['README.md'] });
  seed(root, THEIRS, { claims: ['src'] });
  assert.equal(decisionOf(run(root, edit(root, path.join(root, 'src', 'a.ts')))), 'deny');
});

test('NotebookEdit’s own path field is read', () => {
  const root = tmp();
  seed(root, MINE, { guard: 'deny', claims: ['README.md'] });
  seed(root, THEIRS, { claims: ['analysis.ipynb'] });
  const out = run(root, edit(root, path.join(root, 'analysis.ipynb'), 'NotebookEdit'));
  assert.equal(decisionOf(out), 'deny');
});

// Bash and PowerShell are deliberately outside the scope guard's reach:
// `targetOf()` only reads `tool_input.file_path` and `tool_input.notebook_path`
// (lib/guard.js:76-82), and a command string never produces one. Why the
// matcher stays `Edit|Write|NotebookEdit`, and what protects a working tree
// from a stray `git stash` or `Remove-Item` instead, is written up in
// docs/judgements/2026-09-10-shell-whitelist.md.
test('Bash and PowerShell carry no path, so the guard has nothing to say about them', () => {
  const root = tmp();
  seed(root, MINE, { guard: 'deny', claims: ['statusline.ps1'] });
  seed(root, THEIRS, { claims: ['statusline.ps1'], started: ago(9 * 3600e3) });
  assert.equal(run(root, { session_id: MINE, cwd: root, tool_name: 'Bash', tool_input: { command: 'ls' } }), '');
});

test('a payload that is not JSON does not block the edit', () => {
  const root = tmp();
  seed(root, MINE, { guard: 'deny', claims: ['statusline.ps1'] });
  assert.equal(run(root, 'not json at all'), '');
});

test('two holders are both named', () => {
  const root = tmp();
  seed(root, MINE, { guard: 'ask', claims: ['README.md'] });
  seed(root, THEIRS, { task: 'first task', claims: ['statusline.ps1'] });
  seed(root, THIRD, { task: 'second task', claims: ['statusline.ps1'] });
  const cfg = seedLive([[process.pid, MINE], [livePid(), THEIRS], [livePid(), THIRD]]);
  const reason = reasonOf(run(root, edit(root, path.join(root, 'statusline.ps1')), cfg));
  assert.match(reason, /2 other live sessions/);
  assert.match(reason, /first task/);
  assert.match(reason, /second task/);
});

test('the reason says how to get out of it', () => {
  const root = tmp();
  seed(root, MINE, { guard: 'deny', claims: ['README.md'] });
  seed(root, THEIRS, { claims: ['statusline.ps1'] });
  const reason = reasonOf(run(root, edit(root, path.join(root, 'statusline.ps1'))));
  assert.match(reason, /move off the file/);
  assert.match(reason, /task\.js clear/);
  assert.match(reason, /guard off/);
});

// ---- the pieces ----------------------------------------------------------

// Two ways to say off and one to say deny; everything else asks. The direction
// the unrecognised value falls is the whole point of the default: somebody who
// wrote a word this does not know did not ask to be unguarded, and `ask` is the
// reading they can undo with one keypress.
test('guardMode takes two words for off, one for deny, and asks otherwise', () => {
  assert.equal(guard.guardMode({ guard: 'off' }), null);
  assert.equal(guard.guardMode({ guard: false }), null);
  assert.equal(guard.guardMode({ guard: 'deny' }), 'deny');
  assert.equal(guard.guardMode({ guard: true }), 'ask');
  assert.equal(guard.guardMode({ guard: 'ask' }), 'ask');
  assert.equal(guard.guardMode({ guard: 'yes' }), 'ask');
  assert.equal(guard.guardMode({}), 'ask');
  assert.equal(guard.guardMode(null), 'ask');
});

test('relPath normalises to forward slashes and refuses anything outside the root', () => {
  const root = path.join(os.tmpdir(), 'fankeel-rel');
  assert.equal(guard.relPath(root, path.join(root, 'src', 'a.ts')), 'src/a.ts');
  assert.equal(guard.relPath(root, path.join(root, '..', 'a.ts')), null);
  assert.equal(guard.relPath(root, root), null);
  assert.equal(guard.relPath(root, ''), null);
  assert.equal(guard.relPath('', 'a.ts'), null);
});

// The clock is gone from this signature entirely. Unknown is the only state
// that adds a blocker rather than removing one.
test('blockers reads liveness, not age', () => {
  const mine = { claims: ['README.md'] };
  const others = [{ sessionId: THEIRS, data: { claims: ['a.ts'] } }];
  assert.equal(guard.blockers(mine, others, 'a.ts', { known: true, ids: new Set([THEIRS]) }).length, 1);
  assert.equal(guard.blockers(mine, others, 'a.ts', { known: true, ids: new Set() }).length, 0);
  assert.equal(guard.blockers(mine, others, 'a.ts', { known: false, ids: new Set() }).length, 1);
});

test('a claim with no readable start time cannot win the tie-break', () => {
  const when = ago(3600e3);
  assert.equal(guard.claimedFirst({}, { started: when }), false);
  assert.equal(guard.claimedFirst({ started: 'nonsense' }, { started: when }), false);
  assert.equal(guard.claimedFirst({ started: when }, {}), true);
  assert.equal(guard.claimedFirst({ started: when }, { started: when }), false, 'an exact tie blocks nobody');
});

test('targetOf reads file_path, falls back to notebook_path, and gives up on neither', () => {
  assert.equal(guard.targetOf({ tool_input: { file_path: 'a.ts' } }), 'a.ts');
  assert.equal(guard.targetOf({ tool_input: { notebook_path: 'a.ipynb' } }), 'a.ipynb');
  assert.equal(guard.targetOf({ tool_input: { command: 'ls' } }), null);
  assert.equal(guard.targetOf({ tool_input: {} }), null);
  assert.equal(guard.targetOf({}), null);
});

// The hook asks this question too, one line above the directory read it guards.
// `decide` still asks it on its own, so the module stays answerable without the
// hook and this stays the test of that.
test('decide says nothing at all when the guard is off', () => {
  const root = path.join(os.tmpdir(), 'fankeel-decide');
  const mine = { guard: 'off', claims: ['README.md'] };
  const others = [{ sessionId: THEIRS, data: { claims: ['a.ts'], started: ago(3600e3) } }];
  const liveState = { known: true, ids: new Set([THEIRS]) };
  assert.equal(guard.decide({ mine, others, root, file: path.join(root, 'a.ts'), liveState }), null);
});

test('the refusal names the command that clears a claim nobody is behind', () => {
  const text = guard.reasonFor('web/a.js', [{ sessionId: THEIRS, data: { task: 't', stage: 'build' } }], MINE);
  assert.match(text, /task\.js clear/);
});

// `blockers` drops the sessions whose process is gone, so every holder this text
// can ever name is live. `clear` does not read liveness — it reads the age of the
// entry — so one of those holders is refused without --force and another, quiet
// for longer than the age gate, is not. The printed command has to run for both,
// which is why --force is in it rather than left to the reader to add.
test('the refusal prints the clear command whole, and says why --force is part of it', () => {
  const text = guard.reasonFor('web/a.js', [{ sessionId: THEIRS, data: { task: 't', stage: 'build' } }], MINE);
  assert.match(text, new RegExp('node .*task\\.js clear ' + THEIRS + ' --force --session ' + MINE));
  assert.match(text, /`--force` is printed rather than left to you/);
  // The premise the old wording carried: that a claim only blocks while it is
  // live and `clear` therefore refuses every holder named here. It does not.
  assert.doesNotMatch(text, /a claim only blocks while/);
  // adopt is named only with the precondition attached: a guarded session owns an
  // active task, which is exactly the caller cmdAdopt refuses.
  assert.match(text, /adoptable, though not by this session/);
});

// The old line said "Wait for that task" and nothing else: the session ended
// its turn and no one woke it (docs/90-agent/judgements/2026-11-09-neighbour-wait-no-wake.md).
// The refusal now prints the command that waits and exits when the file is free.
test('the refusal prints the wait command for the file it refused, to run in the background', () => {
  const text = guard.reasonFor('web/a.js', [{ sessionId: THEIRS, data: { task: 't', stage: 'build' } }], MINE);
  assert.match(text, new RegExp('node .*wait\\.js --path web/a\\.js --session ' + MINE));
  assert.match(text, /run_in_background/);
  assert.match(text, /`still held`/);
  assert.doesNotMatch(text, /Wait for that task/);
  assert.match(text, /move off the file/);
});

// ---- the Bash|PowerShell matcher: a read-only agent denied by name --------

const bashCall = (agentType, command, tool) => ({
  session_id: MINE, cwd: undefined, tool_name: tool || 'Bash', agent_type: agentType,
  agent_id: 'agt_01', tool_input: { command },
});

test('a fankeel-reader redirecting output is denied', () => {
  const root = tmp();
  seed(root, MINE, { guard: undefined });
  const out = run(root, bashCall('fankeel-reader', 'ls > files_ref.txt'));
  assert.equal(decisionOf(out), 'deny');
  assert.match(reasonOf(out), /fankeel-reader/);
});

test('the fankeel: prefixed form is read the same way', () => {
  const root = tmp();
  seed(root, MINE, { guard: undefined });
  const out = run(root, bashCall('fankeel:fankeel-reader', 'ls > files_ref.txt'));
  assert.equal(decisionOf(out), 'deny');
});

test('a fankeel-reader piping to grep is not denied', () => {
  const root = tmp();
  seed(root, MINE, { guard: undefined });
  assert.equal(run(root, bashCall('fankeel-reader', 'cat a.txt | grep foo')), '');
});

test('a fankeel-render-reviewer redirect is denied; its render.js run is not', () => {
  const root = tmp();
  seed(root, MINE, { guard: undefined });
  assert.equal(decisionOf(run(root, bashCall('fankeel:fankeel-render-reviewer', 'ls > shots.txt'))), 'deny');
  assert.equal(run(root, bashCall('fankeel-render-reviewer', 'node scripts/render.js --config')), '');
});

test('a fankeel-slimmer redirect is denied', () => {
  const root = tmp();
  seed(root, MINE, { guard: undefined });
  assert.equal(decisionOf(run(root, bashCall('fankeel:fankeel-slimmer', 'ls > out.txt'))), 'deny');
});

test('a fankeel-init-scout redirect is denied', () => {
  const root = tmp();
  seed(root, MINE, { guard: undefined });
  assert.equal(decisionOf(run(root, bashCall('fankeel:fankeel-init-scout', 'ls > out.txt'))), 'deny');
});

test('a fankeel-retro redirect is denied; its conversation.js read is not', () => {
  const root = tmp();
  seed(root, MINE, { guard: undefined });
  assert.equal(decisionOf(run(root, bashCall('fankeel:fankeel-retro', 'node scripts/conversation.js --session x > t.md'))), 'deny');
  assert.equal(run(root, bashCall('fankeel-retro', 'node scripts/conversation.js --session x')), '');
});

test('fankeel-verifier is excluded — it writes its own evidence file', () => {
  const root = tmp();
  seed(root, MINE, { guard: undefined });
  assert.equal(run(root, bashCall('fankeel-verifier', 'ls > evidence.txt')), '');
});

test('a redirect to /dev/null is not a write worth denying', () => {
  const root = tmp();
  seed(root, MINE, { guard: undefined });
  assert.equal(run(root, bashCall('fankeel-reader', 'noisy-command > /dev/null')), '');
});

test('the same identity through PowerShell is denied the same way', () => {
  const root = tmp();
  seed(root, MINE, { guard: undefined });
  const out = run(root, bashCall('fankeel-reader', 'Get-Content a.txt | Out-File b.txt', 'PowerShell'));
  assert.equal(decisionOf(out), 'deny');
});

test('the writes the first list missed are denied too, and git reads still pass', () => {
  const root = tmp();
  seed(root, MINE, { guard: undefined });
  for (const [cmd, tool] of [['git restore a.txt'], ['git apply fix.diff'], ['git switch other'], ['git merge other'],
    ['sed --in-place s/a/b/ f.txt'], ['Copy-Item a.txt b.txt', 'PowerShell'], ['Move-Item a.txt b.txt', 'PowerShell'],
    ['Rename-Item a.txt b.txt', 'PowerShell'], ['Add-Content a.txt x', 'PowerShell']]) {
    const out = run(root, bashCall('fankeel-reader', cmd, tool));
    assert.ok(out, cmd + ' was let through');
    assert.equal(decisionOf(out), 'deny', cmd);
  }
  for (const cmd of ['git show HEAD', 'git diff', 'git log --oneline', 'git status --porcelain']) {
    assert.equal(run(root, bashCall('fankeel-reader', cmd)), '', cmd);
  }
});

test('a session with no entry is not guarded on Bash for the collision guard, but a read-only subagent write is still denied', () => {
  const root = tmp();
  assert.equal(decisionOf(run(root, bashCall('fankeel-reader', 'ls > x'))), 'deny');
  assert.equal(run(root, bashCall(undefined, 'ls > x')), '');
});

// `agent_type` alone is a trap: it is set both inside a subagent and on the
// main thread of a session started with `--agent`, and that second one is a
// real session that owns tasks and must be able to write. `agent_id` is
// present only inside a subagent, so a read-only `agent_type` with no
// `agent_id` is the main thread, not a subagent, and must not be denied.
test('a read-only agent_type with no agent_id is a real session, not a subagent', () => {
  const root = tmp();
  seed(root, MINE, { guard: undefined });
  const out = run(root, {
    session_id: MINE, cwd: undefined, tool_name: 'Bash', agent_type: 'fankeel-reader',
    tool_input: { command: 'echo x > f.txt' },
  });
  assert.equal(out, '');
});

// A read-only subagent's write is refused whether or not the session has an
// active task: the contract is about the agent, not about a task.
test('a read-only subagent write is denied when the session has no active task', () => {
  const root = tmp();
  seed(root, MINE, { active: false });
  const out = run(root, bashCall('fankeel-reader', 'echo x > f.txt'));
  assert.equal(decisionOf(out), 'deny');
});

test('a read-only subagent write is denied when the session is unknown', () => {
  const root = tmp();
  const out = run(root, bashCall('fankeel-reader', 'echo x > f.txt', 'PowerShell'));
  assert.equal(decisionOf(out), 'deny');
});

test('a read-only subagent read passes when the session has no active task', () => {
  const root = tmp();
  seed(root, MINE, { active: false });
  assert.equal(run(root, bashCall('fankeel-reader', 'cat a.txt | grep foo')), '');
});

test('a write-capable subagent writing with no active task is not denied', () => {
  const root = tmp();
  seed(root, MINE, { active: false });
  assert.equal(run(root, bashCall('fankeel-implementer', 'echo x > f.txt')), '');
});

test('the main thread with a read-only agent_type and no active task is not denied', () => {
  const root = tmp();
  seed(root, MINE, { active: false });
  const out = run(root, { session_id: MINE, tool_name: 'Bash', agent_type: 'fankeel-reader', tool_input: { command: 'echo x > f.txt' } });
  assert.equal(out, '');
});

// N23: `=>`, `->`, `>&` and a `>` inside quotes write no file, and `>> /dev/null`
// is the same exemption `> /dev/null` already had. All of them read as a
// redirect before this, which is how `x => y` got a reader's Bash denied.
test('writesFiles does not mistake =>, ->, >&, a quoted > or >> /dev/null for a redirect', () => {
  for (const cmd of [
    'node -e "[1].map(x => x)"',
    "git log -S '=> y' --oneline",
    "node -e \"console.log('a->b')\"",
    'cmd 2>&1',
    'grep "a > b" file.txt',
    'cmd >> /dev/null',
    'cmd > $null',
  ]) {
    assert.equal(guard.writesFiles(cmd), false, cmd);
  }
  for (const cmd of [
    'echo x > f',
    'cmd >> log',
    'cmd 2> err.txt',
    'echo "a" > f',
    'cmd 2>&1 > out.txt',
    'cmd &> out',
  ]) {
    assert.equal(guard.writesFiles(cmd), true, cmd);
  }
});

// §12: a `node -e`/`--eval` script's own fs writes were invisible to every
// pattern above — this closes it — and a read-only `node -e` (`readFileSync`,
// `require`) still passes, same as before.
test('writesFiles catches a node -e/--eval script that writes a file, and still allows a read-only one', () => {
  for (const cmd of [
    "node -e \"require('fs').writeFileSync('x', 'y')\"",
    "node --eval \"require('fs').appendFileSync('x', 'y')\"",
    "node -e \"fs.createWriteStream('x')\"",
    "node -e \"require('fs').renameSync('a', 'b')\"",
    "node -e \"require('fs').unlinkSync('x')\"",
    "node -e \"require('fs').rmSync('x')\"",
    "node -e \"require('fs').mkdirSync('x')\"",
    "node -e \"require('fs').copyFileSync('a', 'b')\"",
  ]) {
    assert.equal(guard.writesFiles(cmd), true, cmd);
  }
  for (const cmd of [
    "node -e \"console.log(require('fs').readFileSync('x', 'utf8'))\"",
    "node -e \"console.log(require('./x.js'))\"",
  ]) {
    assert.equal(guard.writesFiles(cmd), false, cmd);
  }
});

// §12: same shape for `python -c` — `open(..., 'w'|'a'|'x')`, `write_text`,
// `os.remove`, and any use of `shutil` all count as a write.
test('writesFiles catches a python -c script that writes a file', () => {
  for (const cmd of [
    "python -c \"open('f.txt', 'w').write('y')\"",
    "python3 -c \"open('f.txt', 'a').write('y')\"",
    "python -c \"open('f.txt', 'x').write('y')\"",
    "python -c \"import pathlib; pathlib.Path('f.txt').write_text('y')\"",
    "python -c \"import os; os.remove('f.txt')\"",
    "python -c \"import shutil; shutil.rmtree('f')\"",
  ]) {
    assert.equal(guard.writesFiles(cmd), true, cmd);
  }
  assert.equal(guard.writesFiles("python -c \"print(open('f.txt').read())\""), false);
});

// ---- the controlled-stage matcher: the controller cannot write during one -

const agentsOn = (root, value) => {
  fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
  fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': value }));
};

test('a main-thread Edit is denied while its stage is controlled', () => {
  const root = tmp();
  seed(root, MINE, { stage: 'survey', claims: [] });
  agentsOn(root, 'true'); // true means survey only
  const out = run(root, edit(root, path.join(root, 'notes.md')));
  assert.equal(decisionOf(out), 'deny');
  assert.match(reasonOf(out), /survey/);
});

test('a main-thread Write is denied when the stage is on a custom stage.agents list', () => {
  const root = tmp();
  seed(root, MINE, { stage: 'build', claims: [] });
  agentsOn(root, 'survey,build,verify');
  const out = run(root, edit(root, path.join(root, 'notes.md'), 'Write'));
  assert.equal(decisionOf(out), 'deny');
});

test('NotebookEdit is denied the same way', () => {
  const root = tmp();
  seed(root, MINE, { stage: 'survey', claims: [] });
  agentsOn(root, 'true');
  const out = run(root, edit(root, path.join(root, 'a.ipynb'), 'NotebookEdit'));
  assert.equal(decisionOf(out), 'deny');
});

test('a main-thread Edit is allowed at a stage off stage.agents\'s list', () => {
  const root = tmp();
  seed(root, MINE, { stage: 'build', claims: [] });
  agentsOn(root, 'true'); // true means survey only — build is not controlled
  assert.equal(run(root, edit(root, path.join(root, 'notes.md'))), '');
});

test('a subagent Edit (agent_id set) is not denied by the controlled-stage matcher', () => {
  const root = tmp();
  seed(root, MINE, { stage: 'survey', claims: [] });
  agentsOn(root, 'true');
  const payload = edit(root, path.join(root, 'notes.md'));
  payload.agent_id = 'agt_01';
  assert.equal(run(root, payload), '');
});

test('Bash is untouched by the controlled-stage matcher, even during a controlled stage', () => {
  const root = tmp();
  seed(root, MINE, { stage: 'survey', claims: [] });
  agentsOn(root, 'true');
  assert.equal(run(root, { session_id: MINE, cwd: root, tool_name: 'Bash', tool_input: { command: 'node scripts/task.js stage design' } }), '');
});

// Not "a missing or unreadable profile.json": `lib/profile.js`'s `readOne`
// already catches every `fs.readFileSync`/`JSON.parse` failure itself and
// falls back to the builtins, so neither an absent file nor a malformed one
// ever reaches this hook's own try/catch at all — a test seeding either one
// cannot tell a working catch from a `catch (e) { controlled = true; }`
// mutation, because that branch is never entered either way. What does reach
// it: `lib/profile.js#read` calls `machineFile(configDir)`, which hands
// `configDir` straight to `path.join` with no type check, and `path.join`
// throws for anything that is not a string — a real, reachable failure a
// corrupted `configDir` field on the session record can trigger.
test('a profile read that throws does not deny — the catch does not swallow a real failure into controlled = true', () => {
  const root = tmp();
  seed(root, MINE, { stage: 'survey', claims: [], configDir: 123 });
  assert.equal(run(root, edit(root, path.join(root, 'notes.md'))), '');
});

// ---- the brain-dispatch matcher: no stage agent for a stage nobody handed to one -
// 2026-09-23, design: a fankeel-brain was dispatched for a stage stage.agents
// did not name, gate.js substituted nothing, and the user read the placeholder.

const dispatch = (root, type, tool) => ({
  session_id: MINE,
  cwd: root,
  tool_name: tool || 'Agent',
  tool_input: { subagent_type: type, description: 'stage agent', prompt: 'design' },
});

test('a fankeel-brain dispatched for a stage stage.agents does not name is denied, and told to do the stage here', () => {
  const root = tmp();
  seed(root, MINE, { stage: 'design', claims: [] });
  agentsOn(root, 'survey,build,verify');
  const out = run(root, dispatch(root, 'fankeel:fankeel-brain'));
  assert.equal(decisionOf(out), 'deny');
  assert.match(reasonOf(out), /`design` is not on stage\.agents \(survey,build,verify\)/);
  assert.match(reasonOf(out), /Do the stage here, in this session\./);
});

test('the bare agent name and the Task tool name are read the same way', () => {
  const root = tmp();
  seed(root, MINE, { stage: 'design', claims: [] });
  agentsOn(root, 'survey');
  assert.equal(decisionOf(run(root, dispatch(root, 'fankeel-brain', 'Task'))), 'deny');
});

test('an effort variant of the brain is read as the brain', () => {
  const root = tmp();
  seed(root, MINE, { stage: 'design', claims: [] });
  agentsOn(root, 'survey');
  assert.equal(decisionOf(run(root, dispatch(root, 'fankeel:fankeel-brain-xhigh'))), 'deny');
});

test('with stage.agents unset, a fankeel-brain is denied', () => {
  const root = tmp();
  seed(root, MINE, { stage: 'survey', claims: [] });
  assert.match(reasonOf(run(root, dispatch(root, 'fankeel:fankeel-brain'))), /is not on stage\.agents \(none\)/);
});

test('a fankeel-brain for a controlled stage is let through', () => {
  const root = tmp();
  seed(root, MINE, { stage: 'build', claims: [] });
  agentsOn(root, 'survey,build,verify');
  assert.equal(run(root, dispatch(root, 'fankeel:fankeel-brain')), '');
});

test('any other subagent is let through on a stage nobody controls', () => {
  const root = tmp();
  seed(root, MINE, { stage: 'design', claims: [] });
  agentsOn(root, 'survey');
  assert.equal(run(root, dispatch(root, 'fankeel:fankeel-reader')), '');
  assert.equal(run(root, Object.assign(dispatch(root, 'general-purpose'), { tool_input: { subagent_type: 'general-purpose', model: 'sonnet', description: 'stage agent', prompt: 'design' } })), '');
});

test('a profile read that throws lets the dispatch through', () => {
  const root = tmp();
  seed(root, MINE, { stage: 'design', claims: [], configDir: 123 });
  assert.equal(run(root, dispatch(root, 'fankeel:fankeel-brain')), '');
});

test('the manifest sends Agent and Task calls to the guard', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '.claude-plugin', 'plugin.json'), 'utf8'));
  const entry = manifest.hooks.PreToolUse.find((g) => g.matcher === 'Agent|Task');
  assert.ok(entry, 'no PreToolUse entry matches Agent|Task');
  assert.match(entry.hooks[0].command, /hooks\/guard\.js/);
});

// ---- the controlled-stage matcher, shell half: the controller's own command -

const shellCall = (root, command, tool) => ({
  session_id: MINE, cwd: root, tool_name: tool || 'Bash', tool_input: { command },
});
const CONTROLLED = (stage) => 'fankeel: ' + stage + ' is a controlled stage — this command writes to disk, and its stage agent '
  + 'does the writing here, not the controller. Dispatch it, relay a path, ask.';

test('a main-thread shell command that writes is denied while its stage is controlled', () => {
  const root = tmp();
  seed(root, MINE, { stage: 'build', claims: [] });
  agentsOn(root, 'survey,build,verify');
  const out = run(root, shellCall(root, 'sed -i s/a/b/ x.js'));
  assert.equal(decisionOf(out), 'deny');
  assert.equal(reasonOf(out), CONTROLLED('build'));
  assert.equal(reasonOf(run(root, shellCall(root, 'Set-Content x.txt hi', 'PowerShell'))), CONTROLLED('build'));
});

test('a controlled stage lets the controller\'s read-only commands and its own scripts through', () => {
  const root = tmp();
  seed(root, MINE, { stage: 'build', claims: [] });
  agentsOn(root, 'survey,build,verify');
  for (const command of [
    'git status',
    'node scripts/task.js show --session x 2>&1 | head -40',
    'node scripts/await.js --session x',
    'node scripts/commit.js .fankeel/build/task-1/survey-commit.md',
    'node scripts/task.js stage plan --session x',
    'node scripts/todo.js list',
  ]) {
    assert.equal(run(root, shellCall(root, command)), '', command);
  }
});

test('a controlled stage lets the controller write its /fankeel-ask brief and nothing else', () => {
  const root = tmp();
  seed(root, MINE, { stage: 'survey', claims: [] });
  agentsOn(root, 'survey,build,verify');
  const write = (file) => ({ session_id: MINE, cwd: root, tool_name: 'Write', tool_input: { file_path: file, content: 'q' } });
  assert.equal(run(root, write(path.join(root, '.fankeel', 'build', 'ask', '1-memory-brief.md'))), '');
  assert.equal(run(root, write('.fankeel/build/ask/2-memory-brief.md')), '');
  assert.equal(decisionOf(run(root, write(root + '/.fankeel/build/ask/../survey.md'))), 'deny');
  assert.equal(decisionOf(run(root, write(path.join(root, 'notes.md')))), 'deny');
  assert.equal(run(root, shellCall(root, 'node scripts/judge.js record --session x --brief .fankeel/build/ask/1-memory-brief.md --answer - --slug memory')), '');
});

test('the same shell write is let through at a stage off stage.agents\'s list', () => {
  const root = tmp();
  seed(root, MINE, { stage: 'build', claims: [] });
  agentsOn(root, 'true'); // true means survey only — build is not controlled
  assert.equal(run(root, shellCall(root, 'sed -i s/a/b/ x.js')), '');
});

test('a subagent\'s shell write (agent_id set) is not the controller\'s, and is not denied by this rule', () => {
  const root = tmp();
  seed(root, MINE, { stage: 'build', claims: [] });
  agentsOn(root, 'survey,build,verify');
  const payload = shellCall(root, 'sed -i s/a/b/ x.js');
  payload.agent_id = 'agt_01';
  payload.agent_type = 'fankeel:fankeel-implementer';
  assert.equal(run(root, payload), '');
});

test('a read-only agent on a controlled stage is still refused by its own rule, in its own words', () => {
  const root = tmp();
  seed(root, MINE, { stage: 'build', claims: [] });
  agentsOn(root, 'survey,build,verify');
  assert.match(reasonOf(run(root, bashCall('fankeel-reader', 'ls > files_ref.txt'))), /read-only agent_type fankeel-reader/);
});

test('a controller\'s git commit on a controlled stage is refused before the commit scan runs', () => {
  const root = tmp();
  seed(root, MINE, { stage: 'build', claims: [] });
  agentsOn(root, 'survey,build,verify');
  assert.equal(reasonOf(run(root, shellCall(root, 'git commit -m x'))), CONTROLLED('build'));
});

test('a profile read that throws lets the shell write through', () => {
  const root = tmp();
  seed(root, MINE, { stage: 'survey', claims: [], configDir: 123 });
  assert.equal(run(root, shellCall(root, 'sed -i s/a/b/ x.js')), '');
});

// Judgement 76: the controller's own scratch directory — the one its briefs
// name — is let through a controlled stage, and the refusal names it.
test('a controlled stage lets the controller write into its own scratch directory, and the refusal names it', () => {
  const root = tmp();
  seed(root, MINE, { stage: 'survey', claims: [], started: '2026-09-19T09:30:12.345Z' });
  agentsOn(root, 'survey,build,verify');
  const write = (file) => ({ session_id: MINE, cwd: root, tool_name: 'Write', tool_input: { file_path: file, content: 'q' } });
  const scratch = path.join(root, '.fankeel', 'build', 'task-20260919T093012', 'scratch');
  assert.equal(run(root, write(path.join(scratch, 'probe.js'))), '');
  assert.equal(run(root, write('.fankeel/build/task-20260919T093012/scratch/deep/x.txt')), '');
  assert.equal(decisionOf(run(root, write(path.join(scratch, '..', 'survey.md')))), 'deny');
  assert.equal(decisionOf(run(root, write(scratch))), 'deny');
  const out = run(root, write(path.join(root, 'notes.md')));
  assert.equal(decisionOf(out), 'deny');
  assert.ok(reasonOf(out).includes(scratch.split(path.sep).join('/') + '/'), reasonOf(out));
});
