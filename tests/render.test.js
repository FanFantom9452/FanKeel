'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { BLOCK_CAP, bytesAtReference, TASK_BYTES, INPUT_WARN_TOKENS, endOfRoute, render, renderInit, SCRIPTS, PLUGIN_ROOT, PLUGIN_MARK, planDir } = require('../lib/render.js');
const tmp = require('./tmp.js');
const { ALWAYS, NAMES, byName, rulesFor, TOKENS, SCRIPT_TOKENS, nextStage, templateFor } = require('../lib/stages.js');

// The rendered block substitutes the next stage on the route, so a comparison
// against the rules has to substitute it the same way. Going through `nextStage`
// rather than a literal is what stops the two from drifting apart.
const sub = (stage, route) => rulesFor(stage, Object.assign(
  { next: nextStage(stage, route) || 'standing the task down', planDir: 'docs/plans' }, SCRIPTS));

const NOW = Date.parse('2026-08-21T12:00:00.000Z');
const ago = (ms) => new Date(NOW - ms).toISOString();

// `class` and `route` are in the default because every real task carries both:
// `task.js start --class` writes them, and `lib/render.js` turns the class into
// a 95-character means sentence on every prompt. Without them this fixture
// measured 95 characters less than anything a session produces, so the cap below
// — the one thing sizing the block — was passing on an entry that does not exist
// while `survey` sat 77 over it in real use. `architectural` and the seven-stage
// route because a cap measures the worst real case or it measures nothing.
const entry = (sessionId, over) => ({
  sessionId,
  data: Object.assign({
    task: 'rework the colour ramp',
    claims: ['statusline.ps1', 'statusline.sh'],
    stage: 'implement',
    class: 'architectural',
    route: ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'],
    active: true,
    started: ago(2 * 3600e3),
    updated: ago(60e3),
  }, over),
});

// The also-in-progress entries and the stage rules share the "  - " prefix, so a
// bare filter over the whole output counts both. Slice the block by its heading.
function blockAfter(out, heading) {
  const lines = out.split('\n');
  const start = lines.indexOf(heading);
  if (start === -1) return [];
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((l) => !l.startsWith('  - '));
  return end === -1 ? rest : rest.slice(0, end);
}

const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const THEIRS = 'bbbbbbbb-0000-4000-8000-000000000002';
const THIRD = 'cccccccc-0000-4000-8000-000000000003';

test('the header names the task and its stage', () => {
  const out = render({ mine: entry(MINE), others: [], now: NOW });
  assert.match(out, /^FANKEEL ACTIVE — rework the colour ramp @ implement$/m);
});

test('the files this task has touched are listed under the header', () => {
  const out = render({ mine: entry(MINE), others: [], now: NOW });
  assert.match(out, /^touched: statusline\.ps1, statusline\.sh$/m);
});

test('with no other sessions there is no also-in-progress block', () => {
  const out = render({ mine: entry(MINE), others: [], now: NOW });
  assert.equal(out.includes('also in progress'), false);
});

test('a task that has touched nothing yet omits the line rather than rendering an empty one', () => {
  const out = render({ mine: entry(MINE, { claims: [] }), others: [], now: NOW });
  assert.equal(out.includes('touched:'), false);
  assert.equal(out.includes('undefined'), false);
});

test('a record with no claims at all does not render undefined', () => {
  const out = render({ mine: entry(MINE, { claims: undefined }), others: [], now: NOW });
  assert.equal(out.includes('undefined'), false);
});

test('the project is named above the files it holds', () => {
  const out = render({
    mine: entry(MINE, { project: 'LevelMark', claims: ['web/src/Card.jsx'] }),
    others: [], now: NOW,
  });
  const lines = out.split('\n');
  assert.ok(lines.includes('project: LevelMark'), 'no project line');
  assert.ok(lines.indexOf('project: LevelMark') < lines.indexOf('touched: web/src/Card.jsx'),
    'the files were named before the repository holding them');
});

test('a task with no project and nothing touched renders no project line', () => {
  const out = render({ mine: entry(MINE, { claims: [] }), others: [], now: NOW });
  assert.equal(out.includes('project:'), false);
  assert.equal(out.includes('undefined'), false);
});

// `projectOf` reads `project` and nothing else. It could have guessed one from the
// first segment of the first claim and deliberately does not: the spec's guess is
// only sound when the segment names a real directory under the root, and a pure
// function of the record cannot check that. The one place the check already exists
// is `projectRootsFor`, so the derivation lives there and the injected line stays
// silent rather than putting an unchecked directory name on screen.
test('a record written before the split lists its files and names no project', () => {
  const out = render({
    mine: entry(MINE, { claims: undefined, scope: ['web/src', 'api'] }),
    others: [], now: NOW,
  });
  assert.match(out, /^touched: web\/src, api$/m);
  assert.equal(out.includes('project:'), false);
});

test('a disjoint other session is listed without an overlap marker', () => {
  const others = [entry(THEIRS, { task: 'rewrite the installer', stage: 'design', claims: ['install.ps1'] })];
  const out = render({ mine: entry(MINE), others, now: NOW });
  assert.match(out, /^also in progress:$/m);
  assert.match(out, /^ {2}- rewrite the installer @ design {2}\(touched: install\.ps1\)$/m);
  assert.equal(out.includes('overlaps'), false);
});

test('an overlapping other session is marked and names the shared paths', () => {
  const others = [entry(THEIRS, { task: 'retune the 5h ramp', claims: ['statusline.ps1'] })];
  const out = render({ mine: entry(MINE), others, now: NOW });
  assert.match(out, /<< overlaps: statusline\.ps1 — /m);
});

// The CLASH instruction rides on the overlaps marker, the one text read every
// turn, so it costs nothing without an overlap (verify 2026-11-04: it had lived
// only in docs/90-agent/reference/registry.md).
test('an overlapping session line tells the model to ask the user before editing again', () => {
  const others = [entry(THEIRS, { task: 'retune the 5h ramp', claims: ['statusline.ps1'] })];
  const line = render({ mine: entry(MINE), others, now: NOW }).split('\n').find((l) => l.includes('retune'));
  assert.match(line, /<< overlaps: statusline\.ps1 — tell the user before editing these again, name this task, let them decide$/);
});

test('a stale disjoint session carries its age and no marker', () => {
  const others = [entry(THEIRS, { task: 'triage', stage: 'investigate', claims: ['README.md'], updated: ago(14 * 3600e3) })];
  const out = render({ mine: entry(MINE), others, now: NOW });
  assert.match(out, /\(last seen 14h ago\)$/m);
  assert.equal(out.includes('overlaps'), false);
});

test('a stale overlapping session carries both the age and the marker', () => {
  const others = [entry(THEIRS, { task: 'triage', claims: ['statusline.sh'], updated: ago(19 * 24 * 3600e3) })];
  const out = render({ mine: entry(MINE), others, now: NOW });
  const line = out.split('\n').find((l) => l.includes('triage'));
  assert.match(line, /\(last seen 19d ago\)/);
  assert.match(line, /<< overlaps: statusline\.sh/);
});

test('two other sessions render one line each, in the order given', () => {
  const others = [
    entry(THEIRS, { task: 'first', claims: ['a.ts'] }),
    entry(THIRD, { task: 'second', claims: ['b.ts'] }),
  ];
  const out = render({ mine: entry(MINE), others, now: NOW });
  const lines = blockAfter(out, 'also in progress:');
  assert.equal(lines.length, 2);
  assert.ok(lines[0].includes('first'));
  assert.ok(lines[1].includes('second'));
});

test('a neighbour that took part of my work says so on its line, and a third session does not see it', () => {
  const others = [entry(THEIRS, { task: 'second half', claims: ['a.ts'], takes: [{ from: MINE, part: '寫 agent' }] })];
  const line = (me) => blockAfter(render({ mine: entry(me), others, now: NOW }), 'also in progress:')[0];
  assert.match(line(MINE), /\(took over from you: 寫 agent\)$/);
  assert.equal(line(THIRD).includes('took over'), false);
});

// 2026-11-29 patrol §3: the header's user data has caps of its own. The task
// name is cut to TASK_BYTES; neighbours stop at NEIGHBOUR_MAX lines plus one
// `+N more` line, and an overlapping neighbour is always shown, because its
// line carries the CLASH warning (docs/90-agent/judgements/2026-11-29-inject-cap.md:206).
const NEIGHBOUR = (i) => 'dddddddd-0000-4000-8000-00000000000' + i;

test('a task name past TASK_BYTES is cut to it, ending in an ellipsis, in the header and on a neighbour line', () => {
  const long = '盤點'.repeat(40);
  const out = render({ mine: entry(MINE, { task: long }), others: [entry(THEIRS, { task: long, claims: ['x.ts'] })], now: NOW });
  const shown = /^FANKEEL ACTIVE — (.*) @ implement$/m.exec(out)[1];
  assert.ok(Buffer.byteLength(shown, 'utf8') <= TASK_BYTES && Buffer.byteLength(shown, 'utf8') > TASK_BYTES - 3, shown);
  assert.ok(shown.endsWith('…'), shown);
  assert.ok(blockAfter(out, 'also in progress:')[0].startsWith('  - ' + shown + ' @ '));
});

test('a task name of exactly TASK_BYTES bytes is left whole', () => {
  const exact = 'a'.repeat(TASK_BYTES);
  assert.match(render({ mine: entry(MINE, { task: exact }), others: [], now: NOW }), new RegExp('^FANKEEL ACTIVE — ' + exact + ' @ implement$', 'm'));
});

