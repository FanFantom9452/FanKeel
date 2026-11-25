---
status: design-intent
task: task-20261125T124742
date: 2026-11-25
---

# TODO 全表盤點 group D ask Implementation Plan

**Goal:** a judgement page opens on its plain words and conclusion with the record folded shut, `/fankeel-ask` takes several questions in one message, and the guide says how to research many questions at once.
**Architecture:** `lib/judgepage.js` `pageOf` splits its output at one closed `<details data-block="record">`: above it the conclusion (first paragraph of `## 白話`, else the `pick:` line), the rest of the plain words and, on an ask-human page, the existing ask blocks; inside it the frontmatter, brief, seven fields and Summary. The ask skill gains one section that runs its four steps once per question, with `judge.js` unchanged (scripts/judge.js:290, :310, :341, :378). The guide gets one section with the three steps of the judgement's §7.
**Tech Stack:** Node >=22.13 (package.json:8), `node:test`, no dependencies.
**Spec:** [2026-11-25-todo-patrol-design.md](2026-11-25-todo-patrol-design.md) — §1 judge-9, §2 ask-5 and docs-23, `## Upstream binds`.
**Planned at:** aceb1ea65

## Global Constraints

- `lib/` holds pure functions tested directly; nothing in `lib/` reaches into `scripts/` or `hooks/` (CONTRIBUTING.md:20).
- Every exported name needs an importer; a new test file is `git add`ed before `tests/source.test.js` can see it (CONTRIBUTING.md:24). This group adds no export.
- No new dependency: package.json has none, and lib/judgepage.js:7 says "No new dependency".
- The judgement page stays one page that opens from disk: "no script, no link, no remote src" (lib/judgepage.js:277), asserted by tests/judge-page.test.js:71 (`!/<script|<link|src="http/i`).
- Every value reaching the page goes through `esc` (lib/judgepage.js:18) or `inline`/`mdToHtml`, which escape first (lib/judgepage.js:38-56).
- `'use strict';` first line, four-space indent, single quotes, semicolons — as lib/judgepage.js and tests/judge-page.test.js are written.
- Scratch directories come from `tests/tmp.js` (`tmp(prefix)`), never `os.tmpdir()` directly (tests/tmp.js:27-31).
- `skills/fankeel-ask/SKILL.md` is capped at 14000 bytes (`tests/skill-size.test.js:27`); it is 13909 at aceb1ea65. Group D owns `tests/skill-size.test.js` (index row D) and Task 2 raises only the `fankeel-ask` cap, to 14400; every other cap line stays as it is.
- Phrases other tests pin in `skills/fankeel-ask/SKILL.md`, which stay word for word: `-<slug>-brief.md`, `subagent_type: fankeel:fankeel-judge`, `judge.model`, the full `judge.js record --session <id> --brief <path> --transcript <session>/subagents/agent-<id>.jsonl --slug <slug> --model <m>` (tests/skills.test.js:1149-1160); `never opens the gate` (tests/skills.test.js:1157); `checklist` (tests/agents.test.js:192); `effort: xhigh`, `ultrathink` (tests/agents.test.js:647-649); `html: <path>`, `plain:`, `judge.js html`, ``then a `## 白話` `` (tests/judge.test.js:193-201); step 1's heading line and the `An `ask` entry with no task on it` row (tests/judge-ask-entry.test.js:132-136); `Workflow({ scriptPath: "<path>" })`, `not a second question`, ``The one message that is not a question is `Workflow returned:` `` (tests/fanout-text.test.js:22-27); `one `sources:` line`, `scripts/seen.js find`, `TikTok or YouTube account` (tests/seen.test.js:205-209); `or picked by the user at the follow-up` (tests/why-skills.test.js:14); the `inflight: <value>` sentence (tests/inflight-text.test.js:65); `swap the nouns for verbs`, `borrows a practice, not a role-play`, `closed question` (tests/skill-altitude-text.test.js:24-29); the pasted-images phrases (tests/judge-page-images.test.js:80-112).
- `docs/01-guide` is reference for humans (.fankeel/docs.json, `audience: human`), so docs-check runs `proseFindings` over it: a sentence at most 160 columns, a CJK character counting two (`MAX_SENTENCE_WIDTH`, lib/plain.js:12); no bare hex or `Task N` (lib/plain.js:42-60); no stock opener such as 值得注意的是 (lib/plain.js:187).
- A dispatched implementer runs only its own test file; the parent runs `suite.js --fast` before committing the group.
- The version number moves only through `scripts/version.js` (CONTRIBUTING.md:29), at land, not in these tasks.
- Commits in this repository read `docs: …`, `fix: …`, `feat: …` (recent log).

