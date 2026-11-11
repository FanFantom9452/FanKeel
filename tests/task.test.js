'use strict';

// The entry writer, which is the piece whose absence made the mode silently fail
// to switch on. Run as a process, because that is how the skill invokes it and
// because the exit code is half the contract — a refusal that exits 0 reads as a
// success to whatever ran it.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync, spawn } = require('node:child_process');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const registry = require('../lib/registry.js');
const { PLUGIN_ROOT } = require('../lib/render.js');
const tmp = require('./tmp.js');
const { answerGate } = require('./gate-answered.js');

const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const B = 'bbbbbbbb-1111-2222-3333-444444444444';

const root = () => tmp('fankeel-task-');

// A refusal is a normal outcome here, so it has to be caught to be read. What is
// being asserted is the message and the code together.
//
// --claude-dir is always passed. These commands write the statusline badge now,
// and a test suite that dropped flag files for made-up session ids into the real
// ~/.claude would be leaving litter on the machine it runs on.
//
// CLAUDE_CONFIG_DIR goes to the same place, because the badge follows the flag
// and liveness follows the variable. `task.js` now measures --session against
// the running sessions in that directory, so without this every made-up id in
// this file would be checked against whichever machine runs the suite and
// refused. A caller passing its own still wins: it is last in the merge.
function run(dir, args, env) {
  answerGate(dir, args);
  const cfg = path.join(dir, 'cfg');
  try {
    return {
      out: execFileSync(process.execPath, [SCRIPT, ...args, '--root', dir, '--claude-dir', cfg],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }, env || {}) }),
      code: 0,
    };
  } catch (e) {
    return { out: String(e.stdout || ''), code: e.status };
  }
}

const badgeOf = (dir, id) => {
  try {
    return fs.readFileSync(path.join(dir, 'cfg', 'modes', id, 'fankeel'), 'utf8').trim();
  } catch (e) {
    return null;
  }
};

const leadOf = (dir, id) => {
  try {
    return fs.readFileSync(path.join(dir, 'cfg', 'modes', id, 'fankeel.lead'), 'utf8');
  } catch (e) {
    return null;
  }
};

const entry = (dir, id) => registry.readSession(dir, id);

// The fourth argument is a project now, and it is optional — every caller below
// that passes one is naming a repository, not declaring where the work will go.
const started = (dir, id, task, project) =>
  run(dir, ['start', '--session', id, '--task', task, ...(project ? ['--project', project] : [])]);

// Backdating the heartbeat is the only way to make an entry stale without
// waiting twelve hours. `started` writes `updated` to now.
const chill = (dir, id, ms) => {
  const data = registry.readSession(dir, id);
  data.updated = new Date(Date.now() - ms).toISOString();
  registry.writeSession(dir, id, data);
};

const DAY = 24 * 3600e3;

test('start writes the entry, at survey, active, holding nothing', () => {
  const dir = root();
  const { out, code } = started(dir, A, 'tidy the project cards', 'Waypoint');
  assert.equal(code, 0);
  assert.match(out, /started, at survey/);

  const data = entry(dir, A);
  assert.equal(data.task, 'tidy the project cards');
  assert.equal(data.project, 'Waypoint');
  assert.equal(data.stage, 'survey');
  assert.equal(data.active, true);
  assert.ok(Date.parse(data.started));
  assert.ok(Date.parse(data.updated));
  // Nothing has been edited, so nothing is held. An empty list written here
  // would be the declaration this replaced, spelled differently.
  assert.equal('claims' in data, false);
});

test('start writes the plugin\'s own package.json version onto the entry', () => {
  const dir = root();
  started(dir, A, 'tidy the project cards', 'Waypoint');
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
  assert.equal(entry(dir, A).version, pkg.version);
});

// The reason this script exists at all. Hand-writing the JSON left this file out
// every time, and `sessions/` was then one `git add -A` from being committed.
test('start creates .fankeel/.gitignore, which hand-writing the JSON never did', () => {
  const dir = root();
  started(dir, A, 'tidy the project cards', 'Waypoint/web');
  const ignore = fs.readFileSync(path.join(dir, '.fankeel', '.gitignore'), 'utf8');
  assert.match(ignore, /^sessions\/$/m);
  assert.match(ignore, /^index\.html$/m, 'start writes the station copy and keeps it out of git');
  assert.match(ignore, /^station\/$/m, 'and the directory its three siblings sit in');
});

// The page is rewritten by every verb that moves an entry, so it is current
// when the user opens it and not only when a session ends. `note` moves no
// row the summary shows and leaves the page alone; the next verb catches up.
test('start regenerates the station in the config dir and beside the registry; note does not', () => {
  const dir = root();
  run(dir, ['start', '--session', A, '--task', 'tidy the project cards']);
  const page = path.join(dir, 'cfg', 'fankeel', 'index.html');
  const copy = path.join(dir, '.fankeel', 'index.html');
  const dataPath = path.join(dir, 'cfg', 'fankeel', 'station', 'station-data.js');
  assert.ok(fs.readFileSync(dataPath, 'utf8').includes('tidy the project cards'), 'the task line is not in the data');
  assert.equal(fs.readFileSync(copy, 'utf8'), fs.readFileSync(page, 'utf8'));
  run(dir, ['note', 'a dead end', '--session', A]);
  assert.equal(fs.readFileSync(page, 'utf8').includes('a dead end'), false, 'note does not rewrite the page');
  run(dir, ['down', '--session', A]);
  assert.match(fs.readFileSync(dataPath, 'utf8'), /"state":"down"/);
});

test('start succeeds with no project — the registry root is a project too', () => {
  const dir = root();
  const { out, code } = run(dir, ['start', '--session', A, '--task', 'something']);
  assert.equal(code, 0);
  assert.match(out, /started, at survey/);
  const data = entry(dir, A);
  assert.equal(data.task, 'something');
  assert.equal('project' in data, false);
});

test('start refuses without a task', () => {
  const dir = root();
  const { code } = run(dir, ['start', '--session', A, '--project', 'Waypoint']);
  assert.equal(code, 1);
});

