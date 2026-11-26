---
status: design-intent
task: task-20261126T144538
date: 2026-11-26
---

# TODO 全表盤點 — group A why Implementation Plan

**Goal:** land why-3 (term groups with aliases), why-4 (`--files`, one ranked row per file) and judge-10 (judgement `related:`, copied by `judge.js record` and read back by `why.js <judgement path>`).
**Architecture:** `scripts/why.js` turns each positional into a group of comma-joined aliases; pages need one alias of every group, and the git side runs `-i -E --all-match` with one escaped `--grep=(a|b)` per group. `--files` reuses the same per-group hit test, keeps every page that hits at least one group and sorts it by groups hit, title-or-pick hit, hit lines, date. `scripts/judge.js` reads a brief's `related:` header line as it reads `sources:` and writes it into the frontmatter verbatim; `why.js` asked about a judgement path lists the judgements whose frontmatter `related:` names it.
**Tech Stack:** Node >=22.13 (`package.json` `engines`), CommonJS, `node:test`, `node:util` `parseArgs`, git CLI; no dependencies.
**Spec:** [survey.md](../records/task-20261126T144538/survey.md) — Ready why-3, why-4, judge-10; the entries cite judgement [2026-11-26-qmd-local-search.md](../judgements/2026-11-26-qmd-local-search.md) §七 :245-258, which is the spec text where they differ.
**Planned at:** cf4e5fd27

## Global Constraints

- Zero dependencies: `package.json` has no `dependencies` key, and the user answered「不要，維持零依賴」(judgement 2026-11-26-qmd-local-search.md:313) — nothing added to `package.json`, no external program besides `git`.
- Not borrowed (judgement :228): no `--json`, no `--min-score`, no score threshold; no synonym table this round (:174, user answer :312).
- Four-space indent, `'use strict';`, single quotes, as in `scripts/why.js` and `scripts/judge.js`.
- The default output of `why.js` (no `--files`) stays byte-for-byte what `format()` prints today for a query with no comma and no judgement path (共用介面 row `why.js --files`: "default output (no flag) is unchanged"); every existing test in `tests/why.test.js` and `tests/judge.test.js` keeps passing unchanged.
- 共用介面 shapes this group produces, copied exactly from docs/90-agent/plans/2026-11-26-todo-patrol-index.md:
  - `node scripts/why.js <term>[,<alias>...] [<term>...]` — commas join aliases into one group; a hit needs any alias of every group; `git log` side runs `--all-match` with one `-E --grep '(a\|b)'` per group.
  - `node scripts/why.js --files <groups...>` prints one line per file, `<path>  <groups hit>/<groups>  <title-or-pick hit: y\|n>  <lines>  <date>`, sorted by those four columns in that order, descending.
  - a judgement file's header may carry `related: <path>[, <path>...]` or `related: none (<terms tried>)`; `scripts/judge.js` HEADER accepts it and `record` copies it into frontmatter as `related:`.
- `scripts/why.js` and `scripts/judge.js` keep a literal `OPTIONS` table: `lib/skills.js` `acceptedFlags()` reads flags off that source shape (comment at scripts/judge.js:28-32); a flag added any other way fails the unknown-flag gate for `--files`.
- Tests use `tests/tmp.js` for temp dirs (tests/why.test.js:8); an implementer runs only its own test file — `node --test tests/why.test.js` or `node --test tests/judge-related.test.js` — never the full suite.
- Each task closes its TODO entry through `record.js write` at land, not by editing `docs/90-agent/todo/why-3.md`, `why-4.md` or `judge-10.md` (index line 54). The entries close together at this route's land, after every task here has landed, so why-3's `--files` acceptance (Task 2) and both halves of judge-10 (Tasks 2 and 3) are in before any of them closes.
- Group B (skills/fankeel-ask/SKILL.md, agents/fankeel-judge.md) depends on this group and reads `scripts/why.js` unchanged; nothing here edits a skill or agent file.

## Risks

