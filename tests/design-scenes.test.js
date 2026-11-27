'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const plantasks = require('../lib/plantasks.js');
const { SCENES } = require('../lib/designtraits.js');
const tmp = require('./tmp.js');

const HEAD = '| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |';
const design = (scenes, { steps = 'open it', entry = 'list', col = true } = {}) => [
  '# A design', '', '## Use', '',
  col ? HEAD + ' scenes |' : HEAD,
  col ? '|---|---|---|---|---|---|---|---|---|' : '|---|---|---|---|---|---|---|---|',
  '| F1 | owner | do it | ' + steps + ' | ' + entry + ' | list | row | done |' + (col ? ' ' + scenes + ' |' : ''), '',
].join('\n');
const plan = ['# A plan', '', '**Spec:** design.md', '', '**Planned at:** 0123abc', '', '## Risks', '', '- none found', '',
  '## Task 1: s', '', '**Files:**', '- Modify: `lib/a.js`', '', '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '', '**Flows:** F1', '',
  '**Components:** none', '',
  '**Dispatch:** implementer, sonnet — x.', ''].join('\n');
const scenes = (text, root) => plantasks.lint(plan, text, root).filter((l) => /^(scenes:|提醒：|flow F1 \(do it\): `scenes`)/.test(l));

test('a blank or unknown scenes cell is an error', () => {
  assert.equal(scenes(design('auth, form-entry')).length, 0);
  assert.equal(scenes(design('none')).length, 0);
  assert.match(scenes(design(''))[0], /empty/);
  assert.match(scenes(design('auth, login'))[0], /`login`.*not in the list/);
});

test('step wording that hits a word the cell lacks is a 提醒', () => {
  const out = scenes(design('none', { steps: 'delete the row, then upload a file' }));
  assert.equal(out.length, 2);
  assert.ok(out.every((l) => l.startsWith('提醒：')));
  assert.deepEqual(scenes(design('destructive, upload', { steps: '刪除 then upload' })), []);
});

test('an entry screen whose kind implies a word the cell lacks is a 提醒', () => {
  const root = tmp('scenes-');
  fs.mkdirSync(path.join(root, 'docs'));
  fs.writeFileSync(path.join(root, 'docs', 'users.md'), '# Users\n\n## Screens\n\n- welcome — kind: onboarding\n- list — kind: pricing\n');
  const out = scenes(design('none', { entry: '`welcome`' }), root);
  assert.equal(out.length, 1);
  assert.match(out[0], /^提醒：.*first-run/);
  assert.deepEqual(scenes(design('first-run', { entry: '`welcome`' }), root), []);
  assert.deepEqual(scenes(design('none', { entry: '`list`' }), root), []);
  assert.deepEqual(scenes(design('none', { entry: '`welcome`' })), []);
});

test('a flow table without a scenes column gets one scenes: line and no flow line', () => {
  const out = plantasks.lint(plan, design('', { col: false }));
  assert.equal(out.filter((l) => l.startsWith('scenes:')).length, 1);
  assert.deepEqual(out.filter((l) => l.startsWith('flow ')), []);
});

test('design-traits --scene: an unknown word is printed and exits 1, a known word with no card prints nothing', () => {
  const script = path.join(__dirname, '..', 'scripts', 'design-traits.js');
  const bad = spawnSync(process.execPath, [script, '--scene', 'overlay,nope'], { encoding: 'utf8' });
  assert.equal(bad.status, 1);
  assert.equal(bad.stderr.trim(), 'nope');
  const ok = spawnSync(process.execPath, [script, '--root', tmp('scenes-'), '--scene', 'none'], { encoding: 'utf8' });
  assert.equal(ok.status, 0);
  assert.ok(!/scenes/.test(ok.stdout));
});

const SCENE_DIR = path.join(__dirname, '..', 'skills', 'fankeel-design', 'scenes');

test('design-traits --scene prints the card line when scenes/<word>.md exists', () => {
  const script = path.join(__dirname, '..', 'scripts', 'design-traits.js');
  const card = path.join(SCENE_DIR, 'overlay.md');
  const had = fs.existsSync(card);
  try {
    if (!had) fs.writeFileSync(card, '## Draw\n\n- a modal [x]\n');
    const r = spawnSync(process.execPath, [script, '--root', tmp('scenes-'), '--scene', 'overlay'], { encoding: 'utf8' });
    assert.equal(r.status, 0);
    assert.match(r.stdout.replace(/\\/g, '/'), /scenes\/overlay\.md/);
  } finally {
    if (!had) fs.rmSync(card, { force: true });
  }
});

const LEDGER = path.join(__dirname, '..', 'scripts', 'ledger.js');
const lintWith = (text) => {
  const dir = tmp('scenes-');
  fs.writeFileSync(path.join(dir, 'design.md'), text);
  fs.writeFileSync(path.join(dir, 'plan.md'), plan);
  const r = spawnSync(process.execPath, [LEDGER, '--plan', path.join(dir, 'plan.md'), 'lint'], { encoding: 'utf8', cwd: dir });
  return { code: r.status, out: r.stdout + r.stderr };
};

test('ledger lint: a missing scenes column or a 提醒 line stays clean, an unknown scene word fails', () => {
  const old = lintWith(design('', { col: false }));
  assert.equal(old.code, 0, old.out);
  assert.match(old.out, /lint: clean/);
  assert.match(old.out, /scenes: the flow table has no/);
  const hint = lintWith(design('none', { steps: 'delete the row' }));
  assert.equal(hint.code, 0, hint.out);
  assert.match(hint.out, /提醒：/);
  const bad = lintWith(design('auth, login'));
  assert.notEqual(bad.code, 0);
  assert.match(bad.out, /1 findings/);
});

test('SCENES equals the README word list; every card under scenes/ is named in it, within its line limits, each line tagged', () => {
  const readme = fs.readFileSync(path.join(SCENE_DIR, 'README.md'), 'utf8');
  const listed = [...readme.matchAll(/^\| ([a-z-]+) \|/gm)].map((m) => m[1]).filter((w) => w !== 'kind');
  assert.deepEqual(listed, SCENES);
  for (const file of fs.readdirSync(SCENE_DIR).filter((f) => f !== 'README.md')) {
    const word = file.replace(/\.md$/, '');
    assert.ok(SCENES.includes(word) && word !== 'none', file + ' is not a scene word');
    const text = fs.readFileSync(path.join(SCENE_DIR, file), 'utf8');
    for (const [heading, limit] of [['Draw', 12], ['Review', 8]]) {
      const m = new RegExp('^## ' + heading + '\\s*$([\\s\\S]*?)(?=^## |(?![\\s\\S]))', 'm').exec(text);
      const lines = (m ? m[1] : '').split('\n').filter((l) => l.startsWith('- '));
      assert.ok(lines.length <= limit, file + ' ## ' + heading + ' has ' + lines.length + ' lines, over ' + limit);
      for (const l of lines) assert.match(l, /\[[^\]]+\]$/, file + ': no source tag at the end of "' + l.slice(0, 40) + '"');
    }
  }
});