test('start refuses to overwrite an active task', () => {
  const dir = root();
  started(dir, A, 'tidy the project cards', 'Waypoint/web');
  const { out, code } = started(dir, A, 'something else', 'Waypoint/api');
  assert.equal(code, 1);
  assert.match(out, /already owns an active task/);
  assert.equal(entry(dir, A).task, 'tidy the project cards');
});

test('start over a stood-down entry is allowed', () => {
  const dir = root();
  started(dir, A, 'first', 'Waypoint/web');
  run(dir, ['down', '--session', A]);
  assert.equal(started(dir, A, 'second', 'Waypoint/api').code, 0);
  assert.equal(entry(dir, A).task, 'second');
});

// There is nothing left to collide at declaration time, because nothing is
// declared. A task that has touched no file overlaps no file, and the answer
// arrives on the first edit instead — from the guard, over a path both sessions
// are actually holding.
test('start into files another session holds says nothing, and the badge stays on the stage', () => {
  const dir = root();
  started(dir, A, 'tidy the project cards', 'Waypoint');
  registry.addClaim(dir, A, 'Waypoint/web/src/Card.jsx');

  const { out } = started(dir, B, 'fix the card link', 'Waypoint');
  assert.doesNotMatch(out, /already claimed/);
  assert.equal(badgeOf(dir, B), 'survey');
});

// And the clash is real once both sides hold the file — read off `claims` on
// both sides, which is the substitution that would otherwise fail silently by
// finding `scope` on neither.
test('the badge clashes once two sessions hold the same file', () => {
  const dir = root();
  started(dir, A, 'tidy the project cards', 'Waypoint');
  started(dir, B, 'fix the card link', 'Waypoint');
  registry.addClaim(dir, A, 'Waypoint/web/src/Card.jsx');
  registry.addClaim(dir, B, 'Waypoint/web/src/Card.jsx');

  run(dir, ['stage', 'build', '--session', B]);
  assert.equal(badgeOf(dir, B), 'clash');
});

// The other writer of that same pair, and the one that was sending one word to
// both files while `hooks/inject.js` deliberately sent two. A collision took the
// stage off the lead line as well as off the badge, and then stated itself twice
// there — once in `word`, once in `others` — while the stage had nowhere else on
// that line to live.
//
// TokenBar reads the two exactly that way: `statusline.ps1:647` and
// `statusline.sh:445` take the rail's colour from `others` and never from
// `word`, so raising the alarm was never the word's job here.
test('a clash takes the badge slot here too, and leaves the lead line its stage', () => {
  const dir = root();
  started(dir, A, 'tidy the project cards', 'Waypoint');
  started(dir, B, 'fix the card link', 'Waypoint');
  registry.addClaim(dir, A, 'Waypoint/web/src/Card.jsx');
  registry.addClaim(dir, B, 'Waypoint/web/src/Card.jsx');

  run(dir, ['stage', 'build', '--session', B]);

  // One word is all the shared line has, so there the collision outranks the
  // stage.
  assert.equal(badgeOf(dir, B), 'clash');

  // The lead line has a field of its own for the collision, and it is already
  // filled.
  const lead = leadOf(dir, B);
  assert.match(lead, /^word=build$/m);
  assert.match(lead, /^others=1$/m);
  assert.match(lead, /^root=/m);
});

// The other half of that substitution, and the one nobody was watching: this
// script is a second badge writer, and before this it counted every active
// overlap without asking whether anyone was behind it. `stage` painted `clash`
// off a dead session and the next prompt — which does measure — quietly took it
// back, which is two answers about one neighbour again.
//
// The dead session is written into Claude Code's own registry with a pid that
// has certainly exited, rather than left out of it, so what is being asserted is
// the pid check and not merely an absent file. MINE has to be in there too, or
// the self-check reports unknown and unknown counts everything as live.
test('a dead session holding the same file does not paint clash', () => {
  const dir = root();
  const cfg = tmp('fankeel-live-');
  fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
  const write = (pid, sessionId) =>
    fs.writeFileSync(path.join(cfg, 'sessions', pid + '.json'), JSON.stringify({ pid, sessionId }) + '\n');
  write(process.pid, B);
  write(process.ppid, A);

  // The same registry for all three, because each entry now records the one it
  // was started under and a reader checks the neighbour against that.
  //
  // Both are live for the two `start` calls, because `task.js` refuses an id no
  // running session claims — and a task nothing live ever started is not the case
  // this is about. A dies afterwards, which is the order real life takes. Written
  // the other way round this test passed for the wrong reason: A's `start` was
  // refused, its claim went nowhere, and the badge read `build` because there was
  // no second claimant rather than because the one there was had gone.
  run(dir, ['start', '--session', A, '--task', 'tidy the project cards'], { CLAUDE_CONFIG_DIR: cfg });
  run(dir, ['start', '--session', B, '--task', 'fix the card link'], { CLAUDE_CONFIG_DIR: cfg });
  assert.ok(entry(dir, A), 'A has to be in the registry, or this asserts nothing');
  fs.rmSync(path.join(cfg, 'sessions', process.ppid + '.json'));
  write(spawnSync(process.execPath, ['-e', '0']).pid, A);

  registry.addClaim(dir, A, 'Waypoint/web/src/Card.jsx');
  registry.addClaim(dir, B, 'Waypoint/web/src/Card.jsx');

  run(dir, ['stage', 'build', '--session', B], { CLAUDE_CONFIG_DIR: cfg });
  assert.equal(badgeOf(dir, B), 'build');
});

test('a bad session id is refused rather than turned into a filename', () => {
  const dir = root();
  const { out, code } = run(dir, ['start', '--session', '../../etc/passwd', '--task', 'x']);
  assert.equal(code, 1);
  assert.match(out, /Not a session id/);
});

// The old wording told the reader to take the id off the transcript path and not
// to guess. That is the advice that failed: the transcript path is not on screen
// and a background task's output path is, in the same shape. So the message now
// names where the id actually comes from.
test('a missing --session is refused by naming where the id comes from', () => {
  const dir = root();
  const { out, code } = run(dir, ['start', '--task', 'x']);
  assert.equal(code, 1);
  assert.match(out, /\/fankeel prompt makes the hook say it/);
});

