'use strict';

// Routes: the stages a particular task will go through, in the order it will go
// through them. A fixed route made the progress indicator lie in both directions,
// so what matters here is that a route is either valid and honest about where it
// is, or refused.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const { normaliseRoute, positionIn, nextStage, FULL_ROUTE, NAMES, routeForClass, classForRoute } = require('../lib/stages.js');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');
const { answerGate } = require('./gate-answered.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const B = 'bbbbbbbb-1111-2222-3333-444444444444';

const root = () => tmp('fankeel-route-');

function run(dir, args) {
  answerGate(dir, args);
  const cfg = path.join(dir, 'cfg');
  try {
    return {
      // CLAUDE_CONFIG_DIR as well as --claude-dir: `task.js` measures --session
      // against the running sessions in that directory, and pointed at the real
      // one it would refuse every made-up id in this file.
      out: execFileSync(process.execPath, [SCRIPT, ...args, '--root', dir, '--claude-dir', cfg],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) }),
      code: 0,
    };
  } catch (e) {
    return { out: String(e.stdout || ''), code: e.status };
  }
}

const leadOf = (dir, id) => {
  try {
    const text = fs.readFileSync(path.join(dir, 'cfg', 'modes', id, 'fankeel.lead'), 'utf8');
    const out = {};
    for (const line of text.split('\n')) {
      const i = line.indexOf('=');
      if (i > 0) out[line.slice(0, i)] = line.slice(i + 1);
    }
    return out;
  } catch (e) {
    return null;
  }
};

test('audit is a stage, and land is still last in the full route', () => {
  assert.ok(NAMES.includes('audit'));
  assert.equal(FULL_ROUTE[FULL_ROUTE.length - 1], 'land');
  assert.equal(nextStage('land'), null);
});

test('a route is normalised, and anything that is not a route is refused', () => {
  assert.deepEqual(normaliseRoute(['build', 'verify']), ['build', 'verify']);
  assert.deepEqual(normaliseRoute(['BUILD', ' verify ']), ['build', 'verify']);

  assert.equal(normaliseRoute(['build', 'build']), null, 'no repeats');
  assert.equal(normaliseRoute(['land', 'build']), null, 'land last if at all');
  assert.equal(normaliseRoute(['refactor']), null, 'only stages this file knows');
  assert.equal(normaliseRoute([]), null);
  assert.equal(normaliseRoute('build,verify'), null, 'an array, not a string');
});

test('a route without land is fine — not every task ends by landing', () => {
  assert.deepEqual(normaliseRoute(['survey', 'audit']), ['survey', 'audit']);
});

test('position is along the route, not along the full seven', () => {
  assert.deepEqual(positionIn(['build', 'verify'], 'verify'), { step: 2, steps: 2 });
  assert.deepEqual(positionIn(['survey', 'audit', 'land'], 'audit'), { step: 2, steps: 3 });
  // The failure this replaces: two-stage work sitting at 2 of 6 forever.
  assert.deepEqual(positionIn(null, 'verify'), { step: 5, steps: 7 });
});

test('a stage off the route has no position rather than an invented one', () => {
  assert.equal(positionIn(['build', 'verify'], 'design'), null);
});

test('nextStage walks the route it was given', () => {
  assert.equal(nextStage('build', ['build', 'verify']), 'verify');
  assert.equal(nextStage('verify', ['build', 'verify']), null);
  assert.equal(nextStage('survey', ['survey', 'audit', 'land']), 'audit');
});

test('start takes a route and begins at its first stage, not at survey', () => {
  const dir = root();
  const { out, code } = run(dir, ['start', '--session', A, '--task', 'fix a typo', '--project', 'a.js', '--route', 'build,verify']);
  assert.equal(code, 0);
  assert.match(out, /started, at build/);
  assert.match(out, /route: build → verify/);

  const data = registry.readSession(dir, A);
  assert.deepEqual(data.route, ['build', 'verify']);
  assert.equal(data.stage, 'build');
});

test('start says which stages a short route skips, in canonical order', () => {
  const dir = root();
  const { out } = run(dir, ['start', '--session', A, '--task', 'fix a typo', '--project', 'a.js', '--route', 'build,verify']);
  assert.match(out, /skipping: survey, design, plan, audit, land — say which and why/);
});

