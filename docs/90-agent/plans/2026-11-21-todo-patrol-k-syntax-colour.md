---
status: design-intent
task: task-20261120T223132
---

# TODO 全表盤點 K syntax-colour Implementation Plan

**Goal:** 檔案頁的程式碼在深色與淺色頁上都讀得清楚：語法色照使用者選的 mockup 方案 A 配兩套，改的行用綠底加 `+`／`−` 記號欄，不只靠顏色。
**Architecture:** `station-ui/src/components/FileViewer.tsx` 拿掉 `defaultHighlightStyle`，換成兩個 `HighlightStyle`（`lightSyntax`、`darkSyntax`，顏色照 `.fankeel/build/task-20261120T223132/mockup-syntax.html` 的 `.px-a`／`.dark .px-a`），放在一個 `Compartment` 裡，`MutationObserver` 看 `html` 的 `class` 有沒有 `dark` 就換一套。Task 2 把 `.fv-add` 從 `--chart-2` 18% 改成 `--sd-ok` 16%（`.fv-del` 同步成 16%），並用 `gutter()` 加一欄 `+`／`−`。對比由 vitest 從 `station-ui/src/index.css` 的色票算 WCAG 2 對比，每種字在底色、綠底、紅底上都 ≥4.5:1。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2、vitest 5.1.0、jsdom 31.0.0；`@codemirror/language` 6.13.1（`HighlightStyle`、`syntaxHighlighting`）、`@codemirror/view` 6.43.15（`gutter`、`GutterMarker`）、`@codemirror/state` 6.7.6（`Compartment`、`RangeSet`）；`@lezer/highlight` 1.2.5 是 `@codemirror/language` 已帶進 `station-ui/package-lock.json:1024` 的套件，只 import 它的 `tags`，不改 `package.json`。
**Spec:** [survey.md](../records/task-20261120T223132/survey.md)
**Planned at:** fea737301

## Global Constraints

- 驗收是 `docs/90-agent/todo/station-ui-17.md` 的「完成條件：」：render 截圖在深色與淺色主題下程式碼都讀得清楚。使用者在 mockup 選了 A（`.fankeel/build/task-20261120T223132/mockup-syntax.html`；情境在同目錄 `design.md`，審查在 `mockup-review.md`：A 的深色最弱是註解 5.2:1，行號欄深 6.9:1、淺 7.1:1）。
- 顏色照 mockup opt-a CSS 原值（`mockup-syntax.html:63-67`），一字不改：
  淺：keyword `oklch(0.47 0.17 305)`；definition 與 function 名 `oklch(0.47 0.15 255)`；string `oklch(0.47 0.12 155)`；number、bool、null `oklch(0.49 0.12 60)`；comment `var(--sd-muted-ink)` 斜體；行號欄字色 `var(--sd-muted-ink)`。
  深：keyword `oklch(0.76 0.13 310)`；definition 與 function 名 `oklch(0.76 0.11 250)`；string `oklch(0.79 0.11 145)`；number、bool、null `oklch(0.82 0.1 75)`；comment `var(--muted-foreground)` 斜體；一般字 `oklch(0.93 0 0)`。
  變數、屬性、屬性定義、運算子在 A 裡沿用一般字色（`--t-v`、`--t-p`、`--t-pd`、`--t-o` 沒給）。
  改的行：`.fv-add` `color-mix(in oklab, var(--sd-ok) 16%, transparent)`、`.fv-del` `color-mix(in oklab, var(--destructive) 16%, transparent)`（`mockup-syntax.html:52-55`）。
