'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, execFile } = require('node:child_process');
const http = require('node:http');

const tmp = require('./tmp.js');
const serve = require('../lib/serve.js');

// A loaded machine slows git past the hook's 2.5s; these tests need its answer.
process.env.FANKEEL_GIT_TIMEOUT = '30000';

const HOOK = path.join(__dirname, '..', 'hooks', 'inject.js');
const PLUGIN = path.join(__dirname, '..');

const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const THEIRS = 'bbbbbbbb-0000-4000-8000-000000000002';

// A pid no operating system hands out: Linux caps pid_max at 2^22 and Windows
// never comes near it, so signalling it is ESRCH on both.
const GONE_PID = 2147483646;

const ago = (ms) => new Date(Date.now() - ms).toISOString();

function seed(root, sessionId, over) {
  const dir = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  const data = Object.assign({
    task: 'rework the colour ramp',
    scope: ['statusline.ps1'],
    stage: 'implement',
    active: true,
    started: ago(2 * 3600e3),
    updated: ago(3600e3),
  }, over);
  fs.writeFileSync(path.join(dir, sessionId + '.json'), JSON.stringify(data, null, 2) + '\n');
  return data;
}

// Claude Code's own session registry, which is not fankeel's: one file per
// running session, named for the pid that owns it. This session goes into it
// every time, because a directory `readLive` cannot find itself in is the wrong
// directory and everything in it counts live.
function seedLive(cfg, entries) {
  const dir = path.join(cfg, 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  for (const [sessionId, pid] of entries) {
    fs.writeFileSync(path.join(dir, pid + '.json'), JSON.stringify({ pid, sessionId }) + '\n');
  }
}

// Runs the real hook the way Claude Code does: payload on stdin, everything else
// from the environment. `FANKEEL_SERVE=off` keeps a `/fankeel` prompt from
// starting a station — a test that opened a browser is a test nobody runs twice.
function run(payload, claudeDir) {
  const out = execFileSync(process.execPath, [HOOK], {
    input: typeof payload === 'string' ? payload : JSON.stringify(payload),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: claudeDir || tmp('fankeel-cfg-'), FANKEEL_SERVE: 'off' }),
  });
  return out;
}

const context = (out) => JSON.parse(out).hookSpecificOutput.additionalContext;
const readEntry = (root, sid) =>
  JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', sid + '.json'), 'utf8'));
const leadOf = (cfg, sid) =>
  fs.readFileSync(path.join(cfg, 'modes', sid, 'fankeel.lead'), 'utf8');

test('a project with no .fankeel says nothing', () => {
  const root = tmp('fankeel-hook-');
  assert.equal(run({ session_id: MINE, cwd: root }), '');
});

test('a session with no entry of its own says nothing', () => {
  const root = tmp('fankeel-hook-');
  seed(root, THEIRS);
  assert.equal(run({ session_id: MINE, cwd: root }), '');
});

test('a stood-down entry says nothing', () => {
  const root = tmp('fankeel-hook-');
  seed(root, MINE, { active: false });
  assert.equal(run({ session_id: MINE, cwd: root }), '');
});

test('an active entry injects its task', () => {
  const root = tmp('fankeel-hook-');
  seed(root, MINE);
  const ctx = context(run({ session_id: MINE, cwd: root }));
  assert.match(ctx, /FANKEEL ACTIVE — rework the colour ramp @ implement/);
  assert.match(ctx, /stage rules:/);
});

// The whole round trip through the real hook: a transcript on disk, the figure
// read out of it, and the entry carrying it afterwards. The unit tests below
// `touch` prove the arithmetic; only this proves the number ever arrives.
test('the hook records what the transcript says the session is holding', () => {
  const root = tmp('fankeel-hook-');
  seed(root, MINE, { stage: 'survey' });
  const jsonl = path.join(tmp('fankeel-transcript-'), 'session.jsonl');
  const usage = (read) => JSON.stringify({
    type: 'assistant',
    message: { usage: { input_tokens: 12, cache_creation_input_tokens: 0, cache_read_input_tokens: read } },
  }) + '\n';

  fs.writeFileSync(jsonl, usage(119988));
  run({ session_id: MINE, cwd: root, transcript_path: jsonl });
  fs.appendFileSync(jsonl, usage(341988));
  run({ session_id: MINE, cwd: root, transcript_path: jsonl });

  assert.deepEqual(readEntry(root, MINE).burn, { survey: [120000, 342000] });
});