- git's `-E` regex with `-i` on Windows may not match CJK commit text the way `--fixed-strings` did — Task 1 — its git-side test commits a message holding 搜尋 and runs first; if that assertion fails, replace the single `git log` with one `git log -i --fixed-strings --format=%H --grep=<a> --grep=<b>` per group (alternatives OR without `--all-match`), intersect the hash sets, and run the existing `--format` log over `--no-walk` of the survivors.
- The judgement's §七 2 lists 種類 among the `--files` columns, the 共用介面 row does not — Task 2 — the 共用介面 shape is what group B reads, so Task 2 prints exactly its five columns and no kind.
- `docs.frontmatter` (lib/docs.js:424) strips only a leading/trailing quote, not backticks, so `related:` written in backticks keeps them — Task 2 — `citedBy` strips backticks and quotes from each name, as `pageRow` already does for `superseded_by` (scripts/why.js:134).
- `--files` with `--projects` would need a project column the 共用介面 does not have — Task 2 — it refuses the pair with exit 1 rather than widen the shape.

## Task 1: why.js term groups (why-3)

**Files:**
- Modify: `scripts/why.js` — `groupsOf`, `groupHits`, `ere`; `pageRow`, `commitRows`, `why`, `main` take groups
- Read: `lib/seen.js` — `normalize(term).key`, used unchanged through `keyOf`
- Test: `tests/why.test.js`

**Interfaces:**
- Consumes: none
- Produces: `groupsOf(raw: string[]) → Array<{ raw: string[], terms: string[], keys: Array<string|null> }>`; `groupHits(rel: string, text: string, lines: string[], groups) → boolean[]` (one per group); both exported from `scripts/why.js`; CLI shape `node scripts/why.js <term>[,<alias>...] [<term>...]`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing tests. In `tests/why.test.js`, change the import line to:

```js
const { why, format, whyAcross, groupsOf } = require('../scripts/why.js');
```

and append at the end of `tests/why.test.js`:

```js
// why-3 (judgement 2026-11-26-qmd-local-search.md:249): commas join the names
// one thing goes by; every group still has to be hit.
test('a,b hits a page holding either alias, and two separate terms need both', () => {
    const dir = seed();
    put(dir, 'docs/decisions/2026-01-10-zh.md', '# 中文頁\n\n這裡講搜尋。\n');
    put(dir, 'docs/decisions/2026-01-11-en.md', '# English page\n\nThis is about search.\n');
    const pages = (terms) => why(dir, terms).filter((r) => r.page).map((r) => r.where.split(':')[0]).sort();
    assert.deepEqual(pages(['search,搜尋']), ['docs/decisions/2026-01-10-zh.md', 'docs/decisions/2026-01-11-en.md']);
    assert.deepEqual(pages(['search', '搜尋']), []);
    const zh = why(dir, ['search,搜尋']).find((r) => r.where.startsWith('docs/decisions/2026-01-10-zh.md'));
    assert.equal(zh.where, 'docs/decisions/2026-01-10-zh.md:3');
});

test('groupsOf splits on commas, trims, drops empty aliases and empty groups', () => {
    assert.deepEqual(groupsOf(['Search, 搜尋', ',', 'scope']).map((g) => g.terms), [['search', '搜尋'], ['scope']]);
    assert.deepEqual(groupsOf(['Search,搜尋'])[0].raw, ['Search', '搜尋']);
});

test('the commit side needs one alias of every group, and an alias is matched literally', () => {
    const dir = seed();
    git(dir, ['commit', '-q', '--allow-empty', '-m', 'docs: 搜尋 scope narrowed']);
    git(dir, ['commit', '-q', '--allow-empty', '-m', 'docs: search a.b only']);
    git(dir, ['commit', '-q', '--allow-empty', '-m', 'docs: axb typo']);
    const commits = (terms) => why(dir, terms).filter((r) => r.kind === 'commit').map((r) => r.text).sort();
    assert.deepEqual(commits(['search,搜尋', 'scope,a.b']), ['docs: search a.b only', 'docs: 搜尋 scope narrowed']);
    assert.deepEqual(commits(['search,搜尋', 'narrowed']), ['docs: 搜尋 scope narrowed']);
    assert.deepEqual(commits(['a.b']), ['docs: search a.b only']);
});

test('the command refuses terms that are only commas', () => {
    const dir = seed();
    let code = 0;
    try { execFileSync(process.execPath, [SCRIPT, ',', '--project', dir], { encoding: 'utf8' }); } catch (e) { code = e.status; }
    assert.equal(code, 1);
});
```

2. Run it and watch the four new tests fail:

```
node --test tests/why.test.js
```

3. Write the implementation. In `scripts/why.js`, below `lineHits` (after line 43), add:

