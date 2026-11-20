'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const SID = '23916a07-5213-4e61-a3f0-70b5c462fd82';
const OTHER = '8f2c1d90-0000-4000-8000-000000000001';

function tmpRoot() {
  return tmp('fankeel-reg-');
}

function seed(root, sessionId, data) {
  const dir = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, sessionId + '.json'), JSON.stringify(data));
}

function seedRaw(root, name, text) {
  const dir = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name), text);
}

// Timestamps are relative to the clock rather than written out, so a fixture can
// never land in the future — which it does whenever a wall-clock date is picked
// from a UTC+8 calendar while the machine is still on the previous UTC day.
const ago = (ms) => new Date(Date.now() - ms).toISOString();

const task = (over) => Object.assign({
  task: 'rework the colour ramp',
  scope: ['statusline.ps1'],
  stage: 'implement',
  active: true,
  started: ago(2 * 3600e3),
  updated: ago(3600e3),
}, over);

test('readActive returns [] when there is no .fankeel directory', () => {
  assert.deepEqual(registry.readActive(tmpRoot()), []);
});

test('readActive returns [] when sessions/ is empty', () => {
  const root = tmpRoot();
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  assert.deepEqual(registry.readActive(root), []);
});

test('readActive returns an active entry with its session id', () => {
  const root = tmpRoot();
  seed(root, SID, task());
  const got = registry.readActive(root);
  assert.equal(got.length, 1);
  assert.equal(got[0].sessionId, SID);
  assert.equal(got[0].data.task, 'rework the colour ramp');
});

test('readActive skips active: false', () => {
  const root = tmpRoot();
  seed(root, SID, task({ active: false }));
  assert.deepEqual(registry.readActive(root), []);
});

test('readActive skips an entry with no active field', () => {
  const root = tmpRoot();
  const t = task();
  delete t.active;
  seed(root, SID, t);
  assert.deepEqual(registry.readActive(root), []);
});

test('readActive skips a file that is not valid JSON but keeps its siblings', () => {
  const root = tmpRoot();
  seed(root, SID, task());
  seedRaw(root, OTHER + '.json', '{ not json');
  const got = registry.readActive(root);
  assert.equal(got.length, 1);
  assert.equal(got[0].sessionId, SID);
});

test('readActive skips a file holding a JSON array', () => {
  const root = tmpRoot();
  seed(root, SID, task());
  seedRaw(root, OTHER + '.json', '[1,2,3]');
  assert.equal(registry.readActive(root).length, 1);
});

test('readActive ignores files that are not .json', () => {
  const root = tmpRoot();
  seed(root, SID, task());
  seedRaw(root, 'notes.txt', 'hello');
  assert.equal(registry.readActive(root).length, 1);
});

test('readActive is ordered by session id', () => {
  const root = tmpRoot();
  seed(root, SID, task());
  seed(root, OTHER, task({ task: 'other' }));
  const ids = registry.readActive(root).map((e) => e.sessionId);
  assert.deepEqual(ids, [...ids].sort());
});

// Nothing deletes an entry — `down` and `clear` both set `active: false` — so
// the registry accumulates every task the project has ever run, and `readActive`
// hides all of them behind one filter. `readAll` is the same read without it,
// carrying the one number no reader had: how many files did not parse. Every
// hook is silent about those on purpose, because a miss is what a session not
// using the plugin looks like, which leaves this the only place they surface.
test('readAll returns stood-down entries as well as active ones', () => {
  const root = tmpRoot();
  seed(root, SID, task());
  seed(root, OTHER, task({ task: 'finished', active: false }));
  const got = registry.readAll(root);
  assert.deepEqual(got.entries.map((e) => e.sessionId), [SID, OTHER].sort());
  assert.equal(got.unreadable, 0);
});

test('readAll counts a file that does not parse rather than dropping it silently', () => {
  const root = tmpRoot();
  seed(root, SID, task());
  seedRaw(root, OTHER + '.json', '{ not json');
  const got = registry.readAll(root);
  assert.deepEqual(got.entries.map((e) => e.sessionId), [SID]);
  assert.equal(got.unreadable, 1);
});

// The same three skips `readActive` makes, and for the same reason: a name that
// is not an entry was never an entry, so counting it as a broken one would
// report the directory's `.key` neighbours as corruption every time.
test('readAll skips what is not an entry without counting it as unreadable', () => {
  const root = tmpRoot();
  seed(root, SID, task());
  seedRaw(root, 'notes.txt', 'not an entry');
  seedRaw(root, 'zz.json', '{}');
  const got = registry.readAll(root);
  assert.deepEqual(got.entries.map((e) => e.sessionId), [SID]);
  assert.equal(got.unreadable, 0);
});

test('readAll on a directory that is not there is empty rather than an error', () => {
  assert.deepEqual(registry.readAll(tmpRoot()), { entries: [], unreadable: 0 });
});

test('sessionPath refuses a session id that would escape the directory', () => {
  const root = tmpRoot();
  assert.equal(registry.sessionPath(root, '../../etc/passwd'), null);
  assert.equal(registry.sessionPath(root, 'a/b'), null);
  assert.equal(registry.sessionPath(root, ''), null);
  assert.equal(registry.sessionPath(root, 'zz'), null);
  assert.ok(registry.sessionPath(root, SID));
});

test('a malformed session id reads and writes nothing', () => {
  const root = tmpRoot();
  assert.equal(registry.readSession(root, '../escape'), null);
  assert.equal(registry.writeSession(root, '../escape', task()), false);
  assert.equal(fs.existsSync(path.join(root, '.fankeel')), false);
});

test('writeSession then readSession round-trips every field', () => {
  const root = tmpRoot();
  const t = task();
  assert.equal(registry.writeSession(root, SID, t), true);
  assert.deepEqual(registry.readSession(root, SID), t);
});

// The spy is the point: readdir alone cannot tell an atomic write from an
// in-place one, because both leave the same one file behind afterwards.
test('writeSession renames a temp file into place and leaves nothing behind', (t) => {
  const root = tmpRoot();
  const dir = path.join(root, '.fankeel', 'sessions');
  const target = path.join(dir, SID + '.json');
  const spy = t.mock.method(fs, 'writeFileSync');

  const rec = task();
  assert.equal(registry.writeSession(root, SID, rec), true);
  const written = spy.mock.calls.map((c) => String(c.arguments[0]));
  assert.ok(!written.includes(target), 'the entry was written in place: ' + written.join(', '));
  assert.deepEqual(fs.readdirSync(dir), [SID + '.json']);
  assert.deepEqual(registry.readSession(root, SID), rec);

  const again = task({ task: 'second write' });
  assert.equal(registry.writeSession(root, SID, again), true);
  assert.deepEqual(fs.readdirSync(dir), [SID + '.json']);
  assert.deepEqual(registry.readSession(root, SID), again);

  const clean = tmpRoot();
  assert.equal(registry.writeSession(clean, '../escape', rec), false);
  assert.equal(fs.existsSync(path.join(clean, '.fankeel')), false);
});