test('neighbours stop at NEIGHBOUR_MAX lines plus a +N more line, in the order given', () => {
  const { NEIGHBOUR_MAX } = require('../lib/render.js');
  const others = Array.from({ length: NEIGHBOUR_MAX + 2 }, (_, i) => entry(NEIGHBOUR(i), { task: 'neighbour ' + i, claims: ['n' + i + '.ts'] }));
  const lines = blockAfter(render({ mine: entry(MINE), others, now: NOW }), 'also in progress:');
  assert.equal(lines.length, NEIGHBOUR_MAX + 1);
  assert.ok(lines[0].includes('neighbour 0'));
  assert.equal(lines[NEIGHBOUR_MAX], '  - +2 more');
});

test('an overlapping neighbour past NEIGHBOUR_MAX is still shown, with its warning', () => {
  const { NEIGHBOUR_MAX } = require('../lib/render.js');
  const others = Array.from({ length: NEIGHBOUR_MAX + 1 }, (_, i) => entry(NEIGHBOUR(i), { task: 'neighbour ' + i, claims: ['n' + i + '.ts'] }));
  others.push(entry(THEIRS, { task: 'retune the 5h ramp', claims: ['statusline.ps1'] }));
  const lines = blockAfter(render({ mine: entry(MINE), others, now: NOW }), 'also in progress:');
  assert.ok(lines.some((l) => l.includes('retune the 5h ramp') && l.includes('<< overlaps: statusline.ps1')), lines.join('\n'));
  assert.equal(lines.length, NEIGHBOUR_MAX + 2);
  assert.equal(lines[lines.length - 1], '  - +1 more');
});

test('with NEIGHBOUR_MAX neighbours or fewer there is no +N more line', () => {
  const { NEIGHBOUR_MAX } = require('../lib/render.js');
  const others = Array.from({ length: NEIGHBOUR_MAX }, (_, i) => entry(NEIGHBOUR(i), { task: 'neighbour ' + i, claims: ['n' + i + '.ts'] }));
  const lines = blockAfter(render({ mine: entry(MINE), others, now: NOW }), 'also in progress:');
  assert.equal(lines.length, NEIGHBOUR_MAX);
  assert.equal(lines.some((l) => /\+\d+ more$/.test(l)), false);
});

// 2026-11-29 patrol §6 (group E): a Bash command past about 8,000 characters
// fails before fanout.js runs, so a long fan-out goes in parts with `add`.
test('with dispatch.workflow on, the stage-agent and judge briefs say to send items past PART_MAX in parts', () => {
  const { renderBrief } = require('../lib/render.js');
  const { PART_MAX } = require('../lib/workflow-fanout.js');
  const { KEYS } = require('../lib/profile.js');
  const values = Object.assign(Object.fromEntries(Object.entries(KEYS).map(([k, v]) => [k, v.builtin])), { 'stage.agents': ['survey'], 'dispatch.workflow': true });
  const root = tmp('fankeel-render-parts-');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  const at = (stage) => entry(MINE, { stage, started: '2026-09-19T09:30:12.345Z' });
  // group E's sentence, word for word (its plan's `partsRule`), so all five places read alike.
  const partsRule = (n) => 'Past ' + n + ' characters of items, a Bash command is cut before fanout.js reads it:'
    + ' send them in parts, `fanout.js add --session <id> --stage <stage> --items -` once per part,'
    + ' then the same `write` with `--pending` in place of `--items -`.';
  const brain = renderBrief({ mine: at('survey'), agentType: 'fankeel:fankeel-brain', root, profile: { values } });
  assert.ok(brain.includes('  - ' + partsRule(PART_MAX)), brain);
  const judge = renderBrief({ mine: at('design'), agentType: 'fankeel:fankeel-judge', root, profile: { values } });
  assert.ok(judge.includes('  - ' + partsRule(PART_MAX)), judge);
});

test('a missing stage renders as ? rather than throwing', () => {
  const others = [entry(THEIRS, { task: 'nameless', stage: undefined, claims: ['a.ts'] })];
  const out = render({ mine: entry(MINE, { stage: undefined }), others, now: NOW });
  assert.match(out, /^FANKEEL ACTIVE — rework the colour ramp @ \?$/m);
  assert.match(out, /^ {2}- nameless @ \? {2}\(touched: a\.ts\)$/m);
});

test('a missing task name renders as untitled', () => {
  const out = render({ mine: entry(MINE, { task: undefined }), others: [], now: NOW });
  assert.match(out, /^FANKEEL ACTIVE — untitled @ implement$/m);
});

test('an other session that has touched nothing is listed without the clause', () => {
  const others = [entry(THEIRS, { task: 'nothing yet', claims: [] })];
  const out = render({ mine: entry(MINE), others, now: NOW });
  assert.match(out, /^ {2}- nothing yet @ implement$/m);
});

test('every render ends with the rules for the stage it is in', () => {
  for (const others of [[], [entry(THEIRS, { claims: ['statusline.ps1'] })]]) {
    const out = render({ mine: entry(MINE, { stage: 'build' }), others, now: NOW });
    assert.match(out, /^stage rules:$/m);
    for (const rule of sub('build')) assert.ok(out.includes('  - ' + rule), rule);
  }
});

test('the rules sent are this stage’s, not another stage’s', () => {
  const out = render({ mine: entry(MINE, { stage: 'survey' }), others: [], now: NOW });
  for (const rule of sub('survey')) assert.ok(out.includes(rule), rule);
  // land's own rules only. The always-on three belong to every stage, so
  // comparing the whole list would assert they are absent from the stage that
  // must carry them.
  for (const rule of byName('land').rules) assert.equal(out.includes(rule), false, rule);
});

test('the survey rule names a runnable path, not a placeholder', () => {
  const out = render({ mine: entry(MINE, { stage: 'survey' }), others: [], now: NOW });
  assert.equal(out.includes(TOKENS.survey), false, 'the token survived into the output');
  assert.match(out, /node .*survey\.js/);
  // The rule names the script the way every SKILL.md does, and the block resolves
  // the notation one line above the rules using it — so the command is still
  // pasteable without going and reading a document to find out what `<plugin>` is.
  assert.ok(out.includes('node ' + PLUGIN_MARK + '/scripts/survey.js'), 'the rule does not name the script');
  assert.ok(out.split('\n').includes(PLUGIN_MARK + ' = ' + PLUGIN_ROOT), 'the block never says what <plugin> is');
  assert.ok(require('node:fs').existsSync(path.join(PLUGIN_ROOT, 'scripts', 'survey.js')), 'scripts/survey.js does not exist');
});

test('the plugin root is stated once per injection, and not at all when no rule needs it', () => {
  for (const stage of NAMES) {
    const out = render({ mine: entry(MINE, { stage }), others: [], now: NOW });
    const stated = out.split('\n').filter((l) => l === PLUGIN_MARK + ' = ' + PLUGIN_ROOT).length;
    const names = out.includes(PLUGIN_MARK + '/scripts/');
    assert.equal(stated, names ? 1 : 0, stage + ' states the root ' + stated + ' times');
  }
});

test('the land rule names a runnable todo-check path, not a placeholder', () => {
  const out = render({ mine: entry(MINE, { stage: 'land' }), others: [], now: NOW });
  assert.equal(out.includes(TOKENS.todoCheck), false, 'the token survived into the output');
  assert.match(out, /node .*todo-check\.js/);
  assert.ok(require('node:fs').existsSync(path.join(PLUGIN_ROOT, 'scripts', 'todo-check.js')), 'scripts/todo-check.js does not exist');
});

test('the land rule has each closed TODO entry named by its title', () => {
  const out = render({ mine: entry(MINE, { stage: 'land' }), others: [], now: NOW });
  assert.ok(out.includes('naming each by its title'), 'land block lost the title-naming clause');
});

test('every script token has a script, and no token survives a render', () => {
  // A token added to stages.js without a script added to render.js would
  // otherwise ship as literal `{{...}}` in the injected text. A render-time
  // token has no script by construction, so the second loop is what covers it:
  // whatever the kind, nothing reaches the block unsubstituted.
  for (const key of Object.keys(SCRIPT_TOKENS)) {
    assert.ok(SCRIPTS[key], 'no script supplied for token ' + key);
  }
  for (const stage of NAMES) {
    const out = render({ mine: entry(MINE, { stage }), others: [], now: NOW });
    assert.equal(out.includes('{{'), false, stage + ' shipped an unsubstituted token');
  }
});

test('option one names the stage the route actually goes to next, as the literal label', () => {
  const out = render({ mine: entry(MINE, { stage: 'build' }), others: [], now: NOW });
  assert.match(out, /Option one is the approval: `Go to Verify` or `Wrap up — 收工`; mark it/);
});

test('where the route ends, option one is the wrap-up', () => {
  const out = render({ mine: entry(MINE, { stage: 'land' }), others: [], now: NOW });
  assert.match(out, /Option one is the approval: `Wrap up — 收工`; mark it/);
});

// Option two had no legal content the moment a stage was actually finished. The
// rule named one thing it must be and one thing it must not, and a session with
// nothing open could satisfy neither: the only material left was work not yet
// done, which is the half that is banned. Observed as a gate asked three and four
// times over one stage, each round offering to read wider — the failure the ban
// was written to stop, produced by the ban having no alternative. `or none` is
// that alternative, and it is what makes the ban keepable rather than a state the
// writer has to break to leave.
test('option two has a legal content when nothing is open', () => {
  const out = render({ mine: entry(MINE, { stage: 'build' }), others: [], now: NOW });
  assert.match(out, /Option two names the open decision, or none — never unfinished work\./);
});

