---
status: design-intent
---

# TODO 全表盤點 — D UI 小修 Implementation Plan

**Goal:** 三條 station-ui 小改做完：Button 每個 size 的可點區達 44×44、Docs 搜尋框 `#dk-q` 有 focus-visible 焦點環、Spend 最貴 5 個的連結帶 title、`css-dead.js station-ui/src` 回報 0 dead。
**Architecture:** Button 不改看得到的高度（桌面 1440×900 整頁不捲的版面靠它），改在 `::before` 放一塊置中、至少 44×44 的透明點擊區；Docs 的焦點環照現有 `.dk-box` 那一圈，改成跟著 `input:focus-visible` 走；Spend 只在 `<a>` 加 `title`；死 class 照 `css-dead.js` 當下的輸出逐條刪，刪完用同一支 `scan()` 在 vitest 裡斷言。
**Tech Stack:** React 19.3.1、Tailwind 4.3.5（`before:` variant 自帶 `content: var(--tw-content)`）、class-variance-authority 0.7.1、vitest 5.1.0 + jsdom 31.0.0、@testing-library/react 16.3.3、TypeScript 7.0.2（`npm --prefix station-ui run check` = `tsc --noEmit`）。
**Spec:** [../records/task-20261118T155556/design.md](../records/task-20261118T155556/design.md) — 本組的條目是 `docs/90-agent/todo/station-ui-1.md`、`docs/90-agent/todo/station-ui-2.md`、`docs/90-agent/todo/css-1.md`。
**Planned at:** 13ff4537a

## Global Constraints

- 不加依賴：`station-ui/package.json` 的 devDependencies 全部釘死版本，本組一個都不動。
- vitest 只收 `src/**/*.test.{ts,tsx}`（`station-ui/vite.config.ts:64`）；vitest 把 `.css` import 清空，所以樣式從磁碟讀（`station-ui/src/components/Docs.test.tsx:8-9` 的寫法）。
- 間距只用 4/8/16（`station-ui/src/components/Docs.css:1`、`station-ui/src/components/ui/button.tsx:8`）；Settings.css 允許 4/8/16/24/32/48（`station-ui/src/components/Settings.css:2`）；顏色只用 token。
- Docs.css 的焦點環是 `outline: 3px solid color-mix(in oklab, var(--ring) 50%, transparent)`，測試用 `/outline:\s*3px solid/` 斷言（`station-ui/src/components/Docs.test.tsx:198`、`:305`）；coarse 指標 44px 由 `@media (pointer: coarse), (max-width: 640px)` 那段給（`station-ui/src/components/Docs.css:100-101`），`Docs.test.tsx:200` 斷言 `.dk-box` 在那段裡——本組不動那段。
- Button 現有 class 有測試釘著：`pointer-coarse:h-11`（`station-ui/src/components/SessionTabs.test.tsx:104`）、`focus-visible:ring-[3px]`（`Docs.test.tsx:309`）、`(pointer-coarse:)?(size|min-h)-(11|16)`（`station-ui/src/components/MobileMedia.test.tsx:347`）——只加 class，不刪不改既有的。
- `css-dead.js` 把 `.ts/.tsx/.js` 裡出現的任何 token 都算引用（`scripts/css-dead.js:112-121`）；刪掉的 class 名不要寫進任何測試或程式碼，否則下次有人加回規則時它不會被報。
- station-ui 縮排 2 格，註解寫繁體中文、說為什麼；檔頭第一行註解是路徑與用途（現有每個 `.css`/`.tsx` 都這樣）。
- 實作者只跑自己的測試檔：`npm --prefix station-ui test -- <path>`，加 `npm --prefix station-ui run check`；全套由 build 的主控跑。
- `assets/station-v2/` 是 committed 的 build 產物（`.fankeel/map.md:88`），不在本組 owns；`npm --prefix station-ui run build` 由落地的那一方跑，本組不提交那三個檔。

## Risks