// A hook that cannot read the transcript still has a block to deliver, and the
// entry it leaves behind must not carry a guess.
test('a missing or absent transcript leaves the entry without a burn', () => {
  const root = tmp('fankeel-hook-');
  seed(root, MINE, { stage: 'survey' });
  run({ session_id: MINE, cwd: root });
  run({ session_id: MINE, cwd: root, transcript_path: path.join(root, 'nope.jsonl') });
  assert.equal(readEntry(root, MINE).burn, undefined);
});

test('the payload shape is what Claude Code expects', () => {
  const root = tmp('fankeel-hook-');
  seed(root, MINE);
  const parsed = JSON.parse(run({ session_id: MINE, cwd: root }));
  assert.equal(parsed.hookSpecificOutput.hookEventName, 'UserPromptSubmit');
  assert.equal(typeof parsed.hookSpecificOutput.additionalContext, 'string');
});

test('another live session in the same file is reported as an overlap', () => {
  const root = tmp('fankeel-hook-');
  seed(root, MINE);
  seed(root, THEIRS, { task: 'retune the 5h ramp', scope: ['statusline.ps1'] });
  const ctx = context(run({ session_id: MINE, cwd: root }));
  assert.match(ctx, /also in progress:/);
  assert.match(ctx, /<< overlaps: statusline\.ps1/);
});

test('another live session elsewhere is listed without a marker', () => {
  const root = tmp('fankeel-hook-');
  seed(root, MINE);
  seed(root, THEIRS, { task: 'rewrite the installer', scope: ['install.ps1'] });
  const ctx = context(run({ session_id: MINE, cwd: root }));
  assert.match(ctx, /rewrite the installer/);
  assert.equal(ctx.includes('overlaps'), false);
});

test('this session never appears in its own also-in-progress block', () => {
  const root = tmp('fankeel-hook-');
  seed(root, MINE);
  const ctx = context(run({ session_id: MINE, cwd: root }));
  assert.equal(ctx.includes('also in progress'), false);
});

test('CLAUDE_PROJECT_DIR wins over cwd', () => {
  const root = tmp('fankeel-hook-');
  const elsewhere = tmp('fankeel-else-');
  seed(root, MINE);
  const out = execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: MINE, cwd: elsewhere }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, {
      CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-'),
      CLAUDE_PROJECT_DIR: root,
    }),
  });
  assert.match(context(out), /rework the colour ramp/);
});

test('a payload that is not JSON says nothing and exits 0', () => {
  assert.equal(run('{ not json'), '');
});

test('an empty payload says nothing and exits 0', () => {
  assert.equal(run(''), '');
});

test('a payload with no session_id says nothing', () => {
  const root = tmp('fankeel-hook-');
  seed(root, MINE);
  assert.equal(run({ cwd: root }), '');
});

test('a malformed session_id says nothing', () => {
  const root = tmp('fankeel-hook-');
  seed(root, MINE);
  assert.equal(run({ session_id: '../../etc/passwd', cwd: root }), '');
});

test('a broken sibling entry is skipped and the rest still renders', () => {
  const root = tmp('fankeel-hook-');
  seed(root, MINE);
  fs.writeFileSync(
    path.join(root, '.fankeel', 'sessions', 'cccccccc-0000-4000-8000-000000000003.json'),
    '{ truncated',
  );
  seed(root, THEIRS, { task: 'still here', scope: ['install.ps1'] });
  const ctx = context(run({ session_id: MINE, cwd: root }));
  assert.match(ctx, /still here/);
});

test('running advances this entry updated and nothing else', () => {
  const root = tmp('fankeel-hook-');
  const before = seed(root, MINE);
  run({ session_id: MINE, cwd: root });
  const after = readEntry(root, MINE);
  assert.ok(Date.parse(after.updated) > Date.parse(before.updated));
  for (const k of Object.keys(before)) {
    if (k === 'updated') continue;
    assert.deepEqual(after[k], before[k], 'field ' + k + ' changed');
  }
});

test('another session entry is byte-identical after a run', () => {
  const root = tmp('fankeel-hook-');
  seed(root, MINE);
  seed(root, THEIRS, { task: 'untouched', scope: ['install.ps1'] });
  const file = path.join(root, '.fankeel', 'sessions', THEIRS + '.json');
  const before = fs.readFileSync(file);
  run({ session_id: MINE, cwd: root });
  assert.deepEqual(fs.readFileSync(file), before);
});

test('with the mode off nothing at all is written', () => {
  const root = tmp('fankeel-hook-');
  const cfg = tmp('fankeel-cfg-');
  run({ session_id: MINE, cwd: root }, cfg);
  assert.equal(fs.existsSync(path.join(root, '.fankeel')), false);
  assert.equal(fs.existsSync(path.join(cfg, 'modes')), false);
});