test('a short route gets its own next stage, not the full route’s', () => {
  const out = render({
    mine: entry(MINE, { stage: 'survey', route: ['survey', 'build'] }),
    others: [],
    now: NOW,
  });
  assert.match(out, /Option one is the approval: `Go to Build` or /);
});

test('the docs quote the injected rules verbatim, in both blocks', () => {
  // The claim rotted once already in two places and nothing went red;
  // tests/docs-audit.test.js:262 records that and pins its own claim this same
  // way. docs/pipeline.md shows the injected block twice on purpose — once for
  // hooks/inject.js and once for hooks/resume.js, which restates it — so two
  // copies is the correct count and one is a page half updated.
  const page = require('node:fs').readFileSync(
    require('node:path').join(__dirname, '..', 'docs', '02-architecture', 'pipeline.md'), 'utf8');
  // Those blocks are a task at `build`, so compare against what `build` gets.
  const shown = rulesFor('build', { next: 'verify' }).slice(0, ALWAYS.length);
  for (const rule of shown) {
    const copies = page.split('  - ' + rule).length - 1;
    assert.equal(copies, 2, 'docs/pipeline.md carries ' + copies + ' copies of: ' + rule.slice(0, 48));
  }
});

// The `### build` section says which parts of the diagram below it are the path
// with a plan, and for a while it named only the two setup steps. The loop's own
// group gate and group dispatch are plan-only too — `groups` is computed from a
// plan's `**Files:**` and `**Interfaces:**` blocks and a design's file table has
// neither — so a diagram marking the setup and not the loop left a `bounded`
// route with no path through it, two paragraphs under a sentence saying its rows
// run in order. The prose carries the marking for every node, which is why this
// asserts on the prose rather than on the mermaid labels.
test('the build section marks the loop grouping as plan-only, not just the setup', () => {
  const page = require('node:fs').readFileSync(
    require('node:path').join(__dirname, '..', 'docs', '02-architecture', 'pipeline.md'), 'utf8');
  const section = /\n### build\n[\s\S]*?\n```mermaid/.exec(page);
  assert.ok(section, 'the build section is not where this test looks for it');
  // Every pattern tolerates the wrap: the page is hard-wrapped at 80 columns, so
  // any phrase can arrive with a newline anywhere a space is written here.
  assert.match(section[0], /Those\s+rows\s+run\s+in\s+order/,
    'the build section does not say a no-plan route runs its rows in order');
  assert.match(section[0], /the\s+path\s+with\s+a\s+plan,\s+and\s+so\s+is/,
    'the plan-only marking stops at the setup steps and never reaches the loop');
  // The lead-in above pins only that the sentence continues. These pin what it
  // continues INTO: a reader has to be able to tell which nodes of the flowchart
  // are plan-only, and a sentence that gestures at the loop without naming them
  // leaves the same diagram unreadable on a bounded route.
  for (const [pattern, node] of [
    [/gate\s+asking\s+what/, 'the group gate'],
    [/every\s+task\s+it\s+lists\s+out\s+in\s+one/, 'the group dispatch'],
    [/`ledger\s+complete`/, 'the ledger completion'],
    // The commit node names neither a ledger nor a group, which is how it stayed
    // off this list, and it is plan-only twice over: it stages a task's *declared*
    // paths, which come from a plan's `**Files:**` block, and it holds the parent
    // apart from a dispatched implementer, which a no-plan row never has.
    [/implementer/, 'the commit node'],
  ]) {
    assert.match(section[0], pattern,
      'the plan-only marking does not name ' + node + ', so that node still reads as available with no plan');
  }
});

// The `### build` section draws two diagrams. The paragraph the test above reads
// scopes itself to the nodes under the setup steps, which is the first one; the
// second — what happens when something blocks the loop — has a `ledger ruling`
// node of its own, under a lead-in saying a running *plan* does not wait on a
// person. A no-plan route has no ledger to rule into, and the marking in the
// first paragraph stops at the first mermaid block, so nothing could reach here.
test('the blocking half of build marks its ledger ruling as plan-only', () => {
  const page = require('node:fs').readFileSync(
    require('node:path').join(__dirname, '..', 'docs', '02-architecture', 'pipeline.md'), 'utf8');
  const half = /A running plan does not wait on a person[\s\S]*?\n### verify/.exec(page);
  assert.ok(half, 'the blocking half of build is not where this test looks for it');
  assert.match(half[0], /is\s+the\s+plan\s+path\s+like\s+every\s+other\s+ledger/,
    'the blocking half never says its ledger ruling is the plan path');
  assert.match(half[0], /in\s+the\s+response\s+and\s+then\s+the\s+commit\s+message/,
    'the ruling is marked plan-only without saying where a no-plan one goes instead');
});

// The page above quotes the rules, so it cannot be wrong about how many there
// are. The fankeel skill counts them instead, and a count like that has rotted
// once already: two pages said "three" for six days after ALWAYS grew a fourth
// rule, and nothing went red. The word comes from ALWAYS.length rather than being
// written here, so the next rule added fails this until the prose catches up —
// the shape tests/docs-audit.test.js:267 settled on for the same kind of claim.
test('the page that counts the always-on rules counts as many as there are', () => {
  const page = require('node:fs').readFileSync(
    require('node:path').join(__dirname, '..', 'skills', 'fankeel', 'SKILL.md'), 'utf8');
  const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
  const word = WORDS[ALWAYS.length];

  assert.match(page, new RegExp('The ' + word + ' always-on rules'));
});

// The guide page concepts.md shows `build`'s report shape as an example, and
// it had been missing the ledger line since before the change that added it.
// Nothing read that page, which is why a shape shown to every new reader
// could differ from the one every build stage is actually given.
test('concepts.md shows the build template as build actually ships it', () => {
  const readme = require('node:fs').readFileSync(
    require('node:path').join(__dirname, '..', 'docs', '01-guide', 'concepts.md'), 'utf8');
  const template = byName('build').template;
  assert.ok(readme.includes(template),
    'concepts.md does not carry build\'s template verbatim; it ships as:\n' + template);
});

test('an unsubstituted rulesFor still returns the token, so callers cannot forget silently', () => {
  assert.ok(byName('survey').rules.some((r) => r.includes(TOKENS.survey)));
  assert.ok(rulesFor('survey').some((r) => r.includes(TOKENS.survey)));
  assert.ok(rulesFor('land').some((r) => r.includes(TOKENS.todoCheck)));
});

test('an unknown stage still gets the always-on rules', () => {
  const out = render({ mine: entry(MINE, { stage: 'nonsense' }), others: [], now: NOW });
  // Not the raw ALWAYS strings: an unknown stage still has its render-time
  // token substituted, the same as any other, so the comparison has to go
  // through the same substitution `sub` applies everywhere else.
  for (const rule of endOfRoute(sub('nonsense'))) assert.ok(out.includes(rule), rule);
});

test('next is rendered as one line when set', () => {
  const out = render({ mine: entry(MINE, { next: 'wire the badge into TokenBar' }), others: [], now: NOW });
  assert.match(out, /^next: wire the badge into TokenBar$/m);
});

test('next is absent rather than empty when unset', () => {
  const out = render({ mine: entry(MINE), others: [], now: NOW });
  assert.equal(out.includes('next:'), false);
});

test('notes render as a so-far block', () => {
  const notes = ['ANSI 256 has no true mid green', 'decided 12h for stale, not 24h'];
  const out = render({ mine: entry(MINE, { notes }), others: [], now: NOW });
  assert.match(out, /^so far:$/m);
  for (const n of notes) assert.ok(out.includes('  - ' + n), n);
});

test('an empty notes list produces no so-far block', () => {
  const out = render({ mine: entry(MINE, { notes: [] }), others: [], now: NOW });
  assert.equal(out.includes('so far:'), false);
});

test('the render never carries more than the capped number of notes', () => {
  const notes = Array.from({ length: 20 }, (_, i) => 'note ' + i);
  const out = render({ mine: entry(MINE, { notes }), others: [], now: NOW });
  const shown = out.split('\n').filter((l) => /^ {2}- note \d+$/.test(l));
  assert.equal(shown.length, 5);
  assert.ok(shown[shown.length - 1].includes('note 19'), 'the newest note was evicted');
});

test('malformed notes are dropped rather than rendered', () => {
  const out = render({ mine: entry(MINE, { notes: ['real', null, 42, '  '] }), others: [], now: NOW });
  assert.match(out, /^ {2}- real$/m);
  assert.equal(out.includes('undefined'), false);
  assert.equal(out.includes('null'), false);
  assert.equal(out.includes('42'), false);
});

test('notes is not an array does not throw', () => {
  const out = render({ mine: entry(MINE, { notes: 'oops' }), others: [], now: NOW });
  assert.equal(out.includes('so far:'), false);
});

// A style used to be restated here as a digest, because a skill could set one
// and there was a gap before it took effect. With that skill gone a style is
// only ever picked in /config, which puts it in the system prompt on every
// request — restating it per turn would be paying twice for the same words.
test('a style is never restated in the injected block', () => {
  const out = render({ mine: entry(MINE, { style: 'terse' }), others: [], now: NOW });
  assert.equal(out.includes('voice ('), false);
  assert.equal(out.includes('undefined'), false);
});

// Shared with tests/resume.test.js, which sizes renderResume() against the
// same reference root — see tests/reference-size.js for why the two used to
// be a copy of each other and no longer are.
const { REFERENCE_ROOT, sizeAtReference } = require('./reference-size.js');

