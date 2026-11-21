---
status: design-intent
task: task-20261120T223132
---

# TODO 全表盤點 I：station-ui 死碼收尾 Implementation Plan

**Goal:** D 拿掉舊頁之後，把剩下只有測試在用的 export 與兩份沒人 import 的 CSS 拿掉，TODO 面板的樣式搬到它自己的檔。
**Architecture:** 三個 task：Task 1 把 `TodoPanel.tsx` 畫得到的 `.pp-*` 規則從 `Projects.css` 搬到新的 `TodoPanel.css`，刪 `Projects.css`、`Sessions.css`，`PageTaps.test.ts` 改測 `TodoPanel.css`；Task 2 刪 `Mobile.tsx` 的五個未用 export、把 `lib/sessions.ts` 縮到還有人 import 的名字；Task 3 刪 `lib/spend.ts` 的四個。Task 2、3 各自把 `station.md` 自己那段位移的行號改掉。不重建 `assets/station-v2/`：F 組重建並證明 app.js 變小之後由 F 關 station-ui-19。
**Tech Stack:** station-ui：React 19.3.1、TypeScript 7.0.2（`tsc --noEmit`）、vitest 5.1.0（jsdom）、vite 8.3.8（`station-ui/package.json:11-43`）。
**Spec:** [survey.md](../records/task-20261120T223132/survey.md)
**Planned at:** 3dfa3bc99

## Global Constraints

- 不加任何依賴；`station-ui/package.json` 的 devDependencies 都釘死版本（`station-ui/package.json:11-43`）。
- 不重建 `assets/station-v2/`：那是 F 組的事（index `## 共用介面` 的 `assets/station-v2/` 列）。
- 型別檢查：`npm --prefix station-ui run check`（`tsc --noEmit`，`station-ui/package.json:8`）。測試：`npm --prefix station-ui test -- <檔>`（`vitest run`，`station-ui/package.json:9`）；派出去的實作者只跑自己 task 的測試檔，不跑整套。
- `station-ui/tsconfig.json` 是 `strict`、`isolatedModules`、`noEmit`，沒有 `declaration`、沒有 `noUnusedLocals`：匯出的型別可以引用沒匯出的型別。
- vitest 把每個 `.css` import 變成空的，所以測 CSS 要從磁碟讀（`station-ui/src/components/PageTaps.test.ts:7`）。
- 點擊區門檻：44px、相鄰 8px（`lib/probes/a11y.js:11-12` 的 TAP、GAP；todo station-ui-8）。
- 每個 station-ui 原始檔第一行是 `// station-ui/src/<路徑> — <用途>` 的中文註解（CSS 是 `/* … */`）；畫面字與註解都是繁體中文。
- 「未用 export」照 station-ui-19 的意思：只有自己的測試 import 的名字也算沒人用。根目錄 `tests/source.test.js:144` 的 `every exported name is imported by something` 只看 `module.exports`，不掃 station-ui。
- `docs/90-agent/reference/station.md` 的 `path:line` 由 `node F:/ymlab/fankeel-dist/scripts/docs-check.js --role reference` 檢查；改了被它引用的檔，同一個 task 改掉位移的行號。
- 每個 task 都不關 station-ui-19：它的完成條件要「app.js 重建後變小」，重建是 F 組的事，由 F 關（index `build order`：F 在 I 之後）。
- commit 訊息照 repo 慣例 `<type>: <摘要>`（例：`3dfa3bc99 docs: task-20261120T223132 survey conclusion`），結尾加 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。

## Risks

- `TodoPanel.tsx` 畫的 `.pp-*` class 全寫在 `Projects.css`（`station-ui/src/components/Projects.css:27,33,46-76`），而 `Projects.css` 唯一的 importer 是 D 刪掉的 `Projects.tsx:15`；D 之後到本組之前，工作頁的 TODO 面板在原始碼裡是沒樣式的 — Task 1 — 先 `grep -rn "Projects.css" station-ui/src` 確認只剩 `PageTaps.test.ts`，再搬規則；F 重建前 bundle 沒動，所以使用者看不到中間那段。
- 搬過去時多一條 `.pp-panel-nav [data-slot="button"]`（44px），原本只在 `.pj-page` 底下（`Projects.css:81`），所以工作頁 TODO 面板的上一條／下一條／關閉面板會從 32px 變 44px — Task 1 — 這是 station-ui-8 的門檻，F 重拍時會看到；`TodoPanel.test.tsx` 不量尺寸，不受影響。
- D 之後 `lib/sessions.ts` 還有誰 import 是照 3dfa3bc99 讀的（`Work.tsx:16`、`lib/review.ts:5`、`Spend.tsx:15`、`SessionTabs.tsx:8`）；D 的 Task 1 也改 `Work.tsx` — Task 2 — 第 1 步先 grep，多出來的名字留著並加進測試的名單。
- `Mobile.tsx` 少了約 40 行，`station.md` 引用的 `Mobile.tsx:75` 之後每個行號都會位移；`spend.ts` 少一行型別在最前面，`spend.ts:31` 起每個都位移；`sessions.ts:41`、`:49` 也會變 — Task 2、Task 3 — 各自跑 docs-check，照它報的行號改數字，引文字不改。兩個 task 的 `station.md` 範圍（`:150-680`、`:250-1260`）是照 3dfa3bc99 的行號切的，D 的 Task 3 會先刪掉 station.md 一些段落，所以實際行號會往前移；範圍只是讓兩個 task 不必各讀整份，改的是 docs-check 報出來的那幾行，不是範圍裡的每一行。
- Vite 本來就會把沒人 import 的 export tree-shake 掉，所以 Task 2、3 對 app.js 大小的貢獻可能接近零，變小主要來自 D 拿掉舊頁 — 不影響本組的 task；F 量 app.js 時以 D 之前的大小比。