- `relative` 加到 Button 的基底，呼叫端若自己傳 `absolute`/`fixed`/`sticky`，`cn`（`cn` 套件 0.5.2，`station-ui/src/lib/utils.ts`）不一定會合併衝突的 class — Task 1 — 第 1 步先 grep 所有 `<Button` 與 `buttonVariants(` 的 className 有沒有這三個字，有輸出就停下回報那幾行，沒有就照做。
- 置中的 `::before` 會蓋到相鄰按鈕：後面的兄弟畫在上面，間距小於擴出量時點到的是鄰居 — Task 1 — 擴出量只到 44px 為止（36px 的 icon 每邊 4px，等於最小的 `gap-1`），不往外多給；第 1 步順便 grep `gap-0`/`gap-px` 包住 Button 的地方。
- 派題時說 group C 會先刪 `Weekly.tsx`，但 `station-ui/src/components/Docs.tsx:11` import 了 `WeeklyPane, rangeText, useWeekly, weeklyHref, weeklyUntil`，刪了 Docs 就壞，而 Docs.tsx 歸本組 — Task 3 — 第 1 步先確認 `station-ui/src/components/Weekly.tsx` 還在；不在就停下回報，不自己改 Docs.tsx（見 notes）。
- survey 寫「只剩 4 個 dead」，在 13ff4537a 重跑是 13 個（Docs.css 2、Settings.css 8、Weekly.css 2、index.css 1） — Task 1、Task 3 — 兩個 task 的第 1 步都重跑 `node scripts/css-dead.js station-ui/src`，刪的是那時的輸出落在自己檔案裡的那幾條；比本計畫多出的 class 也照刪，少的就跳過那一行改動。

## Task 1: Button 的 44×44 點擊區、Docs 搜尋框焦點環與 Docs.css 的死 class

**Files:**
- Modify: `station-ui/src/components/ui/button.tsx` — `buttonVariants` 的基底加置中的 `::before` 點擊區
- Modify: `station-ui/src/components/Docs.css` — `.dk-box:focus-within` 改成 `.dk-box:has(input:focus-visible)`；刪 `.dk-left`、`.dk-head` 兩個選擇器
- Read: `station-ui/src/components/Docs.tsx` — `#dk-q` 在 `.dk-box` 裡（:414-416），不改
- Read: `scripts/css-dead.js` — `scan(dirs)` 回 `{ dead: { file, line, name }[] }`（:109-127）
- Read: `station-ui/src/lib/utils.ts` — `cn` 從 `cn` 套件轉出口
- Test: `station-ui/src/components/ui/button.test.tsx`
- Test: `station-ui/src/components/Docs.test.tsx`

**Interfaces:**
- Consumes: `scan(dirs: string[]): { dead: { file: string; line: number; name: string }[] }`（`scripts/css-dead.js`）
- Produces: none

**Flows:** none — design.md 沒有 flow 表；畫面上看得到的只有搜尋框的焦點環。

**Dispatch:** implementer, sonnet — 計畫帶著程式碼；照抄加測試。

1. 重跑死 class 與 Button 呼叫端的檢查：

```sh
cd F:/ymlab/fankeel
node scripts/css-dead.js station-ui/src | grep Docs.css
grep -rnE "<Button[^>]*className=\"[^\"]*\b(absolute|fixed|sticky)\b" station-ui/src --include=*.tsx
grep -rnE "buttonVariants\([^)]*\b(absolute|fixed|sticky)\b" station-ui/src --include=*.tsx
```

`dead` 行只該有 `.dk-left`、`.dk-head`（`maybe` 的四個 dk-sb-current、dk-sb-planned、is-warn、is-over 保留）。後兩條 grep 預期沒有輸出；有輸出就停下回報那幾行。

2. Write the failing test。新檔 `station-ui/src/components/ui/button.test.tsx`：

In `station-ui/src/components/ui/button.test.tsx`, the whole file:

```tsx
// station-ui/src/components/ui/button.test.tsx — Button 每個 size 都有至少 44×44 的點擊區（todo station-ui-1）。
// 看得到的高度不變（h-9／h-8／h-10／size-9），點擊區是置中的 ::before，所以桌面版面不被撐高。
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Button } from './button';

afterEach(cleanup);

const HIT = ['relative', 'before:absolute', 'before:top-1/2', 'before:left-1/2', 'before:size-full', 'before:min-h-11', 'before:min-w-11', 'before:-translate-x-1/2', 'before:-translate-y-1/2'];
const SEEN = { default: 'h-9', sm: 'h-8', lg: 'h-10', icon: 'size-9' } as const;
const cls = (size: keyof typeof SEEN) => render(<Button size={size}>x</Button>).container.querySelector('button')!.className.split(' ');

describe('Button', () => {
  it.each(Object.keys(SEEN) as (keyof typeof SEEN)[])('size %s has a 44x44 hit area and keeps its visible size', (size) => {
    const c = cls(size);
    expect(c).toEqual(expect.arrayContaining(HIT));
    expect(c).toContain(SEEN[size]);
  });
  it('keeps the coarse 44px and the focus ring', () => {
    expect(cls('sm')).toEqual(expect.arrayContaining(['pointer-coarse:h-11', 'focus-visible:ring-[3px]', 'focus-visible:ring-ring/50']));
    expect(cls('icon')).toContain('pointer-coarse:size-11');
  });
  it('asChild puts the hit area on the child', () => {
    const a = render(<Button asChild size="sm"><a href="#/x">x</a></Button>).container.querySelector('a')!;
    expect(a.className.split(' ')).toEqual(expect.arrayContaining(HIT));
  });
});
```