```js
// why-3 (judgement 2026-11-26-qmd-local-search.md:249): one positional is one
// group, and commas join the names one thing goes by — `search,搜尋`. A group
// is hit when any of its aliases is; every group must still be hit.
function groupsOf(raw) {
    return raw.map((t) => String(t).split(',').map((a) => a.trim()).filter(Boolean))
        .filter((g) => g.length)
        .map((g) => ({ raw: g, terms: g.map((a) => a.toLowerCase()), keys: g.map(keyOf) }));
}

// One boolean per group: does the page, its path included, hold any alias.
function groupHits(rel, text, lines, groups) {
    const hay = (rel + '\n' + text).toLowerCase();
    const has = (t, k) => hay.includes(t) || (k !== null && lines.some((l) => lineHits(l, t, k)));
    return groups.map((g) => g.terms.some((t, i) => has(t, g.keys[i])));
}

// An alias goes into git's -E pattern as itself.
const ERE = /[.*+?^${}()|[\]\\]/g;
const ere = (s) => s.replace(ERE, '\\$&');
```

4. In `scripts/why.js`, replace `pageRow`'s signature and its matching block (lines 113 and 126-130) so it reads:

```js
function pageRow(dir, rel, kind, groups, skipped) {
```

and, in `scripts/why.js` `pageRow`, after the `try`/`catch` that reads `text`:

```js
    const lines = text.split(/\r?\n/);
    if (!groupHits(rel, text, lines, groups).every(Boolean)) return null;
    const first = groups[0];
    const at = lines.findIndex((l) => first.terms.some((t, i) => lineHits(l, t, first.keys[i])));
```

(the old `const hay`, `const lines`, `const has`, `if (!terms.every(has))` and `const at` lines go; the rest of `pageRow` is unchanged).

5. In `scripts/why.js`, replace `commitRows` lines 163-170 with:

```js
// A first group that is one tracked file reads that file's history, the other
// groups narrowing it; otherwise one alias of every group must be in the
// commit message. A directory or a bare word like docs is not a file, so it
// keeps its --grep.
function commitRows(dir, groups, notes) {
    const lone = groups[0].raw.length === 1 ? groups[0].raw[0] : null;
    const tracked = lone !== null && git(dir, ['ls-files', '--', lone], notes).split(/\r?\n/).includes(lone.replace(/\\/g, '/'));
    const greps = (tracked ? groups.slice(1) : groups).map((g) => '--grep=(' + g.raw.map(ere).join('|') + ')');
    const args = ['log', '-i', '-E', '--all-match', ...greps, '--format=%x1e%cs %h %s%x1f%(trailers:key=Fankeel-Task,valueonly)'];
    if (tracked) args.push('--follow', '--', lone);
```

(the rest of `commitRows`, from `const records = recordsDir(dir);`, is unchanged).

6. In `scripts/why.js`, replace the start of `why()` (lines 190-205) so it reads:

```js
function why(dir, raw) {
    const groups = groupsOf(raw);
    const rows = [];
    const skipped = [];
    if (!docs.read(dir).tree && !docs.detect(dir)) skipped.push('docs 樹（沒有 .fankeel/docs.json，也認不出 docs/ 的樣式）');
    for (const p of docsearch.pagesOf(dir, ROLES)) {
        const r = pageRow(dir, p.rel, kindOf(p), groups, skipped);
        if (r) rows.push(r);
    }
    for (const rel of briefs(dir)) {
        const r = pageRow(dir, rel, 'brief', groups, skipped);
        if (r) rows.push(r);
    }
    const notes = [];
    rows.push(...commitRows(dir, groups, notes));
```

7. In `scripts/why.js` `main`, change the usage line and add the empty-group check:

```js
    if (!positionals.length) fail('why.js <詞[,別稱...]或路徑>... [--limit 20] [--project <dir>] [--projects]');
    if (!groupsOf(positionals).length) fail('why.js: every term is empty — write a word, or aliases joined by commas such as search,搜尋.');
```

and change the export line at the end of `scripts/why.js` to:

```js
module.exports = { why, whyAcross, format, groupsOf, groupHits };
```

8. Run it and watch it pass, old tests included:

```
node --test tests/why.test.js
```

9. Commit: `git add scripts/why.js tests/why.test.js` then `git commit -m "fix: why.js term groups take comma aliases (why-3)"`.

## Task 2: why.js --files and the judgements that cite a judgement (why-4, judge-10 why side)