## Task 1: TODO 面板的樣式搬到 TodoPanel.css，刪 Projects.css 與 Sessions.css

**Files:**
- Modify: `station-ui/src/components/TodoPanel.css` — 新檔：從 `Projects.css` 搬來 `TodoPanel.tsx` 畫得到的 `.pp-*` 規則
- Modify: `station-ui/src/components/TodoPanel.tsx` — 檔頭兩行註解併成一行，加 `import './TodoPanel.css';`（總行數不變，`station.md` 引的 `TodoPanel.tsx:130` 不位移）
- Test: `station-ui/src/components/PageTaps.test.ts` — 改測 `TodoPanel.css`，拿掉 Projects、Sessions 兩個 describe
- Delete: `station-ui/src/components/Projects.css`
- Delete: `station-ui/src/components/Sessions.css`
- Read: `station-ui/src/components/TodoPanel.test.tsx` — 它用 `.pp-body-text`、`.pp-panel-pos`、`.pp-desc`、`.pp-cond`、`.pp-todo-due`、`.pp-copy-said` 找元素，class 名不改

**Interfaces:**
- Consumes: none
- Produces: `station-ui/src/components/TodoPanel.css`（`TodoPanel.tsx` import 它）

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.
**Blocked:** delete — role fankeel-implementer（要刪的檔都列在 Delete:，交棒選項一併核准後照跑）

1. 先確認兩份 CSS 已經沒有元件 import（D 的 Task 3 之後只該剩 `PageTaps.test.ts`）：

```
cd F:/ymlab/fankeel && grep -rnE "Projects\.css|Sessions\.css" station-ui/src
```

2. 寫失敗的測試。把 `station-ui/src/components/PageTaps.test.ts` 整個換成：

```ts
// station-ui/src/components/PageTaps.test.ts — TODO 面板的點擊區不看指標也是 44px，相鄰的隔 8px（todo station-ui-8；門檻 lib/probes/a11y.js:11-12 的 TAP、GAP）。
// 專案頁與 Sessions 頁已拿掉（todo station-ui-19），Projects.css、Sessions.css 跟著刪；面板的規則搬到 TodoPanel.css。render 用細指標拍，所以只看 @media 以外的規則。
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// vitest blanks every .css import, so the stylesheet is read from disk; comments and @media blocks go, leaving the rules every pointer gets.
const read = (file: string) => readFileSync(resolve(__dirname, file), 'utf8');
const base = (file: string) => read(file)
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

describe('TodoPanel.css — 44px for every pointer', () => {
  const block = blockOf(base('TodoPanel.css'));
  it('the panel link and the panel buttons (上一條、下一條、關閉面板) are 44px', () => {
    expect(block('.pp-link')).toMatch(has('min-block-size', '44px'));
    const btn = block('.pp-panel-nav [data-slot="button"]');
    expect(btn).toMatch(has('min-block-size', '44px'));
    expect(btn).toMatch(has('min-inline-size', '44px'));
  });
  it('controls side by side in the panel bar are 8px apart', () => {
    expect(block('.pp-panel-nav')).toMatch(has('gap', '8px'));
    expect(block('.pp-panel-bar')).toMatch(/(?<![-\w])gap:\s*8px/);
  });
});

describe('TodoPanel.css is the panel sheet', () => {
  const tsx = read('TodoPanel.tsx');
  const css = read('TodoPanel.css');
  it('TodoPanel.tsx imports it', () => {
    expect(tsx).toContain("import './TodoPanel.css';");
  });
  it('carries a rule for every .pp- class TodoPanel.tsx draws', () => {
    const drawn = [...new Set(tsx.match(/\bpp-[a-z-]+/g) ?? [])];
    expect(drawn.length).toBeGreaterThan(20);
    for (const c of drawn) expect(css, c).toMatch(new RegExp('\\.' + c + '(?![\\w-])'));
  });
});
```

