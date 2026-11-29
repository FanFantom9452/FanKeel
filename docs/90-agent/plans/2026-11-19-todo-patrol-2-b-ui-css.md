---
status: design-intent
---

# TODO 全表盤點（第二輪）B ui-css Implementation Plan

**Goal:** 手機 /m 分頁與問答框、專案頁與 Sessions 頁的點擊區、Docs 搜尋列的專案名，四條 station-ui 的樣式 TODO 一次改完。
**Architecture:** 只改四份元件樣式表（Mobile.css、Projects.css、Sessions.css、Docs.css），每份由它自己的 vitest 檔讀磁碟上的 CSS 斷言新規則（vitest 把 .css import 變空，既有測試都這樣做）。點擊區照 `lib/probes/a11y.js:11-12` 的 `TAP = 44`、`GAP = 8`：目標至少 44x44，相鄰的兩個 44px 目標至少隔 8px。別組的檔（Sessions.tsx、TodoPanel.tsx）裡的 Tailwind 尺寸用不在 layer 裡的規則蓋過，不改那些檔。
**Tech Stack:** station-ui：vitest 5.1.0、jsdom 31.0.0、tailwindcss 4.3.5、react 19.3.1（`station-ui/package.json`）；測試只看 CSS 字串，jsdom 不排版。
**Spec:** [../records/task-20261119T011018/survey.md](../records/task-20261119T011018/survey.md)
**Planned at:** 7242569bf

使用者在 survey 關卡的決定：專案頁與 Sessions 頁的點擊區加大到 44px，不記成只給桌面用。

## Global Constraints

- 沒有 `CLAUDE.md`；慣例在 `CONTRIBUTING.md`。不加依賴：`CONTRIBUTING.md:40-41`（no new dependency）。
- 四份樣式表的檔頭都寫間距只用 4/8/16/24/32（`Mobile.css:1`、`Projects.css:2`、`Sessions.css:1`、`Docs.css:1`）；新值只用 8、12（Mobile 選項的上下 padding，延用 `Mobile.css:105` 的說法：12 是把 44px 框收回 20px 記號所需）、44、56（勾選欄 = 44 + 兩側 padding 4 + 8 的餘量）。
- 點擊區門檻：`lib/probes/a11y.js:11` `const TAP = 44;`、`:12` `const GAP = 8;`；`:30` 任一邊小於 44 報 tap-target，`:37` 兩個都 ≥44 的目標相隔小於 8px 報 tap-spacing。
- render 用細指標拍（`Docs.css:99` 的註解），所以 `@media (pointer: coarse)` 裡的 44px 不算數；這組把 44px 寫進不分指標的規則。既有的 coarse 規則保留：`Projects.test.tsx:164-168` 與 `Sessions.test.tsx:206-209` 斷言它們在。
- Button 的尺寸在 `station-ui/src/components/ui/button.tsx:25-28`：`sm` 是 `h-8 px-2 pointer-coarse:h-11`，`default` 是 `h-9`；每個 Button 帶 `data-slot="button"`（`button.tsx:43`）。
- 既有斷言不能紅：`Mobile.test.tsx:587` 與 `:1028` 要 `.sd-opt` 有 `min-block-size: 44px`；`Mobile.test.tsx:1211-1212` 要 `.m-seg` 三欄、`.m-seg-tab` 44px；`Docs.test.tsx:199-206` 要 Docs.css 的 coarse 規則與 focus 環。
- `Docs.test.tsx:11-12` 用 `scripts/css-dead.js` 的 `scan()` 查 Docs.css 沒有死 class：新規則只用已有的 class。
- 測試指令：在 `F:/ymlab/fankeel/station-ui` 跑 `npx vitest run <file>`，只跑自己的檔；整套由主控在 commit 前跑。
- `assets/station-v2/app.css` 是提交進 repo 的 build 產物（`git ls-files assets/station-v2`），本組不 owns，不跑 `npm run build`。

## Risks