**Files:**
- Modify: `scripts/why.js` — `readPage`, `fileRow`, `filesOf`, `ranked`, `formatFiles`, `citedBy`, `judgementPath`, `bare`; `--files` in `OPTIONS` and `main`; `why()` sets `rows.citedBy`; `format()` prints it
- Read: `lib/docs.js` — `frontmatter(text)` (:424) returns `related` as a plain string
- Read: `lib/docsearch.js` — `pagesOf(dir, roles)` (:75)
- Test: `tests/why.test.js`

**Interfaces:**
- Consumes: `groupsOf(raw)` and `groupHits(rel, text, lines, groups)` from Task 1
- Produces: `filesOf(dir: string, raw: string[]) → Array<{ path, hit, of, title: boolean, lines: number, date }>` with `.skipped`; `formatFiles(raw, rows, limit) → string`; `citedBy(dir, rel) → Array<{ date, where }>`; `why()` rows carry `.citedBy` only when the first term is one existing `.md` path under a `judgements` directory; CLI `node scripts/why.js --files <groups...>` printing `<path>  <groups hit>/<groups>  <y|n>  <lines>  <date>` per file

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing tests. In `tests/why.test.js`, change the import line to:

```js
const { why, format, whyAcross, groupsOf, filesOf, formatFiles } = require('../scripts/why.js');
```

and append at the end of `tests/why.test.js`:

```js
// why-4 (judgement 2026-11-26-qmd-local-search.md:250): one row per file,
// ranked by groups hit, then title or pick: hit, then hit lines, then date.
test('--files ranks a page whose title holds the term above a newer page that names it once', () => {
    const dir = seed();
    put(dir, 'docs/decisions/2026-01-01-graphify.md', '# Graphify trial\n\npick: remove graphify\n');
    put(dir, 'docs/decisions/2026-01-20-later.md', '# Later\n\nIn passing, graphify came up.\n');
    const rows = filesOf(dir, ['graphify']);
    assert.deepEqual(rows.map((r) => r.path), ['docs/decisions/2026-01-01-graphify.md', 'docs/decisions/2026-01-20-later.md']);
    assert.deepEqual(rows[0], { path: 'docs/decisions/2026-01-01-graphify.md', hit: 1, of: 1, title: true, lines: 2, date: '2026-01-01' });
    assert.equal(rows[1].title, false);
});

test('--files lists a page that hits some groups under one that hits all, in five columns', () => {
    const dir = seed();
    put(dir, 'docs/decisions/2026-01-12-both.md', '# Both\n\nscope of grep.\n');
    put(dir, 'docs/decisions/2026-01-13-one.md', '# One\n\ngrep grep grep.\n');
    const rows = filesOf(dir, ['grep,ripgrep', 'scope,範圍']);
    assert.deepEqual(rows.map((r) => [r.path, r.hit]), [['docs/decisions/2026-01-12-both.md', 2], ['docs/decisions/2026-01-13-one.md', 1]]);
    const out = formatFiles(['grep,ripgrep', 'scope,範圍'], rows, 20).split('\n');
    assert.match(out[0], /^why --files: grep,ripgrep scope,範圍 — /);
    assert.equal(out[1], 'docs/decisions/2026-01-12-both.md  2/2  n  1  2026-01-12');
    assert.equal(out[2], 'docs/decisions/2026-01-13-one.md  1/2  n  1  2026-01-13');
    assert.match(out[out.length - 1], /^沒掃的：.*git 紀錄（--files 只列檔/);
});

test('the command prints --files rows, and refuses --files with --projects', () => {
    const dir = seed();
    const out = execFileSync(process.execPath, [SCRIPT, '--files', 'pane-12', '--project', dir], { encoding: 'utf8' });
    assert.match(out, /^why --files: pane-12 /);
    assert.match(out, /\ndocs\/todo\/pane-12\.md {2}1\/1 {2}y {2}0 {2}/);
    let code = 0;
    try { execFileSync(process.execPath, [SCRIPT, '--files', 'pane-12', '--project', dir, '--projects'], { encoding: 'utf8' }); } catch (e) { code = e.status; }
    assert.equal(code, 1);
});

// judge-10 (judgement 2026-11-26-qmd-local-search.md:251): asked about a
// judgement's path, why.js lists the later ones whose related: names it.
test('a judgement path lists the judgements whose related: names it; none (…) names nothing', () => {
    const dir = seed();
    put(dir, 'docs/judgements/2026-01-10-cites.md', '---\njudged: 2026-01-10T00:00:00.000Z\nrelated: docs/judgements/2026-01-03-pane.md, 2026-01-01-other.md\n---\n\n# Cites\n');
    put(dir, 'docs/judgements/2026-01-11-none.md', '---\njudged: 2026-01-11T00:00:00.000Z\nrelated: none (2026-01-03-pane 面板)\n---\n\n# None\n');
    put(dir, 'docs/judgements/2026-01-12-bare.md', '---\nrelated: `2026-01-03-pane`\n---\n\n# Bare\n');
    const rows = why(dir, ['docs/judgements/2026-01-03-pane.md']);
    assert.deepEqual(rows.citedBy.map((c) => c.where), ['docs/judgements/2026-01-12-bare.md', 'docs/judgements/2026-01-10-cites.md']);
    const out = format(['docs/judgements/2026-01-03-pane.md'], rows, 20).split('\n');
    const at = out.indexOf('後來引用它的判決：');
    assert.ok(at > 0, out.join('\n'));
    assert.equal(out[at + 1], '    2026-01-12  docs/judgements/2026-01-12-bare.md');
    assert.equal(out[at + 2], '    2026-01-10  docs/judgements/2026-01-10-cites.md');
    assert.match(out[out.length - 1], /^沒掃的：/);
    assert.equal(why(dir, ['pane-12']).citedBy, undefined);
    assert.equal(why(dir, ['docs/archive/2026-01-05-pane-plan.md']).citedBy, undefined);
});
```