- 不加新依賴：`station-ui/package.json` 不動，`npm install` 不跑。
- 不重建 `assets/station-v2/`：那是 group F 的檔（index `## 共用介面`），F 在 K 之後跑 `npm --prefix station-ui run build`。`station-ui/src/index.css` 只讀；F 之後才改它的 `@import` 行。
- 頁面深淺由 `document.documentElement` 的 `dark` class 決定：`station-ui/src/App.tsx:102` `classList.toggle('dark', theme === 'dark')`，手機 `station-ui/src/components/Mobile.tsx:488` `classList.toggle('dark')`。編輯器要在 class 變時跟著換，不能只在建立時讀一次。
- `FileViewer.tsx` 只經 `src/lazy/editor.tsx` 進延後載入的 `editor.js`（`FileViewer.tsx:2`）；新 import 只能加在 `FileViewer.tsx`，`app.js` 不得靜態 import 它。
- `FileViewer.test.tsx:292` 斷言 `Files.css` 有 `.fv-add {`；`:271-274` 斷言 `pageTheme` 的 `.cm-gutters` 背景、邊框與 `.cm-content` 游標用頁面 token（Task 1 把 `.cm-gutters` 字色那條從 `--muted-foreground` 改成 `--sd-muted-ink`）。
- 縮排 2 格（`station-ui/src/**`）；註解用中文，照檔內既有語氣。
- 實作者只跑自己的測試指令，不跑整套：`npm --prefix station-ui test -- src/components/FileViewer.test.tsx`、`npm --prefix station-ui run check`。
- 沒有 `CLAUDE.md`；commit 訊息照 repo 慣例 `<type>: <中文說明>`，結尾加 `Co-Authored-By` 那行。station-ui-17 由 F 的最後一個 task 拍完深色 diff 截圖後關掉，K 不關。

## Risks

- mockup 的記號欄把 `+` 塗 `--sd-ok`、`−` 塗 `--destructive`；在淺色頁的綠／紅底上我算出來只有 4.43:1 與 3.57:1，低於 4.5 — Task 2 — 記號字色改用 `var(--foreground)`（淺 15.7／14.8:1，深 ≥12:1），顏色只留在底上；第 1 步的對比測試量的就是這個。這是偏離 mockup 原值的地方，已寫進 `2026-11-21-todo-patrol-k-syntax-colour-notes.md`。
- 完成條件要的是 render 截圖，K 不重建 bundle，關 TODO 時截圖還是舊 bundle — Task 2 — K 只驗原始碼與 vitest 對比；截圖由 F 重建後重拍（F 的 files 格；深色那張要不要補拍寫在 notes 第 2 項）。commit 訊息註明 bundle 由 F 重建。
- `@lezer/highlight` 沒列在 `station-ui/package.json`，只是 `@codemirror/language` 的依賴 — Task 1 — 第 3 步先確認 `station-ui/node_modules/@lezer/highlight/package.json` 存在且版本 1.2.5（npm 平鋪，`moduleResolution: bundler` 解得到）；`npm --prefix station-ui run check` 必須 0 錯。若 `check` 報找不到模組，停下回報，不要改 `package.json`。
- jsdom 沒有排版，CodeMirror 可能不畫 gutter 的每格 — Task 2 — 既有測試 `FileViewer.test.tsx:237-244` 在 jsdom 已畫出 `.cm-content` 文字與 `.cm-lineNumbers`；Task 2 第 2 步若 `.fv-sign .fv-s-add` 一直是 null，而 `.cm-line.fv-add` 有出現，代表 gutter 格沒畫，回報這件事，不要把斷言拿掉。
- `const` 在 `@lezer/javascript` 裡是 `t.definitionKeyword`，不是 `t.keyword` — Task 1 — 測試用 `darkSyntax.style([t.definitionKeyword])` 取 class：`HighlightStyle.style` 會沿 tag 的父層找到 `t.keyword` 那條規則，所以拿到的是 keyword 的 class。

## Task 1: 兩套語法色照頁面深淺換（取代 defaultHighlightStyle）

**Files:**
- Modify: `station-ui/src/components/FileViewer.tsx` — 拿掉 `defaultHighlightStyle`；加 `SYNTAX`、`lightSyntax`、`darkSyntax`、`syntaxFor`；`cmEditor` 用 `Compartment` 與 `MutationObserver` 跟著 `html.dark` 換；`pageTheme` 行號欄字色改 `--sd-muted-ink`
- Modify: `station-ui/src/components/Files.css` — 深色頁的一般字色 `oklch(0.93 0 0)`
- Read: `station-ui/src/index.css` — `:root` 與 `.dark` 的色票，測試從這裡讀，不改
- Read: `.fankeel/build/task-20261120T223132/mockup-syntax.html` — opt-a 原值（`:63-67`），不改
- Test: `station-ui/src/components/FileViewer.test.tsx`