test('the badge carries the stage', () => {
  const root = tmp('fankeel-hook-');
  const cfg = tmp('fankeel-cfg-');
  seed(root, MINE, { stage: 'design' });
  run({ session_id: MINE, cwd: root }, cfg);
  assert.equal(fs.readFileSync(path.join(cfg, 'modes', MINE, 'fankeel'), 'utf8'), 'design\n');
});

test('the badge carries clash when another live session overlaps', () => {
  const root = tmp('fankeel-hook-');
  const cfg = tmp('fankeel-cfg-');
  seed(root, MINE);
  seed(root, THEIRS, { scope: ['statusline.ps1'] });
  run({ session_id: MINE, cwd: root }, cfg);
  assert.equal(fs.readFileSync(path.join(cfg, 'modes', MINE, 'fankeel'), 'utf8'), 'clash\n');
});

test('a clash takes the badge slot, and leaves the lead line its stage', () => {
  const root = tmp('fankeel-hook-');
  const cfg = tmp('fankeel-cfg-');
  seed(root, MINE, { stage: 'build' });
  seed(root, THEIRS, { scope: ['statusline.ps1'] });
  run({ session_id: MINE, cwd: root }, cfg);

  // One word is all the shared line has, so there the collision outranks the
  // stage.
  assert.equal(fs.readFileSync(path.join(cfg, 'modes', MINE, 'fankeel'), 'utf8'), 'clash\n');

  // The lead line has a field of its own for the collision, and it is already
  // filled. Spending the word on it as well would state one fact twice while
  // destroying the only copy of another — the stage has nowhere else to live.
  const lead = leadOf(cfg, MINE);
  assert.match(lead, /^word=build$/m);
  assert.match(lead, /^others=1$/m);
});