// A flag given no value at all. `run` appends --root and --claude-dir after its
// arguments, so nothing passed through it is ever last and this path cannot be
// reached that way — which is why it had no test until now. Each of the three
// branches that raise it gets a case, because they are three separate `if`s.
function runRaw(dir, args) {
  const cfg = path.join(dir, 'cfg');
  try {
    execFileSync(process.execPath, [SCRIPT, ...args], {
      encoding: 'utf8',
      env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }),
    });
    return { out: '', code: 0 };
  } catch (e) {
    return { out: String(e.stdout || ''), code: e.status };
  }
}

for (const flag of ['--task', '--route', '--claude-dir']) {
  test('a trailing ' + flag + ' with no value is refused by name', () => {
    const dir = root();
    const { out, code } = runRaw(dir, ['start', '--session', A, '--root', dir, flag]);
    assert.equal(code, 1, flag + ' with no value should exit 1');
    assert.match(out, new RegExp(flag + ' needs a value\\.'));
  });
}

test('a project is normalised the way a path is, and only the first is kept', () => {
  const dir = root();
  started(dir, A, 'x', 'Waypoint\\web\\, Waypoint/api');
  assert.equal(entry(dir, A).project, 'Waypoint/web');
});

test('stage moves, and refuses a name that is not a stage', () => {
  const dir = root();
  started(dir, A, 'x', 'Waypoint/web');

  assert.equal(run(dir, ['stage', 'build', '--session', A]).code, 0);
  assert.equal(entry(dir, A).stage, 'build');

  const bad = run(dir, ['stage', 'refactor', '--session', A]);
  assert.equal(bad.code, 1);
  assert.match(bad.out, /Not a stage/);
  assert.equal(entry(dir, A).stage, 'build');
});

// The transition line is the one place the figure is finished: the stage being
// left is over, and the stage being entered has not begun. `show` is the other,
// and it has to name only the stages that were actually sampled twice.
test('the transition line says what the stage being left cost', () => {
  const dir = root();
  started(dir, A, 'x', 'Waypoint/web');
  registry.touch(dir, A, 120000);
  registry.touch(dir, A, 342000);

  const moved = run(dir, ['stage', 'design', '--session', A]);
  assert.equal(moved.code, 0);
  assert.match(moved.out, /survey to design/);
  assert.match(moved.out, /survey burned 222k/);

  assert.match(run(dir, ['show', '--session', A]).out, /burn:\s+survey 222k/);
});

test('a stage nobody sampled twice is left off both the transition line and show', () => {
  const dir = root();
  started(dir, A, 'x', 'Waypoint/web');
  registry.touch(dir, A, 120000);

  const moved = run(dir, ['stage', 'design', '--session', A]);
  assert.equal(moved.code, 0);
  assert.doesNotMatch(moved.out, /burned/);
  assert.doesNotMatch(run(dir, ['show', '--session', A]).out, /burn:/);
});

// `LINE_MAX` bounds the whole row, and the columns ahead of the task measure 34
// characters — so the task itself gets `LINE_MAX - 38`. At 100 that was 62 and
// the median task on this registry measured 68, which is the number this guards.
test('a task of median length survives the --all listing whole', () => {
  const dir = root();
  const task = 'x'.repeat(68);
  started(dir, A, task, 'Waypoint');
  const out = run(dir, ['show', '--all', '--session', A]).out;
  assert.match(out, /x{68}/);
  assert.doesNotMatch(out, /x…/);
});

test('notes are capped and a repeat does not evict a still-useful one', () => {
  const dir = root();
  started(dir, A, 'x', 'Waypoint/web');
  for (const n of ['one', 'two', 'three', 'four', 'five', 'one']) run(dir, ['note', n, '--session', A]);
  const notes = entry(dir, A).notes;
  assert.equal(notes.length, 5);
  assert.deepEqual(notes, ['one', 'two', 'three', 'four', 'five']);
});

test('next is one line, replaced not appended, and clearable', () => {
  const dir = root();
  started(dir, A, 'x', 'Waypoint/web');
  run(dir, ['next', 'first thing', '--session', A]);
  run(dir, ['next', 'second thing', '--session', A]);
  assert.equal(entry(dir, A).next, 'second thing');
  run(dir, ['next', '--session', A]);
  assert.equal(entry(dir, A).next, undefined);
});

// `node:util` reads any token with a leading dash as a flag whatever the shell
// did with the quotes, and these are the two commands whose positional is the
// user's own words. `note` refused outright; `next` was worse — it wrote an
// empty line and reported `next cleared`, which is a success message for having
// deleted what was there.
test('a note or a next whose text starts with a dash is text, not a flag', () => {
  const dir = root();
  started(dir, A, 'x', 'Waypoint/web');

  run(dir, ['note', '--force is not the flag it looks like', '--session', A]);
  run(dir, ['note', '-x short flags too', '--session', A]);
  run(dir, ['note', '--force', '--session', A]);
  assert.deepEqual(entry(dir, A).notes,
    ['--force is not the flag it looks like', '-x short flags too', '--force']);

  run(dir, ['next', '--route it through the other branch', '--session', A]);
  assert.equal(entry(dir, A).next, '--route it through the other branch');
});

// This script is the other lead writer, and it had the same raw-field read
// `hooks/inject.js` did. It fires on start, stage, task, route, adopt and guard,
// so a session that never types another prompt gets its guard from here or not
// at all.
test('the lead line this script writes carries the mode, not the field', () => {
  const dir = root();
  started(dir, A, 'x', 'Waypoint/web');
  assert.match(leadOf(dir, A), /^guard=ask$/m);

  // `guard` writes the line itself, so nothing has to follow it. The command
  // that changes the mode is the one command whose own field is on that line,
  // and until it wrote, the statusline named the mode that had just been
  // replaced — for a whole prompt, saying it with the same confidence as a
  // current one.
  run(dir, ['guard', 'deny', '--session', A]);
  assert.match(leadOf(dir, A), /^guard=deny$/m);

  // `off` is the mode with no field of its own, because `guardMode` answers null
  // for it and `writeLead` drops an empty value. It is also the one a stale line
  // gets most wrong: it reads as still guarding.
  run(dir, ['guard', 'off', '--session', A]);
  assert.doesNotMatch(leadOf(dir, A), /^guard=/m);
});