## Risks

- Task 2 leaves the skill at about 14310 bytes, past the 14000 cap — Task 2 — step 3 raises the `fankeel-ask` cap to 14400 before the skill edit, the decision tests/skill-size.test.js:15 asks for; a skill over 14400 after the edits is a failure to fix by cutting the new section's wording, never by raising the cap again. Other groups that grow a skill (A, G, J, K) edit other cap lines of the same file; D touches only the `fankeel-ask` line, so a merge meets no overlapping line.
- `lib/askreply.js:61-64` checks only the last filed `reply:` block in a turn, so with three records the stop hook enforces the third block and not the first two — Task 2 — the skill's `## Output` line says one block per record; the hook is not this group's file and is left as it is.
- Existing judge-page tests assume a page without questions carries no `data-block` at all (tests/judge-page.test.js:197) — Task 1 — the step that adds `data-block="record"` rewrites that one assertion in the same step.
- The judge's fan-out heredoc is cut between about 8,000 and 13,000 characters (judgement :227) — Task 2 — each judge writes its own fan-out, so a batch of N does not lengthen any one heredoc; nothing in this group changes `scripts/fanout.js`.
- `.fankeel/render.json` names no judgement page block (grep at aceb1ea65 found no `judge`), so the new `data-block="record"` on plain pages trips no render map — none found beyond that.

## Task 1: Judgement page: conclusion on top, record folded shut

Upstream: `docs/90-agent/todo/judge-9.md` (要做成 :9, 完成條件 :10); `docs/90-agent/reference/plain-language.md` (the five rules :13-19). Read them first; where they say more than this task, they win.

**Files:**
- Modify: `lib/judgepage.js` — `pageOf` keeps the frontmatter, builds the conclusion aside and wraps the record in a closed `<details>`; two CSS lines.
- Test: `tests/judge-page.test.js`
- Modify (generated): `docs/90-agent/judgements/2026-11-25-diagram-design-reference.html` and `docs/90-agent/judgements/2026-11-25-orca-parallel-agents.html` — not hand-edited; step 5 regenerates both with `judge.js html`, output of this group's own `lib/judgepage.js`, and they go in this task's commit
- Read: `lib/plain.js` — `longSentences(text, max)` for the plain-language check of step 6
- Read: `tests/judge-page-images.test.js` — must stay green; its image list now sits inside the record
- Read: `docs/90-agent/todo/judge-9.md` — the entry's 完成條件
- Read: `docs/90-agent/reference/plain-language.md` — the rules the plain words are checked against

**Interfaces:**
- Consumes: none
- Produces: `pageOf(text: string, opts?: { title?: string, stationCss?: string }) → Promise<string>`, unchanged signature; its HTML now holds exactly one `<details class="record" data-block="record">`, never `open`, holding the frontmatter as `<pre class="fm">` and the whole record.

**Dispatch:** implementer, opus — architectural floor