2. Run it and watch the four new tests fail:

```
node --test tests/why.test.js
```

3. Write the implementation. In `scripts/why.js`, add `files` to the literal `OPTIONS` table so it reads:

```js
const OPTIONS = {
    limit: { type: 'string' },
    project: { type: 'string' },
    projects: { type: 'boolean' },
    files: { type: 'boolean' },
};
```

4. In `scripts/why.js`, above `pageRow`, add `readPage`, and make `pageRow` open with it (its `const file = …` line and the `let text; try { … } catch { … }` block go):

```js
function readPage(dir, rel, skipped) {
    const file = path.join(dir, ...rel.split('/'));
    try {
        if (fs.statSync(file).size > MAX_BYTES) {
            skipped.push(rel + ' 過大');
            return null;
        }
        return fs.readFileSync(file, 'utf8');
    } catch (e) {
        skipped.push(rel + ' 讀不了');
        return null;
    }
}

function pageRow(dir, rel, kind, groups, skipped) {
    const text = readPage(dir, rel, skipped);
    if (text === null) return null;
```

5. In `scripts/why.js`, below `pageRow`, add the `--files` rows and `citedBy`:

```js
// why-4 (judgement 2026-11-26-qmd-local-search.md:250): one row per file that
// hits at least one group, so the answer page a common word pushed to row 26
// (docs/03-decisions/2026-11-10-why-and-followup.md:31) can rise. `title` is
// whether the file name, the first heading or a pick: line holds any alias.
function fileRow(dir, rel, groups, skipped) {
    const text = readPage(dir, rel, skipped);
    if (text === null) return null;
    const lines = text.split(/\r?\n/);
    const hit = groupHits(rel, text, lines, groups).filter(Boolean).length;
    if (!hit) return null;
    const aliases = groups.flatMap((g) => g.terms.map((t, i) => [t, g.keys[i]]));
    const lineHit = (l) => aliases.some(([t, k]) => lineHits(l, t, k));
    const heading = lines.find((l) => /^#\s/.test(l)) || '';
    const pick = lines.find((l) => /^pick:/i.test(l.trim())) || '';
    return {
        path: rel,
        hit,
        of: groups.length,
        title: [path.posix.basename(rel), heading, pick].some(lineHit),
        lines: lines.filter(lineHit).length,
        date: dateOf(dir, rel, text),
    };
}

// Descending on groups hit, then title, then lines, then date.
function ranked(a, b) {
    return b.hit - a.hit || Number(b.title) - Number(a.title) || b.lines - a.lines || (a.date === b.date ? 0 : a.date < b.date ? 1 : -1);
}

function filesOf(dir, raw) {
    const groups = groupsOf(raw);
    const rows = [];
    const skipped = [];
    if (!docs.read(dir).tree && !docs.detect(dir)) skipped.push('docs 樹（沒有 .fankeel/docs.json，也認不出 docs/ 的樣式）');
    for (const rel of docsearch.pagesOf(dir, ROLES).map((p) => p.rel).concat(briefs(dir))) {
        const r = fileRow(dir, rel, groups, skipped);
        if (r) rows.push(r);
    }
    rows.sort(ranked);
    rows.skipped = skipped;
    return rows;
}

// judge-10 (judgement 2026-11-26-qmd-local-search.md:251): a judgement names
// the older ones it argued from in its frontmatter `related:`, which
// scripts/judge.js copies from the brief. `none (<terms tried>)` names nothing.
const bare = (s) => path.posix.basename(String(s).replace(/[`'"]/g, '').trim().replace(/\\/g, '/')).replace(/\.md$/, '');