In `station-ui/src/components/Docs.test.tsx`, add to the imports at the top (beside `import { resolve } from 'node:path';`):

```tsx
import { createRequire } from 'node:module';
```

In `station-ui/src/components/Docs.test.tsx`, after the `const css = readFileSync(...)` line, add:

```tsx
// css-dead.js 的 scan()：與 audit 跑的是同一支，只看 Docs.css 的那幾條。
const { scan } = createRequire(import.meta.url)('../../../scripts/css-dead.js') as { scan: (dirs: string[]) => { dead: { file: string; line: number; name: string }[] } };
```

In `station-ui/src/components/Docs.test.tsx`, inside `describe('Docs', ...)`, right after the test `'Docs.css gives the Prose chips, textarea and settings link their focus rings and 44px coarse targets'`, add:

```tsx
  it('the search box draws its ring when #dk-q has keyboard focus, and Docs.css has no dead class', () => {
    serve();
    draw();
    const rules = (sel: string) => css.split('}').filter((r) => r.split('{')[0].split(',').some((x) => x.trim() === sel)).join('}');
    expect(rules('.dk-box:has(input:focus-visible)')).toMatch(/outline:\s*3px solid/);
    expect(document.querySelector('#dk-q')?.parentElement?.className).toBe('dk-box');
    expect(scan([resolve(__dirname, '..')]).dead.filter((d) => /Docs\.css$/.test(d.file))).toEqual([]);
  });
```

（`'../../../scripts/css-dead.js'` 從 `station-ui/src/components/` 往上三層是 repo 根；`resolve(__dirname, '..')` 是 `station-ui/src`，與 `css-dead.js station-ui/src` 同一個範圍。）

3. Run it and watch it fail：

```sh
cd F:/ymlab/fankeel
npm --prefix station-ui test -- src/components/ui/button.test.tsx src/components/Docs.test.tsx
```

預期：button.test.tsx 的三條都紅（沒有 `before:min-h-11`）；Docs 新的那條紅在 `.dk-box:has(input:focus-visible)` 找不到規則。

4. Write the minimal implementation。

In `station-ui/src/components/ui/button.tsx`, replace the comment block above `const buttonVariants` (lines 7-9) with:

```tsx
// shadcn 的 button，改四處（station v2 規則模組審查）：按壓回應 150ms 並帶 active 位移；每個 size
// 自己帶 coarse pointer 的 44px，不靠後面的選擇器去蓋；間距只用 4/8/16（不用 12px 與 6px）。
// 細指標下看得到的高度不變（桌面 1440×900 整頁不捲靠它），可點區是置中的 ::before，至少 44×44
// （todo station-ui-1）；只擴到 44 為止，36px 的 icon 每邊 4px，等於最小的 gap-1，不蓋到鄰居。
// aria-busy 有自己的樣子；disabled 的原因由呼叫的地方寫在按鈕文字上。
```

In `station-ui/src/components/ui/button.tsx`, in the base string of `buttonVariants`, replace the opening `"inline-flex shrink-0 items-center` with:

```tsx
  "relative before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-11 before:min-w-11 before:-translate-x-1/2 before:-translate-y-1/2 inline-flex shrink-0 items-center
```

（只換開頭這一段，字串其餘部分一字不改，結尾仍是 `[&_svg:not([class*='size-'])]:size-4",`。）

In `station-ui/src/components/Docs.css`, replace line 2:

```css
.dk, .dk-panel, .dk-findings, .dk-field, .dk-find { display: flex; flex-direction: column; gap: 8px; min-inline-size: 0; }
```

In `station-ui/src/components/Docs.css`, replace line 4:

```css
.dk-h-top, .dk-count { display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; justify-content: space-between; }
```

In `station-ui/src/components/Docs.css`, replace lines 8-9 (the focus-ring rule):