3. 跑它，看它紅（`TodoPanel.css` 還不存在，讀檔丟 ENOENT）：

```
npm --prefix station-ui test -- src/components/PageTaps.test.ts
```

4. 寫實作。新建 `station-ui/src/components/TodoPanel.css`，內容是：

```css
/* station-ui/src/components/TodoPanel.css — 工作頁 TODO 欄打開的 TODO 面板（TodoPanel.tsx，mockup-F6.html ?view=todo）：
   從 Projects.css 搬來面板畫得到的 .pp-*（todo station-ui-19：專案頁拿掉後那份檔沒人 import）；顏色只用 index.css 的 token，間距 4/8/16/24/32。 */
.pp-code { font-family: var(--font-mono); font-size: 12px; overflow-wrap: anywhere; }
.pp-gap dt, .pp-file dt { color: var(--muted-foreground); }
.pp-link { display: inline-flex; align-items: center; gap: 4px; min-block-size: 44px; color: var(--primary); font-weight: 600; text-decoration: underline; text-underline-offset: 4px; }
.pp-link svg, .pp-todo-due svg { inline-size: 14px; block-size: 14px; flex-shrink: 0; }
.pp-todo-due { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; white-space: nowrap; color: var(--sd-muted-ink); } .pp-todo-due.is-due { color: var(--foreground); font-weight: 600; }
.pp-code, .pp-state { background: var(--muted); padding-inline: 4px; } .pp-state, .pp-gap-risk dd { font-weight: 600; }
.pp-panel { max-block-size: calc(100dvh - 20rem); overflow-y: auto; overscroll-behavior: contain; min-inline-size: 0; background: var(--card); color: var(--card-foreground); border: 1px solid var(--border); border-radius: 10px; }
.pp-panel-in { display: flex; flex-direction: column; gap: 24px; padding: 24px 24px 0; } .pp-panel-head, .pp-body { display: flex; flex-direction: column; gap: 8px; }
.pp-panel-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; font-size: 12px; }
.pp-panel-nav { margin-inline-start: auto; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; } .pp-panel-pos { margin-inline-end: 8px; white-space: nowrap; }
.pp-title-row { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 8px 24px; }
.pp-panel-title { flex: 1 1 20rem; min-inline-size: 0; margin: 0; font-size: 18px; font-weight: 600; overflow-wrap: anywhere; max-inline-size: 60ch; }
.pp-panel-title:focus { outline: none; } .pp-panel-title:focus-visible { outline: 2px solid var(--ring); outline-offset: 4px; }
.pp-copy { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
.pp-copy-said { font-size: 12px; max-inline-size: 20rem; text-align: end; overflow-wrap: anywhere; } .pp-copy-said:empty { display: none; }
.pp-cond { margin: 0; display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: 13px; }
.pp-gap { margin: 0; border-block: 1px solid var(--border); } .pp-gap > div + div { border-block-start: 1px solid var(--border); }
.pp-gap > div { display: grid; grid-template-columns: 6rem minmax(0, 1fr); gap: 16px; padding-block: 8px; } .pp-gap dt { font-size: 12px; }
.pp-gap dd, .pp-desc, .pp-body-text p { margin: 0; line-height: 1.7; max-inline-size: 65ch; overflow-wrap: anywhere; }
.pp-body-text { display: flex; flex-direction: column; gap: 16px; } .pp-panel-foot { padding-block: 16px 24px; border-block-start: 1px solid var(--border); }
.pp-file { margin: 0; display: flex; flex-direction: column; gap: 4px; font-size: 12px; } .pp-file > div { display: flex; gap: 8px; min-inline-size: 0; }
.pp-file dt { inline-size: 2.5rem; flex-shrink: 0; } .pp-file dd { margin: 0; min-inline-size: 0; }
/* station-ui-8: Button size="sm" is h-8 (ui/button.tsx:26) — 上一條／下一條／關閉面板. Unlayered, this beats the Tailwind utility; on the old 專案 page .pj-page gave them the same. */
.pp-panel-nav [data-slot="button"] { min-block-size: 44px; min-inline-size: 44px; }
/* render shoots with a fine pointer, so the rules above give 44px to every pointer; this coarse rule stays for the align-items it adds. */
@media (pointer: coarse) { .pp-link { min-block-size: 44px; align-items: center; } }
```

5. 在 `station-ui/src/components/TodoPanel.tsx`，把第 1-2 行（兩行檔頭註解）換成下面第一行，並在第 6 行 `import { dayOf } from '@/lib/model.js';` 下面加第二行（一減一加，總行數不變）：