// A rename that fails for a reason other than the transient Windows EPERM/EBUSY
// (a full disk, a permissions error, anything) is not retried, so the temp file
// written just before it must still be cleaned up rather than left orphaned in
// a directory every session lists on every prompt.
test('a rename that fails for good does not leave the temp file behind', (t) => {
  const root = tmpRoot();
  const dir = path.join(root, '.fankeel', 'sessions');
  t.mock.method(fs, 'renameSync', () => {
    throw Object.assign(new Error('simulated failure'), { code: 'EACCES' });
  });
  assert.equal(registry.writeSession(root, SID, task()), false);
  assert.deepEqual(fs.readdirSync(dir), []);
});

test('writing an entry lays down .fankeel/.gitignore so only sessions/ is excluded', () => {
  const root = tmpRoot();
  registry.writeSession(root, SID, task());
  const ignore = path.join(root, '.fankeel', '.gitignore');
  assert.equal(fs.readFileSync(ignore, 'utf8'), 'sessions/\nstation.bat\nstation.sh\nimports/\n');
});

test('an existing .fankeel/.gitignore is never overwritten', () => {
  // Created before any ensureLayout: scratch/ is kept, the launchers are appended.
  // Red when the launcher ensureIgnored call is removed, or ensureIgnored overwrites.
  const root = tmpRoot();
  fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
  const ignore = path.join(root, '.fankeel', '.gitignore');
  fs.writeFileSync(ignore, 'sessions/\nscratch/\n');
  registry.writeSession(root, SID, task());
  assert.equal(fs.readFileSync(ignore, 'utf8'), 'sessions/\nscratch/\nstation.bat\nstation.sh\nimports/\n');
});

// lib/launchers.js rides on the layout: every registry gets the two station
// launchers, and they are per machine, so they are ignored.
test('ensureLayout writes the station launchers and keeps them out of git', () => {
  const root = tmpRoot();
  registry.ensureLayout(root);
  for (const name of ['station.bat', 'station.sh']) {
    assert.ok(fs.existsSync(path.join(root, '.fankeel', name)), name);
  }
  assert.equal(fs.readFileSync(path.join(root, '.fankeel', '.gitignore'), 'utf8'),
    'sessions/\nstation.bat\nstation.sh\nimports/\n');
});

// A launcher is a convenience; the session write it rides on is not. A
// directory where the file should be makes `writeFileSync` throw EISDIR. The
// launchers are still ignored, because ensureLayout ignores them before it writes them.
test('a launcher that cannot be written does not cost the session write', () => {
  const root = tmpRoot();
  fs.mkdirSync(path.join(root, '.fankeel', 'station.bat'), { recursive: true });
  assert.equal(registry.writeSession(root, SID, task()), true);
  assert.ok(registry.readSession(root, SID));
  assert.match(fs.readFileSync(path.join(root, '.fankeel', '.gitignore'), 'utf8'), /station\.sh/);
});

// The append `scripts/map.js` had for `map.md`, lifted here so the station's
// copy under `.fankeel/` is ignored the same way. It writes only when a line is
// missing: a file somebody edited by hand comes back byte-identical.
test('ensureIgnored appends only what is missing and leaves a complete file alone', () => {
  const root = tmpRoot();
  registry.ensureIgnored(root, ['sessions/', 'station.html']);
  const ignore = path.join(root, '.fankeel', '.gitignore');
  assert.equal(fs.readFileSync(ignore, 'utf8'), 'sessions/\nstation.html\n');
  fs.writeFileSync(ignore, 'sessions/\nscratch/\nstation.html\n');
  registry.ensureIgnored(root, ['station.html']);
  assert.equal(fs.readFileSync(ignore, 'utf8'), 'sessions/\nscratch/\nstation.html\n');
});

test('touch advances updated and leaves every other field byte-identical', () => {
  const root = tmpRoot();
  const t = task();
  registry.writeSession(root, SID, t);
  assert.equal(registry.touch(root, SID), true);
  const after = registry.readSession(root, SID);
  assert.notEqual(after.updated, t.updated);
  assert.ok(Date.parse(after.updated) > Date.parse(t.updated));
  for (const k of Object.keys(t)) {
    if (k === 'updated') continue;
    assert.deepEqual(after[k], t[k], 'field ' + k + ' changed');
  }
});

test('touch on a missing entry returns false and creates nothing', () => {
  const root = tmpRoot();
  assert.equal(registry.touch(root, SID), false);
  assert.equal(fs.existsSync(path.join(root, '.fankeel')), false);
});

// The first sighting is the one that cannot be recovered: by the second prompt
// of a stage the session has already spent whatever it spent, and a running
// total would report the whole session against whichever stage was sampled.
test('touch records the first and the latest sighting for the stage it is in', () => {
  const root = tmpRoot();
  registry.writeSession(root, SID, task({ stage: 'survey' }));
  registry.touch(root, SID, 120000);
  registry.touch(root, SID, 300000);
  registry.touch(root, SID, 342000);
  assert.deepEqual(registry.readSession(root, SID).burn, { survey: [120000, 342000] });
});

test('a stage change opens its own pair and leaves the finished one alone', () => {
  const root = tmpRoot();
  registry.writeSession(root, SID, task({ stage: 'survey' }));
  registry.touch(root, SID, 120000);
  registry.touch(root, SID, 342000);

  const data = registry.readSession(root, SID);
  data.stage = 'design';
  registry.writeSession(root, SID, data);
  registry.touch(root, SID, 350000);
  registry.touch(root, SID, 401000);

  const after = registry.readSession(root, SID);
  assert.deepEqual(after.burn, { survey: [120000, 342000], design: [350000, 401000] });
  assert.equal(registry.burnOf(after, 'survey'), 222000);
  assert.equal(registry.burnOf(after, 'design'), 51000);
});

// Compaction moves the figure backwards, and a stage cannot cost less than
// nothing. Null rather than a negative: the reading is real, the distance is not.
test('burnOf is null for a stage never sampled, sampled once, or sampled backwards', () => {
  assert.equal(registry.burnOf(task(), 'survey'), null);
  assert.equal(registry.burnOf({ burn: { survey: [120000, 120000] } }, 'survey'), null);
  assert.equal(registry.burnOf({ burn: { survey: [342000, 90000] } }, 'survey'), null);
  assert.equal(registry.burnOf({ burn: { survey: 342000 } }, 'survey'), null);
});