// The badge word is the stage, or `clash` when it applies, and `guard` writes
// that word now — so it has to ask the collision question `stage` and `route`
// ask. Passing `false` the way `start` does would be right for a task holding
// nothing and wrong here: `guard` runs mid-task, over files already claimed, and
// it would take a live collision off the statusline as a side effect of setting
// the mode meant to make collisions louder.
test('guard keeps a clash on the badge rather than painting it over', () => {
  const dir = root();
  started(dir, A, 'tidy the project cards', 'Waypoint');
  started(dir, B, 'fix the card link', 'Waypoint');
  registry.addClaim(dir, A, 'Waypoint/web/src/Card.jsx');
  registry.addClaim(dir, B, 'Waypoint/web/src/Card.jsx');

  run(dir, ['guard', 'deny', '--session', B]);
  assert.equal(badgeOf(dir, B), 'clash');
});

// `show` printed the guard only when the field was set. That was the same test
// as "only when somebody opted in" until the default moved; after it, the one
// state worth confirming out loud is the one with no field to test.
test('show reports the guard that is running, with or without a field', () => {
  const dir = root();
  started(dir, A, 'x', 'Waypoint/web');
  assert.match(run(dir, ['show', '--session', A]).out, /^\s+guard: ask$/m);

  run(dir, ['guard', 'deny', '--session', A]);
  assert.match(run(dir, ['show', '--session', A]).out, /^\s+guard: deny$/m);

  run(dir, ['guard', 'off', '--session', A]);
  assert.match(run(dir, ['show', '--session', A]).out, /^\s+guard: off$/m);
});

// `off` is written rather than deleted since 2026-08-30: absence means `ask`
// now, so deleting the field would turn opting out into opting in.
test('guard takes only the three values, and off is stored like the others', () => {
  const dir = root();
  started(dir, A, 'x', 'Waypoint/web');

  assert.equal(run(dir, ['guard', 'ask', '--session', A]).code, 0);
  assert.equal(entry(dir, A).guard, 'ask');

  assert.equal(run(dir, ['guard', 'maybe', '--session', A]).code, 1);
  assert.equal(entry(dir, A).guard, 'ask');

  run(dir, ['guard', 'off', '--session', A]);
  assert.equal(entry(dir, A).guard, 'off');
});

// Invariant 5. The entry is the only record the task existed, and a task nobody
// can look back at is how one dead end gets walked into twice.
test('down deactivates and never deletes', () => {
  const dir = root();
  started(dir, A, 'tidy the project cards', 'Waypoint/web');
  run(dir, ['note', 'a thing that failed', '--session', A]);

  const { out } = run(dir, ['down', '--session', A]);
  assert.match(out, /stood down/);
  assert.match(out, /a thing that failed/);   // offered somewhere durable before it dies
  assert.equal(entry(dir, A).active, false);
  assert.ok(fs.existsSync(registry.sessionPath(dir, A)));
});

test('adopt copies the task over and stands the source down in the same run', () => {
  const dir = root();
  started(dir, A, 'tidy the project cards', 'Waypoint');
  registry.addClaim(dir, A, 'Waypoint/web/src/Card.jsx');
  run(dir, ['note', 'the mid green problem', '--session', A]);
  run(dir, ['stage', 'build', '--session', A]);

  // A record written before `drift` was deleted. Adopting it must not carry the
  // field back into a freshly written entry.
  const stale = entry(dir, A);
  stale.drift = ['api/routes.js'];
  registry.writeSession(dir, A, stale);

  const { out, code } = run(dir, ['adopt', A, '--session', B]);
  assert.equal(code, 0);
  assert.match(out, /adopted: tidy the project cards @ build/);

  const mine = entry(dir, B);
  assert.equal(mine.active, true);
  assert.equal(mine.stage, 'build');
  assert.equal(mine.project, 'Waypoint');
  assert.deepEqual(mine.claims, ['Waypoint/web/src/Card.jsx']);
  assert.deepEqual(mine.notes, ['the mid green problem']);
  assert.equal(mine.drift, undefined);

  // Both active would put two claimants on one task's own files.
  assert.equal(entry(dir, A).active, false);
});

test("take records on the caller's own entry and leaves the source file byte-identical", () => {
  const dir = root();
  started(dir, A, 'design the agent', 'Waypoint');
  started(dir, B, 'write the launcher', 'Waypoint');
  const file = registry.sessionPath(dir, A);
  const before = fs.readFileSync(file);

  const { out, code } = run(dir, ['take', A, '寫 agent', '--session', B]);
  assert.equal(code, 0, out);
  assert.deepEqual(entry(dir, B).takes, [{ from: A, part: '寫 agent' }]);
  assert.ok(fs.readFileSync(file).equals(before));

  assert.notEqual(run(dir, ['take', B, 'x', '--session', B]).code, 0);
  assert.notEqual(run(dir, ['take', 'dddddddd-1111-2222-3333-444444444444', 'x', '--session', B]).code, 0);
});

test('a rename drops the takes line with the rest of the old task', () => {
  const dir = root();
  started(dir, A, 'design the agent', 'Waypoint');
  started(dir, B, 'write the launcher', 'Waypoint');
  run(dir, ['take', A, '寫 agent', '--session', B]);
  assert.equal(entry(dir, B).takes.length, 1);
  assert.equal(run(dir, ['task', 'second', '--session', B]).code, 0);
  assert.equal(entry(dir, B).takes, undefined);
});

// Re-stamping `started` handed every future tie-break to whoever started last,
// which meant a session that inherited three days of work lost the file to a
// task opened a minute ago.
test('adopt inherits the start time rather than re-stamping it', () => {
  const dir = root();
  started(dir, A, 'tidy the project cards', 'Waypoint');
  const source = entry(dir, A);
  source.started = new Date(Date.now() - 3 * DAY).toISOString();
  registry.writeSession(dir, A, source);

  run(dir, ['adopt', A, '--session', B]);
  assert.equal(entry(dir, B).started, source.started);
  assert.ok(Date.parse(entry(dir, B).updated) > Date.parse(source.started));
});