1. Write the failing tests. In `tests/judge-page.test.js`, append at the end of the file:

   In `tests/judge-page.test.js`, after the last test, add:

   ```js
   // judge-9: the user opened a judgement page and could not read it quickly
   // (docs/90-agent/todo/judge-9.md). Above the fold: the conclusion and the
   // plain words; the record, frontmatter and brief sit in one closed details.
   const FILED = '---\njudged: 2026-11-25T08:29:08.187Z\nmodel: fable\n---\n\n# Which ramp?\n\n## Question\n\nbrief body line\n\n## Answer\n\n' + ANSWER;
   const RECORD_OPEN = '<details class="record" data-block="record">';

   test('judge-9: above the fold is only the conclusion and the plain words; the record is in a closed details', async () => {
       const html = await pageOf(FILED, {});
       const at = html.indexOf(RECORD_OPEN);
       assert.ok(at > 0, 'no closed record details');
       assert.equal(html.split('<details class="record"').length - 1, 1, 'more than one record details');
       assert.ok(!/<details class="record"[^>]*\sopen/.test(html), 'the record details opens by default');
       const above = html.slice(html.indexOf('<main>'), at);
       assert.match(above, /<aside class="plain"><h2>結論<\/h2><p>選 b。就像搭車少轉一次。<\/p>/);
       for (const s of ['judged:', 'brief body line', '<h1>', 'pick: b', 'fewer stops', '<table>', '<figure']) {
           assert.ok(!above.includes(s), s + ' is above the fold');
       }
       const inside = html.slice(at, html.indexOf('</details>', at));
       for (const s of ['<pre class="fm"><code>judged: 2026-11-25T08:29:08.187Z\nmodel: fable</code></pre>', 'brief body line', '<h1>Which ramp?</h1>', 'fewer stops', '<table>', '<figure class="board"><svg']) {
           assert.ok(inside.includes(s), s + ' is not in the record');
       }
   });

   test('judge-9: a 白話 of several paragraphs puts the first under 結論 and the rest under 白話', async () => {
       const html = await pageOf('# q\n\n## 白話\n\n不用裝。\n\n打個比方：一張調度台。\n\n## Summary\n\nbody text\n', {});
       const above = html.slice(0, html.indexOf(RECORD_OPEN));
       assert.match(above, /<h2>結論<\/h2><p>不用裝。<\/p><h2>白話<\/h2><p>打個比方：一張調度台。<\/p><\/aside>/);
       assert.ok(!above.includes('body text'));
   });

   test('judge-9: an answer with no 白話 shows its pick: line as the conclusion, read from the answer only', async () => {
       const html = await pageOf('# q\n\n## Question\n\npick: not this one\n\n## Answer\n\npick: a, the short ramp\nwhy: x\n', {});
       const above = html.slice(0, html.indexOf(RECORD_OPEN));
       assert.match(above, /<h2>結論<\/h2><p>a, the short ramp<\/p><\/aside>/);
       assert.ok(!above.includes('why: x') && !above.includes('not this one'));
   });

   test('judge-9: an ask human page keeps the ask blocks above the fold and the record in the closed details', async () => {
       const html = await pageOf(ASK, {});
       const at = html.indexOf(RECORD_OPEN);
       assert.ok(at > html.indexOf('data-block="glance"') && at > html.indexOf('data-block="ask-decision"') && at > html.indexOf('data-block="ask-human-pending"'));
       assert.ok(!html.slice(0, at).includes('<h1>'), 'the record title is above the fold');
       assert.ok(html.slice(at).includes('<h1>Which ramp?</h1>'));
       assert.ok(!html.includes('<div class="long" data-block="record">'), 'the old open record div is still there');
   });
   ```

   In `tests/judge-page.test.js`, in the test `'a record with no ask human block, or with ask human: nothing, keeps the plain page with no view switch'`, replace the line `assert.ok(!html.includes('data-block='), 'an ask human page appeared for a record without questions');` with:

   ```js
           assert.ok(!html.includes('data-block="glance"') && !html.includes('data-block="ask-decision"'), 'an ask human page appeared for a record without questions');
   ```

2. Run them and watch the four new tests fail:

   ```
   node --test tests/judge-page.test.js
   ```

   Expected: `judge-9: …` four failures (`no closed record details`, the 結論 match, and the old-div assertion); every other test passes.

