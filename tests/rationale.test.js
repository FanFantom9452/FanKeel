'use strict';

// The three stage skills that keep their reasons apart. Each SKILL.md links
// its rationale once, after `**Done when**`, and the page mirrors its
// headings in order, so a reader looking for the why of a section finds it
// under the section's own name. A model handed the skill does not follow the
// link (0 of 4, 2026-09-15), so this asserts the pointer is well formed, not
// that it is read. The link is followed rather than the path restated: the
// pages moved to docs/90-agent/reference/ one task at a time.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { frontmatter } = require('../lib/docs.js');

const ROOT = path.join(__dirname, '..');
const SPLIT = ['fankeel-build', 'fankeel-plan', 'fankeel-audit'];
const LINK = /Why each rule is what it is, under the same headings: \[([^\]]+)\]\(([^)]+)\)\./g;

function rationaleOf(n) {
  const skill = fs.readFileSync(path.join(ROOT, 'skills', n, 'SKILL.md'), 'utf8');
  const links = [...skill.matchAll(LINK)];
  assert.equal(links.length, 1, n + ' links its rationale ' + links.length + ' times; one, in the preamble');
  const [, text, href] = links[0];
  const all = skill.split('](' + href + ')').length - 1;
  assert.equal(all, 1, n + ' links its rationale ' + all + ' times in all; once, in the preamble');
  assert.equal(text, path.posix.basename(href), n + ': the link text is not the file it names');
  assert.ok(links[0].index > skill.indexOf('**Done when**'), n + ' links its rationale before its Done when paragraph');
  const file = path.resolve(ROOT, 'skills', n, href);
  return { skill, file, rel: path.relative(ROOT, file).split(path.sep).join('/') };
}

for (const n of SPLIT) {
  test(n + ': the rationale it links mirrors its headings and defers to it', () => {
    const { skill, file } = rationaleOf(n);
    assert.ok(fs.existsSync(file), n + ' links a rationale that is not there: ' + file);
    const why = fs.readFileSync(file, 'utf8');
    const isHead = (l) => /^#{2,3} /.test(l);
    const own = skill.split(/\r?\n/).filter(isHead);
    const heads = why.split(/\r?\n/).filter(isHead);
    assert.ok(heads.length >= 1, n + ' rationale has no headings');
    let last = -1;
    for (const h of heads) {
      const i = own.indexOf(h);
      assert.ok(i >= 0, n + ' rationale heading is not in SKILL.md: ' + h);
      assert.ok(i > last, n + ' rationale heading is out of SKILL.md order: ' + h);
      last = i;
    }
    const fm = frontmatter(why);
    assert.ok(fm && fm.source_of_truth, n + ' rationale declares no source_of_truth');
    const csv = (s) => s.split(',').map((x) => x.trim());
    const declared = csv(fm.source_of_truth);
    assert.ok(declared.includes('skills/' + n + '/SKILL.md'), n + ' rationale does not defer to its SKILL.md');
    for (const p of csv(frontmatter(skill).source_of_truth)) {
      assert.ok(declared.includes(p), n + ' rationale does not name ' + p + ', which its SKILL.md does');
    }
    // A version line here is one version.js never bumps.
    assert.equal(fm.version, undefined, n + ' rationale carries a version line');
  });
}

// Every page docs-check holds to the current tree: the reference buckets of
// .fankeel/docs.json, skills and agents. docs/03-decisions is a decision
// bucket, which docs-check does not hold to it (scripts/docs-check.js:356),
// so fankeel-shell.md keeps naming the path of its day.
const CURRENT = ['docs/01-guide', 'docs/02-architecture', 'docs/90-agent/reference', 'skills', 'agents'];
const pages = (dir) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? pages(dir + '/' + e.name) : e.name.endsWith('.md') ? [dir + '/' + e.name] : []);

test('every split skill links a rationale in docs/90-agent/reference, and no current page names the old path', () => {
  for (const n of SPLIT) {
    assert.equal(rationaleOf(n).rel, 'docs/90-agent/reference/rationale-' + n.replace('fankeel-', '') + '.md', n);
  }
  for (const page of CURRENT.flatMap(pages)) {
    const text = fs.readFileSync(path.join(ROOT, page), 'utf8');
    assert.doesNotMatch(text, /skills\/fankeel-(audit|build|plan)\/rationale\.md/, page);
  }
});