// `version` records which process wrote the entry, not which task it is — a
// session started under an older plugin and adopted here must show this
// process's own version, not the one it inherited.
test('adopt writes this process\'s own version, not the source\'s', () => {
  const dir = root();
  started(dir, A, 'tidy the project cards', 'Waypoint');
  const source = entry(dir, A);
  source.version = '0.1.0';
  registry.writeSession(dir, A, source);

  run(dir, ['adopt', A, '--session', B]);
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
  assert.equal(entry(dir, B).version, pkg.version);
});

// `burn` is two sightings of one session's context and `clock` is two of the
// wall. Only the second kind means anything after the session changes, and the
// clock carries its distance rather than its timestamps — the sixteen days the
// source sat stood down are reported by `updated`, and billing them to the
// stage as well would say a design took a fortnight of work.
test('adopt carries the wall-clock cost and leaves the token count behind', () => {
  const dir = root();
  started(dir, A, 'tidy the project cards', 'Waypoint');
  run(dir, ['stage', 'design', '--session', A]);

  const source = entry(dir, A);
  const quiet = Date.now() - 16 * DAY;
  source.clock = { design: [quiet - 30 * 60e3, quiet] };
  source.waited = { design: 5 * 60e3, survey: 0 };
  source.burn = { design: [1000, 51000] };
  // Stamped when a question went out and never answered — the session died at
  // the gate. Carried over, the next answer would close a sixteen-day interval.
  source.gateAt = quiet;
  registry.writeSession(dir, A, source);

  assert.equal(run(dir, ['adopt', A, '--session', B]).code, 0);

  const mine = entry(dir, B);
  // Exact rather than approximate: both ends are rebuilt from the one stamp.
  assert.equal(registry.clockOf(mine, 'design'), 30 * 60e3);
  assert.ok(Date.now() - mine.clock.design[1] < 30e3);
  assert.equal(mine.waited.design, 5 * 60e3);
  // Zero is a real entry — a gate that took no measurable time still happened.
  assert.equal(mine.waited.survey, 0);
  assert.equal(mine.burn, undefined);
  assert.equal(mine.gateAt, undefined);
});

// `moves` is a sequence of wall-clock stamps, so it goes over the way `clock`
// does: shifted by the gap between the source falling quiet and the adopt, so
// the order and the spacing survive and the fortnight nobody was on it does not.
test('adopt carries the moves, shifted to end where the source fell quiet', () => {
  const dir = root();
  started(dir, A, 'tidy the project cards', 'Waypoint');
  const source = entry(dir, A);
  const quiet = Date.now() - 16 * DAY;
  source.updated = new Date(quiet).toISOString();
  source.moves = [['survey', quiet - 50 * 60e3], ['design', quiet - 30 * 60e3]];
  registry.writeSession(dir, A, source);

  assert.equal(run(dir, ['adopt', A, '--session', B]).code, 0);
  const mine = entry(dir, B);
  assert.deepEqual(mine.moves.map((m) => m[0]), ['survey', 'design']);
  assert.equal(mine.moves[1][1] - mine.moves[0][1], 20 * 60e3);
  assert.ok(Date.now() - (mine.moves[1][1] + 30 * 60e3) < 30e3);
});

// The same shift, on a move that also carries `used` — the context reading
// `lib/registry.js`'s `touch()` writes as a third element. It is a token
// count, not a timestamp, and must not be dropped by a length check that only
// accepts two-element moves, nor shifted the way `at` is.
test('adopt carries a move\'s third element unshifted, through the same timestamp shift', () => {
  const dir = root();
  started(dir, A, 'tidy the project cards', 'Waypoint');
  const source = entry(dir, A);
  const quiet = Date.now() - 16 * DAY;
  source.updated = new Date(quiet).toISOString();
  source.moves = [['survey', quiet - 50 * 60e3, 90000], ['design', quiet - 30 * 60e3]];
  registry.writeSession(dir, A, source);

  assert.equal(run(dir, ['adopt', A, '--session', B]).code, 0);
  const mine = entry(dir, B);
  assert.equal(mine.moves[0][0], 'survey');
  assert.equal(mine.moves[0].length, 3);
  assert.equal(mine.moves[0][2], 90000);
  assert.equal(mine.moves[1][0], 'design');
  assert.equal(mine.moves[1].length, 2);
});

test('adopt refuses when this session already owns something', () => {
  const dir = root();
  started(dir, A, 'first', 'Waypoint/web');
  started(dir, B, 'second', 'Waypoint/api');
  const { out, code } = run(dir, ['adopt', A, '--session', B]);
  assert.equal(code, 1);
  assert.match(out, /already owns an active task/);
  assert.equal(entry(dir, A).active, true);
});

// The complaint that produced this: start the mode, and the statusline showed
// nothing. The hook runs on UserPromptSubmit, which is before the turn that
// creates the entry, so the badge only arrived when the user typed again — and
// until then turning the mode on looked exactly like failing to turn it on.
test('start writes the badge, so it is there on this turn and not the next', () => {
  const dir = root();
  started(dir, A, 'tidy the project cards', 'Waypoint/web');
  assert.equal(badgeOf(dir, A), 'survey');
});

test('the badge follows the stage', () => {
  const dir = root();
  started(dir, A, 'x', 'Waypoint/web');
  run(dir, ['stage', 'verify', '--session', A]);
  assert.equal(badgeOf(dir, A), 'verify');
});

test('standing down removes the badge — the mode is off and must look off', () => {
  const dir = root();
  started(dir, A, 'x', 'Waypoint/web');
  assert.equal(badgeOf(dir, A), 'survey');
  run(dir, ['down', '--session', A]);
  assert.equal(badgeOf(dir, A), null);
});

test('adopting shows the badge for the stage taken over', () => {
  const dir = root();
  started(dir, A, 'x', 'Waypoint/web');
  run(dir, ['stage', 'build', '--session', A]);
  run(dir, ['adopt', A, '--session', B]);
  assert.equal(badgeOf(dir, B), 'build');
  // The source is stood down, so its badge goes with it.
  assert.equal(badgeOf(dir, A), null);
});