```tsx
// station-ui/src/components/TodoPanel.tsx — F6 的 TODO 面板（mockup-F6.html ?view=todo，data-block todo-panel）：工作頁 TODO 欄開一條時取代右欄，畫該條全文、上一條／下一條、關閉與「複製標題與 id」；只吃 props，不自己讀資料，檔案路徑是 folder + '/' + id + '.md'，樣式在 TodoPanel.css。
import './TodoPanel.css';
```

6. 刪兩份沒人 import 的 CSS：

```
cd F:/ymlab/fankeel && git rm station-ui/src/components/Projects.css station-ui/src/components/Sessions.css
```

7. 跑它，看它綠；再跑 TodoPanel 自己的測試與型別檢查：

```
npm --prefix station-ui test -- src/components/PageTaps.test.ts src/components/TodoPanel.test.tsx
npm --prefix station-ui run check
```

8. commit（不關 station-ui-19，見 Global Constraints）：

```
cd F:/ymlab/fankeel && git add station-ui/src/components/TodoPanel.css station-ui/src/components/TodoPanel.tsx station-ui/src/components/PageTaps.test.ts
git commit -m "refactor: TODO 面板的樣式搬到 TodoPanel.css，刪掉沒人 import 的 Projects.css 與 Sessions.css"
```

## Task 2: Mobile.tsx 與 lib/sessions.ts 拿掉只有測試在用的名字

**Files:**
- Modify: `station-ui/src/components/Mobile.tsx` — 刪 `answersOf`（:61-72）、`stageMedians`（:251-263）、`stopSession`（:350-357）、`codeIn` 與 `sayRefusal` 的再匯出（:236、:238，`stopWhy` 的再匯出一起拿掉），跟著拿掉沒用到的 `median`、`phoneWhy` import
- Modify: `station-ui/src/lib/sessions.ts` — 整檔改寫：只留 `Sess`、`ROUTE`、`NEED_WORD`、`lastOf`、`startOf`、`costOf`、`needOf`、`tok`
- Modify: `docs/90-agent/reference/station.md:150-680` — 只改位移的 `station-ui/src/components/Mobile.tsx:<n>` 與 `station-ui/src/lib/sessions.ts:<n>` 行號（這段之內第 633 行的 `Mobile.tsx:434` 由本 task 改；第 1086 行那處在這段之外，由 Task 3 改）
- Test: `station-ui/src/components/Mobile.test.tsx` — 拿掉測那幾個名字的 `it`，`codeIn`、`sayRefusal`、`stopWhy` 改從原本的檔 import，加一條斷言它們不再從 Mobile 匯出
- Test: `station-ui/src/lib/sessions.test.ts` — 整檔改寫
- Read: `station-ui/src/lib/scan.ts` — `codeIn(text: string): string | null`（:123）
- Read: `station-ui/src/lib/phoneWhy.ts` — `sayRefusal(status: number, why: string)`（:10）、`stopWhy`
- Read: `station-ui/src/components/Work.tsx` — `import { NEED_WORD, costOf, lastOf, needOf, startOf, type Sess } from '@/lib/sessions';`（:16）
- Read: `station-ui/src/lib/review.ts` — `import { ROUTE } from '@/lib/sessions';`（:5）
- Read: `station-ui/src/components/Spend.tsx` — `import { ROUTE } from '@/lib/sessions';`（:15）
- Read: `station-ui/src/components/SessionTabs.tsx` — `import { tok } from '@/lib/sessions';`（:8）
- Read: `F:/ymlab/fankeel-dist/scripts/docs-check.js` — station.md 的 `file:line` 檢查

**Interfaces:**
- Consumes: none
- Produces: `Mobile.tsx` 少了 `answersOf`、`stageMedians`、`stopSession`、`codeIn`、`sayRefusal`、`stopWhy` 六個名字（`App.tsx:11` 只拿 `Mobile`）；`station-ui/src/lib/sessions.ts` 匯出 `type Sess`、`ROUTE: string[]`、`NEED_WORD: Record<'run' | 'wait' | 'stop' | 'land' | 'done', string>`、`lastOf(s: Sess): number`、`startOf(s: Sess): number`、`costOf(s: Sess): number`、`needOf(s: Sess): 'run' | 'wait' | 'stop' | 'land' | 'done'`、`tok(n: number): string | null`，形狀與現在相同

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 先確認 D 之後誰還從 Mobile、`lib/sessions.ts` import 什麼。預期 Mobile 只有 `App.tsx` 拿 `Mobile` 與 `Mobile.test.tsx`；`sessions` 只有上面 Read 列的四行與 `sessions.test.ts`。多出來的名字（D 的 Task 1 若讓 `Work.tsx` 多 import 了什麼）在第 9 步的新檔裡留著，並加進第 4 步 `toEqual` 的名單：