test('start on the full seven-stage route prints no skipping line', () => {
  const dir = root();
  const { out } = run(dir, ['start', '--session', A, '--task', 'a feature', '--project', 'a.js']);
  assert.doesNotMatch(out, /skipping:/);
});

test('start without a route gets all seven', () => {
  const dir = root();
  run(dir, ['start', '--session', A, '--task', 'a feature', '--project', 'a.js']);
  assert.deepEqual(registry.readSession(dir, A).route, FULL_ROUTE);
  assert.equal(registry.readSession(dir, A).stage, 'survey');
});

test('start refuses a route that is not one', () => {
  const dir = root();
  const { out, code } = run(dir, ['start', '--session', A, '--task', 'x', '--project', 'a.js', '--route', 'build,refactor']);
  assert.equal(code, 1);
  assert.match(out, /--route must be stages from/);
  assert.equal(registry.readSession(dir, A), null);
});

test('a stage off the route is refused, and the entry does not move', () => {
  const dir = root();
  run(dir, ['start', '--session', A, '--task', 'x', '--project', 'a.js', '--route', 'build,verify']);
  const { out, code } = run(dir, ['stage', 'design', '--session', A]);
  assert.equal(code, 1);
  assert.match(out, /not on the route for this task: build → verify/);
  assert.equal(registry.readSession(dir, A).stage, 'build');
});

test('route re-routes, and refuses to strand the stage the task is in', () => {
  const dir = root();
  run(dir, ['start', '--session', A, '--task', 'x', '--project', 'a.js', '--route', 'build,verify']);
  run(dir, ['stage', 'verify', '--session', A]);

  const bad = run(dir, ['route', 'survey,design', '--session', A]);
  assert.equal(bad.code, 1);
  assert.match(bad.out, /which that route does not contain/);
  assert.deepEqual(registry.readSession(dir, A).route, ['build', 'verify']);

  const ok = run(dir, ['route', 'survey,build,verify,land', '--session', A]);
  assert.equal(ok.code, 0);
  assert.deepEqual(registry.readSession(dir, A).route, ['survey', 'build', 'verify', 'land']);
});

test('route says which stages the new route skips, and none for the full seven', () => {
  const dir = root();
  run(dir, ['start', '--session', A, '--task', 'x', '--project', 'a.js', '--route', 'build,verify']);

  const short = run(dir, ['route', 'build,land', '--session', A]);
  assert.equal(short.code, 0, short.out);
  assert.match(short.out, /skipping: survey, design, plan, verify, audit — say which and why/);

  const full = run(dir, ['route', FULL_ROUTE.join(','), '--session', A]);
  assert.equal(full.code, 0, full.out);
  assert.doesNotMatch(full.out, /skipping:/);
});

test('the lead file counts along the route, not along the full seven', () => {
  const dir = root();
  run(dir, ['start', '--session', A, '--task', 'fix a typo', '--project', 'a.js', '--route', 'build,verify']);

  const lead = leadOf(dir, A);
  assert.equal(lead.word, 'build');
  assert.equal(lead.step, '1');
  assert.equal(lead.steps, '2');
  assert.equal(lead.title, 'fix a typo');
  // `--project` names the repository, not a file touched. Nothing has been
  // edited yet at `start`, so `where` — read from `claims` — carries nothing.
  assert.equal(lead.where, undefined);
  // Nothing to say is said by saying nothing: an `others=0` would render as a
  // flag with a zero next to it, which is worse than no flag.
  assert.equal(lead.others, undefined);
});

// `where` is read from `claims`, not the declared project. A claim added
// mid-task has to reach the lead line through this file's own badge write the
// same way `hooks/inject.js` computes it — a constant here would still leave
// every other assertion green while the two writers silently disagreed.
test('the lead file carries a claim once one is held', () => {
  const dir = root();
  run(dir, ['start', '--session', A, '--task', 'fix a typo', '--project', 'Waypoint', '--route', 'build,verify']);
  registry.addClaim(dir, A, 'a.js');

  run(dir, ['stage', 'verify', '--session', A]);
  assert.equal(leadOf(dir, A).where, 'a.js');
});

