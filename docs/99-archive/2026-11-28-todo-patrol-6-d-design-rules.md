---
status: design-intent
task: task-20261127T172551
---

# D design-rules Implementation Plan

**Goal:** Land the nine-contrary ruling's rule-file change (design-35: data-extremes, saas, ui-guide), write the designmotionhq "更精確" values back onto the existing module lines and mark every row 已收進／排除 in the source index (design-27), teach the rules tag test `designmotionhq`, and make mockup.md require a current-versus-proposed side-by-side before an existing screen changes.
**Architecture:** Every rule change is an in-place rewrite of an existing bullet in `skills/fankeel-design/rules/*.md` or `design-guide.md` — no bullet is added or removed, so every count test and every line number stays as it is. `designmotionhq` joins `TAGS` in `tests/design-rules.test.js`, so each touched line ends `[<original tag>] [designmotionhq]`, the ruling's order. One new test, `tests/design-rules-contrary.test.js`, pins the busy-state line, the ui-guide FAQ note, each write-back (id → file, line, phrase), each exclusion with its reason, and checks `docs/90-agent/reference/design-sources/designmotionhq-precise.md` row for row against those arrays. mockup.md gains one paragraph; `skills/registry.json` is regenerated and checked.
**Tech Stack:** Node `node:test` + `node:assert/strict`; markdown rule modules; no dependency added.
**Spec:** [../../../.fankeel/build/task-20261127T172551/design.md](../../../.fankeel/build/task-20261127T172551/design.md)
**Planned at:** 6e48f8f3a

Spec sections this group covers: design.md `## 做法` row `skills/fankeel-design/mockup.md`; TODO docs/90-agent/todo/design-35.md 「完成條件：」; TODO docs/90-agent/todo/design-27.md 「完成條件：」; rulings docs/90-agent/judgements/2026-11-26-nine-contrary-rules.md:71-80 and docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md:417-498.

## Global Constraints