```
cd F:/ymlab/fankeel && grep -rnE "from '(\./|@/components/)Mobile'|from '(@/lib/|\./|\.\./lib/)sessions'" station-ui/src
```

2. 寫失敗的測試。在 `station-ui/src/components/Mobile.test.tsx`，把第 8 行換成下面四行：

```tsx
import { Mobile, clashesOf, deviceName, dotsOf, leftOf, leftWords, machineOf, outWords, quotaLeft, sessionHref, sessionOf, swipeOf, tabOf, whereOf, awayWords, paintOf, resetWords, usedOf } from './Mobile';
import * as mobile from './Mobile';
import { codeIn } from '@/lib/scan';
import { sayRefusal, stopWhy } from '@/lib/phoneWhy';
```

在 `station-ui/src/components/Mobile.test.tsx` 的 `describe('Mobile helpers', …)`，把第一個 `it`（第 63-70 行，`seconds left, wait words, tabs, answersOf`）換成下面兩個：

```tsx
  it('seconds left, wait words, tabs', () => {
    expect([leftOf(T0 + 98_400, T0), leftOf(T0 - 5, T0)]).toEqual([98, 0]);
    expect(['', '#/', '#/ask', '#/rc', '#/quota', '#/progress', '#/pair/AB12CD34', '#/done', '#/s/abc', '#/s/a%2Fb', '#/s/abc/gate', '#/s/abc/x'].map(tabOf)).toEqual(['home', 'home', 'home', 'home', 'home', 'home', 'home', 'done', 'session', 'session', 'session', 'home']);
    expect([sessionOf('#/s/a%2Fb'), sessionOf('#/s/a%2Fb/gate'), sessionOf('#/s/abc/x'), sessionOf('#/done'), sessionHref('a/b')]).toEqual(['a/b', 'a/b', null, null, '#/s/a%2Fb']);
  });
  it('exports none of the names only its own tests used (todo station-ui-19)', () => {
    for (const name of ['answersOf', 'stageMedians', 'stopSession', 'codeIn', 'sayRefusal', 'stopWhy']) expect(mobile, name).not.toHaveProperty(name);
  });
```

3. 在 `station-ui/src/components/Mobile.test.tsx` 的 `describe('Mobile 現在 — data from station-data', …)`：刪掉 `it('stage medians count finished stages only', …)`（第 587-589 行）與 `it('stopSession posts session and nonce; …', …)`（第 602-611 行）兩個 `it`；它的開頭因此變成：

```tsx
describe('Mobile 現在 — data from station-data', () => {
  it('quota left: the account in use first, a 5h window past its end reads full, 7d from the forecast', () => {
```

4. 把 `station-ui/src/lib/sessions.test.ts` 整個換成：

```ts
// station-ui/src/lib/sessions.test.ts — sessions.ts 留下的小函式；Sessions 頁拿掉後（todo station-ui-19）期間、篩選、分頁與比較表都不在了。
import { describe, expect, it } from 'vitest';
import * as sessions from './sessions';
import { NEED_WORD, costOf, lastOf, needOf, startOf, tok } from './sessions';
import type { Sess } from './sessions';

const NOW = new Date(2026, 10, 17, 12, 0, 0).getTime();
const DAY = 864e5;
const mk = (i: number, over: Partial<Sess> = {}): Sess => ({
  id: 'id' + i, task: '任務 ' + i, project: i % 2 ? 'Trovara' : 'fankeel', pkey: i % 2 ? 'r/Trovara' : 'r/fankeel',
  state: 'down', stage: 'land', route: ['survey', 'plan', 'land'], updated: NOW - i * DAY, usd: i, agentUsd: 0, hasDetail: true, ...over,
});

describe('sessions lib', () => {
  it('needOf reads stale before a gate, then gate, live, land and the rest', () => {
    expect([
      mk(0, { state: 'stale', gateAt: NOW }), mk(1, { state: 'live', gateAt: NOW }), mk(2, { state: 'live' }),
      mk(3), mk(4, { stage: 'plan' }),
    ].map(needOf)).toEqual(['stop', 'wait', 'run', 'land', 'done']);
    expect(NEED_WORD.done).toBe('已結束，沒走完');
  });
  it('lastOf is the later of updated and started; startOf and costOf read plainly', () => {
    expect(lastOf(mk(0, { started: NOW - DAY, updated: NOW }))).toBe(NOW);
    expect(lastOf(mk(0, { started: new Date(NOW).toISOString(), updated: null }))).toBe(NOW);
    expect([startOf(mk(0, { started: 'x' })), startOf(mk(0, { started: NOW }))]).toEqual([0, NOW]);
    expect(costOf(mk(3, { agentUsd: 1.5 }))).toBe(4.5);
  });
  it('tok shortens a token count to k and M', () => {
    expect([tok(900), tok(35_400), tok(1_234_567), tok(12_300_000)]).toEqual(['900', '35k', '1.2M', '12M']);
  });
  it('keeps only the names something outside its tests imports (todo station-ui-19)', () => {
    expect(Object.keys(sessions).sort()).toEqual(['NEED_WORD', 'ROUTE', 'costOf', 'lastOf', 'needOf', 'startOf', 'tok']);
  });
});
```