// A pair of the wrong length would otherwise be preserved as the first sighting
// on every later write, and the stage could never report a burn again.
test('touch replaces a malformed pair rather than carrying it forward', () => {
  const root = tmpRoot();
  for (const bad of [[], [120000], 'survey', null, [null, 342000]]) {
    registry.writeSession(root, SID, task({ stage: 'survey', burn: { survey: bad } }));
    registry.touch(root, SID, 300000);
    registry.touch(root, SID, 342000);
    assert.deepEqual(registry.readSession(root, SID).burn, { survey: [300000, 342000] },
      'malformed pair ' + JSON.stringify(bad) + ' was not replaced');
  }
});

test('a burn that is not an object at all is replaced, not written into', () => {
  const root = tmpRoot();
  registry.writeSession(root, SID, task({ stage: 'survey', burn: [1, 2] }));
  registry.touch(root, SID, 120000);
  registry.touch(root, SID, 342000);
  assert.deepEqual(registry.readSession(root, SID).burn, { survey: [120000, 342000] });
});

test('touch with no figure, or a stage-less entry, writes no burn at all', () => {
  const root = tmpRoot();
  registry.writeSession(root, SID, task({ stage: 'survey' }));
  registry.touch(root, SID);
  registry.touch(root, SID, 0);
  registry.touch(root, SID, NaN);
  assert.equal(registry.readSession(root, SID).burn, undefined);

  const bare = tmpRoot();
  const noStage = task();
  delete noStage.stage;
  registry.writeSession(bare, SID, noStage);
  registry.touch(bare, SID, 120000);
  assert.equal(registry.readSession(bare, SID).burn, undefined);
});

test('isStale flips at the 12 hour mark', () => {
  const now = Date.parse('2026-08-21T12:00:00.000Z');
  const at = (ms) => ({ updated: new Date(now - ms).toISOString() });
  assert.equal(registry.isStale(at(11 * 3600e3 + 59 * 60e3), now), false);
  assert.equal(registry.isStale(at(12 * 3600e3 + 60e3), now), true);
  assert.equal(registry.STALE_MS, 12 * 60 * 60 * 1000);
});

test('isStale treats a missing or unparseable timestamp as not stale', () => {
  const now = Date.now();
  assert.equal(registry.isStale({}, now), false);
  assert.equal(registry.isStale({ updated: 'not a date' }, now), false);
});

test('ageText reports hours under a day and days over', () => {
  const now = Date.parse('2026-08-21T12:00:00.000Z');
  const at = (ms) => ({ updated: new Date(now - ms).toISOString() });
  assert.equal(registry.ageText(at(14 * 3600e3), now), '14h');
  assert.equal(registry.ageText(at(19 * 24 * 3600e3), now), '19d');
  assert.equal(registry.ageText({}, now), null);
});

// ---- task memory ----------------------------------------------------------
// Two capped fields on the entry rather than a store of its own. The caps are the
// point: Claude Code already remembers in four other places, and the one thing a
// fifth can add is the state of a task in flight, which is small by nature.

test('a note is appended and read back', () => {
  const root = tmpRoot();
  registry.writeSession(root, SID, task());
  assert.equal(registry.addNote(root, SID, 'ANSI 256 has no true mid green'), true);
  assert.deepEqual(registry.notesOf(registry.readSession(root, SID)), ['ANSI 256 has no true mid green']);
});

test('notes stop at the cap, evicting the oldest', () => {
  const root = tmpRoot();
  registry.writeSession(root, SID, task());
  for (let i = 0; i < 12; i++) registry.addNote(root, SID, 'note ' + i);
  const notes = registry.notesOf(registry.readSession(root, SID));
  assert.equal(notes.length, registry.MAX_NOTES);
  assert.equal(notes[notes.length - 1], 'note 11');
  assert.equal(notes.includes('note 0'), false);
});

test('a note is truncated rather than allowed to grow', () => {
  const root = tmpRoot();
  registry.writeSession(root, SID, task());
  registry.addNote(root, SID, 'x'.repeat(400));
  assert.equal(registry.notesOf(registry.readSession(root, SID))[0].length, registry.MAX_NOTE_LEN);
});

test('a note is collapsed to one line', () => {
  const root = tmpRoot();
  registry.writeSession(root, SID, task());
  registry.addNote(root, SID, '  two\n\nlines   here  ');
  assert.equal(registry.notesOf(registry.readSession(root, SID))[0], 'two lines here');
});

test('a repeated note does not push a useful one out', () => {
  const root = tmpRoot();
  registry.writeSession(root, SID, task());
  registry.addNote(root, SID, 'first');
  for (let i = 0; i < 10; i++) registry.addNote(root, SID, 'same lesson');
  const notes = registry.notesOf(registry.readSession(root, SID));
  assert.deepEqual(notes, ['first', 'same lesson']);
});

test('a note is trimmed before it is compared, so a padded repeat is dropped', () => {
  const root = tmpRoot();
  registry.writeSession(root, SID, task());
  assert.equal(registry.addNote(root, SID, 'x '), true);
  assert.equal(registry.addNote(root, SID, 'x'), true); // update() reports an already-held value as success, as addClaim does
  assert.deepEqual(registry.notesOf(registry.readSession(root, SID)), ['x']);
});

test('an empty note is refused', () => {
  const root = tmpRoot();
  registry.writeSession(root, SID, task());
  assert.equal(registry.addNote(root, SID, '   '), false);
  assert.equal(registry.addNote(root, SID, null), false);
  assert.deepEqual(registry.notesOf(registry.readSession(root, SID)), []);
});

test('a note on a session with no entry creates nothing', () => {
  const root = tmpRoot();
  assert.equal(registry.addNote(root, SID, 'orphan'), false);
  assert.equal(fs.existsSync(path.join(root, '.fankeel')), false);
});

test('adding a note leaves every other field alone', () => {
  const root = tmpRoot();
  const before = task();
  registry.writeSession(root, SID, before);
  registry.addNote(root, SID, 'a lesson');
  const after = registry.readSession(root, SID);
  for (const k of Object.keys(before)) assert.deepEqual(after[k], before[k], 'field ' + k);
});

test('next replaces rather than accumulating', () => {
  const root = tmpRoot();
  registry.writeSession(root, SID, task());
  registry.setNext(root, SID, 'first thing');
  registry.setNext(root, SID, 'second thing');
  assert.equal(registry.nextOf(registry.readSession(root, SID)), 'second thing');
});

test('next is truncated and collapsed to one line', () => {
  const root = tmpRoot();
  registry.writeSession(root, SID, task());
  registry.setNext(root, SID, 'y'.repeat(400));
  assert.equal(registry.nextOf(registry.readSession(root, SID)).length, registry.MAX_NEXT_LEN);
});

test('clearing next removes the field rather than leaving it empty', () => {
  const root = tmpRoot();
  registry.writeSession(root, SID, task());
  registry.setNext(root, SID, 'something');
  registry.setNext(root, SID, '');
  const data = registry.readSession(root, SID);
  assert.equal('next' in data, false);
  assert.equal(registry.nextOf(data), null);
});

