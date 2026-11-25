---
status: design-intent
task: task-20261125T124742
date: 2026-11-25
---

# TODO 全表盤點 group J review Implementation Plan

**Goal:** the audit remembers what its last run found and lists rule text said twice across skills, agents and hooks; build's review carries the two checks verify kept catching; the user settles the one dependency-rule pair.
**Architecture:** `scripts/docs-audit.js` gains `--findings` (last run's open ids, for every brief) and `--found <file>` (this run's findings and the `seen` replies, diffed into known / resolved / new and written to `.fankeel/audit.json` `findings`). `scripts/memory-check.js` gains `--rules`: its own word split and `jaccard`, shared, over paragraphs of `skills/*/SKILL.md`, `agents/*.md` and hook string literals, at most 12 pairs, skipping the `judged` baseline in the same `audit.json`, which `--judged <key>` writes. The audit skill sends one reader per pair with four labels; build's review and the reviewer agent name the stage-registry rerun and the `title` on cut text, pinned by a test that reads both sentences.
**Tech Stack:** Node >= 22.13 (`package.json` `engines`), `node:test`, no dependencies.
**Spec:** [2026-11-25-todo-patrol-design.md](2026-11-25-todo-patrol-design.md) §6 audit-15, dedup-1, build-22, and `## Upstream binds`
**Planned at:** aceb1ea65

Upstream, read before each task (`## Upstream binds`: where these say more than the spec bullet, they win):
- audit-15: `docs/90-agent/todo/audit-15.md` (完成條件 :21), `docs/90-agent/judgements/2026-11-25-claude-cookbook-borrow.md:110`.
- dedup-1: `docs/90-agent/todo/dedup-1.md` (要做 :28-33, 完成條件 :35), `docs/90-agent/judgements/2026-11-25-semantic-dedup-rules.md:75`, `:126`, `:180`, `:229-237`.
- build-22: `docs/90-agent/todo/build-22.md` (要做 :14-16, 完成條件 :18).

## Global Constraints

- Node `>=22.13` (`package.json:7-9`); `package.json` has no `dependencies` field and none is added — `node:` builtins only (semantic-dedup-rules.md:239, no embedding, no outside service).
- Scripts: `'use strict';`, 4-space indent (`scripts/memory-check.js`, `scripts/docs-audit.js`). Tests: 2-space indent, `node:test` + `node:assert/strict`, scratch directories only from `tests/tmp.js` (`tmp(prefix)`), never `os.tmpdir()` directly.
- A test that runs `git` carries `@slow` in its title; `npm run test:fast` skips `@slow` (`package.json:12`).
- An implementer runs only its own test file; the parent runs `node scripts/suite.js --fast` before committing the group.
- `.fankeel/audit.json` is committed, and every writer reads the file first and keeps the other writers' fields (`scripts/docs-audit.js:488-492`): `last`, `rejected`, and now `findings`, `findingsAt`, `judged`.
- A similarity pair is listed, never a failing finding (`scripts/memory-check.js:41-45`); `--rules` exits 0 whatever it lists, at most 12 pairs a run (dedup-1.md:30, docs-audit.js lists 12).
- `skills/registry.json` is generated from each stage SKILL.md's `**Done when**` sentence (`lib/stage-registry.js:83-102`); no task here edits a `**Done when**` sentence, and `tests/stage-registry.test.js` must stay green.
- The reviewer agent is read-only; its `Bash` is `git` inspection, `node --test` on one named test file and read-only scripts (`agents/fankeel-reviewer.md:36-42`). `scripts/stage-registry.js` writes `skills/registry.json` (`scripts/stage-registry.js:24`), so the reviewer runs the test, never the script.
- TODO entries close through `record.js write` at land, not by editing the entry files (index :43).
- Duplicate tables in `skills/fankeel-survey/SKILL.md` and `skills/fankeel-land/SKILL.md` belong to groups A and G: this group does not touch them; `--rules` lists them at the next audit.

## Risks

- `scripts/docs-audit.js` is in no group's `owns` cell; the audit.json writer lives only there — Task 1 — check the index row lists it before starting (see the notes file beside this plan); stop and ask if it does not.
- Group A edits `skills/fankeel-survey/SKILL.md` at the same time, which holds one side of the Class/Route pair — Task 1, the measuring step — run the measurement on the working tree as it is; the fixture tests do not depend on the real pair.
- `tests/skills-refs.test.js` and `scripts/skills-check.js` check that every script and flag a SKILL.md names exists — Task 1 — the flags land in the same commit as the text; run `node scripts/skills-check.js` before handing back.
- `scripts/docs-check.js` reports a SKILL.md sentence over its width limit — Tasks 1 and 2 — run it and read only the changed pages' findings.
- `LITERAL` in Task 1 may read regex literals or apostrophes in hook code as strings and raise noise pairs — Task 1 — the measuring step reads the listed pairs before the threshold is fixed.

## Task 1: audit remembers its findings, and lists rule text said twice

**Files:**
- Modify: `scripts/docs-audit.js:488-1172` — `findingId`, `parseFound`, `diffFindings`, `recordFindings`, `findingsReport`, `lastFindings`; `--findings` and `--found` in `parseArgs` and `main`; `writeAudit` exported
- Modify: `scripts/memory-check.js` — shared `words`; `paragraphs`, `ruleFiles`, `pairKey`, `rulePairs`, `scanRules`, `rulesReport`, `judgeRule`; `--rules`, `--threshold`, `--judged`, `--why`
- Modify: `skills/fankeel-audit/SKILL.md` — audit.json shape; the findings brief and `--found`; `## Rule text said twice`; the Output's first lines
- Read: `lib/json.js` — `readText`, already imported by memory-check.js as `readFile`
- Read: `tests/tmp.js` — `tmp(prefix)`
- Read: `docs/90-agent/todo/audit-15.md` — 完成條件
- Read: `docs/90-agent/todo/dedup-1.md` — 要做 2-4, 完成條件
- Read: `docs/90-agent/judgements/2026-11-25-semantic-dedup-rules.md` — :75, :126, :180, :229-237
- Read: `docs/90-agent/judgements/2026-11-25-claude-cookbook-borrow.md` — :110
- Test: `tests/audit-findings.test.js`
- Test: `tests/memory-check.test.js`

