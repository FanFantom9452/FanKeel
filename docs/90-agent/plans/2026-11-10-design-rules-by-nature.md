---
status: design-intent
---

# Design rules by project nature Implementation Plan

**Goal:** a mockup loads design rules by what the project is (tool, saas, app, landing) and what the screen does, with the three TikTok accounts' shared rules in one always-loaded module.
**Architecture:** three new rule modules under `skills/fankeel-design/rules/`; `lib/designtraits.js` reads a `nature:` line from the user map and unions a universal module, a surface module and nature modules; the survey and design skills say where the line comes from.
**Tech Stack:** Node >= 22.13, `node:test`, no dependencies.
**Spec:** [2026-11-10-design-rules-by-nature-design.md](2026-11-10-design-rules-by-nature-design.md)

## Global Constraints

- `package.json` engines `node: '>=22.13'`; there are no `dependencies` and none may be added.
- Tests run with `node --test`; an implementer runs only its own test file, the parent runs `suite.js --fast` before committing a group.
- Indentation is four spaces in `.js` files; every file starts `'use strict';`.
- Commit messages match `^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:` (`commit.format` in the profile).
- Every `- ` bullet in a rule module ends in a `[tag]` from the `TAGS` set in `tests/design-rules.test.js:12`.
- No rule module sets a `line-height` or `letter-spacing` value (`tests/design-rules.test.js:28-29`); only the guide names CJK line-heights (`tests/design-rules.test.js:37-49`).
- `skills/fankeel-design/SKILL.md` is capped at 17200 bytes and `skills/fankeel-survey/SKILL.md` at 26300 (`tests/skill-size.test.js:16,22`); they measure 17137 and 26219 today.
- `skills/fankeel-design/SKILL.md` must keep naming `--saas` (`tests/design-traits-saas.test.js:29-32`).
- `.fankeel/map.md` files decisions under `docs/03-decisions/` and plans under `docs/90-agent/plans/`; `docs/README.md` is the index.

## Risks

- A TikTok rule restates a number an older module already pins differently (spacing, bottom-bar items) — Task 1 — read `operate.md`, `mobile-web.md`, `a11y.md` and `data-extremes.md` before writing; the header line says the older module wins.
- Tasks 1 and 2 both change module lists that other tests pin — Tasks 1, 2 — each runs `node --test tests/design-rules*.test.js tests/design-traits*.test.js` before reporting.

## Task 1: Three rule modules

**Files:**
- Modify: `skills/fankeel-design/rules/universal.md` — new
- Modify: `skills/fankeel-design/rules/landing.md` — new
- Modify: `skills/fankeel-design/rules/app.md` — new
- Read: `skills/fankeel-design/rules/operate.md` — the header and bullet shape copied
- Read: `skills/fankeel-design/rules/mobile-web.md` — the bottom-bar and touch rules app.md defers to
- Test: `tests/design-rules-nature.test.js`
- Test: `tests/design-rules.test.js`

**Interfaces:**
- Consumes: none
- Produces: module names `universal`, `landing`, `app` — files `skills/fankeel-design/rules/<name>.md`, each with `## Draw` and `## Review`

**Dispatch:** implementer, sonnet — the plan carries every line; transcription plus tests.

Steps:

1. Write the failing test. Create `tests/design-rules-nature.test.js`:

In `tests/design-rules-nature.test.js`:

```js
'use strict';
// skills/fankeel-design/rules/universal.md, landing.md, app.md: the rules
// loaded by project nature (docs/90-agent/plans/2026-11-10-design-rules-by-nature-design.md).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RULES = path.join(__dirname, '..', 'skills', 'fankeel-design', 'rules');
const read = (m) => fs.readFileSync(path.join(RULES, m + '.md'), 'utf8');
const bullets = (text) => text.split('\n').filter((l) => l.startsWith('- '));
const half = (text, name) => text.split('## ' + name + '\n')[1].split(/\n## /)[0];

test('each module says when it loads, that older modules win, and has Draw and Review', () => {
    for (const [m, min] of [['universal', [16, 10]], ['landing', [12, 8]], ['app', [14, 8]]]) {
        const text = read(m);
        assert.match(text, new RegExp('Loaded by a mockup when `scripts/design-traits.js` returns `' + m + '`'), m);
        assert.match(text, /the older module wins/, m);
        assert.ok(bullets(half(text, 'Draw')).length >= min[0], m + ' Draw');
        assert.ok(bullets(half(text, 'Review')).length >= min[1], m + ' Review');
    }
});

test('universal carries the shared topics, each from a TikTok account', () => {
    const text = read('universal');
    for (const re of [/scale of 4 and 8/, /outer radius minus/, /one solid primary button/, /verb and its object/, /five states/, /skeleton/, /Undo/, /names the thing being deleted/, /#121212/, /icon set/]) assert.match(text, re);
    for (const b of bullets(text)) assert.match(b, /\[(ux-snacks|ux-dose|uxerflow)\]\s*$/, b);
});

test('landing hands pricing order to screen-jobs and keeps one motion moment', () => {
    const text = read('landing');
    assert.match(text, /rules\/screen-jobs\.md/);
    for (const re of [/real product/, /before the sign-up form/, /recommended/, /one signature moment/]) assert.match(text, re);
});

test('app defers touch mechanics to mobile-web and carries native conventions', () => {
    const text = read('app');
    assert.match(text, /rules\/mobile-web\.md/);
    assert.match(text, /^### Native conventions$/m);
    for (const re of [/44pt/, /48dp/, /system back/, /Not now/, /one question per screen/]) assert.match(text, re);
    assert.match(half(text, 'Review'), /native or like a ported web page/);
});
```