test('notesOf tolerates a malformed notes field', () => {
  assert.deepEqual(registry.notesOf({ notes: 'oops' }), []);
  assert.deepEqual(registry.notesOf({ notes: ['ok', null, 42, '  '] }), ['ok']);
  assert.deepEqual(registry.notesOf({}), []);
  assert.deepEqual(registry.notesOf(null), []);
});

test('notesOf caps a file that was hand-edited past the limit', () => {
  const many = Array.from({ length: 30 }, (_, i) => 'n' + i);
  assert.equal(registry.notesOf({ notes: many }).length, registry.MAX_NOTES);
});

test('the memory a task can hold is small by construction', () => {
  const budget = registry.MAX_NOTES * registry.MAX_NOTE_LEN + registry.MAX_NEXT_LEN;
  assert.ok(budget <= 700, 'task memory budget is ' + budget + ' chars');
});

// ---- where the registry lives --------------------------------------------

test('with no .fankeel anywhere, the registry is where Claude Code was opened', () => {
  const dir = tmp('fankeel-root-');
  const deep = path.join(dir, 'a', 'b');
  fs.mkdirSync(deep, { recursive: true });
  assert.equal(registry.findStateRoot(deep), null);
  assert.equal(registry.rootFor({ cwd: deep }), deep);
});

test('an existing registry in an ancestor is what a session inside it joins', () => {
  const parent = tmp('fankeel-root-');
  fs.mkdirSync(path.join(parent, '.fankeel', 'sessions'), { recursive: true });
  const child = path.join(parent, 'Trovara', 'backend');
  fs.mkdirSync(child, { recursive: true });
  assert.equal(registry.findStateRoot(child), path.resolve(parent));
  assert.equal(registry.rootFor({ cwd: child }), path.resolve(parent));
});

test('the nearest one wins, the way git picks the nearest .git', () => {
  const parent = tmp('fankeel-root-');
  fs.mkdirSync(path.join(parent, '.fankeel', 'sessions'), { recursive: true });
  const child = path.join(parent, 'Trovara');
  fs.mkdirSync(path.join(child, '.fankeel', 'sessions'), { recursive: true });
  const deeper = path.join(child, 'backend');
  fs.mkdirSync(deeper);
  assert.equal(registry.findStateRoot(deeper), path.resolve(child));
});

// The bug this replaces, and the reason the marker is `sessions/` rather than
// `.fankeel/`. Declaring a docs tree for one project writes its `.fankeel/`, and
// the walk-up used to stop there — so a session opened inside that project got a
// second registry with the first still live one level above. Neither could see
// the other and both looked healthy, which is the worst way for a collision
// warning to fail.
test('a project holding only a docs tree does not become a second registry', () => {
  const workspace = tmp('fankeel-root-');
  fs.mkdirSync(path.join(workspace, '.fankeel', 'sessions'), { recursive: true });
  const project = path.join(workspace, 'Waypoint');
  fs.mkdirSync(path.join(project, '.fankeel'), { recursive: true });
  fs.writeFileSync(path.join(project, '.fankeel', 'docs.json'), '{}');
  const deeper = path.join(project, 'web', 'src');
  fs.mkdirSync(deeper, { recursive: true });

  assert.equal(registry.findStateRoot(project), path.resolve(workspace));
  assert.equal(registry.findStateRoot(deeper), path.resolve(workspace));
});

test('the walk stops below the home directory rather than picking one up there', () => {
  const home = tmp('fankeel-home-');
  fs.mkdirSync(path.join(home, '.fankeel', 'sessions'), { recursive: true });
  const project = path.join(home, 'projects', 'thing');
  fs.mkdirSync(project, { recursive: true });
  const saved = { HOME: process.env.HOME, USERPROFILE: process.env.USERPROFILE };
  process.env.HOME = home;
  process.env.USERPROFILE = home;
  try {
    // A registry sitting in the home directory would silently capture every
    // project underneath it, and nothing the user typed would explain why.
    assert.equal(registry.findStateRoot(project), null);
  } finally {
    if (saved.HOME === undefined) delete process.env.HOME; else process.env.HOME = saved.HOME;
    if (saved.USERPROFILE === undefined) delete process.env.USERPROFILE; else process.env.USERPROFILE = saved.USERPROFILE;
  }
});

test('resolveRoot reads a relative root against the registry root', () => {
  const workspace = tmp('fankeel-resolveroot-');
  fs.mkdirSync(path.join(workspace, '.fankeel', 'sessions'), { recursive: true });
  fs.mkdirSync(path.join(workspace, 'alpha'), { recursive: true });
  fs.mkdirSync(path.join(workspace, 'beta'), { recursive: true });

  assert.equal(
    registry.resolveRoot('beta', path.join(workspace, 'alpha')),
    path.join(workspace, 'beta'),
  );
});

test('resolveRoot falls back to the directory it was given', () => {
  const loose = tmp('fankeel-resolveroot-none-');
  assert.equal(registry.resolveRoot('beta', loose), path.join(loose, 'beta'));
  assert.equal(registry.resolveRoot(undefined, loose), path.resolve(loose));
  assert.equal(registry.resolveRoot('', loose), path.resolve(loose));
});

// `tmp()` returns a drive-qualified path on Windows, which is the case that
// really is unchanged. Do not add a `/tmp`-style case asserting the same thing:
// a POSIX-absolute value with no drive letter picks up the base's drive, and
// `docs/plans/2026-09-07-ready-fourteen.md:597` is where that was established.
test('resolveRoot leaves a drive-qualified absolute root alone', () => {
  const workspace = tmp('fankeel-resolveroot-abs-');
  fs.mkdirSync(path.join(workspace, '.fankeel', 'sessions'), { recursive: true });
  const elsewhere = tmp('fankeel-resolveroot-abs-other-');
  assert.equal(registry.resolveRoot(elsewhere, workspace), path.resolve(elsewhere));
});

test('CLAUDE_PROJECT_DIR is preferred over the payload cwd', () => {
  const dir = tmp('fankeel-root-');
  const saved = process.env.CLAUDE_PROJECT_DIR;
  process.env.CLAUDE_PROJECT_DIR = dir;
  try {
    assert.equal(registry.launchRoot({ cwd: 'X:/somewhere/else' }), dir);
  } finally {
    if (saved === undefined) delete process.env.CLAUDE_PROJECT_DIR; else process.env.CLAUDE_PROJECT_DIR = saved;
  }
});

// ---- claims and project ------------------------------------------------

// The shared fixture still declares a `scope`, and `claimsOf` reads it when
// `claims` is absent — which is the compat path two tests below are about and
// noise in every other one. These start from a record that declares nothing.
const observed = (over) => { const t = task(over); delete t.scope; return t; };