**Interfaces:**
- Consumes: none
- Produces: `docs-audit.js --findings` printing `<id> <target> — <what>` per open finding, or `no findings recorded`; `docs-audit.js --found <file|->` printing `findings against the run of <date>:` (or `findings against no earlier run:`), then `known: <n>`, `resolved: <n>`, `new: <n>`, each with its rows; `memory-check.js --rules [--threshold <n>]` printing `  <key> <ratio> <a>:<line> × <b>:<line>` rows; `memory-check.js --judged <key> --why <text>` printing `judged: <key>` or `already judged: <key>`, exit 2 on an unknown key

**Dispatch:** implementer, opus — architectural floor.

1. Write the failing findings test.

In `tests/audit-findings.test.js`, write:

```js
'use strict';

// TODO audit-15: the audit remembers what its last run found, and the report
// opens with known, resolved and new (claude-cookbook-borrow.md:110).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const audit = require('../scripts/docs-audit.js');

const DAY1 = Date.parse('2026-11-25T00:00:00Z');
const DAY2 = Date.parse('2026-12-09T00:00:00Z');

test('findingId ignores line numbers, so a moved line is the same finding', () => {
  assert.equal(audit.findingId('docs/a.md:12'), audit.findingId('docs/a.md:40'));
  assert.notEqual(audit.findingId('docs/a.md:12'), audit.findingId('docs/b.md:12'));
  assert.match(audit.findingId('docs/a.md'), /^[0-9a-f]{8}$/);
});

test('parseFound reads finding lines and seen replies, and keeps two findings on one page apart', () => {
  const { found, seen } = audit.parseFound([
    '- docs/a.md:12 — names a flag that is gone',
    'docs/a.md:40 — a second claim on the same page',
    'seen 0123abcd fixed',
    '',
    'not a finding line',
  ].join('\n'));
  assert.equal(found.length, 2);
  assert.notEqual(found[0].id, found[1].id);
  assert.deepEqual(seen, { '0123abcd': 'fixed' });
});

test('two runs: the second report opens with known, resolved and new, and an id no reply names is doubt', () => {
  const root = tmp('fankeel-audit-findings-');
  const first = audit.recordFindings(root, 'docs/a.md:12 — gone flag\ndocs/b.md:3 — dead page\ndocs/c.md:9 — stale count\n', DAY1);
  assert.equal(first.fresh.length, 3);
  assert.equal(first.since, null);
  const ids = Object.fromEntries(first.fresh.map((f) => [f.target, f.id]));
  const second = audit.recordFindings(root, [
    'docs/a.md:14 — gone flag, two lines lower',
    'docs/d.md:1 — new orphan',
    'seen ' + ids['docs/b.md:3'] + ' fixed',
  ].join('\n'), DAY2);
  assert.deepEqual(second.known.map((f) => f.id), [ids['docs/a.md:12']]);
  assert.deepEqual(second.resolved.map((f) => f.id), [ids['docs/b.md:3']]);
  assert.deepEqual(second.fresh.map((f) => f.target), ['docs/d.md:1']);
  assert.deepEqual(second.doubt.map((f) => f.id), [ids['docs/c.md:9']]);
  const text = audit.findingsReport(second);
  const lines = text.split('\n');
  assert.equal(lines[0], 'findings against the run of 2026-11-25:');
  assert.ok(lines.indexOf('known: 2') > 0);
  assert.ok(lines.indexOf('known: 2') < lines.indexOf('resolved: 1'));
  assert.ok(lines.indexOf('resolved: 1') < lines.indexOf('new: 1'));
  assert.match(text, /docs\/c\.md:9 — stale count \(doubt — no reply named it\)/);
});

test('a resolved finding is not offered to the next brief', () => {
  const root = tmp('fankeel-audit-findings-');
  const first = audit.recordFindings(root, 'docs/a.md:1 — one\ndocs/b.md:1 — two\n', DAY1);
  const gone = first.fresh.find((f) => f.target === 'docs/b.md:1').id;
  audit.recordFindings(root, 'docs/a.md:1 — one\nseen ' + gone + ' fixed\n', DAY2);
  const listed = audit.main(['--root', root, '--findings'], DAY2).text.split('\n');
  assert.equal(listed.length, 1);
  assert.match(listed[0], /^[0-9a-f]{8} docs\/a\.md:1 — one$/);
});

test('audit.json keeps findings beside last and rejected, and --findings lists the open ones', () => {
  const root = tmp('fankeel-audit-findings-');
  fs.mkdirSync(path.join(root, '.fankeel'));
  const file = path.join(root, '.fankeel', 'audit.json');
  fs.writeFileSync(file, JSON.stringify({ last: '2026-11-01', rejected: [{ target: 'x.js', kind: 'cut', date: '2026-11-01', why: '' }] }));
  audit.recordFindings(root, 'docs/a.md:1 — one\n', DAY1);
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(data.last, '2026-11-01');
  assert.equal(data.rejected.length, 1);
  assert.equal(data.findingsAt, '2026-11-25');
  assert.deepEqual(data.findings.map((f) => [f.target, f.state, f.first]), [['docs/a.md:1', 'open', '2026-11-25']]);
  const out = audit.main(['--root', root, '--findings'], DAY2);
  assert.deepEqual(out, { text: data.findings[0].id + ' docs/a.md:1 — one', code: 0 });
});

test('--found reads a file and prints the three lists; an empty --found is refused', () => {
  const root = tmp('fankeel-audit-findings-');
  assert.equal(audit.main(['--root', root, '--findings'], DAY1).text, 'no findings recorded');
  const file = path.join(root, 'found.txt');
  fs.writeFileSync(file, 'docs/a.md:1 — one\n');
  const out = audit.main(['--root', root, '--found', file], DAY1);
  assert.equal(out.code, 0);
  assert.match(out.text, /^findings against no earlier run:$/m);
  assert.match(out.text, /^known: 0$/m);
  assert.match(out.text, /^new: 1$/m);
  assert.equal(audit.main(['--root', root, '--found'], DAY1).code, 2);
  assert.equal(audit.main(['--root', root, '--found', path.join(root, 'missing.txt')], DAY1).code, 2);
});

test('the audit skill sends the last ids in every brief and opens the report with the three lists', () => {
  const skill = fs.readFileSync(path.join(__dirname, '..', 'skills', 'fankeel-audit', 'SKILL.md'), 'utf8').replace(/\s+/g, ' ');
  assert.match(skill, /scripts\/docs-audit\.js --findings/);
  assert.match(skill, /`seen <id> fixed` or `seen <id> still`/);
  assert.match(skill, /An id no reply names is `doubt`/);
  assert.match(skill, /scripts\/docs-audit\.js --found <file>/);
  assert.match(skill, /known, resolved and new lists; they open the report/);
});
```

