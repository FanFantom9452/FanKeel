---
status: design-intent
task: task-20261129T020731
date: 2026-11-29
---

# TODO 全表盤點 C inject Implementation Plan

**Goal:** cap the per-prompt block in three byte parts with the header's user data capped where it is printed, then re-judge the eight 已由腳本擋 rows, cut the rule lines whose fixed commands group B moved into `task.js stage`, and give the workflow-on briefs group E's fan-out parts sentence.
**Architecture:** lib/render.js gains `HEADER_CAP`, `ALWAYS_CAP`, `STAGE_CAP`, their sum `BLOCK_CAP`, `bytesAtReference` and `blockParts`; lib/stage-registry.js measures the three parts in place of each stage's hand-written `budget`, which lib/stages.js drops. The header cuts the task name to `TASK_WIDTH` and the neighbour list to `NEIGHBOUR_MAX` lines plus `+N more`. The rule cuts edit lib/stages.js text and the keyed rows of docs/90-agent/reference/enforcement.md together, because tests/enforcement.test.js ties them.
**Tech Stack:** Node >= 22.13 (package.json `engines`), CommonJS, `node:test`; no dependencies.
**Spec:** [2026-11-29-todo-patrol-design.md](2026-11-29-todo-patrol-design.md)
**Planned at:** a6c1576db

## Global Constraints

- No dependency may be added: package.json has no `dependencies` or `devDependencies`.
- `lib/` is 4-space indented; tests/stages.test.js, tests/render.test.js and the new tests/inject-caps.test.js are 2-space. Every file opens `'use strict';`.
- Caps are bytes, UTF-8, at `REFERENCE_ROOT = 59` (lib/render.js:849): `HEADER_CAP = 360`, `ALWAYS_CAP = 880`, `STAGE_CAP = 1750`, `BLOCK_CAP = HEADER_CAP + ALWAYS_CAP + STAGE_CAP` (2990), the index's `## 共用介面` row "caps". A part over its cap is cut, never raised (docs/90-agent/judgements/2026-11-29-inject-cap.md:188).
- Not changed here: the controlled block's `< 2400` characters (tests/render.test.js:826); notes 5 × 100 and next 120 characters (lib/registry.js:41-53).
- Measured at a6c1576db with the split this plan uses (header through `stage rules:`, then `ALWAYS.length` lines, then the rest), worst of the six profile crossings: header 287–358, ALWAYS 816–872 (plan), own 1449–1743 (land). Land has 7 bytes of own room.
- `ALWAYS.length <= 4` (tests/stages.test.js:60).
- Every stage keeps its `Read the fankeel-<stage> skill on entry:` rule; lib/stage-registry.js:94 throws without it.
- enforcement.md: one row per rule keyed `<stage>.<n>`, its second cell the rule's first five words with backticks, `*` and `|` removed (tests/enforcement.test.js:20, :43-50); every backticked path in the two enforcer columns exists (:57-68). A row whose first cell matches `^[a-z]+\.(\d+|when\.\S+)$` is read as a key, so a table of other rows must not open with one.
- Anchors stay substrings of their stage's rules (tests/pipeline-doc.test.js:19-27): audit's `dead references, never opinions`.
- survey keeps 8 rules and `Read whatever documents this area; say if code differs.` (tests/stages-branch.test.js:44-45); survey's rules still name `{{MAP}}` and `planned but not built` (tests/stages.test.js:419-423).
- Implementers run only their own test file; the parent runs `node scripts/suite.js --session <id> --fast` before committing a group.
- Commit subject `type: what changed` under 60 characters, one bullet per change `- <what changed> — <module>` (lib/stages.js:219).
- CJK is written directly, never as `\u` escapes.

## Risks