function citedBy(dir, rel) {
    const name = bare(rel);
    const out = [];
    for (const p of docsearch.pagesOf(dir, ['report'])) {
        if (kindOf(p) !== '判決' || p.rel === rel) continue;
        let text;
        try {
            text = fs.readFileSync(path.join(dir, ...p.rel.split('/')), 'utf8');
        } catch (e) {
            continue;
        }
        const related = String((docs.frontmatter(text) || {}).related || '').trim();
        if (!related || /^none\b/i.test(related)) continue;
        if (related.split(',').map(bare).includes(name)) out.push({ date: dateOf(dir, p.rel, text), where: p.rel });
    }
    return out.sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1));
}

// The first term, when it is one existing .md path under a judgements
// directory, is a judgement asked about by path.
function judgementPath(dir, groups) {
    if (!groups.length || groups[0].raw.length !== 1) return null;
    const rel = groups[0].raw[0].replace(/\\/g, '/');
    if (!rel.endsWith('.md') || !rel.split('/').includes('judgements')) return null;
    return fs.existsSync(path.join(dir, ...rel.split('/'))) ? rel : null;
}
```

6. In `scripts/why.js` `why()`, after `rows.sort(newestFirst);`, add:

```js
    const asked = judgementPath(dir, groups);
    if (asked) rows.citedBy = citedBy(dir, asked);
```

7. In `scripts/why.js` `format()`, just before the `const notes = rows.notes || [];` line, add:

```js
    if (rows.citedBy) {
        lines.push('後來引用它的判決：' + (rows.citedBy.length ? '' : '沒有'));
        for (const c of rows.citedBy) lines.push('    ' + c.date + '  ' + c.where);
    }
```

8. In `scripts/why.js`, below `format()`, add:

```js
// The 共用介面 shape group B's skill names: five columns, two spaces apart.
function formatFiles(raw, rows, limit) {
    const lines = ['why --files: ' + raw.join(' ') + ' — 一檔一列：路徑、命中群組/群組、檔名標題或 pick: 命中、命中行數、日期'];
    if (!rows.length) lines.push('沒有命中');
    for (const r of rows.slice(0, limit)) lines.push([r.path, r.hit + '/' + r.of, r.title ? 'y' : 'n', String(r.lines), r.date || '----------'].join('  '));
    if (rows.length > limit) lines.push('還有 ' + (rows.length - limit) + ' 個檔沒列');
    const skipped = rows.skipped || [];
    lines.push('沒掃的：' + (skipped.length ? '頁（' + skipped.join('；') + '）、' : '') + 'git 紀錄（--files 只列檔，去掉 --files 看 commit）、聊天裡的決定');
    return lines.join('\n');
}
```

9. In `scripts/why.js` `main`, change the usage line to:

```js
    if (!positionals.length) fail('why.js <詞[,別稱...]或路徑>... [--files] [--limit 20] [--project <dir>] [--projects]');
```

and, in `scripts/why.js` `main`, after `const dir = path.resolve(values.project || process.cwd());`, add:

```js
    if (values.files) {
        if (values.projects) fail('--files reads one project; drop --projects.');
        process.stdout.write(formatFiles(positionals, filesOf(dir, positionals), limit) + '\n');
        return;
    }