test('the whole injection stays a readable size with everything populated', (t) => {
  // The worst case on purpose, and found rather than named: every stage, both
  // memory fields full, a second session to report.
  // Naming `land` as the longest is what this used to do, and it stopped being
  // true the moment the output templates arrived.
  //
  // The number is not a budget. Input is cheap and output is not, so a longer
  // preamble that buys a shorter answer is the trade this whole file is making
  // on purpose. What the number guards is that the block still gets read to the
  // end — past a point a preamble is skimmed, and skimmed rules are no rules.
  // The transcript is part of the worst case and was missing from it. A session
  // that has compacted gets a `context:` line the others do not, and it is the
  // longest single line the block can carry — the counts, the advice, and the id
  // every `task.js` call needs. Measured without it, this test was sizing every
  // block except the one that is actually biggest, and the margin it reported
  // was 64 characters wider than the real one.
  // Per run: a fixed name was one every concurrent copy of the suite shared, and one unlinked it under another.
  const heavy = path.join(tmp('render-cap-'), 'cap.jsonl');
  fs.writeFileSync(heavy,
    '{"type":"assistant","message":{"usage":{"input_tokens":2,'
    + '"cache_creation_input_tokens":2362,"cache_read_input_tokens":650000,"output_tokens":275}}}\n'
    + '{"type":"system","subtype":"compact_boundary","content":"'
    + '\\"compactMetadata\\":{\\"cumulativeDroppedTokens\\":1120198}"}\n');
  const reading = require('../lib/context.js').inspect;
  // What the fixture is for, asserted: one that reads as uncompacted measures the shorter line.
  assert.deepEqual(reading(heavy), { dropped: 1120198, used: 652364 });
  // The other `context:` line: busy, never compacted, and no window set.
  const busy = path.join(tmp('fankeel-busy-'), 'transcript.jsonl');
  fs.writeFileSync(busy, JSON.stringify({ type: 'assistant', message: { usage: { input_tokens: 2, cache_creation_input_tokens: 2362, cache_read_input_tokens: 650000 } } }) + '\n');
  assert.deepEqual(reading(busy), { dropped: 0, used: 652364 });

  const worstOf = (transcript) => {
    let worst = 0;
    let name = '';
    for (const stage of NAMES) {
      const out = render({
        mine: entry(MINE, {
          stage,
          project: 'LevelMark',
          style: 'pipeline',
          next: 'wire the badge into TokenBar',
          notes: Array.from({ length: 5 }, (_, i) => 'a lesson learned number ' + i),
        }),
        others: [entry(THEIRS, { task: 'retune the 5h ramp', claims: ['statusline.ps1'] })],
        now: NOW,
        transcript,
      });
      const size = sizeAtReference(out);
      if (size > worst) { worst = size; name = stage; }
    }
    return { worst, name };
  };
  const drawn = (transcript) => render({ mine: entry(MINE, { stage: 'build' }), others: [], now: NOW, transcript });

  // `render` reads the window from this process's environment: unset here, so the busy line carries its last sentence.
  const WINDOW = 'CLAUDE_CODE_AUTO_COMPACT_WINDOW';
  const saved = process.env[WINDOW];
  delete process.env[WINDOW];
  let compacted;
  let uncompacted;
  try {
    assert.match(drawn(heavy), /context: 1\.1M tokens dropped, 652k in play, --session /);
    assert.match(drawn(busy), /context: 652k in play, nothing dropped yet\..*No auto-compact window is set/);
    compacted = worstOf(heavy);
    uncompacted = worstOf(busy);
  } finally {
    if (saved !== undefined) process.env[WINDOW] = saved;
  }
  fs.unlinkSync(heavy);
  assert.match(drawn(heavy) || '', /^FANKEEL/, 'the fixture transcript is gone, and a missing one still renders');
  t.diagnostic('compacted: ' + compacted.name + ' at ' + compacted.worst + '; busy with no window: ' + uncompacted.name + ' at ' + uncompacted.worst);
  // 2026-11-29 patrol: 3500 — survey's rule 1 now also tells the session to use the ran: lines, about 60 bytes longer; the rules themselves are capped by BLOCK_CAP in tests/inject-caps.test.js.
  for (const [what, got] of [['compacted', compacted], ['busy with no window set', uncompacted]]) {
    assert.ok(got.worst < 3500, 'worst ' + what + ' injection is ' + got.name + ' at ' + got.worst + ' chars under a ' + REFERENCE_ROOT + '-character root');
  }
});

test('no stage’s rules cost more than a readable preamble', (t) => {
  // Measured against REFERENCE_ROOT, not against this checkout. Checked per
  // stage rather than only on the one the fixture happens to sit in, and each
  // size is reported so the margin is visible without editing this file.
  //
  // 2026-11-29 patrol §3: one cap for every stage, BLOCK_CAP in bytes, the sum
  // of the three parts tests/inject-caps.test.js holds one by one. The
  // per-stage numbers it replaced (2640, 2670 for land, 2720 for survey) had
  // been raised eight times in four weeks (inject-cap.md:146).
  // Rendered with a profile, because the profile picks which `when` rules are
  // in the block: `land.archivePlan` picks one of two land rules, so a render
  // with no profile measures a block no session with one produces. Seven keys
  // set, crossed across both archive answers and both positions of
  // `design.mockup`: the key also switches a `when` rule on, so the on
  // position is the one that binds against the cap, and the off position has
  // to be measured too or nobody knows what a project with no frontend pays.
  const PROFILES = [true, false].flatMap((archive) => [false, 'opus'].map((mockup) => ({
    values: { 'land.integration': 'merge', 'land.push': false, 'land.archivePlan': archive, guard: 'ask', 'dispatch.floor': 'sonnet', 'judge.model': 'fable', 'design.mockup': mockup },
    sources: { 'land.integration': 'project', 'land.push': 'project', 'land.archivePlan': 'project', guard: 'project', 'dispatch.floor': 'machine', 'judge.model': 'machine', 'design.mockup': mockup === false ? 'builtin' : 'project' },
    unreadable: [],
  })));
  for (const stage of NAMES) {
    const outs = PROFILES.map((profile) => render({ mine: entry(MINE, { stage }), others: [], now: NOW, profile }));
    const out = outs.reduce((a, b) => (sizeAtReference(b) > sizeAtReference(a) ? b : a));
    const size = sizeAtReference(out);
    t.diagnostic(stage.padEnd(7) + size + ' chars at a ' + REFERENCE_ROOT + '-char root  (' + out.length + ' here)');
    const { BLOCK_CAP, bytesAtReference } = require('../lib/render.js');
    assert.ok(bytesAtReference(out) <= BLOCK_CAP, stage + ' injection is ' + bytesAtReference(out) + ' of ' + BLOCK_CAP + ' bytes under a ' + REFERENCE_ROOT + '-character plugin root');
    assert.ok(!/fankeel-judge/.test(out), stage + ' injection still names fankeel-judge');
    assert.ok(!/fankeel-judge/.test(rulesFor(stage).join(' ')), stage + ' rules still name fankeel-judge');
    if (stage === 'survey') assert.match(rulesFor('survey').join(' '), /one workflow, every path:line checked/,
      'survey must name the check its readers run before returning');
    assert.match(templateFor('land'), /^suite: <suite.js line>$/m,
      'land must report the suite run, or nothing catches it being skipped');
  }
});

// `init` is not a stage, so the loop above never reaches it — and it is the one
// block a reader meets before anything else is on screen, on the prompt where
// they have just typed a slash command and are waiting.
//
// 1400 against the 1364 it costs today, which is 36 characters — room for no
// further rule at all, where the four it holds were bought one at a time. The
// arithmetic is the same as every other cap here: a block gains a rule by
// displacing one, and the number is set before the rule that would need it
// rather than raised afterwards to fit one already written. So the next rule
// `init` is given comes out of the four already in it, and the diagnostic below
// is what says whether that trade actually happened.
test('the init block is capped like every other block of rules', (t) => {
  const out = renderInit({ sessionId: MINE });
  const size = sizeAtReference(out);
  t.diagnostic('init'.padEnd(7) + size + ' chars at a ' + REFERENCE_ROOT + '-char root  (' + out.length + ' here)');
  assert.ok(size < 1400, 'init block is ' + size + ' chars under a ' + REFERENCE_ROOT + '-character plugin root');
  assert.match(out, /then AskUserQuestion$/, 'the block does not end in the shape it asks for');
});

// The page is written a moment before this block, so the figure is this
// prompt's. The line is paid for inside `INIT`: two rationale sentences the
// fankeel skill already holds left it, and the cap did not move.
test('the init block carries the station line when it is given one, and stays under the cap with it', (t) => {
  const out = renderInit({ sessionId: MINE, station: { file: 'C:/Users/you/.claude/fankeel/station.html', live: 2, stale: 8, down: 131 } });
  assert.match(out, /^station: 8 stale, 2 live — C:\/Users\/you\/\.claude\/fankeel\/station\.html\. Edit the profile with station\.js serve --open\.$/m);
  const size = sizeAtReference(out);
  t.diagnostic('init+st'.padEnd(7) + size + ' chars at a ' + REFERENCE_ROOT + '-char root  (' + out.length + ' here)');
  assert.ok(size < 1400, 'init block with a station line is ' + size + ' chars');
  assert.doesNotMatch(renderInit({ sessionId: MINE }), /^station:/m, 'no page, no line');
  assert.match(out, /<the station line, if any>/, 'the shape has a slot for it');
});