2. In `tests/design-rules.test.js`, replace lines 11-12 (`MODULES` and `TAGS`) with:

In `tests/design-rules.test.js`:

```js
const MODULES = ['operate', 'saas', 'mobile-web', 'motion', 'a11y', 'data-extremes', 'screen-jobs', 'universal', 'landing', 'app'];
const TAGS = new Set(['interface-design', 'build-dashboard', 'better-layout', 'refactoring-ui', 'taste', 'impeccable', 'mobile-native', 'ios-hig', 'emil', 'animation-performance', 'addy-a11y', 'better-accessibility', 'wcag', 'break-ui', 'owasp', 'nist', 'govuk', 'nngroup', 'baymard', 'mdn', 'webdev', 'apg', 'material', 'primer', 'cloudscape', 'patternfly', 'github', 'linear', 'stripe', 'workbox', 'pleo', 'uxerflow', 'newspaper', 'menu-engineering', 'ux-snacks', 'ux-dose']);
```

3. Run `node --test tests/design-rules-nature.test.js tests/design-rules.test.js` and watch both fail (no such files).

4. Write `skills/fankeel-design/rules/universal.md`:

In `skills/fankeel-design/rules/universal.md`:

```md
---
status: current
last_verified: 2026-11-10
source_of_truth: distilled on 2026-11-10 from the TikTok accounts @ux_snacks, @ux_dose and @uxerflow; see docs/90-agent/judgements/2026-11-10-tiktok-ux-by-project-type.md and docs/90-agent/plans/2026-11-10-design-rules-by-nature-design.md
---

# universal — rules every screen keeps

Loaded by a mockup when `scripts/design-traits.js` returns `universal`, which it always does, after the guide. The guide's Type rules for CJK text win over every line here; this module sets no line-height, letter-spacing or font size.
These rules come from short-form posts; where one disagrees with another loaded module, the older module wins.

## Draw

- Take every gap from one scale of 4 and 8 (8, 12, 16, 24, 32, 48); a value off the scale is a mistake, not a nudge. [ux-snacks]
- Space inside a group is smaller than space between groups: a label 12px from its field, field groups 24px apart, the submit button 32px below the last field. [ux-snacks]
- A nested corner takes the outer radius minus the padding between them, so a 16px card with 8px padding holds 8px-radius children. [ux-dose]
- Use a fixed handful of type sizes and one or two typefaces per product; a new size needs a role the existing ones cannot carry. [ux-snacks]
- Colour is one or two brand colours plus a grey ramp; each colour does one job, the error colour appears only on errors, and no large surface is pure #000 or pure #fff. [ux-dose]
- A screen has one solid primary button; a second action is outlined or tinted, a third is a text link. [ux-snacks]
- A button label is a verb and its object that says what happens, "Save changes", never "OK" or "Submit". [ux-snacks]
- Every control is drawn in five states: default, hover, pressed, disabled and loading; a disabled button says nearby why. [ux-dose]
- Labels sit above their fields, a placeholder holds only an example, a form runs in one column, and an error sits under its field saying what is wrong and how to fix it. [ux-snacks]
- Feedback follows the wait: under 1s nothing extra, 1 to 10s a skeleton in the shape of the coming content, over 10s a progress bar with the time remaining. [ux-dose]
- An error message says what happened, why, and what to do next, with one button that does it; an action that can be reversed offers Undo instead of a confirm dialog. [ux-dose]
- A modal is only for a decision that must be made now, cannot be reversed, or is one of two; a delete confirmation names the thing being deleted. [ux-snacks]
- Copy is short, puts the key word first, uses the active voice and the user's words rather than the system's. [ux-snacks]
- One icon set at one stroke weight; an icon that is not universal (home, search, close) carries a text label. [ux-dose]
- A dark theme uses a ground near #121212 rather than black, lowers the accent's saturation, and shows depth with lighter surfaces instead of shadows. [ux-dose]
- A search field's placeholder names what it searches, "Search orders", never just "Search". [ux-snacks]
- A choice of two is a switch, fewer than five options are all shown as radios or chips, a long list is a dropdown with search. [ux-dose]
- The screen's key figure, a price or a total, is the largest text in its block and sits on its first line; its label is smaller and lighter. [ux-snacks]
- One button style per role across the product: the same primary on every screen, never a new colour for a new page. [uxerflow]

## Review

- Is every gap on the 4 and 8 scale, with gaps inside groups smaller than gaps between them? [ux-snacks]
- Does every nested corner equal the outer radius minus the padding? [ux-dose]
- Is there exactly one solid primary button on the screen? [ux-snacks]
- Does every button label say what happens, as a verb and its object? [ux-snacks]
- Does the error colour appear anywhere other than an error? [ux-dose]
- Is every label above its field, every placeholder only an example, and every error under its field with a fix? [ux-snacks]
- Does each wait over 1s show a skeleton, and past 10s progress with the time remaining? [ux-dose]
- Does each error message say what happened, why and what next, with a button for it? [ux-dose]
- Is each modal a decision that must be made now, and does each delete confirmation name its object? [ux-snacks]
- Does every non-universal icon carry a text label, all from one icon set? [ux-dose]
- In the dark theme, is the ground off-black and the accent desaturated? [ux-dose]
- Is the screen's key figure the largest text in its block? [ux-snacks]
- Is the primary button the same style on every screen drawn? [uxerflow]
```