test('claimsOf reads the paths the task has been observed in', () => {
  const data = observed({ claims: ['web/src/Card.jsx', 'api/routes.js'] });
  assert.deepEqual(registry.claimsOf(data), ['web/src/Card.jsx', 'api/routes.js']);
});

// Sessions live for days, so a record written before this change is read after
// it. Its declared scope was already being used as a collision claim, which is
// exactly what a claim is, so it is read as one rather than migrated.
test('claimsOf reads an old record scope as its claims', () => {
  assert.deepEqual(registry.claimsOf({ scope: ['web', 'api'] }), ['web', 'api']);
});

test('claimsOf is empty for a record with neither, and drops junk in either', () => {
  assert.deepEqual(registry.claimsOf({}), []);
  assert.deepEqual(registry.claimsOf(null), []);
  assert.deepEqual(registry.claimsOf({ claims: 'oops' }), []);
  assert.deepEqual(registry.claimsOf({ claims: ['ok', null, 42, '  '] }), ['ok']);
});

test('projectOf reads the project a person declared', () => {
  assert.equal(registry.projectOf({ project: '  LevelMark  ', claims: ['web/a.js'] }), 'LevelMark');
});

// It reports what is on the record and derives nothing. Whether a first path
// segment names a repository is a question about the disk, and the only place
// that can answer it is `projectRootsFor`, which stats the directory anyway.
test('projectOf invents no project for a record that declares none', () => {
  assert.equal(registry.projectOf({ claims: ['Waypoint/web/a.js'] }), '');
  assert.equal(registry.projectOf({ scope: ['Waypoint/web'] }), '');
  assert.equal(registry.projectOf({ project: '   ' }), '');
  assert.equal(registry.projectOf({}), '');
  assert.equal(registry.projectOf(null), '');
});

test('addClaim records a path the task had not touched, newest last', () => {
  const root = tmpRoot();
  seed(root, SID, observed({ claims: ['web/src/Card.jsx'] }));
  assert.equal(registry.addClaim(root, SID, 'api/routes.js'), true);
  assert.deepEqual(registry.readSession(root, SID).claims, ['web/src/Card.jsx', 'api/routes.js']);
});

// The common case, and the reason a hook on every edit is affordable. The
// fixture is written compact and `writeSession` writes it indented, so any write
// at all changes these bytes.
test('a path already claimed returns true and writes nothing', () => {
  const root = tmpRoot();
  seed(root, SID, observed({ claims: ['web/src/Card.jsx'] }));
  const file = registry.sessionPath(root, SID);
  const before = fs.readFileSync(file);
  assert.equal(registry.addClaim(root, SID, 'web/src/Card.jsx'), true);
  assert.deepEqual(fs.readFileSync(file), before);
});

test('claims are capped at sixty, oldest evicted', () => {
  const root = tmpRoot();
  seed(root, SID, observed({ claims: [] }));
  for (let n = 1; n <= 61; n++) registry.addClaim(root, SID, 'lib/' + n + '.js');
  const held = registry.readSession(root, SID).claims;
  assert.equal(registry.MAX_CLAIMS, 60);
  assert.equal(held.length, registry.MAX_CLAIMS);
  assert.equal(held[0], 'lib/2.js');
  assert.equal(held[59], 'lib/61.js');
});

test('a claim on a session with no entry creates nothing', () => {
  const root = tmpRoot();
  assert.equal(registry.addClaim(root, SID, 'api/routes.js'), false);
  assert.equal(fs.existsSync(path.join(root, '.fankeel')), false);
});

// `MAX_DRIFT_LEN` refused a path over 200 characters because a truncated one
// could not be pasted into `scope --add`. Nobody runs a command off this list.
test('a path too long for the old drift cap is recorded whole', () => {
  const root = tmpRoot();
  seed(root, SID, observed({ claims: [] }));
  const long = 'lib/' + 'x'.repeat(300) + '.js';
  assert.equal(registry.addClaim(root, SID, long), true);
  assert.deepEqual(registry.readSession(root, SID).claims, [long]);
});

test('claiming leaves every other field alone', () => {
  const root = tmpRoot();
  const before = observed({ claims: [] });
  registry.writeSession(root, SID, before);
  registry.addClaim(root, SID, 'api/routes.js');
  const after = registry.readSession(root, SID);
  for (const k of Object.keys(before)) {
    if (k === 'claims') continue;
    assert.deepEqual(after[k], before[k], 'field ' + k);
  }
});

// Two processes, because that is what this is: `hooks/touch.js` runs on every
// edit and `hooks/inject.js` on every prompt, and they are separate node
// processes writing one record. Against the read-modify-write this replaced,
// forty claims came back as twenty to twenty-four — and every one of those
// writes returned true, which is why nothing caught it.
//
// Forty rather than more: MAX_CLAIMS is sixty, and a test that trips the cap
// measures the cap instead of the lock.
test('two processes adding claims at once keep all of them', async () => {
  const root = tmpRoot();
  registry.writeSession(root, SID, { task: 't', active: true, stage: 'build', claims: [] });

  const worker = path.join(root, 'worker.js');
  fs.writeFileSync(worker,
    'const r = require(' + JSON.stringify(path.join(__dirname, '..', 'lib', 'registry.js')) + ');\n'
    + 'const [root, id, prefix, n] = process.argv.slice(2);\n'
    + 'for (let i = 0; i < Number(n); i++) r.addClaim(root, id, prefix + "/f" + i + ".js");\n');

  await Promise.all(['a', 'b'].map((prefix) => new Promise((done) => {
    spawn(process.execPath, [worker, root, SID, prefix, '20'], { stdio: 'ignore' }).on('exit', done);
  })));

  const held = registry.claimsOf(registry.readSession(root, SID));
  assert.equal(held.length, 40, 'kept ' + held.length + ' of 40');
});

// The wait is two hundred attempts five milliseconds apart, which is a second —
// a fifth of the hooks' own timeout. Spinning without the delay burns all two
// hundred in a few milliseconds, which still passes the test above and still
// drops the write the moment anybody holds the lock longer than that. The
// releaser is a second process because the wait is synchronous: a timer in this
// one would not fire until after the call it is meant to interrupt returned.
test('a writer waits out a lock somebody else is holding', async () => {
  const root = tmpRoot();
  registry.writeSession(root, SID, { task: 't', active: true, stage: 'build', claims: [] });
  const lock = path.join(root, '.fankeel', 'sessions', SID + '.lock');
  fs.mkdirSync(lock);

  const releaser = path.join(root, 'release.js');
  fs.writeFileSync(releaser,
    'const fs = require("node:fs");\n'
    + 'const [lock, ms] = process.argv.slice(2);\n'
    + 'fs.writeSync(1, "started\\n");\n'
    + 'Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Number(ms));\n'
    + 'fs.rmdirSync(lock);\n');
  // Well past a spin, and well inside both the 1s cap and the 5s staleness
  // threshold — 150ms leaves far more margin against the 1s cap under load
  // than 300ms did, so this measures waiting rather than breaking.
  const kid = spawn(process.execPath, [releaser, lock, '150'], { stdio: ['ignore', 'pipe', 'ignore'] });

  // Start the 1s spin's clock only once node has finished booting the child,
  // so a slow spawn under load doesn't eat into the 150ms-vs-1000ms margin.
  await new Promise((done) => kid.stdout.once('data', done));

  const ok = registry.addClaim(root, SID, 'waited.js');
  await new Promise((done) => kid.on('exit', done));

  assert.equal(ok, true, 'gave up instead of waiting');
  assert.deepEqual(registry.claimsOf(registry.readSession(root, SID)), ['waited.js']);
});