```css
/* 搜尋框的環畫在外框 .dk-box 上（input 自己 outline: none）：跟著 input 的 :focus-visible 走（todo station-ui-1）。 */
.dk-box:has(input:focus-visible), .dk-tab:focus-visible, .dk-row:focus-visible, .dk-n:focus-visible, .dk-p:focus-visible, .dk-select:focus-visible,
.dk-chip:focus-visible, .dk-ta:focus-visible, .dk-prose-foot a:focus-visible, .dk-rd-body:focus-visible, .dk-style:focus-visible { outline: 3px solid color-mix(in oklab, var(--ring) 50%, transparent); }
```

5. Run it and watch it pass：

```sh
cd F:/ymlab/fankeel
npm --prefix station-ui test -- src/components/ui/button.test.tsx src/components/Docs.test.tsx src/components/SessionTabs.test.tsx src/components/MobileMedia.test.tsx
npm --prefix station-ui run check
node scripts/css-dead.js station-ui/src | grep Docs.css
```

最後一條只剩四行 `maybe`，沒有 `dead`。

6. Commit：

```sh
cd F:/ymlab/fankeel
git add station-ui/src/components/ui/button.tsx station-ui/src/components/ui/button.test.tsx station-ui/src/components/Docs.css station-ui/src/components/Docs.test.tsx
git commit -m "fix(station-ui): Button 44x44 hit area, #dk-q focus ring, Docs.css dead classes"
```

## Task 2: Spend 最貴 5 個的連結帶 title

**Files:**
- Modify: `station-ui/src/components/Spend.tsx` — `TopList` 的 `<a>`（:223）加 `title`
- Read: `station-ui/src/lib/spend.ts` — `Top` 的形狀 `{ key, name, project, id, usd, n, accs }`（:22），`topOf`（:171）
- Test: `station-ui/src/components/Spend.test.tsx`

**Interfaces:**
- Consumes: none
- Produces: none

**Flows:** none — design.md 沒有 flow 表；畫面只多一個滑過的提示。

**Dispatch:** implementer, sonnet — 計畫帶著程式碼；照抄加測試。

1. Write the failing test。

In `station-ui/src/components/Spend.test.tsx`, inside `describe('Spend', ...)`, right after the test `'the top list goes by task or by session, a session opening its conversation'`, add:

```tsx
  it('every top-list link carries a title naming the whole name and where it goes', () => {
    const { container } = draw();
    const titles = (action: string) => [...container.querySelectorAll(`[data-block="spend-top"] [data-action="${action}"]`)].map((a) => a.getAttribute('title') ?? '');
    const task = titles('open-task');
    expect(task.length).toBeGreaterThan(0);
    expect(task.every((t) => /^.+ — 開這個 task 的 session 列表$/.test(t))).toBe(true);
    expect(task[0]).toBe('甲任務 — 開這個 task 的 session 列表');
    fireEvent.click(container.querySelector('[data-topby="session"]')!);
    const talk = titles('open-talk');
    expect(talk.length).toBeGreaterThan(0);
    expect(talk.every((t) => /^.+ — 開 session [\w-]{1,8} 的對話$/.test(t))).toBe(true);
    expect(talk[0]).toBe('甲任務 — 開 session aaaaaaaa 的對話');
  });
```

2. Run it and watch it fail：

```sh
cd F:/ymlab/fankeel
npm --prefix station-ui test -- src/components/Spend.test.tsx
```

預期：新的那條紅在 `task.every(...)`（title 是 `''`）。

3. Write the minimal implementation。

In `station-ui/src/components/Spend.tsx`, in `TopList`, replace the `<a ...>{x.name}</a>` line (:223) with:

```tsx
            <a href={by === 'task' ? hrefOf('sessions') + '?task=' + encodeURIComponent(x.name) : hrefOf('session', x.id, 'talk')} data-action={by === 'task' ? 'open-task' : 'open-talk'} dir="auto"
              title={by === 'task' ? `${x.name || '沒有名字的 task'} — 開這個 task 的 session 列表` : `${x.name || x.id.slice(0, 8)} — 開 session ${x.id.slice(0, 8)} 的對話`}>{x.name}</a>
```

（名字被 `.sp-name` 截斷或兩列同名時，滑過看得到全名與去向；todo station-ui-2。）

4. Run it and watch it pass：

```sh
cd F:/ymlab/fankeel
npm --prefix station-ui test -- src/components/Spend.test.tsx
npm --prefix station-ui run check
```

5. Commit：