2. Run it and watch it fail.

```sh
node --test tests/audit-findings.test.js
```

Expected: every test fails with `audit.findingId is not a function` or a missing skill line.

3. Write the findings half of `scripts/docs-audit.js`.

In `scripts/docs-audit.js`, below `rejectRun` (after line 531), add:

```js
// TODO audit-15 (claude-cookbook-borrow.md:110): what the last run found, so
// this run's report opens with what is still there, what went and what is
// new. A finding's id is its target with line numbers taken out, so a page
// whose claim moved two lines is the same finding; a second finding on the
// same bare target is told apart by `#2`. A reviewer's brief carries the
// last ids, and its reply says `seen <id> fixed` or `seen <id> still`: an id
// the run did not find again and no reply named is `doubt`, never resolved.
const FOUND_LINE = /^(.+?)\s+—\s+(.+)$/;
const SEEN_LINE = /^seen\s+([0-9a-f]{8})\s+(fixed|still)\b/;
const bareTarget = (target) => String(target).trim().replace(/:\d+(?:-\d+)?/g, '');

function findingId(target) {
    return require('node:crypto').createHash('sha1').update(bareTarget(target)).digest('hex').slice(0, 8);
}

function parseFound(text) {
    const found = [];
    const seen = {};
    const count = new Map();
    for (const raw of String(text).split(/\r?\n/)) {
        const line = raw.trim().replace(/^-\s+/, '');
        if (!line) continue;
        const s = SEEN_LINE.exec(line);
        if (s) {
            seen[s[1]] = s[2];
            continue;
        }
        const f = FOUND_LINE.exec(line);
        if (!f) continue;
        const target = f[1].trim();
        const n = (count.get(bareTarget(target)) || 0) + 1;
        count.set(bareTarget(target), n);
        found.push({ id: findingId(n === 1 ? target : target + '#' + n), target, what: f[2].trim() });
    }
    return { found, seen };
}

function diffFindings(prior, found, seen) {
    const open = (Array.isArray(prior) ? prior : []).filter((p) => p && p.id && p.state !== 'resolved');
    const before = new Set(open.map((p) => p.id));
    const now = new Set(found.map((f) => f.id));
    const known = found.filter((f) => before.has(f.id));
    const fresh = found.filter((f) => !before.has(f.id));
    const resolved = [];
    const doubt = [];
    for (const p of open) {
        if (now.has(p.id)) continue;
        if (seen[p.id] === 'fixed') resolved.push(p);
        else if (seen[p.id] === 'still') known.push(p);
        else doubt.push(p);
    }
    return { known, resolved, fresh, doubt };
}

// The resolved are kept one run, so the next report can say they went; the
// run after drops them.
function recordFindings(root, text, at) {
    const data = readAudit(root);
    const prior = Array.isArray(data.findings) ? data.findings : [];
    const { found, seen } = parseFound(text);
    const d = diffFindings(prior, found, seen);
    const date = new Date(at).toISOString().slice(0, 10);
    const firstOf = new Map(prior.filter((p) => p && p.id).map((p) => [p.id, p.first]));
    const keep = (f, state) => ({ id: f.id, target: f.target, what: f.what, state, first: firstOf.get(f.id) || date });
    const since = typeof data.findingsAt === 'string' ? data.findingsAt : null;
    data.findings = [
        ...d.known.map((f) => keep(f, 'open')),
        ...d.fresh.map((f) => keep(f, 'open')),
        ...d.doubt.map((f) => keep(f, 'doubt')),
        ...d.resolved.map((f) => keep(f, 'resolved')),
    ];
    data.findingsAt = date;
    writeAudit(root, data);
    return Object.assign(d, { since });
}

function findingsReport(d) {
    const row = (f, tag) => '  ' + f.id + ' ' + f.target + ' — ' + f.what + (tag ? ' (' + tag + ')' : '');
    return [
        'findings against ' + (d.since ? 'the run of ' + d.since : 'no earlier run') + ':',
        'known: ' + (d.known.length + d.doubt.length),
        ...d.known.map((f) => row(f)),
        ...d.doubt.map((f) => row(f, 'doubt — no reply named it')),
        'resolved: ' + d.resolved.length,
        ...d.resolved.map((f) => row(f)),
        'new: ' + d.fresh.length,
        ...d.fresh.map((f) => row(f)),
    ].join('\n');
}

function lastFindings(root) {
    const all = readAudit(root).findings;
    const open = (Array.isArray(all) ? all : []).filter((f) => f && f.id && f.state !== 'resolved');
    return open.length ? open.map((f) => f.id + ' ' + f.target + ' — ' + f.what).join('\n') : 'no findings recorded';
}
```

4. Wire the two flags.

In `scripts/docs-audit.js` `parseArgs`, replace the `TAKES_VALUE` line (line 1101) with:

```js
    const TAKES_VALUE = new Set(['--root', '--since', '--batch', '--reject', '--kind', '--why', '--found']);