- Files that read the old budget or cap break once Task 1 lands: tests/stage-registry.test.js:37-53 sets `build.budget = 1`; skills/registry.json is deep-equalled (tests/stage-registry.test.js:21-26) and survey's `prompt_bytes` read from it (tests/stages-branch.test.js:42-51); tests/profile.test.js:555, :556 and :571 match `room under 2640`; tests/stages-intends.test.js:11 pins plan.3's old opening. — Task 1, Task 3 — each task fixes what it breaks in the same task (Task 1 Steps 7-10, Task 3 Steps 8-10) and regenerates skills/registry.json with `node scripts/stage-registry.js`.
- tests/input-check.test.js:133-136 match `cap 2,640 chars`, which goes red once Task 1 changes `BLOCK_CAP`, and again when C2 relabels `chars` as `bytes`. — Task 1 — the file is in row C's owns; Step 11 rewrites :133-136 to accept `cap 2,990` with either label and runs it.
- `profile set prompt.all` with 200 characters must still push a stage over (tests/profile.test.js:565-576): at a6c1576db, under 2990 bytes, survey reads -25 and every other stage stays under. — Task 1 — Step 10 runs tests/profile.test.js; Task 3 lengthens survey's rule, which only widens that margin.
- `ran:` lines print only on `cmdStage` (not `start`, which usually opens survey), and plan's intends and lint only on a re-run of `stage plan` with a plan on disk; a controlled stage's brain reads its rules through `renderBrief` and sees no `ran:` line (B's notes, items 1, 2, 5). — Task 3 — every cut rule keeps its command for whoever has no `ran:` line in view; Step 1 greps B's `STAGE_RUNS` first.
- The fan-out parts sentence is group E's, word for word; a brief grown past its cap trims the task name (`fit`, lib/render.js:941). — Task 2 — Step 8 runs tests/render-fanout.test.js, and the sentence is changed only together with E's five copies.
- Land's own part has 7 bytes of room under `STAGE_CAP`. — Task 1 — Step 1 measures before any code changes; Task 3 adds no land text.
- `taskOf` also feeds renderBrief's `fit()` trim (lib/render.js:839, :941) and the subagent line (:1015). — Task 2 — only the `FANKEEL ACTIVE` header (:99) and `otherLine` (:61) take the cut name; the others keep `taskOf`.

## Task 1: Three-part cap in bytes

**Files:**
- Modify: `lib/render.js:842-1054` — `HEADER_CAP`, `ALWAYS_CAP`, `STAGE_CAP`, `BLOCK_CAP` as their sum; `bytesAtReference`; `blockParts`; `blockSizes` in bytes; exports
- Modify: `lib/stage-registry.js` — `promptParts` replaces `promptBytes`; no `budget` read; `prompt_byte_budget` is `BLOCK_CAP`; `prompt_parts` per stage
- Modify: `skills/registry.json` — regenerated by `node scripts/stage-registry.js`: `prompt_byte_budget` 2990 and `prompt_parts` per stage
- Test: `tests/inject-caps.test.js`
- Test: `tests/stages.test.js`
- Test: `tests/stage-registry.test.js` — the `build.budget = 1` test (:37-53) becomes the parts check
- Test: `tests/profile.test.js` — `room under 2640` becomes `room under 2990` at :555, :556 and :571; the comment at :559
- Test: `tests/input-check.test.js` — :133-136 accept `cap 2,990` and either `chars` or `bytes`, so C2's label change keeps it green
- Read: `lib/stages.js` — `ALWAYS`, `NAMES`, `byName`; its seven `budget:` lines stay until Task 3 and nothing reads them after this task
- Read: `scripts/stage-registry.js` — the generator, `main()` writes skills/registry.json
- Read: `scripts/task.js` — :1652 prints `'room under ' + BLOCK_CAP`
- Read: `tests/stages-branch.test.js` — :42-51 reads survey's `prompt_bytes` from skills/registry.json
- Read: `tests/stages-archive-deferred.test.js` — :34-37 holds land's `prompt_bytes <= prompt_byte_budget`

**Interfaces:**
- Consumes: none
- Produces: `require('lib/render.js').HEADER_CAP === 360`, `.ALWAYS_CAP === 880`, `.STAGE_CAP === 1750`, `.BLOCK_CAP === 2990`; `bytesAtReference(out: string) → number`; `blockParts(out: string) → { header: number, always: number, own: number } | null`; `blockSizes(profile, root, now) → { [stage]: bytes }`; `require('lib/stage-registry.js').promptParts(stage) → { header, always, own, total }`; registry entries carry `prompt_bytes` (worst total), `prompt_byte_budget` (`BLOCK_CAP`) and `prompt_parts: { header, always, own }`.

**Components:** none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Measure before changing anything; every part must already be under its cap (header <= 360, ALWAYS <= 880, own <= 1750). If one is not, stop and report it — do not raise a cap.

   ```sh
   node -e "const {render,PLUGIN_ROOT,REFERENCE_ROOT}=require('./lib/render.js');const {NAMES,ALWAYS,FULL_ROUTE}=require('./lib/stages.js');const N=Date.parse('2026-08-21T12:00:00.000Z');const P=[true,false,'cited'].flatMap(a=>[false,'opus'].map(m=>({values:{'land.integration':'merge','land.push':false,'land.archivePlan':a,guard:'ask','dispatch.floor':'sonnet','judge.model':'fable','design.mockup':m}})));const b=s=>Buffer.byteLength(s,'utf8')+(s.split(PLUGIN_ROOT).length-1)*(REFERENCE_ROOT-PLUGIN_ROOT.length);for(const st of NAMES){const w=[0,0,0];for(const profile of P){const l=render({profile,mine:{sessionId:'aaaaaaaa-0000-4000-8000-000000000001',data:{task:'rework the colour ramp',claims:['statusline.ps1','statusline.sh'],stage:st,class:'architectural',route:FULL_ROUTE,active:true,started:new Date(N-7200e3).toISOString(),updated:new Date(N-60e3).toISOString()}},others:[],now:N}).split('\n');const i=l.indexOf('stage rules:'),j=i+1+ALWAYS.length;[l.slice(0,i+1).join('\n')+'\n',l.slice(i+1,j).join('\n')+'\n',l.slice(j).join('\n')].forEach((x,k)=>{w[k]=Math.max(w[k],b(x))});}console.log(st,w.join(' '));}"
   ```

   Expected at a6c1576db: `land 358 800 1743` is the closest (header ALWAYS own); `plan … 872 …` is ALWAYS's largest.

2. Write the failing test. In `tests/inject-caps.test.js`, the whole file:

   ```js
   'use strict';

   // docs/90-agent/plans/2026-11-29-todo-patrol-design.md §3 and
   // docs/90-agent/judgements/2026-11-29-inject-cap.md: the per-prompt block is
   // capped in three parts, each with an owner — the header (lib/render.js),
   // ALWAYS (lib/stages.js, every stage pays it) and a stage's own rules and
   // output shape (that stage). A part over its cap is cut, never raised.

   const test = require('node:test');
   const assert = require('node:assert/strict');
   const path = require('node:path');

   const { render, blockParts, blockSizes, bytesAtReference, HEADER_CAP, ALWAYS_CAP, STAGE_CAP, BLOCK_CAP } = require('../lib/render.js');
   const { NAMES, FULL_ROUTE } = require('../lib/stages.js');
   const profileLib = require('../lib/profile.js');

   const ROOT = path.join(__dirname, '..');
   const NOW = Date.parse('2026-08-21T12:00:00.000Z');
   const PROFILES = [true, false, 'cited'].flatMap((archive) => [false, 'opus'].map((mockup) => ({
     values: { 'land.integration': 'merge', 'land.push': false, 'land.archivePlan': archive, guard: 'ask', 'dispatch.floor': 'sonnet', 'judge.model': 'fable', 'design.mockup': mockup },
     sources: {}, unreadable: [],
   })));
   const mine = (stage) => ({
     sessionId: 'aaaaaaaa-0000-4000-8000-000000000001',
     data: { task: 'rework the colour ramp', claims: ['statusline.ps1', 'statusline.sh'], stage, class: 'architectural', route: FULL_ROUTE.slice(), active: true, started: new Date(NOW - 2 * 3600e3).toISOString(), updated: new Date(NOW - 60e3).toISOString() },
   });
   const block = (stage, profile) => render({ mine: mine(stage), others: [], now: NOW, profile });

   test('the three caps are 360, 880 and 1750 bytes, and the block cap is their sum', () => {
     assert.equal(HEADER_CAP, 360);
     assert.equal(ALWAYS_CAP, 880);
     assert.equal(STAGE_CAP, 1750);
     assert.equal(BLOCK_CAP, HEADER_CAP + ALWAYS_CAP + STAGE_CAP);
     assert.equal(BLOCK_CAP, 2990);
   });

   test('the three parts add up to the whole block, at every stage and profile', () => {
     for (const stage of NAMES) {
       for (const profile of PROFILES) {
         const out = block(stage, profile);
         const p = blockParts(out);
         assert.ok(p, stage + ' has no parts');
         assert.equal(p.header + p.always + p.own, bytesAtReference(out), stage);
       }
     }
   });

   test('every stage keeps each part under its own cap, and the message names whose part to cut', (t) => {
     for (const stage of NAMES) {
       const worst = { header: 0, always: 0, own: 0 };
       for (const profile of PROFILES) {
         const p = blockParts(block(stage, profile));
         for (const k of Object.keys(worst)) worst[k] = Math.max(worst[k], p[k]);
       }
       t.diagnostic(stage.padEnd(7) + 'header ' + worst.header + '/' + HEADER_CAP + '  ALWAYS ' + worst.always + '/' + ALWAYS_CAP + '  own ' + worst.own + '/' + STAGE_CAP);
       assert.ok(worst.header <= HEADER_CAP, stage + ' header is ' + worst.header + ' of ' + HEADER_CAP + ' bytes — shorten the header in lib/render.js; do not raise HEADER_CAP');
       assert.ok(worst.always <= ALWAYS_CAP, stage + ' ALWAYS is ' + worst.always + ' of ' + ALWAYS_CAP + ' bytes — shorten ALWAYS in lib/stages.js; do not raise ALWAYS_CAP');
       assert.ok(worst.own <= STAGE_CAP, stage + '\'s own rules and output shape are ' + worst.own + ' of ' + STAGE_CAP + ' bytes — cut a ' + stage + ' rule in lib/stages.js; do not raise STAGE_CAP');
     }
   });

   // The land block measured 2661 characters against the old 2640 under this
   // project's own profile (scripts/input-check.js, 2026-11-29 survey).
   test('land fits the block cap under the sample profiles and under this project\'s own profile', () => {
     for (const profile of PROFILES.concat([profileLib.read(ROOT, null)])) {
       const land = blockSizes(profile, '/r', NOW).land;
       assert.ok(land <= BLOCK_CAP, 'land is ' + land + ' of ' + BLOCK_CAP + ' bytes');
     }
   });

   test('a part over its cap reads as over: an own part padded past STAGE_CAP', () => {
     const out = block('land', PROFILES[0]);
     const padded = out + '\n  - ' + 'x'.repeat(STAGE_CAP);
     assert.ok(blockParts(padded).own > STAGE_CAP);
     assert.equal(blockParts(padded).header, blockParts(out).header);
     assert.equal(blockParts(padded).always, blockParts(out).always);
   });

   test('a block with no stage rules, or a controller\'s, has no parts', () => {
     assert.equal(blockParts('FANKEEL ACTIVE — x @ survey'), null);
     const controlled = { values: { 'stage.agents': ['survey'] }, sources: {}, unreadable: [] };
     assert.equal(blockParts(render({ mine: mine('survey'), others: [], now: NOW, root: '/r', profile: controlled })), null);
   });
   ```

3. Run it and watch it fail (`blockParts` is not exported yet):

   ```sh
   node --test tests/inject-caps.test.js
   ```

4. In `lib/render.js`, replace lines 849-854 (`const REFERENCE_ROOT = 59;` through the end of `sizeAtReference`) with:

   ```js
   const REFERENCE_ROOT = 59;
   // docs/90-agent/judgements/2026-11-29-inject-cap.md: the per-prompt block is
   // capped in three parts, in UTF-8 bytes at REFERENCE_ROOT, one owner each —
   // the header through `stage rules:` (this file), ALWAYS's lines
   // (lib/stages.js; every stage pays them) and a stage's own rules and output
   // shape (that stage). BLOCK_CAP is their sum and is never written by hand; a
   // part over its cap is cut, not raised (tests/inject-caps.test.js). The
   // header's user data — notes, next, the task name, neighbours — is capped
   // where it is printed, not by these numbers.
   const HEADER_CAP = 360;
   const ALWAYS_CAP = 880;
   const STAGE_CAP = 1750;
   const BLOCK_CAP = HEADER_CAP + ALWAYS_CAP + STAGE_CAP;
   function sizeAtReference(out) {
       const roots = out.split(PLUGIN_ROOT).length - 1;
       return out.length + roots * (REFERENCE_ROOT - PLUGIN_ROOT.length);
   }
   function bytesAtReference(out) {
       const text = String(out);
       const roots = text.split(PLUGIN_ROOT).length - 1;
       return Buffer.byteLength(text, 'utf8') + roots * (REFERENCE_ROOT - PLUGIN_ROOT.length);
   }

   // The block cut where its owner changes: through the `stage rules:` line,
   // then the ALWAYS.length lines after it, then the rest. Null for a block
   // with no `stage rules:` line, or a controller's, whose rules hold no ALWAYS.
   const ALWAYS_HEAD = '  - Never end a stage silently or ';
   function blockParts(out) {
       const { ALWAYS } = require('./stages.js');
       const lines = String(out).split('\n');
       const i = lines.indexOf('stage rules:');
       if (i === -1 || !String(lines[i + 1] || '').startsWith(ALWAYS_HEAD)) return null;
       const j = i + 1 + ALWAYS.length;
       const header = lines.slice(0, i + 1).join('\n') + '\n';
       const always = lines.slice(i + 1, j).join('\n') + (lines.length > j ? '\n' : '');
       const own = lines.slice(j).join('\n');
       return { header: bytesAtReference(header), always: bytesAtReference(always), own: bytesAtReference(own) };
   }
   ```

5. In `lib/render.js`, in `blockSizes`, change the line `out[stage] = sizeAtReference(render(...));` to measure bytes:

   ```js
           out[stage] = bytesAtReference(render({ mine: { sessionId: SAMPLE_SESSION, data }, others: [], now: t, root: root || '/r', profile }));
   ```

   and in the `module.exports` line at the end of `lib/render.js`, replace `REFERENCE_ROOT, BLOCK_CAP,` with:

   ```js
   REFERENCE_ROOT, HEADER_CAP, ALWAYS_CAP, STAGE_CAP, BLOCK_CAP, bytesAtReference, blockParts,
   ```

6. In `lib/stage-registry.js`, the whole file:

   ```js
   'use strict';

   // The pure logic behind scripts/stage-registry.js: every stage's rules
   // reduced to what another tool can check without parsing prose — the
   // sentence that gates entry to its skill, the sentence that gates leaving
   // it, and how many bytes the injected block spends today, whole and in the
   // three parts lib/render.js caps (HEADER_CAP, ALWAYS_CAP, STAGE_CAP).
   //
   // Sized at a reference plugin root rather than this checkout's, for the
   // same reason tests/render.test.js does at its own REFERENCE_ROOT: the real
   // output grows by wherever fankeel happens to be installed, and a number
   // that moved with the install path would never deep-equal between two
   // checkouts of the same commit. BLOCK_CAP in lib/render.js is set against the
   // same reference, which is what makes `prompt_bytes <= prompt_byte_budget`
   // mean anything.

   const fs = require('node:fs');
   const path = require('node:path');
   const { NAMES, byName } = require('./stages.js');
   const { render, bytesAtReference, blockParts, BLOCK_CAP } = require('./render.js');

   const NOW = Date.parse('2026-08-21T12:00:00.000Z');
   const ago = (ms) => new Date(NOW - ms).toISOString();
   const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
   const FULL_ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];

   // The worst case tests/inject-caps.test.js measures against: every `when`
   // rule crossed both ways, because the profile that turns one on is also the
   // one that binds against the cap.
   const PROFILES = [true, false, 'cited'].flatMap((archive) => [false, 'opus'].map((mockup) => ({
       values: { 'land.integration': 'merge', 'land.push': false, 'land.archivePlan': archive, guard: 'ask', 'dispatch.floor': 'sonnet', 'judge.model': 'fable', 'design.mockup': mockup },
   })));

   function entryFor(stage) {
       return {
           mine: { sessionId: MINE, data: { task: 'rework the colour ramp', claims: ['statusline.ps1', 'statusline.sh'], stage, class: 'architectural', route: FULL_ROUTE, active: true, started: ago(2 * 3600e3), updated: ago(60e3) } },
           others: [], now: NOW,
       };
   }

   // The worst of the six profile crossings, per part and whole, in UTF-8 bytes
   // at a 59-character root. Each part is its own worst, so the three can come
   // from different crossings and need not add up to `total`.
   function promptParts(stage) {
       const worst = { header: 0, always: 0, own: 0, total: 0 };
       for (const profile of PROFILES) {
           const out = render(Object.assign({ profile }, entryFor(stage)));
           const parts = blockParts(out);
           if (!parts) throw new Error(stage + ': the block has no `stage rules:` line followed by ALWAYS to cut at');
           for (const k of ['header', 'always', 'own']) if (parts[k] > worst[k]) worst[k] = parts[k];
           const size = bytesAtReference(out);
           if (size > worst.total) worst.total = size;
       }
       return worst;
   }

   // The tail of the rule that reads `Read the fankeel-<stage> skill on entry:
   // ...` — every stage carries exactly one, checked by
   // tests/stages.test.js's own coverage of that rule.
   function entryCondition(stage) {
       const re = new RegExp('^Read the fankeel-' + stage + ' skill on entry:\\s*(.+)$');
       for (const rule of byName(stage).rules) {
           const m = re.exec(rule);
           if (m) return m[1].trim();
       }
       return null;
   }

   // The first sentence of the `**Done when**` paragraph, without the markdown
   // bold markers. Stops at the first period followed by a capital letter,
   // `*` or a backtick — every stage's inline code (`` `skipped:` ``,
   // `` `TODO.md` ``) contains no period-then-space, so none of those false-
   // trigger the boundary.
   function stopCondition(root, stage) {
       const file = path.join(root, 'skills', 'fankeel-' + stage, 'SKILL.md');
       const text = fs.readFileSync(file, 'utf8');
       const m = /\*\*Done when\*\*\s+([\s\S]+?\.)\s+[A-Z*`]/.exec(text);
       return m ? ('Done when ' + m[1].replace(/\s+/g, ' ')) : null;
   }

   function buildRegistry(root) {
       const stages = NAMES.map((name) => {
           const entry_condition = entryCondition(name);
           const stop_condition = stopCondition(root, name);
           if (!entry_condition) throw new Error(name + ' names no "Read the fankeel-' + name + ' skill on entry:" rule');
           if (!stop_condition) throw new Error('skills/fankeel-' + name + '/SKILL.md carries no "**Done when**" sentence');
           const parts = promptParts(name);
           return {
               name,
               entry_condition,
               stop_condition,
               prompt_bytes: parts.total,
               prompt_byte_budget: BLOCK_CAP,
               prompt_parts: { header: parts.header, always: parts.always, own: parts.own },
           };
       });
       return { generated_by: 'scripts/stage-registry.js', stages };
   }

   module.exports = { buildRegistry, promptParts };
   ```

7. In `tests/stage-registry.test.js`, change the import line `const { NAMES, byName } = require('../lib/stages.js');` to:

   ```js
   const { NAMES } = require('../lib/stages.js');
   ```

   In `tests/stage-registry.test.js`, replace everything from the comment `// A budget test that cannot fail is not a test.` to the end of the file (:37-53) with:

   ```js
   // A cap test that cannot fail is not a test. The hand-written budget the old
   // version lowered to 1 is gone (2026-11-29 patrol §3); blockParts is what the
   // registry measures with, so an own part padded past STAGE_CAP has to read as
   // over it.
   test('a part over its cap actually fails the check it exists for', () => {
     const { blockParts, STAGE_CAP } = require('../lib/render.js');
     const { stages } = buildRegistry(ROOT);
     assert.ok(stages.every((s) => s.prompt_parts.own <= STAGE_CAP));
     assert.ok(blockParts('stage rules:\n  - Never end a stage silently or x\n  - a\n  - b\n  - c\n  - ' + 'x'.repeat(STAGE_CAP)).own > STAGE_CAP);
   });
   ```

   :28-35 stays as it is: `prompt_byte_budget` is `BLOCK_CAP` now.

   In `tests/profile.test.js`, replace lines 555-556 (`const roomLine = /^room under 2640: (.*)$/m.exec(out)[1];` and the `assert.match` after it) with:

   ```js
       const roomLine = /^room under 2990: (.*)$/m.exec(out)[1];
       assert.match(out, /^room under 2990: survey -?\d+ · design -?\d+ · plan -?\d+ · build -?\d+ · verify -?\d+ · audit -?\d+ · land -?\d+$/m);
   ```

   In `tests/profile.test.js`, replace the comment at line 559 (`// survey floor -90: raised by the considerations row …`) with:

   ```js
           // survey floor -90 dates from the 2640-character cap (11-06 considerations row, 11-24 scale: line); BLOCK_CAP in lib/render.js is 2990 bytes now, the sum of the three parts, and survey has 180 bytes of room at a6c1576db
   ```

   In `tests/profile.test.js`, replace line 571 (`const room = /^room under 2640: (.*)$/m.exec(out)[1]…`) with:

   ```js
       const room = /^room under 2990: (.*)$/m.exec(out)[1].split(' · ').map((p) => p.split(' '));
   ```

8. In `tests/stages.test.js`, delete the whole test `'a full injection of rules stays under a few hundred characters'` (lines 70-104 at a6c1576db): `STAGE_CAP` in tests/inject-caps.test.js is the stage-rules cap now (inject-cap.md:197). Then replace the whole test `'verify runs the suite through suite.js, land asks --check first, and all seven stages stay inside their budgets'` with:

   ```js
   // 2026-10-10 workflow-gaps: verify ran the tests by hand and left no record, so
   // land ran the whole suite a second time to get one. 2026-11-29 patrol §3: every
   // stage answers to the three caps, not to a hand-written budget.
   test('verify runs the suite through suite.js, land asks --check first, and every stage fits the three parts of the cap', () => {
     const { buildRegistry } = require('../lib/stage-registry.js');
     const { HEADER_CAP, ALWAYS_CAP, STAGE_CAP, BLOCK_CAP } = require('../lib/render.js');
     assert.match(byName('verify').rules[0], /^Run `node \{\{SUITE\}\} --session <id> --fast`/);
     const land = byName('land').rules;
     assert.match(land[land.length - 1], /^Output: `node \{\{SUITE\}\} --session <id> --check` first/);
     for (const s of buildRegistry(require('node:path').join(__dirname, '..')).stages) {
       const p = s.prompt_parts;
       assert.ok(p.header <= HEADER_CAP, s.name + ' header is ' + p.header + ' of ' + HEADER_CAP + ' bytes — shorten the header in lib/render.js');
       assert.ok(p.always <= ALWAYS_CAP, s.name + ' ALWAYS is ' + p.always + ' of ' + ALWAYS_CAP + ' bytes — shorten ALWAYS in lib/stages.js');
       assert.ok(p.own <= STAGE_CAP, s.name + ' own rules are ' + p.own + ' of ' + STAGE_CAP + ' bytes — cut a ' + s.name + ' rule in lib/stages.js');
       assert.equal(s.prompt_byte_budget, BLOCK_CAP);
       assert.ok(s.prompt_bytes <= BLOCK_CAP, s.name + ' spends ' + s.prompt_bytes + ' of ' + BLOCK_CAP + ' bytes');
     }
   });
   ```

9. Regenerate the registry; it prints `skills/registry.json written.`:

   ```sh
   node scripts/stage-registry.js
   ```

10. Run this task's test files and the two that read the registry, and watch them pass:

    ```sh
    node --test tests/inject-caps.test.js tests/stages.test.js tests/stage-registry.test.js tests/profile.test.js tests/stages-branch.test.js tests/stages-archive-deferred.test.js
    ```

11. In `tests/input-check.test.js`, replace lines 133-136 (from `assert.match(text, /injected on every prompt \(hook block, sample entry; cap 2,640 chars\):/);` through the closing `}` of the `for` loop) with:

    ```js
      assert.match(text, /injected on every prompt \(hook block, sample entry; cap 2,990 (chars|bytes)\):/);
      for (const [stage, c] of Object.entries(sizes)) {
        const head = stage.padEnd(8) + c.toLocaleString('en-US').padStart(6);
        assert.ok(text.includes(head + ' chars') || text.includes(head + ' bytes'), 'no line for ' + stage);
      }
    ```

    Then run it and watch it pass:

    ```sh
    node --test tests/input-check.test.js
    ```

12. Commit: `feat: cap the injected block in three byte parts`, bullets `- HEADER_CAP, ALWAYS_CAP, STAGE_CAP, blockParts — lib/render.js`, `- three-part promptParts, no budget — lib/stage-registry.js`, `- parts check replaces the 1-byte budget — tests/stage-registry.test.js`, `- room under 2990 — tests/profile.test.js`, `- cap 2,990, either label — tests/input-check.test.js`, `- regenerated — skills/registry.json`.

## Task 2: Header caps, and the fan-out parts line

**Files:**
- Modify: `lib/render.js:41-1054` — `TASK_WIDTH`, `headTaskOf` in `whereLines` (:99) and `otherLine` (:61); `NEIGHBOUR_MAX` and `+N more` in `render` (:379-391); `fanoutPartsLine` beside `fanoutCommand` (:721), group E's sentence, pushed in the two workflow-on brief lines (:783, :1045); exports
- Test: `tests/render.test.js`
- Read: `lib/guard.js` — `sharedWith(mine, other, alive).clash`, which marks the overlapping neighbour
- Read: `docs/90-agent/plans/2026-11-29-todo-patrol-e-fanout.md` — `partsRule`, the sentence word for word

**Interfaces:**
- Consumes: `require('lib/render.js').BLOCK_CAP` and `bytesAtReference(out)` from Task 1; `require('lib/workflow-fanout.js').PART_MAX: number` and `node scripts/fanout.js add --session <id> --stage <stage> --items -` / `node scripts/fanout.js write --session <id> --stage <stage> --inflight <n|unlimited> --pending` (index `## 共用介面` row `fanout.js add`, group E; E's plan Task 2 Produces gives the flag form)
- Produces: `require('lib/render.js').TASK_WIDTH === 60`, `.NEIGHBOUR_MAX === 4`; the header and each neighbour line show at most 60 code points of the task name, the 60th `…` when cut; `also in progress:` holds at most 4 non-overlapping lines, every overlapping one, then `  - +<n> more` when any were left out; with `dispatch.workflow` on, the stage-agent brief (survey, verify, audit) and the judge brief carry, word for word, group E's sentence (E's plan, `partsRule`): `  - Past <PART_MAX> characters of items, a Bash command is cut before fanout.js reads it: send them in parts, `fanout.js add --session <id> --stage <stage> --items -` once per part, then the same `write` with `--pending` in place of `--items -`.` (backticks as in E's `partsRule`)

**Components:** none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing tests. In `tests/render.test.js`, after the test `'a neighbour that took part of my work says so on its line, and a third session does not see it'`, add:

   ```js
   // 2026-11-29 patrol §3: the header's user data has caps of its own. The task
   // name is cut to TASK_WIDTH; neighbours stop at NEIGHBOUR_MAX lines plus one
   // `+N more` line, and an overlapping neighbour is always shown, because its
   // line carries the CLASH warning (docs/90-agent/judgements/2026-11-29-inject-cap.md:206).
   const NEIGHBOUR = (i) => 'dddddddd-0000-4000-8000-00000000000' + i;

   test('a task name past TASK_WIDTH is cut to it, ending in an ellipsis, in the header and on a neighbour line', () => {
     const { TASK_WIDTH } = require('../lib/render.js');
     const long = '盤點'.repeat(40);
     const out = render({ mine: entry(MINE, { task: long }), others: [entry(THEIRS, { task: long, claims: ['x.ts'] })], now: NOW });
     const shown = /^FANKEEL ACTIVE — (.*) @ implement$/m.exec(out)[1];
     assert.equal(Array.from(shown).length, TASK_WIDTH);
     assert.ok(shown.endsWith('…'), shown);
     assert.ok(blockAfter(out, 'also in progress:')[0].startsWith('  - ' + shown + ' @ '));
   });

   test('a task name of exactly TASK_WIDTH is left whole', () => {
     const { TASK_WIDTH } = require('../lib/render.js');
     const exact = 'a'.repeat(TASK_WIDTH);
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
   ```

2. In `tests/render.test.js`, in the test `'no stage’s rules cost more than a readable preamble'`, replace the comment block from `// 2400 is the third raise on this branch and should be the last.` through `// passing", ALWAYS[1] gave up a word, and nobody asked for more room.` with:

   ```js
     // 2026-11-29 patrol §3: one cap for every stage, BLOCK_CAP in bytes, the sum
     // of the three parts tests/inject-caps.test.js holds one by one. The
     // per-stage numbers it replaced (2640, 2670 for land, 2720 for survey) had
     // been raised eight times in four weeks (inject-cap.md:146).
   ```

   and in `tests/render.test.js`, replace the four-line comment plus the assertion from `// raised by the considerations row (11-06 patrol), then survey's scale:` through `assert.ok(size < (stage === 'survey' ? 2720 : stage === 'land' ? 2670 : 2640), …);` with:

   ```js
       const { BLOCK_CAP, bytesAtReference } = require('../lib/render.js');
       assert.ok(bytesAtReference(out) <= BLOCK_CAP, stage + ' injection is ' + bytesAtReference(out) + ' of ' + BLOCK_CAP + ' bytes under a ' + REFERENCE_ROOT + '-character plugin root');
   ```

3. In `tests/render.test.js`, in the test `'a bounded design with design.mockup on and no stage agents is under the cap'`, replace its last four lines (from `const size = sizeAtReference(out);` to the `assert.ok(size < BLOCK_CAP, …)`) with:

   ```js
     const { bytesAtReference } = require('../lib/render.js');
     const size = bytesAtReference(out);
     t.diagnostic('bounded design with a mockup ' + size + ' bytes at a ' + REFERENCE_ROOT + '-char root');
     assert.ok(size <= BLOCK_CAP, 'the bounded design block with design.mockup on is ' + size + ' bytes');
   ```

4. Run them and watch the new tests fail:

   ```sh
   node --test tests/render.test.js
   ```

5. In `lib/render.js`, after line 46 (`const stageOf = …`), add:

   ```js
   // 2026-11-29 patrol §3: the per-prompt header's own caps. A task name is cut
   // to TASK_WIDTH code points, the last one `…`, in the header and on a
   // neighbour's line only — renderBrief's fit() trims the brief's own copy.
   const TASK_WIDTH = 60;
   function headTaskOf(data) {
       const chars = Array.from(taskOf(data));
       return chars.length > TASK_WIDTH ? chars.slice(0, TASK_WIDTH - 1).join('') + '…' : chars.join('');
   }
   // At most this many neighbour lines that overlap nothing, then `+N more`. A
   // neighbour that overlaps is always shown: its line carries the CLASH warning.
   const NEIGHBOUR_MAX = 4;
   ```

   In `lib/render.js`, in `otherLine`, change its first line to:

   ```js
       let line = '  - ' + headTaskOf(other.data) + ' @ ' + stageOf(other.data);
   ```

   In `lib/render.js`, in `whereLines`, change the header element to:

   ```js
           'FANKEEL ACTIVE — ' + headTaskOf(data) + ' @ ' + stageOf(data) + (at ? '  (' + at.step + ' of ' + at.steps + ')' : ''),
   ```

6. In `lib/render.js`, in `render`, replace the line `for (const other of rest) lines.push(otherLine(data, other, now, rest, mine && mine.sessionId));` with:

   ```js
           let shown = 0;
           let hidden = 0;
           for (const other of rest) {
               const overlaps = sharedWith(data, other, rest).clash.length > 0;
               if (!overlaps && shown >= NEIGHBOUR_MAX) { hidden++; continue; }
               if (!overlaps) shown++;
               lines.push(otherLine(data, other, now, rest, mine && mine.sessionId));
           }
           if (hidden) lines.push('  - +' + hidden + ' more');
   ```

7. In `lib/render.js`, after `fanoutCommand` (:721-722), add:

   ```js
   // 2026-11-29 patrol §6 (group E, 共用介面 `fanout.js add`): the Bash tool cuts
   // a command past 8,191 characters before fanout.js runs. Group E's sentence,
   // word for word, as in agents/fankeel-brain.md, agents/fankeel-judge.md,
   // lib/children.js and skills/fankeel-design/mockup.md.
   const fanoutPartsLine = () => '  - Past ' + require('./workflow-fanout.js').PART_MAX + ' characters of items, a Bash command is cut before fanout.js reads it:'
       + ' send them in parts, `fanout.js add --session <id> --stage <stage> --items -` once per part,'
       + ' then the same `write` with `--pending` in place of `--items -`.';
   ```

   In `lib/render.js`, in `renderBrainBrief`, directly after the `lines.push('  - You cannot run Workflow, and profile \`dispatch.workflow\` is on: …');` call (:783), add:

   ```js
           lines.push(fanoutPartsLine());
   ```

   In `lib/render.js`, replace the judge's line (:1045) `if (workflowOn(profile && profile.values)) lines.push('  - workflow: on — …');` by wrapping it, keeping its text unchanged:

   ```js
           if (workflowOn(profile && profile.values)) {
               lines.push('  - workflow: on — profile `dispatch.workflow`: your readers go as one script, not as Agent calls. Pipe a JSON array of `{ "label", "prompt", "agentType", "model" }` in a heredoc to `' + fanoutCommand(mine.sessionId, 'ask', n) + '` and return the one line it prints, `workflow: <path>`, and nothing else. The controller runs it and messages you once, `Workflow returned:` and `[{ label, result }]`: your readers\' results, not a second question. Then check and answer as your agent file says.');
               lines.push(fanoutPartsLine());
           }
   ```

   and in `lib/render.js`, in the `module.exports` line, after `BRIEF_MAX,` add:

   ```js
   TASK_WIDTH, NEIGHBOUR_MAX,
   ```

8. Run them and watch them pass, then the brief neighbour that pins the workflow-on brief:

   ```sh
   node --test tests/render.test.js tests/inject-caps.test.js
   node --test tests/render-fanout.test.js
   ```

   tests/render-fanout.test.js is not this group's; if it fails on the added line, paste the failing names into the completion note (notes file, item 6).

9. Commit: `feat: cap header task name and neighbour lines`, bullets `- TASK_WIDTH, NEIGHBOUR_MAX, +N more — lib/render.js`, `- fan-out parts line in the workflow-on briefs — lib/render.js`, `- cap assertions in bytes against BLOCK_CAP — tests/render.test.js`.

## Task 3: Re-judge the eight 已由腳本擋 rows, cut the rules B's `ran:` lines replace

**Files:**
- Modify: `lib/stages.js:105-444` — survey rule 1, plan rule 3 and audit rules 0-1 read `ran:` lines; nothing else in the rules changes; the seven `budget:` lines go; the 2400 comments at :111-114 and :211-212 are corrected
- Modify: `docs/90-agent/reference/enforcement.md` — survey.1, plan.3, audit.0-audit.5, design.when.design.mockup and land.9 rows; a re-judge table of the eight rows; `last_verified`
- Modify: `skills/registry.json` — regenerated by `node scripts/stage-registry.js`: survey's, plan's and audit's bytes
- Test: `tests/stages.test.js`
- Test: `tests/stages-intends.test.js` — :11 takes plan.3's new opening
- Read: `scripts/stage-registry.js` — the generator
- Read: `scripts/task.js` — group B's `ran: <command>` lines, printed by `cmdStage` only (not `start`, not `task`)
- Read: `tests/enforcement.test.js` — how rows are keyed and opened
- Read: `tests/pipeline-doc.test.js` — audit's anchor
- Read: `hooks/away-deny.js` — a path the re-judge or a rule row cites
- Read: `hooks/gate.js` — a path the re-judge or a rule row cites
- Read: `hooks/guard.js` — a path the re-judge or a rule row cites
- Read: `lib/situation.js` — a path the re-judge or a rule row cites
- Read: `lib/plantasks.js` — a path the re-judge or a rule row cites
- Read: `scripts/ledger.js` — a path the re-judge or a rule row cites
- Read: `lib/suite.js` — a path the re-judge or a rule row cites
- Read: `scripts/map.js` — a path the re-judge or a rule row cites

**Interfaces:**
- Consumes: `ran:` lines — `node scripts/task.js stage <survey|plan|audit>` prints `ran: node <plugin>/scripts/<script>[ <args>]` then `  <first non-blank output line>` (index `## 共用介面`, group B; B's notes item 6): survey and plan `map.js`; audit `docs-check.js` then `residue.js`; plan, once a plan newer than `started` is on disk, `task.js intends <rel> --session <id>` and `ledger.js --plan <rel> lint`. None prints on `start`, and a controlled stage's brain (renderBrief) never sees them. The registry fields from Task 1 (`prompt_parts`).
- Produces: `byName('survey').rules[1]`, `byName('plan').rules[3]` and `byName('audit').rules[0]` as written in Step 3; audit has 6 rules (`audit.0`–`audit.5`); `byName(<stage>).budget === undefined` for every stage

**Components:** none

**Dispatch:** implementer, sonnet — the plan carries the text and the table; transcription plus tests.

Each cut keeps the command for whoever sees no `ran:` line — a survey entered by `start`, and a controlled stage's brain — so nothing the brain needs goes (B's notes, items 2 and 5). Not cut, because B does not run them: survey.js (survey.0), docs-audit.js (audit.2 → audit.1), todo-check.js (land.1), and the fixed SendMessage sentences in `controlRules`.

1. Check what B's `task.js stage` prints. `map.js`, `docs-check.js`, `residue.js`, `intends` and `ledger.js … lint` must each appear in its `STAGE_RUNS`; for one that does not, keep its old rule and record `Ruling: <script> has no ran: line in B's task.js; rule kept` with `ledger.js ruling`.

   ```sh
   grep -n "STAGE_RUNS\|ran: " scripts/task.js
   grep -n -E "map\.js|docs-check\.js|residue\.js|'intends'|'lint'" scripts/task.js
   ```

2. Write the failing test. In `tests/stages.test.js`, after the test `'survey generates the map and reads what it says about intent'`, add:

   ```js
   // 2026-11-29 patrol §2 and §4: `task.js stage` runs map.js at survey and plan,
   // intends and lint at plan once a plan is written, and docs-check.js and
   // residue.js at audit, each under `ran: <command>` (group B). The rules say how
   // to use those lines and keep the command for whoever has none in view: a
   // survey entered by `start`, and a stage agent reading its brief.
   test('survey, plan and audit read the ran: lines task.js stage printed, and keep the command for whoever has none', () => {
     const survey = byName('survey').rules;
     assert.equal(survey[1], 'Map: quote `node {{MAP}}`\'s `ran:` line; entered by `start`, or none in view: run it. Read what is planned but not built.');
     assert.equal(survey.some((r) => r.startsWith('Run `node {{MAP}}`')), false);
     const plan = byName('plan').rules;
     assert.equal(plan[3], 'Before the gate: re-run `task.js stage plan`; its `ran:` lint line must read clean (none in view: `task.js intends <f>`, `ledger.js --plan <f> lint`). Then one fankeel-reviewer over design and plan, returning only promises with no task and Files blocks that disagree with their task.');
     const audit = byName('audit').rules;
     assert.equal(audit.length, 6);
     assert.equal(audit[0], 'Quote the `ran:` lines for `node {{DOCS_CHECK}}` and `node {{RESIDUE}}`, non-git too (none in view: run them) — dead references, never opinions.');
     assert.equal(audit.some((r) => /^Run `node \{\{(DOCS_CHECK|RESIDUE)\}\}`/.test(r)), false);
   });

   // inject-verdicts.md:65: none of the eight rows classed 已由腳本擋 is blocked
   // whole, so no rule shrank for it; the plan rule that names three blocks stays.
   test('the rules the re-judge kept are still there, word for word', () => {
     assert.equal(byName('design').rules[0], '`## Situation` confirmed, then the approach; wait for a yes.');
     assert.match(byName('plan').rules.join('\n'), /^Every `## Task N:` carries `\*\*Files:\*\*`, `\*\*Interfaces:\*\*` and a `\*\*Dispatch:\*\*` line/m);
     assert.ok(byName('design').when.some((w) => w.text.startsWith('Mockup first: one page at')));
     const land = byName('land').rules;
     assert.equal(land[land.length - 1], 'Output: `node {{SUITE}} --session <id> --check` first; red stops.');
   });

   // 2026-11-29 patrol §3: the seven hand-written budgets are gone; the three caps
   // in lib/render.js are the only numbers a stage answers to.
   test('no stage carries a hand-written budget', () => {
     for (const name of NAMES) assert.equal(byName(name).budget, undefined, name + ' still carries a hand-written budget');
   });
   ```

3. In `lib/stages.js`, in the survey stage's `rules`, replace `'Run \`node {{MAP}}\`; read what is planned but not built.',` with:

   ```js
               'Map: quote `node {{MAP}}`\'s `ran:` line; entered by `start`, or none in view: run it. Read what is planned but not built.',
   ```

   In `lib/stages.js`, in the plan stage's `rules`, replace the rule opening `'Before the gate: \`task.js intends <f>\`, \`ledger.js --plan <f> lint\` clean, then one fankeel-reviewer` with:

   ```js
               'Before the gate: re-run `task.js stage plan`; its `ran:` lint line must read clean (none in view: `task.js intends <f>`, `ledger.js --plan <f> lint`). Then one fankeel-reviewer over design and plan, returning only promises with no task and Files blocks that disagree with their task.',
   ```

   In `lib/stages.js`, in the audit stage's `rules`, replace the two lines `'Run \`node {{DOCS_CHECK}}\` — dead references, never opinions.',` and `'Run \`node {{RESIDUE}}\`, non-git too.',` with the one line:

   ```js
               'Quote the `ran:` lines for `node {{DOCS_CHECK}}` and `node {{RESIDUE}}`, non-git too (none in view: run them) — dead references, never opinions.',
   ```

   In `lib/stages.js`, delete these seven lines, one in each stage object (lines 235, 273, 303, 328, 353, 382, 422 at a6c1576db), comments included:

   ```js
           budget: 2820, // raised by the considerations row (11-06 patrol), then the scale: template line (11-24 todo patrol 5): 2810 measured
           budget: 2790,
           budget: 2760, // raised by the considerations row (11-06 patrol)
           budget: 2760, // raised by the considerations row (11-06 patrol)
           budget: 2790,
           budget: 2790,
           budget: 2900, // raised by archive-plan-1's deferred-step tail (11-18 todo patrol): land.archivePlan=cited measured 2850 of 2850 before it, 2899 after
   ```

   In `lib/stages.js`, replace lines 111-114 (from `length in the stage skills. The whole injection is capped at 2400 characters` to `// rather than here.`) with:

   ```js
   // length in the stage skills. ALWAYS is capped on its own, at ALWAYS_CAP bytes
   // in lib/render.js (tests/inject-caps.test.js), and a rule added here has to
   // be bought rather than granted: that test's message names the part over.
   ```

   In `lib/stages.js`, replace lines 211-212 (`// than intent: build's injection sits exactly at the cap in` and the line after it) with:

   ```js
   // than intent: build's rules sat at their cap when this was written, and a
   // cap is displaced into rather than raised, so
   ```

4. Run the tests; tests/enforcement.test.js now fails on survey.1, plan.3 and the audit rows, which Step 5 fixes:

   ```sh
   node --test tests/stages.test.js tests/enforcement.test.js tests/pipeline-doc.test.js tests/inject-caps.test.js
   ```

   The plan cut adds about 90 bytes to plan's own part (1505 of 1750 before) and the survey cut about 60 (1634 before); tests/inject-caps.test.js must stay green.

5. In `docs/90-agent/reference/enforcement.md`, change the frontmatter line `last_verified: 2026-11-26` to `last_verified: 2026-11-29`, then replace the survey.1 row with:

   ```md
   | survey.1 | Map: quote node {{MAP}}'s ran: | `scripts/task.js` | none | `task.js stage survey` runs `scripts/map.js` and prints its first line under `ran:` (2026-11-29 patrol §2); `start` and a controlled stage's brain get none, so the rule keeps the command for them. Nothing checks it was quoted, or the planned-not-built pages read. |
   ```

   In `docs/90-agent/reference/enforcement.md`, replace the plan.3 row with:

   ```md
   | plan.3 | Before the gate: re-run task.js | `scripts/task.js` | `scripts/ledger.js` | `task.js stage plan`, with a plan newer than `started` on disk, runs `task.js intends` and `ledger.js lint` on it and prints each first line under `ran:` (2026-11-29 patrol §2). Nothing makes the re-run happen before the gate, nothing holds a lint that is not clean, and nothing records that the reviewer went out. |
   ```

   In `docs/90-agent/reference/enforcement.md`, replace the seven rows `audit.0` through `audit.6` with these six:

   ```md
   | audit.0 | Quote the ran: lines for | `scripts/task.js` | `scripts/docs-check.js`, `scripts/residue.js` | `task.js stage audit` runs both and prints each first line under `ran:` (2026-11-29 patrol §2); quoting them, and running them when none is in view, is prose. |
   | audit.1 | Fortnightly, node {{DOCS_AUDIT}} runs the | none — prose only | `scripts/docs-audit.js` | `scripts/orient.js` prints an `audit:` line when the last run is over the window; nothing makes the deep pass run. |
   | audit.2 | package.json: fankeel? Its scripts, not | none — prose only | none | — |
   | audit.3 | One read-only adversary, one workflow | none — prose only | none | — |
   | audit.4 | Read the fankeel-audit skill on | none — prose only | `scripts/todo-check.js` | todo-check reports a TODO link a move left dead, when run. |
   | audit.5 | Output: worst-first, one line per | none — prose only | none | — |
   ```

   In `docs/90-agent/reference/enforcement.md`, replace the `design.when.design.mockup` row (inject-verdicts.md:100: guard.js holds the opposite direction) with:

   ```md
   | design.when.design.mockup | Mockup first: one page at | none — prose only | none | Not held: nothing makes the mockup come before the approach. What `hooks/guard.js` does refuse is the opposite order — a fankeel-mockup dispatch before `## Situation` is confirmed (hooks/guard.js:401-404) — and, through entryProblem in `lib/situation.js`, a dispatch whose last `## Situation` has no `mockup:` line, says `none`, says `sketches` without a `direction sketch:` prompt or `direction:` line, or says `phone no` for a phone frame. rulesFor drops it on a stage agent's design, which has no agent that can write a page. |
   ```

   In `docs/90-agent/reference/enforcement.md`, replace the `land.9` row with:

   ```md
   | land.9 | Output: node {{SUITE}} --session <id> | `scripts/task.js` | none | The land verb refuses through blocker in `lib/suite.js` (scripts/task.js:2165-2166): no record, a red one, a fast one, or code changed since its sha. Not held: a project with no test command and no declared tier (blocker returns null, lib/suite.js:692), a red run whose failures were red at base too (:695-701), and a land that never runs the land verb. The output shape is not checked. |
   ```

6. In `docs/90-agent/reference/enforcement.md`, after the table under `## The table` ends (before `## 換站順序`), add:

   ```md
   ## 已由腳本擋，逐列重判（2026-11-29）

   The 2026-11-29 reader table classed eight rules 已由腳本擋 — a hook already blocks it, the text only repeats it. Re-judged row by row against this page ([inject-verdicts](../judgements/2026-11-29-inject-verdicts.md)): none is blocked whole, so no rule text shrank for it, and each keeps the half no hook reaches. C11–C14 are printed once at stage entry (scripts/task.js:913, :920-922), not per prompt, so they are not in the table above (its `Not in this table` line).

   | row | rule | the half a hook blocks | the half nothing blocks | verdict |
   |---|---|---|---|---|
   | C11 | AWAY_RULE (lib/stages.js:715) | Once `task.js away` set `leavingAt`, hooks/away-deny.js:83-89 denies the permission prompt and queues it; :43-52 returns null, and nothing is denied, while away is unset. | Running `task.js away` when the user says they are leaving; never writing that a gate passed, never answering one. | half — text stays |
   | C12 | PREANSWER_HOLD (lib/stages.js:711) | hooks/gate.js:202-207 preanswerFor answers a single-question gate the pre-answer names, and refuses the rest after a handover. | Writing the report and gate as always with exactly one `(Recommended)`; a means the spec and plan do not name is asked about, and its refusal noted with `task.js note "later: …"`. | half — text stays |
   | C13 | GATE_REPORT_RULE (lib/stages.js:668) | hooks/gate.js:775-779 refuses a stage gate while the report file is missing; a controlled stage gets no copy (lib/stages.js:674). | That the report's `json gate` block holds the questions actually asked. | half — text stays |
   | C14 | FOUND_RULE (lib/stages.js:643) | scripts/task.js:1179-1182 refuses a forward `task.js stage` while a `found:` item names no TODO id (foundRefusal, :1047). | A problem met on the way that never reaches a `found:` line. | half — text stays |
   | design 1 | design.0 | hooks/guard.js:401-404 refuses a fankeel-mockup dispatch, and hooks/guard.js:518 a front-end edit, until `## Situation` is confirmed. | A design with no mockup and no front-end edit: confirming the Situation first and waiting for a yes. | half — text stays |
   | design M | design.when.design.mockup | Nothing: hooks/guard.js:401-404 holds the opposite order, Situation before mockup. | Drawing the mockup before the approach. | not blocked — necessary |
   | plan 5 | plan.4 | Nothing for the three blocks: lib/plantasks.js:1200-1202 reports only a fence naming no Files path; scripts/ledger.js:387-388 serialises a task with no Files block and says so; a missing Dispatch line is not reported. | Every task carrying Files, Interfaces and Dispatch. | not blocked — necessary |
   | land 10 | land.9 | scripts/task.js:2165-2166 refuses the land verb through `suite.blocker`. | No test command (lib/suite.js:692 returns null), a base already red (:695-701), and a land that skips the verb. | half — text stays |
   ```

7. Run them and watch them pass:

   ```sh
   node --test tests/stages.test.js tests/enforcement.test.js tests/pipeline-doc.test.js tests/inject-caps.test.js
   ```

8. In `tests/stages-intends.test.js`, replace line 11, the match on plan.3's old opening, with:

   ```js
     assert.match(byName('plan').rules.join('\n'), /^Before the gate: re-run `task\.js stage plan`; its `ran:` lint line must read clean/m);
   ```

9. Regenerate the registry (survey's, plan's and audit's bytes moved); it prints `skills/registry.json written.`:

   ```sh
   node scripts/stage-registry.js
   ```

10. Run the neighbours that read the rule and the registry, and watch them pass:

    ```sh
    node --test tests/stages-intends.test.js tests/stages-branch.test.js tests/stage-registry.test.js tests/stages-archive-deferred.test.js tests/profile.test.js
    ```

11. Commit: `refactor: rules read ran: lines; re-judge 8 rows`, bullets `- survey map, plan lint, audit docs-check/residue rules read ran: lines; seven budget lines gone — lib/stages.js`, `- eight 已由腳本擋 rows re-judged, plan.3 and audit rows rewritten — docs/90-agent/reference/enforcement.md`, `- plan.3's new opening — tests/stages-intends.test.js`, `- regenerated — skills/registry.json`.

## Coverage

| promise | task |
|---|---|
| The cap splits into three parts (docs/90-agent/judgements/2026-11-29-inject-cap.md:61): header 360, ALWAYS 880, the stage's own rules 1750 | Task 1 |
| The whole block's cap is their sum, 2990 bytes. The per-stage `budget` numbers in lib/stages.js … are removed. lib/stage-registry.js:55 `promptBytes` and tests/stages.test.js:1258-1261 check the three parts. | Task 1 (parts, registry, tests), Task 3 (the seven `budget:` lines) |
| This lands with the first rule cut, or before it. | Task 1 (Task 3 depends on it) |
| The header gets caps of its own: the task name cut to a fixed width; neighbour sessions at most a fixed number of lines, plus a `+N more` line | Task 2 |
| The land stage block measures 2661, over `BLOCK_CAP` 2640 … After this section it fits under the new caps, and a test pins that. | Task 1 |
| The verdicts table classed eight rows as "已由腳本擋". That whole class is re-judged row by row against docs/90-agent/reference/enforcement.md | Task 3 |
| The "Read the fankeel-<stage> skill on entry" line stays (lib/stage-registry.js:94). Only the text after its colon may be shortened. | Task 3 (kept unchanged) |
| The rule lines whose actions §2 moved into scripts are cut down to how to use the result. | Task 3 (survey map, plan intends and lint, audit docs-check and residue; each keeps the command for whoever sees no `ran:` line) |
| Vague principles are not cut in this batch. They wait for §5's comparison | Task 3 (none cut) |
| A cut a test already covers is verified by that test alone, not by eval | Task 3 (tests/stages.test.js, tests/enforcement.test.js, tests/pipeline-doc.test.js) |
| caps hold — `node --test tests/stages.test.js tests/render.test.js` passes with the three caps and the land block under them | Task 1, Task 2 |
| (index 共用介面 `fanout.js add`, from group E) `fanoutCommand` adds one line: past `PART_MAX` characters, send items with `add` in parts, then `write --pending` | Task 2 |