test('the lead names the registry root', () => {
  // Reuse the fixture the `/^word=build$/m` test builds; `root` is that
  // fixture's registry directory and `cfg` its config directory.
  const root = tmp('fankeel-hook-');
  const cfg = tmp('fankeel-cfg-');
  seed(root, MINE, { stage: 'build' });
  seed(root, THEIRS, { scope: ['statusline.ps1'] });
  run({ session_id: MINE, cwd: root }, cfg);
  const lead = leadOf(cfg, MINE);
  assert.match(lead, new RegExp('^root=' + root.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&') + '$', 'm'));
});

// The lead line carries the guard so a statusline can show it, and what it has
// to carry is the mode rather than the field. Since the default became `ask` the
// field is empty on exactly the sessions the guard is loudest on, so a raw read
// would report off while the prompts were landing.
test('the lead line reports the guard that is running, not the field', () => {
  const root = tmp('fankeel-hook-');

  const on = tmp('fankeel-cfg-');
  seed(root, MINE, { stage: 'build' });
  run({ session_id: MINE, cwd: root }, on);
  assert.match(leadOf(on, MINE), /^guard=ask$/m, 'no field means the default, which is ask');

  const off = tmp('fankeel-cfg-');
  seed(root, MINE, { stage: 'build', guard: 'off' });
  run({ session_id: MINE, cwd: root }, off);
  assert.doesNotMatch(leadOf(off, MINE), /^guard=/m, 'off is the one that paints nothing');
});

test('an overlapping session whose process has exited paints nothing', () => {
  const root = tmp('fankeel-hook-');
  const cfg = tmp('fankeel-cfg-');
  seed(root, MINE, { stage: 'build' });
  seed(root, THEIRS, { scope: ['statusline.ps1'] });
  seedLive(cfg, [[MINE, process.pid], [THEIRS, GONE_PID]]);
  const ctx = context(run({ session_id: MINE, cwd: root }, cfg));

  // The badge, the lead count and the injected text come off one filter now, so
  // no two of them can disagree about whether anybody is in this file.
  assert.equal(fs.readFileSync(path.join(cfg, 'modes', MINE, 'fankeel'), 'utf8'), 'build\n');
  assert.doesNotMatch(leadOf(cfg, MINE), /^others=/m);
  assert.equal(ctx.includes('<< overlaps:'), false);
  assert.equal(ctx.includes('also in progress'), false);
});

test('an overlapping session whose process is running paints all three', () => {
  const root = tmp('fankeel-hook-');
  const cfg = tmp('fankeel-cfg-');
  seed(root, MINE, { stage: 'build' });
  seed(root, THEIRS, { scope: ['statusline.ps1'] });
  // Two live pids, because one file per pid means the neighbour cannot share
  // this one. The parent is running by definition: it is waiting on this test.
  seedLive(cfg, [[MINE, process.pid], [THEIRS, process.ppid]]);
  const ctx = context(run({ session_id: MINE, cwd: root }, cfg));
  assert.equal(fs.readFileSync(path.join(cfg, 'modes', MINE, 'fankeel'), 'utf8'), 'clash\n');
  assert.match(leadOf(cfg, MINE), /^others=1$/m);
  assert.match(ctx, /<< overlaps: statusline\.ps1/);
});

test('an unreadable sessions directory costs nothing but the extras', () => {
  const root = tmp('fankeel-hook-');
  seed(root, MINE);
  fs.rmSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'));
  assert.equal(run({ session_id: MINE, cwd: root }), '');
});

const badgeOf = (cfg, sid) => path.join(cfg, 'modes', sid, 'fankeel');

test('a /fankeel prompt with no entry raises the init badge', () => {
  const root = tmp('fankeel-hook-');
  const cfg = tmp('fankeel-cfg-');
  const out = run({ session_id: MINE, cwd: root, prompt: '/fankeel @Waypoint' }, cfg);
  assert.match(context(out), new RegExp(MINE));
  assert.equal(fs.readFileSync(badgeOf(cfg, MINE), 'utf8').trim(), 'init');
  const lead = leadOf(cfg, MINE);
  assert.match(lead, /^word=init$/m);
  assert.match(lead, /^step=0$/m);
  assert.doesNotMatch(lead, /^steps=/m, 'a denominator before a route is a count the next command contradicts');
});

test('the plugin-qualified form raises it too, and fankeel-audit does not', () => {
  const root = tmp('fankeel-hook-');
  const yes = tmp('fankeel-cfg-');
  run({ session_id: MINE, cwd: root, prompt: '/fankeel:fankeel look at this' }, yes);
  assert.equal(fs.readFileSync(badgeOf(yes, MINE), 'utf8').trim(), 'init');

  const no = tmp('fankeel-cfg-');
  run({ session_id: MINE, cwd: root, prompt: '/fankeel-audit' }, no);
  assert.equal(fs.existsSync(path.join(no, 'modes', MINE)), false, 'audit starts no task');
});

test('an ordinary prompt with no entry writes nothing at all', () => {
  const root = tmp('fankeel-hook-');
  const cfg = tmp('fankeel-cfg-');
  run({ session_id: MINE, cwd: root, prompt: 'what does this repository do' }, cfg);
  assert.equal(fs.existsSync(path.join(cfg, 'modes', MINE)), false);
});

test('an init badge is taken down by the next ordinary prompt', () => {
  const root = tmp('fankeel-hook-');
  const cfg = tmp('fankeel-cfg-');
  run({ session_id: MINE, cwd: root, prompt: '/fankeel' }, cfg);
  assert.equal(fs.existsSync(badgeOf(cfg, MINE)), true);
  run({ session_id: MINE, cwd: root, prompt: 'never mind' }, cfg);
  assert.equal(fs.existsSync(badgeOf(cfg, MINE)), false);
  assert.equal(fs.existsSync(badgeOf(cfg, MINE) + '.lead'), false);
});

test('a badge another plugin owns is not cleared by this one', () => {
  const root = tmp('fankeel-hook-');
  const cfg = tmp('fankeel-cfg-');
  const dir = path.join(cfg, 'modes', MINE);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'fankeel'), 'survey');
  run({ session_id: MINE, cwd: root, prompt: 'unrelated' }, cfg);
  assert.equal(fs.readFileSync(path.join(dir, 'fankeel'), 'utf8').trim(), 'survey',
    'no entry and no init word means leave it alone');
});

// The id typed into `task.js --session` has to be the id the hooks read, and
// nothing on screen distinguishes it: a background task's output directory and
// a scratch directory both carry one in the same shape. So the hook holding the
// real one says it, on the single prompt where it is about to be needed.
test('a /fankeel prompt is answered with the id the hooks use', () => {
  const dir = tmp('fankeel-hook-');
  const cfg = tmp('fankeel-cfg-');
  const text = context(run({ session_id: MINE, cwd: dir, prompt: '/fankeel' }, cfg));
  assert.match(text, new RegExp(MINE));
  assert.match(text, /--session/, 'it has to say what the id is for');
  assert.match(text, /^station: \d+ stale, \d+ live — /m, 'the block names the page');
  assert.ok(fs.existsSync(path.join(cfg, 'fankeel', 'index.html')), 'the page was written at the prompt');
});

