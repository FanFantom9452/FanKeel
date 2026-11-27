'use strict';
// design-36: component cards under docs/90-agent/reference/components/, the
// closed word list in its README, and the brief that carries the cards a plan
// task names. The design station never reads them.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { SCENES } = require('../lib/designtraits.js');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'docs', '90-agent', 'reference', 'components');
// The source tags tests/design-rules.test.js holds every rule module to.
const TAGS = new Set(JSON.parse('[' + /const TAGS = new Set\(\[([^\]]*)\]\)/.exec(fs.readFileSync(path.join(ROOT, 'tests', 'design-rules.test.js'), 'utf8'))[1].replace(/'/g, '"') + ']'));
const words = () => fs.readFileSync(path.join(DIR, 'README.md'), 'utf8').split(/\r?\n/).map((l) => /^\| ([a-z][a-z-]*) \|/.exec(l)).filter(Boolean).map((m) => m[1]);
const cards = () => fs.readdirSync(DIR).filter((f) => f.endsWith('.md') && f !== 'README.md').map((f) => f.slice(0, -3));
const rules = (w) => fs.readFileSync(path.join(DIR, w + '.md'), 'utf8').split(/\r?\n/).filter((l) => l.startsWith('- '));

test('the README word list is the card files, and no word is a scene word', () => {
  assert.deepEqual(words().slice().sort(), cards().sort());
  assert.deepEqual(words().filter((w) => SCENES.includes(w)), []);
});

test('the first cards are the five components with three or more rules', () => {
  assert.deepEqual(cards().sort(), ['button', 'modal', 'switch', 'tab-bar', 'text-field']);
});

test('every card holds 3 to 12 rules, each ending on one known source tag', () => {
  for (const w of cards()) {
    const list = rules(w);
    assert.ok(list.length >= 3 && list.length <= 12, w + ': ' + list.length + ' rules');
    for (const line of list) {
      const tag = /\[([a-z0-9-]+)\]$/.exec(line);
      assert.ok(tag && TAGS.has(tag[1]), w + ': unknown or missing tag: ' + line);
    }
  }
});

test('the design station never reads the cards', () => {
  for (const rel of ['skills/fankeel-design/SKILL.md', 'skills/fankeel-design/design-guide.md', 'skills/fankeel-design/direction.md', 'agents/fankeel-mockup.md', 'scripts/design-traits.js', 'lib/designtraits.js']) {
    assert.doesNotMatch(fs.readFileSync(path.join(ROOT, rel), 'utf8'), /reference\/components/, rel);
  }
});

// --- the plan field, the brief and the four lint rules (Task 3) ---
const { execFileSync, spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const plantasks = require('../lib/plantasks.js');

process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-brief-components-cfg-');
delete process.env.CLAUDE_PROJECT_DIR;

const SCRIPT = path.join(ROOT, 'scripts', 'ledger.js');
const planTask = (n, extra) => [
  '## Task ' + n + ': task ' + n, '',
  '**Files:**', '- Modify: `lib/m' + n + '.js`', '',
  '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
  ...extra,
  '**Dispatch:** implementer, sonnet', '',
].join('\n');
const PLAN = (one) => ['# P', '', '**Goal:** g.', '**Spec:** d.md', '', '## Global Constraints', '', '- none', '', planTask(1, one), planTask(2, [])].join('\n');

function project(one) {
  const dir = tmp('fankeel-brief-components-');
  execFileSync('git', ['init', '-q'], { cwd: dir, stdio: 'ignore' });
  fs.writeFileSync(path.join(dir, 'p.md'), PLAN(one));
  return dir;
}
const brief = (dir, n) => spawnSync(process.execPath, [SCRIPT, '--root', dir, '--plan', 'p.md', 'brief', String(n)], { cwd: dir, encoding: 'utf8' });
const briefText = (dir, n) => fs.readFileSync(path.join(dir, '.fankeel', 'build', 'p', 'task-' + n + '-brief.md'), 'utf8');

test('a task naming modal gets every modal rule; a task naming nothing gets the brief it always had', () => {
  const dir = project(['**Components:** modal', '']);
  assert.equal(brief(dir, 1).status, 0);
  const one = briefText(dir, 1);
  assert.match(one, /^## Component specs$/m);
  assert.match(one, /^已核准的設計稿或任務內文不同時，以它們為準。$/m);
  assert.match(one, /^### modal$/m);
  for (const r of rules('modal')) assert.ok(one.includes(r), r);
  const at = one.indexOf('## Component specs');
  assert.ok(at > one.indexOf('**Dispatch:**') && at < one.indexOf('## From the tasks this consumes'));

  assert.equal(brief(dir, 2).status, 0);
  const two = briefText(dir, 2);
  assert.doesNotMatch(two, /Component specs/);
  const plain = project([]);
  assert.equal(brief(plain, 2).status, 0);
  assert.equal(two, briefText(plain, 2));
});

test('`**Components:** none` adds no section: the brief is the one without the line, byte for byte', () => {
  const none = project(['**Components:** none', '']);
  const plain = project([]);
  brief(none, 1);
  brief(plain, 1);
  assert.equal(briefText(none, 1).replace('**Components:** none\n\n', ''), briefText(plain, 1));
});

test('brief exits non-zero on a word not in the list, and on a listed word with no card', () => {
  const r = brief(project(['**Components:** carousel', '']), 1);
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /`carousel` is not a component word/);
  const d = tmp('fankeel-components-dir-');
  fs.writeFileSync(path.join(d, 'README.md'), '| ghost | nothing | ghost |\n');
  assert.throws(() => plantasks.componentSpecs(['ghost'], d), (e) => e.code === 'FANKEEL_COMPONENT' && /`ghost` has no card/.test(e.message));
});

const DESIGN = '# A design\n\n## File table\n\n| file | change | dispatch |\n|---|---|---|\n\n';
const lintTask = (n, { modify = ['lib/m' + n + '.js'], extra = [], name = 'name' } = {}) => [
  '## Task ' + n + ': ' + name, '',
  '**Files:**', ...modify.map((p) => '- Modify: `' + p + '`'), '',
  '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
  ...extra,
].join('\n');
const errors = (plan) => plantasks.lint(plan, DESIGN).filter((l) => /Components/.test(l) && !l.startsWith('提醒：'));
const notes = (plan) => plantasks.lint(plan, DESIGN).filter((l) => l.startsWith('提醒：'));

test('lint: a word not in the list is an error', () => {
  const out = errors(lintTask(1, { extra: ['**Components:** carousel', ''] }));
  assert.equal(out.length, 1, out.join('\n'));
  assert.match(out[0], /^Task 1: `\*\*Components:\*\*` names `carousel`, which is not a component word \(button, modal, text-field, switch, tab-bar\)/);
});

test('lint: more than three words is an error, three is clean', () => {
  assert.deepEqual(errors(lintTask(1, { extra: ['**Components:** button, modal, switch', ''] })), []);
  const out = errors(lintTask(1, { extra: ['**Components:** button, modal, switch, tab-bar', ''] }));
  assert.equal(out.length, 1, out.join('\n'));
  assert.match(out[0], /^Task 1: `\*\*Components:\*\*` names 4 components, over 3/);
});

test('lint: a screen task with no Components line is an error, and `none` clears it', () => {
  for (const plan of [lintTask(1, { modify: ['web/App.tsx'] }), lintTask(1, { extra: ['**Flows:** F1', ''] })]) {
    const out = errors(plan);
    assert.equal(out.length, 1, out.join('\n'));
    assert.match(out[0], /^Task 1: a screen task .* has no `\*\*Components:\*\*` line/);
  }
  assert.deepEqual(errors(lintTask(1, { modify: ['web/App.tsx'], extra: ['**Components:** none', ''] })), []);
  assert.deepEqual(errors(lintTask(1)), [], 'a task drawing no screen owes no line');
});

test('lint: a trigger word in the task text with the word not named is a reminder, and a fence is not text', () => {
  assert.deepEqual(notes(lintTask(1, { name: 'the delete 彈窗', extra: ['**Components:** none', ''] })),
    ['提醒：Task 1 mentions `彈窗` but `**Components:**` lacks `modal`']);
  assert.deepEqual(notes(lintTask(1, { name: 'the delete 彈窗', extra: ['**Components:** modal', ''] })), []);
  assert.deepEqual(notes(lintTask(1, { extra: ['```js', "el.className = 'button';", '```', ''] })), []);
  const none = ['**Components:** none', ''];
  assert.deepEqual(notes(lintTask(1, { name: 'dictate the note', extra: none })), [], 'CTA is not found inside dictate');
  assert.deepEqual(notes(lintTask(1, { name: 'the big cta', extra: none })), ['提醒：Task 1 mentions `CTA` but `**Components:**` lacks `button`'], 'case does not matter');
  assert.deepEqual(notes(lintTask(1, { extra: ['**Components:** none 彈窗', ''] })), [], 'the Components line is not prose');
  assert.deepEqual(notes(lintTask(1, { name: 'the delete 彈窗', extra: ['**Components:** none', '**Components:** modal', ''] })),
    ['提醒：Task 1 mentions `彈窗` but `**Components:**` lacks `modal`'], 'only the first Components line counts');
});

test('the planner explains the field', () => {
  const planner = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-planner.md'), 'utf8').replace(/\s+/g, ' ');
  assert.match(planner, /`\*\*Components:\*\*`/);
  assert.match(planner, /docs\/90-agent\/reference\/components\/README\.md/);
  assert.match(planner, /at most 3/);
});