5. Write `skills/fankeel-design/rules/landing.md`:

In `skills/fankeel-design/rules/landing.md`:

```md
---
status: current
last_verified: 2026-11-10
source_of_truth: distilled on 2026-11-10 from @uxerflow and @ux_snacks, and impeccable reference/mode-persuade.md; see docs/90-agent/judgements/2026-11-10-tiktok-ux-by-project-type.md
---

# landing — rules for a page that persuades

Loaded by a mockup when `scripts/design-traits.js` returns `landing`, for a persuade surface, after the guide. The guide's Type rules for CJK text win over every line here; this module sets no line-height, letter-spacing or font size.
The order a pricing comparison follows belongs to `rules/screen-jobs.md` (`compare`, `decide`); where a line here disagrees with another loaded module, the older module wins.

## Draw

- The first screen holds one headline saying what the product does for whom, one line under it, one solid call to action and one proof such as a figure or a row of customer logos. [uxerflow]
- The hero shows the real product UI, a screenshot or a live fragment, never an abstract illustration. [uxerflow]
- The call to action names the outcome, "Start free trial", and repeats in the same words after each major section. [ux-snacks]
- Social proof, a quote with a name, role and photo, or a figure with its source, sits before the sign-up form, not after it. [ux-snacks]
- How it works is three steps at most, each a verb and one line. [ux-snacks]
- Features are grouped by the job they do for the visitor, each with one sentence of benefit and a picture of the product doing it. [uxerflow]
- Integrations show the logos of tools the visitor already uses, all at once in a grid grouped by category. [uxerflow]
- Pricing offers two or three plans side by side; the monthly or yearly switch comes before the plans, one plan is marked recommended, and the full comparison table sits below the cards. [uxerflow]
- Each plan card gives its price, who it is for in one line, its top features and one button; the price is the largest text on the card. [ux-snacks]
- Navigation is a top bar of five items or fewer plus one call-to-action button at the right; on a phone it folds into a menu while the call to action stays visible. [ux-snacks]
- Motion is one signature moment on the page, such as the hero; elsewhere content enters with a short fade and nothing loops. [impeccable]
- A persuade page may spend boldness, larger type, saturated colour, generous space, where an operate screen stays quiet; the bold moments still use the page's one system. [impeccable]
- Sections answer a visitor's questions in the order they ask them: what is it, does it work, what does it cost, how do I start. [uxerflow]
- The footer repeats the call to action and carries the links a returning visitor looks for: pricing, docs, sign-in, contact. [uxerflow]

## Review

- Does the first screen hold one headline, one subline, one solid call to action and one proof? [uxerflow]
- Does the hero show the real product? [uxerflow]
- Does the same call-to-action wording repeat after each major section? [ux-snacks]
- Does social proof come before the sign-up form? [ux-snacks]
- Is how it works three steps or fewer? [ux-snacks]
- Pricing: two or three plans, the switch before them, one recommended, the comparison below? [uxerflow]
- Is the price the largest text on each plan card? [ux-snacks]
- Is the top bar five items or fewer, with the call to action visible on a phone? [ux-snacks]
- Is there exactly one signature motion moment, and nothing looping? [impeccable]
- Do the sections run in the order a visitor asks: what, proof, price, start? [uxerflow]
```

