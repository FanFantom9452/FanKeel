'use strict';
// TODO retro-2: a proposal the user turned down at a gate is recorded, and the
// same proposal is not put in front of the user again — the retro's skill edits
// and the slimmer's cuts, merges and deletions, as docs-audit.js --reject does
// for the audit (tests/docs-audit.test.js:87-111).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const rejected = require('../scripts/rejected.js');
const tmp = require('./tmp.js');

const NOW = Date.UTC(2026, 10, 15, 12, 0, 0);
const SCRIPT = path.join(__dirname, '..', 'scripts', 'rejected.js');

const HUNK_A = [
  'evidence: turn 12 — "you asked twice already" · facet: 鬼打牆',
  '@@ -40,3 +40,4 @@',
  ' Ask it as its own question headed `改進建議`.',
  '+Say the gate links above the question.',
  ' Then stand down.',
];
const HUNK_B = [
  'evidence: turn 30 — "the suite ran twice" · facet: 其他流程',
  '@@ -90,2 +91,3 @@',
  ' Run the suite once.',
  '+Run it in the background and wait with --wait.',
];
const retroReturn = (...hunks) => ['retro: abc12345 — 40 turns read, ' + hunks.length + ' hunks',
  '--- a/skills/fankeel-land/SKILL.md', '+++ b/skills/fankeel-land/SKILL.md', ...hunks.flat(), 'rewrite: none'].join('\n');
const run = (root, args, input) => rejected.main([...args, '--root', root], input, NOW);

test('proposals reads each hunk with its evidence line, and each needs approval: line', () => {
  const text = retroReturn(HUNK_A, HUNK_B) + '\nneeds approval: merge memory/b.md, memory/a.md — both say the suite path\nneeds approval: delete memory/c.md — - [C](c.md) — old\n';
  const got = rejected.proposals(text);
  assert.deepEqual(got.map((p) => [p.kind, p.target]), [
    ['edit', 'skills/fankeel-land/SKILL.md'], ['edit', 'skills/fankeel-land/SKILL.md'],
    ['merge', 'memory/b.md,memory/a.md'], ['delete', 'memory/c.md'],
  ]);
  assert.equal(got[0].text, '+Say the gate links above the question.');
  assert.equal(got[0].from, 3, 'the evidence line goes with its hunk');
  assert.equal(got[0].to, 7);
  assert.equal(got[1].text, '+Run it in the background and wait with --wait.');
  assert.equal(got[3].text, '- [C](c.md) — old');
});

test('a turned-down retro hunk is recorded once, and the next return comes without it', () => {
  const root = tmp('fankeel-rejected-');
  const file = path.join(root, '.fankeel', 'rejected.json');
  const first = run(root, ['add', '--agent', 'retro', '--why', 'gate links are a memory, not a skill'], retroReturn(HUNK_A));
  assert.equal(first.code, 0);
  assert.equal(first.text, 'rejected: 1 new, 0 already recorded — ' + file);
  assert.equal(run(root, ['add', '--agent', 'retro'], retroReturn(HUNK_A)).text, 'rejected: 0 new, 1 already recorded — ' + file);
  assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), { retro: [{
    kind: 'edit', target: 'skills/fankeel-land/SKILL.md', text: '+Say the gate links above the question.',
    date: '2026-11-15', why: 'gate links are a memory, not a skill',
  }] });

  const next = run(root, ['filter', '--agent', 'retro'], retroReturn(HUNK_A, HUNK_B));
  assert.equal(next.code, 0);
  assert.doesNotMatch(next.text, /Say the gate links/, 'the rejected hunk was proposed again');
  assert.doesNotMatch(next.text, /you asked twice already/, 'its evidence line stayed behind');
  for (const l of HUNK_B) assert.ok(next.text.split('\n').includes(l), 'the other hunk lost: ' + l);
  assert.match(next.text, /^\+\+\+ b\/skills\/fankeel-land\/SKILL\.md$/m);
  assert.match(next.text, /\n\nrejected earlier: 1$/);

  // Reworded only in its spacing, it is the same proposal.
  const spaced = retroReturn(HUNK_A.map((l) => l.replace('gate links', 'gate   links')));
  const alone = run(root, ['filter', '--agent', 'retro'], spaced);
  assert.doesNotMatch(alone.text, /gate\s+links/);
  assert.doesNotMatch(alone.text, /^\+\+\+ /m, 'a file header with no hunk left under it stays');
  assert.match(alone.text, /^retro: abc12345/);
  assert.match(alone.text, /rejected earlier: 1$/);

  // Nothing recorded matches: the return goes through as it came, with no count line.
  const clean = retroReturn(HUNK_B);
  assert.equal(run(root, ['filter', '--agent', 'retro'], clean).text, clean);
});