- 樣式表若被 import 進某個 `@layer`，蓋過 Tailwind `h-8`／`gap-1` 的規則就不會贏 — Task 2 — 先 `grep -n "@layer\|@import" station-ui/src/index.css station-ui/src/main.tsx`，確認元件 CSS 是元件檔自己 `import './X.css'` 且不在 layer 裡；若在 layer 裡，規則改用 `!important` 並在註解寫原因。
- 自畫的選項記號用 `appearance: none` 加 `::before`，iOS Safari 15.4 以前不畫 — Task 1 — 這組不能在實機上看；交給 C 組的 Mobile 重判拍照時一起看，Task 1 只用 CSS 斷言。
- render --a11y 可能在這兩頁報出不在本組檔案裡的小目標（Shell 側欄、AskBanner、ToolCard 標題列） — Task 2 — 不改別人的檔；verify 跑 render 時列出來另開 TODO。
- render 看的是 `assets/station-v2` 的 bundle，本組不 build — Task 1、2、3 — 完成條件裡的 render 檢查留給 bundle 重建之後的 verify，見 notes。

## Task 1: 手機 /m 分頁間距與問答框選項點擊區

**Files:**
- Modify: `station-ui/src/components/Mobile.css` — `.m-seg` 的 gap 4px 改 8px；`.sd-opt` padding 改 12px 8px；選項 input 改成 44px 的框、裡面畫 20px 的記號
- Read: `station-ui/src/components/Mobile.tsx` — `:177-178` 的 `label.sd-opt.m-opt` 與 `input type={q.multiSelect ? 'checkbox' : 'radio'}`，不改
- Read: `lib/probes/a11y.js` — `TAP`、`GAP` 門檻
- Test: `station-ui/src/components/Mobile.test.tsx`

**Interfaces:**
- Consumes: none
- Produces: 共用介面「手機頁 CSS 改動已落地」— `station-ui/src/components/Mobile.css` 的 `.m-seg` 為 `gap: 8px`，`:is(.m-phone, .m-sheet) .sd-opt input` 為 `inline-size: 44px; block-size: 44px`，且已 commit；C 組的 Mobile 重判在這之後拍照

**Flows:** none — survey 沒有 flow 表

**Dispatch:** implementer, sonnet — the plan carries every line; transcription plus one test.

為什麼這樣排：選項 input 原本 20x20（`Mobile.css:60`），探針把 input 本身當點擊目標。把 input 做成 44x44 的透明框、記號用 `::before` 畫在框中央 20px；負 margin（上 -12、左右 -12、下 -4）讓它在版面上仍只佔 20x28，記號仍落在原來的位置（左 8px、上 12px）。兩個 44px 的 input 上下相疊要隔 8px：label 的上下 padding 從 8 改 12，單行選項高 12+28+12 = 52，加 1px 分隔線，兩個 input 隔 9px。`.m-tab` 的 `gap: 4px` 是同一顆分頁裡圖示與字之間的距離，分頁之間已是 `.m-tabs` 的 `column-gap: 8px`（`Mobile.css:15`），不改。

1. Write the failing test. In `station-ui/src/components/Mobile.test.tsx`, inside `describe('Mobile — 412px frame, 44px targets, focus rings', ...)`, right after the `it('every tap target class is at least 44px tall', ...)` block (ends at line 590), add:

   ```tsx
     it('the option input is a 44px box with its 20px mark inside, and the seg tabs sit 8px apart (todo station-ui-9, station-ui-4)', () => {
       const input = block(':is(.m-phone, .m-sheet) .sd-opt input');
       expect(input).toMatch(/appearance:\s*none/);
       expect(input).toMatch(/inline-size:\s*44px;\s*block-size:\s*44px/);
       expect(input).not.toMatch(/inline-size:\s*20px/);
       expect(block(':is(.m-phone, .m-sheet) .sd-opt input::before')).toMatch(/inline-size:\s*20px;\s*block-size:\s*20px/);
       expect(block(':is(.m-phone, .m-sheet) .sd-opt input[type="radio"]::before')).toMatch(/border-radius:\s*999px/);
       expect(block(':is(.m-phone, .m-sheet) .sd-opt input:checked::before')).toMatch(/border-color:\s*var\(--primary\)/);
       // Two stacked 44px inputs need GAP = 8 between them (lib/probes/a11y.js:12): 12px padding makes a one-line option 52px.
       expect(block(':is(.m-phone, .m-sheet) .sd-opt')).toMatch(/padding:\s*12px 8px/);
       expect(block('.m-seg')).toMatch(/(?<![-\w])gap:\s*8px/);
       expect(block('.m-seg')).not.toMatch(/(?<![-\w])gap:\s*4px/);
     });
   ```