// `hideBadge` and `showBadge` each end with `refreshStation`, and `adopt` calls
// both, so the station page — and the `readAll` behind it, one parse per
// registry root — used to be paid for twice in one verb. Counted through
// `fs.writeFileSync` itself, installed by a `--require` preload in the child
// process that runs `task.js`: patching the module under test would not have
// caught a call this task moved rather than removed.
//
// The write counted is `station-data.js`, not `station.html`: the shell is
// static now, and `write()` only rewrites the three copied files — html, css,
// js — when their bytes differ from what is already on disk, so a second
// identical write of the shell leaves no trace here. `station-data.js` is
// generated fresh on every call with no such skip, so it is the one file
// whose write count still says how many times `refreshStation` ran.
test('adopt enters the station refresh once, not once per badge writer', () => {
  const dir = root();
  const cfg = path.join(dir, 'cfg');
  const dataFile = path.join(cfg, 'fankeel', 'station', 'station-data.js');
  started(dir, A, 'tidy the project cards', 'Waypoint');

  const spyDir = tmp('fankeel-task-spy-');
  const spyPath = path.join(spyDir, 'spy.js');
  const counter = path.join(spyDir, 'count.txt');
  fs.writeFileSync(spyPath, [
    "const fs = require('node:fs');",
    'const target = process.env.STATION_WATCH_FILE;',
    'const counter = process.env.STATION_WRITE_COUNT_FILE;',
    'const orig = fs.writeFileSync;',
    'fs.writeFileSync = function (file, ...rest) {',
    '  if (String(file) === target) fs.appendFileSync(counter, "x");',
    '  return orig.call(fs, file, ...rest);',
    '};',
  ].join('\n'));
  fs.writeFileSync(counter, '');

  execFileSync(process.execPath,
    ['--require', spyPath, SCRIPT, 'adopt', A, '--session', B, '--root', dir, '--claude-dir', cfg],
    {
      encoding: 'utf8',
      env: Object.assign({}, process.env, {
        CLAUDE_CONFIG_DIR: cfg,
        STATION_WATCH_FILE: dataFile,
        STATION_WRITE_COUNT_FILE: counter,
      }),
    });

  assert.equal(fs.readFileSync(counter, 'utf8').length, 1,
    'one character per write to station/station-data.js in the config dir — two means refreshStation ran twice');
});

test('show reports no entry rather than pretending the mode is on', () => {
  const dir = root();
  started(dir, B, 'someone else', 'Waypoint/api');
  const { out } = run(dir, ['show', '--session', A]);
  assert.match(out, /this session: no entry — not in the mode/);
  assert.match(out, /someone else/);
  assert.match(out, new RegExp(B));
});

test('show on an empty directory says a registry would be created', () => {
  const { out } = run(root(), ['show', '--session', A]);
  assert.match(out, /No registry here yet/);
});

test('an unknown command exits 1 with the usage', () => {
  const { out, code } = run(root(), ['frobnicate', '--session', A]);
  assert.equal(code, 1);
  assert.match(out, /No such command/);
  assert.match(out, /start --task/);
});

test('without --root the registry is found the way the hooks find it', () => {
  const dir = root();
  const inner = path.join(dir, 'Waypoint', 'web');
  fs.mkdirSync(inner, { recursive: true });
  // --root is deliberately absent — the walk-up is the subject. --claude-dir is
  // not optional even so: `start` writes the statusline badge, and without it
  // this test leaves a flag file in the real ~/.claude/modes named for a session
  // that never existed. It did, until this comment was written.
  execFileSync(process.execPath, [SCRIPT, 'start', '--session', A, '--task', 'x',
    '--project', 'Waypoint', '--claude-dir', path.join(dir, 'cfg')], {
    encoding: 'utf8', cwd: dir,
    env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: path.join(dir, 'cfg') }),
  });

  // Started at the root, then run from two directories down: the walk-up has to
  // land on the same registry, or the badge reads one file and the user another.
  const out = execFileSync(process.execPath, [SCRIPT, 'show', '--session', A],
    { encoding: 'utf8', cwd: inner,
      env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: path.join(dir, 'cfg') }) });
  assert.match(out, /task:  x/);
  assert.equal(fs.existsSync(path.join(inner, '.fankeel')), false);

  // The guard for the leak above, kept because the only reason it was found was
  // someone happening to list the directory.
  const home = process.env.USERPROFILE || process.env.HOME;
  if (home) {
    assert.equal(fs.existsSync(path.join(home, '.claude', 'modes', A)), false,
      'a test wrote a statusline flag into the real ~/.claude/modes');
  }
});

test('--root resolves against the found registry root, not the cwd', () => {
  const dir = root();
  // Seeds a registry at `dir` without running `start` there: `findStateRoot`
  // only ever checks for this directory.
  fs.mkdirSync(path.join(dir, '.fankeel', 'sessions'), { recursive: true });
  const inner = path.join(dir, 'deep', 'nested');
  fs.mkdirSync(inner, { recursive: true });
  const cfg = path.join(dir, 'cfg');

  // Run from two directories below the registry root, with a relative --root.
  // Resolved against the registry root this lands at dir/Waypoint. Resolved
  // against the cwd instead, as it was, it lands at inner/Waypoint — a
  // directory this registry never heard of.
  execFileSync(process.execPath, [SCRIPT, 'start', '--session', A, '--task', 'x',
    '--root', 'Waypoint', '--claude-dir', cfg], {
    encoding: 'utf8', cwd: inner,
    env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }),
  });

  assert.ok(registry.readSession(path.join(dir, 'Waypoint'), A),
    'the entry should be under the registry root, not the cwd');
  assert.equal(registry.readSession(path.join(inner, 'Waypoint'), A), null);
});