test('standing down takes the lead file with the badge', () => {
  const dir = root();
  run(dir, ['start', '--session', A, '--task', 'x', '--project', 'a.js']);
  assert.ok(leadOf(dir, A));
  run(dir, ['down', '--session', A]);
  assert.equal(leadOf(dir, A), null);
});

test('adopt carries the route over', () => {
  const dir = root();
  const B = 'bbbbbbbb-1111-2222-3333-444444444444';
  run(dir, ['start', '--session', A, '--task', 'x', '--project', 'a.js', '--route', 'build,verify']);
  run(dir, ['adopt', A, '--session', B]);
  assert.deepEqual(registry.readSession(dir, B).route, ['build', 'verify']);
});

// The classification superpowers makes before its first question, with the
// stations named. It is not new machinery — a route was already a field — it is
// the decision that picks one, which was being made silently or not at all.
test('the three classes are routes, not a separate mechanism', () => {
  const { CLASSES, routeForClass } = require('../lib/stages.js');
  assert.deepEqual(Object.keys(CLASSES), ['spike', 'bounded', 'architectural']);
  assert.deepEqual(routeForClass('spike'), ['survey', 'build']);
  assert.deepEqual(routeForClass('bounded'), ['survey', 'design', 'build', 'verify', 'land']);
  assert.deepEqual(routeForClass('architectural'), FULL_ROUTE);
  // Every preset must survive the same validation a typed route does.
  for (const name of Object.keys(CLASSES)) {
    assert.deepEqual(normaliseRoute(routeForClass(name)), routeForClass(name), name);
  }
});

test('an unknown class is refused rather than defaulting to the long route', () => {
  const { routeForClass } = require('../lib/stages.js');
  assert.equal(routeForClass('medium'), null);
  assert.equal(routeForClass(''), null);
  assert.equal(routeForClass(undefined), null);
});

test('every class says what it means, because the word alone does not', () => {
  const { CLASSES } = require('../lib/stages.js');
  for (const name of Object.keys(CLASSES)) {
    assert.ok(CLASSES[name].means.length > 30, name + ' has no explanation');
  }
});

// `CLASSES` is the source and three markdown tables are hand-copied from it.
// That edge goes stale silently: the tables read as current long after the code
// moved, and a session picking a class believes them. It has happened once
// already — `docs/pipeline.md`'s hand-copied blocks still showed the old `build`
// rules until an audit's pair readers found them.
//
// Copies rather than one page the other two link, because each is read alone:
// `/fankeel-survey`'s own description offers classification as an entry point,
// so a table it has to go elsewhere for is a step it can skip. Duplication is
// the right answer here and a check is what makes it safe.
//
// The three files are listed rather than found, for the reason
// `scripts/version.js` gives for `MANIFESTS`: a fourth copy is a decision
// somebody makes, not a directory entry.
const CLASS_TABLES = [
  'docs/02-architecture/pipeline.md',
  'skills/fankeel/SKILL.md',
  'skills/fankeel-survey/SKILL.md',
];

test('the three copied class tables still say what CLASSES says', () => {
  const { CLASSES } = require('../lib/stages.js');
  // `architectural` writes its route as prose, so the prose is checked too.
  assert.equal(FULL_ROUTE.length, 7, '"all seven" names a route of seven');
  for (const rel of CLASS_TABLES) {
    const text = fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
    for (const name of Object.keys(CLASSES)) {
      const route = name === 'architectural'
        ? 'all seven'
        : '`' + CLASSES[name].route.join(',') + '`';
      // The table drops the sentence's full stop; nothing else differs.
      const row = '| `' + name + '` | ' + route + ' | '
        + CLASSES[name].means.replace(/\.$/, '') + ' |';
      assert.ok(text.includes(row), rel + ' does not carry: ' + row);
    }
  }
});

test('a class picks the route and is recorded on the entry', () => {
  const dir = root();
  const r = run(dir, ['start', '--session', A, '--task', 'probe the ramp', '--project', 'lib', '--class', 'spike']);
  assert.equal(r.code, 0, r.out);
  const data = registry.readSession(dir, A);
  assert.deepEqual(data.route, ['survey', 'build']);
  assert.equal(data.class, 'spike');
  assert.match(r.out, /spike/);
});