2. Run it and watch it fail:

   ```
   cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/Mobile.test.tsx -t "option input is a 44px box"
   ```

   Expected: FAIL — `appearance: none` not found in the `.sd-opt input` rule.

3. Write the implementation. In `station-ui/src/components/Mobile.css` line 56, in the `:is(.m-phone, .m-sheet) .sd-opt { ... }` rule, change `padding: 8px;` to `padding: 12px 8px;`, so the rule reads:

   ```css
   :is(.m-phone, .m-sheet) .sd-opts { gap: 0; border-block: 1px solid var(--border); } :is(.m-phone, .m-sheet) .sd-opt { display: flex; align-items: flex-start; gap: 16px; padding: 12px 8px; min-block-size: 44px; border: 0; border-radius: 0; cursor: pointer; }
   ```

4. In `station-ui/src/components/Mobile.css`, replace line 60 (`:is(.m-phone, .m-sheet) .sd-opt input { margin: 4px 0 0; inline-size: 20px; block-size: 20px; accent-color: var(--primary); flex-shrink: 0; }`) with:

   ```css
   /* station-ui-9：探針把 input 本身當點擊目標（lib/probes/a11y.js:30），20px 不夠。input 是 44px 的透明框，20px 的記號由 ::before 畫在正中；
      負 margin 讓它在版面上只佔 20x28，記號仍在左 8px、上 12px。上下 padding 12 讓兩個相疊的 44px 框隔 9px（GAP = 8）。 */
   :is(.m-phone, .m-sheet) .sd-opt input { appearance: none; display: grid; place-content: center; box-sizing: border-box; inline-size: 44px; block-size: 44px; margin: -12px -12px -4px; padding: 0; border: 0; background: transparent; cursor: pointer; flex-shrink: 0; }
   :is(.m-phone, .m-sheet) .sd-opt input::before { content: ""; box-sizing: border-box; inline-size: 20px; block-size: 20px; border: 2px solid var(--muted-foreground); border-radius: 4px; background: var(--background); }
   :is(.m-phone, .m-sheet) .sd-opt input[type="radio"]::before { border-radius: 999px; }
   :is(.m-phone, .m-sheet) .sd-opt input:checked::before { border-color: var(--primary); background: radial-gradient(circle, var(--primary) 0 4px, transparent 4.5px); }
   :is(.m-phone, .m-sheet) .sd-opt input[type="checkbox"]:checked::before { background: var(--primary); box-shadow: inset 0 0 0 3px var(--background); }
   ```

5. In `station-ui/src/components/Mobile.css` line 113, change the `.m-seg` rule's `gap: 4px;` to `gap: 8px;`, so it reads:

   ```css
   .m-seg { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; padding: 4px; border-radius: 10px; background: var(--muted); }
   ```

6. Run it and watch it pass, the whole file so `:587`, `:1028` and `:1211-1212` stay green:

   ```
   cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/Mobile.test.tsx
   ```

   Expected: PASS, every test in the file.

7. Commit:

   ```
   cd F:/ymlab/fankeel && git add station-ui/src/components/Mobile.css station-ui/src/components/Mobile.test.tsx && git commit -m "station-ui: /m seg tabs 8px apart, ask-sheet option inputs 44px (station-ui-4, station-ui-9)"
   ```

## Task 2: 專案頁與 Sessions 頁點擊區加大到 44px