```

In `scripts/docs-audit.js` `parseArgs`, replace the `reject:`/`kind:`/`why:` options line (line 1117) with:

```js
            reject: { type: 'string' }, kind: { type: 'string' }, why: { type: 'string' },
            found: { type: 'string' }, findings: { type: 'boolean' },
```

In `scripts/docs-audit.js` `parseArgs`, below `why: typeof values.why === 'string' ? values.why : '',` (line 1137), add:

```js
        // `--found` given with no value comes back `true`; '' is refused in main().
        found: values.found === undefined ? null : (typeof values.found === 'string' ? values.found : ''),
        findings: Boolean(values.findings),
```

In `scripts/docs-audit.js` `main`, replace the destructuring line (line 1142) with:

```js
    const { root, since, settled, quiet, batches: listing, batch, record, reject, kind, why, found, findings } = parseArgs(argv);
```

In `scripts/docs-audit.js` `main`, below the `--reject` branch's closing brace (after line 1151), add:

```js
    // Not a run either: --findings prints the last run's open ids for the
    // briefs, --found records this run's at its end and prints the lists.
    if (findings) return { text: lastFindings(root), code: 0 };
    if (found !== null) {
        let text;
        try {
            text = found === '-' ? fs.readFileSync(0, 'utf8') : (found ? fs.readFileSync(path.resolve(found), 'utf8') : null);
        } catch {
            text = null;
        }
        if (text === null) return { text: 'docs-audit: --found <file|-> — one `<target> — <what>` per line, then the `seen <id> fixed|still` replies', code: 2 };
        return { text: findingsReport(recordFindings(root, text, at)), code: 0 };
    }
```

In `scripts/docs-audit.js`, replace the `module.exports` line (line 1172) with:

```js
module.exports = { sweep, report, main, parseArgs, defects, pointsAt, DEFAULT_SINCE, batches, recordRun, readAudit, writeAudit, rejectRun, BATCH_PAGES, staleFlows, findingId, parseFound, diffFindings, recordFindings, findingsReport, lastFindings };
```

5. Run it: the six code tests pass, the skill test still fails.

```sh
node --test tests/audit-findings.test.js
```

6. Write the failing rule-text tests.

In `tests/memory-check.test.js`, replace the require block (lines 10-13) with:

```js
const {
  scan, report, main, projectSlug, memoryDir, parseArgs, indexEntries, citations, lastCommit,
  wikiLinks, wordSet, jaccard, similarPairs, SIMILAR,
  words, paragraphs, scanRules, rulesReport, RULE_CAP,
} = require('../scripts/memory-check.js');
```

In `tests/memory-check.test.js`, at the end of the file, add:

```js
// TODO dedup-1: paragraphs of the plugin's own rule text, compared across
// files (semantic-dedup-rules.md:229-237).
const TABLE = [
  '| Class | Route | What it means |',
  '|---|---|---|',
  '| fix | survey, build, verify, land | a defect with a known cause and a test that reproduces it |',
  '| feature | survey, design, plan, build, verify, land | new behaviour the user can see |',
].join('\n');

function seedRules(root, files) {
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), text);
  }
}

test('words is the word split wordSet uses, on any text', () => {
  assert.deepEqual([...words('Run it on Edge. 中文')].sort(), ['edge', 'run', '中', '文'].sort());
});

test('paragraphs splits markdown on blank lines and skips frontmatter, fences and short ones', () => {
  const text = '---\nname: x\ndescription: ' + 'long '.repeat(30) + '\n---\n\n# Title\n\n' + TABLE
    + '\n\n```js\n' + 'const x = 1; '.repeat(10) + '\n```\n\nshort line\n';
  const out = paragraphs('skills/one/SKILL.md', text);
  assert.equal(out.length, 1);
  assert.equal(out[0].line, 8);
  assert.match(out[0].text, /^\| Class \| Route/);
});

test('paragraphs joins the string literals of consecutive hook lines and skips comments', () => {
  const text = [
    "// don't read this comment as a string; it's long enough to count if it were one at all",
    "const msg = 'The return cap was reached: the agent stopped before its report, ' +",
    "    'so read its transcript rather than dispatching it again.';",
    '',
    "const short = 'x';",
  ].join('\n');
  const out = paragraphs('hooks/h.js', text);
  assert.deepEqual(out.map((p) => p.line), [2]);
  assert.match(out[0].text, /^The return cap was reached: .*dispatching it again\.$/);
});

test('scanRules lists one table said in two skills, never a pair inside one file, and --rules does not fail', () => {
  const root = tmpProject();
  seedRules(root, {
    'skills/one/SKILL.md': '# One\n\n' + TABLE + '\n',
    'skills/two/SKILL.md': '# Two\n\n' + TABLE + '\n',
    'agents/a.md': '# A\n\n' + TABLE + '\n',
    'hooks/h.js': "const s = 'A sentence about something else entirely, long enough to be a paragraph of its own here.';\n",
  });
  const r = scanRules(root);
  assert.equal(r.files, 4);
  assert.equal(r.paragraphs, 4);
  assert.equal(r.over, 3);
  assert.ok(r.pairs.every((p) => p.a.file !== p.b.file));
  assert.match(rulesReport(r), /^ {2}[0-9a-f]{10} 1\.00 skills\/one\/SKILL\.md:3 × skills\/two\/SKILL\.md:3$/m);
  assert.equal(main(['--root', root, '--rules']).code, 0);
});

test('scanRules lists at most RULE_CAP pairs and counts the rest', () => {
  const root = tmpProject();
  const files = {};
  for (let i = 0; i < 6; i++) files['skills/s' + i + '/SKILL.md'] = TABLE + '\n';
  seedRules(root, files);
  const r = scanRules(root);
  assert.equal(r.over, 15);
  assert.equal(r.pairs.length, RULE_CAP);
  assert.equal(r.more, 15 - RULE_CAP);
  assert.match(rulesReport(r), /^15 pairs at or above it, 0 judged earlier, 3 more not listed:$/m);
});