// The clock is written where `updated` is, not where `burn` is. inject.js passes
// a token figure and resume.js passes none, so a gate answered without a prompt
// refreshes `updated` and leaves `burn` alone — a clock has no such threshold.
test('touch records the clock even when no token figure is passed', () => {
  const root = tmpRoot();
  registry.writeSession(root, SID, task({ stage: 'survey' }));
  registry.touch(root, SID);
  registry.touch(root, SID);
  const after = registry.readSession(root, SID);
  assert.equal(Array.isArray(after.clock.survey), true);
  assert.equal(after.clock.survey.length, 2);
  assert.equal(after.burn, undefined);
});

test('the clock keeps the first sighting and moves the latest', () => {
  const root = tmpRoot();
  registry.writeSession(root, SID, task({ stage: 'survey', clock: { survey: [1000, 2000] } }));
  registry.touch(root, SID);
  const after = registry.readSession(root, SID);
  assert.equal(after.clock.survey[0], 1000);
  assert.equal(after.clock.survey[1] > 2000, true);
});

test('a stage change opens its own clock pair', () => {
  const root = tmpRoot();
  registry.writeSession(root, SID, task({ stage: 'survey', clock: { survey: [1000, 2000] } }));
  const data = registry.readSession(root, SID);
  data.stage = 'design';
  registry.writeSession(root, SID, data);
  registry.touch(root, SID);
  const after = registry.readSession(root, SID);
  assert.deepEqual(after.clock.survey, [1000, 2000]);
  assert.equal(after.clock.design[0], after.clock.design[1]);
});

test('clockOf is null for a stage never sampled, sampled once, or sampled backwards', () => {
  assert.equal(registry.clockOf(task(), 'survey'), null);
  assert.equal(registry.clockOf({ clock: { survey: [1000, 1000] } }, 'survey'), null);
  assert.equal(registry.clockOf({ clock: { survey: [2000, 1000] } }, 'survey'), null);
  assert.equal(registry.clockOf({ clock: { survey: 2000 } }, 'survey'), null);
  assert.equal(registry.clockOf({ clock: { survey: [1000, 61000] } }, 'survey'), 60000);
});

// A malformed pair is replaced rather than repaired, for the reason the burn
// tests give: carrying a broken first sighting forward keeps it forever.
test('a clock that is not a readable pair is replaced', () => {
  const root = tmpRoot();
  registry.writeSession(root, SID, task({ stage: 'survey', clock: { survey: ['x'] } }));
  registry.touch(root, SID);
  const after = registry.readSession(root, SID);
  assert.equal(after.clock.survey.length, 2);
  assert.equal(after.clock.survey[0], after.clock.survey[1]);
});

// The clock keeps one pair per stage, so a verify that went back to build and
// returned reads as one long verify. `moves` keeps the order: one entry per
// change of stage, stamped with the sighting the clock also took.
test('touch appends a move on each change of stage and none while it stays', () => {
  const root = tmpRoot();
  registry.writeSession(root, SID, task({ stage: 'build' }));
  registry.touch(root, SID);
  registry.touch(root, SID);
  const go = (stage) => {
    const d = registry.readSession(root, SID);
    d.stage = stage;
    registry.writeSession(root, SID, d);
    registry.touch(root, SID);
  };
  go('verify');
  go('build');
  go('verify');
  const after = registry.readSession(root, SID);
  assert.deepEqual(after.moves.map((m) => m[0]), ['build', 'verify', 'build', 'verify']);
  assert.equal(after.moves[0][1], after.clock.build[0]);
  assert.equal(after.moves[1][1], after.clock.verify[0]);
});

// N19: `used` is the context reading `touch()` had in hand — `hooks/inject.js`
// passes `info && info.used` — and it rides along as a third element on the
// move a stage change appends, so a single backward step's cost is the
// difference between two adjacent `used` readings.
test('touch records a finite reading as the moves entry\'s third element', () => {
  const root = tmpRoot();
  registry.writeSession(root, SID, task({ stage: 'build' }));
  registry.touch(root, SID);
  const d = registry.readSession(root, SID);
  d.stage = 'verify';
  registry.writeSession(root, SID, d);
  registry.touch(root, SID, 1234);
  const after = registry.readSession(root, SID);
  const last = after.moves[after.moves.length - 1];
  assert.deepEqual(last, ['verify', after.clock.verify[0], 1234]);
});

// N19's other half: with no finite reading, the move stays the two-element
// shape it had before `used` existed — no placeholder third element.
test('touch appends a two-element move when no finite reading is available', () => {
  const root = tmpRoot();
  registry.writeSession(root, SID, task({ stage: 'build' }));
  registry.touch(root, SID);
  const d = registry.readSession(root, SID);
  d.stage = 'verify';
  registry.writeSession(root, SID, d);
  registry.touch(root, SID);
  const after = registry.readSession(root, SID);
  const last = after.moves[after.moves.length - 1];
  assert.deepEqual(last, ['verify', after.clock.verify[0]]);
});

// The defect this pins: `clock` and `moves` were stamped only by `touch()`,
// which runs on the next prompt, so a boundary landed at the next sighting
// rather than at the `task.js stage` command that caused it. Measured over 65
// sessions on 2026-09-21, a median 14.1% of a session's cost sat in the wrong
// stage — 7.9% on the thirty at or above $50 — and the worst single boundary
// was 183 minutes late. `enter()` is the command's own stamp. The reading is
// still the hook's: a CLI has no transcript to take one from, so `touch()`
// fills it into the move the command already appended rather than appending a
// second one.
// What `scripts/task.js` does, in the two different shapes it does it. `cmdStage`
// calls `stampEntry` from inside its own open `update` callback and passes no
// `at`, so the route check and the stamp are one write. `cmdStart` has no
// `update` at all: it builds the record from scratch, calls `stampEntry` with
// `Date.parse(started)` so the first move and `started` agree to the
// millisecond, and writes once with `replace`. This helper is `start`'s shape.
//
// Neither site wanted a `registry.enter` wrapper, for two different reasons —
// `cmdStage` is already inside an `update` and a second one would re-enter the
// same session's lock, and `cmdStart` has no `update` to be inside.
const enter = (root, id, stage) => registry.update(root, id, (d) => {
  d.updated = new Date().toISOString();
  registry.stampEntry(d, stage, Date.parse(d.updated));
  return true;
});