**Files:**
- Modify: `station-ui/src/components/Projects.css` — 區間按鈕、專案連結、TODO 連結、TODO 分頁、面板連結不分指標都 44px；並排與相疊的目標隔 8px；頁內 Button 44px
- Modify: `station-ui/src/components/Sessions.css` — 篩選下拉、勾選框、任務連結、排序表頭不分指標都 44px；勾選欄 56px；頁內 Button 44px；分頁鈕隔 8px
- Read: `station-ui/src/components/Projects.tsx` — `:194` 的「回答」Button、`:208` 的 `a.pj-t`、`:262` 的區間按鈕，不改
- Read: `station-ui/src/components/ui/button.tsx` — `:25-28` 的尺寸、`:43` 的 `data-slot="button"`
- Read: `station-ui/src/index.css` — 確認元件樣式表不在 `@layer` 裡（Risks 第一條）
- Test: `station-ui/src/components/PageTaps.test.ts`

**Interfaces:**
- Consumes: none
- Produces: none

**Flows:** none — survey 沒有 flow 表

**Dispatch:** implementer, sonnet — the plan carries every line; transcription plus one new test file.

本任務選到的 Sessions 頁元素在 C 組的 Sessions.tsx（勾選框 :67、排序鈕 :90、Pager 的 gap-1 :102、.ss-foot :126、.ss-page :334），面板按鈕在 C 組的 TodoPanel.tsx :108-112；兩檔都不用打開，選擇器與行號已寫在下面的步驟裡。

`Projects.tsx` 在本組 owns 裡，但這個任務不需要改它：區間按鈕（`:262`）沒有 class，`.pj-period button` 已選得到它。

1. Check the layer question first (Risks):

   ```
   cd F:/ymlab/fankeel && grep -n "@layer\|@import" station-ui/src/index.css && grep -rn "import './Projects.css'\|import './Sessions.css'" station-ui/src/components
   ```

   Expected: the two sheets are imported by their own component files with a bare `import './X.css'`, and `index.css` puts neither inside `@layer`. If either is layered, add `!important` to the two `[data-slot="button"]` rules and the `.ss-foot nav > div` rule below and say why in their comments.

2. Write the failing test. Create `station-ui/src/components/PageTaps.test.ts`:

   ```ts
   // station-ui/src/components/PageTaps.test.ts — 專案頁與 Sessions 頁的點擊區不看指標也是 44px，相鄰的隔 8px（todo station-ui-8；門檻 lib/probes/a11y.js:11-12 的 TAP、GAP）。
   // render 用細指標拍，所以只看 @media 以外的規則；@media (pointer: coarse) 那幾條由 Projects.test.tsx 與 Sessions.test.tsx 斷言。
   import { readFileSync } from 'node:fs';
   import { resolve } from 'node:path';
   import { describe, expect, it } from 'vitest';

   // vitest blanks every .css import, so the stylesheet is read from disk; comments and @media blocks go, leaving the rules every pointer gets.
   const base = (file: string) => readFileSync(resolve(__dirname, file), 'utf8')
     .replace(/\/\*[\s\S]*?\*\//g, '')
     .replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
   const split = (sels: string) => sels.split(/,(?![^()]*\))/).map((x) => x.trim());
   const blockOf = (css: string) => {
     const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: split(m[1]), body: m[2] }));
     return (sel: string) => {
       const body = rules.filter((r) => r.sel.includes(sel)).map((r) => r.body).join(';');
       expect(body, sel).not.toBe('');
       return body;
     };
   };
   // `block-size` must not match inside `min-block-size`, nor `44px` inside `144px`.
   const has = (prop: string, v: string) => new RegExp(`(?<![-\\w])${prop}:\\s*${v}(?![\\w%])`);

   describe('Projects.css — 44px for every pointer', () => {
     const block = blockOf(base('Projects.css'));
     it('the period buttons, project links, TODO links, tabs, panel links and buttons are 44px tall', () => {
       for (const sel of ['.pj-period button', '.pj-open', 'a.pj-t', '.pp-tab', '.pp-link', '.pj-page [data-slot="button"]']) expect(block(sel), sel).toMatch(has('min-block-size', '44px'));
       for (const sel of ['.pj-period button', '.pp-tab', '.pj-page [data-slot="button"]']) expect(block(sel), sel).toMatch(has('min-inline-size', '44px'));
     });
     it('controls side by side or stacked are 8px apart', () => {
       for (const sel of ['.pj-period', '.pp-tablist', '.pp-panel-nav', '.pp-todos']) expect(block(sel), sel).toMatch(has('gap', '8px'));
     });
   });

   describe('Sessions.css — 44px for every pointer', () => {
     const block = blockOf(base('Sessions.css'));
     it('the filters, tick boxes, task links, sort headers and buttons are 44px', () => {
       expect(block('.ssv-sel select')).toMatch(has('block-size', '44px'));
       expect(block('.ssv-ck')).toMatch(/inline-size:\s*44px;\s*block-size:\s*44px/);
       for (const sel of ['.ssv-task', '.ssv-sort', '.ss-page [data-slot="button"]']) expect(block(sel), sel).toMatch(has('min-block-size', '44px'));
       for (const sel of ['.ssv-sort', '.ss-page [data-slot="button"]']) expect(block(sel), sel).toMatch(has('min-inline-size', '44px'));
     });
     it('the tick column holds the 44px box and the pager buttons are 8px apart', () => {
       expect(block('.ssv-col-ck')).toMatch(has('inline-size', '56px'));
       expect(block('.ss-foot nav > div')).toMatch(has('gap', '8px'));
     });
   });
   ```