```

and change the export line at the end of `scripts/why.js` to:

```js
module.exports = { why, whyAcross, format, groupsOf, groupHits, filesOf, formatFiles, citedBy };
```

10. Run it and watch it pass:

```
node --test tests/why.test.js
```

11. Run the acceptance queries from why-3 and why-4 on this repository and check by eye: the first must list `docs/90-agent/todo/guard-17.md`; the second's first five rows must hold the three 10-22 graphify / understand-anything judgements.

```
node scripts/why.js --files grep,rgignore 範圍,限制,scope --limit 200
node scripts/why.js --files graphify --limit 5
```

If either misses, report the printed rows rather than changing the ranking: the order is fixed by the 共用介面.

12. Commit: `git add scripts/why.js tests/why.test.js` then `git commit -m "feat: why.js --files and the judgements that cite one (why-4, judge-10)"`.

## Task 3: judge.js copies a brief's related: line (judge-10 record side)

**Files:**
- Modify: `scripts/judge.js` — `HEADER` accepts `related:`; `relatedOf(brief)`; `record` writes `related:` into the frontmatter; export
- Read: `lib/registry.js` — `ensureLayout`, `writeSession` for the test seed, as tests/judge.test.js:16-26 uses them
- Test: `tests/judge-related.test.js`

**Interfaces:**
- Consumes: none
- Produces: `relatedOf(brief: string) → string | null` exported from `scripts/judge.js`; a recorded judgement's frontmatter line `related: <the brief's value, as written>` directly after `sources:` (or after `human:` when there is no `sources:`)

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Create `tests/judge-related.test.js`:

```js
'use strict';

// judge-10 (judgement 2026-11-26-qmd-local-search.md:251): a brief's related:
// header line — the older judgements it argues from, or none (<terms tried>) —
// is copied into the recorded judgement's frontmatter as written.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');
const { firstLine, relatedOf } = require('../scripts/judge.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'judge.js');
const A = 'cccccccc-1111-2222-3333-444444444444';

function seed(brief) {
    const root = tmp('fankeel-judge-related-');
    registry.ensureLayout(root);
    registry.writeSession(root, A, { task: 'pick a colour', stage: 'design', route: ['survey', 'design'], active: true, claims: [],
        started: new Date().toISOString(), updated: new Date().toISOString() });
    fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'docs', 'README.md'), '# docs\n\n## Judgements\n\n| question | record |\n|---|---|\n\n## Roles\n');
    fs.writeFileSync(path.join(root, 'brief.md'), brief);
    fs.writeFileSync(path.join(root, 'answer.md'), 'pick: b\nwhy: fewer stops\n');
    return root;
}

function record(root) {
    const out = execFileSync(process.execPath, [SCRIPT, 'record', '--session', A, '--brief', path.join(root, 'brief.md'),
        '--answer', path.join(root, 'answer.md'), '--slug', 'ramp', '--root', root], { encoding: 'utf8' });
    const dir = path.join(root, 'docs', 'judgements');
    const text = fs.readFileSync(path.join(dir, fs.readdirSync(dir).find((f) => f.endsWith('-ramp.md'))), 'utf8');
    return { out, text, fm: text.split('\n---\n')[0].split('\n') };
}

test('record copies the brief\'s related: line into the frontmatter as written, after sources:', () => {
    const line = 'related: docs/90-agent/judgements/2026-11-25-semantic-dedup-rules.md, 2026-10-22-graphify-run-it.md';
    const root = seed('sources: github.com/a/b@abc1234\n' + line + '\n\n# Which ramp?\n\noptions: a, b\n');
    const { fm, text } = record(root);
    assert.ok(fm.includes(line), fm.join('\n'));
    assert.ok(fm.findIndex((l) => l.startsWith('sources:')) < fm.indexOf(line));
    assert.match(text, /^# Which ramp\?$/m);
});

test('related: none (<terms tried>) is copied too', () => {
    const line = 'related: none (search,搜尋 recall)';
    const { fm } = record(seed(line + '\n# Which ramp?\n'));
    assert.ok(fm.includes(line), fm.join('\n'));
});

test('a brief with no related: header line writes no related: key, and one below the title is body text', () => {
    assert.ok(!record(seed('# Which ramp?\n\noptions: a, b\n')).fm.some((l) => l.startsWith('related:')));
    assert.ok(!record(seed('# Which ramp?\nrelated: x.md\n')).fm.some((l) => l.startsWith('related:')));
});

test('relatedOf and firstLine read related: as a header line', () => {
    assert.equal(relatedOf('html: yes\nrelated: a.md, b.md\n# T\n'), 'a.md, b.md');
    assert.equal(relatedOf('# T\nrelated: a.md\n'), null);
    assert.equal(relatedOf('related:\n# T\n'), null);
    assert.equal(firstLine('related: a.md\nsources: x\n\n# Which ramp?\n'), 'Which ramp?');
});
```