test('a /fankeel prompt inside a registry leaves a copy of the page beside it', () => {
  const root = tmp('fankeel-hook-');
  const cfg = tmp('fankeel-cfg-');
  seed(root, THEIRS, { active: false });
  run({ session_id: MINE, cwd: root, prompt: '/fankeel' }, cfg);
  assert.ok(fs.existsSync(path.join(root, '.fankeel', 'index.html')));
  assert.match(fs.readFileSync(path.join(root, '.fankeel', '.gitignore'), 'utf8'), /^index\.html$/m);
});

// The cost stays on that one prompt. Every other prompt in every session on the
// machine that is not in the mode still writes nothing at all.
test('an ordinary prompt with no entry is answered with nothing', () => {
  const dir = tmp('fankeel-hook-');
  assert.equal(run({ session_id: MINE, cwd: dir, prompt: 'what does this repository do' }), '');
  assert.equal(run({ session_id: MINE, cwd: dir, prompt: '/fankeel-audit' }), '');
});

// The id goes back into the conversation, so it is read back only when it is
// actually a session id. A payload field is Claude Code's to send, not this
// hook's to vouch for.
test('a malformed session_id is not read back even on a /fankeel prompt', () => {
  const dir = tmp('fankeel-hook-');
  assert.equal(run({ session_id: '../../etc/passwd', cwd: dir, prompt: '/fankeel' }), '');
});

test('the /fankeel prompt carries rules, not only the session id', () => {
  const root = tmp('fankeel-hook-');
  const cfg = tmp('fankeel-cfg-');
  const text = context(run({ session_id: MINE, cwd: root, prompt: '/fankeel' }, cfg));
  assert.match(text, new RegExp(MINE), 'the id it already said');
  assert.match(text, /init rules:/, 'the badge is raised with nothing behind it');
  assert.match(text, /TODO\.md/, 'nothing tells it to read TODO.md before asking');
  assert.match(text, /orient\.js/);
  assert.match(text, /then AskUserQuestion/, 'no shape for what it puts on screen');
});

// The other half of how a claim gets onto the record. `hooks/touch.js` sees
// Edit, Write and NotebookEdit; everything else — a `sed`, a `node -e`, a build
// script, an MCP write tool — reaches the disk without any hook firing, and this
// hook is where git is asked what happened.
function gitRepo() {
  const dir = tmp('fankeel-hook-');
  const g = (args) => execFileSync('git', args, { cwd: dir, stdio: ['ignore', 'ignore', 'ignore'] });
  g(['init', '-q']);
  g(['config', 'user.email', 'test@example.invalid']);
  g(['config', 'user.name', 'test']);
  g(['config', 'commit.gpgsign', 'false']);
  fs.writeFileSync(path.join(dir, 'kept.js'), 'one\n');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'sessions/\nstation/\nstation.bat\nstation.sh\n');
  g(['add', '-A']);
  g(['commit', '-qm', 'base']);
  return dir;
}

test('a write no hook saw is seen on the next prompt @slow', () => {
  const root = gitRepo();
  seed(root, MINE, { claims: [] });
  fs.mkdirSync(path.join(root, 'api'), { recursive: true });
  fs.writeFileSync(path.join(root, 'api', 'routes.js'), 'sed did this\n');
  run({ session_id: MINE, cwd: root, prompt: 'carry on' });
  assert.deepEqual(readEntry(root, MINE).seen, ['api/routes.js']);
});

test('a file dirty before the task started is not claimed @slow', () => {
  const root = gitRepo();
  seed(root, MINE, { claims: [] });
  fs.appendFileSync(path.join(root, 'kept.js'), 'two\n');
  const then = Date.now() - 48 * 3600e3;
  fs.utimesSync(path.join(root, 'kept.js'), then / 1000, then / 1000);
  run({ session_id: MINE, cwd: root, prompt: 'carry on' });
  assert.equal(readEntry(root, MINE).seen, undefined);
});

test('a session not in the mode never asks git anything', () => {
  const root = gitRepo();
  seed(root, MINE, { active: false });
  fs.writeFileSync(path.join(root, 'kept.js'), 'changed\n');
  const before = fs.readFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), 'utf8');
  run({ session_id: MINE, cwd: root, prompt: 'carry on' });
  assert.equal(fs.readFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), 'utf8'), before);
});

// A refusal nobody is told about is the hole this whole path was closing. The
// list above it would read as complete while the half git was going to supply
// had been thrown away.
test('a pass too big to record says so in the block', () => {
  const root = gitRepo();
  seed(root, MINE, { claims: ['kept.js'] });
  fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
  for (let i = 0; i <= 60; i++) fs.writeFileSync(path.join(root, 'dist', 'part' + i + '.js'), 'chunk\n');
  const text = context(run({ session_id: MINE, cwd: root, prompt: 'carry on' }));
  assert.match(text, /unclaimed: 61 files written outside the hooks/);
  assert.deepEqual(readEntry(root, MINE).claims, ['kept.js'], 'nothing evicted to make room');
});