5. 跑它們，看它們紅（`answersOf` 等還在 Mobile 的匯出裡；`sessions` 還匯出 `view`、`PER` 這些）：

```
npm --prefix station-ui test -- src/components/Mobile.test.tsx src/lib/sessions.test.ts
```

6. 寫實作。在 `station-ui/src/components/Mobile.tsx`，第 15 行換成 `import { dur } from '@/lib/format';`，刪掉第 17 行（`import { sayRefusal, stopWhy } from '@/lib/phoneWhy';`），第 14-18 行變成：

```tsx
import { clock } from '@/lib/live';
import { dur } from '@/lib/format';
import { stoppedOf, usd } from '@/lib/model.js';
import type { Load } from '@/lib/poll.js';
```

再在 `station-ui/src/components/Mobile.tsx` 刪掉第 61-72 行（`/** 舊 /m 的 answersOf …` 那行註解到 `answersOf` 的 `}`），`hhmm` 後面直接接 `St`：

```tsx
export const hhmm = (at: number | null) => (at === null ? '—' : clock(at));
type St = 'gate' | 'run' | 'idle' | 'stuck';
```

7. 在 `station-ui/src/components/Mobile.tsx`，把第 236-240 行（`export { codeIn };` 到 `/** 現在頁讀 station-data 的部分：…` 那行）換成下面三行；再刪掉 `stageMedians`（第 251 行 `/** 各站中位（ms）：…` 到第 263 行它的 `}`），`remain` 後面直接接 `quotaLeft` 的註解：

```tsx
export const deviceName = (ua: string) => (/iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : '手機');

/** 現在頁讀 station-data 的部分：各帳號剩多少、撞檔。手機沒配對時 data 是 null。 */
```

`station-ui/src/components/Mobile.tsx` 刪掉 `stageMedians` 之後的那兩行：

```tsx
const remain = (used: number | null | undefined) => (typeof used === 'number' ? Math.max(0, Math.round(100 - used)) : null);
/** 各帳號 5h／7d 剩多少與照現在速度的用完時刻；使用中的是最近有動靜、在跑的 session 用的那個（sessions[].account），排第一。 */
```

8. 在 `station-ui/src/components/Mobile.tsx`，刪掉 `stopSession`（第 350 行 `/** POST /station/stop（N 組）：…` 到第 357 行它的 `}`），`QuotaSheet` 結束後空一行接 `PairSaid`：

```tsx
    </Drawer>
  );
}

type PairSaid = { text: string; kind: 'busy' | 'ok' | 'note' | 'bad' | 'field' };
```

9. 把 `station-ui/src/lib/sessions.ts` 整個換成：

```ts
// station-ui/src/lib/sessions.ts — session 列的小函式：最後動靜、花費、要你做什麼、路線的站與 token 縮寫。
// 原是 F3 Sessions 頁的純函式（assets/station/sessions-page.js 搬來）；那頁拿掉後（todo station-ui-19）只留工作頁、回顧、花費與 session 分頁 import 的。

type Day = { day: string | null; usd: number | null; tokens?: number | Record<string, number | null> | null };
export type Sess = {
  id: string; root?: string; task?: string | null; project?: string; pkey?: string; state?: string; stage?: string | null;
  route?: string[] | null; started?: string | number | null; updated?: string | number | null; gateAt?: number | null;
  usd?: number; agentUsd?: number; agents?: number; requests?: number; clock?: number | null; waited?: number | null;
  backtracks?: number | null; hasDetail?: boolean; account?: string | null; unpriced?: string[];
  stages?: { stage: string; usd: number | null }[]; days?: Day[] | null;
};
type Need = 'run' | 'wait' | 'stop' | 'land' | 'done';

export const ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
export const NEED_WORD: Record<Need, string> = { run: '在跑', wait: '等你回答', stop: '停了沒收', land: '走到 land', done: '已結束，沒走完' };

const toMs = (t: unknown) => (typeof t === 'number' ? t : typeof t === 'string' ? Date.parse(t) : NaN);
const fin = (n: number) => (Number.isFinite(n) ? n : 0);
export const lastOf = (s: Sess) => Math.max(fin(toMs(s.updated)), fin(toMs(s.started)));
export const startOf = (s: Sess) => fin(toMs(s.started));
export const costOf = (s: Sess) => (s.usd || 0) + (s.agentUsd || 0);
const landed = (s: Sess) => (s.route || []).length > 0 && s.stage === 'land';
// 停了沒收先看：登記還開著卻沒有 Claude Code，關卡也沒人回得了。
export function needOf(s: Sess): Need {
  if (s.state === 'stale') return 'stop';
  if (s.gateAt && s.state !== 'down') return 'wait';
  if (s.state === 'live') return 'run';
  return landed(s) ? 'land' : 'done';
}

/** token 數縮成 k、M：1.2M、35k、900（session 分頁的 token 格）。 */
export const tok = (n: number): string | null => (n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(n));
```