6. Write `skills/fankeel-design/rules/app.md`:

In `skills/fankeel-design/rules/app.md`:

```md
---
status: current
last_verified: 2026-11-10
source_of_truth: distilled on 2026-11-10 from @ux_snacks and @ux_dose, impeccable reference/onboard.md, ios.md, android.md and adapt.native.md; see docs/90-agent/judgements/2026-11-10-tiktok-ux-by-project-type.md
---

# app — rules for a phone-first product

Loaded by a mockup when `scripts/design-traits.js` returns `app`, after the guide and `operate`. The guide's Type rules for CJK text win over every line here; this module sets no line-height, letter-spacing or font size.
Touch mechanics, the bottom bar's item count and safe areas belong to `rules/mobile-web.md`; where a line here disagrees with another loaded module, the older module wins.
The native conventions are drawing rules: the render reviewer shoots only web mockups, so a person checks them.

## Draw

- The bottom bar carries top-level destinations only; actions live inside screens, and one app keeps one navigation pattern throughout. [ux-snacks]
- A screen's main action sits within the thumb's reach in the lower third; a destructive action sits away from it. [ux-dose]
- A bottom sheet holds a short task or a choice tied to the current screen and can be swiped away; a modal dialog is kept for a decision that blocks the task. [ux-dose]
- Onboarding asks one question per screen, shows progress, and every step but the essential one can be skipped. [ux-snacks]
- Onboarding ends with the product doing something for the user in the first minute, not with a tour of features. [impeccable]
- A permission prompt comes when the feature needs it, after one screen saying what the user gains, with a Not now that leaves the app usable. [ux-snacks]
- The user picks notification categories in settings, and each notification opens the screen it is about. [ux-snacks]
- Settings are grouped under short headings, most used first; a long settings list has a search field. [ux-snacks]
- Streaks, badges and leaderboards reward a behaviour the user already wants; a missed streak is forgiven once rather than reset silently. [ux-snacks]
- A list keeps its scroll position when the user comes back from a detail screen. [ux-dose]

### Native conventions

- On iOS the tab bar sits at the bottom, a large title collapses on scroll, and back is an edge swipe plus a top-left chevron naming the previous screen; touch targets are 44pt. [ios-hig]
- On Android the navigation bar sits at the bottom, or a navigation rail on wide screens, under a top app bar; the system back gesture and button always go one step back; touch targets are 48dp. [material]
- The primary action on Android may be a floating action button; on iOS it sits in the navigation bar or in the content, never floating. [material]
- Use the platform's own controls, iOS switches, action sheets and pickers, Android switches, menus and snackbars, rather than one custom look drawn twice. [ios-hig]
- Layouts survive the largest system text size without clipping; text wraps rather than truncates. [ios-hig]
- Sharing, date picking and file choosing go through the system's own sheets. [material]

## Review

- Does the bottom bar hold destinations only, with one navigation pattern throughout? [ux-snacks]
- Is each screen's main action within thumb reach in the lower third? [ux-dose]
- Is each sheet a short task tied to its screen, and each modal a blocking decision? [ux-dose]
- Does onboarding ask one question per screen, show progress, and let the non-essential steps be skipped? [ux-snacks]
- Does each permission prompt follow a screen stating the gain, with a Not now? [ux-snacks]
- Are settings grouped with the most used first? [ux-snacks]
- Does it read as native or like a ported web page: tab bar, back gesture, platform controls, 44pt or 48dp targets? [impeccable]
- Does the layout survive the largest system text size without clipping? [ios-hig]
```

7. Run `node --test tests/design-rules-nature.test.js tests/design-rules.test.js` and watch both pass.
8. Commit: `feat(design): universal, landing and app rule modules`.

## Task 2: Loading by nature

**Files:**
- Modify: `lib/designtraits.js` — reads `nature:` and `opts.nature`
- Modify: `scripts/design-traits.js` — passes `--nature`
- Read: `lib/shots.js` — `mobileDeclared`, unchanged
- Read: `tests/tmp.js` — the scratch-directory helper
- Test: `tests/design-traits-nature.test.js`
- Test: `tests/design-traits.test.js`
- Test: `tests/design-traits-saas.test.js`