test('a command-time stamp opens the move, and a later touch fills in the reading', () => {
  const root = tmpRoot();
  registry.writeSession(root, SID, task({ stage: 'build' }));
  registry.touch(root, SID, 1000);

  enter(root, SID, 'verify');
  const entered = registry.readSession(root, SID);
  const at = entered.clock.verify[0];
  assert.equal(entered.stage, 'verify');
  assert.deepEqual(entered.moves[entered.moves.length - 1], ['verify', at]);

  registry.touch(root, SID, 4321);
  const after = registry.readSession(root, SID);
  // The boundary is the command's moment, not the sighting that followed it.
  assert.equal(after.clock.verify[0], at);
  assert.equal(after.clock.verify[1] >= at, true);
  // One move for this change of stage, and it now carries the reading.
  assert.equal(after.moves.filter((m) => m[0] === 'verify').length, 1);
  assert.deepEqual(after.moves[after.moves.length - 1], ['verify', at, 4321]);
});

// Re-entering a stage keeps that stage's first sighting, the way `touch()`
// already does: `clock` holds one pair per stage, so a verify that went back to
// build and returned is one long verify with two moves beside it.
test('a second visit keeps the first clock sighting and appends a move', () => {
  const root = tmpRoot();
  registry.writeSession(root, SID, task({ stage: 'build', clock: { build: [1000, 2000] } }));
  enter(root, SID, 'verify');
  enter(root, SID, 'build');
  const after = registry.readSession(root, SID);
  assert.equal(after.clock.build[0], 1000);
  assert.deepEqual(after.moves.map((m) => m[0]), ['verify', 'build']);
});

test('moves keeps the latest MAX_MOVES and drops the oldest', () => {
  const root = tmpRoot();
  const moves = [];
  for (let i = 0; i < registry.MAX_MOVES; i++) moves.push([i % 2 ? 'build' : 'verify', 1000 + i]);
  registry.writeSession(root, SID, task({ stage: 'verify', moves }));
  registry.touch(root, SID);
  const after = registry.readSession(root, SID);
  assert.equal(after.moves.length, registry.MAX_MOVES);
  assert.deepEqual(after.moves[0], moves[1]);
  assert.equal(after.moves[after.moves.length - 1][0], 'verify');
});

// Gates accumulate: a stage may open three of them, so `waited` is a total and
// not a pair.
test('gateOpen stamps and gateClose accumulates into the stage it was in', () => {
  const root = tmpRoot();
  registry.writeSession(root, SID, task({ stage: 'design' }));
  registry.gateOpen(root, SID);
  assert.equal(Number.isFinite(registry.readSession(root, SID).gateAt), true);
  registry.gateClose(root, SID);
  const after = registry.readSession(root, SID);
  assert.equal(after.gateAt, undefined);
  assert.equal(Number.isFinite(after.waited.design), true);
  registry.gateOpen(root, SID);
  registry.gateClose(root, SID);
  assert.equal(registry.readSession(root, SID).waited.design >= after.waited.design, true);
});

// The effect, not the return value. `update` documents a change returning false
// as a success with no write, so it hands back true either way — asserting false
// here would be asserting a contract this module does not have.
test('gateClose with no gateAt writes nothing', () => {
  const root = tmpRoot();
  registry.writeSession(root, SID, task({ stage: 'design' }));
  registry.gateClose(root, SID);
  const after = registry.readSession(root, SID);
  assert.equal(after.waited, undefined);
  assert.equal(after.gateAt, undefined);
});

test('waitedOf is null for a stage that never waited', () => {
  assert.equal(registry.waitedOf(task(), 'design'), null);
  assert.equal(registry.waitedOf({ waited: { design: 0 } }, 'design'), null);
  assert.equal(registry.waitedOf({ waited: { design: 4000 } }, 'design'), 4000);
});

// `seriesOf` reads `clock` directly rather than the order its keys were
// inserted in, because that order is route order, and route order is not when
// a stage actually opened.
test('seriesOf orders stages by when they were entered, not by route order', () => {
  const data = { clock: { build: [500, 600], survey: [100, 900] } };
  assert.deepEqual(registry.seriesOf(data).map((w) => w.stage), ['survey', 'build']);
});

test('seriesOf carries the raw burn pair, not the distance', () => {
  const data = { clock: { survey: [100, 200] }, burn: { survey: [100, 400] } };
  assert.deepEqual(registry.seriesOf(data)[0].burn, [100, 400]);
  assert.equal(registry.burnOf(data, 'survey'), 300);
});

// The station's per-stage table prints `waited` beside `burn` and `spend`, so
// the series has to carry it: without this the column could only ever be an em
// dash. Read through `waitedOf`, which hides a zero — a gate that took no
// measurable time is not a wait worth a number.
test('seriesOf carries what each stage waited, and nothing for a zero wait', () => {
  const data = {
    clock: { survey: [100, 200], design: [200, 300], build: [300, 400] },
    waited: { survey: 4000, design: 0 },
  };
  assert.deepEqual(registry.seriesOf(data).map((w) => [w.stage, w.waited]), [
    ['survey', 4000],
    ['design', null],
    ['build', null],
  ]);
});

test('seriesOf leaves burn null for a stage sampled once', () => {
  const data = { clock: { survey: [100, 200] }, burn: { survey: [100] } };
  const series = registry.seriesOf(data);
  assert.equal(series[0].stage, 'survey');
  assert.equal(series[0].burn, null);
});

test('windowsFrom runs each stage to the next one and the last to Infinity', () => {
  const clock = { survey: [10, 20], design: [30, 40] };
  assert.deepEqual(registry.windowsFrom(clock), [
    { stage: 'survey', from: -Infinity, to: 30 },
    { stage: 'design', from: 30, to: Infinity },
  ]);
});

// The clock above is contiguous — survey's own last touch, 20, happens to be
// design's start, 30, only because nothing sat between them — so a rule that
// closed each window at its own `to` would produce the same two windows and no
// test could tell the two rules apart. This clock has a real gap: survey stops
// being touched at 20 and design does not open until 900. The gate the session
// sat at for those 880ms belongs to survey, the stage that opened it, and a
// request landing in there must be attributed rather than dropped.
test('windowsFrom closes the gap between two stages onto the earlier one', () => {
  const clock = { survey: [10, 20], design: [900, 1000] };
  const windows = registry.windowsFrom(clock);
  assert.deepEqual(windows, [
    { stage: 'survey', from: -Infinity, to: 900 },
    { stage: 'design', from: 900, to: Infinity },
  ]);
  assert.equal(windows[0].to, windows[1].from, 'the windows abut: nothing timestamped can fall between them');
  const at = (t) => (windows.find((w) => t >= w.from && t < w.to) || {}).stage;
  assert.equal(at(500), 'survey', 'a request in the gap belongs to the stage that opened the gate, not to nothing');
  assert.equal(at(20), 'survey');
  assert.equal(at(900), 'design');
});

