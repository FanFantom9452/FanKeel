---
status: design-intent
task: task-20261121T201432
---

# 手機版 /m — F styles Implementation Plan

**Goal:** after groups B, C and D land, `station-ui/src/components/Mobile.css` drops every rule no /m component draws any more and gives each new block the look of the approved prototype — bottom bar, inbox rows, scope chip and sheet, ☰, session tabs, reply box and quick-skill row, gate peek bar and sheet, report outline, table rows, question strip, review page — with 48px finger targets and the reply box, the bottom bar and the answer strip pinned in the thumb zone.
**Architecture:** B, C and D draw with Tailwind utilities plus `data-block` / `data-action` / ARIA hooks and the `m-*` classes Mobile.css already has; Mobile.css is unlayered, so a rule here beats a Tailwind utility on the same element (`Mobile.css:132-133` at 4fce1a7cb says so). Task 1 rewrites the file: the dead rules go, the shell (C) and the session page (D) get their prototype values. Task 2 appends the ask, report and gate sheet section (B, and D's GatePeek / GateSheet). Every rule hooks on a selector the B, C or D plan writes; no `.tsx` changes.
**Tech Stack:** plain CSS imported by `Mobile.tsx` (`import './Mobile.css'`), Tailwind 4.3.5 utilities in a layer under it, tokens of `station-ui/src/index.css`; vitest 5.1.0 reads the stylesheet from disk (vitest blanks `.css` imports).
**Spec:** [2026-11-23-mobile-station-design.md](2026-11-23-mobile-station-design.md) §1, §2
**Planned at:** 4fce1a7cb

Index: [2026-11-23-mobile-station-index.md](2026-11-23-mobile-station-index.md) — row `F styles`, built last, after B, C and D. It exposes no interface. Its inputs are the DOM hooks the B, C and D plans write (listed in each task's Consumes). Mockup: `.fankeel/build/2026-11-22-mobile-station/prototype.html` lines 10-499 and 524-591 (its CSS). Values are copied from there, with the prototype's own classes swapped for the hooks below.

## Global Constraints

- No dependency is added: `station-ui/package.json` pins every devDependency exactly (vitest 5.1.0, react 19.3.1, tailwindcss 4.3.5, vaul 1.1.2, radix-ui 1.8.1).
- No `.tsx` file changes. Every selector hooks on a class, `data-block`, `data-action`, `data-*` state or ARIA attribute that `2026-11-23-mobile-station-b-ask.md`, `-c-shell.md` or `-d-session.md` writes. A hook those plans did not land is reported, not added.
- Colours are the `index.css` tokens only, light and dark each defined once (`station-ui/src/index.css:54-127`): `--background`, `--foreground`, `--card`, `--card-foreground`, `--primary`, `--primary-foreground`, `--muted`, `--muted-foreground`, `--border`, `--ring`, `--destructive`, `--sd-ok`, `--m-warn`; mixes are `color-mix(in oklch, …)` as the prototype writes them. No hex, no new custom property.
- Spacing is 4 / 8 / 16 / 24 / 32; radius 10 for the frame, sheets and cards, 6 for buttons and rows, 999px for dots and pills (the file header and the prototype).
- Logical properties only (`inline-size`, `padding-inline`, `inset-block-end`, …), as the whole file is written.
- Tests that read Mobile.css and must stay green, though they belong to other groups: `station-ui/src/components/Mobile.test.tsx` (group C; after C's edits it still asserts `.m-phone` and `.m-sheet` `max-inline-size: 412px`, `.m-btn` / `.m-own` / `:is(.m-phone, .m-sheet) .sd-link` `min-block-size: 44px`, `.m-icon-btn` `inline-size: 44px; block-size: 44px`, `.m-tab` / `.m-row` / `.msx-row` `min-block-size: 56px`, the `:focus-visible` ring, no top-level `.sd-` selector and more than 40 selectors, `.m-tab[aria-current="page"]::before` `content: ""` and `block-size: 2px`, no `cursor` on `.m-row` and no `.m-row:active|hover`, `button.m-row:active` present, `:root.dark :is(.m-phone, .m-sheet)` `color-scheme: dark`, `.m-sheet` `max-block-size: 92dvh`, `.m-sheet-body` `flex: 1`, `min-block-size: 0`, `overflow-y: auto`, `padding-block-end: max(16px, env(safe-area-inset-bottom))`, `[data-block="m-gate-pin"]` `padding: 16px` and `overflow-y: auto` with no `border-block-start|border-radius|max-block-size`, `.m-rows` `gap: 16px`, `.m-away-sum` `overflow-wrap: anywhere` and `min-inline-size: 0`, `.mqb` `min-inline-size: 44px … block-size: 44px`, and in 'J2 ships no CSS' the `m-session` / `m-files` / `m-file-view` / `m-file-blocked` frames, `m-session-head` `min-block-size: 60px`, `m-chat` `overscroll-behavior: contain`, `m-session-bar` `padding-block-end: max(8px, env(safe-area-inset-bottom))`, `[data-action="stop"][data-armed]` destructive and 44px, `[data-who="user"]` `color-mix`, `[data-who="ai"]` `align-self: flex-start`, `[data-block="m-session-head"] [data-d="cur"]` `inline-size: 16px`); `station-ui/src/components/MobileFiles.test.tsx:180-182` (group D: `.m-row` `flex-direction: column`, `.m-row-1` `display: flex`, not column).
- Do not touch `station-ui/src/App.tsx`, `station-ui/src/lib/poll.js` or `scripts/station.js:700-800` (index line 13). No task rebuilds `assets/station-v2/`: that happens once at land.
- Comments in the file are Traditional Chinese prose except where the file already uses English; commit subjects follow the log (`feat(station-ui): …`).
- An implementer runs only `cd station-ui && npx vitest run src/components/MobileCss.test.tsx src/components/Mobile.test.tsx src/components/MobileFiles.test.tsx`; the parent runs the suite.

## Risks

- B, C or D landed markup that differs from its plan (a renamed `data-block`, a Sheet `block=` changed), so a selector here matches nothing and no test notices — Task 1 and Task 2 — step 1 of each runs a script over the landed `.tsx` that prints every hook this task styles and is missing; any line it prints stops the task.
- C's `Mobile.test.tsx` still reads four rules nothing draws any more (`.mqb`, `[data-block="m-gate-pin"]`, `[data-block="m-session-head"] [data-d="cur"]`, `[data-block="m-session-bar"]`) — Task 1 — they stay as the smallest rule that test accepts, under one comment naming the tests; `MobileCss.test.tsx` holds them to that size, and the notes file asks for those expects to go.
- An unlayered rule here can undo a class B toggles on a pick (`line-clamp-2` on an option description, `line-clamp-3` on a long stem) — Task 2 — no rule under an `m-ask*` block sets `line-clamp` or `display` on those elements, and a test asserts no `m-ask*` rule mentions `line-clamp`.
- C keeps its inline `gridTemplateColumns: 'repeat(4, …)'` on the bar — Task 1 — harmless: the stylesheet now says the same.

## Task 1: Mobile.css for the shell and the session page, the dead rules gone

**Files:**
- Modify: `station-ui/src/components/Mobile.css` — the whole file: drops the 現在 cards, quota gauge and sheet, 撞檔 fold, remote sheet, swipe and theme-button rules; adds the bottom bar, inbox rows, toast, scope chip and sheet, ☰ drawer, ☰ pages, session tabs, chat echo, route, reply box, quick-skill row, skills and ••• sheets, the coarse-pointer block
- Test: `station-ui/src/components/MobileCss.test.tsx`
- Read: `station-ui/src/components/Mobile.tsx` — group C's shell: `m-tabbar`, `m-tab`, `m-tab-n`, `m-scope`, `m-scope-sheet`, `m-drawer`, `m-sub-head`, `m-machines`, `m-answer-set`, `m-files-list`, `m-sessions`
- Read: `station-ui/src/components/MobileInbox.tsx` — group C's inbox: `m-inbox`, `li.m-row[data-sid][data-off]`, `m-toast`, `data-action="open-gate"`
- Read: `station-ui/src/components/MobileSession.tsx` — group D's page: `m-session-head`, `m-panes-nav`, `m-panes`, `m-chat`, `m-route`, `m-reply`, `m-skill-quick`, `m-skills`, `m-more`
- Read: `station-ui/src/components/MobileMedia.tsx` — the Composer form `data-block="m-detail-att"` (line 150) and its textarea (line 180)
- Read: `station-ui/src/components/MobileFiles.tsx` — `m-files`, `m-file-view`, `m-file-blocked`, `.m-row`, `.m-row-1`
- Read: `station-ui/src/components/Mobile.test.tsx` — the CSS asserts listed in Global Constraints
- Read: `station-ui/src/components/MobileFiles.test.tsx` — lines 44-45 and 180-182
- Read: `station-ui/src/index.css` — lines 54-127, the tokens
- Read: `.fankeel/build/2026-11-22-mobile-station/prototype.html` — lines 48-101 (lists, tags, scope chip, inbox), 135-151 (head, tabs), 186-215 (reply, quick row, skills), 247-270 (scope sheet), 342-376 (toast, quick, coarse, focus, active), 536-547 (tab bar), 571-590 (drawer)

**Interfaces:**
- Consumes: the DOM of group C — `nav[data-block="m-tabbar"].m-tabs > a.m-tab[aria-current] > svg + .m-tab-n`; `[data-block="m-inbox"] li.m-row[data-sid][data-off] > a.msx-row` with `.msx-main > .text-muted-foreground > span[dir]:first-child` (project) and `.m-live-dot[data-off]`, `[data-block="m-toast"].m-problem`, `a.m-btn[data-action="open-gate"]`; `[data-block="m-scope"] [data-action="open-scope"] b`; `[data-block="m-scope-sheet"].m-sheet` with `input.m-own[type="search"]`, `li.m-row > button.m-row[data-action="set-scope"][aria-pressed]` and `.m-icon-btn[data-action="pin"]`; `[data-block="m-drawer"].m-sheet` with `:is(a, button).m-row > svg + span + small` and `h3.sd-h2`; `[data-block="m-sub-head"].m-top`; `[data-block="m-machines"].m-rows`; `[data-block="m-answer-set"] li.m-row [role="group"] > .m-btn`; `[data-block="m-sessions"] > section`. The DOM of group D — `[data-block="m-session-head"].m-top h1`; `[data-block="m-panes-nav"] [role="tab"][aria-selected] > span[data-hot]`; `[data-block="m-panes"] > [role="tabpanel"]`; `[data-block="m-chat"] [data-who][data-action="say"|"run-skill"] small`; `[data-block="m-route"] > li[data-d]`; `[data-block="m-reply"] > form[data-block="m-detail-att"]`; `[data-block="m-skill-quick"] > .m-btn[aria-expanded]`; `[data-block="m-skills"] button.m-btn[data-action="run-skill"][data-cmd]`; `[data-block="m-more"] .m-btn`, `[data-action="stop"][data-armed]`
- Produces: `station-ui/src/components/MobileCss.test.tsx` with the helpers Task 2 appends to — `RAW: string`, `BASE: string` (every `@media` cut out), `COARSE: string` (the inside of every `@media (pointer: coarse)`), `rulesIn(css: string): { sel: string[]; body: string }[]`, `decl(css: string, sel: string): string`

**Flows:** none — design.md has no flow table; this is the look of the screens groups C and D walk.

**Dispatch:** implementer, opus, high — the profile raises an architectural task to at least opus at high effort; the plan carries the CSS; transcription plus a check of every selector against the landed markup.

1. Check that the hooks this task styles landed. Any line printed other than `all present` stops the task: report it, do not edit a `.tsx`.

```bash
cd station-ui && node - <<'EOF'
const fs = require('fs');
const src = ['Mobile', 'MobileInbox', 'MobileSession', 'MobileFiles', 'MobileMedia'].map((f) => fs.readFileSync('src/components/' + f + '.tsx', 'utf8')).join('\n');
const names = ['m-tabbar', 'm-inbox', 'm-toast', 'm-scope', 'm-scope-sheet', 'm-drawer', 'm-sub-head', 'm-machines', 'm-answer-set', 'm-sessions', 'm-session-head', 'm-panes-nav', 'm-panes', 'm-chat', 'm-route', 'm-reply', 'm-skill-quick', 'm-skills', 'm-more', 'm-detail-att', 'open-scope', 'set-scope', 'run-skill', 'open-gate', 'm-live-dot', 'm-tab-n'];
const miss = names.filter((n) => !src.includes('"' + n + '"') && !src.includes(' ' + n + '"') && !src.includes('"' + n + ' '));
console.log(miss.length ? miss.join('\n') : 'all present');
if (!src.includes('/fankeel pause')) console.log('SKILLS has no /fankeel pause');
EOF
```

2. Write the failing test. In `station-ui/src/components/MobileCss.test.tsx`, write:

```tsx
// station-ui/src/components/MobileCss.test.tsx — Mobile.css 在 B、C、D 組換掉 /m 之後（design §1 §2，.fankeel/build/2026-11-22-mobile-station/prototype.html）：
// 沒有元件畫的規則拿掉了、新區塊照 prototype 有樣子、手指點的目標 48px、底部 4 格與回覆框留在拇指區。vitest 把 .css import 換成空的，所以從磁碟讀。
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const RAW = readFileSync(resolve(__dirname, 'Mobile.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
/** [start, end) of every `@media <q> { … }` block, brace-matched; q '' takes every @media. */
function media(q: string): [number, number][] {
  const out: [number, number][] = [];
  for (let at = RAW.indexOf('@media ' + q); at >= 0; at = RAW.indexOf('@media ' + q, at + 1)) {
    let i = RAW.indexOf('{', at) + 1;
    for (let depth = 1; depth > 0 && i < RAW.length; i++) depth += RAW[i] === '{' ? 1 : RAW[i] === '}' ? -1 : 0;
    out.push([at, i]);
  }
  return out;
}
/** The rules every pointer gets: each @media block cut out. */
const BASE = media('').reduceRight((s, [a, b]) => s.slice(0, a) + s.slice(b), RAW);
/** The rules a finger gets on top of them. */
const COARSE = media('(pointer: coarse)').map(([a, b]) => RAW.slice(RAW.indexOf('{', a) + 1, b - 1)).join('\n');
const split = (sels: string) => sels.split(/,(?![^()]*\))/).map((x) => x.trim());
const rulesIn = (css: string) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: split(m[1]), body: m[2] }));
/** Every declaration of the rules in css that list sel as one of their selectors; a missing rule fails by name. */
function decl(css: string, sel: string) {
  const body = rulesIn(css).filter((r) => r.sel.includes(sel)).map((r) => r.body).join(';');
  expect(body, sel).not.toBe('');
  return body;
}
const SELECTORS = rulesIn(RAW).flatMap((r) => r.sel);
const uses = (cls: string, prefix = false) => SELECTORS.filter((s) => new RegExp('\\.' + cls + (prefix ? '' : '(?![\\w-])')).test(s));

describe('Mobile.css — what B, C and D no longer draw is gone', () => {
  it('drops the old 現在 cards, the quota gauge and sheet, the 撞檔 fold, the remote sheet, the swipe and the theme buttons', () => {
    for (const c of ['mg-card', 'mg-list', 'mg-none', 'mg-top', 'mg-foot', 'mg-task', 'mg-left', 'mg-q', 'mg-stage', 'mg-n', 'mg-go', 'msx-more', 'm-more', 'm-remote', 'm-swipe', 'm-sheet-top', 'm-sk-ib', 'm-bad-ink', 'sd-gate', 'sd-code']) expect(uses(c), c).toEqual([]);
    for (const c of ['mqs', 'm-meter', 'm-fold', 'm-theme-']) expect(uses(c, true), c).toEqual([]);
  });
  it('keeps the four rules Mobile.test.tsx still reads, each no bigger than that test needs', () => {
    expect(uses('mqb', true)).toEqual(['.mqb']);
    expect(SELECTORS.filter((s) => s.includes('m-gate-pin'))).toEqual(['[data-block="m-gate-pin"]']);
    expect(SELECTORS.filter((s) => s.includes('m-session-bar'))).toEqual(['[data-block="m-session-bar"]']);
    expect(SELECTORS.filter((s) => s.startsWith('[data-block="m-session-head"] [data-d'))).toEqual(['[data-block="m-session-head"] [data-d="cur"]']);
  });
});

describe('Mobile.css — the shell (design §1; prototype m-tabbar, inboxHTML, m-scope-sheet, m-drawer)', () => {
  it('four tabs at the bottom, sticky in the thumb zone above the home indicator; the current one sits its icon on a pill', () => {
    const bar = decl(BASE, '.m-tabs');
    expect(bar).toMatch(/grid-template-columns:\s*repeat\(4, minmax\(0, 1fr\)\)/);
    expect(bar).toMatch(/position:\s*sticky/);
    expect(bar).toMatch(/inset-block-end:\s*0/);
    expect(bar).toMatch(/padding-block-end:\s*max\(4px, env\(safe-area-inset-bottom\)\)/);
    expect(decl(BASE, '.m-tab[aria-current="page"] svg')).toMatch(/background:\s*var\(--muted\)/);
    expect(decl(BASE, '.m-tab-n')).toMatch(/border:\s*2px solid var\(--background\)/);
  });
  it('the 復原 toast floats in the thumb zone above the bar instead of scrolling away with the list', () => {
    const t = decl(BASE, '[data-block="m-toast"]');
    expect(t).toMatch(/position:\s*fixed/);
    expect(t).toMatch(/inset-block-end:\s*calc\(80px \+ env\(safe-area-inset-bottom\)\)/);
    expect(t).toMatch(/flex-direction:\s*row/);
  });
  it('inbox rows are ruled lines with a project tag, an off machine gets a hollow dot and a greyed row, and each TODO state word has its ink', () => {
    expect(decl(BASE, '[data-block="m-inbox"] li.m-row')).toMatch(/border-block-end:\s*1px solid var\(--border\)/);
    expect(decl(BASE, '[data-block="m-inbox"] .m-rows')).toMatch(/(?<![-\w])gap:\s*0/);
    expect(decl(BASE, '[data-block="m-inbox"] .msx-main > .text-muted-foreground > span[dir]:first-child')).toMatch(/border:\s*1px solid var\(--border\)/);
    expect(decl(BASE, '.m-live-dot')).toMatch(/display:\s*inline-block/);
    expect(decl(BASE, ':is([data-block="m-inbox"], [data-block="m-machines"]) .m-live-dot[data-off]')).toMatch(/background:\s*transparent/);
    expect(decl(BASE, '[data-block="m-inbox"] [data-off] .msx-st')).toMatch(/background:\s*var\(--muted\)/);
    // TODO 分頁（E 組）的狀態字每一種都有顏色
    for (const [st, ink] of [['ready', 'primary'], ['decision', 'm-warn'], ['blocked', 'destructive'], ['watch', 'muted-foreground']]) expect(decl(BASE, '.m-state[data-state="' + st + '"]'), st).toMatch(new RegExp('color:\\s*var\\(--' + ink + '\\)'));
  });
  it('the scope chip, its sheet and ☰ follow the prototype, their right-hand notes wrap, and the search box does not zoom the page on iOS', () => {
    expect(decl(BASE, '[data-block="m-scope"] [data-action="open-scope"]')).toMatch(/background:\s*var\(--muted\)/);
    expect(decl(BASE, '[data-block="m-scope-sheet"] input[type="search"]')).toMatch(/font-size:\s*16px/);
    const drw = decl(BASE, '[data-block="m-drawer"].m-sheet');
    expect(drw).toMatch(/inline-size:\s*min\(320px, calc\(100% - 56px\)\)/);
    expect(drw).toMatch(/border-radius:\s*0/);
    expect(decl(BASE, '[data-block="m-drawer"] :is(a.m-row, button.m-row)')).toMatch(/grid-template-columns:\s*20px minmax\(0, 1fr\) auto/);
    // 範圍標籤與「最後看到 hh:mm · N 個 session」換行，不切成省略號
    const small = decl(BASE, ':is([data-block="m-scope-sheet"], [data-block="m-drawer"]) :is(a.m-row, button.m-row) small');
    expect(small).not.toMatch(/white-space:\s*nowrap|text-overflow/);
    expect(small).toMatch(/overflow-wrap:\s*anywhere/);
  });
});

describe('Mobile.css — the session page (design §1; prototype m-session)', () => {
  it('pins the reply box under the one scrolling pane, clear of the home indicator, padded for it once', () => {
    const r = decl(BASE, '[data-block="m-reply"]');
    expect(r).toMatch(/flex-shrink:\s*0/);
    expect(r).toMatch(/padding-block-end:\s*max\(8px, env\(safe-area-inset-bottom\)\)/);
    expect(decl(BASE, '[data-block="m-reply"] > form')).toMatch(/padding-block-end:\s*0/);
    expect(decl(BASE, '[data-block="m-skill-quick"]')).toMatch(/grid-template-columns:\s*repeat\(3, minmax\(0, 1fr\)\)/);
    expect(decl(BASE, '[data-block="m-detail-att"] textarea')).toMatch(/font-size:\s*16px/);
  });
  it('five even tabs with a 2px bar under the current one and a count chip, hot on 進度', () => {
    expect(decl(BASE, '[data-block="m-panes-nav"]')).toMatch(/grid-template-columns:\s*repeat\(5, minmax\(0, 1fr\)\)/);
    expect(decl(BASE, '[data-block="m-panes-nav"] [role="tab"][aria-selected="true"]::after')).toMatch(/block-size:\s*2px/);
    expect(decl(BASE, '[data-block="m-panes-nav"] [role="tab"] > span[data-hot]')).toMatch(/background:\s*var\(--primary\)/);
  });
  it('the task name wraps to two lines instead of being cut to one', () => {
    const h1 = decl(BASE, '[data-block="m-session-head"] h1');
    expect(h1).toMatch(/line-clamp:\s*2/);
    expect(h1).not.toMatch(/white-space:\s*nowrap/);
  });
  it('the skill panel is 56px tiles with 暫停 across both columns; an armed stop in ••• is filled destructive', () => {
    expect(decl(BASE, '[data-block="m-skills"] [data-action="run-skill"]')).toMatch(/min-block-size:\s*56px/);
    expect(decl(BASE, '[data-block="m-skills"] [data-cmd="/fankeel pause"]')).toMatch(/grid-column:\s*1 \/ -1/);
    expect(decl(BASE, '[data-block="m-more"] [data-action="stop"][data-armed]')).toMatch(/background:\s*var\(--destructive\)/);
  });
});

describe('Mobile.css — finger targets (prototype @media (pointer: coarse))', () => {
  it('a finger gets 48px where a mouse gets 44px, and the bottom tabs 64px', () => {
    for (const sel of ['.m-btn', ':is(.m-phone, .m-sheet) .sd-link', '[data-block="m-panes-nav"] [role="tab"]', '[data-block="m-scope"] [data-action="open-scope"]']) {
      expect(decl(BASE, sel), sel).toMatch(/min-block-size:\s*44px/);
      expect(decl(COARSE, sel), sel).toMatch(/min-block-size:\s*48px/);
    }
    expect(decl(BASE, '.m-tab')).toMatch(/min-block-size:\s*56px/);
    expect(decl(COARSE, '.m-tab')).toMatch(/min-block-size:\s*64px/);
  });
  it('nothing a finger gets is under 48px', () => {
    const sizes = [...COARSE.matchAll(/min-block-size:\s*(\d+)px/g)].map((m) => Number(m[1]));
    expect(sizes.length).toBeGreaterThanOrEqual(6);
    expect(sizes.filter((n) => n < 48)).toEqual([]);
  });
});
```

3. Run it and watch it fail:

```
cd station-ui && npx vitest run src/components/MobileCss.test.tsx
```

Expected: the gone-rules test lists `mg-card`, `mqs`, `m-fold` and the rest; every shell, session and finger test fails on a missing rule or a value (`.m-tabs` still says `repeat(2, …)`).

4. Write the stylesheet. In `station-ui/src/components/Mobile.css`, replace the whole file with:

```css
/* station-ui/src/components/Mobile.css — /m 手機頁（.fankeel/build/2026-11-22-mobile-station/prototype.html，design §1 §2）。間距 4/8/16/24/32；外框、sheet、卡片圓角 10，按鈕與列 6。
   規則沒分層，同一個元素上蓋過 Tailwind 的類：B、C、D 組的元件用 Tailwind 加 data-block 畫，prototype 定了而它們沒寫的值在這裡補。
   --sd-ok、--sd-muted-ink、--m-warn 由 index.css 淺深各定義一次。 */
.m-frame { display: flex; justify-content: center; min-block-size: 100dvh; background: var(--muted); }
.m-phone { position: relative; display: flex; flex-direction: column; inline-size: 100%; max-inline-size: 412px; min-block-size: 100dvh; background: var(--background); color: var(--foreground); font-size: 14px; line-height: 1.7; }
/* The page itself scrolls under the sticky bars; a focused or hash-scrolled target must land clear of both. */
html:has(.m-phone) { scroll-padding-block: 56px 80px; }
.m-top, .m-tabs { position: sticky; z-index: 20; background: var(--background); }
/* 頂列（prototype m-topbar、子頁的 ← 頁名）：☰ 或 ← 在最左，左邊只留 4px。 */
.m-top { inset-block-start: 0; display: flex; align-items: center; gap: 4px; min-block-size: 56px; padding-inline: 4px 16px; padding-block-start: env(safe-area-inset-top); border-block-end: 1px solid var(--border); }
.m-top h1, :is(.m-phone, .m-sheet) .sd-h2 { margin: 0; font-size: 16px; line-height: 1.4; font-weight: 600; overflow-wrap: anywhere; }
.m-live { margin-inline-start: auto; display: inline-flex; align-items: center; gap: 8px; font-size: 12px; color: var(--muted-foreground); white-space: nowrap; }
.m-live-dot { display: inline-block; flex-shrink: 0; inline-size: 8px; block-size: 8px; border-radius: 999px; background: var(--sd-ok); } .m-live-dot[data-off] { background: var(--destructive); }
[data-block="m-topbar"] > h1 { flex-shrink: 0; white-space: nowrap; }
@media (max-width: 359px) { .m-live-t { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; } }
:is(.m-phone, .m-sheet) :focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
.m-icon-btn { inline-size: 44px; block-size: 44px; padding: 0; flex-shrink: 0; }
.m-main { flex: 1; display: flex; flex-direction: column; gap: 32px; padding: 16px 16px 32px; min-inline-size: 0; }
/* 底部 4 格 等你 · Sessions · TODO · 回顧（prototype m-tabbar）：釘在拇指區；這一格的圖示墊一塊 56×32 的底，等你的數字掛在圖示右上。 */
.m-tabs { inset-block-end: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); column-gap: 8px; margin-block-start: auto; padding-inline: 8px; padding-block-end: max(4px, env(safe-area-inset-bottom)); border-block-start: 1px solid var(--border); }
.m-tab { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; min-block-size: 56px; border-radius: 6px; font-size: 12px; line-height: 1.4; color: var(--muted-foreground); text-decoration: none; user-select: none; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
.m-tab svg { box-sizing: content-box; inline-size: 20px; block-size: 20px; padding: 6px 18px; border-radius: 999px; } .m-tab[aria-current="page"] { color: var(--foreground); font-weight: 600; }
.m-tab[aria-current="page"] svg { background: var(--muted); }
.m-tab[aria-current="page"]::before { content: ""; position: absolute; inset-block-start: -1px; inset-inline: 24%; block-size: 2px; border-radius: 2px; background: var(--foreground); }
.m-tab-n { position: absolute; inset-block-start: 0; inset-inline-start: calc(50% + 12px); box-sizing: border-box; min-inline-size: 20px; block-size: 20px; padding-inline: 4px; border: 2px solid var(--background); border-radius: 999px; background: var(--primary); color: var(--primary-foreground); font-size: 12px; font-weight: 600; line-height: 16px; text-align: center; font-variant-numeric: tabular-nums; }
.m-sec, .m-problem, .m-sheet-head, .m-row { display: flex; flex-direction: column; min-inline-size: 0; }
.m-sec { gap: 16px; } .m-problem { align-items: flex-start; gap: 8px; }
.m-sec-head { display: flex; align-items: baseline; gap: 8px; }
.m-sec-head > span, .m-row-2, .m-state { font-size: 12px; line-height: 1.5; }
:is(.m-phone, .m-sheet) .sd-p { margin: 0; max-inline-size: 65ch; }
:is(.m-phone, .m-sheet) .sd-link { display: inline-flex; align-items: center; gap: 4px; min-block-size: 44px; color: var(--primary); text-decoration: underline; text-underline-offset: 4px; }
.m-btn { min-block-size: 44px; padding-inline: 16px; }
/* m-btn 也掛在不是 shadcn Button 的元素上（等你列的「回答 2 題」連結、gate 列的復原、skill 面板）：給它外框按鈕的樣子。 */
:is(.m-phone, .m-sheet) :is(button.m-btn:not([data-slot]), a.m-btn) { display: inline-flex; align-items: center; justify-content: center; gap: 8px; border: 1px solid color-mix(in oklch, var(--foreground) 45%, transparent); border-radius: 6px; background: transparent; color: inherit; font: inherit; text-decoration: none; cursor: pointer; user-select: none; touch-action: manipulation; }
:is(.m-phone, .m-sheet) button.m-btn:not([data-slot]):disabled { opacity: 0.5; cursor: not-allowed; }
.m-btn:active, button.m-row:active, a.m-row:active, .m-tab:active, :is(.m-phone, .m-sheet) .sd-link:active { transform: scale(0.97); transition: transform 120ms ease-out; }
.m-rows { display: flex; flex-direction: column; gap: 16px; margin: 0; padding: 0; list-style: none; }
.m-row-2 { margin: 0; overflow-wrap: anywhere; color: var(--muted-foreground); }
.m-card-q { margin: 0; font-size: 16px; line-height: 1.4; font-weight: 600; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 4; line-clamp: 4; overflow: hidden; }
.m-row-name { flex: 1; margin: 0; min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; }
.m-row-1 { display: flex; align-items: center; gap: 8px; min-inline-size: 0; }
.m-sheet { inline-size: 100%; max-inline-size: 412px; max-block-size: 92dvh; margin-inline: auto; border-radius: 10px 10px 0 0; background: var(--card); color: var(--card-foreground); }
.m-sheet-head { gap: 8px; padding: 8px 16px 16px; border-block-end: 1px solid var(--border); }
.m-sheet-h { flex: 1; min-inline-size: 0; text-align: start; }
.m-sheet-body { flex: 1; min-block-size: 0; min-inline-size: 0; overflow-y: auto; overscroll-behavior: contain; padding: 16px; padding-block-end: max(16px, env(safe-area-inset-bottom)); }
:root.dark :is(.m-phone, .m-sheet) { color-scheme: dark; }
.m-own { min-block-size: 44px; padding: 8px; border: 1px solid var(--border); border-radius: 6px; background: transparent; color: inherit; font: inherit; }
.m-field-err { margin: 0; display: flex; gap: 4px; font-size: 13px; color: var(--destructive); }
.m-row { gap: 4px; inline-size: 100%; min-block-size: 56px; padding: 8px; border: 0; border-radius: 6px; background: transparent; color: inherit; font: inherit; text-align: start; }
button.m-row { cursor: pointer; }
a.m-row { text-decoration: none; }
.m-state { white-space: nowrap; }
.m-state[data-state="run"] { color: var(--sd-ok); }
/* E 組 TODO 列的狀態字（MobileTodos 的 m-state data-state）：可以做主色、要決定警示色、卡住紅、看著灰。 */
.m-state[data-state="ready"] { color: var(--primary); }
.m-state[data-state="decision"] { color: var(--m-warn); }
.m-state[data-state="blocked"] { color: var(--destructive); }
.m-state[data-state="watch"] { color: var(--muted-foreground); }
/* 離開中那一行：指令常是一長串沒有空白的字，305px 寬時要能在任何地方斷行 */
.m-away-sum { display: block; min-inline-size: 0; overflow-wrap: anywhere; font-size: 12px; line-height: 1.5; color: var(--muted-foreground); }
.m-pair-type { display: flex; flex-direction: column; gap: 8px; }
.m-pair-type .m-own { inline-size: 100%; font-family: var(--font-mono); letter-spacing: 0.1em; text-transform: uppercase; }
.m-pair-type .m-own[aria-invalid] { border-color: var(--destructive); }
/* 加照片的 file input 用 sr-only 才 tab 得到（MobileMedia.tsx:182-186），但 1x1 的可聚焦框被 a11y 探針當成點擊目標；讓它透明地蓋滿 44px 的 label（label 是 relative），焦點環仍由 label 的 has-focus-visible 畫。蓋滿後它和左右的 textarea、送出鈕成了 44px 對，原本 gap-1 的 4px 拉到 8px。 */
:is(.m-phone, .m-sheet) input[type="file"][data-action="pick"].sr-only { inset: 0; inline-size: 100%; block-size: 100%; margin: 0; clip: auto; clip-path: none; opacity: 0; cursor: pointer; }
:is(.m-phone, .m-sheet) div:has(> label > input[data-action="pick"]) { gap: 8px; }
.mg-count { margin: 0; font-size: 24px; line-height: 1.3; font-weight: 600; overflow-wrap: anywhere; }
.ic-flip:dir(rtl) { transform: scaleX(-1); }
.msx-list { display: flex; flex-direction: column; margin: 0; padding: 0; list-style: none; border-block-start: 1px solid var(--border); }
.msx-item { padding-block: 4px; border-block-end: 1px solid var(--border); min-inline-size: 0; }
.msx-row { display: flex; align-items: center; gap: 8px; min-block-size: 56px; padding: 8px 4px; border-radius: 6px; color: inherit; text-decoration: none; touch-action: manipulation; user-select: none; }
.msx-row:active { transform: scale(0.97); transition: transform 120ms ease-out; }
.msx-st { display: inline-grid; place-items: center; flex-shrink: 0; inline-size: 24px; block-size: 24px; border-radius: 6px; }
.msx-st svg { inline-size: 20px; block-size: 20px; }
.msx-st[data-state="gate"] { background: var(--primary); color: var(--primary-foreground); }
.msx-st[data-state="gate"] svg { inline-size: 16px; block-size: 16px; }
.msx-st[data-state="run"] { color: var(--sd-ok); }
.msx-st[data-state="stuck"] { color: var(--destructive); }
.msx-st[data-state="idle"] { color: var(--muted-foreground); }
.msx-main { flex: 1; display: flex; flex-direction: column; gap: 4px; min-inline-size: 0; }
.msx-main > .text-muted-foreground { font-size: 12px; line-height: 1.7; overflow-wrap: anywhere; }
.ms-name { font-size: 14px; font-weight: 500; line-height: 1.4; overflow-wrap: anywhere; }
.msx-go { inline-size: 20px; block-size: 20px; flex-shrink: 0; color: var(--muted-foreground); }
.msx-dots { display: inline-flex; align-items: center; gap: 4px; flex-shrink: 0; min-block-size: 16px; }
.msx-dots > span { inline-size: 8px; block-size: 8px; border-radius: 999px; box-shadow: inset 0 0 0 1px var(--muted-foreground); }
.msx-dots > [data-d="done"] { background: var(--muted-foreground); box-shadow: none; }
.msx-dots > [data-d="cur"] { inline-size: 16px; background: var(--foreground); box-shadow: none; }
[data-state="stuck"] .msx-dots > [data-d="cur"] { background: var(--destructive); }
[data-state="gate"] .msx-dots > [data-d="cur"] { background: var(--primary); }
/* 讀取中：最後的版面、灰塊代替值，不轉圈（mockup screen-states） */
.m-sk { display: block; block-size: 16px; border-radius: 6px; background: var(--muted); }
.m-sk-short { inline-size: 70%; } .m-sk-q { block-size: 24px; inline-size: 60%; } .m-sk-card { block-size: 136px; border-radius: 10px; }

/* 等你收件匣（prototype inboxHTML）：列與列之間一條線，不是卡片；專案是一個小框、機器帶在不在線的點；離線那台的列淡掉、點是空心的。 */
[data-block="m-inbox"] .m-rows { gap: 0; border-block-start: 1px solid var(--border); }
[data-block="m-inbox"] li.m-row { gap: 16px; padding: 8px 0 16px; border-block-end: 1px solid var(--border); border-radius: 0; touch-action: pan-y; }
[data-block="m-inbox"] .m-card-q { font-size: 14px; font-weight: 400; line-height: 1.7; -webkit-line-clamp: 2; line-clamp: 2; }
[data-block="m-inbox"] .msx-main > .text-muted-foreground > span[dir]:first-child { padding-inline: 4px; border: 1px solid var(--border); border-radius: 6px; color: var(--foreground); }
:is([data-block="m-inbox"], [data-block="m-machines"]) .m-live-dot { vertical-align: middle; margin-inline-end: 4px; }
:is([data-block="m-inbox"], [data-block="m-machines"]) .m-live-dot[data-off] { background: transparent; box-shadow: inset 0 0 0 2px var(--muted-foreground); }
[data-block="m-inbox"] [data-off] :is(.ms-name, .m-card-q) { color: var(--muted-foreground); }
[data-block="m-inbox"] [data-off] .msx-st { background: var(--muted); color: var(--muted-foreground); }
[data-block="m-inbox"] [data-off] > .sd-p { display: flex; align-items: flex-start; gap: 8px; padding-inline: 4px; font-size: 13px; }
[data-block="m-inbox"] [data-off] > .sd-p > svg { inline-size: 16px; block-size: 16px; flex-shrink: 0; margin-block-start: 4px; }
[data-block="m-inbox"] [data-action="open-gate"] { align-self: flex-start; }
/* 送出後 5 秒的「復原」在拇指區：浮在底部 4 格上方，不跟著列表捲走（prototype px-toast）。 */
[data-block="m-toast"] { position: fixed; z-index: 25; inset-inline: 16px; inset-block-end: calc(80px + env(safe-area-inset-bottom)); max-inline-size: 380px; margin-inline: auto; flex-direction: row; align-items: center; gap: 8px; min-block-size: 44px; padding: 4px 4px 4px 16px; border: 1px solid var(--border); border-radius: 10px; background: var(--card); color: var(--card-foreground); box-shadow: 0 8px 24px oklch(8% 0 0 / 0.4); }
[data-block="m-toast"] > .sd-p { flex: 1; min-inline-size: 0; overflow-wrap: anywhere; }
[data-block="m-toast"]:not(:has(button)) { padding-inline-end: 16px; }
/* 範圍 chip（prototype px-chip）：灰底外框，機器 · 專案太長時切成省略號。 */
[data-block="m-scope"] [data-action="open-scope"] { gap: 4px; min-inline-size: 0; max-inline-size: 100%; min-block-size: 44px; padding-inline: 16px 8px; border: 1px solid color-mix(in oklch, var(--foreground) 45%, transparent); border-radius: 6px; background: var(--muted); color: var(--foreground); font-size: 13px; line-height: 1.4; }
[data-block="m-scope"] [data-action="open-scope"] b { min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
/* 範圍 sheet 與 ☰（prototype m-scope-sheet、m-drawer）：一列 48px，左字右邊小字；分組標題是灰色小字。 */
:is([data-block="m-scope-sheet"], [data-block="m-drawer"]) .m-rows { gap: 0; }
:is([data-block="m-scope-sheet"], [data-block="m-drawer"]) h3.sd-h2 { margin-block: 16px 4px; padding-inline: 8px; font-size: 12px; line-height: 1.7; color: var(--muted-foreground); }
:is([data-block="m-scope-sheet"], [data-block="m-drawer"]) :is(a.m-row, button.m-row) { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; column-gap: 16px; flex: 1; min-block-size: 48px; padding-block: 4px; padding-inline: 8px; font-size: 14px; line-height: 1.4; }
/* 右邊小字會換行而不切：範圍列的「全部機器 · 全部專案」、機器列的「最後看到 hh:mm · N 個 session」都是要看完的字。 */
:is([data-block="m-scope-sheet"], [data-block="m-drawer"]) :is(a.m-row, button.m-row) small { max-inline-size: 18ch; overflow-wrap: anywhere; font-size: 12px; line-height: 1.5; text-align: end; font-variant-numeric: tabular-nums; }
:is([data-block="m-scope-sheet"], [data-block="m-drawer"]) :is(a.m-row, button.m-row)[aria-pressed="true"] { background: var(--muted); font-weight: 600; }
[data-block="m-scope-sheet"] li.m-row { flex-direction: row; align-items: center; gap: 4px; min-block-size: 48px; padding: 0; }
[data-block="m-scope-sheet"] li.m-row:not(:has(> button)) { justify-content: space-between; padding-inline: 8px; }
[data-block="m-scope-sheet"] [data-action="pin"][aria-pressed="true"] svg { fill: currentColor; }
[data-block="m-scope-sheet"] input[type="search"] { box-sizing: border-box; inline-size: 100%; min-block-size: 48px; padding: 8px 16px; border: 1px solid color-mix(in oklch, var(--foreground) 45%, transparent); border-radius: 10px; background: var(--background); font-size: 16px; }
[data-block="m-drawer"].m-sheet { inline-size: min(320px, calc(100% - 56px)); max-block-size: none; margin: 0; gap: 16px; padding-block: env(safe-area-inset-top) max(16px, env(safe-area-inset-bottom)); border-radius: 0; overflow-y: auto; overscroll-behavior: contain; }
[data-block="m-drawer"] .m-rows { padding-inline: 8px; }
[data-block="m-drawer"] :is(a.m-row, button.m-row) { grid-template-columns: 20px minmax(0, 1fr) auto; }
[data-block="m-drawer"] :is(a.m-row, button.m-row) > svg { inline-size: 20px; block-size: 20px; }
/* ☰ 的子頁：機器一列一台、上下一條線；從手機答的四個秒數排成一列四格。 */
[data-block="m-sub-head"] h1 { flex: 1; min-inline-size: 0; }
[data-block="m-machines"].m-rows { gap: 0; border-block-start: 1px solid var(--border); }
[data-block="m-machines"] > .m-row { border-block-end: 1px solid var(--border); border-radius: 0; }
[data-block="m-answer-set"] li.m-row { gap: 8px; padding-block: 8px 16px; border-block-end: 1px solid var(--border); border-radius: 0; }
[data-block="m-answer-set"] [role="group"] { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
[data-block="m-answer-set"] [role="group"] > .m-btn { min-inline-size: 0; padding-inline: 4px; }
[data-block="m-sessions"] > section { display: flex; flex-direction: column; gap: 8px; min-inline-size: 0; }
[data-block="m-sessions"] h2 > span { font-size: 12px; font-weight: 400; }

/* session 頁與看檔（D 組的 MobileSession、MobileFiles 沒有 CSS 檔；prototype m-session）。頂列 ← 任務名 •••，五個分頁，內容在中間自己捲，回覆框釘在底部拇指區。 */
:is([data-block="m-session"], [data-block="m-files"], [data-block="m-file-view"], [data-block="m-file-blocked"]) { inline-size: 100%; max-inline-size: 412px; margin-inline: auto; background: var(--background); color: var(--foreground); font-size: 14px; line-height: 1.7; }
:is([data-block="m-session"], [data-block="m-files"], [data-block="m-file-view"], [data-block="m-file-blocked"]) :focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
[data-block="m-session-head"] { gap: 4px; min-block-size: 60px; padding-inline: 4px; }
[data-block="m-session-head"] h1 { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; }
[data-block="m-panes-nav"] { position: relative; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); column-gap: 8px; padding: 4px 8px 0; overflow: visible; }
[data-block="m-panes-nav"] [role="tab"] { position: relative; justify-content: center; gap: 4px; min-inline-size: 0; min-block-size: 44px; padding: 0; border: 0; background: transparent; color: var(--muted-foreground); font: inherit; font-size: 13px; cursor: pointer; user-select: none; touch-action: manipulation; }
[data-block="m-panes-nav"] [role="tab"][aria-selected="true"] { color: var(--foreground); font-weight: 600; }
[data-block="m-panes-nav"] [role="tab"][aria-selected="true"]::after { content: ""; position: absolute; inset-block-end: -1px; inset-inline: 24%; block-size: 2px; border-radius: 2px; background: var(--foreground); }
[data-block="m-panes-nav"] [role="tab"] > span { padding-inline: 4px; border-radius: 6px; background: var(--muted); color: var(--foreground); font-size: 12px; line-height: 1.5; }
[data-block="m-panes-nav"] [role="tab"] > span[data-hot] { background: var(--primary); color: var(--primary-foreground); }
[data-block="m-panes"] { touch-action: pan-y; }
[data-block="m-panes"] > [role="tabpanel"] { overscroll-behavior: contain; }
[data-block="m-chat"] { gap: 8px; padding: 16px; overscroll-behavior: contain; margin: 0; list-style: none; }
[data-block="m-chat"] > :first-child { margin-block-start: auto; }
[data-block="m-chat"] [data-who] { max-inline-size: 85%; min-inline-size: 0; padding: 8px 16px; border-radius: 10px; }
[data-block="m-chat"] [data-who="user"] { align-self: flex-end; border-end-end-radius: 4px; background: color-mix(in oklch, var(--foreground) 14%, var(--background)); }
[data-block="m-chat"] [data-who="ai"] { align-self: flex-start; border-end-start-radius: 4px; background: color-mix(in oklch, var(--foreground) 6%, var(--background)); }
[data-block="m-chat"] [data-who] small { display: block; font-size: 12px; line-height: 1.7; color: var(--muted-foreground); }
[data-block="m-chat"] [data-action="run-skill"] { background: transparent; box-shadow: inset 0 0 0 1px var(--border); }
[data-block="m-chat"] code { font-family: var(--font-mono); font-size: 13px; }
[data-block="m-route"] { margin: 0; padding: 8px 16px 24px; list-style: none; }
[data-block="m-route"] > li { padding-inline: 8px; }
[data-block="m-route"] > li[data-d="cur"] { margin-block: 8px; border-block-end-color: transparent; border-radius: 10px; background: var(--muted); }
/* 回覆框（design §1：回覆框在底部）：分頁內容是唯一會捲的一塊，這一塊不縮；home indicator 的安全區只墊一次，Composer 自己那份拿掉。 */
[data-block="m-reply"], [data-block="m-session-bar"] { position: relative; z-index: 2; flex-shrink: 0; display: flex; flex-direction: column; padding-block-end: max(8px, env(safe-area-inset-bottom)); background: var(--background); }
[data-block="m-reply"] > form { padding-block-end: 0; }
[data-block="m-detail-att"] textarea { border-radius: 10px; font-size: 16px; line-height: 1.5; }
[data-block="m-skill-quick"] { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; padding: 8px 8px 0; }
[data-block="m-skill-quick"] > .m-btn { min-inline-size: 0; padding-inline: 8px; font-size: 13px; }
[data-block="m-skill-quick"] > [aria-expanded="true"] svg { transform: rotate(180deg); }
/* skill 面板（prototype mx-skills）：兩欄 56px 的磚，指令用等寬字；暫停獨佔一列，和其他的隔開。 */
[data-block="m-skills"] [data-action="run-skill"] { flex-direction: column; align-items: flex-start; justify-content: center; gap: 4px; min-block-size: 56px; padding: 8px 16px; font-weight: 600; text-align: start; }
[data-block="m-skills"] [data-action="run-skill"] small { font-family: var(--font-mono); font-weight: 400; overflow-wrap: anywhere; }
[data-block="m-skills"] [data-cmd="/fankeel pause"] { grid-column: 1 / -1; min-block-size: 48px; margin-block-end: 8px; }
[data-block="m-more"] .m-btn { justify-content: flex-start; }
[data-block="m-more"] [data-action="stop"][data-armed] { min-block-size: 44px; padding-inline: 16px; border: 0; border-radius: 6px; background: var(--destructive); color: var(--background); font-weight: 600; }
[data-block="m-file-view"] [aria-pressed="true"] { background: var(--muted); color: var(--foreground); }
[data-block="m-file-view"] nav, [data-block="m-file-blocked"] > div:last-child { padding-block-end: max(8px, env(safe-area-inset-bottom)); }
/* Only the big file-type icon: the lock and the download button's icon keep their own ink. */
[data-block="m-file-blocked"][data-variant] > div:first-of-type > svg { color: var(--muted-foreground); }
/* 下面三條沒有元件用了（C 組拿掉了額度鈕，D 組把 gate pin 換成 m-gate-peek、頂列不再畫站點點點；m-session-bar 換成 m-reply，掛在上面 m-reply 那條），
   只因為 Mobile.test.tsx 的 'the gate pin sits under the bar…'、'rows sit 16px apart…'、'J2 ships no CSS…' 還在讀；那幾行 expect 拿掉時一起刪（2026-11-23-mobile-station-f-styles-notes.md）。 */
.mqb { min-inline-size: 44px; block-size: 44px; }
[data-block="m-gate-pin"] { overflow-y: auto; padding: 16px; }
[data-block="m-session-head"] [data-d="cur"] { inline-size: 16px; }

/* 手指（pointer: coarse，prototype 同名的 @media）：按鈕、列、分頁至少 48px，底部 4 格 64px；滑鼠留 44px。 */
@media (pointer: coarse) {
  .m-btn { min-block-size: 48px; }
  .m-tab { min-block-size: 64px; }
  :is(.m-phone, .m-sheet) .sd-link { min-block-size: 48px; }
  [data-block="m-panes-nav"] [role="tab"] { min-block-size: 48px; }
  [data-block="m-scope"] [data-action="open-scope"] { min-block-size: 48px; }
  :is([data-block="m-scope-sheet"], [data-block="m-drawer"]) :is(a.m-row, button.m-row) { min-block-size: 48px; }
  [data-block="m-more"] :is(.m-btn, [data-action="stop"][data-armed]) { min-block-size: 48px; }
  [data-block="m-skills"] [data-action="run-skill"] { padding: 16px; }
}
@media (hover: hover) and (pointer: fine) { .msx-row:hover, .m-tab:hover, a.m-row:hover, button.m-row:hover, [data-block="m-panes-nav"] [role="tab"]:hover { background: var(--muted); } }
@media (prefers-reduced-motion: reduce) { :is(.m-phone, .m-sheet) *, :is(.m-phone, .m-sheet) *::before, :is(.m-phone, .m-sheet) *::after { transition-duration: 0ms !important; animation: none !important; } }
```

5. Run it and watch it pass, with the two other files that read the stylesheet:

```
cd station-ui && npx vitest run src/components/MobileCss.test.tsx src/components/Mobile.test.tsx src/components/MobileFiles.test.tsx
```

Expected: every test in the three files passes. A failure in `Mobile.test.tsx` or `MobileFiles.test.tsx` names a rule this file must still carry: put the value back, do not edit those test files.

6. Commit:

```
git add station-ui/src/components/Mobile.css station-ui/src/components/MobileCss.test.tsx
git commit -m "feat(station-ui): /m 樣式——拿掉舊現在頁與額度的規則，底部 4 格、收件匣、範圍、☰、session 分頁與回覆框照 prototype"
```

## Task 2: Mobile.css for asks, the report outline and the gate sheet

**Files:**
- Modify: `station-ui/src/components/Mobile.css` — appends the ask section: thumb-zone foot, numbered strip, question page, options, 其他 box, review page, one-tap row, report (plain, outline, ⚠ fold, table rows), gate peek, gate sheet, 現在這題, its coarse-pointer block
- Test: `station-ui/src/components/MobileCss.test.tsx` — appends `describe('Mobile.css — asks and long content …')`
- Read: `station-ui/src/components/MobileAsk.tsx` — group B's DOM: `m-ask`, `[data-scroll]`, `[data-page]`, `m-ask-foot`, `nav[aria-label="題號"]`, `m-ask-review`, `m-ask-report`, `m-plain`, `m-ask-sec`, `m-ask-warns`, `[data-kind="warn"]`, the table `ul[aria-label^="表格："]`, `[data-compact]`
- Read: `station-ui/src/components/MobileSession.tsx` — group D's `m-gate-peek` (`data-state` `sent` / `gone`), `m-gate-sheet` (`data-action="close-gate"`, the `max-h-[70dvh]` wrapper, the `/f/` link), `m-gate-now`
- Read: `station-ui/src/components/ui/button.tsx` — line 43, `data-slot="button"` on every shadcn Button
- Read: `.fankeel/build/2026-11-22-mobile-station/prototype.html` — lines 92-97 (one-tap options), 186-194 (gate peek), 382-437 (report), 439-498 (strip, question page, options, review, foot)

**Interfaces:**
- Consumes: `RAW`, `BASE`, `COARSE`, `rulesIn(css)`, `decl(css, sel)` (Task 1, in `MobileCss.test.tsx`). The DOM of group B — `[data-block="m-ask"] > [data-scroll]` and `[data-block="m-ask-foot"]` (`nav[aria-label="題號"] > button[data-step][data-done][aria-current="step"] > span[aria-hidden="true"]`, a `p`, a `div` of shadcn Buttons, `[data-action="send"]`); `[data-page]` (`p:first-child`, `h2`, context `p`s, `[role="radiogroup"|"group"] > button[role="radio"|"checkbox"][aria-checked][data-rec] > span[aria-hidden="true"] + span > span + small`, `textarea`); `[data-block="m-ask-review"] ol > li > button[data-step] span[dir][data-none]`; `[data-block="m-ask"][data-compact] > p + [role="group"] > button[data-rec]`; `[data-block="m-ask-report"]` with `dl[data-block="m-plain"] dt dd`, `details[data-block="m-ask-sec"][open] > summary > svg + span + small` and `> div`, `details[data-block="m-ask-warns"] > summary > span + small` and `> ul`, `p[data-kind="warn"]`, `ul[aria-label^="表格："] > li > b + dl > dt + dd`, `code`. The DOM of group D — `[data-block="m-gate-peek"][data-state] > p:first-child > svg + span[dir] + span`, `button.m-btn[data-action="undo"]`, `.m-field-err`; `[data-block="m-gate-sheet"].m-sheet .m-sheet-body > [data-action="close-gate"] + div:has(> [data-block="m-ask"]) + .sd-link`; `[data-block="m-gate-now"]`
- Produces: none

**Flows:** none — design.md has no flow table; this is the look of the prototype's gate sheet, gate peek, 等你 row and report card.

**Dispatch:** implementer, opus, high — the profile raises an architectural task to at least opus at high effort; the plan carries the CSS; transcription plus a check of every selector against the landed markup.

1. Check that the hooks this task styles landed. Any line printed other than `all present` stops the task: report it, do not edit a `.tsx`.

```bash
cd station-ui && node - <<'EOF'
const fs = require('fs');
const src = ['MobileAsk', 'MobileSession'].map((f) => fs.readFileSync('src/components/' + f + '.tsx', 'utf8')).join('\n');
const hooks = ['"m-ask"', '"m-ask-foot"', 'data-scroll', 'data-page', 'aria-label="題號"', '"m-ask-review"', 'data-none', 'data-compact', '"m-ask-report"', '"m-plain"', '"m-ask-sec"', '"m-ask-warns"', 'data-kind="warn"', "'表格：'", '"m-gate-peek"', '"m-gate-sheet"', '"m-gate-now"', 'data-action="close-gate"', 'data-action="undo"', 'data-state="sent"', 'data-state="gone"'];
const miss = hooks.filter((h) => !src.includes(h));
console.log(miss.length ? miss.join('\n') : 'all present');
EOF
```

2. Write the failing test. In `station-ui/src/components/MobileCss.test.tsx`, append at the end of the file:

```tsx
describe('Mobile.css — asks and long content (design §2; prototype gate sheet, m-gate-peek, reportHTML)', () => {
  it('the answer strip and the send button stay at the bottom of the gate sheet however long the report is', () => {
    const foot = decl(BASE, '[data-block="m-ask-foot"]');
    expect(foot).toMatch(/position:\s*sticky/);
    expect(foot).toMatch(/inset-block-end:\s*0/);
    expect(decl(BASE, '.m-sheet [data-block="m-ask-foot"]')).toMatch(/background:\s*var\(--card\)/);
    const body = decl(BASE, '[data-block="m-gate-sheet"] .m-sheet-body');
    expect(body).toMatch(/grid-template-rows:\s*auto minmax\(0, 1fr\)/);
    expect(body).toMatch(/overflow:\s*hidden/);
    const ask = decl(BASE, '[data-block="m-gate-sheet"] .m-sheet-body > div:has(> [data-block="m-ask"])');
    expect(ask).toMatch(/grid-row:\s*2/);
    expect(ask).toMatch(/(?<![-\w])min-block-size:\s*0/);
    expect(ask).toMatch(/max-block-size:\s*none/);
    expect(decl(BASE, '[data-block="m-ask"] [data-scroll]')).toMatch(/overscroll-behavior:\s*contain/);
  });
  it('the numbered strip wraps so every question shows: the current one outlined, an answered one filled', () => {
    expect(decl(BASE, '[data-block="m-ask-foot"] nav[aria-label="題號"]')).toMatch(/flex-wrap:\s*wrap/);
    expect(decl(BASE, '[data-block="m-ask-foot"] nav[aria-label="題號"] > button[aria-current="step"]')).toMatch(/box-shadow:\s*inset 0 0 0 1px var\(--foreground\)/);
    expect(decl(BASE, '[data-block="m-ask-foot"] nav[aria-label="題號"] > button[data-done] > span[aria-hidden="true"]')).toMatch(/background:\s*var\(--primary\)/);
  });
  it('options are 64px, a picked one tinted primary, and no m-ask rule clamps what MobileAsk unclamps on a pick', () => {
    const opt = '[data-block="m-ask"] :is([role="radio"], [role="checkbox"])';
    expect(decl(BASE, opt)).toMatch(/min-block-size:\s*64px/);
    expect(decl(BASE, opt + '[aria-checked="true"]')).toMatch(/background:\s*color-mix\(in oklch, var\(--primary\) 12%, var\(--card\)\)/);
    expect(rulesIn(RAW).filter((r) => r.sel.some((s) => s.startsWith('[data-block="m-ask')) && /line-clamp/.test(r.body)).map((r) => r.sel.join(', '))).toEqual([]);
    expect(decl(BASE, '[data-block="m-ask"] textarea')).toMatch(/font-size:\s*16px/);
  });
  it('the review page draws ruled 56px rows and marks a question left to the recommendation in the warn ink', () => {
    expect(decl(BASE, '[data-block="m-ask-review"] button[data-step]')).toMatch(/min-block-size:\s*56px/);
    expect(decl(BASE, '[data-block="m-ask-review"] button[data-step] span[data-none]')).toMatch(/color:\s*var\(--m-warn\)/);
  });
  it('a one-tap row lays its options out as a grid, the recommended one on grey', () => {
    expect(decl(BASE, '[data-block="m-ask"][data-compact] [role="group"]')).toMatch(/repeat\(auto-fit, minmax\(112px, 1fr\)\)/);
    expect(decl(BASE, '[data-block="m-ask"][data-compact] [role="group"] > button[data-rec]')).toMatch(/background:\s*var\(--muted\)/);
  });
  it('the report: plain on grey first, sections as a ruled outline whose arrow turns, ⚠ in one warm fold, tables as two-line rows', () => {
    expect(decl(BASE, '[data-block="m-plain"]')).toMatch(/(?<![-\w])padding:\s*16px/);
    expect(decl(BASE, '[data-block="m-ask-sec"]')).toMatch(/border-block-start:\s*1px solid var\(--border\)/);
    expect(decl(BASE, '[data-block="m-ask-sec"][open] > summary svg')).toMatch(/rotate\(90deg\)/);
    expect(decl(BASE, '[data-block="m-ask-warns"]')).toMatch(/background:\s*color-mix\(in oklch, var\(--m-warn\) 10%, transparent\)/);
    expect(decl(BASE, '[data-block="m-ask-report"] ul[aria-label^="表格："] dt::after')).toMatch(/content:\s*"："/);
  });
  it('the gate peek is one primary-outlined card above the reply box, its question on two lines; 進度\'s 現在這題 matches it', () => {
    const peek = decl(BASE, '[data-block="m-gate-peek"]');
    expect(peek).toMatch(/border:\s*1px solid var\(--primary\)/);
    expect(peek).toMatch(/border-radius:\s*10px/);
    expect(decl(BASE, '[data-block="m-gate-peek"] > p:first-child > span[dir]')).toMatch(/line-clamp:\s*2/);
    expect(decl(BASE, '[data-block="m-gate-peek"]:not([data-state]) > p:first-child > span:last-child')).toMatch(/padding-inline-start:\s*24px/);
    // 送出後（data-state="sent"）那一行的最後一個 span 是倒數秒數，不縮排
    expect(rulesIn(RAW).flatMap((r) => r.sel).filter((x) => x.startsWith('[data-block="m-gate-peek"]') && x.includes('span:last-child') && !x.startsWith('[data-block="m-gate-peek"]:not([data-state])'))).toEqual([]);
    expect(decl(BASE, '[data-block="m-gate-now"]')).toMatch(/border:\s*1px solid var\(--primary\)/);
  });
  it('a finger gets 16px padding on an option and 48px on the strip, the foot buttons, the one-tap options, 全部展開 and 沒選的照建議', () => {
    expect(decl(COARSE, '[data-block="m-ask"] :is([role="radio"], [role="checkbox"])')).toMatch(/(?<![-\w])padding:\s*16px/);
    for (const sel of ['[data-block="m-ask-foot"] [data-slot="button"]', '[data-block="m-ask-foot"] nav[aria-label="題號"] > button', '[data-block="m-ask"][data-compact] [role="group"] > button', '[data-block="m-ask-report"] [data-slot="button"]', '[data-block="m-ask-review"] [data-slot="button"]']) expect(decl(COARSE, sel), sel).toMatch(/min-block-size:\s*48px/);
  });
});
```

3. Run it and watch the new describe fail on its first missing rule:

```
cd station-ui && npx vitest run src/components/MobileCss.test.tsx
```

Expected: the eight new tests fail (`no rule for [data-block="m-ask-foot"]` and the like); Task 1's twelve pass.

4. Write the section. In `station-ui/src/components/Mobile.css`, append at the end of the file:

```css

/* ── 提問與長內容（design §2；B 組 MobileAsk、D 組 GatePeek／GateSheet；prototype.html 的 gate sheet、m-gate-peek、等你列、reportHTML）──
   題號列與送出鈕在 m-ask-foot：sticky 在捲動區外，報告多長都留在拇指區。選項說明的兩行、長題目的三行是 MobileAsk 自己的 line-clamp 類，選了或按「看完整問題」就拿掉，所以這裡不夾、也不改那些元素的 display。 */
[data-block="m-ask"] [data-scroll] { overscroll-behavior: contain; }
[data-block="m-ask-foot"] { position: sticky; inset-block-end: 0; z-index: 1; gap: 4px; padding-block-start: 8px; background: var(--background); }
.m-sheet [data-block="m-ask-foot"] { background: var(--card); }
[data-block="m-ask-foot"] > p { margin: 0; font-size: 12px; line-height: 1.7; }
[data-block="m-ask-foot"] [data-slot="button"] { min-block-size: 44px; }
[data-block="m-ask-foot"] > div:last-child > :first-child:not(:last-child) { flex: 1; }
[data-block="m-ask-foot"] > div:last-child > :last-child:not(:first-child) { flex: 2; }
/* 題號列（prototype px-steps）：換行而不是橫捲，四題加送出一眼看完；這一題黑框，答了的圓點填主色。 */
[data-block="m-ask-foot"] nav[aria-label="題號"] { flex-wrap: wrap; gap: 8px; overflow: visible; }
[data-block="m-ask-foot"] nav[aria-label="題號"] > button { gap: 8px; min-inline-size: 0; max-inline-size: 100%; padding-inline: 8px 16px; border: 1px solid color-mix(in oklch, var(--foreground) 45%, transparent); border-radius: 6px; background: transparent; color: var(--muted-foreground); font-size: 13px; line-height: 1.4; touch-action: manipulation; }
[data-block="m-ask-foot"] nav[aria-label="題號"] > button[data-done] { color: var(--foreground); }
[data-block="m-ask-foot"] nav[aria-label="題號"] > button[aria-current="step"] { border-color: var(--foreground); box-shadow: inset 0 0 0 1px var(--foreground); background: transparent; color: var(--foreground); font-weight: 600; }
[data-block="m-ask-foot"] nav[aria-label="題號"] > button > span[aria-hidden="true"] { flex-shrink: 0; font-variant-numeric: tabular-nums; }
[data-block="m-ask-foot"] nav[aria-label="題號"] > button[data-done] > span[aria-hidden="true"] { background: var(--primary); color: var(--primary-foreground); }
/* 一題一頁（prototype px-gq）：題號一行小字，問的那一句 18px。 */
[data-block="m-ask"] [data-page] { gap: 16px; padding-block-start: 8px; }
[data-block="m-ask"] [data-page] > p:first-child { margin: 0; font-size: 12px; line-height: 1.7; }
[data-block="m-ask"] [data-page] h2 { margin: 0; font-size: 18px; font-weight: 600; line-height: 1.4; overflow-wrap: anywhere; }
[data-block="m-ask"] [data-page] > p:not(:first-child) { margin: 0; font-size: 14px; line-height: 1.7; overflow-wrap: anywhere; }
/* 選項（prototype px-gopt）：64px 高的外框列，左邊圓圈或方框；選了主色框、淡主色底，說明轉成前景色。 */
[data-block="m-ask"] :is([role="radio"], [role="checkbox"]) { gap: 8px; min-block-size: 64px; padding: 8px 16px; border: 1px solid color-mix(in oklch, var(--foreground) 45%, transparent); border-radius: 6px; background: transparent; color: inherit; cursor: pointer; user-select: none; touch-action: manipulation; }
[data-block="m-ask"] :is([role="radio"], [role="checkbox"])[aria-checked="true"] { border-color: var(--primary); box-shadow: inset 0 0 0 1px var(--primary); background: color-mix(in oklch, var(--primary) 12%, var(--card)); }
[data-block="m-ask"] :is([role="radio"], [role="checkbox"]) > span[aria-hidden="true"] { box-sizing: border-box; inline-size: 20px; block-size: 20px; margin-block-start: 2px; border: 2px solid color-mix(in oklch, var(--foreground) 60%, transparent); }
[data-block="m-ask"] :is([role="radio"], [role="checkbox"])[aria-checked="true"] > span[aria-hidden="true"] { border-color: var(--primary); }
[data-block="m-ask"] :is([role="radio"], [role="checkbox"]) > span:last-child > span:first-child { font-size: 16px; font-weight: 600; line-height: 1.5; overflow-wrap: anywhere; }
[data-block="m-ask"] :is([role="radio"], [role="checkbox"]) small { font-size: 13px; line-height: 1.7; }
[data-block="m-ask"] :is([role="radio"], [role="checkbox"])[aria-checked="true"] small { color: var(--foreground); }
[data-block="m-ask"] :is([role="radio"], [role="checkbox"]):disabled { cursor: not-allowed; }
[data-block="m-ask"] textarea { box-sizing: border-box; inline-size: 100%; min-block-size: 96px; padding: 8px 16px; border: 1px solid color-mix(in oklch, var(--foreground) 45%, transparent); border-radius: 10px; background: var(--background); color: inherit; font: inherit; font-size: 16px; line-height: 1.7; resize: vertical; }
/* 檢查頁（prototype px-rev）：一題一列、上下一條線；沒選的那句用警示色，看得出會照建議送。 */
[data-block="m-ask-review"] ol { gap: 0; margin: 0; padding: 0; list-style: none; border-block-start: 1px solid var(--border); }
[data-block="m-ask-review"] button[data-step] { min-block-size: 56px; padding: 8px 4px; border: 0; border-block-end: 1px solid var(--border); border-radius: 0; background: transparent; }
[data-block="m-ask-review"] button[data-step] span[dir] { font-size: 14px; font-weight: 600; overflow-wrap: anywhere; }
[data-block="m-ask-review"] button[data-step] span[data-none] { font-weight: 400; color: var(--m-warn); }
/* 等你列上一鍵答（prototype px-opts）：選項排成格子，建議那個墊灰底、框深一點；一個字都不切。 */
[data-block="m-ask"][data-compact] > p { padding-inline: 4px; font-size: 13px; }
[data-block="m-ask"][data-compact] [role="group"] { display: grid; grid-template-columns: repeat(auto-fit, minmax(112px, 1fr)); gap: 8px; padding-inline: 4px; }
[data-block="m-ask"][data-compact] [role="group"] > button { min-inline-size: 0; min-block-size: 48px; justify-content: center; padding: 8px; border: 1px solid color-mix(in oklch, var(--foreground) 45%, transparent); border-radius: 6px; background: transparent; color: inherit; font-weight: 600; line-height: 1.4; text-align: center; overflow-wrap: anywhere; }
[data-block="m-ask"][data-compact] [role="group"] > button[data-rec] { border-color: color-mix(in oklch, var(--foreground) 70%, transparent); background: var(--muted); }
/* gate 報告（prototype reportHTML）：plain 幾行在最上面一塊灰底；段落是上下一條線的大綱列，箭頭轉 90° 表示開著；⚠ 收成一塊淡黃；表格一列兩行，「欄名：值」一格不丟。 */
[data-block="m-ask-report"] { gap: 16px; padding-block: 16px 24px; font-size: 14px; line-height: 1.7; overflow-wrap: anywhere; }
[data-block="m-ask-report"] code { font-family: var(--font-mono); font-size: 13px; }
[data-block="m-plain"] { gap: 8px; margin: 0; padding: 16px; border-radius: 10px; }
[data-block="m-plain"] dt { font-size: 12px; font-weight: 600; line-height: 1.7; }
[data-block="m-plain"] dd { margin: 0; font-size: 14px; line-height: 1.7; overflow-wrap: anywhere; }
[data-block="m-ask-sec"] { border: 0; border-block-start: 1px solid var(--border); border-radius: 0; }
:is([data-block="m-ask-sec"], [data-block="m-ask-warns"]) > summary { min-block-size: 48px; list-style: none; font-size: 14px; font-weight: 600; line-height: 1.4; user-select: none; touch-action: manipulation; }
:is([data-block="m-ask-sec"], [data-block="m-ask-warns"]) > summary::-webkit-details-marker { display: none; }
:is([data-block="m-ask-sec"], [data-block="m-ask-warns"]) > summary small { font-weight: 400; white-space: nowrap; font-variant-numeric: tabular-nums; }
[data-block="m-ask-sec"] > summary { padding-inline: 0; }
[data-block="m-ask-sec"] > summary svg { color: var(--muted-foreground); transition: transform 160ms ease-out; }
[data-block="m-ask-sec"][open] > summary svg { transform: rotate(90deg); }
[data-block="m-ask-sec"] > div { padding-block: 0 16px; padding-inline: 24px 0; }
[data-block="m-ask-warns"] { border: 0; border-radius: 10px; background: color-mix(in oklch, var(--m-warn) 10%, transparent); }
[data-block="m-ask-warns"] > summary { padding-inline: 8px; }
[data-block="m-ask-warns"] > summary > span { color: var(--m-warn); }
[data-block="m-ask-warns"] > ul { padding-block: 0 16px; padding-inline: 24px 8px; }
[data-block="m-ask-report"] [data-kind="warn"] { color: var(--m-warn); font-weight: 600; }
[data-block="m-ask-report"] :is(ol, ul):not([aria-label]) > li::marker { color: var(--muted-foreground); font-variant-numeric: tabular-nums; }
[data-block="m-ask-report"] ul[aria-label^="表格："] { gap: 0; border: 0; border-block-start: 1px solid var(--border); border-radius: 0; }
[data-block="m-ask-report"] ul[aria-label^="表格："] > li { gap: 4px; padding: 8px 0; border-block-end: 1px solid var(--border); }
[data-block="m-ask-report"] ul[aria-label^="表格："] dl { column-gap: 8px; margin: 0; font-size: 13px; line-height: 1.7; }
[data-block="m-ask-report"] ul[aria-label^="表格："] dt { font-size: 12px; color: var(--muted-foreground); }
[data-block="m-ask-report"] ul[aria-label^="表格："] dt::after { content: "："; }
[data-block="m-ask-report"] ul[aria-label^="表格："] dd { margin: 0; overflow-wrap: anywhere; }
/* gate 半露列（prototype mx-gpeek）：回覆框上方一張主色外框的卡，題目兩行、剩幾秒在下一行，右邊「回答這題」；扣著答案時是倒數與復原，過期時一行灰字。 */
[data-block="m-gate-peek"] { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 4px 8px; min-block-size: 52px; margin: 8px 8px 0; padding: 4px 4px 4px 16px; border: 1px solid var(--primary); border-radius: 10px; background: var(--card); color: var(--card-foreground); }
[data-block="m-gate-peek"] > p { margin: 0; font-size: 13px; line-height: 1.7; }
[data-block="m-gate-peek"] > p:first-child { flex-wrap: wrap; column-gap: 8px; row-gap: 0; }
[data-block="m-gate-peek"] > p:first-child > span[dir] { flex: 1 1 calc(100% - 24px); white-space: normal; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; }
[data-block="m-gate-peek"]:not([data-state]) > p:first-child > span:last-child { padding-inline-start: 24px; }
[data-block="m-gate-peek"] > :is(.m-field-err, p + p) { grid-column: 1 / -1; padding-block-end: 4px; }
[data-block="m-gate-peek"]:is([data-state="sent"], [data-state="gone"]) { border-color: var(--border); padding-inline-end: 16px; }
[data-block="m-gate-peek"][data-state="gone"] > p { color: var(--muted-foreground); }
/* 進度分頁的「現在這題」與半露列同一個樣子。 */
[data-block="m-gate-now"] { margin: 8px 16px 0; border: 1px solid var(--primary); border-radius: 10px; background: var(--card); }
/* 回答 sheet（prototype mx-sheet）：上面一列「看完整報告 · 稍後再答」，下面整塊給 MobileAsk——報告與題目在它的 [data-scroll] 裡捲，題號列與送出鈕留在 sheet 底部的拇指區。 */
[data-block="m-gate-sheet"].m-sheet { max-block-size: 88dvh; }
[data-block="m-gate-sheet"] .m-sheet-body { display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-rows: auto minmax(0, 1fr); align-items: center; gap: 8px 16px; overflow: hidden; padding-block-end: 0; }
[data-block="m-gate-sheet"] .m-sheet-body > [data-action="close-gate"] { grid-column: 2; grid-row: 1; }
[data-block="m-gate-sheet"] .m-sheet-body > .sd-link { grid-column: 1; grid-row: 1; justify-self: start; }
[data-block="m-gate-sheet"] .m-sheet-body > div:has(> [data-block="m-ask"]) { grid-column: 1 / -1; grid-row: 2; align-self: stretch; display: flex; flex-direction: column; min-block-size: 0; max-block-size: none; margin-inline: -16px; overflow: hidden; }
@media (pointer: coarse) {
  [data-block="m-ask"] :is([role="radio"], [role="checkbox"]) { padding: 16px; }
  [data-block="m-ask-foot"] [data-slot="button"] { min-block-size: 48px; }
  [data-block="m-ask-foot"] nav[aria-label="題號"] > button { min-block-size: 48px; }
  [data-block="m-ask"][data-compact] [role="group"] > button { min-block-size: 48px; }
  [data-block="m-ask"] [data-action="stem-more"], [data-block="m-ask-report"] button:not([data-slot]) { min-block-size: 48px; }
  /* B 的「全部展開／收起」（m-ask-report）與「沒選的 N 題照建議」（m-ask-review）是 shadcn Button，上一條的 :not([data-slot]) 跳過它們。 */
  [data-block="m-ask-report"] [data-slot="button"], [data-block="m-ask-review"] [data-slot="button"] { min-block-size: 48px; }
}
@media (hover: hover) and (pointer: fine) {
  [data-block="m-ask"] :is([role="radio"], [role="checkbox"]):not([aria-checked="true"]):not(:disabled):hover, [data-block="m-ask-review"] button[data-step]:hover, [data-block="m-ask-foot"] nav[aria-label="題號"] > button:hover, [data-block="m-ask-sec"] > summary:hover { background: var(--muted); }
}
[data-block="m-ask"] :is([role="radio"], [role="checkbox"], [data-step]):active { transform: scale(0.97); transition: transform 120ms ease-out; }
```

5. Run it and watch it pass, with the two other files that read the stylesheet:

```
cd station-ui && npx vitest run src/components/MobileCss.test.tsx src/components/Mobile.test.tsx src/components/MobileFiles.test.tsx
```

Expected: every test in the three files passes (20 in `MobileCss.test.tsx`: Task 1's 12 and Task 2's 8).

6. Commit:

```
git add station-ui/src/components/Mobile.css station-ui/src/components/MobileCss.test.tsx
git commit -m "feat(station-ui): /m 提問樣式——題號列與送出鈕留在拇指區、選項與檢查頁、報告大綱與表格兩行列、gate 半露列與 sheet"
```

## Coverage

| promise | task |
|---|---|
| Bottom bar: 等你 · Sessions · TODO · 回顧. Home is the 等你 inbox; a simple gate is answered on the row (with 復原). | Task 1 (the bar, inbox rows, 復原 toast); Task 2 (the one-tap options on the row). The behaviour is group C's |
| ☰ top-left holds only the secondary: 範圍, 檔案, 設定 (配對, 機器, JUSSAY, 深淺色), 關於. | Task 1 (`m-drawer`, `m-sub-head`, `m-machines`, `m-answer-set`); the menu itself is group C's |
| Scope = a machine · project chip opening a sheet (machine state, pinned, recent, search). Default 全部機器 · 全部專案. Rows carry project and machine tags and an online dot; an off machine's rows show `was` and no answer buttons. | Task 1 (`m-scope` chip, `m-scope-sheet`, the project tag, the hollow dot and greyed `[data-off]` row) |
| Session page is pushed: `← 任務名 •••`; tabs 對話 · 進度 · Diff · 派工 · TODO; reply box at the bottom with a quick row 問判官 · 下一站 · 全部 skill; ••• holds 交還電腦 and 停止. | Task 1 (head, five tabs, reply box pinned, quick row, skills and ••• sheets); Task 2 (gate peek and sheet) |
| Nothing opens from a screen edge (Android gesture nav = back). Back closes one level at a time through history entries. | struck — behaviour, groups C and D (`useNav`, `useLayer`, `paneSwipe`); no style carries it |
| Gate report: `plain` block first; headings fold into an outline when the report is over 900 characters with 3+ sections, plus 全部展開; every ⚠ note in one fold. | Task 2 (`m-plain`, `m-ask-sec` outline, `m-ask-warns`, the 48px finger target on 全部展開 `[data-block="m-ask-report"] [data-slot="button"]`); the folding is group B's |
| A markdown table wider than the phone becomes two-line rows with no field dropped, first 3 rows shown. | Task 2 (`ul[aria-label^="表格："]` rows); the cut to 3 rows is group B's |
| A long stem: the asking sentence becomes the heading, the rest clamps to 3 lines. | Task 2 (the 18px heading; no rule undoes B's `line-clamp-3`) |
| Option descriptions clamp to 2 lines and expand when picked. | Task 2 (option rows; no rule undoes B's `line-clamp-2`, test asserts it) |
| 2–4 questions in one call: a numbered answered/unanswered strip, one question per page, a review page (沒選的照建議), one send. | Task 2 (strip, question page, `m-ask-review`, the 48px finger target on 沒選的 N 題照建議 `[data-block="m-ask-review"] [data-slot="button"]`) |
| multiSelect shows checkboxes; 其他 opens a text box. | Task 2 (`[role="checkbox"]` square mark, the 16px 其他 textarea) |
| The answer strip and the send button stay pinned in the thumb zone however long the report is. | Task 2 (`m-ask-foot` sticky, the gate sheet's grid keeping MobileAsk's scroll inside it) |
| `/phone/say` without attach: sending a reply attaches the session first (`lib/phone.js:68` refuses with 409 today). | struck — §3, group A |
| A paired phone can turn on answering from the phone: `gate.station` joins `remote.PHONE_KEYS` (`lib/remote.js:36`, today only `phone.hold`). | struck — §3, group A (Task 1 styles C's 從手機答 page only) |
| A free-text 其他 answer needs no new endpoint: `/answer` already takes any non-empty string per question (`scripts/station.js:1513`); | struck — §3, nothing to build; Task 2 styles the box |
| `/station/mobile.json` rows carry the waiting ask, `ask: { questions, plain } \| null`, so the inbox answers on the row | struck — §3, group A |
| Peers: every write goes through `/station/peer/<machine>/…` (the `lib/peers.js:173` allow-list already holds `/answer`, `/phone/say`, `/phone/attach`, `/station/stop`). | struck — §3, groups A, C, D |
| `station-ui/src/components/MobileAsk.test.tsx`: a 4-question ask sends all four answers in one POST `/answer`, an unanswered one as its recommended option | struck — group B |
| `tests/phone-say-attach.test.js`: `say()` on a session the phone has not attached returns `ok: true` and attaches it | struck — group A |
| `tests/mobile-ask.test.js`: a mobile.json row whose session is held at an ask carries `ask.questions` | struck — group A |
| the user opens the built /m on their phone and approves the screens | struck — the land gate, after this group (the look is what they approve; Task 1 and Task 2 make it) |