3. Write the implementation. In `lib/judgepage.js`, in the `CSS` array, after the line `'.plain h2{margin-top:12px;border:0}',` add:

   ```js
       'details.record{margin-top:32px;border-top:1px solid var(--rule,#d8d6cf)}details.record>summary{min-height:44px;padding:10px 0;cursor:pointer;font-weight:600}',
       'pre.fm{margin:12px 0}',
   ```

   In `lib/judgepage.js`, directly above the comment `// One page that opens from disk: no script, no link, no remote src. The plain`, add:

   ```js
   // judge-9: the conclusion in the judge's plain words is the first paragraph
   // of 白話; with no 白話 it is the answer's pick: line, the only conclusion
   // the answer states. Only text after `## Answer` is searched, so a brief
   // that quotes `pick:` is never taken for it.
   function leadOf(plain, md) {
       if (plain) {
           const parts = plain.split(/\n[ \t]*\n/);
           return { lead: parts[0].trim(), rest: parts.slice(1).join('\n\n').trim() };
       }
       const at = md.search(/^## Answer[ \t]*$/m);
       const pick = /^pick:[ \t]*(.+)$/m.exec(at < 0 ? md : md.slice(at));
       return { lead: pick ? pick[1].trim() : '', rest: '' };
   }

   function asideOf(c) {
       if (!c.lead) return '';
       return '<aside class="plain"><h2>結論</h2>' + mdToHtml(c.lead) + (c.rest ? '<h2>白話</h2>' + mdToHtml(c.rest) : '') + '</aside>\n';
   }

   // The record — frontmatter, brief, the seven fields, Summary — in one
   // details, closed, under the conclusion and the plain words.
   function recordOf(front, body) {
       return '<details class="record" data-block="record"><summary>完整紀錄：題目、判官的七欄與 Summary</summary>\n'
           + (front ? '<pre class="fm"><code>' + esc(front) + '</code></pre>\n' : '')
           + body + '\n</details>';
   }
   ```

   In `lib/judgepage.js`, replace the whole of `pageOf` (from `async function pageOf(text, opts) {` to its closing `}` above `module.exports`) and the two comment lines above it with:

   ```js
   // One page that opens from disk: no script, no link, no remote src. The
   // conclusion and the plain words sit above the record, which is folded shut.
   async function pageOf(text, opts) {
       const o = opts || {};
       const all = String(text).replace(/\r\n/g, '\n');
       const fm = /^---\n([\s\S]*?)\n---\n/.exec(all);
       const md = fm ? all.slice(fm[0].length) : all;
       const sources = [];
       md.replace(/^```chartroom[ \t]*\n([\s\S]*?)\n```[ \t]*$/gm, (whole, body) => {
           sources.push(body);
           return whole;
       });
       const svgs = await Promise.all(sources.map((s) => board.renderBoard(s).catch(fallback)));
       const title = o.title || (/^# (.+)$/m.exec(md) || [])[1] || 'judgement';
       const plain = plainOf(md);
       const questions = askhuman.parse(md).questions;
       const parsed = askhuman.parseAnswered(md);
       const head = '<!doctype html>\n<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
           + '<title>' + esc(title) + '</title><style>\n' + tokens(o.stationCss) + '\n' + CSS + (questions.length ? '\n' + ASK_CSS : '') + '\n</style></head><body>';
       const aside = asideOf(leadOf(plain, md));
       const record = recordOf(fm ? fm[1] : '', mdToHtml(plain ? withoutPlain(md) : md, svgs));
       if (!questions.length) return head + '<main>\n' + aside + record + '\n</main></body></html>\n';

       const states = askOf(questions, parsed);
       const answered = !!parsed;
       const charts = await Promise.all(states.map((s) => drawAsk(chartOf(s, answered)).catch(fallback)));
       return head + '<main>\n'
           + '<input class="vt vt-short" type="radio" name="view" id="view-short" checked>\n'
           + '<input class="vt vt-long" type="radio" name="view" id="view-long">\n'
           + '<div class="top">' + badgeOf(states, parsed) + '<div class="views" data-block="view-toggle"><label class="l-short" for="view-short">簡短</label><label class="l-long" for="view-long">詳細</label></div></div>\n'
           + glanceOf(states, answered) + '\n' + decisionOf(parsed) + '\n' + chartsOf(answered, charts) + '\n' + aside
           + detailsOf(states, answered) + '\n'
           + record + '\n</main></body></html>\n';
   }
   ```

   `module.exports` stays `{ PLAIN_MAX, plainOf, mdToHtml, pageOf }`: `leadOf`, `asideOf` and `recordOf` are internal.

4. Run the page tests and the image-page tests and watch them pass:

   ```
   node --test tests/judge-page.test.js tests/judge-page-images.test.js
   ```

   Expected: every test passes. The test at tests/judge-page.test.js:67 (`class="plain"` before `<h1>`) and :74 (白話 once) still hold, because the first 白話 paragraph is the conclusion and `withoutPlain` keeps it out of the record.

5. Redraw the page the user could not read and look at it:

   ```
   node scripts/judge.js html docs/90-agent/judgements/2026-11-25-diagram-design-reference.md
   node scripts/judge.js html docs/90-agent/judgements/2026-11-25-orca-parallel-agents.md
   ```

   Expected: `judgement page: …html` per file. Open each html and confirm the first screen shows 結論, 白話 and (on the orca page) the ask blocks, and the record is one closed 完整紀錄 row. Both html files are tracked: they are rewritten here on purpose and go in this task's commit.

6. Check the plain words of those two pages against docs/90-agent/reference/plain-language.md rule 2 (one sentence at most 160 columns):

   ```
   node -e "const p=require('./lib/plain.js'),j=require('./lib/judgepage.js'),fs=require('fs');for(const f of ['docs/90-agent/judgements/2026-11-25-diagram-design-reference.md','docs/90-agent/judgements/2026-11-25-orca-parallel-agents.md'])console.log(f, JSON.stringify(p.longSentences(j.plainOf(fs.readFileSync(f,'utf8')))))"
   ```

   Expected: each line ends `[]`. A non-empty list is reported in the task's return as a judge-side finding (the judge wrote that 白話); the page code does not rewrite the judge's words. Rules 1, 3, 4 and 5 are read by eye on the two pages and the return says what was seen.

7. Commit:

   ```
   git add lib/judgepage.js tests/judge-page.test.js docs/90-agent/judgements/2026-11-25-diagram-design-reference.html docs/90-agent/judgements/2026-11-25-orca-parallel-agents.html
   git commit -m "fix: judgement page opens on its conclusion, record folded shut (judge-9)"
   ```

## Task 2: `/fankeel-ask` takes several questions in one message

Upstream: `docs/90-agent/todo/ask-5.md` (whole entry; 完成條件 :35); `docs/90-agent/judgements/2026-11-25-orca-parallel-agents.md` — pick :81, plain words :131, the two rule sentences to change :144, TODO 1 :209, §9 :216-223. Read them first; where they say more than this task, they win.

**Files:**
- Modify: `tests/skill-size.test.js` — the `fankeel-ask` cap line only, 14000 to 14400 (step 3)
- Modify: `skills/fankeel-ask/SKILL.md` — description and argument hint, `**Done when**`, the one-shot row of `## Not a defect`, the `## It interrupts` section, a new `## Several questions at once` section, two duplicated passages cut, `## Output` one line.
- Test: `tests/judge-batch.test.js`
- Read: `scripts/judge.js` — `open` (:373-387) answers an active entry with `is active — nothing opened`; `record` (:279-366) files per `--slug`, appends one `## Judgements` row (:341) and runs no git command
- Read: `lib/registry.js` — `ensureLayout`, `writeSession` for the fixture
- Read: `tests/judge.test.js` — the fixture shape copied (:16-34)
- Read: `docs/90-agent/todo/ask-5.md` — the entry's 完成條件
- Read: `docs/90-agent/judgements/2026-11-25-orca-parallel-agents.md` — pick and §9

**Interfaces:**
- Consumes: none
- Produces: none — `judge.js` is unchanged; the skill text is the deliverable.

**Dispatch:** implementer, opus — architectural floor

1. Write the failing test. Create `tests/judge-batch.test.js`:

   In `tests/judge-batch.test.js`, the whole file:

   ```js
   'use strict';

   // ask-5 (docs/90-agent/todo/ask-5.md; judgement
   // 2026-11-25-orca-parallel-agents.md:209, §9 :220-222): N briefs recorded in
   // one session give N judgements, N pages and N index rows, `judge.js open`
   // run again leaves the entry alone, and record commits nothing, so the batch
   // lands as one commit made after the last record.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync } = require('node:child_process');
   const registry = require('../lib/registry.js');
   const tmp = require('./tmp.js');

   const SCRIPT = path.join(__dirname, '..', 'scripts', 'judge.js');
   const SKILL = path.join(__dirname, '..', 'skills', 'fankeel-ask', 'SKILL.md');
   const A = 'aaaaaaaa-1111-2222-3333-444444444444';
   const TOPICS = [
       ['repo-a', 'https://github.com/owner/repo-a'],
       ['article-b', 'https://example.com/article-b'],
       ['video-c', 'https://www.youtube.com/watch?v=c'],
   ];

   const git = (root, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: root, encoding: 'utf8' });

   function seed() {
       const root = tmp('fankeel-judge-batch-');
       registry.ensureLayout(root);
       fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
       fs.writeFileSync(path.join(root, 'docs', 'README.md'), '# docs\n\n## Judgements\n\n| question | record |\n|---|---|\n\n## Roles\n');
       git(root, ['init', '-q']);
       git(root, ['add', 'docs/README.md']);
       git(root, ['commit', '-q', '-m', 'seed']);
       registry.writeSession(root, A, { task: '', stage: 'ask', route: ['ask'], active: true, claims: [],
           started: new Date().toISOString(), updated: new Date().toISOString() });
       TOPICS.forEach(([slug, url], i) => {
           fs.writeFileSync(path.join(root, (i + 1) + '-' + slug + '-brief.md'), 'sources: ' + url + '\n\n# Is ' + slug + ' worth borrowing?\n');
           fs.writeFileSync(path.join(root, (i + 1) + '-' + slug + '-answer.md'), 'pick: no ' + slug + '\nwhy: x\n\n## 白話\n\n不借 ' + slug + '。\n');
       });
       return root;
   }

   function run(root, args) {
       const env = { ...process.env, CLAUDE_CONFIG_DIR: tmp('fankeel-judge-batch-cfg-') };
       try {
           return { out: execFileSync(process.execPath, [SCRIPT, ...args, '--root', root], { encoding: 'utf8', cwd: root, env }), code: 0 };
       } catch (e) {
           return { out: String(e.stdout || '') + String(e.stderr || ''), code: e.status };
       }
   }

   test('three briefs recorded in one session give three judgements, three pages and three index rows, and no commit', () => {
       const root = seed();
       assert.match(run(root, ['open', '--session', A]).out, /is active — nothing opened/);
       TOPICS.forEach(([slug], i) => {
           const r = run(root, ['record', '--session', A, '--brief', path.join(root, (i + 1) + '-' + slug + '-brief.md'),
               '--answer', path.join(root, (i + 1) + '-' + slug + '-answer.md'), '--slug', slug]);
           assert.equal(r.code, 0, r.out);
           assert.match(r.out, /^index row: /m);
       });
       const files = fs.readdirSync(path.join(root, 'docs', 'judgements'));
       assert.equal(files.filter((f) => f.endsWith('.md')).length, 3);
       assert.equal(files.filter((f) => f.endsWith('.html')).length, 3);
       for (const [slug] of TOPICS) assert.ok(files.some((f) => f.endsWith('-' + slug + '.md')), slug);
       const index = fs.readFileSync(path.join(root, 'docs', 'README.md'), 'utf8');
       assert.equal(index.split('\n').filter((l) => /^\| Is .+ worth borrowing\? \| \[judgements\//.test(l)).length, 3);
       assert.equal(git(root, ['rev-list', '--count', 'HEAD']).trim(), '1', 'record made a commit');
       const status = git(root, ['status', '--porcelain']);
       assert.match(status, /^ M docs\/README\.md$/m);
       assert.match(status, /^\?\? docs\/judgements\/$/m);
   });

   test('the ask skill takes several questions: open once, a brief and a judge each, record per brief, one commit after the last', () => {
       const t = fs.readFileSync(SKILL, 'utf8').replace(/\s+/g, ' ');
       assert.match(t, /## Several questions at once/);
       assert.match(t, /sources on one topic stay one brief/);
       assert.match(t, /Step 1: `judge\.js open` once, then one brief per question/);
       assert.match(t, /Step 2: every judge in one response/);
       assert.match(t, /Step 3: `record` per brief with its own `--slug`/);
       assert.match(t, /`record` commits nothing; after the last, one commit carries every record, page and index row/);
       assert.doesNotMatch(t, /One-shot means one/);
       assert.doesNotMatch(t, /It interrupts; it does not run alongside/);
   });
   ```

2. Stage it and run it; watch the second test fail and the first pass (the first pins what `judge.js` already does, which §9 :220-222 left unread):

   ```
   git add tests/judge-batch.test.js
   node --test tests/judge-batch.test.js
   ```

   Expected: `three briefs …` passes; `the ask skill takes several questions …` fails on `## Several questions at once`. If the first fails, `judge.js` does not do what scripts/judge.js:290, :310, :341, :378 say: stop and return `BLOCKED: judge.js` with the failing assertion — the design rules out changing it.

3. Raise the `fankeel-ask` cap, before the skill grows. In `tests/skill-size.test.js`, in `CAPS`, replace the one line that opens `    'fankeel-ask': 14000, // raised by the open-ended-question paragraph` and ends `(11-24 todo-patrol-5 A2)` with:

   ```js
       'fankeel-ask': 14400, // raised by the open-ended-question paragraph in step 1 (11-08 altitude); +station: line (11-09 patrol); + the sources: rule, seen.js find before fetching an account (11-14 todo-sweep：sources: 規則); + the workflow line (11-16 dispatch.workflow), then the upstream cold-read rule (11-24 handoff-upstream D), then the pasted-images step and the image description rule in step 1 (11-24 todo-patrol-5 A2), then the several-questions section (11-25 todo-patrol D ask-5)
   ```

   No other line of `CAPS` changes. Run it:

   ```
   node --test tests/skill-size.test.js
   ```

   Expected: both tests pass (the skill is still 13909 bytes).

4. Write the skill edits. Each block below replaces the exact text shown before it.

   In `skills/fankeel-ask/SKILL.md`, frontmatter lines 3-4, replace `description: Interrupt the stage you are in and put one question to a stronger model — a one-shot judge whose answer is filed verbatim and then acted on.` and `argument-hint: "[the question, in one line]"` with:

   ```md
   description: Interrupt the stage you are in and put one question, or several at once, to a stronger model — a one-shot judge per question whose answer is filed verbatim and then acted on. Use for /fankeel-ask, "問判官", "叫 fable", "這題我們解不開", or when a mid-stage question is worth a model above the one running the session.
   argument-hint: "[the question, in one line — or a list of them]"
   ```

   In `skills/fankeel-ask/SKILL.md`, replace `Produces one judgement, filed, that the stage then acts on.` and the `**Done when**` paragraph under it with:

   ```md
   Produces one judgement per question, filed, that the stage then acts on.

   **Done when** each brief is on disk, each judge has answered once, `judge.js
   record` has filed each answer verbatim, any `ask human:` question has been put
   to the user and filed with `judge.js answered`, and one line per judgement has
   said what the stage accepted. That list runs out: a second question to the same
   judge is what the one-shot shape exists to stop.
   ```

   In `skills/fankeel-ask/SKILL.md`, in `## Not a defect`, replace the row opening `| One question, then the stage carries on with others unanswered | One-shot means one. A second question in the same stage is a second `/fankeel-ask`, typed by the user,` (keep everything from ` — never a follow-up message to the same judge.` to the row's end) so the row reads:

   ```md
   | Several judges out at once, one per question | One-shot is per judge. A question to a judge that has answered is a new brief, typed by the user, or picked by the user at the follow-up `judge.js answered` prints for an answer outside every option — never a follow-up message to the same judge. The one message that is not a question is `Workflow returned:`, when `dispatch.workflow` is on: it hands the judge back the readers it asked for. |
   ```

   In `skills/fankeel-ask/SKILL.md`, replace the heading `## It interrupts; it does not run alongside` and the paragraph under it (`Not a background helper. … the stage resumes on the answer.`) with:

   ```md
   ## It interrupts the stage

   Not a background helper. It stops the stage, spends one judge dispatch per
   question plus the readers its profile allows (`dispatch.inflight`), and the
   stage resumes on the answers.
   ```

   In `skills/fankeel-ask/SKILL.md`, after the paragraph `**It never opens the gate.** … a judgement does not approve the output.` and before `## The four steps, in this order`, add:

   ```md
   ## Several questions at once

   Unrelated questions in one message, or a list, go out together; sources on one
   topic stay one brief. Step 1: `judge.js open` once, then one brief per
   question, `<n>` counting on. Step 2: every judge in one response, said as
   `N judges, on <judge.model>`. Step 3: `record` per brief with its own
   `--slug` as each returns, 3b for each `questions:`. `record` commits nothing;
   after the last, one commit carries every record, page and index row, then one
   version bump where the project releases per change.
   ```

   In `skills/fankeel-ask/SKILL.md`, in step 1, delete these two lines (step 3's `It prints html: <path> for every record` already says it):

   ```text
      `record` writes a self-contained HTML page beside every record, any
      chartroom fence in the judge's summary drawn as a picture.
   ```

   In `skills/fankeel-ask/SKILL.md`, in step 3, replace `A\n   `--slug` already on disk gets `-2`. A missing `--session`, `--brief` or\n   `--slug`, or neither or both of `--answer` and `--transcript`, exits 1\n   before anything is written.` with (record's own exit message names the missing flag):

   ```md
      `--slug` already on disk gets `-2`; a missing flag exits 1 before anything
      is written.
   ```

   keeping the `A` that ends the line before it, so the sentence reads `A --slug already on disk gets -2; a missing flag exits 1 before anything is written.`

   In `skills/fankeel-ask/SKILL.md`, in `## Output`, replace `` `## 白話` text. Copy those lines whole, without `reply:`, and add one line: `` with:

   ```md
   `## 白話` text. Copy those lines whole, without `reply:`, and add one line,
   per record when several were filed:
   ```

5. Run this task's test and every test that pins the skill's words:

   ```
   node --test tests/judge-batch.test.js tests/skills.test.js tests/agents.test.js tests/judge.test.js tests/judge-ask-entry.test.js tests/fanout-text.test.js tests/seen.test.js tests/why-skills.test.js tests/inflight-text.test.js tests/skill-altitude-text.test.js tests/judge-page-images.test.js tests/skill-size.test.js
   ```

   Expected: every test passes. `tests/skill-size.test.js` measures the edited skill at about 14310 bytes against the 14400 cap of step 3. If it reports `fankeel-ask is <n> bytes, cap 14400`, shorten the wording of `## Several questions at once` until it fits, keeping the six phrases this task's test pins; do not raise the cap again. Any other failure is a pinned phrase this task broke: put the phrase back.

6. Commit:

   ```
   git add skills/fankeel-ask/SKILL.md tests/judge-batch.test.js tests/skill-size.test.js
   git commit -m "feat: /fankeel-ask takes several questions in one message (ask-5)"
   ```

   The live check of ask-5's 完成條件 — one message with three unrelated urls giving three judgements, three rows and one commit plus one release — is a `/fankeel-ask` run, done at verify with the user; this task's test is the `node --test` half.

## Task 3: Guide section 「一次研究很多題」

Upstream: `docs/90-agent/todo/docs-23.md` (要做什麼 :10, 完成條件 :37); `docs/90-agent/judgements/2026-11-25-orca-parallel-agents.md` §7 :199-205 and :211. Read them first; where they say more than this task, they win. Task 2 lands the one-conversation list in the same round, so step 2 is written in its after-ask-5 form (:205).

**Files:**
- Modify: `docs/01-guide/getting-started.md` — frontmatter `last_verified` and `source_of_truth`; a new `## 一次研究很多題` section between `## 走完一條 route` and `## 看監控站`.
- Read: `docs/90-agent/todo/docs-23.md` — the entry's 完成條件
- Read: `docs/90-agent/judgements/2026-11-25-orca-parallel-agents.md` — §7, the three steps

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, haiku — profile agent.fankeel-implementer.model

1. Write the frontmatter change. In `docs/01-guide/getting-started.md`, replace lines 3-4 (`last_verified: 2026-11-09` and the `source_of_truth:` line) with:

   ```md
   last_verified: 2026-11-25
   source_of_truth: README.md, docs/02-architecture/pipeline.md, docs/90-agent/reference/station.md, skills/fankeel/SKILL.md, skills/fankeel-ask/SKILL.md, scripts/orient.js, scripts/task.js
   ```

2. Write the section. In `docs/01-guide/getting-started.md`, after the paragraph `這段期間 statusline 的 badge 顯示你在哪一站，…` and before `## 看監控站`, add:

   ```md
   ## 一次研究很多題

   要同時研究好幾個題目時，在一個對話裡一次交代就好。研究結論總表和版號都只由這個對話寫，不會互相蓋掉。

   1. 同一個主題的多個來源合成一題。打一次 `/fankeel-ask`，把網址都貼在同一則訊息裡。
   2. 彼此不相干的題目，在同一個對話貼一張題目清單。判官會同時出發。你只看監控站最上面的「等你決定」，或手機 `/m` 的「等你」格，在那裡直接點選項。
   3. 全部判決記下之前，什麼都不存進 git。最後一份記下後，一次 commit 全部判決，再升一版。

   還有研究開在別的對話時，先對每個對話說「先不要 commit、不要升版」。全部答完後，回其中一個對話說「把今天的判決一次收進 git、升一版」。

   可照抄的例子，三個不相干的網址放在同一則訊息：

       /fankeel-ask 這三題各判一份：
       1. https://github.com/owner/repo-a 值不值得借它的做法？
       2. https://example.com/article-b 這篇的主張對我們成立嗎？
       3. https://www.youtube.com/watch?v=xxxx 影片裡的流程我們缺哪一步？

   跑完會多三份判決，各有一頁網頁版。研究結論總表多三列，git 只多一個 commit 和一次升版。
   ```

3. Check it the way docs-23's 完成條件 says, plus docs-check for the guide's sentence rules:

   ```
   node scripts/version.js
   node scripts/todo-check.js
   node scripts/docs-check.js
   ```

   Expected: `version.js` prints the nineteen places agreeing; `todo-check.js` and `docs-check.js` report nothing for `docs/01-guide/getting-started.md` (no `long-sentence`, `bare-code` or `stock-opener`). A finding on this file is fixed by splitting the sentence it names.

4. Commit:

   ```
   git add docs/01-guide/getting-started.md
   git commit -m "docs: getting-started says how to research many questions at once (docs-23)"
   ```

## Coverage

| promise | task |
|---|---|
| judge-9 「判決 HTML 頁打開看不懂」: the record goes inside a closed `<details>`; the top shows plain, conclusion and ask-human only (lib/judgepage.js:294-306). | Task 1 |
| ask-5 「ask 一次只收一題」: skills/fankeel-ask/SKILL.md takes N questions — `judge.js open` once, N briefs, N judges dispatched in one response, `record` once per brief with its own `--slug`, then one docs commit and one version bump. judge.js needs no change (scripts/judge.js:290, :310, :341, :378). Same-topic URLs stay one brief. | Task 2 |
| docs-23 「一次研究很多題沒有說明」: docs/01-guide/getting-started.md gets the §7 three steps — same-topic questions become one, the user only reads 等你決定, nothing commits until the last one is in (orca-parallel-agents.md:199-205). | Task 3 |
| Done when three unrelated urls give three judgements and one commit, and `node --test` passes (orca-parallel-agents.md:209). | Task 2 (the `node --test` half; the live three-url run at verify) |
| Each plan task's brief names its TODO file and every judgement line this spec cites for it, and the implementer reads them first | Tasks 1, 2, 3 (each opens with an `Upstream:` line and lists them under `Read:`) |
| Every other row: the test its line names in the plan, failing before its change. | Task 1 (tests/judge-page.test.js, four `judge-9:` tests fail first), Task 2 (tests/judge-batch.test.js, the skill test fails first) |