test('a pair judged deliberate is not listed again until one side changes', () => {
  const root = tmpProject();
  seedRules(root, { 'skills/one/SKILL.md': '# One\n\n' + TABLE + '\n', 'skills/two/SKILL.md': '# Two\n\n' + TABLE + '\n' });
  const [pair] = scanRules(root).pairs;
  const out = main(['--root', root, '--judged', pair.key, '--why', 'the router repeats it on purpose'], Date.parse('2026-11-25T00:00:00Z'));
  assert.deepEqual(out, { text: 'judged: ' + pair.key, code: 0 });
  const again = scanRules(root);
  assert.equal(again.pairs.length, 0);
  assert.equal(again.judgedEarlier, 1);
  const data = JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'audit.json'), 'utf8'));
  assert.deepEqual(data.judged, [{
    key: pair.key, a: 'skills/one/SKILL.md:3', b: 'skills/two/SKILL.md:3',
    why: 'the router repeats it on purpose', date: '2026-11-25',
  }]);
  assert.equal(main(['--root', root, '--judged', pair.key, '--why', 'x']).text, 'already judged: ' + pair.key);
  assert.equal(main(['--root', root, '--judged', 'ffffffffff']).code, 2);
  assert.equal(main(['--root', root, '--judged']).code, 2);
  seedRules(root, { 'skills/two/SKILL.md': '# Two\n\n' + TABLE + ' and one more cell\n' });
  assert.equal(scanRules(root).pairs.length, 1);
});
```

7. Run it and watch the new tests fail.

```sh
node --test tests/memory-check.test.js
```

Expected: `words is not a function` and the like; the older tests still pass.

8. Write the rule-text half of `scripts/memory-check.js`.

In `scripts/memory-check.js`, below `const cp = require('node:child_process');` (line 27), add:

```js
const { createHash } = require('node:crypto');
const { readAudit, writeAudit } = require('./docs-audit.js');
```

In `scripts/memory-check.js`, replace `wordSet` (lines 61-65) with:

```js
// The word split every similarity here shares: memory files whole, and the
// rule paragraphs below.
function words(text) {
    return new Set(String(text).toLowerCase().match(WORD) || []);
}