**Interfaces:**
- Consumes: none
- Produces: `export type Palette = { keyword: string; name: string; string: string; literal: string; comment: string }`；`export const SYNTAX: Record<'light' | 'dark', Palette>`；`export const lightSyntax: HighlightStyle`、`export const darkSyntax: HighlightStyle`；`export const syntaxFor: (dark: boolean) => Extension`；測試檔頂層的 `rgbOf(s: string): number[]`、`ratio(x: number[], y: number[]): number`、`over(fg: number[], a: number, bg: number[]): number[]`、`tokensOf(sel: ':root' | '.dark'): (name: string) => string`、`darkInk(): string`（Task 2 的測試用）

**Dispatch:** implementer, sonnet — 計畫附全部程式碼，照抄加測試。

1. Write the failing tests. In `station-ui/src/components/FileViewer.test.tsx`, replace lines 2-5:

   ```text
   import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
   import { afterEach, describe, expect, it, vi } from 'vitest';
   import * as files from '@/lib/files';
   import { FileViewer, changedLines, diffDoc, sizeText, type MakeEditor } from './FileViewer';
   ```

   with, in `station-ui/src/components/FileViewer.test.tsx`:

   ```ts
   import { readFileSync } from 'node:fs';
   import { resolve } from 'node:path';
   import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
   import { tags as t } from '@lezer/highlight';
   import { afterEach, describe, expect, it, vi } from 'vitest';
   import * as files from '@/lib/files';
   import { FileViewer, SYNTAX, changedLines, darkSyntax, diffDoc, lightSyntax, sizeText, type MakeEditor } from './FileViewer';
   ```

   In `station-ui/src/components/FileViewer.test.tsx`, right after the `async function editing(c: HTMLElement) { ... }` block (it ends at the `}` before `afterEach`), add:

   ```ts
   // 對比：oklch → sRGB（CSS Color 4 的 OKLab 矩陣，超出色域就夾住），WCAG 2 相對亮度。
   // color-mix(in oklab, X 16%, transparent) 疊在底上，等於在 sRGB 裡 16% 的 X 蓋在底上。
   function rgbOf(s: string): number[] {
     const m = s.match(/^oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)$/);
     if (!m) throw new Error('not an oklch() colour: ' + s);
     const [L, C, H] = m.slice(1).map(Number);
     const a = C * Math.cos((H * Math.PI) / 180), b = C * Math.sin((H * Math.PI) / 180);
     const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, mm = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, ss = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
     const lin = [4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * ss, -1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * ss, -0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * ss];
     return lin.map((v) => { const c = Math.min(1, Math.max(0, v)); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; });
   }
   const lum = (c: number[]) => { const [r, g, b] = c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
   const ratio = (x: number[], y: number[]) => { const [hi, lo] = [lum(x), lum(y)].sort((p, q) => q - p); return (hi + 0.05) / (lo + 0.05); };
   const over = (fg: number[], a: number, bg: number[]) => fg.map((v, i) => a * v + (1 - a) * bg[i]);
   const cssFile = (f: string) => readFileSync(resolve(__dirname, f), 'utf8');
   // index.css 的 :root（淺）或 .dark（深）色票；var(--x) 往下解一層。
   function tokensOf(sel: ':root' | '.dark'): (name: string) => string {
     const css = cssFile('../index.css'), at = css.indexOf('\n' + sel + ' {'), body = css.slice(at, css.indexOf('}', at));
     const get = (n: string): string => {
       const v = body.match(new RegExp('--' + n + ':\\s*([^;]+);'))?.[1].trim();
       if (!v) throw new Error(sel + ' has no --' + n);
       return v.startsWith('var(--') ? get(v.slice(6, -1)) : v;
     };
     return (v) => (v.startsWith('var(--') ? get(v.slice(6, -1)) : get(v));
   }
   const darkInk = () => cssFile('Files.css').match(/\.dark \.fv-code \.cm-content \{ color: (oklch\([^)]+\)); \}/)?.[1] ?? 'missing';
   const realEditor = () => {
     Range.prototype.getClientRects = () => ({ length: 0, item: () => null, [Symbol.iterator]: [][Symbol.iterator] }) as unknown as DOMRectList;
     Range.prototype.getBoundingClientRect = () => new DOMRect();
   };
   ```

   In `station-ui/src/components/FileViewer.test.tsx`, in the `'the real editor paints its gutter and caret from the page tokens, not a fixed light colour'` test, replace line 272:

   ```text
       expect(rule('.cm-gutters')).toMatch(/color:\s*var\(--muted-foreground\)/);
   ```

   with, in `station-ui/src/components/FileViewer.test.tsx` (the mockup's gutter ink; in `.dark` it is `--muted-foreground`):

   ```ts
       expect(rule('.cm-gutters')).toMatch(/[^-]color:\s*var\(--sd-muted-ink\)/);
   ```

   In `station-ui/src/components/FileViewer.test.tsx`, add a new `describe` block after the closing `});` of `describe('FileViewer', ...)` and before `describe('editor.js entry and fv styles', ...)`:

   ```ts
   describe('syntax colours (station-ui-17, mockup-syntax.html opt-a)', () => {
     it.each([['light', ':root'], ['dark', '.dark']] as const)('every %s syntax colour, the text and the line numbers reach 4.5:1 on the page', (theme, sel) => {
       const tok = tokensOf(sel), bg = rgbOf(tok('background')), card = rgbOf(tok('card'));
       const text = theme === 'dark' ? darkInk() : tok('foreground');
       for (const [name, v] of [...Object.entries(SYNTAX[theme]), ['text', text]]) {
         expect(ratio(rgbOf(v.startsWith('var(') ? tok(v) : v), bg), theme + ' ' + name).toBeGreaterThanOrEqual(4.5);
       }
       expect(ratio(rgbOf(tok('sd-muted-ink')), card), theme + ' gutter').toBeGreaterThanOrEqual(4.5);
     });
     it('the two styles carry the mockup colours and FileViewer no longer uses defaultHighlightStyle', () => {
       expect(lightSyntax.module!.getRules()).toContain('oklch(0.47 0.17 305)');
       expect(darkSyntax.module!.getRules()).toContain('oklch(0.76 0.13 310)');
       expect(darkSyntax.module!.getRules()).toContain('italic');
       expect(cssFile('FileViewer.tsx')).not.toMatch(/defaultHighlightStyle/);
       expect(darkInk()).toBe('oklch(0.93 0 0)');
     });
     it('the real editor colours code with the dark style under html.dark and switches when the page theme flips', async () => {
       realEditor();
       const root = document.documentElement;
       root.classList.add('dark');
       try {
         read({ text: 'const x = 1;' });
         const { container } = render(<FileViewer project="pk" path="a.js" mode="content" readOnly />);
         const kw = () => [...container.querySelectorAll('.cm-content span')].find((s) => s.textContent === 'const');
         const dark = darkSyntax.style([t.definitionKeyword])!, light = lightSyntax.style([t.definitionKeyword])!;
         expect(dark).not.toBe(light);
         await waitFor(() => expect(kw()?.className).toBe(dark));
         root.classList.remove('dark');
         await waitFor(() => expect(kw()?.className).toBe(light));
       } finally {
         root.classList.remove('dark');
       }
     });
   });
   ```

   `tok(v)` takes a token name or a `var(--x)` and returns the `oklch(...)` value from `index.css`; palette entries that are already `oklch(...)` go straight to `rgbOf`.

2. Run them and watch them fail:

   ```
   npm --prefix station-ui test -- src/components/FileViewer.test.tsx
   ```

   Expected: the file fails to import — `SYNTAX`, `lightSyntax`, `darkSyntax` are not exported from `./FileViewer` — so every test in it errors.

3. Write the implementation. First confirm the package the styles need is installed (no install, no `package.json` change):

   ```
   node -p "require('F:/ymlab/fankeel/station-ui/node_modules/@lezer/highlight/package.json').version"
   ```

   Expected: `1.2.5`.

   In `station-ui/src/components/FileViewer.tsx`, replace lines 7-9:

   ```text
   import { EditorState } from '@codemirror/state';
   import { Decoration, EditorView, keymap, lineNumbers } from '@codemirror/view';
   import { defaultHighlightStyle, syntaxHighlighting } from '@codemirror/language';
   ```

   with, in `station-ui/src/components/FileViewer.tsx`:

   ```ts
   import { Compartment, EditorState, type Extension } from '@codemirror/state';
   import { Decoration, EditorView, keymap, lineNumbers } from '@codemirror/view';
   import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
   import { tags as t } from '@lezer/highlight';
   ```

   In `station-ui/src/components/FileViewer.tsx`, replace the `pageTheme` block (lines 53-57, from `// CodeMirror 的 base theme 只有淺色` through `});`) with:

   ```ts
   // CodeMirror 的 base theme 只有淺色（行號欄 #f5f5f5、游標黑）：深色頁上是一條白欄。改吃頁面的 token，深淺都跟著 html.dark。
   // 行號字用 --sd-muted-ink：淺色頁的 --muted-foreground 在白底不到 4.5:1；深色頁它就是 --muted-foreground。
   const pageTheme = EditorView.theme({
     '.cm-gutters': { backgroundColor: 'var(--card)', color: 'var(--sd-muted-ink)', borderColor: 'var(--border)' },
     '.cm-content': { caretColor: 'var(--foreground)' },
   });

   // 語法色兩套（mockup .fankeel/build/task-20261120T223132/mockup-syntax.html 的 opt-a，使用者選的）：
   // 淺色取頁面色相的深一階，深色照 oneDark 的分工、頁面的色相；變數、屬性、運算子沿用一般字色。每種字在底色與改的行上都 ≥4.5:1（FileViewer.test.tsx 量）。
   export type Palette = { keyword: string; name: string; string: string; literal: string; comment: string };
   export const SYNTAX: Record<'light' | 'dark', Palette> = {
     light: { keyword: 'oklch(0.47 0.17 305)', name: 'oklch(0.47 0.15 255)', string: 'oklch(0.47 0.12 155)', literal: 'oklch(0.49 0.12 60)', comment: 'var(--sd-muted-ink)' },
     dark: { keyword: 'oklch(0.76 0.13 310)', name: 'oklch(0.76 0.11 250)', string: 'oklch(0.79 0.11 145)', literal: 'oklch(0.82 0.1 75)', comment: 'var(--muted-foreground)' },
   };
   const styleOf = (p: Palette) => HighlightStyle.define([
     { tag: t.keyword, color: p.keyword },
     { tag: [t.definition(t.variableName), t.function(t.variableName)], color: p.name },
     { tag: [t.string, t.special(t.string), t.regexp], color: p.string },
     { tag: [t.number, t.bool, t.null, t.atom], color: p.literal },
     { tag: t.comment, color: p.comment, fontStyle: 'italic' },
     // markdown：只用字形，不另配顏色。
     { tag: t.heading, fontWeight: 'bold' },
     { tag: t.strong, fontWeight: 'bold' },
     { tag: t.emphasis, fontStyle: 'italic' },
     { tag: t.strikethrough, textDecoration: 'line-through' },
     { tag: t.link, textDecoration: 'underline' },
   ]);
   export const lightSyntax = styleOf(SYNTAX.light);
   export const darkSyntax = styleOf(SYNTAX.dark);
   export const syntaxFor = (dark: boolean): Extension => syntaxHighlighting(dark ? darkSyntax : lightSyntax);
   const pageDark = () => document.documentElement.classList.contains('dark');
   ```

   In `station-ui/src/components/FileViewer.tsx`, in `cmEditor`, replace line 64:

   ```text
     const marks = o.marks;
   ```

   with, in `station-ui/src/components/FileViewer.tsx`:

   ```ts
     const marks = o.marks;
     // 頁面切深淺（App.tsx 的 theme、手機的切換鈕）只改 html 的 class：看著它換語法色那一套。
     const hl = new Compartment();
   ```

   In `station-ui/src/components/FileViewer.tsx`, replace line 71:

   ```text
           syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
   ```

   with, in `station-ui/src/components/FileViewer.tsx`:

   ```ts
           hl.of(syntaxFor(pageDark())),
   ```

   In `station-ui/src/components/FileViewer.tsx`, replace lines 85-86:

   ```text
     // doc.toString() 永遠用 \n 接行；sliceDoc() 才照 lineSeparator。
     return { text: () => view.state.sliceDoc(), destroy: () => view.destroy() };
   ```

   with, in `station-ui/src/components/FileViewer.tsx`:

   ```ts
     const watch = new MutationObserver(() => view.dispatch({ effects: hl.reconfigure(syntaxFor(pageDark())) }));
     watch.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
     // doc.toString() 永遠用 \n 接行；sliceDoc() 才照 lineSeparator。
     return { text: () => view.state.sliceDoc(), destroy: () => { watch.disconnect(); view.destroy(); } };
   ```

   In `station-ui/src/components/Files.css`, right after line 20 (`.fv-code .cm-editor.cm-focused { outline: 2px solid var(--ring); }`), add:

   ```css
   /* 深色頁的程式碼字比 --foreground 暗一階（mockup-syntax.html opt-a），少一點刺眼，對底仍 16:1。 */
   .dark .fv-code .cm-content { color: oklch(0.93 0 0); }
   ```

4. Run them and watch them pass, then type-check:

   ```
   npm --prefix station-ui test -- src/components/FileViewer.test.tsx
   npm --prefix station-ui run check
   ```

   Expected: every test passes, including the three in `syntax colours (station-ui-17, mockup-syntax.html opt-a)` and the updated gutter test; `check` exits 0.

5. Commit:

   ```
   git add station-ui/src/components/FileViewer.tsx station-ui/src/components/FileViewer.test.tsx station-ui/src/components/Files.css
   git commit -m "fix: 檔案頁語法色照頁面色票配深淺兩套，跟著頁面深淺換（bundle 由 F 重建）"
   ```

## Task 2: 改的行用綠底，加 + 與 − 記號欄

**Files:**
- Modify: `station-ui/src/components/FileViewer.tsx` — 加 `Sign` 記號與 `signs(marks)` gutter，diff 時接在行號後面
- Modify: `station-ui/src/components/Files.css` — `.fv-add` 改 `--sd-ok` 16%、`.fv-del` 改 16%，加 `.fv-sign`、`.fv-s-add`、`.fv-s-del`
- Read: `station-ui/src/index.css` — 色票，測試從這裡讀，不改
- Test: `station-ui/src/components/FileViewer.test.tsx`

**Interfaces:**
- Consumes: `SYNTAX: Record<'light' | 'dark', Palette>` from Task 1；測試檔頂層的 `rgbOf`、`ratio`、`over`、`tokensOf`、`darkInk`、`cssFile`、`realEditor`（Task 1 加的）
- Produces: gutter class `fv-sign`；改的行的記號格 class `fv-s-add`（字 `+`）、`fv-s-del`（字 `−`，U+2212）

**Dispatch:** implementer, sonnet — 計畫附全部程式碼，照抄加測試。

1. Write the failing tests. In `station-ui/src/components/FileViewer.test.tsx`, inside `describe('syntax colours (station-ui-17, mockup-syntax.html opt-a)', ...)`, after its last `it(...)`, add:

   ```ts
     it.each([['light', ':root'], ['dark', '.dark']] as const)('on %s changed rows every syntax colour and the text keep 4.5:1, and the + − marks on theirs', (theme, sel) => {
       const tok = tokensOf(sel), bg = rgbOf(tok('background')), card = rgbOf(tok('card'));
       const ok = rgbOf(tok('sd-ok')), bad = rgbOf(tok('destructive'));
       const rows = { add: over(ok, 0.16, bg), del: over(bad, 0.16, bg) };
       const text = theme === 'dark' ? darkInk() : tok('foreground');
       for (const [name, v] of [...Object.entries(SYNTAX[theme]), ['text', text]]) {
         for (const [row, under] of Object.entries(rows)) expect(ratio(rgbOf(v.startsWith('var(') ? tok(v) : v), under), theme + ' ' + name + ' on ' + row).toBeGreaterThanOrEqual(4.5);
       }
       const mark = rgbOf(tok('foreground'));
       expect(ratio(mark, over(ok, 0.16, card)), theme + ' +').toBeGreaterThanOrEqual(4.5);
       expect(ratio(mark, over(bad, 0.16, card)), theme + ' −').toBeGreaterThanOrEqual(4.5);
     });
     it('Files.css paints changed rows green from --sd-ok, not the grey --chart-2, and the marks in the page ink', () => {
       const css = cssFile('Files.css');
       expect(css).toContain('.fv-add { background: color-mix(in oklab, var(--sd-ok) 16%, transparent); }');
       expect(css).toContain('.fv-del { background: color-mix(in oklab, var(--destructive) 16%, transparent); }');
       expect(css).not.toMatch(/--chart-2/);
       expect(css).toMatch(/\.fv-s-add \{[^}]*color: var\(--foreground\)/);
       expect(css).toMatch(/\.fv-s-del \{[^}]*color: var\(--foreground\)/);
     });
     it('the real editor marks changed rows with + and − in their own gutter, not by colour alone', async () => {
       realEditor();
       vi.mocked(files.fetchDiff).mockResolvedValue({ ok: true, data: { path: 'a.js', hunks: [{ oldStart: 1, newStart: 1, lines: [' a', '-b', '+B'] }] } });
       const { container } = render(<FileViewer project="pk" path="a.js" mode="diff" />);
       await waitFor(() => expect(container.querySelector('.fv-sign .fv-s-add')).not.toBeNull());
       expect(container.querySelector('.fv-sign .fv-s-add')!.textContent).toBe('+');
       expect(container.querySelector('.fv-sign .fv-s-del')!.textContent).toBe('−');
       expect(container.querySelectorAll('.fv-sign .fv-s-add, .fv-sign .fv-s-del')).toHaveLength(2);
       expect(container.querySelectorAll('.cm-line.fv-add')).toHaveLength(1);
       expect(container.querySelectorAll('.cm-line.fv-del')).toHaveLength(1);
     });
     it('content mode has no sign gutter', async () => {
       realEditor();
       read({ text: 'x' });
       const { container } = render(<FileViewer project="pk" path="a.js" mode="content" readOnly />);
       await waitFor(() => expect(container.querySelector('.cm-lineNumbers')).not.toBeNull());
       expect(container.querySelector('.fv-sign')).toBeNull();
     });
   ```

2. Run them and watch them fail:

   ```
   npm --prefix station-ui test -- src/components/FileViewer.test.tsx
   ```

   Expected: the `Files.css paints changed rows green` test fails on the `.fv-add` line (still `--chart-2` 18%), and `the real editor marks changed rows` times out waiting for `.fv-sign .fv-s-add`. The contrast `it.each` passes already — it measures the palette from Task 1 and the backgrounds this task writes; it stays as the guard.

3. Write the implementation. In `station-ui/src/components/FileViewer.tsx`, replace the import lines 7-8 as left by Task 1:

   ```text
   import { Compartment, EditorState, type Extension } from '@codemirror/state';
   import { Decoration, EditorView, keymap, lineNumbers } from '@codemirror/view';
   ```

   with, in `station-ui/src/components/FileViewer.tsx`:

   ```ts
   import { Compartment, EditorState, RangeSet, type Extension } from '@codemirror/state';
   import { Decoration, EditorView, GutterMarker, gutter, keymap, lineNumbers } from '@codemirror/view';
   ```

   In `station-ui/src/components/FileViewer.tsx`, right after the line `const pageDark = () => document.documentElement.classList.contains('dark');` (added by Task 1), add:

   ```ts

   // diff 改的行在行號右邊多一欄 + 與 −：改了哪行不只靠底色（mockup-syntax.html 的記號欄）。記號字用頁面字色，綠／紅只在底上。
   class Sign extends GutterMarker {
     readonly cls: 'add' | 'del';
     constructor(cls: 'add' | 'del') { super(); this.cls = cls; this.elementClass = 'fv-s-' + cls; }
     eq(o: GutterMarker) { return o instanceof Sign && o.cls === this.cls; }
     toDOM() { return document.createTextNode(this.cls === 'add' ? '+' : '\u2212'); }
   }
   const ADD = new Sign('add'), DEL = new Sign('del');
   const signs = (marks: Mark[]): Extension => gutter({
     class: 'fv-sign',
     markers: (v) => RangeSet.of(marks.flatMap((m, i) => ((m.cls === 'add' || m.cls === 'del') && i < v.state.doc.lines ? [(m.cls === 'add' ? ADD : DEL).range(v.state.doc.line(i + 1).from)] : []))),
     initialSpacer: () => ADD,
   });
   ```

   In `station-ui/src/components/FileViewer.tsx`, in `cmEditor`'s extensions, replace the line:

   ```text
           pageTheme, lineNumbers(marks ? { formatNumber: (n) => marks[n - 1]?.label ?? '' } : {}),
   ```

   with, in `station-ui/src/components/FileViewer.tsx`:

   ```ts
           pageTheme, lineNumbers(marks ? { formatNumber: (n) => marks[n - 1]?.label ?? '' } : {}), marks ? signs(marks) : [],
   ```

   In `station-ui/src/components/Files.css`, replace lines 21-23 (before Task 1's insertion they were 21-23; after it they follow the `.dark .fv-code .cm-content` line):

   ```text
   /* 這三個由 FileViewer 的 diff 行裝飾以 'fv-' + cls 拼出來。 */
   .fv-add { background: color-mix(in oklab, var(--chart-2, #16a34a) 18%, transparent); }
   .fv-del { background: color-mix(in oklab, var(--destructive) 18%, transparent); }
   ```

   with, in `station-ui/src/components/Files.css`:

   ```css
   /* 這三個由 FileViewer 的 diff 行裝飾以 'fv-' + cls 拼出來。綠底照 --sd-ok（mockup-syntax.html opt-a）；--chart-2 是灰的。 */
   .fv-add { background: color-mix(in oklab, var(--sd-ok) 16%, transparent); }
   .fv-del { background: color-mix(in oklab, var(--destructive) 16%, transparent); }
   /* 記號欄（FileViewer 的 signs gutter）：+ 與 − 用頁面字色，--sd-ok／--destructive 的字在淺色綠紅底上不到 4.5:1。 */
   .fv-sign .cm-gutterElement { min-inline-size: 1.6ch; padding-inline: 2px; text-align: center; font-weight: 700; }
   .fv-s-add { background: color-mix(in oklab, var(--sd-ok) 16%, transparent); color: var(--foreground); }
   .fv-s-del { background: color-mix(in oklab, var(--destructive) 16%, transparent); color: var(--foreground); }
   ```

   leaving `.fv-hunk` after it unchanged.

4. Run them and watch them pass, then type-check and confirm the source no longer names the grey token:

   ```
   npm --prefix station-ui test -- src/components/FileViewer.test.tsx
   npm --prefix station-ui run check
   rg -n "defaultHighlightStyle|chart-2" station-ui/src/components/FileViewer.tsx station-ui/src/components/Files.css
   ```

   Expected: every test passes; `check` exits 0; `rg` prints nothing.

5. Commit. Do not close station-ui-17 here: its acceptance is a screenshot, and F takes it after rebuilding the bundle, so F's last task closes it.

   ```
   git add station-ui/src/components/FileViewer.tsx station-ui/src/components/FileViewer.test.tsx station-ui/src/components/Files.css
   git commit -m "fix: 檔案頁改的行用 --sd-ok 綠底，加 + − 記號欄（bundle 由 F 重建）"
   ```

## Coverage

| promise | task |
|---|---|
| station-ui-17 檔案頁語法色｜深色看不清 — station-ui/src/components/FileViewer.tsx:71 只用淺色的 defaultHighlightStyle — needs the user | Task 1（使用者答覆：mockup 方案 A，兩套 HighlightStyle 照 html.dark 換）、Task 2（改的行綠底與 `+`／`−` 記號欄，截圖與關 TODO 由 F 重建 bundle 後做） |