3. Run it and watch it fail:

   ```
   cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/PageTaps.test.ts
   ```

   Expected: FAIL in all four tests — e.g. `.pj-period button` has `min-block-size: 32px`, `.pj-page [data-slot="button"]` has no rule.

4. Write the Projects implementation. In `station-ui/src/components/Projects.css`, replace lines 11-12 with:

   ```css
   .pj-period { display: inline-flex; gap: 8px; padding: 4px; border-radius: 8px; background: var(--muted); }
   .pj-period button { min-block-size: 44px; min-inline-size: 44px; padding-inline: 8px; border-radius: 6px; color: var(--muted-foreground); transition: color 150ms ease-out, background-color 150ms ease-out; }
   ```

5. In `station-ui/src/components/Projects.css`, replace line 21 with:

   ```css
   .pj-open { display: grid; grid-template-columns: 16px minmax(0, 1fr); grid-template-areas: "i n" ". p"; align-content: center; gap: 0 8px; min-block-size: 44px; min-inline-size: 0; }
   ```

6. In `station-ui/src/components/Projects.css`, replace line 40 with:

   ```css
   .pj-t { min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; } a.pj-t { display: block; min-block-size: 44px; line-height: 44px; }
   ```

7. In `station-ui/src/components/Projects.css`, replace line 47 with:

   ```css
   .pp-link { display: inline-flex; align-items: center; gap: 4px; min-block-size: 44px; color: var(--primary); font-weight: 600; text-decoration: underline; text-underline-offset: 4px; }
   ```

8. In `station-ui/src/components/Projects.css`, replace lines 49-50 with:

   ```css
   .pp-tablist { display: flex; flex-wrap: wrap; gap: 8px; border-block-end: 1px solid var(--border); }
   .pp-tab { min-block-size: 44px; min-inline-size: 44px; padding-inline: 8px; font-size: 13px; border-block-end: 2px solid transparent; transition: background-color 150ms ease-out; }
   ```

9. In `station-ui/src/components/Projects.css`, replace line 55 with (stacked `a.pp-todo` rows are 44px+ targets, so they need GAP between them):

   ```css
   .pp-todos { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
   ```

10. In `station-ui/src/components/Projects.css`, replace line 64 with:

    ```css
    .pp-panel-nav { margin-inline-start: auto; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; } .pp-panel-pos { margin-inline-end: 8px; white-space: nowrap; }
    ```

11. In `station-ui/src/components/Projects.css`, replace lines 77-78 (the comment and the coarse rule; the rule itself stays as it is, `Projects.test.tsx:164-168` asserts it) with:

    ```css
    /* The page controls are plain elements, not buttonVariants (which carries pointer-coarse:h-11), so their 44px is set here.
       station-ui-8: render shoots with a fine pointer, so the rules above give 44px to every pointer; this coarse rule stays for the align-items it adds. */
    @media (pointer: coarse) { .pj-period button, .pj-open, a.pj-t, .pp-tab, .pp-link, a.pp-todo { min-block-size: 44px; align-items: center; } }
    /* station-ui-8: Button size="sm" is h-8 (ui/button.tsx:26) — 回答 in Projects.tsx, 上一條／下一條／關閉面板 in TodoPanel.tsx. Unlayered, this beats the Tailwind utility. */
    .pj-page [data-slot="button"] { min-block-size: 44px; min-inline-size: 44px; }
    ```