// The claim and the line describing it come from one moment. Rendering the list
// before the pass that fills it would show this prompt's writes a prompt late.
test('a write outside the hooks is in the block on the same prompt it is claimed', () => {
  const root = gitRepo();
  seed(root, MINE, { claims: [] });
  fs.mkdirSync(path.join(root, 'api'), { recursive: true });
  fs.writeFileSync(path.join(root, 'api', 'routes.js'), 'sed did this\n');
  const text = context(run({ session_id: MINE, cwd: root, prompt: 'carry on' }));
  assert.match(text, /^seen: api\/routes\.js  \(weak: from git, no writer\)$/m);
});

test('a project profile reaches the injected rules, never a line of its own', () => {
  const root = tmp('fankeel-hook-');
  seed(root, MINE, { stage: 'land' });
  fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'land.integration': 'merge', 'land.push': false }) + '\n');
  const ctx = context(run({ session_id: MINE, cwd: root }));
  assert.doesNotMatch(ctx, /^profile:/m);
  assert.match(ctx, /Integration — profile: land merge, no push — do that, say so, skip the menu, except off the base branch with no worktree: ask\./);
});

// The hook, spawned without blocking this process: a station this test serves
// has to answer the hook's probe from this same event loop, which
// `execFileSync` would hold. `FANKEEL_SERVE` is whatever `env` says, and unset
// otherwise.
function runAsync(payload, claudeDir, env) {
  const e = Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: claudeDir }, env || {});
  if (!env || !('FANKEEL_SERVE' in env)) delete e.FANKEEL_SERVE;
  return new Promise((resolve, reject) => {
    const child = execFile(process.execPath, [HOOK], { env: e, encoding: 'utf8', timeout: 30000 },
      (err, stdout) => (err ? reject(err) : resolve(stdout)));
    child.stdin.end(JSON.stringify(payload));
  });
}

// A station this test serves: `/station/health` names this process's pid, and
// `serve.json` names the same pid and this listener's url — the pair `probe()`
// in lib/serve.js takes for a running station. The fingerprint rides along
// too, matching what's on disk right now for the plugin dir the hook passes
// as `o.plugin` (`PLUGIN_ROOT` in lib/render.js, this repo's root) — without
// it, `ensureServe`'s staleness check reads this fixture as a station running
// code from before some edit and kills its pid, which is this test runner's.
function fakeStation(cfg, opts) {
  let hits = 0;
  let first = null;
  // The first diskFingerprint call requires lib/station.js and the dozen libs
  // behind it. Paid inside a request it lands inside the hook's probe window
  // (1000 ms, as little as 250 on a slow start), and a loaded machine reads
  // this station as busy. Paid here, every answer is a stat and a JSON.
  serve.diskFingerprint(PLUGIN);
  const server = http.createServer((req, res) => {
    if (req.url !== '/station/health') { res.writeHead(404); res.end(); return; }
    hits += 1;
    if (first === null) first = Date.now();
    if (opts && opts.hang) return;
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ station: true, pid: process.pid, started: new Date().toISOString(), fingerprint: serve.diskFingerprint(PLUGIN) }));
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const url = 'http://127.0.0.1:' + server.address().port + '/';
      fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
      fs.writeFileSync(path.join(cfg, 'fankeel', 'serve.json'),
        JSON.stringify({ pid: process.pid, port: server.address().port, url, started: new Date().toISOString() }) + '\n');
      resolve({ url, hits: () => hits, first: () => first, close: () => new Promise((r) => { server.closeAllConnections(); server.close(r); }) });
    });
  });
}

// Should the hook have started a station after all, serve.json names that
// station's pid by now: stop it rather than leave it running.
function stopStarted(cfg) {
  try {
    const rec = JSON.parse(fs.readFileSync(path.join(cfg, 'fankeel', 'serve.json'), 'utf8'));
    if (rec.pid !== process.pid) process.kill(rec.pid);
  } catch (e) { /* nothing was started */ }
}

test('a /fankeel prompt names a station that answers by its url, and starts none', async () => {
  const root = tmp('fankeel-hook-');
  const cfg = tmp('fankeel-cfg-');
  const st = await fakeStation(cfg);
  try {
    const text = context(await runAsync({ session_id: MINE, cwd: root, prompt: '/fankeel' }, cfg));
    const url = st.url.replace(/[.]/g, '\\.');
    assert.match(text, new RegExp('^station: ' + url + ' \\(serve was running\\)\\.$', 'm'));
    assert.ok(st.hits() >= 1, 'the hook never asked the station');
    assert.equal(JSON.parse(fs.readFileSync(path.join(cfg, 'fankeel', 'serve.json'), 'utf8')).pid, process.pid,
      'a second station was started over one that answered');
  } finally {
    stopStarted(cfg);
    await st.close();
  }
});