10. 跑它們，看它們綠；再跑 import 它們的頁的測試與型別檢查。`check` 紅在某個檔 import 了被刪的名字，就回第 1 步：那個名字留在 `sessions.ts`，加進第 4 步的名單：

```
npm --prefix station-ui test -- src/components/Mobile.test.tsx src/components/MobileSession.test.tsx src/lib/sessions.test.ts src/components/Work.test.tsx src/lib/review.test.ts src/components/Spend.test.tsx
npm --prefix station-ui run check
```

11. 改 station.md 的行號。`Mobile.tsx` 少了 36 行，`sessions.ts` 的 `NEED_WORD`、`costOf` 換了行；docs-check 會報引文對不上的每一行。在 `docs/90-agent/reference/station.md` 的第 150-680 行之內，對每一行用 grep 找那句引文現在的行號，只改數字，引文字不動（第 633 行的 `Mobile.tsx:434` 也在這段之內，一起改；第 1086 行附近那處留給 Task 3）：

```
cd F:/ymlab/fankeel && node F:/ymlab/fankeel-dist/scripts/docs-check.js --role reference | grep -E "Mobile\.tsx|lib/sessions\.ts"
grep -nE "export const (stateOf|NEED_WORD|costOf)|export function quotaLeft|function QuotaButton|const MAX_ROWS = 8;|data-block=\"m-tabbar\"" station-ui/src/components/Mobile.tsx station-ui/src/lib/sessions.ts
```

改完再跑第一行，只該剩第 1086 行附近那一處。

12. commit（不關 station-ui-19，見 Global Constraints）：

```
cd F:/ymlab/fankeel && git add station-ui/src/components/Mobile.tsx station-ui/src/components/Mobile.test.tsx station-ui/src/lib/sessions.ts station-ui/src/lib/sessions.test.ts docs/90-agent/reference/station.md
git commit -m "refactor: Mobile.tsx 與 lib/sessions.ts 拿掉只有測試在用的名字"
```

## Task 3: lib/spend.ts 拿掉 typesOf、topOf、Top、dailyOf

**Files:**
- Modify: `station-ui/src/lib/spend.ts` — 刪 `Top`（:22）、`typesOf`、`topOf`（:166-179）、`dailyOf`（:215-220）
- Modify: `docs/90-agent/reference/station.md:250-1260` — 只改位移的 `station-ui/src/lib/spend.ts:<n>` 行號，與 Task 2 留下的 `Mobile.tsx:434`（第 1086 行附近）
- Test: `station-ui/src/lib/spend.test.ts`
- Read: `station-ui/src/components/Spend.tsx` — 它從 `@/lib/spend` 拿的名字（:16-17），沒有 `typesOf`、`topOf`、`dailyOf`、`Top`
- Read: `station-ui/src/components/Explore.tsx` — `import { usd } from '@/lib/spend';`（:9）
- Read: `F:/ymlab/fankeel-dist/scripts/docs-check.js` — station.md 的 `file:line` 檢查

**Interfaces:**
- Consumes: none
- Produces: none（`spend.ts` 少了 `Top`、`typesOf`、`topOf`、`dailyOf`，其餘匯出不變）

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 先確認除了 `spend.test.ts` 沒人 import 這四個名字（只該列出 `spend.ts` 自己與 `spend.test.ts`）：

```
cd F:/ymlab/fankeel && grep -rnwE "typesOf|topOf|dailyOf|Top" station-ui/src --include=*.ts --include=*.tsx | grep -v "MobileFiles.tsx"
```

2. 寫失敗的測試。在 `station-ui/src/lib/spend.test.ts`，把第 3 行換成下面頭兩行；把 `it('kinds split main from agent and unsplit from the kinds; types and the top list …', …)`（第 109-117 行）換成下面第一個 `it`；把 `it('dailyOf is one amount per day of the range, narrowed to the account', …)`（第 154-157 行）換成下面第二個 `it`：

