'use strict';

// docs/pipeline.md draws each stage; lib/stages.js holds the rules it draws.
// Nothing kept the two together — the verify node had lost "the chain is one
// workflow" and the audit node had paraphrased every line of its own rule, and
// both read as current. One anchor phrase per stage is what is pinned, not the
// whole wording: a diagram label is meant to be shorter than the rule.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { byName, rulesFor, templateFor } = require('../lib/stages.js');
const { OVERLAPS } = require('../scripts/orient.js');

const PIPELINE = path.join(__dirname, '..', 'docs', '02-architecture', 'pipeline.md');

const ANCHOR = {
  survey: 'every path:line checked before it returns',
  design: 'the test that fails now and passes after',
  plan: 'the smallest unit carrying its own test cycle',
  build: 'A new document is the last resort',
  verify: 'the chain is one workflow',
  audit: 'dead references, never opinions',
  land: 'Option one stands the task down',
};

// A `<br/>` inside a mermaid label breaks a phrase across two lines, and the
// labels carry HTML entities where the rules carry the characters themselves.
const flat = (s) => s
  .replace(/<br\s*\/?>/g, ' ')
  .replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'")
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ')
  .toLowerCase();

function section(text, stage) {
  const start = text.indexOf('\n### ' + stage + '\n');
  assert.notEqual(start, -1, 'no `### ' + stage + '` heading in docs/pipeline.md');
  const after = text.indexOf('\n### ', start + 1);
  return text.slice(start, after === -1 ? text.length : after);
}

test('every anchor is a contiguous substring of its own stage rule', () => {
  for (const stage of Object.keys(ANCHOR)) {
    const rules = flat(byName(stage).rules.join('\n'));
    assert.ok(rules.includes(flat(ANCHOR[stage])),
      stage + ': the anchor is not in that stage\'s rules in lib/stages.js');
  }
});

test('every stage diagram quotes one line of its own rule', () => {
  const doc = fs.readFileSync(PIPELINE, 'utf8');
  for (const stage of Object.keys(ANCHOR)) {
    assert.ok(flat(section(doc, stage)).includes(flat(ANCHOR[stage])),
      stage + ': docs/pipeline.md does not carry "' + ANCHOR[stage] + '"');
  }
});

// docs/pipeline.md's overlap table defers to scripts/orient.js rather than
// carrying its own copy of the collisions — this is what keeps the two from
// drifting apart the way the stage diagrams above did.
test('the overlap table under "Another plugin\'s process skill, for the same stage" matches OVERLAPS, in order', () => {
  const doc = fs.readFileSync(PIPELINE, 'utf8');
  const heading = '### Another plugin\'s process skill, for the same stage';
  const start = doc.indexOf(heading);
  assert.notEqual(start, -1, 'no `' + heading + '` heading in docs/pipeline.md');
  const after = doc.indexOf('\n### ', start + heading.length);
  const block = doc.slice(start, after === -1 ? doc.length : after);

  const rows = block.split('\n').filter(function (line) { return line.trim().startsWith('|'); });
  const dataRows = rows.slice(2); // drop the `| plugin | skill | stage |` header and its `|---|---|---|` separator
  const table = dataRows.map(function (line) {
    const cells = line.split('|').map(function (cell) { return cell.trim(); }).filter(function (cell) { return cell.length; });
    return [cells[0], cells[1].replace(/`/g, ''), cells[2]];
  });

  assert.deepEqual(table, OVERLAPS.map(function (o) { return [o.plugin, o.skill, o.stage]; }));
});

// Four dispatches in one response is a default since dispatch-1, not a cap;
// three diagram nodes kept drawing it as one.
test('no diagram draws four dispatches as a ceiling', () => {
  const text = fs.readFileSync(PIPELINE, 'utf8');
  assert.doesNotMatch(text, /four the ceiling/);
  assert.doesNotMatch(text, /four in flight at most/);
});

// The anchors above pin one phrase per stage; the injected block the page draws
// for build is pinned whole, because build's rules grew twice (`task.js intends`,
// `At close: suite, then docs-check`) and the page kept the old sentences.
// `{{NEXT_LABEL}}` is `Go to Verify` and `{{NEXT}}` is `verify` on the page,
// and a script token is `<plugin>/scripts/` plus its name, so the rules are
// compared as the page prints them.
test('the build block on the page carries every build rule and every build template line, verbatim', () => {
  const doc = fs.readFileSync(PIPELINE, 'utf8');
  const onPage = (s) => s
    .replace(/\{\{NEXT_LABEL\}\}/g, 'Go to Verify')
    .replace(/\{\{NEXT\}\}/g, 'verify')
    .replace(/\{\{([A-Z_]+)\}\}/g, (m, name) => '<plugin>/scripts/' + name.toLowerCase().replace(/_/g, '-') + '.js');
  const rules = rulesFor('build', {}, {}).map(onPage);
  const shape = templateFor('build').split('\n').filter(Boolean).map(onPage);
  // Twice, because the page draws the block in two fences and a line in only one of them is half a fix.
  const short = rules.concat(shape)
    .map((line) => ({ line, count: doc.split(line).length - 1 }))
    .filter((x) => x.count < 2)
    .map((x) => x.line + ' — ' + x.count + ' on the page, need 2');
  assert.deepEqual(short, []);
});

test('the stages section opens with one whole-route flowchart and one hooks timeline, and every script they name exists', () => {
  const md = fs.readFileSync(PIPELINE, 'utf8');
  const from = md.indexOf('\n# Stages, and the route through them');
  const to = md.indexOf("\n### Another plugin's process skill, for the same stage");
  assert.ok(from > 0 && to > from, 'both headings found');
  const blocks = [...md.slice(from, to).matchAll(/```mermaid\n([\s\S]*?)```/g)].map((m) => m[1]);
  assert.equal(blocks.length, 2);
  assert.match(blocks[0], /subgraph S\["① survey/);
  assert.match(blocks[1], /SessionStart/);
  const root = path.join(__dirname, '..');
  for (const name of new Set(blocks.join('\n').match(/[a-z][a-z-]*\.js/g))) {
    assert.ok(['scripts', 'hooks'].some((d) => fs.existsSync(path.join(root, d, name))), name);
  }
});