function wordSet(text) {
    const fm = docs.frontmatter(text) || {};
    const body = String(text).replace(FRONT, '');
    return words([fm.name || '', fm.description || '', body].join(' '));
}
```

In `scripts/memory-check.js`, below `similarPairs` (after line 87), add:

```js
// TODO dedup-1 (semantic-dedup-rules.md:75, :229-237): the same words and the
// same jaccard over paragraphs of the plugin's own rule text — every
// skills/*/SKILL.md, agents/*.md and the string literals of hooks/* —
// compared across files, never within one. A paragraph is 80 characters or
// more, as the judge's measurement counted them. Listed, never failing, at
// most RULE_CAP a run as docs-audit.js lists its pairs. A pair the audit's
// reader judged deliberate or only related is kept in .fankeel/audit.json
// `judged` under a key of both paragraphs' text, so it is not listed again
// until one side changes.
// RULE_SIMILAR: the judge's 0.6 was TF-IDF cosine and Jaccard was never
// measured on its own (dedup-1.md:30); the value below is the one measured at
// build over this repository, with the counts it saw written here.
const RULE_CAP = 12;
const RULE_SIMILAR = 0.5;
const PARA_MIN = 80;
const LITERAL = /(['"`])((?:\\.|(?!\1)[^\\\n])*)\1/g;
const COMMENT = /^\s*(?:\/\/|\/?\*)/;

function paragraphs(rel, text) {
    const out = [];
    let start = -1;
    let buf = [];
    const flush = () => {
        const joined = buf.join(' ').trim();
        if (joined.length >= PARA_MIN) out.push({ file: rel, line: start + 1, text: joined });
        start = -1;
        buf = [];
    };
    const add = (i, s) => {
        if (start < 0) start = i;
        buf.push(s);
    };
    const lines = String(text).split(/\r?\n/);
    if (/\.(?:[cm]?js|ts)$/.test(rel)) {
        lines.forEach((l, i) => {
            if (COMMENT.test(l)) return flush();
            const lits = [];
            LITERAL.lastIndex = 0;
            let m;
            while ((m = LITERAL.exec(l)) !== null) lits.push(m[2]);
            if (lits.length) add(i, lits.join(''));
            else flush();
        });
        flush();
        return out;
    }
    let front = lines[0] === '---';
    let fence = false;
    lines.forEach((l, i) => {
        if (front) {
            if (i > 0 && l === '---') front = false;
            return;
        }
        if (/^\s*(?:```|~~~)/.test(l)) {
            flush();
            fence = !fence;
            return;
        }
        if (fence) return;
        if (l.trim()) add(i, l.trim());
        else flush();
    });
    flush();
    return out;
}

function ruleFiles(root) {
    const entries = (dir) => {
        try {
            return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
        } catch {
            return [];
        }
    };
    const out = [];
    for (const d of entries('skills')) if (d.isDirectory() && fs.existsSync(path.join(root, 'skills', d.name, 'SKILL.md'))) out.push('skills/' + d.name + '/SKILL.md');
    for (const f of entries('agents')) if (f.isFile() && f.name.endsWith('.md')) out.push('agents/' + f.name);
    for (const f of entries('hooks')) if (f.isFile() && /\.(?:[cm]?js|ts)$/.test(f.name)) out.push('hooks/' + f.name);
    return out;
}

function pairKey(a, b) {
    const sides = [a.file + '\n' + a.text, b.file + '\n' + b.text].sort();
    return createHash('sha1').update(sides.join('\u0000')).digest('hex').slice(0, 10);
}

function rulePairs(paras, threshold) {
    const sets = paras.map((p) => words(p.text));
    const out = [];
    for (let i = 0; i < paras.length; i++) {
        for (let j = i + 1; j < paras.length; j++) {
            if (paras[i].file === paras[j].file) continue;
            const ratio = jaccard(sets[i], sets[j]);
            if (ratio < threshold) continue;
            out.push({ key: pairKey(paras[i], paras[j]), ratio, a: paras[i], b: paras[j] });
        }
    }
    return out.sort((x, y) => y.ratio - x.ratio || x.key.localeCompare(y.key));
}

function scanRules(root, threshold = RULE_SIMILAR) {
    const files = ruleFiles(root);
    const paras = [];
    for (const rel of files) {
        const text = readFile(path.join(root, rel));
        if (text !== null) paras.push(...paragraphs(rel, text));
    }
    const all = rulePairs(paras, threshold);
    const judged = readAudit(root).judged;
    const done = new Set((Array.isArray(judged) ? judged : []).map((e) => e && e.key).filter(Boolean));
    const open = all.filter((p) => !done.has(p.key));
    return {
        files: files.length, paragraphs: paras.length, threshold, all, over: all.length,
        judgedEarlier: all.length - open.length, pairs: open.slice(0, RULE_CAP), more: Math.max(0, open.length - RULE_CAP),
    };
}

const where = (p) => p.file + ':' + p.line;

function rulesReport(r) {
    const lines = ['fankeel memory-check --rules — ' + r.paragraphs + ' paragraphs in ' + r.files + ' files, threshold ' + r.threshold];
    lines.push(r.over + (r.over === 1 ? ' pair' : ' pairs') + ' at or above it, ' + r.judgedEarlier + ' judged earlier'
        + (r.more ? ', ' + r.more + ' more not listed' : '') + ':');
    for (const p of r.pairs) lines.push('  ' + p.key + ' ' + p.ratio.toFixed(2) + ' ' + where(p.a) + ' × ' + where(p.b));
    if (!r.pairs.length) lines.push('  none');
    return lines.join('\n');
}

function judgeRule(root, key, why, at, threshold = RULE_SIMILAR) {
    const pair = scanRules(root, threshold).all.find((p) => p.key === key);
    if (!pair) return { ok: false };
    const data = readAudit(root);
    const judged = Array.isArray(data.judged) ? data.judged : [];
    if (judged.some((e) => e && e.key === key)) return { ok: true, added: false };
    judged.push({ key, a: where(pair.a), b: where(pair.b), why: why || '', date: new Date(at).toISOString().slice(0, 10) });
    data.judged = judged;
    writeAudit(root, data);
    return { ok: true, added: true };
}
```

9. Wire the flags.

In `scripts/memory-check.js` `parseArgs`, replace the `options:` line (line 264) with:

```js
        options: {
            root: { type: 'string' }, 'config-dir': { type: 'string' }, quiet: { type: 'boolean' },
            rules: { type: 'boolean' }, threshold: { type: 'string' }, judged: { type: 'string' }, why: { type: 'string' },
        },
```

In `scripts/memory-check.js` `parseArgs`, below `quiet: Boolean(values.quiet),` (line 269), add:

```js
        rules: Boolean(values.rules),
        threshold: Number(values.threshold) > 0 && Number(values.threshold) <= 1 ? Number(values.threshold) : RULE_SIMILAR,
        // `--judged` given with no value comes back `true`; '' is refused in main().
        judged: values.judged === undefined ? null : (typeof values.judged === 'string' ? values.judged.trim() : ''),
        why: typeof values.why === 'string' ? values.why : '',
```

In `scripts/memory-check.js`, replace the first two lines of `main` (lines 273-274) with:

```js
function main(argv, now) {
    const { root, configDir, quiet, rules, threshold, judged, why } = parseArgs(argv);
    if (judged !== null) {
        if (!judged) return { text: 'memory-check: --judged <key> --why <text>', code: 2 };
        const done = judgeRule(root, judged, why, typeof now === 'number' ? now : Date.now(), threshold);
        if (!done.ok) return { text: 'memory-check: no pair ' + judged + ' at or above ' + threshold, code: 2 };
        return { text: (done.added ? 'judged: ' : 'already judged: ') + judged, code: 0 };
    }
    if (rules) return { text: rulesReport(scanRules(root, threshold)), code: 0 };
```

In `scripts/memory-check.js`, replace the `module.exports` line (line 287) with:

```js
module.exports = { scan, report, parseArgs, main, projectSlug, memoryDir, indexEntries, citations, lastCommit, wikiLinks, words, wordSet, jaccard, similarPairs, SIMILAR, paragraphs, ruleFiles, pairKey, rulePairs, scanRules, rulesReport, judgeRule, RULE_CAP, RULE_SIMILAR };
```

10. Run it and watch it pass.

```sh
node --test tests/memory-check.test.js
```

11. Measure the threshold on this repository, not a guess (dedup-1.md:30).

```sh
node scripts/memory-check.js --rules --threshold 0.3
node scripts/memory-check.js --rules --threshold 0.4
node scripts/memory-check.js --rules --threshold 0.5
node scripts/memory-check.js --rules --threshold 0.6
```

Read the twelve listed at each. Keep the highest threshold whose list still holds the Class/Route pair (the fankeel skill against the fankeel-survey skill) and the context.md pair (the judge agent against the reviewer or verifier agent). Set `RULE_SIMILAR` to it, and under the `RULE_SIMILAR:` comment add one line with the date and the four `<n> pairs at or above it` counts as printed. If the value changes from 0.5, rerun step 10. Quote the chosen run's output in the hand-back; the land run repeats it with `--root F:/ymlab/fankeel-dist` after the release (dedup-1.md:35).

12. Write the audit skill text.

In `skills/fankeel-audit/SKILL.md`, replace lines 55-57 (`` `--record` writes `.fankeel/audit.json` `` … `That line is the whole reminder.`) with:

```md
`--record` writes `.fankeel/audit.json` — `{ "last": "<date>" }`, committed —
and `orient`'s `todo:` block says `audit: N 天未跑` once that is more than 14
days old. That line is the whole reminder. The same file keeps `rejected`
(below), `findings` — what the last run found, each
`{ id, target, what, state, first }`, written by `--found` — and `judged`,
the rule-text pairs already read (`## Rule text said twice`).
```

In `skills/fankeel-audit/SKILL.md`, below the paragraph ending `quote that line with the rest of its output.` (line 273), add:

```md
**What the last run found is checked, not forgotten.** Before the readers
and the three reviewers go out, run
`node <plugin>/scripts/docs-audit.js --findings` and put its lines in each
brief, one `<id> <target> — <what>` per line, with the instruction: for
every id on the list, return `seen <id> fixed` or `seen <id> still`.
An id no reply names is `doubt`, never `fixed`
(claude-cookbook-borrow.md:110). At the end of the run, write this run's
findings to a file in the task's build directory, one `<target> — <what>`
per line, then the `seen` lines that came back, and run
`node <plugin>/scripts/docs-audit.js --found <file>`. It writes `findings`
into `.fankeel/audit.json` and prints the known, resolved and new lists;
they open the report.
```

In `skills/fankeel-audit/SKILL.md`, above `## The adversary` (line 275), add:

```md
## Rule text said twice

`node <plugin>/scripts/memory-check.js --rules` compares paragraphs of
`skills/*/SKILL.md`, `agents/*.md` and the string literals in `hooks/*`
across files, and lists at most 12 pairs, highest first, as
`<key> <ratio> <a>:<line> × <b>:<line>`. It lists and never fails. A pair
already judged is left out and counted in `judged earlier: <n>`.

Send one `fankeel:fankeel-reader` per pair, several in one response
(`dispatch.inflight`), on the profile's `dispatch.floor`. Each reader opens
both lines and the code or setting each one describes, never the two
paragraphs alone: `eight by default` in fankeel-build against an unlimited
inflight is a project setting over the `lib/profile.js` default, not a
contradiction. It returns one label and the `path:line` it stands on:

| label | what follows |
|---|---|
| `duplicate` | the side closest to the code stays; the other becomes a pointer to it, offered at the gate |
| `contradiction` | the user settles which side holds, at the gate; nothing is edited before |
| `deliberate` | `node <plugin>/scripts/memory-check.js --judged <key> --why "<reason>"`, so it is not listed again |
| `related` | the same `--judged`, with `--why related` |
```

In `skills/fankeel-audit/SKILL.md` `## Output`, inside its fence, above the first line `node <plugin>/scripts/docs-check.js`, add:

```md
node <plugin>/scripts/docs-audit.js --found <file>
<its known, resolved and new lists, quoted>

node <plugin>/scripts/memory-check.js --rules
<its pairs, quoted, each with the reader's label>

```

13. Run both tests and the checks on the changed page.

```sh
node --test tests/audit-findings.test.js tests/memory-check.test.js
node scripts/skills-check.js
node scripts/docs-check.js
```

Expected: both test files pass; skills-check prints no line for `--findings`, `--found`, `--rules` or `--judged`; docs-check lists nothing on `skills/fankeel-audit/SKILL.md`.

14. Commit.

```sh
git add scripts/docs-audit.js scripts/memory-check.js skills/fankeel-audit/SKILL.md tests/audit-findings.test.js tests/memory-check.test.js
git commit -m "feat: audit keeps its findings, lists rule text said twice (audit-15, dedup-1)"
```

## Task 2: build's review carries the stage-registry rerun and the title on cut text

**Files:**
- Modify: `skills/fankeel-build/SKILL.md:393-416` — Part 3 of the per-task review brief, two checks
- Modify: `agents/fankeel-reviewer.md:16-28` — `## Job`, the same two checks
- Read: `tests/stage-registry.test.js` — the test the checks name
- Read: `scripts/stage-registry.js` — writes `skills/registry.json`, so only the implementer runs it
- Read: `lib/probes/stress.js` — `cutNoTitle`, the probe the check names
- Read: `docs/90-agent/todo/build-22.md` — 要做, 完成條件
- Test: `tests/build-review-checks.test.js`

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, opus — architectural floor.

1. Write the failing test.

In `tests/build-review-checks.test.js`, write:

```js
'use strict';

// TODO build-22: verify twice sent back what build's review missed — a stale
// skills/registry.json after a SKILL.md edit, and ellipsis-cut text with no
// title. Both checks are written into the review, and this pins the sentences.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\s+/g, ' ');
const BUILD = 'skills/fankeel-build/SKILL.md';
const REVIEWER = 'agents/fankeel-reviewer.md';

for (const rel of [BUILD, REVIEWER]) {
  test(rel + ' sends a diff touching a SKILL.md, or a task that ran docs-moved.js, through the stage-registry test', () => {
    const text = read(rel);
    assert.match(text, /touches a `skills\/\*\/SKILL\.md`, or its task ran `docs-moved\.js`/);
    assert.match(text, /`node --test tests\/stage-registry\.test\.js`/);
    assert.match(text, /`node scripts\/stage-registry\.js`/);
  });

  test(rel + ' asks every truncate, text-ellipsis or line-clamp element for a title or a wrap', () => {
    const text = read(rel);
    assert.match(text, /`truncate`, `text-ellipsis` or `line-clamp`/);
    assert.match(text, /carries a `title` with the full text, or the text wraps/);
  });
}

test('the build review names the stress probe that lists cut text with no title, and the probe exists', () => {
  assert.match(read(BUILD), /`cutNoTitle` \(`lib\/probes\/stress\.js`\)/);
  assert.match(fs.readFileSync(path.join(ROOT, 'lib', 'probes', 'stress.js'), 'utf8'), /function cutNoTitle\(/);
});
```

2. Run it and watch it fail.

```sh
node --test tests/build-review-checks.test.js
```

3. Write the build skill's two checks.

In `skills/fankeel-build/SKILL.md`, below the Part 3 line ending `scrollWidth <= clientWidth); a clipped title is a finding.` (line 412), add, at the same five-space indent as the lines around it:

```md
     Where the diff touches a `skills/*/SKILL.md`, or its task ran `docs-moved.js`,
     run `node --test tests/stage-registry.test.js`: red means
     `skills/registry.json` was not regenerated with
     `node scripts/stage-registry.js`, and that is a finding (build-22).
     Every element the diff adds or changes with `truncate`, `text-ellipsis` or
     `line-clamp` carries a `title` with the full text, or the text wraps; one
     with neither is a finding, since a touch screen has nowhere to read the
     rest. On a render the stress probe's `cutNoTitle` (`lib/probes/stress.js`)
     lists them.
```

4. Write the reviewer's two checks.

In `agents/fankeel-reviewer.md` `## Job`, below the paragraph beginning `When a diff rewrites the wording of a rule` (line 28), add:

```md
When a diff touches a `skills/*/SKILL.md`, or its task ran `docs-moved.js`,
run `node --test tests/stage-registry.test.js`; red means
`skills/registry.json` was not regenerated with
`node scripts/stage-registry.js` — the implementer runs that, you never do —
and it is this diff's finding. Every element the diff adds or changes with
`truncate`, `text-ellipsis` or `line-clamp` carries a `title` with the full
text, or the text wraps; one with neither is a finding.
```

5. Run it and watch it pass; the registry stays fresh.

```sh
node --test tests/build-review-checks.test.js tests/stage-registry.test.js
node scripts/docs-check.js
```

Expected: both pass (no `**Done when**` sentence moved); docs-check lists nothing on the two changed pages.

6. Commit.

```sh
git add skills/fankeel-build/SKILL.md agents/fankeel-reviewer.md tests/build-review-checks.test.js
git commit -m "feat: build review reruns the stage-registry test and wants a title on cut text (build-22)"
```

## Task 3: the user settles the dependency-rule pair

**Files:**
- Modify: `skills/fankeel-design/SKILL.md:70-78` — rung 5, only if the user says the two are not deliberate and the implementer's wording holds
- Modify: `agents/fankeel-implementer.md:50-58` — rung 5, if the user says deliberate (the pointer) or that the design's wording holds
- Modify: `.fankeel/audit.json` — `judged` gains the pair's key, written by `memory-check.js --judged` in step 2, only if the user says deliberate
- Read: `scripts/memory-check.js` — `--rules` and `--judged`, from Task 1
- Read: `docs/90-agent/judgements/2026-11-25-semantic-dedup-rules.md` — :180-182, the pair as the judge read it

**Interfaces:**
- Consumes: `memory-check.js --rules [--threshold <n>]` and `memory-check.js --judged <key> --why <text>` from Task 1
- Produces: none

**Dispatch:** user — only the user can say whether `skills/fankeel-design/SKILL.md:76` and `agents/fankeel-implementer.md:57` differ on purpose (dedup-1.md:29, semantic-dedup-rules.md:182).

1. Show the user both lines, as they read now:

```text
skills/fankeel-design/SKILL.md:76   5. A dependency does it — one the project already has before a new one.
agents/fankeel-implementer.md:57    5. A dependency the project already has does it. Never add one.
```

and ask, in one question: deliberate (design may choose a new dependency, the implementer never adds one), the design's wording holds for both, or the implementer's holds for both.

2. Deliberate: in `agents/fankeel-implementer.md`, replace line 57 with the pointer, so the difference reads as intended rather than as drift:

```md
5. A dependency the project already has does it. Never add one — a new
   dependency is the design's call (`skills/fankeel-design/SKILL.md`, rung 5).
```

Then find the pair's key and record it as judged:

```sh
node scripts/memory-check.js --rules --threshold 0.2
node scripts/memory-check.js --judged <the key on the fankeel-design × fankeel-implementer row> --why "deliberate: design may pick a new dependency, the implementer never adds one (user, 2026-11-25)"
```

If no row pairs the two files at 0.2, there is nothing to record: say so.

3. The design's wording holds for both: in `agents/fankeel-implementer.md`, replace line 57 with:

```md
5. A dependency does it — one the project already has before a new one.
```

4. The implementer's wording holds for both: in `skills/fankeel-design/SKILL.md`, replace line 76 with:

```md
5. A dependency the project already has does it. Never add one.
```

5. Whichever was picked, run the tests that read these pages and commit with the user's answer quoted:

```sh
node --test tests/skills.test.js tests/stage-registry.test.js
git add skills/fankeel-design/SKILL.md agents/fankeel-implementer.md .fankeel/audit.json
git commit -m "docs: dependency rung settled by the user (dedup-1)"
```

## Coverage

| promise | task |
|---|---|
| audit-15: audit.json keeps findings; the audit report opens with known / resolved / new, and the reviewer's brief carries the last run's ids (claude-cookbook-borrow.md:110). | Task 1 |
| dedup-1: all five steps. Step 1 settles the pairs already found, the design/implementer pair asked of the user at build as a `user` dispatch | Task 3 (design/implementer pair only). Left open, dedup-1 stays open after land: the Class/Route pair (`skills/fankeel/SKILL.md:141` × `skills/fankeel-survey/SKILL.md:294`), the land-table pair (`skills/fankeel/SKILL.md:294` × `skills/fankeel-land/SKILL.md:238`), the context.md paragraph in the agent files, and the hooks pair (`hooks/agent-end.js:75` × `hooks/budget.js:109`) — `--rules` lists them at the next audit. `skills/fankeel/SKILL.md` stays untouched in this plan, though it is in J's owns cell. |
| then scripts/memory-check.js compares paragraphs across skills, agents and hook text, at most 12 pairs, skipping a baseline list of pairs already judged | Task 1 |
| audit sends one reader per pair with the four labels and the slimmer sorts into three | Task 1 (audit reader and labels). Left open, dedup-1 stays open after land: the slimmer's three-way sort (dedup-1.md:33) — `agents/fankeel-slimmer.md` is in no owns cell. |
| the threshold is measured at build, not guessed (semantic-dedup-rules.md:75, :126, :180, :229-237). | Task 1, step 11 (on this source checkout). Left open, dedup-1 stays open after land: the paragraph run on fankeel-dist (dedup-1.md:35) waits for the release. |
| build-22: skills/fankeel-build/SKILL.md and agents/fankeel-reviewer.md carry the stage-registry rerun and the cutNoTitle check, pinned by a test. | Task 2 |
| Each plan task's brief names its TODO file and every judgement line this spec cites for it | Tasks 1-3, each task's `Read:` lines and the Upstream list under the header |