test('the slimmer: a merge in either order, a deletion, and its own list apart from the retro', () => {
  const root = tmp('fankeel-rejected-');
  assert.equal(run(root, ['add', '--agent', 'slimmer'], 'needs approval: merge memory/a.md, memory/b.md — one subject\n').code, 0);
  assert.equal(run(root, ['add', '--agent', 'slimmer'], 'needs approval: delete memory/c.md — - [C](c.md) — old\n').code, 0);
  const ret = ['MEMORY.md: 900 → 700 tokens',
    'needs approval: merge memory/b.md, memory/a.md — the same subject, reworded',
    'needs approval: delete memory/c.md — - [C](c.md) — old',
    'needs approval: delete memory/d.md — - [D](d.md) — gone'].join('\n');
  const out = run(root, ['filter', '--agent', 'slimmer'], ret).text.split('\n');
  assert.deepEqual(out, ['MEMORY.md: 900 → 700 tokens', 'needs approval: delete memory/d.md — - [D](d.md) — gone', '', 'rejected earlier: 2']);
  assert.equal(run(root, ['filter', '--agent', 'retro'], ret).text, ret, 'the slimmer\'s record filtered the retro');
  assert.equal(run(root, ['list', '--agent', 'retro'], '').text, 'rejected earlier — retro: none');
});

test('list prints one line per turned-down proposal for the brief that sends the agent', () => {
  const root = tmp('fankeel-rejected-');
  run(root, ['add', '--agent', 'retro'], retroReturn(HUNK_A));
  run(root, ['add', '--agent', 'retro', '--why', 'kept'], 'needs approval: correct memory/x.md — says port 8080\n');
  assert.deepEqual(run(root, ['list', '--agent', 'retro'], '').text.split('\n'), [
    'rejected earlier — retro: 2',
    '- edit skills/fankeel-land/SKILL.md — +Say the gate links above the question. (2026-11-15)',
    '- correct memory/x.md — says port 8080 (2026-11-15)',
  ]);
});

test('refusals: no verb, an unknown agent, an unknown option, and add with nothing to record write nothing', () => {
  const root = tmp('fankeel-rejected-');
  const usage = 'rejected.js add|filter|list --agent retro|slimmer [--why <text>] [--root <dir>]';
  assert.deepEqual(run(root, ['--agent', 'retro'], ''), { text: usage, code: 2 });
  assert.deepEqual(run(root, ['add', '--agent', 'audit'], 'x'), { text: usage, code: 2 });
  assert.deepEqual(run(root, ['list', '--agent', 'retro', '--bogus'], ''), { text: usage, code: 2 });
  const none = run(root, ['add', '--agent', 'retro'], 'retro: abc — 3 turns read, 0 hunks\nclean\n');
  assert.equal(none.code, 2);
  assert.match(none.text, /^rejected: nothing recorded/);
  assert.equal(fs.existsSync(rejected.rejectedFile(root)), false, 'a refused add wrote anyway');
});

test('the command line reads stdin and prints the line', () => {
  const root = tmp('fankeel-rejected-');
  const r = spawnSync(process.execPath, [SCRIPT, 'add', '--agent', 'slimmer', '--root', root], { input: 'needs approval: delete memory/c.md — old\n', encoding: 'utf8', timeout: 30000 });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^rejected: 1 new, 0 already recorded — .*rejected\.json\n$/);
  const l = spawnSync(process.execPath, [SCRIPT, 'list', '--agent', 'slimmer', '--root', root], { encoding: 'utf8', timeout: 30000 });
  assert.match(l.stdout, /^rejected earlier — slimmer: 1\n- delete memory\/c\.md — old \(\d{4}-\d{2}-\d{2}\)\n$/);
});