- `skills/fankeel-design/rules/` holds exactly the ten modules `operate, saas, mobile-web, motion, a11y, data-extremes, screen-jobs, universal, landing, app` (tests/design-rules.test.js:12,17). Add no file there.
- Every rules bullet ends in a tag from the `TAGS` set (tests/design-rules.test.js:13), matched only on the **last** tag: `/\[([a-z0-9-]+)\]\s*$/` (:20). Task 1 adds `designmotionhq` to that set before any line ends in it; every write-back keeps its original tag and appends `[designmotionhq]` after it (nine-contrary :72's order).
- No module sets a numeric `line-height` or `letter-spacing` (tests/design-rules.test.js:29-30); none names `transitions.dev` or `ceorkm` (:31).
- `saas.md` has exactly 168 bullets (tests/design-rules-saas.test.js:17), and Draw and Review each still match `/breadcrumb/i` and `/dark/i` (:9, :23-25).
- `universal.md` bullets end only in `[ux-snacks|ux-dose|uxerflow]` (tests/design-rules-nature.test.js:27): this group does not touch universal.md.
- `design-guide.md` stays at 150 lines or fewer (tests/design-guide-operate.test.js:20; 135 now), keeps `[ops] for the 2026-11-03 survey` (:19), `16px on ordinary pages and 13px on dense operate screens`, `accent on one element per screen`, `never a card in a card` (tests/design-guide.test.js:39-41), and only its two CJK line-height lines (tests/design-rules.test.js:39-50).
- `docs/90-agent/reference/ui-guide.md` keeps its frontmatter `status`, `last_verified`, `source_of_truth` (tests/ui-guide-page.test.js:11) and its numbered principles (:16); :276 is a `- [ ]` bullet, which tests/ui-guide-review.test.js:15 (`| <n> |` rows only) does not parse. Only :276 changes.
- `skills/registry.json` is the output of `node scripts/stage-registry.js`; `prompt_bytes <= prompt_byte_budget` per stage (tests/stage-registry.test.js:32). It measures SKILL.md and the rendered stage prompt (lib/stage-registry.js:55-87), not mockup.md.
- A neighbour session owns `lib/situation.js`, `tests/situation-precedents.test.js`, `skills/fankeel-design/direction.md`, `docs/01-guide/design.md` (index :13): never modified here.
- `docs/90-agent/reference/design-sources/` is group C's directory; this group writes only `designmotionhq-precise.md` inside it (index row D), and C's `design-sources.md` is `Read:`.
- `docs/90-agent/todo/design-23.md` and `design-24.md` are no group's files: this plan does not modify them (notes file).
- Ruling boundaries kept: a negation the source carries stays a negation (census :66, :354; nine-contrary :136, "it is not greyed out as disabled"); only rules every screen needs go into modules, single-component ones stay reference (census :417-418, user answers 1 and 2); the six 照舊 rows change no rule line (nine-contrary :73-77, :80).
- An implementer runs only the test commands its task names; the parent runs `suite.js --fast` before the group's commit.

## Risks

- Group C's `docs/90-agent/reference/design-sources.md` may label the source other than `designmotionhq` — Task 1 — reads C's designmotionhq row first and uses its label in `TAGS`, `TAG` and every tag below if it differs.
- A neighbour edit shifts the line numbers quoted below — Tasks 1, 2, 3 — each replacement names the line's opening words; match on those. `PRECISE` carries the line number and the test checks the phrase sits on it, so a shift fails loudly: fix the number in `PRECISE` and in designmotionhq-precise.md together.
- A saas.md rewrite drops a word a `COVERED` regex needs — Task 1 — runs `node --test tests/design-rules-saas.test.js` after the edits.
- Two "更精確" rows (a11y.md:13 p-46#2, motion.md:26 p-62#1) do not fit: nine rule/guide files plus mockup.md, ui-guide.md and the precise index are eleven `Modify:` files against 3 tasks × `FILE_CAP` 3 — Task 3 — marks them 「未收」 with the reason in designmotionhq-precise.md, and the notes file asks for a follow-up; design-27 stays open for them (it does already, for groups E and C).
- `docs/90-agent/reference/design-sources/designmotionhq-precise.md` is a new page that nothing may link yet — Task 3 — the page links back to the extract; if a docs audit reports it orphaned, C's `design-sources.md` row is where the link belongs (C's file: report, do not edit).
- `node scripts/stage-registry.js` changes `skills/registry.json` though no SKILL.md moved — Task 3 — `git diff --exit-code` stops the task; report the diff instead of committing it.

## Task 1: TAGS, busy submit, the ui-guide FAQ note, and the write-backs in data-extremes and saas

**Files:**
- Modify: `skills/fankeel-design/rules/data-extremes.md` — :31 the ruling's busy-state line; :21, :30 write-backs
- Modify: `skills/fankeel-design/rules/saas.md` — :39 bracket says busy state; :83, :107, :108 write-backs
- Modify: `docs/90-agent/reference/ui-guide.md` — :276 the FAQ note
- Test: `tests/design-rules-contrary.test.js`
- Test: `tests/design-rules.test.js` — :13 `TAGS` gains `designmotionhq`
- Read: `docs/90-agent/judgements/2026-11-26-nine-contrary-rules.md` — :72 the exact line, :78 the FAQ note, :136-137 why both lines move together
- Read: `docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md` — :417-498, the 「放回現有模組」 rows `PRECISE`, `EXCLUDED` and `DEFERRED` decide
- Read: `docs/90-agent/reference/design-sources.md` — group C's designmotionhq row: the source label to tag with

**Interfaces:**
- Consumes: the designmotionhq row of `docs/90-agent/reference/design-sources.md` (`| 來源 | 本機路徑 | 條數 | 讀了沒 | 寫進哪裡 |`, group C)
- Produces: `TAGS` in `tests/design-rules.test.js` containing `'designmotionhq'`; `tests/design-rules-contrary.test.js` with `ROOT: string`, `read(rel: string): string` (under skills/fankeel-design), `readRoot(rel: string): string` (under the repo root), `bullets(rel: string): string[]`, `TAG = '[designmotionhq]'`, `PRECISE: Array<[id: string, rel: string, line: number, re: RegExp]>`, `EXCLUDED: Array<[id: string, reason: string]>`, `DEFERRED: Array<[id: string, reason: string]>`; `docs/90-agent/reference/ui-guide.md` :276 with the FAQ note (index 共用介面, D → E)

**Flows:** none

**Dispatch:** implementer, sonnet — line swaps and a new test, all text given here.

Scope of design-27 in this group: the 41 「更精確」 rows under 「放回現有模組」 (extract :417-498): 22 written back across Tasks 1-3, 17 excluded with reasons, 2 deferred (a11y, motion; Risks). The 精 rows inside the scene sections (:197-415) belong to the scene cards (group E, design-24; user answer 1); the 15 rows with only an id (:508) need group C's 補讀 first.

1. Write the failing test. Create `tests/design-rules-contrary.test.js`:

```js
'use strict';
// design-35 / design-27: the nine-contrary ruling
// (docs/90-agent/judgements/2026-11-26-nine-contrary-rules.md) and the
// designmotionhq write-back (docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md:417-498).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const DESIGN = path.join(ROOT, 'skills', 'fankeel-design');
const read = (rel) => fs.readFileSync(path.join(DESIGN, rel), 'utf8').replace(/\r\n/g, '\n');
const readRoot = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');
const bullets = (rel) => read(rel).split('\n').filter((l) => l.startsWith('- '));
const TAG = '[designmotionhq]';

// extract :417-498, the rows marked 精 that are neither scene- nor component-bound:
// [id, file under skills/fankeel-design, line, phrase on that line].
const PRECISE = [
    ['V-28#5', 'rules/saas.md', 107, /1px lighter top edge/],
    ['p-29#5', 'rules/saas.md', 83, /wherever the hierarchy is deeper than two levels/],
    ['p-73#3', 'rules/saas.md', 108, /about 20% less saturated/],
    ['V-01#3', 'rules/data-extremes.md', 30, /a back arrow flips/],
    ['V-01#4', 'rules/data-extremes.md', 21, /formatted through `Intl`/],
];

const EXCLUDED = [
    ['p-53#1', 'its only counterpart is reference ui-guide.md, and gradients sit on few screens; stays reference'],
    ['p-66#1', 'icon drawing (circle size, 24px grid, 2px stroke) is one component set; stays reference'],
    ['p-71#2', 'duplicate of operate.md grouping by space and design-guide.md "group with space and tone first"'],
    ['p-74#4', 'its glow contradicts design-guide.md "no neon and no outer glow"; design-guide.md already says colour is never the only carrier'],
    ['p-75#2', 'its 55% opacity description contradicts the same source p-70#3 on solid greys; one source contradicting itself'],
    ['V-16#3', 'the 40/700, 24/700, 18/400, 14/400 scale is read off one video frame with no source; design-guide.md caps families already'],
    ['V-17#2', 'duplicate of design-guide.md "accent on one element per screen"'],
    ['V-26#2', 'operate.md already folds secondary actions past the third into a menu'],
    ['p-64#1', 'a card hover spec, one component (user answer 2); its 200ms already sits in the 150 to 250ms band'],
    ['p-64#4', 'an image zoom inside one card, one component (user answer 2)'],
    ['V-05#3', 'a theme-toggle reveal, one component and decorative (user answer 2)'],
    ['p-29#2', 'the 40% / 56% figures are unverified, and mobile-web.md already forbids hiding primary destinations behind a hamburger'],
    ['p-39#6', 'a segmented control under five tabs is one component; stays reference'],
    ['p-73#5', 'duplicate of saas.md "one text colour used at different opacities for hierarchy"'],
    ['p-02#3', 'universal.md already ranks primary, secondary and text link; 90/10 is an unmeasured weight estimate'],
    ['p-67#1', 'a fixed Hero, proof, pain, solution, CTA order differs from landing.md\'s order by visitor question; not more precise, another order'],
    ['p-67#2', 'a 3-second read cannot be checked on a mockup'],
];

// More precise, not written yet: the group's Modify files ran out (plan Risks).
const DEFERRED = [
    ['p-62#1', 'not written yet: group D had no Modify slot left under FILE_CAP, so motion.md:26 waits for a later round; the value is extract :459'],
    ['p-46#2', 'not written yet: group D had no Modify slot left under FILE_CAP, so a11y.md:13 waits for a later round; the value is extract :473'],
];

test('a pending submit goes busy, never greyed out (nine-contrary :72)', () => {
    const lines = bullets('rules/data-extremes.md');
    const busy = lines.filter((l) => /goes busy while its request is pending/.test(l));
    assert.equal(busy.length, 1);
    assert.match(busy[0], /keeps its width and focus, shows a spinner, and ignores a second press, so one press cannot send twice/);
    assert.match(busy[0], /it is not greyed out as disabled\./);
    assert.match(busy[0], /\[impeccable\] \[designmotionhq\]\s*$/);
    assert.ok(!lines.some((l) => /is disabled while its request is pending/.test(l)));
});

test('saas forms point at the busy state, not the old disable (nine-contrary :137)', () => {
    const text = read('rules/saas.md');
    assert.match(text, /\(the pending-request busy state in data-extremes\.md still applies\)/);
    assert.doesNotMatch(text, /pending-request disable/);
});

test('ui-guide: the FAQ accordion line carries the note before its source (nine-contrary :78)', () => {
    const lines = readRoot('docs/90-agent/reference/ui-guide.md').split('\n').filter((l) => l.includes('FAQ、條款等長內容用手風琴折疊'));
    assert.equal(lines.length, 1);
    assert.ok(lines[0].includes('（count=1）（fankeel 註：FAQ 不照「一次只開一項」，可同時開多題；一步接一步的流程才單開，依 designmotionhq p-62#3）來源：https://'));
});

test('every designmotionhq write-back sits on its line, original tag first, designmotionhq last', () => {
    for (const [id, rel, line, re] of PRECISE) {
        const hit = bullets(rel).filter((l) => re.test(l));
        assert.equal(hit.length, 1, id + ' in ' + rel + ': ' + hit.length + ' lines');
        assert.match(read(rel).split('\n')[line - 1], re, id + ' is not on ' + rel + ':' + line);
        assert.match(hit[0], /\[[a-z0-9-]+\] \[designmotionhq\]\s*$/, id + ': want [<original>] ' + TAG + ' at the end');
    }
});

test('each excluded or deferred row has a reason and is not also written back', () => {
    const kept = new Set(PRECISE.map(([id]) => id));
    for (const [id, reason] of [...EXCLUDED, ...DEFERRED]) {
        assert.ok(!kept.has(id), id + ' is both written back and set aside');
        assert.ok(reason.length >= 20, id + ' has no reason');
    }
});
```

2. Run it and watch it fail:

```
node --test tests/design-rules-contrary.test.js
```

The first four tests fail (no `goes busy` line, `pending-request disable` still there, no FAQ note, `V-28#5 in rules/saas.md: 0 lines`); the reason test passes.

3. In `tests/design-rules.test.js`, replace line 13 (`const TAGS = new Set([…`) with:

```js
const TAGS = new Set(['interface-design', 'build-dashboard', 'better-layout', 'refactoring-ui', 'taste', 'impeccable', 'mobile-native', 'ios-hig', 'emil', 'animation-performance', 'addy-a11y', 'better-accessibility', 'wcag', 'break-ui', 'owasp', 'nist', 'govuk', 'nngroup', 'baymard', 'mdn', 'webdev', 'apg', 'material', 'primer', 'cloudscape', 'patternfly', 'github', 'linear', 'stripe', 'workbox', 'pleo', 'uxerflow', 'newspaper', 'menu-engineering', 'ux-snacks', 'ux-dose', 'designmotionhq']);
```

4. In `skills/fankeel-design/rules/data-extremes.md`, replace line 21 (`- Numbers show 0 and 1 with the right plural, …`), line 30 (`- Spacing on the inline axis uses logical properties …`) and line 31 (`- A submit control is disabled while its request is pending, so one press cannot send twice. [impeccable]`) with these three lines, in that order:

```md
- Numbers show 0 and 1 with the right plural, thousands separators in the reader's locale, compact form like 1.2M only where precision does not matter, negatives with their sign, and percentages past 100 or below 0 kept inside their bar; numbers, dates and currency are formatted through `Intl` with the reader's locale, never by hand. [break-ui] [designmotionhq]
- Spacing on the inline axis uses logical properties (margin-inline-start, padding-inline), and user-supplied names carry dir="auto"; under RTL a direction icon such as a back arrow flips, while a logo, a clock and a play button do not. [impeccable] [designmotionhq]
- A submit control goes busy while its request is pending: it keeps its width and focus, shows a spinner, and ignores a second press, so one press cannot send twice; it is not greyed out as disabled. [impeccable] [designmotionhq]
```

5. In `skills/fankeel-design/rules/saas.md`, replace line 39 (`- The whole form validates again on submit, …`) with:

```md
- The whole form validates again on submit, and on Next in a multi-step flow; the submit button stays enabled while the form is invalid (the pending-request busy state in data-extremes.md still applies). [cloudscape]
```

6. In `skills/fankeel-design/rules/saas.md`, replace line 83 (`- A breadcrumb trail sits under the top bar, …`), line 107 (`- In dark mode elevation is lightness: …`) and line 108 (`- The dark-mode accent is a lighter, less saturated step …`) with these three lines, in that order:

```md
- A breadcrumb trail sits under the top bar wherever the hierarchy is deeper than two levels, uses ">" as separator, shows the page's place in the hierarchy (one canonical path, not browsing history), and its last item is the current page as plain text, not a link. [nngroup] [designmotionhq]
- In dark mode elevation is lightness: the page ground is the darkest step and each raised layer a lighter step, which may carry a 1px lighter top edge (operate.md's shadow steps stay for light mode). [nngroup] [designmotionhq]
- The dark-mode accent is a lighter step, about 20% less saturated than the light-mode accent, since saturated blues blur on dark grounds even when they pass contrast. [nngroup] [designmotionhq]
```

7. In `docs/90-agent/reference/ui-guide.md`, replace line 276 (`- [ ] FAQ、條款等長內容用手風琴折疊，…`) with:

```md
- [ ] FAQ、條款等長內容用手風琴折疊，一次只展開當前項目並以箭頭表示狀態；為什麼：按需看細節而不弄亂畫面（count=1）（fankeel 註：FAQ 不照「一次只開一項」，可同時開多題；一步接一步的流程才單開，依 designmotionhq p-62#3）來源：https://www.tiktok.com/@ux_snacks/photo/7679377729631931669
```

8. Run it and watch it pass, with the modules' own tests and the ui-guide tests:

```
node --test tests/design-rules-contrary.test.js tests/design-rules.test.js tests/design-rules-data-extremes.test.js tests/design-rules-saas.test.js tests/ui-guide-page.test.js tests/ui-guide-review.test.js
```

9. Commit:

```
git add skills/fankeel-design/rules/data-extremes.md skills/fankeel-design/rules/saas.md docs/90-agent/reference/ui-guide.md tests/design-rules-contrary.test.js tests/design-rules.test.js
git commit -m "design: pending submit goes busy, not disabled; designmotionhq tag and values in data-extremes, saas; ui-guide FAQ note"
```

## Task 2: Write-backs in operate, mobile-web and landing

**Files:**
- Modify: `skills/fankeel-design/rules/operate.md` — :19, :20
- Modify: `skills/fankeel-design/rules/mobile-web.md` — :21, :25
- Modify: `skills/fankeel-design/rules/landing.md` — :17, :18, :19
- Read: `tests/design-rules.test.js` — the `TAGS` set Task 1 extended; a line ending `[designmotionhq]` fails it before then

**Interfaces:**
- Consumes: `TAGS` in `tests/design-rules.test.js` containing `'designmotionhq'` (Task 1)
- Produces: `operate.md` lines matching `/0\.08 as the default/` (:19), `/about 2, 12 and 32px/` and `/0 1px 2px with 0 8px 24px/` (:20); `mobile-web.md` lines matching `/padded by the bar's height plus the inset/` (:21), `/the 44 by 44px touch target applies there/` (:25); `landing.md` lines matching `/a result with its unit/` (:17), `/benefits are three at most/` (:18), `/up to three callouts pointing at real UI/` (:19) — each ending `[<original tag>] [designmotionhq]`

**Flows:** none

**Dispatch:** implementer, sonnet — seven line swaps, all text given here.

1. Run the check and watch it fail — it prints `missing` for each of the eight phrases:

```
node -e "const fs=require('fs');const c=[['operate','0.08 as the default'],['operate','about 2, 12 and 32px'],['operate','0 1px 2px with 0 8px 24px'],['mobile-web',\"padded by the bar's height plus the inset\"],['mobile-web','the 44 by 44px touch target applies there'],['landing','a result with its unit'],['landing','benefits are three at most'],['landing','up to three callouts pointing at real UI']];let bad=0;for(const [m,s] of c){const l=fs.readFileSync('skills/fankeel-design/rules/'+m+'.md','utf8').split(/\r?\n/).filter(x=>x.startsWith('- ')&&x.includes(s));if(l.length!==1||!l[0].trimEnd().endsWith('] [designmotionhq]')){bad++;console.log('missing',m,s)}}process.exit(bad?1:0)"
```

2. In `skills/fankeel-design/rules/operate.md`, replace line 19 (`- On a dark surface draw borders as white at low opacity, …`) and line 20 (`- Elevation uses a handful of fixed shadow steps, …`) with these two lines, in that order:

```md
- On a dark surface draw borders as white at low opacity, around rgba(255,255,255,0.06) to 0.12 with 0.08 as the default, rather than a solid hex, and build depth from about three ground steps; hover changes the ground and never adds a shadow. A light surface takes a little more. [interface-design] [designmotionhq]
- Elevation uses a handful of fixed shadow steps, lowest for raised controls, middle for dropdowns, highest for modals; each step stacks a tight contact shadow and a wide soft one (e.g. 0 1px 2px with 0 8px 24px), the wide layer's blur growing step by step, about 2, 12 and 32px; each layer takes one step and no shadow is invented ad hoc. [refactoring-ui] [designmotionhq]
```

3. In `skills/fankeel-design/rules/mobile-web.md`, replace line 21 (`- Fixed headers, bottom bars, sheets and toasts pad themselves …`) and line 25 (`- Controls get more padding under \`@media (pointer: coarse)\` …`) with these two lines, in that order:

```md
- Fixed headers, bottom bars, sheets and toasts pad themselves with `env(safe-area-inset-*)`, and that padding only works once `viewport-fit=cover` is in the meta; content that scrolls under a fixed bottom bar is padded by the bar's height plus the inset, so its last row is never hidden. [mobile-native] [designmotionhq]
- Controls get more padding under `@media (pointer: coarse)` than under a fine pointer, and the 44 by 44px touch target applies there; a fine pointer keeps the desktop density. The input method is read from the media query, never guessed from the screen width. [impeccable] [designmotionhq]
```

4. In `skills/fankeel-design/rules/landing.md`, replace lines 17, 18 and 19 (`- Social proof, …`, `- How it works is three steps at most, …`, `- Features are grouped by the job …`) with these three lines, in that order:

```md
- Social proof, a quote with a name, role and photo and a result with its unit, or a figure with its source, sits before the sign-up form, not after it; an invented user count is never proof. [ux-snacks] [designmotionhq]
- How it works is three steps at most, each a verb and one line; benefits are three at most, each written as the outcome the visitor gets. [ux-snacks] [designmotionhq]
- Features are grouped by the job they do for the visitor, each with one sentence of benefit and a picture of the product doing it; one product image with up to three callouts pointing at real UI replaces a row of icon-in-circle cards. [uxerflow] [designmotionhq]
```

5. Run the check from step 1 again and watch it exit 0, then the modules' own tests:

```
node --test tests/design-rules.test.js tests/design-rules-operate.test.js tests/design-rules-mobile-web.test.js tests/design-rules-nature.test.js
```

6. Commit:

```
git add skills/fankeel-design/rules/operate.md skills/fankeel-design/rules/mobile-web.md skills/fankeel-design/rules/landing.md
git commit -m "design: designmotionhq values in operate, mobile-web, landing"
```

## Task 3: Guide write-backs, the per-row index, and the side-by-side rule in mockup.md

**Files:**
- Modify: `skills/fankeel-design/design-guide.md` — :13 names the tag; :57, :79, :80, :84, :90, :95, :112, :116
- Modify: `skills/fankeel-design/mockup.md` — one paragraph after `**One way through the gate.**`; `last_verified` to 2026-11-28
- Modify: `docs/90-agent/reference/design-sources/designmotionhq-precise.md` — new: one row per 「更精確」 id, 已收進 path:line / 排除 / 未收 with the reason
- Test: `tests/design-rules-contrary.test.js` — seventeen `PRECISE` entries for Task 2's and this task's lines, plus three tests
- Read: `skills/registry.json` — regenerated and checked unchanged (Global Constraints)
- Read: `scripts/stage-registry.js` — the generator
- Read: `tests/design-skill-text.js` — splices mockup.md into the design skill text; the paragraph must not break its frontmatter/title parse

**Interfaces:**
- Consumes: `read`, `readRoot`, `bullets`, `TAG`, `PRECISE`, `EXCLUDED`, `DEFERRED` from Task 1's `tests/design-rules-contrary.test.js`; Task 2's `operate.md`, `mobile-web.md` and `landing.md` lines and line numbers listed in Task 2's Produces
- Produces: `skills/registry.json` as `node scripts/stage-registry.js` writes it — the file group E regenerates after its own skill edits (index 共用介面); `docs/90-agent/reference/design-sources/designmotionhq-precise.md` with the table `| id | 去處 | 原因 |`

**Flows:** none

**Dispatch:** implementer, sonnet — line swaps, one paragraph, one new page and a test, all text given here.

1. Write the failing test. In `tests/design-rules-contrary.test.js`, inside the `PRECISE` array after the `['V-01#4', …]` entry, add:

```js
    ['p-03#2', 'rules/operate.md', 19, /0\.08 as the default/],
    ['p-36#1', 'rules/operate.md', 20, /about 2, 12 and 32px/],
    ['V-28#1', 'rules/operate.md', 20, /0 1px 2px with 0 8px 24px/],
    ['V-13#6', 'rules/mobile-web.md', 21, /padded by the bar's height plus the inset/],
    ['V-13#5', 'rules/mobile-web.md', 25, /the 44 by 44px touch target applies there/],
    ['p-02#4', 'rules/landing.md', 17, /a result with its unit/],
    ['p-67#5', 'rules/landing.md', 18, /benefits are three at most/],
    ['p-02#5', 'rules/landing.md', 19, /up to three callouts pointing at real UI/],
    ['V-16#1', 'design-guide.md', 57, /actually loaded by the page/],
    ['p-69#1', 'design-guide.md', 79, /named by role \(surface, text, accent\)/],
    ['p-70#3', 'design-guide.md', 80, /grey secondary text is where it most often fails/],
    ['V-30#5', 'design-guide.md', 84, /lean toward the primary hue by about 4%/],
    ['p-72#2', 'design-guide.md', 90, /such as 4, 8, 12, 16 and 24px/],
    ['p-53#5', 'design-guide.md', 95, /contrast measured at the lightest point/],
    ['p-14#2', 'design-guide.md', 112, /250ms in and about 150ms out/],
    ['p-21#1', 'design-guide.md', 112, /linear timing is kept for spinners and marquees/],
    ['p-68#1', 'design-guide.md', 116, /animation-timeline: scroll\(\)/],
```

Then append at the end of `tests/design-rules-contrary.test.js`:

```js
test('the tag appears on the write-backs and the busy line, nowhere else', () => {
    const files = ['design-guide.md', ...fs.readdirSync(path.join(DESIGN, 'rules')).filter((f) => f.endsWith('.md')).map((f) => 'rules/' + f)];
    const tagged = files.flatMap((rel) => bullets(rel).filter((l) => l.includes(TAG)));
    const written = new Set(PRECISE.map(([, rel, , re]) => bullets(rel).find((l) => re.test(l))));
    assert.equal(PRECISE.length, 22);
    assert.equal(tagged.length, written.size + 1);
    assert.match(read('design-guide.md'), /\[designmotionhq\] for the @designmotionhq pattern pages and videos/);
});

test('designmotionhq-precise.md marks every 更精確 row once, as the arrays here say (design-27)', () => {
    const rows = readRoot('docs/90-agent/reference/design-sources/designmotionhq-precise.md').split('\n')
        .filter((l) => /^\| [pV]-\d+#\d+ \|/.test(l))
        .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
    const by = new Map();
    for (const [id, where, why] of rows) {
        assert.ok(!by.has(id), id + ' listed twice');
        by.set(id, { where, why });
    }
    assert.equal(rows.length, PRECISE.length + EXCLUDED.length + DEFERRED.length);
    assert.equal(rows.length, 41);
    for (const [id, rel, line] of PRECISE) {
        assert.equal(by.get(id) && by.get(id).where, '已收進 skills/fankeel-design/' + rel + ':' + line, id);
    }
    for (const [id, reason] of EXCLUDED) assert.deepEqual(by.get(id), { where: '排除', why: reason }, id);
    for (const [id, reason] of DEFERRED) assert.deepEqual(by.get(id), { where: '未收', why: reason }, id);
});

test('mockup.md: a shipped screen changes only after current and proposed side by side, and ship is not approval', () => {
    const text = read('mockup.md').replace(/\s+/g, ' ');
    assert.match(text, /\*\*Changing a screen that already ships\.\*\*/);
    assert.match(text, /the current screen and the proposed one side by side before the gate/);
    assert.match(text, /rendered from the real code/);
    assert.match(text, /A render reviewer's `ship` is a verdict on the page's quality, not the user's approval/);
    assert.match(text, /only with the user's own answer quoted on its line/);
});
```

2. Run it and watch it fail:

```
node --test tests/design-rules-contrary.test.js
```

`V-16#1 in design-guide.md: 0 lines`, the tag count, the precise-index test (ENOENT) and the mockup test fail.

3. In `skills/fankeel-design/design-guide.md`, replace line 13 (`designer-skills, [ops] for the 2026-11-03 survey …`) with:

```md
designer-skills, [ops] for the 2026-11-03 survey of SaaS design skills, [open-design] for the Open Design craft/typography.md, [designmotionhq] for the @designmotionhq pattern pages and videos, or
```

4. In `skills/fankeel-design/design-guide.md`, replace line 57 (`- Use the project's own font stack; …`), line 79 (`- Colours are semantic tokens in CSS variables; …`), line 80 (`- Contrast meets WCAG AA: …`) and line 84 (`- One temperature of grey per page; …`) with these four lines, in that order:

```md
- Use the project's own font stack; fetch no font from a CDN, and a new face is self-hosted or not used. Check the page with the face actually loaded by the page, not a copy installed on the machine, which hides a broken fallback. [taste] [designmotionhq]
- Colours are semantic tokens in CSS variables named by role (surface, text, accent), never by hue; components use the tokens, never raw hex, so swapping the role values gives the other theme. [ui-ux-pro-max] [taste] [designmotionhq]
- Contrast meets WCAG AA: 4.5:1 for body text, 3:1 for large text, checked on buttons, placeholders, labels and focus rings; grey secondary text is where it most often fails, often near 1.5 to 2:1, so check it first. [ui-ux-pro-max] [taste] [designmotionhq]
- One temperature of grey per page; warm and cool neutrals are not mixed, and a grey may lean toward the primary hue by about 4%. [taste] [designmotionhq]
```

5. In `skills/fankeel-design/design-guide.md`, replace line 90 (`- One corner-radius scale for the page, …`), line 95 (`- Text over a photo sits on a solid or gradient scrim, never a blur. [designer]`), line 112 (`- UI transitions are short and eased …`) and line 116 (`- Scroll-linked motion uses IntersectionObserver or CSS, …`) with these four lines, in that order:

```md
- One corner-radius scale for the page, such as 4, 8, 12, 16 and 24px, applied everywhere; a mixed scale is a written rule or a bug; the station keeps 10px/6px, and the only thing excluded is giving every element the same 12–16px radius. [taste] [designmotionhq]
- Text over a photo sits on a solid or gradient scrim, never a blur; text over a gradient sits where the stops beneath it are close in lightness, with its contrast measured at the lightest point under it. [designer] [designmotionhq]
- UI transitions are short and eased (around 150 to 250ms, ease-out or a custom curve), and an exit is quicker than its entrance, e.g. 250ms in and about 150ms out; linear timing is kept for spinners and marquees, never for motion that starts and stops. [ui-ux-pro-max] [designmotionhq]
- Scroll-linked motion uses CSS scroll-driven animation (`animation-timeline: scroll()` or `view()`) or IntersectionObserver, never a window scroll listener. [taste] [designmotionhq]
```

6. Create `docs/90-agent/reference/design-sources/designmotionhq-precise.md`:

```md
---
status: current
last_verified: 2026-11-28
source_of_truth: docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md
---

# designmotionhq「更精確」逐條去處

[2026-11-26 designmotionhq 抽取判決](../../judgements/2026-11-26-designmotionhq-extract.md) 第 417–498 行「放回現有模組」裡標「精」的 41 條，每條一列：「已收進」寫規則現在所在的 `path:line`，「排除」與「未收」寫原因。場景段（:197–415）的「精」歸場景卡（design-24），只有編號的 15 條（:508）等補讀（design-29），都不在這張表。

這張表和 `tests/design-rules-contrary.test.js` 的 `PRECISE`、`EXCLUDED`、`DEFERRED` 逐列相同，測試會比對；改一邊就改另一邊。

| id | 去處 | 原因 |
|---|---|---|
| p-03#2 | 已收進 skills/fankeel-design/rules/operate.md:19 | 0.08 白邊為預設值 |
| p-36#1 | 已收進 skills/fankeel-design/rules/operate.md:20 | 陰影模糊約 2、12、32px |
| V-28#1 | 已收進 skills/fankeel-design/rules/operate.md:20 | 雙層陰影 0 1px 2px 加 0 8px 24px |
| V-28#5 | 已收進 skills/fankeel-design/rules/saas.md:107 | 暗模式凸起層可加 1px 較亮上邊 |
| p-53#1 | 排除 | its only counterpart is reference ui-guide.md, and gradients sit on few screens; stays reference |
| p-53#5 | 已收進 skills/fankeel-design/design-guide.md:95 | 漸層上的文字在最亮處量對比 |
| p-66#1 | 排除 | icon drawing (circle size, 24px grid, 2px stroke) is one component set; stays reference |
| p-69#1 | 已收進 skills/fankeel-design/design-guide.md:79 | token 以角色命名 |
| p-70#3 | 已收進 skills/fankeel-design/design-guide.md:80 | 灰色次要文字先查對比 |
| p-71#2 | 排除 | duplicate of operate.md grouping by space and design-guide.md "group with space and tone first" |
| p-72#2 | 已收進 skills/fankeel-design/design-guide.md:90 | 圓角尺 4、8、12、16、24px |
| p-74#4 | 排除 | its glow contradicts design-guide.md "no neon and no outer glow"; design-guide.md already says colour is never the only carrier |
| p-75#2 | 排除 | its 55% opacity description contradicts the same source p-70#3 on solid greys; one source contradicting itself |
| V-16#1 | 已收進 skills/fankeel-design/design-guide.md:57 | 用頁面真正載入的字型檢查 |
| V-16#3 | 排除 | the 40/700, 24/700, 18/400, 14/400 scale is read off one video frame with no source; design-guide.md caps families already |
| V-30#5 | 已收進 skills/fankeel-design/design-guide.md:84 | 灰階可偏主色約 4% |
| V-17#2 | 排除 | duplicate of design-guide.md "accent on one element per screen" |
| V-26#2 | 排除 | operate.md already folds secondary actions past the third into a menu |
| p-14#2 | 已收進 skills/fankeel-design/design-guide.md:112 | 250ms 進、約 150ms 出 |
| p-21#1 | 已收進 skills/fankeel-design/design-guide.md:112 | linear 只給轉圈與跑馬燈 |
| p-62#1 | 未收 | not written yet: group D had no Modify slot left under FILE_CAP, so motion.md:26 waits for a later round; the value is extract :459 |
| p-64#1 | 排除 | a card hover spec, one component (user answer 2); its 200ms already sits in the 150 to 250ms band |
| p-64#4 | 排除 | an image zoom inside one card, one component (user answer 2) |
| p-68#1 | 已收進 skills/fankeel-design/design-guide.md:116 | 滾動連動用 animation-timeline |
| V-05#3 | 排除 | a theme-toggle reveal, one component and decorative (user answer 2) |
| p-46#2 | 未收 | not written yet: group D had no Modify slot left under FILE_CAP, so a11y.md:13 waits for a later round; the value is extract :473 |
| V-13#5 | 已收進 skills/fankeel-design/rules/mobile-web.md:25 | 44px 觸控目標只在 pointer: coarse |
| V-13#6 | 已收進 skills/fankeel-design/rules/mobile-web.md:21 | 底部列下的內容留列高加 inset |
| p-29#2 | 排除 | the 40% / 56% figures are unverified, and mobile-web.md already forbids hiding primary destinations behind a hamburger |
| p-29#5 | 已收進 skills/fankeel-design/rules/saas.md:83 | 麵包屑只在層級超過兩層 |
| p-39#6 | 排除 | a segmented control under five tabs is one component; stays reference |
| p-73#3 | 已收進 skills/fankeel-design/rules/saas.md:108 | 暗模式強調色降飽和約 20% |
| p-73#5 | 排除 | duplicate of saas.md "one text colour used at different opacities for hierarchy" |
| V-01#3 | 已收進 skills/fankeel-design/rules/data-extremes.md:30 | RTL 下返回箭頭翻轉 |
| V-01#4 | 已收進 skills/fankeel-design/rules/data-extremes.md:21 | 數字日期貨幣交給 Intl |
| p-02#3 | 排除 | universal.md already ranks primary, secondary and text link; 90/10 is an unmeasured weight estimate |
| p-02#4 | 已收進 skills/fankeel-design/rules/landing.md:17 | 引言帶單位的成果 |
| p-02#5 | 已收進 skills/fankeel-design/rules/landing.md:19 | 一張產品圖加至多三個標註 |
| p-67#1 | 排除 | a fixed Hero, proof, pain, solution, CTA order differs from landing.md's order by visitor question; not more precise, another order |
| p-67#2 | 排除 | a 3-second read cannot be checked on a mockup |
| p-67#5 | 已收進 skills/fankeel-design/rules/landing.md:18 | 好處最多三項 |
```

7. In `skills/fankeel-design/mockup.md`, insert after the paragraph that ends `the only way a concatenated name is found.` (line 146) and before the paragraph opening `A front-end design's author writes a block table` (line 148), with a blank line on each side:

```md
**Changing a screen that already ships.** When the approach changes a screen
the project already renders, the user sees the current screen and the proposed
one side by side before the gate: the current one rendered from the real code
at HEAD, or at the commit before the change being reconsidered, and the
proposed one from the mockup, at the same width on one page beside the mockup;
option one's description points at that page. A render reviewer's `ship` is a
verdict on the page's quality, not the user's approval: design.md records the
screen as approved only with the user's own answer quoted on its line, as its
`direction:` and `pane:` lines do.
```

8. In `skills/fankeel-design/mockup.md`, replace line 3 (`last_verified: 2026-11-27`) with:

```md
last_verified: 2026-11-28
```

9. Run it and watch it pass, regenerate the registry and confirm it did not move, then the tests that read these files:

```
node --test tests/design-rules-contrary.test.js
node scripts/stage-registry.js
git diff --exit-code skills/registry.json
node --test tests/design-rules.test.js tests/design-guide.test.js tests/design-guide-operate.test.js tests/design-direction.test.js tests/stage-registry.test.js tests/design-skill-inject.test.js tests/design-use-block.test.js tests/design-widths.test.js tests/mockup-sketch.test.js
```

`skills/registry.json written.` is the generator's line and `git diff --exit-code` exits 0. A non-zero exit means the registry moved without a SKILL.md change: stop and report the diff rather than commit it.

10. Commit:

```
git add skills/fankeel-design/design-guide.md skills/fankeel-design/mockup.md docs/90-agent/reference/design-sources/designmotionhq-precise.md tests/design-rules-contrary.test.js
git commit -m "design: designmotionhq values in the guide and a per-row index; side-by-side before changing a shipped screen"
```

## Coverage

| promise | task |
|---|---|
| skills/fankeel-design/mockup.md — Pane 這條 TODO 的完成條件：改既有畫面前，先把現版與新版並排給使用者看；reviewer 的 ship 不算使用者同意；registry 重產 | Task 3 |
| design-35 完成條件：data-extremes.md、saas.md、ui-guide.md 已照判決改好且 suite 綠 | Task 1 (data-extremes.md :31, saas.md :39, ui-guide.md :276) |
| design-35 完成條件：design-24、design-23 的內文各記一行指向本判決 | struck — TODO bodies are no group's files; notes file |
| design-35 現在就能做：先查有沒有測試釘住這幾行，以及 [designmotionhq] 標籤要不要登記到 tests/design-rules.test.js 的 TAGS | Task 1 (checked: only the last tag is read, tests/design-rules.test.js:20; `designmotionhq` added to `TAGS`, busy line ends `[impeccable] [designmotionhq]`) |
| design-27 完成條件：每條更精確的規則在索引檔標「已收進 path:line」或「排除」附原因 | Task 3 (`docs/90-agent/reference/design-sources/designmotionhq-precise.md`, 41 rows: 22 已收進, 17 排除, 2 未收 with reason; test checks it against `PRECISE`/`EXCLUDED`/`DEFERRED`). Partial: p-46#2, p-62#1 not written (FILE_CAP; notes file); scene-section 精 rows: group E (design-24); id-only rows: group C |
| design-27 完成條件：rules 的來源標籤測試認得 designmotionhq | Task 1 (`TAGS` in tests/design-rules.test.js) |
| design-27 完成條件：`node --test` 通過 | Task 1 step 8, Task 2 step 5, Task 3 step 9 |
| nine-contrary :72 改新：data-extremes.md:31 新行，saas.md:39 括號同一次改字 | Task 1 |
| nine-contrary :78 ui-guide.md:276 FAQ 註記 | Task 1 step 7 |
| nine-contrary :73-77, :80 照舊：rules 不動 | Task 1 (no rule line touched for them); their 排除 reasons go to design-23's index, not D |
| design-27：p-46#2（a11y.md:13）、p-62#1（motion.md:26）兩條寫回規則 | struck — FILE_CAP 排不下；對照頁標「未收」，land 時開後續 TODO 寫回 |
| pane-37：「盡量視覺化」寫進設計規則或記憶 | 已滿足：記憶 `visual-first-no-silent-redesign.md`（11-28）；規則側的並排要求在 Task 3 mockup.md |