12. Write the Sessions implementation. In `station-ui/src/components/Sessions.css`, replace line 3 with:

    ```css
    .ssv-sel select { appearance: none; block-size: 44px; inline-size: 100%; min-inline-size: 0; padding-inline: 8px 32px; border: 1px solid var(--border); border-radius: 6px; background: var(--background); color: var(--foreground); font: inherit; font-size: 13px; text-overflow: ellipsis; cursor: pointer; transition: background-color 150ms ease-out; }
    ```

13. In `station-ui/src/components/Sessions.css`, replace lines 6-7 with (the chevron recentres in the 44px select; the tick column grows by 8px):

    ```css
    .ssv-sel-ic { position: absolute; inset-inline-end: 8px; inset-block-start: 14px; inline-size: 16px; block-size: 16px; pointer-events: none; color: var(--muted-foreground); }
    /* The five fixed columns take 496px; below 42rem the task column would shrink to a sliver, so .sd-scroll scrolls instead. */
    ```

14. In `station-ui/src/components/Sessions.css`, replace line 14 with:

    ```css
    .ssv-col-ck { inline-size: 56px; }
    ```

15. In `station-ui/src/components/Sessions.css`, replace line 18 with:

    ```css
    .ssv-ck { display: inline-flex; align-items: center; justify-content: center; inline-size: 44px; block-size: 44px; margin-block: -8px; border-radius: 6px; cursor: pointer; transition: background-color 150ms ease-out; }
    ```

16. In `station-ui/src/components/Sessions.css`, replace line 26 with:

    ```css
    .ssv-task { display: flex; align-items: center; min-block-size: 44px; padding-block: 2px; color: var(--foreground); font-weight: 500; overflow-wrap: anywhere; text-underline-offset: 4px; }
    ```

17. In `station-ui/src/components/Sessions.css`, replace line 36 with:

    ```css
    .ssv-sort { display: inline-flex; align-items: center; gap: 4px; min-block-size: 44px; min-inline-size: 44px; margin-inline: -4px; padding-inline: 4px; border: 0; border-radius: 4px; background: transparent; color: inherit; font: inherit; cursor: pointer; transition: background-color 150ms ease-out; }
    ```

18. In `station-ui/src/components/Sessions.css`, right after line 42 (the coarse rule, kept: `Sessions.test.tsx:206-209` asserts it), add:

    ```css
    /* station-ui-8: render shoots with a fine pointer, so every pointer gets 44px. Button size="sm" is h-8 (ui/button.tsx:26) and the Pager's
       gap-1 is 4px (Sessions.tsx:102); both live in Sessions.tsx, so these unlayered rules beat the Tailwind utilities instead. */
    .ss-page [data-slot="button"] { min-block-size: 44px; min-inline-size: 44px; }
    .ss-foot nav > div { gap: 8px; }
    ```

19. Run it and watch it pass, with the two files whose coarse assertions this task must not break:

    ```
    cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/PageTaps.test.ts src/components/Projects.test.tsx src/components/Sessions.test.tsx
    ```

    Expected: PASS, every test in the three files.

20. Commit:

    ```
    cd F:/ymlab/fankeel && git add station-ui/src/components/Projects.css station-ui/src/components/Sessions.css station-ui/src/components/PageTaps.test.ts && git commit -m "station-ui: projects and sessions tap targets 44px for every pointer (station-ui-8)"
    ```

## Task 3: Docs 搜尋列的專案名不先被截

**Files:**
- Modify: `station-ui/src/components/Docs.css` — 搜尋結果列裡專案名那個 Mid 不再縮，最多佔 40%；路徑那個 Mid 吃剩下的寬度並先縮
- Read: `station-ui/src/components/Docs.tsx` — `:113-116` 的 `Mid`、`:321` 的 `<Mid text={x.project} /><Mid text={x.path} />`、`:340` 與 `:432` 只有一個 Mid 的列，不改
- Test: `station-ui/src/components/Docs.test.tsx`