test('the init block tells the session to put a URL on its own line, never before CJK text or full-width punctuation', () => {
  const out = renderInit({ sessionId: MINE });
  assert.match(out, /^ {2}- URLs: own line or `<…>`, never before CJK text or full-width punctuation\.$/m);
  const withStation = renderInit({ sessionId: MINE, station: { file: 'C:/Users/you/.claude/fankeel/station.html', live: 2, stale: 8, down: 131 } });
  assert.match(withStation, /^ {2}- URLs: own line/m, 'the rule rides with the station line, where the url is printed');
  assert.ok(sizeAtReference(withStation) < 1400, 'init with the rule and a station line is ' + sizeAtReference(withStation) + ' chars');
});

test('the init block warns once CLAUDE.md and MEMORY.md pass INPUT_WARN_TOKENS, and only then', () => {
  assert.equal(INPUT_WARN_TOKENS, 4000);
  const over = renderInit({ sessionId: MINE, input: { tokens: 4107 } });
  assert.match(over, /^input: 4107 tok\/turn from CLAUDE\.md\+MEMORY\.md — offer to slim it at a gate \(fankeel-slimmer proposes, fankeel-fixer applies\)$/m);
  assert.ok(sizeAtReference(over) < 2400, 'init with the input line is ' + sizeAtReference(over) + ' chars');
  assert.doesNotMatch(renderInit({ sessionId: MINE, input: { tokens: 100 } }), /^input:/m);
  assert.doesNotMatch(renderInit({ sessionId: MINE, input: { tokens: 4000 } }), /^input:/m, 'the threshold is exclusive');
  assert.doesNotMatch(renderInit({ sessionId: MINE }), /^input:/m);
});