// The station renders every request from its own gather(), so a /fankeel
// prompt that finds one running writes no page: station-data.js stays
// unwritten, and the line names serve.json's url with no counts.
test('a /fankeel prompt with a station running writes no page and names the recorded url', async () => {
  const root = tmp('fankeel-hook-');
  const cfg = tmp('fankeel-cfg-');
  const st = await fakeStation(cfg);
  try {
    // A hook that starts late on a loaded machine gets only the probe's 250 ms
    // floor (lib/serve.js PROBE_FLOOR_MS) and reads this station as busy. That
    // budget is the hook's, not this test's: ask again while the answer is
    // busy, three times at most, and say so if it never answered.
    let text = '';
    for (let i = 0; i < 3; i++) {
      text = context(await runAsync({ session_id: MINE, cwd: root, prompt: '/fankeel' }, cfg));
      if (!/^station: \S+ \(serve is busy loading/m.test(text)) break;
    }
    const recorded = JSON.parse(fs.readFileSync(path.join(cfg, 'fankeel', 'serve.json'), 'utf8')).url;
    const line = text.match(/^station: (\S+) \(serve was running\)\.$/m);
    assert.ok(line, 'no running station line after 3 asks (busy every time means the probe window, lib/serve.js:175) in: ' + text);
    assert.equal(line[1], recorded, 'the line names a url serve.json does not');
    assert.doesNotMatch(text, /^station: .*stale, /m, 'the line carries counts only write() can give');
    assert.equal(fs.existsSync(path.join(cfg, 'fankeel', 'station', 'station-data.js')), false, 'the hook wrote the page anyway');
    assert.equal(fs.existsSync(path.join(cfg, 'fankeel', 'index.html')), false, 'the hook wrote the file:// page anyway');
  } finally {
    stopStarted(cfg);
    await st.close();
  }
});

// A station mid-render takes the connection and does not answer. The hook reads
// that as busy rather than dead: it names the recorded url, starts nothing,
// and leaves serve.json naming the same pid.
test('a /fankeel prompt finding the station busy names its url and starts no second one', async () => {
  const root = tmp('fankeel-hook-');
  const cfg = tmp('fankeel-cfg-');
  const st = await fakeStation(cfg, { hang: true });
  try {
    const text = context(await runAsync({ session_id: MINE, cwd: root, prompt: '/fankeel' }, cfg));
    const url = st.url.replace(/[.]/g, '\\.');
    assert.match(text, new RegExp('^station: ' + url + ' \\(serve is busy loading; the page fills in when it finishes\\)\\.$', 'm'));
    assert.equal(JSON.parse(fs.readFileSync(path.join(cfg, 'fankeel', 'serve.json'), 'utf8')).pid, process.pid,
      'a second station was started over a busy one');
    assert.equal(fs.existsSync(path.join(cfg, 'fankeel', 'station', 'station-data.js')), false, 'the hook wrote the page anyway');
  } finally {
    stopStarted(cfg);
    await st.close();
  }
});

// The pair of the test above: a prompt that is not `/fankeel` — with no entry,
// and with an active one — never asks.
test('no prompt but /fankeel asks the station anything', async () => {
  const root = tmp('fankeel-hook-');
  const cfg = tmp('fankeel-cfg-');
  const st = await fakeStation(cfg);
  try {
    await runAsync({ session_id: MINE, cwd: root, prompt: 'what does this repository do' }, cfg);
    seed(root, MINE);
    await runAsync({ session_id: MINE, cwd: root, prompt: 'carry on' }, cfg);
    assert.equal(st.hits(), 0);
  } finally {
    stopStarted(cfg);
    await st.close();
  }
});

test('FANKEEL_SERVE=off leaves the file on the station line and asks nothing', async () => {
  const root = tmp('fankeel-hook-');
  const cfg = tmp('fankeel-cfg-');
  const st = await fakeStation(cfg);
  try {
    const text = context(await runAsync({ session_id: MINE, cwd: root, prompt: '/fankeel' }, cfg, { FANKEEL_SERVE: 'off' }));
    assert.match(text, /^station: \d+ stale, \d+ live — .+\. Edit the profile with station\.js serve --open\.$/m);
    assert.equal(st.hits(), 0);
  } finally {
    await st.close();
  }
});

// inject-5: a page write that throws used to drop the station line, so the
// block said nothing while a station could still open the browser. A file
// where the station's directory belongs makes `station.write` throw.
test('a /fankeel prompt whose page write fails says so on the station line', () => {
  const dir = tmp('fankeel-hook-');
  const cfg = tmp('fankeel-cfg-');
  fs.writeFileSync(path.join(cfg, 'fankeel'), 'not a directory');
  const text = context(run({ session_id: MINE, cwd: dir, prompt: '/fankeel' }, cfg));
  assert.match(text, new RegExp(MINE), 'the block itself still goes out');
  assert.match(text, /^station: the page was not written \(.+\)\.$/m);
});

// inject-6: the hook cuts a page write error to 65 characters, which is what
// keeps the station line inside the init block's cap. A config directory named
// with 80 characters puts that name in the mkdir error, so the message is
// longer than 65 whatever the temp directory is.
test('a page write error longer than 65 characters is cut to 65 on the station line', () => {
  const dir = tmp('fankeel-hook-');
  const cfg = path.join(tmp('fankeel-cfg-'), 'c'.repeat(80));
  fs.mkdirSync(cfg);
  fs.writeFileSync(path.join(cfg, 'fankeel'), 'not a directory');
  const text = context(run({ session_id: MINE, cwd: dir, prompt: '/fankeel' }, cfg));
  const line = text.match(/^station: the page was not written \((.*)\)\.$/m);
  assert.ok(line, 'no unwritten-page station line in: ' + text);
  assert.equal(line[1].length, 65, 'the error shown was: ' + line[1]);
});

// The per-turn block is paid for on every prompt, so its three path lists are
// capped; the registry keeps every path, only the display is shortened.
const names = (n, dir) => Array.from({ length: n }, (_, i) => (dir || 'src') + '/f' + (i + 1) + '.js');

test('seen with more than five paths shows the first five and the total', () => {
  const root = tmp('fankeel-hook-');
  seed(root, MINE, { seen: names(8) });
  const text = context(run({ session_id: MINE, cwd: root, prompt: 'carry on' }));
  assert.match(text, /^seen: src\/f1\.js, src\/f2\.js, src\/f3\.js, src\/f4\.js, src\/f5\.js … 8 total  \(weak: from git, no writer\)$/m);
  assert.equal(text.includes('src/f6.js'), false);
});

test('paths under .fankeel/ are not displayed but the registry still holds them', () => {
  const root = tmp('fankeel-hook-');
  seed(root, MINE, { seen: ['.fankeel/tmp/a', 'real.js'], claims: ['.fankeel/build/x.md', 'mine.js'] });
  const text = context(run({ session_id: MINE, cwd: root, prompt: 'carry on' }));
  assert.match(text, /^seen: real\.js  \(weak/m);
  assert.match(text, /^touched: mine\.js$/m);
  assert.equal(text.includes('.fankeel/tmp/a'), false);
  assert.equal(text.includes('.fankeel/build/x.md'), false);
  const e = readEntry(root, MINE);
  assert.ok(e.seen.includes('.fankeel/tmp/a'));
  assert.ok(e.claims.includes('.fankeel/build/x.md'));
});

test('a list holding only .fankeel/ paths emits no line', () => {
  const root = tmp('fankeel-hook-');
  seed(root, MINE, { seen: ['.fankeel/tmp/a'], claims: ['.fankeel/build/x.md'] });
  const text = context(run({ session_id: MINE, cwd: root, prompt: 'carry on' }));
  assert.doesNotMatch(text, /^seen:/m);
  assert.doesNotMatch(text, /^touched:/m);
});

test('touched with more than five claims shows the newest five and the total', () => {
  const root = tmp('fankeel-hook-');
  seed(root, MINE, { claims: names(8) });
  const text = context(run({ session_id: MINE, cwd: root, prompt: 'carry on' }));
  assert.match(text, /^touched: src\/f4\.js, src\/f5\.js, src\/f6\.js, src\/f7\.js, src\/f8\.js … 8 total$/m);
});

test('a neighbour touched list in also in progress is capped to the newest five', () => {
  const root = tmp('fankeel-hook-');
  seed(root, MINE);
  seed(root, THEIRS, { task: 'rewrite the installer', scope: ['install.ps1'], claims: names(8, 'lib') });
  const text = context(run({ session_id: MINE, cwd: root }));
  assert.match(text, /\(touched: lib\/f4\.js, lib\/f5\.js, lib\/f6\.js, lib\/f7\.js, lib\/f8\.js … 8 total\)/);
  assert.equal(text.includes('lib/f3.js'), false);
});