```sh
cd F:/ymlab/fankeel
git add station-ui/src/components/Spend.tsx station-ui/src/components/Spend.test.tsx
git commit -m "fix(station-ui): Spend top-list links carry a title"
```

## Task 3: Settings.css、Weekly.css、index.css 的死 class

**Files:**
- Modify: `station-ui/src/components/Settings.css` — 刪 st-head、st-sec-title、st-h2、st-legend-h、st-jump、st-sec-head、st-badge-bad、st-steps 的選擇器
- Modify: `station-ui/src/components/Weekly.css` — 刪 :23-24 的 `.sd-wk-sec`、`.sd-wk-sec-h`
- Modify: `station-ui/src/index.css` — 刪 :148、:149、:151 三條 `.sd-step-mark` 規則
- Read: `scripts/css-dead.js` — `scan(dirs)`（:109-127）
- Read: `station-ui/src/components/Weekly.tsx` — 確認還在（Docs.tsx:11 import 它），不改
- Test: `station-ui/src/components/ui/css-dead.test.ts`

**Interfaces:**
- Consumes: `scan(dirs: string[]): { dead: { file: string; line: number; name: string }[] }`（`scripts/css-dead.js`）
- Produces: none

**Flows:** none — 刪的規則沒有元素套用，畫面不變。

**Dispatch:** implementer, sonnet — 計畫帶著每一行改動；照抄加測試。

1. 重跑檢查，確認前提：

```sh
cd F:/ymlab/fankeel
ls station-ui/src/components/Weekly.tsx
node scripts/css-dead.js station-ui/src | grep -E "Settings\.css|Weekly\.css|index\.css"
```

`Weekly.tsx` 不在就停下回報（Docs.tsx 會壞，見 Risks）。`dead` 行在 13ff4537a 是：Settings.css 的 st-head、st-sec-title（:4）、st-h2（:21）、st-legend-h（:23）、st-jump、st-sec-head（:32）、st-badge-bad（:46）、st-steps（:61）；Weekly.css 的 sd-wk-sec（:23）、sd-wk-sec-h（:24）；index.css 的 sd-step-mark（:148）。輸出多出的照同樣方式刪，少的就跳過下面對應那一行。

2. Write the failing test。新檔 `station-ui/src/components/ui/css-dead.test.ts`：

In `station-ui/src/components/ui/css-dead.test.ts`, the whole file:

```ts
// station-ui/src/components/ui/css-dead.test.ts — Settings.css、Weekly.css、index.css 沒有死 class（todo css-1）。
// 用 audit 跑的同一支 scripts/css-dead.js 的 scan()，範圍與 `node scripts/css-dead.js station-ui/src` 相同。
// Docs.css 那份由 Docs.test.tsx 斷言；全部 0 dead 是整組的完成條件，由 build 收尾時跑 CLI。
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

type Dead = { file: string; line: number; name: string };
const { scan } = createRequire(import.meta.url)('../../../../scripts/css-dead.js') as { scan: (dirs: string[]) => { dead: Dead[] } };
const SRC = resolve(__dirname, '../..');

describe('css-dead', () => {
  it.each(['Settings.css', 'Weekly.css', 'index.css'])('%s has no class that nothing names', (sheet) => {
    const dead = scan([SRC]).dead.filter((d) => d.file.replace(/\\/g, '/').endsWith('/' + sheet));
    expect(dead.map((d) => `${d.name}:${d.line}`)).toEqual([]);
  });
});
```

（`'../../../../scripts/css-dead.js'` 從 `station-ui/src/components/ui/` 往上四層是 repo 根；`SRC` 是 `station-ui/src`。）

3. Run it and watch it fail：

```sh
cd F:/ymlab/fankeel
npm --prefix station-ui test -- src/components/ui/css-dead.test.ts
```

預期三條都紅，列出步驟 1 看到的那些 `name:line`。

4. Write the minimal implementation。行號都是改動前的；從檔尾往前改（先 :99、:61、:46、:42，最後 :32-35），或每一處先 grep 引號裡的內容對位置。

In `station-ui/src/components/Settings.css`, replace line 4:

```css
.st-devs, .st-field, .st-peer-form, .st-kv { display: flex; flex-direction: column; gap: 8px; min-inline-size: 0; margin: 0; }
```

In `station-ui/src/components/Settings.css`, replace line 21:

```css
.st-pair-h { margin: 0; font-size: 16px; font-weight: 600; overflow-wrap: anywhere; }
```