```ts
import { accountsOf, activeOf, askOf, cents, clock, factsOf, kindsOf, kpiOf, namesValue, parseNames, pick, quotaRows, rangeOf, seriesOf, stacksOf, total } from './spend';
import * as spend from './spend';

  it('kinds split main from agent and unsplit from the kinds', () => {
    const k = kindsOf(pick(facts, R30.days, 'all'));
    expect([k.usd.cacheRead, k.usd.output, k.unsplit, k.main.toFixed(9), k.agent, k.U.toFixed(9), k.T]).toEqual([1.75, 3.25, 0.4, (4.15).toFixed(9), 1.25, (5.4).toFixed(9), 2.02e6]);
  });

  it('drops the helpers no page draws (todo station-ui-19)', () => {
    for (const name of ['typesOf', 'topOf', 'dailyOf']) expect(spend, name).not.toHaveProperty(name);
  });
```

3. 跑它，看它紅（`typesOf` 等還在 spend 的匯出裡）：

```
npm --prefix station-ui test -- src/lib/spend.test.ts
```

4. 寫實作。在 `station-ui/src/lib/spend.ts`：刪掉第 22 行 `export type Top = …`；刪掉第 166-179 行（`typesOf` 與 `topOf` 兩個函式）；刪掉第 215-220 行（`/** 區間裡每天一個金額 …` 那行註解與 `dailyOf`）。改完 `QuotaRow` 後面直接接 `DayRow`，`kindsOf` 後面直接接 `opusRate` 的註解，檔尾是 `askOf` 的 `}`：

```ts
  used5: number | null; out5: number | null; resets5: number | null; spark5: number[]; spark7: number[]; tone: 'out' | 'low' | 'ok' | 'none' };
type DayRow = { day: string | null; stage: string | null; model: string | null; who: string; type: string | null; task?: string; tokens: Five | null; cost: Five | null; usd: number | null };
```

`station-ui/src/lib/spend.ts` 刪掉 `typesOf`、`topOf` 之後的接縫：

```ts
  return { usd: by, tok, unsplit, main, agent, U: sum5(by) + unsplit, T: sum5(tok) };
}
/** STATION.prices（lib/prices.js 的表，新的排前面）裡最新的 Opus（spend-kinds.js rates）。 */
```

5. 跑它，看它綠；再跑 import spend 的頁與根目錄讀 spend.ts 原始碼的那個測試，和型別檢查：

```
npm --prefix station-ui test -- src/lib/spend.test.ts src/components/Spend.test.tsx src/components/Explore.test.tsx
cd F:/ymlab/fankeel && node --test tests/station-spend-account-name.test.js
npm --prefix station-ui run check
```

6. 改 station.md 的行號。`spend.ts` 第 22 行以下全部位移；在 `docs/90-agent/reference/station.md` 的第 250-1260 行之內，docs-check 報的每一行用 grep 找那句引文現在的行號，只改數字；Task 2 留下的 `Mobile.tsx:434`（第 1086 行附近）一起改：

```
cd F:/ymlab/fankeel && node F:/ymlab/fankeel-dist/scripts/docs-check.js --role reference | grep -E "lib/spend\.ts|Mobile\.tsx"
grep -nE "export const TIME_DIMS|export function (factsOf|kpiOf|opusRate|quotaRows)|slot: a.unknown" station-ui/src/lib/spend.ts
grep -n "const list = usePoll<MobileModel>" station-ui/src/components/Mobile.tsx
```

改完再跑第一行，不該再有輸出。

7. commit（station-ui-19 由 F 在重建 app.js、量到變小之後關）：

```
cd F:/ymlab/fankeel && git add station-ui/src/lib/spend.ts station-ui/src/lib/spend.test.ts docs/90-agent/reference/station.md
git commit -m "refactor: lib/spend.ts 拿掉只有測試在用的 typesOf、topOf、Top、dailyOf"
```

## Coverage

| promise | task |
|---|---|
| station-ui-19 station 舊頁｜死碼進 bundle — station-ui/src/App.tsx:35 的 LEGACY 表仍把舊頁打包進去 — do now | Task 1（`Sessions.css`、`Projects.css` 與 `PageTaps.test.ts` 的舊頁 describe）、Task 2（`Mobile.tsx` 的 `answersOf`、`stageMedians`、`stopSession`、`codeIn` 與 `sayRefusal` 再匯出；`lib/sessions.ts` 失去 importer 的名字）、Task 3（`lib/spend.ts` 的 `typesOf`、`topOf`、`Top`、`dailyOf`）；LEGACY 表與四個舊頁是 D 的 Task 3，`lib/layout.ts` 的 `saveUi` 是 E 的；「app.js 重建後變小」與關這條是 F 的 |