test('a class said at start is a floor the route cannot drop below', () => {
  const dir = root();
  let r = run(dir, ['start', '--session', A, '--task', 'probe the ramp', '--project', 'lib', '--class', 'architectural']);
  assert.equal(r.code, 0, r.out);
  assert.equal(registry.readSession(dir, A).floor, 'architectural');
  r = run(dir, ['route', 'survey,design,build,verify,land', '--session', A]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /floor/);
  assert.match(r.out, /plan, audit/);
  assert.equal(registry.readSession(dir, A).route.length, 7);
  r = run(dir, ['route', 'survey,design,plan,build,verify,audit,land', '--session', A]);
  assert.equal(r.code, 0, r.out);
});

test('a route or a profile default at start sets no floor', () => {
  const dir = root();
  const r = run(dir, ['start', '--session', A, '--task', 'probe the ramp', '--project', 'lib', '--route', 'survey,design,plan,build,verify,audit,land']);
  assert.equal(r.code, 0, r.out);
  assert.equal(registry.readSession(dir, A).floor, undefined);
  assert.equal(run(dir, ['route', 'survey,build', '--session', A]).code, 0);
});

test('a class and an explicit route together are refused, not silently ranked', () => {
  const dir = root();
  const r = run(dir, ['start', '--session', A, '--task', 't', '--project', 'lib',
    '--class', 'spike', '--route', 'survey,design,build']);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /--class or --route, not both/);
});

test('an unknown class lists the three rather than guessing', () => {
  const dir = root();
  const r = run(dir, ['start', '--session', A, '--task', 't', '--project', 'lib', '--class', 'medium']);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /spike/);
  assert.match(r.out, /bounded/);
  assert.match(r.out, /architectural/);
});

test('neither given still works, and still records no class', () => {
  const dir = root();
  const r = run(dir, ['start', '--session', A, '--task', 't', '--project', 'lib']);
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(registry.readSession(dir, A).route, FULL_ROUTE);
  assert.equal(registry.readSession(dir, A).class, undefined);
});

// `survey,build` is spike's route. Leaving `class: bounded` on a record whose
// route has become spike's puts a sentence in front of the model every turn
// describing a design stage the route no longer contains.
// Widening rather than narrowing: `bounded` down to `spike` is exactly the
// floor test above forbids, so this proves the recompute the other direction,
// where the floor has nothing to say.
test('re-routing recomputes the class rather than leaving the old one', () => {
  const dir = root();
  run(dir, ['start', '--session', A, '--task', 'x', '--class', 'spike']);
  run(dir, ['route', 'survey,design,build,verify,land', '--session', A]);
  assert.equal(registry.readSession(dir, A).class, 'bounded');
});

// A route nobody presets has no class. The alternative is a record naming a
// class whose route it does not have, which is this defect one step sideways.
test('a route matching no class leaves the record with none', () => {
  const dir = root();
  run(dir, ['start', '--session', A, '--task', 'x', '--class', 'bounded']);
  // Superset of bounded's own route — the floor allows it — but with `audit`
  // added and no `plan`, it matches no preset.
  run(dir, ['route', 'survey,design,build,verify,audit,land', '--session', A]);
  assert.equal('class' in registry.readSession(dir, A), false);
});

test('classForRoute is the inverse of routeForClass for all three', () => {
  for (const name of ['spike', 'bounded', 'architectural']) {
    assert.equal(classForRoute(routeForClass(name)), name);
  }
  assert.equal(classForRoute(['survey', 'build', 'audit']), null);
  assert.equal(classForRoute('not a route'), null);
});

// The class is the name of the route, and the route is being carried over.
// Copied rather than derived, it could name a route the record does not have.
test('adopt carries the class, because it carries the route', () => {
  const dir = root();
  run(dir, ['start', '--session', B, '--task', 'theirs', '--class', 'spike']);
  run(dir, ['adopt', B, '--session', A]);
  assert.equal(registry.readSession(dir, A).class, 'spike');
});