// The agents say what their brief's rejected earlier block is and how the
// session that sends them keeps the record; the skills that send them say
// the three steps in order. Task 2 calls readsTheRecord('retro') and before().
const flat = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8').replace(/\s+/g, ' ');
function before(text, ...parts) {
  let last = -1;
  for (const p of parts) {
    const i = text.indexOf(p, last + 1);
    assert.ok(i > last, 'missing or out of order: ' + p);
    last = i;
  }
}
function readsTheRecord(agent) {
  const text = flat('agents/fankeel-' + agent + '.md');
  const job = text.slice(text.indexOf('## Job'), text.indexOf('## Return'));
  const ret = text.slice(text.indexOf('## Return'), text.indexOf('## Refuse'));
  assert.ok(job.includes('`rejected earlier — ' + agent + '`'), agent + ' Job does not name its block');
  assert.ok(job.includes('`node <plugin>/scripts/rejected.js list --agent ' + agent + '`'), agent + ' Job does not say where the block comes from');
  assert.ok(ret.includes('`node <plugin>/scripts/rejected.js filter --agent ' + agent + '`'), agent + ' Return lacks the filter step');
  assert.ok(ret.includes('`node <plugin>/scripts/rejected.js add --agent ' + agent + '`'), agent + ' Return lacks the add step');
  const raw = fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-' + agent + '.md'), 'utf8');
  const truth = raw.split(/\r?\n/).find((l) => l.startsWith('source_of_truth:')) || '';
  assert.ok(truth.includes('scripts/rejected.js'), agent + ' source_of_truth lacks rejected.js');
}

test('the slimmer reads the rejected earlier block and names the filter and add steps', () => readsTheRecord('slimmer'));

test('the slimmer\'s needs approval: lines are the shape rejected.js records', () => {
  const text = flat('agents/fankeel-slimmer.md');
  const ret = text.slice(text.indexOf('## Return'), text.indexOf('## Refuse'));
  for (const shape of ['`needs approval: delete <path> — ', '`needs approval: merge <path>, <path> — ', '`needs approval: correct <path> — ']) {
    assert.ok(ret.includes(shape), 'Return lacks ' + shape);
  }
  const got = rejected.proposals('needs approval: delete memory/x.md — - [X](x.md) — hook\nneeds approval: merge memory/a.md, memory/b.md — one subject\nneeds approval: correct memory/y.md — says port 8080');
  assert.deepEqual(got.map((p) => [p.kind, p.target]), [['delete', 'memory/x.md'], ['merge', 'memory/a.md,memory/b.md'], ['correct', 'memory/y.md']]);
});

test('init step 7 sends the slimmer with the list, filters before the gate and adds what was turned down', () => {
  const text = flat('skills/fankeel-init/SKILL.md');
  const step = text.slice(text.indexOf('## 7. CLAUDE.md'), text.indexOf('## 8. Memory'));
  before(step,
    '`subagent_type: fankeel:fankeel-slimmer`',
    '`node <plugin>/scripts/rejected.js list --agent slimmer`',
    '`node <plugin>/scripts/rejected.js filter --agent slimmer`',
    '`node <plugin>/scripts/rejected.js add --agent slimmer`');
  assert.ok(step.includes('`input:` line\'s offer to slim'), 'the gate offer from the session block is not the same dispatch');
});

test('the retro reads the rejected earlier block and names the filter and add steps', () => readsTheRecord('retro'));

test('land sends the retro with the list, filters before 改進建議 and adds what was turned down', () => {
  const text = flat('skills/fankeel-land/SKILL.md');
  const para = text.slice(text.indexOf('The review follows with no second question'), text.indexOf('and stand down. A land brain'));
  before(para,
    '`node <plugin>/scripts/rejected.js list --agent retro`',
    '`node <plugin>/scripts/rejected.js filter --agent retro`',
    'headed `改進建議`',
    '`node <plugin>/scripts/rejected.js add --agent retro`');
});

test('retro-all sends each retro with the list, filters the report before the gate and adds what was turned down', () => {
  const text = flat('skills/fankeel-retro-all/SKILL.md');
  const read = text.slice(text.indexOf('## 2. Read'), text.indexOf('## 3. Rank'));
  before(read, '`subagent_type: fankeel:fankeel-retro`', '`node <plugin>/scripts/rejected.js list --agent retro`');
  const gate = text.slice(text.indexOf('## 4. File, then the gate'), text.indexOf('## 5.'));
  before(gate,
    '`node <plugin>/scripts/rejected.js filter --agent retro`',
    '`node <plugin>/scripts/record.js retro --cross`',
    'Ask with `AskUserQuestion`',
    '`node <plugin>/scripts/rejected.js add --agent retro`');
});