2. Run it and watch it fail:

```
node --test tests/judge-related.test.js
```

3. Write the implementation. In `scripts/judge.js`, replace the comment and `HEADER` at lines 106-109 with:

```js
// judge-12: `html: yes` opened briefs while it decided the page; it names nothing.
// survey-7: `record:` (judgement 92's judged column) and `sources:` head a
// brief the same way and name nothing either; judge-10 adds `related:`.
const HEADER = /^(?:html:\s*yes|record:.*|sources:.*|related:.*)$/i;
```

4. In `scripts/judge.js`, below `sourcesOf` (after line 127), add:

```js
// judge-10 (judgement 2026-11-26-qmd-local-search.md:251): the brief's own
// `related:` line — the older judgements it argues from, or `none (<terms
// tried>)` — read among the header lines as sourcesOf reads `sources:`, and
// copied as written, so why.js reads the same names off the frontmatter.
function relatedOf(brief) {
    for (const raw of brief.split('\n')) {
        const l = raw.replace(/^#+\s*/, '').trim();
        if (!l) continue;
        const m = /^related:\s*(.*)$/i.exec(l);
        if (m) return m[1].trim() || null;
        if (!HEADER.test(l)) return null;
    }
    return null;
}
```

5. In `scripts/judge.js` `record`, in the `body` array, directly below the `...(sourcesOf(brief).length ? …)` line, add:

```js
        ...(relatedOf(brief) ? ['related: ' + relatedOf(brief)] : []),
```

and change the export line at the end of `scripts/judge.js` to:

```js
module.exports = { firstLine, freePath, indexRow, answerFromTranscript, sourcesOf, relatedOf, supersede, supersedeProblem };
```

6. Run it and watch it pass, and the old judge tests with it:

```
node --test tests/judge-related.test.js tests/judge.test.js
```

7. Commit: `git add scripts/judge.js tests/judge-related.test.js` then `git commit -m "feat: judge.js record copies a brief's related: line (judge-10)"`.

## Coverage

| promise | task |
|---|---|
| why-3 why.js｜多個詞要全部命中 — scripts/why.js:169 用 `--all-match`，沒有「任一叫法」— do now | Task 1 |
| §七 1: why.js 接受「任一叫法」：`a,b` 表示其中一個命中就算，群組之間仍要全部命中，git log 那一側同樣處理 | Task 1 |
| §七 1 驗收: `why.js search,搜尋` 兩頁都中、`why.js search 搜尋` 都不中 | Task 1 |
| §七 1 驗收: 實跑 `why.js grep,rgignore 範圍,限制,scope --files`，`docs/90-agent/todo/guard-17.md` 出現在結果裡 | Task 2 (step 11; needs `--files`) |
| why-4 why.js｜沒有依檔案彙整的排序 — scripts/why.js:54 只有 LIMIT，沒有 `--files` — do now | Task 2 |
| §七 2: why.js 加 `--files`：一個檔一列，印路徑、種類、命中幾行、命中幾個群組、日期 | Task 2 — 種類 struck: the 共用介面 shape group B reads has five columns and no kind (Risks) |
| §七 2: 排序先看命中群組數，再看檔名、第一個標題或 `pick:` 行有沒有命中，再看命中行數，最後才是日期；預設輸出不變 | Task 2 |
| §七 2 驗收: 標題含該詞的舊頁排在只順口提到一次的新頁前面；`why.js graphify --files` 前五列含三份 graphify 與 understand-anything 判決 | Task 2 |
| judge-10 判決｜沒記參照哪幾份舊判決 — scripts/judge.js:109 的 HEADER 沒有 `related:` — do now | Task 3 |
| §七 3: brief 可在 `sources:` 之後加一行 `related: <舊判決檔名>, …`；`judge.js record` 照抄進 frontmatter | Task 3 |
| §七 3: `why.js <某份判決的路徑>` 多列一段「後來引用它的判決」 | Task 2 |
| §七 3: 檔案 `skills/fankeel-ask/SKILL.md` | struck here — group B owns it (index row B, ask-7) |
| §七 3 驗收: 帶 `related:` 的 brief 存檔後 frontmatter 有這一行，對舊檔跑 why.js 會列出新檔 | Task 3 (frontmatter line) and Task 2 (why.js lists a judgement whose frontmatter carries it) |