// `spendOf` is written once, at session end, by `hooks/leave.js` — it is
// absent on every entry from before that hook learned to write it, and on
// every session still running.
test('spendOf is null for a stage with no spend recorded', () => {
  assert.equal(registry.spendOf(task(), 'survey'), null);
  assert.equal(registry.spendOf({ spend: { survey: { requests: 1 } } }, 'survey'), null);
  assert.deepEqual(
    registry.spendOf({ spend: { survey: { requests: 1, models: {} } } }, 'survey'),
    { requests: 1, models: {} }
  );
});

test('returnsTo counts prior from->to steps out of moves, not clock', () => {
  const data = { moves: [['survey', 1], ['build', 2], ['verify', 3], ['build', 4], ['verify', 5]] };
  assert.equal(registry.returnsTo(data, 'verify', 'build'), 1);
  assert.equal(registry.returnsTo({}, 'verify', 'build'), 0);
  assert.equal(registry.returnsTo({ moves: [['survey', 1]] }, 'verify', 'build'), 0);
});

test('writeAtomic replaces the file whole and leaves no temp file beside it', () => {
  const dir = tmp('fankeel-atomic-');
  const file = path.join(dir, 'x.json');
  fs.writeFileSync(file, 'old');
  registry.writeAtomic(file, 'new\n');
  assert.equal(fs.readFileSync(file, 'utf8'), 'new\n');
  assert.deepEqual(fs.readdirSync(dir), ['x.json']);
});

// The station's file save writes through this into the user's project: a
// `<file>.<pid>.tmp` left there by a failed rename lands in their git status.
test('writeAtomic removes its temp file when the rename fails, and throws the rename error', (t) => {
  const dir = tmp('fankeel-atomic-');
  const file = path.join(dir, 'x.json');
  fs.writeFileSync(file, 'old');
  const err = Object.assign(new Error('simulated failure'), { code: 'EACCES' });
  t.mock.method(fs, 'renameSync', () => { throw err; });
  assert.throws(() => registry.writeAtomic(file, 'new\n'), (e) => e === err);
  assert.deepEqual(fs.readdirSync(dir), ['x.json']);
  assert.equal(fs.readFileSync(file, 'utf8'), 'old');
});

// scripts/station.js's TODO write relies on the directory being there already,
// so creating it is each caller's call, not this function's.
test('writeAtomic does not create the directory', () => {
  const file = path.join(tmp('fankeel-atomic-'), 'missing', 'x.json');
  assert.throws(() => registry.writeAtomic(file, 'x'), { code: 'ENOENT' });
});

test('burnOf and clockOf are null for no record at all, and read their own field only', () => {
  assert.equal(registry.burnOf(null, 'survey'), null);
  assert.equal(registry.clockOf(undefined, 'survey'), null);
  assert.equal(registry.burnOf({ clock: { survey: [1, 5] } }, 'survey'), null);
  assert.equal(registry.clockOf({ burn: { survey: [1, 5] } }, 'survey'), null);
  assert.equal(registry.burnOf({ burn: { survey: [1, 5] } }, 'survey'), 4);
  assert.equal(registry.clockOf({ clock: { survey: [1, 5] } }, 'survey'), 4);
});

test('markInflight assigns the next free group per stage, stores one mark as a bare object and two as an array, and clearInflight removes one at a time', () => {
  const root = tmpRoot();
  seed(root, SID, { active: true, stage: 'build' });
  const g1 = registry.markInflight(root, SID, 'build', 'agent-1', 1);
  assert.equal(g1, 1);
  let data = registry.readSession(root, SID);
  assert.deepEqual(data.inflight, { stage: 'build', at: data.inflight.at, group: 1, agentId: 'agent-1', lap: 1 });
  assert.equal(Array.isArray(data.inflight), false, 'one mark stays a bare object');

  const g2 = registry.markInflight(root, SID, 'build', 'agent-2', 1);
  assert.equal(g2, 2, 'the next free group, not agent-1\'s');
  data = registry.readSession(root, SID);
  assert.equal(Array.isArray(data.inflight), true, 'a second concurrent mark promotes the field to a list');
  assert.equal(registry.inflights(data).length, 2);
  assert.deepEqual(registry.inflights(data).map((m) => m.agentId).sort(), ['agent-1', 'agent-2']);

  assert.equal(registry.clearInflight(root, SID, 'agent-1'), true);
  data = registry.readSession(root, SID);
  assert.equal(Array.isArray(data.inflight), false, 'one left collapses back to a bare object');
  assert.equal(data.inflight.agentId, 'agent-2');

  assert.equal(registry.clearInflight(root, SID, 'agent-2'), true);
  assert.equal(readEntryInflight(root, SID), undefined, 'the field is gone once none are left');
});

test('an explicit group is used as-is, and clearInflight with no agentId clears every mark (the shape every caller before this used)', () => {
  const root = tmpRoot();
  seed(root, SID, { active: true, stage: 'build' });
  assert.equal(registry.markInflight(root, SID, 'build', 'a', 1, 5), 5);
  assert.equal(registry.markInflight(root, SID, 'build', 'b', 1, 9), 9);
  assert.equal(registry.inflights(registry.readSession(root, SID)).length, 2);
  assert.equal(registry.clearInflight(root, SID), true);
  assert.equal(readEntryInflight(root, SID), undefined);
});

test('groups number per stage and lap through groupSeq: lap 1 starts at group 1 even with a mark already running at lap 2', () => {
  const root = tmpRoot();
  seed(root, SID, { active: true, stage: 'build' });
  registry.markInflight(root, SID, 'build', 'a', 2);
  assert.equal(registry.markInflight(root, SID, 'build', 'b', 1), 1, 'lap 1 has no marks yet, regardless of lap 2');
});

test('inflights reads a legacy single-object mark the same as a fresh one, and an absent field as empty', () => {
  assert.deepEqual(registry.inflights({ inflight: { stage: 'survey', at: 1, agentId: 'x' } }), [{ stage: 'survey', at: 1, agentId: 'x' }]);
  assert.deepEqual(registry.inflights({}), []);
  assert.deepEqual(registry.inflights(null), []);
});

function readEntryInflight(root, sessionId) {
  return registry.readSession(root, sessionId).inflight;
}