test('a cold claim is cleared without its task being inherited', () => {
  const dir = root();
  started(dir, A, 'tidy the cards', 'web');
  started(dir, B, 'the ramp', 'web');
  chill(dir, B, 3 * DAY);

  const { out, code } = run(dir, ['clear', B, '--session', A]);
  assert.equal(code, 0);
  assert.match(out, /cleared: the ramp/);
  assert.equal(entry(dir, B).active, false);
  assert.equal(entry(dir, A).task, 'tidy the cards');
  assert.equal(badgeOf(dir, B), null);
});

test('clearing does not delete the entry, so the task can be adopted back', () => {
  const dir = root();
  started(dir, A, 'tidy the cards', 'web');
  started(dir, B, 'the ramp', 'web');
  run(dir, ['note', '46 to 83 to 120', '--session', B]);
  chill(dir, B, 3 * DAY);

  run(dir, ['clear', B, '--session', A]);
  run(dir, ['down', '--session', A]);
  assert.equal(run(dir, ['adopt', B, '--session', A]).code, 0);
  assert.deepEqual(entry(dir, A).notes, ['46 to 83 to 120']);
});

test('a claim that is not cold is refused, and the refusal says what it is protecting', () => {
  const dir = root();
  started(dir, A, 'tidy the cards', 'web');
  started(dir, B, 'the ramp', 'web');
  run(dir, ['stage', 'design', '--session', B]);

  const { out, code } = run(dir, ['clear', B, '--session', A]);
  assert.equal(code, 1);
  assert.match(out, /the ramp @ design/);
  assert.match(out, /--force/);
  assert.equal(entry(dir, B).active, true);
});

test('--force is for the terminal the reader watched die', () => {
  const dir = root();
  started(dir, A, 'tidy the cards', 'web');
  started(dir, B, 'the ramp', 'web');

  assert.equal(run(dir, ['clear', B, '--session', A, '--force']).code, 0);
  assert.equal(entry(dir, B).active, false);
});

test('clearing this session is refused, and names the command that exists for it', () => {
  const dir = root();
  started(dir, A, 'tidy the cards', 'web');

  const { out, code } = run(dir, ['clear', A, '--session', A]);
  assert.equal(code, 1);
  assert.match(out, /`down`/);
  assert.equal(entry(dir, A).active, true);
});

// `down` then `start` was the only reset, and it worked by accident of `start`
// building a fresh object. Notes, `next` and now claims are session-scoped, so a
// task renamed in place went on holding files the new one never opened.
test('task replaces the task and drops everything the last one held', () => {
  const dir = root();
  started(dir, A, 'tidy the project cards', 'Waypoint');
  registry.addClaim(dir, A, 'Waypoint/web/src/Card.jsx');
  run(dir, ['note', 'the mid green problem', '--session', A]);
  run(dir, ['next', 'check the ramp', '--session', A]);
  run(dir, ['stage', 'build', '--session', A]);

  const { out, code } = run(dir, ['task', 'rework the ramp', '--session', A]);
  assert.equal(code, 0);
  assert.match(out, /task: rework the ramp/);

  const data = entry(dir, A);
  assert.equal(data.task, 'rework the ramp');
  assert.deepEqual(registry.claimsOf(data), []);
  assert.equal(data.notes, undefined);
  assert.equal(data.next, undefined);
  // A new task starts at the beginning of its route, not wherever the last one
  // stopped.
  assert.equal(data.stage, 'survey');
  // The badge is written here rather than left for the next prompt, same as
  // `start` — a rename that left it reading `build` would be exactly the
  // latency bug the in-script badge write exists to prevent.
  assert.equal(badgeOf(dir, A), 'survey');
});

test('task clears a claim list an old record still keeps under scope', () => {
  const dir = root();
  started(dir, A, 'first', 'Waypoint');
  const old = entry(dir, A);
  old.scope = ['Waypoint/web'];
  registry.writeSession(dir, A, old);

  run(dir, ['task', 'second', '--session', A]);
  assert.deepEqual(registry.claimsOf(entry(dir, A)), []);
});

// The route restarts at its head, so the same stage names come round again. A
// burn left behind would pair the old task's first sighting with the new task's
// latest and report the gap between two tasks as the cost of one stage.
test('task clears the burn along with the claims and the notes', () => {
  const dir = root();
  started(dir, A, 'first', 'Waypoint');
  registry.touch(dir, A, 120000);
  registry.touch(dir, A, 342000);
  assert.ok(entry(dir, A).burn, 'the fixture never recorded a burn to clear');

  run(dir, ['task', 'second', '--session', A]);
  assert.equal(entry(dir, A).burn, undefined);
});

test('task keeps the project, the route, the guard and the start time', () => {
  const dir = root();
  run(dir, ['start', '--session', A, '--task', 'first', '--project', 'Waypoint',
    '--route', 'design,build,verify']);
  run(dir, ['guard', 'deny', '--session', A]);
  run(dir, ['stage', 'verify', '--session', A]);
  const before = entry(dir, A);

  run(dir, ['task', 'second', '--session', A]);
  const after = entry(dir, A);
  assert.equal(after.project, 'Waypoint');
  assert.deepEqual(after.route, ['design', 'build', 'verify']);
  assert.equal(after.guard, 'deny');
  assert.equal(after.stage, 'design');
  // The tie-break. Which session reached this repository first is not re-opened
  // by renaming what it is doing there.
  assert.equal(after.started, before.started);
});

test('task refuses when this session owns nothing, and names what begins one', () => {
  const dir = root();
  const { out, code } = run(dir, ['task', 'rework the ramp', '--session', A]);
  assert.equal(code, 1);
  assert.match(out, /No active entry/);
  assert.match(out, /start --task/);
  assert.equal(entry(dir, A), null);
});