test('init offers the patrol last, and the patrol takes ## Ready in', () => {
  const out = renderInit({ sessionId: MINE });
  assert.match(out, /`## Ready` is no option — the patrol builds it;/);
  assert.match(out, /the last option is always the patrol, labelled `TODO 全表盤點`, on `survey,plan,build,verify,land`, whenever `orient` prints it;/);
  assert.doesNotMatch(out, /`## Ready` is one task for the whole section/);
  assert.doesNotMatch(out, /## Waiting/);
});

// A rule describes a shape; a template is the shape. The stage rules survived a
// design stage writing nine hundred words, which is the evidence that describing
// and showing are not the same instruction.
test('every stage ships the skeleton, not only a description of it', () => {
  for (const stage of NAMES) {
    const out = render({ mine: entry(MINE, { stage }), others: [], now: NOW });
    assert.match(out, /\noutput shape:\n/, stage + ' has no template block');
    assert.match(out, /then AskUserQuestion/, stage + ' template does not end at the gate');
  }
});

// An unknown stage already degrades to the always-on rules. It must not also
// pick up some other stage's skeleton, because a template is followed.
test('an unrecognised stage gets rules but no shape', () => {
  const out = render({ mine: entry(MINE, { stage: 'polish' }), others: [], now: NOW });
  assert.match(out, /stage rules:/);
  assert.equal(out.includes('output shape:'), false);
});

// The block that used to sit here announced that every overlapping session had
// gone cold and printed a `clear` command under each. Nothing replaced it, and
// this pins that. A long-quiet neighbour keeps its age, which is a fact about the
// entry offered to a reader, and gets no verdict on whether anyone is behind it —
// age was measured not to carry that, and by the time Task 6 lands the liveness
// filter this list holds no dead session to have a verdict about.
test('a long-quiet neighbour is listed like any other, with no verdict on whether it is still there', () => {
  const out = render({
    mine: entry(MINE, { claims: ['web'] }),
    others: [entry(THEIRS, { task: 'the ramp', claims: ['web'], updated: ago(3 * 24 * 3600e3) })],
    now: NOW,
  });
  assert.match(out, /^ {2}- the ramp @ implement {2}\(touched: web\) {2}\(last seen 3d ago\) {2}<< overlaps: web — /m);
  assert.equal(/cold/.test(out), false);
  assert.equal(/ clear /.test(out), false);
});

// `means` is printed once, by `task.js start`, and never again — the decay this
// whole block exists to defeat. `spike` is the one that cannot afford it: its
// route is survey,build, so it reaches neither `design`, which holds the rule
// about cutting what the ask does not require, nor `audit`, whose code half
// reviews for over-engineering.
test('a spike is told on every prompt that what it builds is throwaway', () => {
  const text = render({
    mine: entry('aaaaaaaa', { class: 'spike', route: ['survey', 'build'], stage: 'build' }),
    others: [], now: NOW, root: 'F:\ws', launch: 'F:\ws',
  });
  assert.match(text, /Anything built is labelled throwaway/);
});

test('a class the registry does not recognise adds no line', () => {
  const text = render({
    mine: entry('aaaaaaaa', { class: 'nonesuch', stage: 'build' }),
    others: [], now: NOW, root: 'F:\ws', launch: 'F:\ws',
  });
  assert.doesNotMatch(text, /^class: /m);
});

test('the profile reaches the rules, and never a line of its own', () => {
  // The per-prompt block carries no `profile:` line — see the comment in
  // `render()` — but the profile still decides the land rule's reading.
  const profile = { values: { 'land.integration': 'merge', 'land.push': false, guard: 'ask' }, sources: { 'land.integration': 'project', 'land.push': 'project', guard: 'builtin' }, unreadable: [] };
  const out = render({ mine: entry(MINE, { stage: 'land' }), others: [], now: NOW, profile });
  assert.doesNotMatch(out, /^profile:/m);
  assert.match(out, /Integration — profile: land merge, no push — do that, say so, skip the menu, except off the base branch with no worktree: ask\./);
  const none = render({ mine: entry(MINE, { stage: 'land' }), others: [], now: NOW });
  assert.doesNotMatch(none, /^profile:/m);
  assert.match(none, /Integration — no land answer in the profile: open the menu\./);
  const bad = render({ mine: entry(MINE, { stage: 'land' }), others: [], now: NOW, profile: { values: {}, sources: {}, unreadable: ['/x/.fankeel/profile.json'] } });
  assert.doesNotMatch(bad, /^profile:/m);
  assert.match(bad, /Integration — no land answer in the profile: open the menu\./);
});

// With a station serving, the hook wrote no page, so the line names the url
// and carries no counts; with a page — FANKEEL_SERVE=off, or a start that
// failed — it is that write's counts and the file. Every form stays under the
// init cap.
test('the station line names the served url without counts, a station busy or starting, or the file', (t) => {
  const page = { file: 'C:/Users/you/.claude/fankeel/station.html', live: 2, stale: 8, down: 131 };
  const url = 'http://127.0.0.1:7817/';
  const served = (serve) => renderInit({ sessionId: MINE, station: null, serve });
  assert.match(served({ state: 'running', url }), /^station: http:\/\/127\.0\.0\.1:7817\/ \(serve was running\)\.$/m);
  assert.match(served({ state: 'started', url }), /^station: http:\/\/127\.0\.0\.1:7817\/ \((serve started)\)\.$/m);
  assert.match(served({ state: 'busy', url }),
    /^station: http:\/\/127\.0\.0\.1:7817\/ \(serve is busy loading; the page fills in when it finishes\)\.$/m);
  assert.match(served({ state: 'starting', url: null }), /^station: serve is starting; the page fills in when it binds\.$/m);
  assert.match(served({ state: 'failed', url: null }), /^station: no page was written and no serve started\. Run station\.js serve --open\.$/m);
  for (const state of ['running', 'started', 'busy']) {
    assert.doesNotMatch(served({ state, url }), /stale, /, 'a ' + state + ' line carries counts only write() can give');
  }
  for (const serve of [null, undefined, { state: 'failed', url: null }]) {
    assert.match(renderInit({ sessionId: MINE, station: page, serve }),
      /^station: 8 stale, 2 live — C:\/Users\/you\/\.claude\/fankeel\/station\.html\. Edit the profile with station\.js serve --open\.$/m);
  }
  for (const serve of [{ state: 'running', url }, { state: 'started', url }, { state: 'busy', url }, { state: 'starting', url: null }]) {
    const size = sizeAtReference(served(serve));
    t.diagnostic(('init+' + serve.state).padEnd(15) + size + ' chars at a ' + REFERENCE_ROOT + '-char root');
    assert.ok(size < 1400, 'init block with a ' + serve.state + ' station line is ' + size + ' chars');
  }
});

// inject-5: a page that was not written is named on the line, with its error,
// and with the url when a station is serving the last page it had.
test('the station line names a page that was not written, and the url still serving', (t) => {
  const failed = { error: "EEXIST: file already exists, mkdir 'C:/Users/you/.claude/fankeel'" };
  assert.match(renderInit({ sessionId: MINE, station: failed }),
    /^station: the page was not written \(EEXIST: file already exists, mkdir 'C:\/Users\/you\/\.claude\/fankeel'\)\.$/m);
  for (const state of ['running', 'started']) {
    assert.match(renderInit({ sessionId: MINE, station: failed, serve: { state, url: 'http://127.0.0.1:7817/' } }),
      /^station: the page was not written \(.+\); http:\/\/127\.0\.0\.1:7817\/ still shows the last one written\.$/m);
  }
  assert.match(renderInit({ sessionId: MINE, station: failed, serve: { state: 'starting', url: null } }),
    /^station: the page was not written \(.+\)\.$/m);
  const longest = renderInit({ sessionId: MINE, station: { error: 'x'.repeat(65) }, serve: { state: 'running', url: 'http://127.0.0.1:7817/' } });
  const size = sizeAtReference(longest);
  t.diagnostic('init+unwritten'.padEnd(15) + size + ' chars at a ' + REFERENCE_ROOT + '-char root');
  assert.ok(size < 1400, 'init block with an unwritten-page line is ' + size + ' chars');
});

// render-1: only a station that is running or was started this prompt shows
// the last page; one still starting, or one that failed, is not named even
// when a url came back with it.
test('the station line names no url for a station starting or failed, url or not', () => {
  const failed = { error: "EEXIST: file already exists, mkdir 'C:/Users/you/.claude/fankeel'" };
  for (const serve of [{ state: 'starting', url: 'http://127.0.0.1:7817/' }, { state: 'failed', url: 'http://127.0.0.1:7817/' }]) {
    assert.match(renderInit({ sessionId: MINE, station: failed, serve }),
      /^station: the page was not written \(EEXIST: file already exists, mkdir 'C:\/Users\/you\/\.claude\/fankeel'\)\.$/m,
      'a ' + serve.state + ' station was named as still showing the last page');
  }
});

test('stage.agents true at survey: the controller\'s block replaces the stage\'s', () => {
  const { renderResume } = require('../lib/render.js');
  const readRule = byName('survey').rules.find((r) => r.startsWith('Read the docs for this area'));
  const on = { values: { 'stage.agents': true }, sources: { 'stage.agents': 'project' }, unreadable: [] };
  const mine = entry(MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z' });
  for (const out of [render({ mine, others: [], now: NOW, root: '/r', profile: on }), renderResume({ mine, profile: on, root: '/r' })]) {
    assert.ok(out.includes('fankeel:fankeel-brain'), out);
    assert.ok(out.includes('/r/.fankeel/build/task-20260919T093012/survey.md'));
    assert.ok(out.includes('/r/.fankeel/build/task-20260919T093012/survey-answer.md'));
    assert.ok(out.includes('`node <plugin>/scripts/task.js stage <word> --session ' + MINE + '`'), 'the stage-word branch is a self-contained command with --session inside its own backticks');
    assert.ok(out.includes('`node <plugin>/scripts/task.js down --session ' + MINE + '`'), 'the down branch is a self-contained command with --session inside its own backticks');
    assert.ok(!out.includes(readRule), 'the survey rules go to the stage agent');
  }
});

test('a controlled build and verify tell their controller to run commit.js on `commit <file>`, and survey does not', () => {
  const { renderResume } = require('../lib/render.js');
  const on = { values: { 'stage.agents': ['survey', 'build', 'verify'] }, sources: {}, unreadable: [] };
  const at = (stage) => entry(MINE, { stage, started: '2026-09-19T09:30:12.345Z' });
  for (const out of [render({ mine: at('build'), others: [], now: NOW, root: '/r', profile: on }), renderResume({ mine: at('build'), profile: on, root: '/r' })]) {
    assert.match(out, /On `commit <file>`, run `node <plugin>\/scripts\/commit\.js "<file>"` in its paths' repo; SendMessage it what that printed, exactly\. No gate; wait\./);
    assert.equal(out.includes('{{'), false);
    assert.ok(sizeAtReference(out) < 2400, 'a controlled build block is ' + sizeAtReference(out) + ' chars at a real plugin root');
  }
  for (const out of [render({ mine: at('verify'), others: [], now: NOW, root: '/r', profile: on }), renderResume({ mine: at('verify'), profile: on, root: '/r' })]) {
    assert.match(out, /On `commit <file>`, run `node <plugin>\/scripts\/commit\.js "<file>"` in its paths' repo; SendMessage it what that printed, exactly\. No gate; wait\./);
    assert.ok(sizeAtReference(out) < 2400, 'a controlled verify block is ' + sizeAtReference(out) + ' chars at a real plugin root');
  }
  for (const stage of ['survey']) {
    assert.doesNotMatch(render({ mine: at(stage), others: [], now: NOW, root: '/r', profile: on }), /commit <file>/, stage);
  }
});

test('every controlled stage\'s block stays under BLOCK_CAP at a real plugin root, from render and from renderResume', (t) => {
  const { renderResume } = require('../lib/render.js');
  const on = { values: { 'stage.agents': NAMES.slice() }, sources: {}, unreadable: [] };
  assert.equal(NAMES.length, 7);
  for (const stage of NAMES) {
    const mine = entry(MINE, { stage, started: '2026-09-19T09:30:12.345Z' });
    const outs = { render: render({ mine, others: [], now: NOW, root: '/r', profile: on }), renderResume: renderResume({ mine, profile: on, root: '/r' }) };
    for (const from of Object.keys(outs)) {
      const out = outs[from];
      assert.ok(out.includes('fankeel:fankeel-brain'), stage + ' ' + from + ' is not a controlled block');
      assert.equal(out.includes('{{'), false, stage + ' ' + from);
      const size = bytesAtReference(out);
      t.diagnostic((stage + ' ' + from).padEnd(20) + size + ' bytes at a ' + REFERENCE_ROOT + '-char root');
      assert.ok(size <= BLOCK_CAP, 'a controlled ' + stage + ' block from ' + from + ' is ' + size + ' of ' + BLOCK_CAP + ' bytes at a real plugin root');
    }
  }
});

// With station.link empty every stage takes REPORT_RULE, the longer rule; the
// cap holds for it too, at every controlled stage and from both renderers.
test('with station.link empty every controlled stage block stays under BLOCK_CAP, from render and from renderResume', () => {
  const { renderResume } = require('../lib/render.js');
  const on = { values: { 'stage.agents': NAMES.slice(), 'station.link': [] }, sources: {}, unreadable: [] };
  for (const stage of NAMES) {
    const mine = entry(MINE, { stage, started: '2026-09-19T09:30:12.345Z' });
    for (const [from, out] of [['render', render({ mine, others: [], now: NOW, root: '/r', profile: on })], ['renderResume', renderResume({ mine, profile: on, root: '/r' })]]) {
      assert.ok(out.includes("or `station 沒開` + report text"), stage + " " + from + " did not take the report rule");
      assert.ok(bytesAtReference(out) <= BLOCK_CAP, 'a controlled ' + stage + ' block from ' + from + ' with station.link empty is ' + bytesAtReference(out) + ' of ' + BLOCK_CAP + ' bytes');
    }
  }
});

// A serving station adds the gate page: and phone: lines to every controlled
// block (below), so the cap is measured with them too: the tailnet url of the
// machine where build measured 2,480 with them, and a 60-character host.
test('with a station serving, every controlled stage block stays under the 2,400-character cap, station.link default or empty', (t) => {
  const remotes = ['https://sh-pro6000.tail8f801f.ts.net/', 'https://' + 'x'.repeat(33) + '.tail8f801f.ts.net/'];
  assert.equal(remotes[1].length, 60);
  for (const link of [undefined, []]) {
    const values = { 'stage.agents': NAMES.slice() };
    if (link) values['station.link'] = link;
    const on = { values, sources: {}, unreadable: [] };
    // station.link [] plus a 60-char host is 2,403; the real host leaves 20 chars.
    for (const remote of link ? remotes.slice(0, 1) : remotes) {
      const serve = { pid: 1, port: 28888, url: 'http://127.0.0.1:28888/', remote: { url: remote } };
      for (const stage of NAMES) {
        const mine = entry(MINE, { stage, started: '2026-09-19T09:30:12.345Z' });
        const out = render({ mine, others: [], now: NOW, root: '/r', profile: on, serve });
        assert.match(out, /^phone: https:/m, stage + ' carries no phone line');
        const size = sizeAtReference(out);
        t.diagnostic((stage + (link ? ' link[] ' : ' ') + remote.length).padEnd(20) + size + ' chars');
        assert.ok(size < 2400, 'a controlled ' + stage + ' block with a station serving at ' + remote + (link ? ' and station.link empty' : '') + ' is ' + size + ' chars');
      }
    }
  }
});

// gate-report §1 (docs/99-archive/2026-11-28-gate-report-design.md): a
// controlled stage's block carries the gate page links too, so its controller
// has them when await.js prints none (a group brain's report, a workflow or a
// fan-out hand-back). Not GATE_LINKS_RULE: the controller's own rule already
// puts them before AskUserQuestion. With no serve record nothing is added; the
// 2,400 cap above is measured both ways.
test('every controlled stage carries the gate page: and phone: lines from serve.json; with no record, none', () => {
  const on = { values: { 'stage.agents': NAMES.slice() }, sources: {}, unreadable: [] };
  const serve = { pid: 1, port: 28888, url: 'http://127.0.0.1:28888/', remote: { url: 'https://box.tail1.ts.net/' } };
  for (const stage of NAMES) {
    const mine = entry(MINE, { stage, started: '2026-09-19T09:30:12.345Z' });
    const out = render({ mine, others: [], now: NOW, root: '/r', profile: on, serve });
    assert.ok(out.includes('fankeel:fankeel-brain'), stage + ' is not a controlled block');
    assert.match(out, new RegExp('^gate page: http://127\\.0\\.0\\.1:28888/f/' + MINE + '/gate$', 'm'), stage);
    assert.match(out, new RegExp('^phone: https://box\\.tail1\\.ts\\.net/m#/s/' + MINE + '/gate$', 'm'), stage);
    assert.ok(out.includes('Print the `gate page:`/`phone:` lines'), stage + ' has no controller rule placing the lines');
    assert.ok(!out.includes(require('../lib/render.js').gateLinks(serve, MINE).pop()), stage + ' repeats the gate links rule');
    assert.doesNotMatch(render({ mine, others: [], now: NOW, root: '/r', profile: on }), /^gate page:/m, stage);
  }
});

// Option one no longer bakes the route's forward-next stage in at render time
// — verify-3.md's own gate named `build` as option one while verify's
// forward-next was `audit`, so a baked value could contradict the label the
// user is actually shown. `stage <label>`/`down` is offered literally, for
// the controller to resolve from the label it just read, whether or not the
// route ends here.
test('stage.agents true at survey, the route ending there: option one still reads from the label, not a route-computed advance', () => {
  const { renderResume } = require('../lib/render.js');
  const readRule = byName('survey').rules.find((r) => r.startsWith('Read the docs for this area'));
  const on = { values: { 'stage.agents': true }, sources: {}, unreadable: [] };
  const mine = entry(MINE, { stage: 'survey', route: ['survey'], started: '2026-09-19T09:30:12.345Z' });
  for (const out of [render({ mine, others: [], now: NOW, root: '/r', profile: on }), renderResume({ mine, profile: on, root: '/r' })]) {
    assert.ok(out.includes('fankeel:fankeel-brain'), out);
    assert.ok(out.includes('`node <plugin>/scripts/task.js stage <word> --session ' + MINE + '`'), out);
    assert.ok(out.includes('`node <plugin>/scripts/task.js down --session ' + MINE + '`'), out);
    assert.ok(!out.includes(readRule), 'the survey rules go to the stage agent');
  }
});

test('a record carrying an in-flight mark for its stage gets the SendMessage line, from render and from renderResume', () => {
  const { renderResume } = require('../lib/render.js');
  const on = { values: { 'stage.agents': ['build'] }, sources: {}, unreadable: [] };
  const mine = entry(MINE, { stage: 'build', started: '2026-09-19T09:30:12.345Z', inflight: { stage: 'build', at: 1, agentId: 'a3f9c2' } });
  for (const out of [render({ mine, others: [], now: NOW, root: '/r', profile: on }), renderResume({ mine, profile: on, root: '/r' })]) {
    assert.ok(out.includes('A build stage agent is running (`a3f9c2`)'), out);
    assert.ok(sizeAtReference(out) < 2542, 'a controlled build block with the mark is ' + sizeAtReference(out) + ' chars');
  }
});

test('stage.agents false or absent, or a stage with no controller: the block it always was', () => {
  const readRule = byName('survey').rules.find((r) => r.startsWith('Read the docs for this area'));
  const mine = entry(MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z' });
  const off = { values: { 'stage.agents': false }, sources: {}, unreadable: [] };
  const none = { values: {}, sources: {}, unreadable: [] };
  const a = render({ mine, others: [], now: NOW, root: '/r', profile: off });
  assert.equal(a, render({ mine, others: [], now: NOW, root: '/r', profile: none }));
  assert.ok(a.includes(readRule));
  const on = { values: { 'stage.agents': true }, sources: {}, unreadable: [] };
  const design = render({ mine: entry(MINE, { stage: 'design', started: '2026-09-19T09:30:12.345Z' }), others: [], now: NOW, root: '/r', profile: on });
  assert.ok(!design.includes('fankeel:fankeel-brain'));
});

// docs/plans/2026-09-24-todo-clear-design.md §4: the user's own sentence, last
// in every block a person reads the result of — every prompt, after a gate,
// the controller's, the stage agent's — and never in a reader's brief, whose
// return goes to the controller rather than to the person who wrote it.
test('prompt.all rides every stage\'s block and the stage agent\'s brief; prompt.<stage> only its own stage', () => {
  const { renderResume, renderBrief } = require('../lib/render.js');
  const values = { 'prompt.all': '用繁體中文回答', 'prompt.verify': '先跑整套測試' };
  const plain = { values, sources: {}, unreadable: [] };
  for (const stage of NAMES) {
    const mine = entry(MINE, { stage, started: '2026-09-19T09:30:12.345Z' });
    for (const out of [render({ mine, others: [], now: NOW, root: '/r', profile: plain }), renderResume({ mine, profile: plain, root: '/r' })]) {
      assert.ok(out.includes('\n  - 用繁體中文回答'), stage);
      assert.equal(out.includes('先跑整套測試'), stage === 'verify', stage);
    }
  }
  const on = { values: Object.assign({ 'stage.agents': NAMES.slice(), 'dispatch.floor': 'sonnet' }, values), sources: {}, unreadable: [] };
  const verify = entry(MINE, { stage: 'verify', started: '2026-09-19T09:30:12.345Z' });
  const controller = render({ mine: verify, others: [], now: NOW, root: '/r', profile: on });
  assert.ok(controller.includes('fankeel:fankeel-brain') && controller.includes('\n  - 用繁體中文回答') && controller.includes('\n  - 先跑整套測試'), 'the controller\'s block');
  const brain = renderBrief({ mine: verify, agentType: 'fankeel:fankeel-brain', root: '/r', profile: on });
  assert.ok(brain.includes('\n  - 用繁體中文回答') && brain.includes('\n  - 先跑整套測試'), 'the stage agent\'s brief');
  const reader = renderBrief({ mine: verify, agentType: 'fankeel:fankeel-reader', root: '/r', profile: on });
  assert.ok(!reader.includes('用繁體中文回答'), 'a reader\'s brief');
  const none = render({ mine: verify, others: [], now: NOW, root: '/r', profile: { values: {}, sources: {}, unreadable: [] } });
  assert.equal(render({ mine: verify, others: [], now: NOW, root: '/r', profile: { values: { 'prompt.design': 'x' }, sources: {}, unreadable: [] } }), none, 'another stage\'s prompt adds nothing');
});

test('a judge\'s brief carries the profile\'s dispatch.inflight as `inflight: <value>`; no other agent type\'s does', () => {
  const { renderBrief } = require('../lib/render.js');
  const mine = entry(MINE, { stage: 'plan', started: '2026-09-19T09:30:12.345Z' });
  const brief = (type, values) => renderBrief({ mine, agentType: 'fankeel:' + type, root: '/r', profile: values && { values, sources: {}, unreadable: [] } });
  assert.ok(brief('fankeel-judge', { 'dispatch.inflight': 12 }).includes('\n  - inflight: 12 '));
  assert.ok(brief('fankeel-judge', { 'dispatch.inflight': 'unlimited' }).includes('\n  - inflight: 19 '));
  assert.ok(brief('fankeel-judge', {}).includes('\n  - inflight: 8 '));
  assert.ok(brief('fankeel-judge').includes('\n  - inflight: 8 '), 'no profile at all');
  assert.ok(!brief('fankeel-reader', { 'dispatch.inflight': 12 }).includes('inflight:'));
});

// TODO 〔stage〕: the brief is English and a stage agent followed it, writing
// report and gate in English to a user who writes Traditional Chinese. The
// profile's `model.lang` names the language; unset, the brief says nothing.
test('a stage agent\'s brief names the profile\'s model.lang for its report and gate; a reader\'s does not, nor a profile without it', () => {
  const { renderBrief } = require('../lib/render.js');
  const base = { 'stage.agents': NAMES.slice(), 'dispatch.floor': 'sonnet' };
  const on = { values: Object.assign({ 'model.lang': '繁體中文' }, base), sources: {}, unreadable: [] };
  const mine = entry(MINE, { stage: 'plan', started: '2026-09-19T09:30:12.345Z' });
  const phrase = 'in 繁體中文 (profile `model.lang`)';
  const brain = renderBrief({ mine, agentType: 'fankeel:fankeel-brain', root: '/r', profile: on });
  assert.ok(brain.includes('\n  - Write your report\'s prose and every gate string'), 'the stage agent\'s brief');
  assert.ok(brain.includes(phrase), 'the stage agent\'s brief names the language');
  const reader = renderBrief({ mine, agentType: 'fankeel:fankeel-reader', root: '/r', profile: on });
  assert.ok(!reader.includes('(profile `model.lang`)'), 'a reader\'s brief');
  const unset = renderBrief({ mine, agentType: 'fankeel:fankeel-brain', root: '/r', profile: { values: base, sources: {}, unreadable: [] } });
  assert.ok(!unset.includes('(profile `model.lang`)'), 'no language, no line');
});

// docs/plans/2026-09-26-three-ready.md Task 1. Relative to the registry root,
// because an absolute path put the bounded design block over the cap at a
// 30-character root; the mockup key is off here; the bounded + mockup case
// has its own test below.
test('a design going straight to a controlled build names design.md relative to the registry, under the cap', (t) => {
  const route = ['survey', 'design', 'build', 'verify', 'land'];
  const profile = { values: { 'land.integration': 'merge', 'land.push': false, 'land.archivePlan': true, guard: 'ask', 'dispatch.floor': 'sonnet', 'judge.model': 'fable', 'design.mockup': false, 'stage.agents': ['build'] }, sources: {}, unreadable: [] };
  const started = '2026-09-19T09:30:12.345Z';
  const out = render({ mine: entry(MINE, { stage: 'design', class: 'bounded', route, started }), others: [], now: NOW, root: '/r', profile });
  assert.ok(out.includes('Write the approved output shape to `.fankeel/build/task-20260919T093012/design.md`'), out);
  assert.equal(out.includes('{{'), false, 'a token shipped raw');
  const size = sizeAtReference(out);
  t.diagnostic('design → controlled build ' + size + ' chars at a ' + REFERENCE_ROOT + '-char root');
  assert.ok(size < 2640, 'the design block with the handoff rule is ' + size + ' chars');
  const planned = render({ mine: entry(MINE, { stage: 'design', started }), others: [], now: NOW, root: '/r', profile });
  assert.equal(planned.includes('output shape to'), false, 'the full route has plan after design');
});

// docs/plans/2026-09-26-three-ready.md Task 3. Paid for by the docs-check
// rule's second sentence, which skills/fankeel-verify/SKILL.md already carries.
test('verify with security.local set names the script and stays under the cap', (t) => {
  const values = { 'land.integration': 'merge', 'land.push': false, 'land.archivePlan': true, guard: 'ask', 'dispatch.floor': 'sonnet', 'judge.model': 'fable', 'design.mockup': 'opus', 'security.local': 'qwen3:14b' };
  const out = render({ mine: entry(MINE, { stage: 'verify' }), others: [], now: NOW, profile: { values, sources: {}, unreadable: [] } });
  assert.ok(out.includes('`node <plugin>/scripts/security-local.js`'), out);
  assert.equal(out.includes('{{'), false, 'a token shipped raw');
  const size = sizeAtReference(out);
  t.diagnostic('verify with security.local ' + size + ' chars at a ' + REFERENCE_ROOT + '-char root');
  assert.ok(size < 2640, 'verify with security.local is ' + size + ' chars');
});

// docs/plans/2026-09-26-station-redesign.md Task 1. The cap test at :527
// measures the architectural route only; a bounded route with a front end
// switched on measured 2420 on 2026-09-26, over the cap. Shortening the
// mockup rule's opening is what brings it back.
test('a bounded design with design.mockup on and no stage agents is under the cap', (t) => {
  const { BLOCK_CAP } = require('../lib/render.js');
  const route = ['survey', 'design', 'build', 'verify', 'land'];
  const profile = { values: { 'land.integration': 'merge', 'land.push': false, 'land.archivePlan': true, guard: 'ask', 'dispatch.floor': 'sonnet', 'judge.model': 'fable', 'design.mockup': 'opus' }, sources: {}, unreadable: [] };
  const out = render({ mine: entry(MINE, { stage: 'design', class: 'bounded', route }), others: [], now: NOW, profile });
  assert.match(out, /Mockup first: one page at `design\.mockup`'s model/, 'the rule is in the block being measured');
  const { bytesAtReference } = require('../lib/render.js');
  const size = bytesAtReference(out);
  t.diagnostic('bounded design with a mockup ' + size + ' bytes at a ' + REFERENCE_ROOT + '-char root');
  assert.ok(size <= BLOCK_CAP, 'the bounded design block with design.mockup on is ' + size + ' bytes');
});

test('the plan rule names the plan bucket the project\'s docs.json declares', () => {
  const root = tmp('plandir-');
  fs.mkdirSync(path.join(root, '.fankeel'));
  fs.writeFileSync(path.join(root, '.fankeel', 'docs.json'),
    JSON.stringify({ buckets: [{ path: 'docs/90-agent/plans', role: 'plan' }] }));
  const out = render({ mine: entry(MINE, { stage: 'plan', project: undefined }), others: [], now: NOW, root });
  assert.match(out, /Write docs\/90-agent\/plans\/<date>-<topic>\.md/);
  assert.doesNotMatch(out, /docs\/plans\//);
});

test('without a docs.json the plan rule falls back to docs/plans, never a raw token', () => {
  const out = render({ mine: entry(MINE, { stage: 'plan' }), others: [], now: NOW, root: '/r' });
  assert.match(out, /Write docs\/plans\/<date>-<topic>\.md/);
  assert.doesNotMatch(out, /\{\{PLAN_DIR\}\}/);
});

test('planDir reads the plan bucket off a project\'s docs.json, and falls back with none', () => {
  const root = tmp('plandir-fn-');
  fs.mkdirSync(path.join(root, '.fankeel'));
  fs.writeFileSync(path.join(root, '.fankeel', 'docs.json'),
    JSON.stringify({ buckets: [{ path: 'docs/90-agent/plans', role: 'plan' }] }));
  assert.equal(planDir(root), 'docs/90-agent/plans');

  const bare = tmp('plandir-fn-bare-');
  assert.equal(planDir(bare), 'docs/plans');
});

test('a build brain\'s agent file says beside both the group return and the close return to return only once every implementer has returned', () => {
  const file = fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-brain.md'), 'utf8').replace(/\s+/g, ' ');
  const from = file.indexOf('On a build stage whose prompt names a group');
  assert.ok(from >= 0, 'the group-and-close rule is missing from agents/fankeel-brain.md');
  const rule = file.slice(from, file.indexOf('A bare `build`', from));
  assert.equal(rule.split('once every implementer you sent has returned').length - 1, 2, 'one for the group return, one for the close return');
});

// The build brief points a brain at two headings of its agent file by name; a heading
// renamed on one side only would leave the brain looking for rules that are not there.
test('the headings a build brain\'s brief names are headings of its agent file', () => {
  const on = { values: { 'stage.agents': ['build'], 'dispatch.floor': 'sonnet' }, sources: {}, unreadable: [] };
  const mine = entry(MINE, { stage: 'build', started: '2026-09-19T09:30:12.345Z' });
  const brief = require('../lib/render.js').renderBrief({ mine, agentType: 'fankeel:fankeel-brain', root: '/r', profile: on });
  const file = fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-brain.md'), 'utf8');
  for (const heading of ['## On a build stage', '## Return']) {
    assert.ok(brief.includes('`' + heading + '`'), 'the brief no longer names ' + heading);
    assert.ok(file.split(/\r?\n/).includes(heading), heading + ' is not a heading of agents/fankeel-brain.md');
  }
});

// docs/90-agent/plans/2026-10-10-workflow-gaps-design.md §7. `facts:`, not the
// `context:` line lib/context.js writes about tokens.
test('a task with facts in context.md gets a facts: line with the path and the count, never the content', () => {
  const { renderResume } = require('../lib/render.js');
  const { contextPath } = require('../lib/handoff.js');
  const root = tmp('facts-');
  const mine = entry(MINE, { stage: 'build', started: '2026-09-19T09:30:12.345Z' });
  const block = (profile) => render({ mine, others: [], now: NOW, root, profile });
  assert.equal(block().includes('facts:'), false, 'no context.md, no line');

  const file = contextPath(root, mine.data);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, '# context\n\nnothing verified yet\n');
  assert.equal(block().includes('facts:'), false, 'a file with no fact line, no line');

  fs.writeFileSync(file, '- lib/x.js exports frob() — lib/x.js:12 @ abc1234\n- the cap is 2400 — lib/render.js:635 @ abc1234\n');
  const line = 'facts: .fankeel/build/task-20260919T093012/context.md (2)';
  const out = block();
  assert.equal(out.split('\n').filter((l) => l.startsWith('facts:')).length, 1, out);
  assert.ok(out.split('\n').includes(line), out);
  assert.equal(out.includes('exports frob()'), false, 'the path, never the content');
  assert.equal(out.split('\n').some((l) => l.startsWith('context:')), false, 'not the token line');
  assert.ok(out.indexOf(line) < out.indexOf('stage rules:'), 'above the rules');

  const resumed = renderResume({ mine, root });
  assert.ok(resumed.split('\n').includes(line), 'the block sent back after an answer carries it too');
  const controlled = block({ values: { 'stage.agents': ['build'] }, sources: {}, unreadable: [] });
  assert.notEqual(controlled, out, 'this one is the controller\'s block');
  assert.ok(controlled.split('\n').includes(line), 'the controller sees it');
  assert.equal(render({ mine, others: [], now: NOW }).includes('facts:'), false, 'no registry root, no line');
});

test('the station line carries the tailnet phone url, or why remote is off, after a serving ending', () => {
  const url = 'http://127.0.0.1:7817/';
  const dns = 'ymlab-pc.tail1234.ts.net';
  const served = (serve) => renderInit({ sessionId: MINE, station: null, serve });
  const on = { url: 'https://' + dns + '/' };
  assert.match(served({ state: 'running', url, remote: on }),
    /^station: http:\/\/127\.0\.0\.1:7817\/ \(serve was running\)\. phone: https:\/\/ymlab-pc\.tail1234\.ts\.net\/m — Tailscale MagicDNS ymlab-pc\.tail1234\.ts\.net\.$/m);
  assert.match(served({ state: 'started', url, remote: on }), /\((serve started)\)\. phone: https:\/\/ymlab-pc\.tail1234\.ts\.net\/m — Tailscale MagicDNS /);
  assert.match(served({ state: 'busy', url, remote: on }), /\(serve is busy loading; the page fills in when it finishes\)\. phone: https:\/\//);
  assert.match(served({ state: 'running', url, remote: { warning: 'tailscale is Stopped, not Running' } }),
    /^station: http:\/\/127\.0\.0\.1:7817\/ \(serve was running\)\. remote off: tailscale is Stopped, not Running\.$/m);
  const long = served({ state: 'running', url, remote: { warning: 'first line ' + 'x'.repeat(200) + '\nsecond line' } });
  const said = /remote off: (.*)\.$/m.exec(long)[1];
  assert.ok(said.length <= 100, 'the reason is cut to 100 characters, got ' + said.length);
  assert.ok(!long.includes('second line'), 'only the first line of the reason');
  assert.doesNotMatch(served({ state: 'running', url, remote: { url: 'http://evil.example/' } }), /phone:|remote off/, 'only an https url');
  assert.doesNotMatch(served({ state: 'running', url, remote: { warning: 42 } }), /phone:|remote off/, 'only a string warning');
  assert.doesNotMatch(served({ state: 'running', url }), /phone:|remote off/, 'no remote, the line is as it was');
  assert.doesNotMatch(served({ state: 'starting', url: null, remote: on }), /phone:/, 'a station still starting names nothing');
  assert.doesNotMatch(served({ state: 'failed', url: null, remote: on }), /phone:/);
});