**Interfaces:**
- Consumes: none (module names only; whether the files exist is Task 1's test)
- Produces: `traits(dir, { surface?, nature?: string, saas?: boolean, motion?: boolean }) → [{ name, why }]`; `scripts/design-traits.js --nature <comma list>`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

Steps:

1. Write the failing test. Create `tests/design-traits-nature.test.js`:

In `tests/design-traits-nature.test.js`:

```js
'use strict';
// lib/designtraits.js: the nature: line in users.md, and --nature.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { traits } = require('../lib/designtraits.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'design-traits.js');
function project(files) {
    const dir = tmp('traits-nature-');
    for (const [rel, body] of Object.entries(files)) {
        fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
        fs.writeFileSync(path.join(dir, rel), body);
    }
    return dir;
}
const map = (line) => ({ 'docs/01-guide/users.md': '# users\n\n' + line + '\n' });
const phone = JSON.stringify({ pages: [{ name: 'm', url: 'http://127.0.0.1:9/m', viewport: '390,844' }], roles: [{ name: 'guest' }] });
const names = (list) => list.map((t) => t.name);

test('nature: landing loads landing and universal, not operate, saas or app', () => {
    assert.deepEqual(names(traits(project(map('nature: landing')), {})), ['landing', 'universal', 'a11y', 'data-extremes']);
});

test('nature: saas loads operate then saas; a persuade surface swaps both for landing', () => {
    const dir = project(map('nature: saas'));
    assert.deepEqual(names(traits(dir, {})), ['operate', 'saas', 'universal', 'a11y', 'data-extremes']);
    assert.deepEqual(names(traits(dir, { surface: 'persuade' })), ['landing', 'universal', 'a11y', 'data-extremes']);
});

test('nature: app with a phone in render.json loads app and mobile-web', () => {
    const dir = project({ ...map('nature: app'), '.fankeel/render.json': phone });
    assert.deepEqual(names(traits(dir, {})), ['operate', 'mobile-web', 'app', 'universal', 'a11y', 'data-extremes']);
});

test('a mixed nature defaults to operate and names the line as the reason', () => {
    const t = traits(project(map('nature: saas, landing')), {});
    assert.deepEqual(names(t), ['operate', 'saas', 'universal', 'a11y', 'data-extremes']);
    assert.equal(t[0].why, 'nature: saas, landing');
});

test('a map with no nature: line loads what it loaded before, plus universal', () => {
    assert.deepEqual(names(traits(project(map('')), {})), ['operate', 'universal', 'a11y', 'data-extremes']);
});

test('--nature overrides the map, and unknown words are dropped', () => {
    const dir = project(map('nature: saas'));
    const out = execFileSync(process.execPath, [SCRIPT, '--project', dir, '--nature', 'landing,shop'], { encoding: 'utf8' });
    assert.deepEqual(out.trim().split('\n').map((l) => l.split('\t')[0]), ['landing', 'universal', 'a11y', 'data-extremes']);
});
```

2. Replace the whole of `tests/design-traits.test.js` from its first `test(` call to the end with:

In `tests/design-traits.test.js`:

```js
test('a phone in render.json and an operate surface load operate, mobile-web and the always-on modules', () => {
    const dir = project({ '.fankeel/render.json': phone });
    assert.deepEqual(names(traits(dir, { surface: 'operate' })), ['operate', 'mobile-web', 'universal', 'a11y', 'data-extremes']);
});

test('a bare project loads only the always-on modules', () => {
    assert.deepEqual(names(traits(project({}), {})), ['universal', 'a11y', 'data-extremes']);
});

test('a user map under docs/ means operate when no surface is given; persuade loads landing instead', () => {
    const dir = project({ 'docs/01-guide/users.md': '# users\n' });
    assert.deepEqual(names(traits(dir, {})), ['operate', 'universal', 'a11y', 'data-extremes']);
    assert.deepEqual(names(traits(dir, { surface: 'persuade' })), ['landing', 'universal', 'a11y', 'data-extremes']);
});

test('a users.md declaring kind: loads screen-jobs after operate; one with no kind: does not', () => {
    const dir = project({ 'docs/01-guide/users.md': '# users\n\n## Screens\n\n- Billing — kind: pricing\n' });
    assert.deepEqual(names(traits(dir, {})), ['operate', 'screen-jobs', 'universal', 'a11y', 'data-extremes']);
    assert.equal(traits(dir, {}).find((t) => t.name === 'screen-jobs').why, 'users.md declares kind:');
    const none = project({ 'docs/01-guide/users.md': '# users\n' });
    assert.deepEqual(names(traits(none, {})), ['operate', 'universal', 'a11y', 'data-extremes']);
    assert.deepEqual(names(traits(project({}), {})), ['universal', 'a11y', 'data-extremes']);
});

test('--motion adds motion, and the script prints name, module path and reason per line', () => {
    const dir = project({});
    const out = execFileSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'design-traits.js'), '--project', dir, '--motion'], { encoding: 'utf8' });
    const lines = out.trim().split('\n').map((l) => l.split('\t'));
    assert.deepEqual(lines.map((l) => l[0]), ['motion', 'universal', 'a11y', 'data-extremes']);
    assert.match(lines[0][1], /rules[\\/]motion\.md$/);
    assert.equal(lines[0][2], '--motion');
});
```

3. In `tests/design-traits-saas.test.js`, replace the two `assert.deepEqual` lines of the first test with:

In `tests/design-traits-saas.test.js`:

```js
    assert.deepEqual(traits(dir, { surface: 'operate', saas: true }).map((t) => t.name), ['operate', 'saas', 'universal', 'a11y', 'data-extremes']);
    assert.deepEqual(traits(dir, { surface: 'operate' }).map((t) => t.name), ['operate', 'universal', 'a11y', 'data-extremes']);
```

4. Run `node --test tests/design-traits-nature.test.js tests/design-traits.test.js tests/design-traits-saas.test.js` and watch them fail.

5. In `lib/designtraits.js`, replace `const ALWAYS = ['a11y', 'data-extremes'];` with:

In `lib/designtraits.js`:

```js
const ALWAYS = ['universal', 'a11y', 'data-extremes'];
// What a project is, declared once in users.md as `nature: saas, landing`.
const NATURES = ['tool', 'saas', 'app', 'landing'];

function natures(line) {
    return String(line || '').split(/[,\s]+/).filter((n) => NATURES.includes(n));
}
```

6. In `lib/designtraits.js`, replace the whole `traits` function with:

In `lib/designtraits.js`:

```js
function traits(dir, opts = {}) {
    const out = [];
    const map = userMap(dir);
    const text = map ? fs.readFileSync(map, 'utf8') : '';
    const declared = text.match(/^nature:\s*(.+)$/m);
    const given = opts.nature !== undefined;
    const nature = natures(given ? opts.nature : declared && declared[1]);
    const said = given ? '--nature' : 'nature: ' + nature.join(', ');
    let surface = opts.surface;
    let why = 'surface: ' + surface;
    if (!surface && nature.length) {
        surface = nature.every((n) => n === 'landing') ? 'persuade' : 'operate';
        why = said;
    } else if (!surface && map) {
        surface = 'operate';
        why = 'users.md under docs/';
    }
    if (surface === 'operate') out.push({ name: 'operate', why });
    if (surface === 'persuade') out.push({ name: 'landing', why });
    if (/^.*\bkind:\s*\S/m.test(text)) {
        out.push({ name: 'screen-jobs', why: 'users.md declares kind:' });
    }
    const render = path.join(dir, '.fankeel', 'render.json');
    if (fs.existsSync(render) && mobileDeclared(fs.readFileSync(render, 'utf8'))) {
        out.push({ name: 'mobile-web', why: '.fankeel/render.json declares a phone' });
    }
    if (opts.saas) out.push({ name: 'saas', why: '--saas' });
    else if (surface === 'operate' && nature.includes('saas')) out.push({ name: 'saas', why: said });
    if (nature.includes('app') && surface !== 'persuade') out.push({ name: 'app', why: said });
    if (opts.motion) out.push({ name: 'motion', why: '--motion' });
    for (const name of ALWAYS) out.push({ name, why: 'always' });
    return out;
}
```

7. In `scripts/design-traits.js`, replace the `for (const t of traits(...))` line with:

In `scripts/design-traits.js`:

```js
for (const t of traits(dir, { surface: opt('--surface'), nature: opt('--nature'), motion: args.includes('--motion'), saas: args.includes('--saas') })) {
```

8. Run `node --test tests/design-traits-nature.test.js tests/design-traits.test.js tests/design-traits-saas.test.js` and watch them pass.
9. Commit: `feat(design): design-traits reads the user map's nature: line`.

## Task 3: Skills name the nature: line

**Files:**
- Modify: `skills/fankeel-survey/SKILL.md` — one bullet in the user map list after `## Screens`
- Modify: `skills/fankeel-design/SKILL.md` — the design-traits command and its `--saas` clause
- Test: `tests/design-nature-skills.test.js`
- Test: `tests/skill-size.test.js`

**Interfaces:**
- Consumes: the `nature:` format and `--nature <list>` flag from Task 2, as text
- Produces: none

**Dispatch:** implementer, sonnet — two text edits and a cap.

Steps:

1. Write the failing test. Create `tests/design-nature-skills.test.js`:

In `tests/design-nature-skills.test.js`:

```js
'use strict';
// The survey and design skills say where nature: comes from and what --saas is for now.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8').replace(/\s+/g, ' ');

test('the survey user map lists the nature: line, confirmed by the user', () => {
    assert.match(read('skills/fankeel-survey/SKILL.md'), /`nature:` one line, any of `tool`, `saas`, `app`, `landing`, comma-separated, proposed from the repository and confirmed by the user/);
});

test('the design skill passes --nature and keeps --saas for a map with no nature:', () => {
    const text = read('skills/fankeel-design/SKILL.md');
    assert.match(text, /\[--saas\] \[--nature <list>\]/);
    assert.match(text, /`--saas` only where users\.md has no `nature:`/);
});
```

2. Run `node --test tests/design-nature-skills.test.js` and watch it fail.

3. In `skills/fankeel-survey/SKILL.md`, directly after the bullet beginning `` - `## Screens`: one line per screen ``, add:

In `skills/fankeel-survey/SKILL.md`:

```md
- `nature:` one line, any of `tool`, `saas`, `app`, `landing`, comma-separated, proposed from the repository and confirmed by the user.
```

4. In `skills/fankeel-design/SKILL.md`, change `[--motion] [--saas]` to `[--motion] [--saas] [--nature <list>]`, and change `` `--saas` when the screens belong to a SaaS product `` to `` `--saas` only where users.md has no `nature:` ``.

5. In `tests/skill-size.test.js`, replace the `'fankeel-survey'` line with:

In `tests/skill-size.test.js`:

```js
    'fankeel-survey': 26400, // raised by the ## Screens kind: bullet in the user map (11-09 screen-jobs), then the do-now title line paragraph (11-10 todo-patrol-3), then the nature: bullet (11-10 design-rules-by-nature)
```

6. Run `node --test tests/design-nature-skills.test.js tests/skill-size.test.js tests/design-traits-saas.test.js` and watch them pass.
7. Commit: `docs(design): the user map declares nature:`.

## Task 4: Decision page

**Files:**
- Modify: `docs/03-decisions/2026-11-10-design-rules-by-nature.md` — new
- Modify: `docs/03-decisions/2026-11-09-saas-webapp-design-rules.md` — one pointer line under the native bullet
- Modify: `docs/README.md` — one decision row after the 11-09 screen-jobs row
- Test: `tests/design-nature-decision.test.js`

**Interfaces:**
- Consumes: module names from Task 1, `nature:` from Task 2
- Produces: none

**Dispatch:** in-session — the decision page summarises the judgement and the user's answer, which this session holds.

Steps:

1. Write the failing test. Create `tests/design-nature-decision.test.js`:

In `tests/design-nature-decision.test.js`:

```js
'use strict';
// docs/03-decisions/2026-11-10-design-rules-by-nature.md and its pointers.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');

test('the decision names the modules and nature:, and the 11-09 page points to it', () => {
    const page = read('docs/03-decisions/2026-11-10-design-rules-by-nature.md');
    assert.match(page, /^status: decision$/m);
    for (const re of [/universal\.md/, /landing\.md/, /app\.md/, /`nature:`/, /Native conventions/]) assert.match(page, re);
    assert.match(read('docs/03-decisions/2026-11-09-saas-webapp-design-rules.md'), /2026-11-10-design-rules-by-nature\.md/);
    assert.match(read('docs/README.md'), /03-decisions\/2026-11-10-design-rules-by-nature\.md/);
});
```

2. Run `node --test tests/design-nature-decision.test.js` and watch it fail.

3. Write `docs/03-decisions/2026-11-10-design-rules-by-nature.md`:

In `docs/03-decisions/2026-11-10-design-rules-by-nature.md`:

```md
---
status: decision
last_verified: 2026-11-10
---

# 設計規則依專案性質載入（11-10）

一句話：使用者地圖 `users.md` 宣告一行 `nature:`（tool、saas、app、landing，可多個），mockup 一律載 `universal.md`，再依畫面用途載 `operate.md` 或 `landing.md`，依性質載 `saas.md` 或 `app.md`。

設計與計畫見 [design](../90-agent/plans/2026-11-10-design-rules-by-nature-design.md)、[plan](../90-agent/plans/2026-11-10-design-rules-by-nature.md)，判決見 [tiktok-ux-by-project-type](../90-agent/judgements/2026-11-10-tiktok-ux-by-project-type.md)。

## 決定

- `rules/universal.md` 收 @ux_snacks、@ux_dose、@uxerflow 三個帳號共同的規則，每條標帳號，一律載入；和既有模組衝突時既有模組優先。
- `rules/landing.md` 在 surface 是 persuade 時載入；只有 `nature: landing`、沒給 `--surface` 時預設就是 persuade。
- `rules/app.md` 在 `nature:` 含 app、surface 不是 persuade 時載入，含 `### Native conventions` 一節（iOS 44pt、Android 48dp、系統返回、平台控制項）。這一節只當畫圖規則，截圖審查拍不到原生畫面，由人看。
- `saas.md` 在 surface 是 operate 且 `nature:` 含 saas 時載入；`--saas` 保留給沒有 `nature:` 的地圖。
- 沒有 `nature:` 行的專案，載入清單和以前相同，只多一個 `universal`。

## 為什麼

一個 SaaS 產品同時有後台和定價頁，只貼「SaaS」一張標籤，定價頁就拿不到行銷頁規則；所以用途（surface）和性質（nature）分開判，再取聯集。三個帳號約六成的規則不分專案，所以通用檔最大。性質寫進地圖，因為每次由 session 現場判斷會前後不一。

## 放棄了什麼

- 純依專案形態分檔：定價頁會拿到表格規則。
- 性質乘用途的交叉格：中性規則要複製多份，會漂移。
- 另開閱讀類、電商結帳類：三個帳號的語料太少。
- impeccable 的生圖比稿、comp 與下載的偵測器：要生圖能力和外部二進位。
```

4. In `docs/03-decisions/2026-11-09-saas-webapp-design-rules.md`, directly after the line `- 原生 iOS/Android 規則：使用者把範圍限定在桌面 SaaS 與網頁版 App。`, add:

In `docs/03-decisions/2026-11-09-saas-webapp-design-rules.md`:

```md
  - 11-10 改了：原生慣例以畫圖規則收進 `rules/app.md`，見 [2026-11-10-design-rules-by-nature.md](2026-11-10-design-rules-by-nature.md)。
```

   In the same file, in the 一句話 line, change `原生 iOS/Android 不做` to `原生 iOS/Android 不做（11-10 起以畫圖規則收進 app.md）`, and add to `tests/design-nature-decision.test.js`'s test, after its second `assert.match`:

In `tests/design-nature-decision.test.js`:

```js
    assert.match(read('docs/03-decisions/2026-11-09-saas-webapp-design-rules.md'), /不做（11-10 起以畫圖規則收進 app\.md）/);
```

5. In `docs/README.md`, directly after the row for the 11-09 screen-jobs decision (畫面任務配方 screen-jobs), add:

In `docs/README.md`:

```md
| 設計規則依專案性質（11-10）定了什麼：users.md 宣告 nature:，一律載 universal，persuade 載 landing，app 性質載 app（含原生慣例）；放棄了什麼 | [03-decisions/2026-11-10-design-rules-by-nature.md](03-decisions/2026-11-10-design-rules-by-nature.md) — *decision* |
```

6. Run `node --test tests/design-nature-decision.test.js` and watch it pass.
7. Commit: `docs(design): decision — design rules by project nature`.

## Coverage

| promise | task |
|---|---|
| `universal.md` loads for every mockup and holds the rules three TikTok accounts share | Task 1, Task 2 |
| `landing.md` loads when the surface is persuade: first screen, proof, pricing, navigation, one motion moment. | Task 1, Task 2 |
| `app.md` loads when the nature includes app: bottom-bar destinations, sheets, onboarding, permissions, settings, and a `### Native conventions` section | Task 1, Task 2 |
| Where a new module and an older module disagree, the older module wins; the header of each new module says so. | Task 1 |
| `users.md` may carry one `nature:` line naming any of `tool`, `saas`, `app`, `landing`, comma-separated. | Task 2 |
| With no `--surface`, a nature of only `landing` means persuade; any other nature means operate. | Task 2 |
| `saas` loads when the surface is operate and the nature includes saas, or on `--saas` as today. | Task 2 |
| `app` loads when the nature includes app and the surface is not persuade. | Task 2 |
| `--nature <list>` on `scripts/design-traits.js` overrides the map's line. | Task 2 |
| A project with no `nature:` line loads what it loads today, plus `universal`. | Task 2 |
| The survey skill's user map lists the `nature:` line, proposed from the repository and confirmed by the user. | Task 3 |
| The design skill's design-traits sentence says `--saas` is for a map with no `nature:`. | Task 3 |
| A decision page records the change and amends the 2026-11-09 decision's "native not done" line. | Task 4 |
| a `nature: landing` fixture loads `landing`, `universal`, `a11y`, `data-extremes` and not `operate`, `saas`, `app` | Task 2 |
| a `nature: app` fixture with a phone in render.json loads `app` and `mobile-web` | Task 2 |