// docs/plans/2026-09-26-station-redesign.md Task 3: the main session's effort,
// suggested on the command's own output and never injected. Architectural
// design and plan are xhigh; every other stage, and every stage of a bounded
// or spike task, is medium.
test('start and stage print the effort suggested for the stage entered', () => {
  const dir = root();
  const arch = run(dir, ['start', '--session', A, '--task', 'x', '--class', 'architectural']);
  assert.equal(arch.code, 0, arch.out);
  assert.match(arch.out, /effort: medium suggested for the main session at survey/);
  assert.match(run(dir, ['stage', 'design', '--session', A]).out, /effort: xhigh suggested for the main session at design/);
  assert.match(run(dir, ['stage', 'plan', '--session', A]).out, /effort: xhigh suggested for the main session at plan/);
  assert.match(run(dir, ['stage', 'build', '--session', A]).out, /effort: medium suggested for the main session at build/);
  const other = root();
  assert.equal(run(other, ['start', '--session', B, '--task', 'y', '--class', 'bounded']).code, 0);
  assert.match(run(other, ['stage', 'design', '--session', B]).out, /effort: medium suggested for the main session at design/);
});


// start syncs the host's auto-compact window to compact.at. The temp cfg is the
// only settings.json any of these may touch.
const windowOf = (dir) => {
  try {
    return JSON.parse(fs.readFileSync(path.join(dir, 'cfg', 'settings.json'), 'utf8')).env.CLAUDE_CODE_AUTO_COMPACT_WINDOW;
  } catch (e) {
    return null;
  }
};
const RESTART = /compact window: 450000 written to .*settings\.json — ask the user to restart Claude Desktop/;

test('start writes the compact window and says to restart only when it changed', () => {
  const dir = root();
  assert.equal(run(dir, ['profile', 'set', 'compact.at', '450000']).code, 0);
  const first = run(dir, ['start', '--session', A, '--task', 'x']);
  assert.equal(first.code, 0);
  assert.match(first.out, RESTART);
  assert.equal(windowOf(dir), '450000');
  const second = run(dir, ['start', '--session', B, '--task', 'y']);
  assert.equal(second.code, 0);
  assert.doesNotMatch(second.out, /compact window:/);
});

test('start with compact.at unset leaves an existing window alone', () => {
  const dir = root();
  fs.mkdirSync(path.join(dir, 'cfg'), { recursive: true });
  const f = path.join(dir, 'cfg', 'settings.json');
  fs.writeFileSync(f, JSON.stringify({ env: { CLAUDE_CODE_AUTO_COMPACT_WINDOW: '1000000' } }));
  const { out, code } = run(dir, ['start', '--session', A, '--task', 'x']);
  assert.equal(code, 0);
  assert.doesNotMatch(out, /compact window:/);
  assert.equal(windowOf(dir), '1000000');
});

test('start with compact.at unset writes 350000 where there is no window, once', () => {
  const dir = root();
  const first = run(dir, ['start', '--session', A, '--task', 'x']);
  assert.equal(first.code, 0);
  assert.match(first.out, /compact window: 350000 written to .*settings\.json — ask the user to restart Claude Desktop/);
  assert.equal(windowOf(dir), '350000');
  const second = run(dir, ['start', '--session', B, '--task', 'y']);
  assert.equal(second.code, 0);
  assert.doesNotMatch(second.out, /compact window:/);
});

test('start with compact.at unset keeps a smaller existing window too', () => {
  const dir = root();
  fs.mkdirSync(path.join(dir, 'cfg'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'cfg', 'settings.json'), JSON.stringify({ env: { CLAUDE_CODE_AUTO_COMPACT_WINDOW: '120000' } }));
  const { out, code } = run(dir, ['start', '--session', A, '--task', 'x']);
  assert.equal(code, 0);
  assert.doesNotMatch(out, /compact window:/);
  assert.equal(windowOf(dir), '120000');
});

test('start with compact.at set syncs over an existing window', () => {
  const dir = root();
  fs.mkdirSync(path.join(dir, 'cfg'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'cfg', 'settings.json'), JSON.stringify({ env: { CLAUDE_CODE_AUTO_COMPACT_WINDOW: '1000000' } }));
  assert.equal(run(dir, ['profile', 'set', 'compact.at', '450000']).code, 0);
  assert.equal(run(dir, ['start', '--session', A, '--task', 'x']).code, 0);
  assert.equal(windowOf(dir), '450000');
});

test('start leaves the window alone when compact.at is off', () => {
  const dir = root();
  assert.equal(run(dir, ['profile', 'set', 'compact.at', 'off']).code, 0);
  const { out, code } = run(dir, ['start', '--session', A, '--task', 'x']);
  assert.equal(code, 0);
  assert.doesNotMatch(out, /compact window:/);
  assert.equal(fs.existsSync(path.join(dir, 'cfg', 'settings.json')), false);
});

test('start writes no window and prints no line on a declined machine', () => {
  const dir = root();
  fs.mkdirSync(path.join(dir, 'cfg', 'fankeel'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'cfg', 'fankeel', 'compact-window.declined'), '');
  const { out, code } = run(dir, ['start', '--session', A, '--task', 'x']);
  assert.equal(code, 0);
  assert.doesNotMatch(out, /compact window:/);
  assert.equal(fs.existsSync(path.join(dir, 'cfg', 'settings.json')), false);
});

test('start still succeeds and says why when settings.json does not parse', () => {
  const dir = root();
  assert.equal(run(dir, ['profile', 'set', 'compact.at', '450000']).code, 0);
  fs.mkdirSync(path.join(dir, 'cfg'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'cfg', 'settings.json'), '{ not json');
  const { out, code } = run(dir, ['start', '--session', A, '--task', 'x']);
  assert.equal(code, 0);
  assert.match(out, /compact window: not synced — \S/);
  assert.equal(fs.readFileSync(path.join(dir, 'cfg', 'settings.json'), 'utf8'), '{ not json');
});

test('start still succeeds and says why when the settings write throws', () => {
  const dir = root();
  assert.equal(run(dir, ['profile', 'set', 'compact.at', '450000']).code, 0);
  const cfg = path.join(dir, 'cfg');
  fs.mkdirSync(path.join(cfg, 'settings.json.fankeel-tmp', 'in'), { recursive: true });
  fs.writeFileSync(path.join(cfg, 'settings.json'), '{}');
  const { out, code } = run(dir, ['start', '--session', A, '--task', 'x']);
  assert.equal(code, 0, out);
  assert.match(out, /compact window: not synced — \S/);
  assert.equal(fs.readFileSync(path.join(cfg, 'settings.json'), 'utf8'), '{}');
});