**Interfaces:**
- Consumes: none
- Produces: none

**Flows:** none — survey 沒有 flow 表

**Dispatch:** implementer, sonnet — the plan carries every line; transcription plus one test.

為什麼這樣選：只有 `Docs.tsx:321` 的列是兩個 Mid 相鄰，`.dk-mid:has(+ .dk-mid)` 只選到專案名，`:340`、`:432` 的單一路徑 Mid 不受影響。專案名 `flex: 0 0 auto` 不縮，短名照原寬；長名被 `max-inline-size: 40%` 截住，截時仍由它自己的 `.dk-mid-h`（`flex-shrink: 10000`，`Docs.css:49`）先讓頭、留住尾段。路徑 `flex: 1 1 0` 拿剩下的寬度。

1. Write the failing test. In `station-ui/src/components/Docs.test.tsx`, right after the `it('Docs.css gives the Prose chips, textarea and settings link their focus rings and 44px coarse targets', ...)` block (ends at line 206), add:

   ```tsx
     it('in a search row the project name keeps its width up to 40% and the path gives way first (todo station-ui-5)', () => {
       const flat = css.replace(/\/\*[\s\S]*?\*\//g, '');
       expect(flat).toMatch(/\.dk-row-top > \.dk-mid:has\(\+ \.dk-mid\)\s*\{[^}]*flex:\s*0 0 auto;[^}]*max-inline-size:\s*40%/);
       expect(flat).toMatch(/\.dk-row-top > \.dk-mid:has\(\+ \.dk-mid\) \+ \.dk-mid\s*\{[^}]*flex:\s*1 1 0/);
     });
   ```

2. Run it and watch it fail:

   ```
   cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/Docs.test.tsx -t "project name keeps its width"
   ```

   Expected: FAIL — no `.dk-row-top > .dk-mid:has(+ .dk-mid)` rule.

3. Write the implementation. In `station-ui/src/components/Docs.css`, right after line 50 (the `.dk-mid-t` rule), add:

   ```css
   /* station-ui-5：搜尋結果列（Docs.tsx:321）是專案名、路徑兩個 Mid 相鄰；專案名不再跟路徑一起縮成「f…」：它照原寬、最多 40%，路徑吃剩下的並先縮。
      只有一個 Mid 的列（:340、:432）沒有 + .dk-mid，不受影響。 */
   .dk-row-top > .dk-mid:has(+ .dk-mid) { flex: 0 0 auto; max-inline-size: 40%; }
   .dk-row-top > .dk-mid:has(+ .dk-mid) + .dk-mid { flex: 1 1 0; }
   ```

4. Run it and watch it pass, the whole file so the css-dead and coarse assertions stay green:

   ```
   cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/Docs.test.tsx
   ```

   Expected: PASS, every test in the file.

5. Commit:

   ```
   cd F:/ymlab/fankeel && git add station-ui/src/components/Docs.css station-ui/src/components/Docs.test.tsx && git commit -m "station-ui: docs search rows keep the project name visible (station-ui-5)"
   ```

## Coverage

| promise | task |
|---|---|
| station-ui-4 手機 /m 分頁｜間距只有 4px — `Mobile.css:113` 的 .m-seg 仍是 gap: 4px — do now | Task 1 |
| station-ui-9 手機問答框｜選項框僅20px — `Mobile.css:60` 的選項 input 仍是 20px — do now | Task 1 |
| station-ui-8 專案Sessions頁｜點擊區不足 — `Projects.tsx:262` 的區間按鈕仍低於 44px — needs the user | Task 2（使用者選了加大到 44px） |
| station-ui-5 Docs 搜尋列｜專案名被截 — `Docs.css:49` 的 .dk-mid-h 仍是 flex-shrink: 10000 — do now | Task 3 |
| render --a11y 對 projects、sessions、m-ask-sheet 沒有小於 44px 的點擊目標（station-ui-8、station-ui-9 的完成條件） | struck — 本組不 build `assets/station-v2`，render 看的是 bundle；由 bundle 重建後的 verify 跑，見 notes |