In `station-ui/src/components/Settings.css`, replace line 23:

```css
.st-h4, .st-legend, .st-label { margin: 0; padding: 0; font-size: 14px; font-weight: 600; }
```

In `station-ui/src/components/Settings.css`, replace lines 32-35 (the `.st-jump, .st-remote, …` rule, the `.st-chips …` rule, the `.st-sec-head` rule and the `.st-jump a` rule) with these two lines:

```css
.st-remote, .st-pair-meta, .st-pair-foot, .st-dev-gone, .st-chips, .st-custom, .st-peer-row, .st-kv dd { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; margin: 0; min-inline-size: 0; }
.st-chips, .st-custom, .st-peer-row { gap: 8px; }
```

In `station-ui/src/components/Settings.css`, replace line 42 (the focus-visible rule):

```css
.st-switch input:focus-visible, .st-chip:has(input:focus-visible), .st-input:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
```

In `station-ui/src/components/Settings.css`, delete line 46 (`.st-badge-bad { color: var(--destructive); box-shadow: inset 0 0 0 1px currentColor; }`) and replace line 61:

```css
.st-need { margin: 0; padding-inline-start: 24px; line-height: 1.7; max-inline-size: 60ch; }
```

In `station-ui/src/components/Settings.css`, in the `@media (pointer: coarse)` block at line 99, replace that line:

```css
  .st-switch, .st-chip, .st-seg > .st-chip, .st-dev > .st-dev-btn, .st-dev-gone > button { min-block-size: 44px; }
```

In `station-ui/src/components/Weekly.css`, delete lines 23-24 — these two, and nothing else:

```text
.sd-wk-sec { display: flex; flex-direction: column; gap: 16px; min-inline-size: 0; }
.sd-wk-sec-h { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 8px; }
```

In `station-ui/src/index.css`, inside `@layer components`, replace lines 145-151 (the route-rail comment and its six rules) with:

```css
  /* route 軌（mockup-home.html .sd-route）：站與站之間一段線；站點由 Session.css 用上邊框自己畫（Session.css:61-65）。 */
  .sd-step { display: inline-flex; align-items: center; gap: 8px; font-family: var(--font-mono); font-size: 12px; line-height: 24px; color: var(--muted-foreground); }
  .sd-step + .sd-step::before { content: ""; inline-size: 24px; block-size: 1px; background: var(--border); margin-inline: 8px 0; }
  .sd-step[data-at="cur"] { color: var(--foreground); font-weight: 600; }
```

5. Run it and watch it pass：

```sh
cd F:/ymlab/fankeel
npm --prefix station-ui test -- src/components/ui/css-dead.test.ts src/components/Weekly.test.tsx src/components/Session.test.tsx
node scripts/css-dead.js station-ui/src
```

CLI 的 Settings.css、Weekly.css、index.css 不再有 `dead` 行；Task 1 也落地後整行是 `css-dead — 0 dead, 4 maybe, …`。

6. Commit：

```sh
cd F:/ymlab/fankeel
git add station-ui/src/components/Settings.css station-ui/src/components/Weekly.css station-ui/src/index.css station-ui/src/components/ui/css-dead.test.ts
git commit -m "chore(station-ui): drop dead classes from Settings.css, Weekly.css, index.css"
```

## Coverage

| promise | task |
|---|---|
| station-ui-1 要做成：Button 各 size 的可點區達 44×44（或加擴張的點擊區） | Task 1 |
| station-ui-1 要做成：input#dk-q 與其他缺漏元件補 focus-visible ring | Task 1（`#dk-q`；`ui/` 其餘元件都已有 `focus-visible:ring`，見 `ui/input.tsx:10`、`ui/textarea.tsx:9`、`ui/radio-group.tsx:26`） |
| station-ui-1 完成條件：測試斷言 Button 最小尺寸與 input#dk-q 的 focus-visible 樣式 | Task 1 |
| station-ui-2 要做成：該連結加 title，內容為完整名稱與去向（依 by 分 task／session） | Task 2 |
| station-ui-2 完成條件：Spend 的測試斷言 data-action=open-task 與 open-talk 的連結都帶非空 title | Task 2 |
| css-1 要做成：確認 13 個 class 真的沒被引用後刪掉規則；4 個 maybe 保留 | Task 1（Docs.css 2 個）、Task 3（其餘 11 個） |
| css-1 完成條件：node scripts/css-dead.js station-ui/src 回報 0 dead | Task 1 + Task 3，整組收尾時跑 CLI |
