---
status: design-intent
last_verified: 2026-11-29
task: task-20261129T142248
---

# J1 PM 詳情 Implementation Plan

**Goal:** 把 station-122、station-ui-29、station-ui-32（UI 半邊）在 HEAD 上的實作釘上測試與驗收輸出，再刪掉 station-ui-31 點名的 v3 舊首頁與舊關卡頁。
**Architecture:** station-122 與 station-ui-29 已由 8b9363e92 落地、station-ui-32 的 PM 詳情表格已由 df7177502 落地（`Detail.tsx` 用 `@/lib/mreport` 的 `reportBlocks`，與 `components/MobileAsk.tsx` 同一份 renderer，不經 GatePage）。Task 1、2 只補守門測試並留驗收輸出；Task 3 刪死頁，刪前 Task 2 先證明 PM 詳情不靠 GatePage。
**Tech Stack:** React 19 + vitest 5.1.0（`station-ui/package.json:43`，jsdom，設定在 `station-ui/vite.config.ts`）；node >=22.13（`package.json:8`），`node --test`。
**Spec:** [2026-11-29-handoff-sweep-design.md](2026-11-29-handoff-sweep-design.md)
**Planned at:** 8c5cc0390

## Global Constraints

- 沒有 CLAUDE.md；慣例在 `CONTRIBUTING.md`：新測試檔要先 `git add` 才進 `tests/source.test.js` 的掃描（`CONTRIBUTING.md:24`）；不加相依套件（`CONTRIBUTING.md:41`）。
- `station-ui/` 是 v2/v3 的原始碼，`npm --prefix station-ui run build` 寫 `assets/station-v3/`（`scripts/station.js:117`）；這組不擁有 `assets/station-v3/`，不重 build。
- TODO 條目不在組內關（index 開頭：`todo.js done` 一律留到 land）；本組只把驗收指令的輸出存到 `F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/ran/<id>.txt`，給 land 的 `todo.js done <id> --ran <檔>`（共用介面 D 組那列）。
- `tests/blocks.test.js:226-234`：任何 `v3-` 頁的 `// covers: <page>#<block>` 指到的 block 必須還在那頁 src 裡；刪 GatePage 要同時拿掉 `GateAnswer.test.tsx` 頭上指 GatePage 區塊的 covers 行。
- `tests/blocks.test.js:213-221`：`v3-home` 頁的 src 仍要有 data-block（Shell.tsx、pm/** 有），刪 Home.tsx 不能讓它歸零。
- 不改 `station-ui/src/v3/route.ts`（station-ui-31 `## 不算完成` 的 `touch:`）、不改 `station-ui/src/v3/pm/Detail.test.tsx`（station-122 的 `touch:`），不跳過 `TaskList.test.tsx`、`tests/station-v3-budget.test.js`、`Detail.test.tsx`、`shell.test.tsx`、`GateAnswer.test.tsx`（各條目的 `skip:`）。
- `shell.css` 只在 render 量到殼比視窗高時才動（station-ui-29 `limit:`）；這組不動它。
- 實作者只跑自己的測試指令，不跑全套。

## Risks

- 這個 worktree 的 `station-ui/node_modules` 不在（2026-11-29 跑 vitest 得 `ERR_MODULE_NOT_FOUND`） — Task 1、2、3 — 先跑 `npm --prefix station-ui ci`，再跑測試。
- 條目驗收寫的是 repo 根目錄的 `npx vitest run station-ui/src/v3/pm/<f>.test.tsx`，根目錄沒有 vitest 設定 — Task 1、2 — 驗收輸出用 `( cd station-ui && npx vitest run src/v3/pm/<f>.test.tsx )` 跑，存檔第一行寫實際指令。
- TaskList 的 `.hm-eic`、`.hm-dot` 樣式若只在 `home.css`，刪 Home 後就不載 — Task 3 — 已查：兩者都在 `station-ui/src/v3/home/base.css:5-8`，由 `bits.tsx:3` 載入，TaskList 經 bits 拿到；home.css 留著不刪（`render-fixes.test.tsx`、`render-fixes2.test.tsx` 還讀它）。

## Task 1: station-122 與 station-ui-29 — 頭行與跳轉的守門

**Covers:** R18
**Components:** none
**Flows:** none

**Files:**
- Test: `station-ui/src/v3/pm/jump.test.tsx` — 加一案：殼 `.pm` 鎖在 `100dvh` 且 `overflow: hidden`、`.pm-detail` 自己 `overflow-y: auto`
- Read: `station-ui/src/v3/pm/Detail.tsx` — `jump`（:23-27）與頭行（:257）已在 8b9363e92 改好，不動
- Read: `station-ui/src/v3/pm/shell.css` — `.pm` 規則在 :3
- Read: `station-ui/src/v3/pm/pm.css` — `.pm-detail` 在 :37
- Read: `station-ui/src/v3/pm/Detail-head.test.tsx` — station-122 的驗收測試，已在，不動

**Interfaces:**
- Consumes: none
- Produces: `F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/ran/station-122.txt`、`.../ran/station-ui-29.txt` — 驗收指令這次的輸出，第一行是指令

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 裝相依：

```sh
npm --prefix station-ui ci
```

2. 在 `station-ui/src/v3/pm/jump.test.tsx` 檔頭 import 區（第 2 行之前）加：

```tsx
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
```

3. 在 `station-ui/src/v3/pm/jump.test.tsx` 檔尾加：

```tsx
// 跳轉只捲窗格的前提：殼不會比視窗高、詳情自己會捲（station-ui-29）。CSS 只讀規則文字，版面由 render 的 v3-gate 頁證明。
const css = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rule = (src: string, sel: string) =>
  [...src.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1].split(',').map((x) => x.trim()).includes(sel)).map((m) => m[2]).join(';');

describe('the shell is locked to the viewport and the detail pane scrolls itself', () => {
  it('.pm is 100dvh with overflow hidden, and .pm-detail scrolls on y', () => {
    const shell = rule(css('./shell.css'), '.pm');
    expect(shell).toMatch(/height:\s*100dvh/);
    expect(shell).toMatch(/overflow:\s*hidden/);
    expect(rule(css('./pm.css'), '.pm-detail')).toMatch(/overflow-y:\s*auto/);
  });
});
```

4. 跑，看它過（實作已在 HEAD，這案是守門，不會先紅；若紅，代表殼或窗格的 CSS 被改過，停下回報，不改 CSS）：

```sh
( cd station-ui && npx vitest run src/v3/pm/jump.test.tsx src/v3/pm/Detail-head.test.tsx )
```

5. 存驗收輸出給 land：

```sh
mkdir -p F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/ran
( cd station-ui && { echo "run: cd station-ui && npx vitest run src/v3/pm/Detail-head.test.tsx"; npx vitest run src/v3/pm/Detail-head.test.tsx 2>&1; } > F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/ran/station-122.txt )
( cd station-ui && { echo "run: cd station-ui && npx vitest run src/v3/pm/jump.test.tsx"; npx vitest run src/v3/pm/jump.test.tsx 2>&1; } > F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/ran/station-ui-29.txt )
```

6. Commit：

```sh
git add station-ui/src/v3/pm/jump.test.tsx
git commit -m "test: PM shell stays at viewport height while the detail pane scrolls" -m "Fankeel-Req: R18"
```

## Task 2: station-ui-32 UI 半邊 — 全文表格不靠 GatePage

**Covers:** R18
**Components:** none
**Flows:** none

**Files:**
- Test: `station-ui/src/v3/pm/report-table.test.tsx` — 加一案：`Detail.tsx` 的 import 用 `@/lib/mreport`，沒有 `GatePage`、`gate.css`
- Read: `station-ui/src/v3/pm/Detail.tsx` — 全文 renderer（:32-86，`partsOf`、`Blocks`、`ReportBody`）已在 df7177502 改好，不動
- Read: `station-ui/src/lib/mreport.ts` — `reportBlocks`（:64），`components/MobileAsk.tsx:7` 也用它：PM 詳情與手機 gate 報告同用這一份
- Read: `station-ui/src/v3/task/GatePage.tsx` — 它畫的是 server 轉好的 `g.html`（:33），PM 詳情沒有這欄，不從它抽
- Read: `.fankeel/render.json` — `f-gate-wide-v3`、`f-gate-wide-v3-412` 已在 :86-87，K 組的事，這裡只看

**Interfaces:**
- Consumes: none
- Produces: `F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/ran/station-ui-32-ui.txt`；以及「`Detail.tsx` 不 import GatePage」這條斷言，Task 3 刪 GatePage 前後都要它綠

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

條目「把 GatePage 的 html renderer 抽成可共用的元件」的用意是刪 GatePage 時不丟掉 renderer。GatePage 吃的是 server 轉好的 html，PM 詳情吃 markdown；PM 詳情現在用的 `reportBlocks` 本來就是共用的一份（MobileAsk 也用），所以不從 GatePage 抽，改成斷言 PM 詳情不依賴它。

1. 裝相依（Task 1 做過就跳過）：

```sh
npm --prefix station-ui ci
```

2. 在 `station-ui/src/v3/pm/report-table.test.tsx` 檔頭 import 區（第 2 行之前）加：

```tsx
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
```

3. 在 `station-ui/src/v3/pm/report-table.test.tsx` 檔尾加：

```tsx
// station-ui-31 要刪 v3/task/GatePage.tsx 與它的 gp3- 規則：PM 詳情的全文 renderer 必須不經過它們。
describe('the report renderer does not live in GatePage', () => {
  it('Detail.tsx imports reportBlocks from @/lib/mreport and nothing from GatePage or gate.css', () => {
    const imports = readFileSync(fileURLToPath(new URL('./Detail.tsx', import.meta.url)), 'utf8')
      .split('\n')
      .filter((l) => l.startsWith('import '));
    expect(imports.some((l) => /reportBlocks/.test(l) && /'@\/lib\/mreport'/.test(l))).toBe(true);
    expect(imports.filter((l) => /GatePage|gate\.css/.test(l))).toEqual([]);
  });
});
```

4. 跑，看它過（若紅，代表 Detail.tsx 改去依賴 GatePage，停下回報）：

```sh
( cd station-ui && npx vitest run src/v3/pm/report-table.test.tsx )
```

5. 存驗收輸出（條目另一行 `node --test tests/pm-gate-render-rows.test.js` 是 K 組的，不在這裡跑）：

```sh
mkdir -p F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/ran
( cd station-ui && { echo "run: cd station-ui && npx vitest run src/v3/pm/report-table.test.tsx"; npx vitest run src/v3/pm/report-table.test.tsx 2>&1; } > F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/ran/station-ui-32-ui.txt )
```

6. Commit：

```sh
git add station-ui/src/v3/pm/report-table.test.tsx
git commit -m "test: PM detail's report renderer does not depend on the v3 GatePage" -m "Fankeel-Req: R18"
```

## Task 3: station-ui-31 — 刪 v3 舊首頁與舊關卡頁

**Covers:** R18
**Components:** none
**Flows:** none

**Files:**
- Delete: `station-ui/src/v3/home/Home.tsx` — #/ 已由 PM 外框接（`route.ts:53`）
- Delete: `station-ui/src/v3/home/Home.test.tsx` — 測已刪的 Home
- Delete: `station-ui/src/v3/home/Rail.tsx` — 只有 Home 用
- Delete: `station-ui/src/v3/home/Rail.test.tsx` — 測已刪的 Rail
- Delete: `station-ui/src/v3/task/GatePage.tsx` — #/gate/<id> 已由 PM 外框接（`route.ts:56`）
- Modify: `station-ui/src/v3/home/index.ts` — 拿掉 Home 的 import 與 `registerPage('home', …)`
- Modify: `station-ui/src/v3/task/index.ts` — 拿掉 `import './GatePage'`
- Modify: `station-ui/src/v3/task/gate.css` — 刪所有 `.gp3` 規則與 720px media；`ga-`、`.clamp1`、`.clamp2`、`.mono` 留下
- Test: `station-ui/src/v3/task/GateAnswer.test.tsx` — 拿掉 `GatePage` import、`describe('GatePage')` 整組、指 GatePage 區塊的四條 covers 行
- Read: `station-ui/src/v3/pm/report-table.test.tsx` — Task 2 的斷言，刪完要仍綠（也讓本任務排在 Task 2 之後）
- Read: `station-ui/src/v3/route.ts` — `pmOf`（:51-57），不改
- Read: `station-ui/src/v3/main.tsx` — `V3App`（:24-33）：pm-tasks 有登記時 #/、#/gate/<id> 不會走到 `pageOf('home'|'gate')`
- Read: `station-ui/src/v3/home/base.css` — `.hm-eic`、`.hm-dot` 在 :5-8，TaskList 經 `bits.tsx:3` 載入
- Test: `station-ui/src/v3/render-fixes2.test.tsx` — 拿掉 :9 的 `HomeBody` import、:46-51 那案，與只有那案用的 mock、`now`、`render`/`screen`/`cleanup`；其餘五案照留（步驟 7）
- Test: `station-ui/src/components/GatePage.test.tsx` — 拿掉 :15-16 的 `V3GatePage`、`GATE_FX` import，:34-37 的 v3 mock，:797 的 `v3`，:814-837 三案 gp3- 規則，:883-923 整組 v3 關卡頁；v2 的測試照留（步驟 8）
- Test: `tests/v3-dead-pages.test.js` — 條目驗收的新檔：五個檔不在、src 裡沒人 import 它們、`bits.tsx` 與 `TaskList.tsx` 還在（步驟 9）
- Read: `tests/blocks.test.js` — :213-234 的 covers 與 v3-home 斷言

**Interfaces:**
- Consumes: Task 2 的「`Detail.tsx` 不 import GatePage」斷言
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.
**Blocked:** delete — role fankeel-mover

1. 裝相依（前面做過就跳過）：

```sh
npm --prefix station-ui ci
```

2. 刪五個檔（`Delete:` 列，交棒時已核准）：

```sh
git rm station-ui/src/v3/home/Home.tsx station-ui/src/v3/home/Home.test.tsx station-ui/src/v3/home/Rail.tsx station-ui/src/v3/home/Rail.test.tsx station-ui/src/v3/task/GatePage.tsx
```

3. 把 `station-ui/src/v3/home/index.ts` 整個換成：

```ts
// station-ui/src/v3/home/index.ts — 首頁組剩下的一頁：#/list 任務清單（main.tsx import './home'）。#/ 由 PM 外框接（route.ts pmOf），舊首頁已刪（station-ui-31）。
import { registerPage } from '../pages';
import TaskList from './TaskList';

registerPage('list', TaskList);
```

4. 把 `station-ui/src/v3/task/index.ts` 整個換成：

```ts
// station-ui/src/v3/task/index.ts — 任務組（G）的頁：main.tsx import './task' 時註冊 task；#/gate/<id> 由 PM 外框接（route.ts pmOf），舊關卡頁已刪（station-ui-31）。
import './TaskPage';
export { GateAnswer } from './GateAnswer';
```

5. 把 `station-ui/src/v3/task/gate.css` 整個換成（原 :2-38 照抄，:39-97 的 `.gp3` 規則刪掉，reduced-motion 那行只留 `.ga-opt`）：

```css
/* station-ui/src/v3/task/gate.css — 回答框（ga-）：mockup.html 的 hm-opt、hm-own、hm-rcpt；間距 4/8/16，金色 --sd-warn；每個控制項至少 44×44、彼此 8px。關卡頁的 gp3- 規則隨 GatePage 刪掉（station-ui-31）。 */
.clamp1 { display: block; min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.clamp2 { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; min-inline-size: 0; }
.mono { font-family: var(--font-mono); font-size: 13px; }
.ga { display: flex; flex-direction: column; gap: 8px; min-inline-size: 0; }
.ga-opts { margin: 0; padding: 0; border: 0; min-inline-size: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr)); gap: 8px; }
.ga[data-compact] .ga-opts { grid-template-columns: minmax(0, 1fr); }
.ga-leg { display: flex; align-items: center; gap: 8px; margin-block-end: 8px; font-size: 13px; font-weight: 500; }
.ga-leg span { font-weight: 400; color: var(--sd-muted-ink); }
.ga-link { margin-inline-start: auto; min-block-size: 44px; min-inline-size: 44px; padding-inline: 8px; font-size: 13px; color: var(--sd-muted-ink); text-decoration: underline; text-underline-offset: 3px; border-radius: 6px; }
.ga-opt { display: grid; grid-template-columns: 44px minmax(0, 1fr) auto; align-items: start; gap: 8px; min-block-size: 44px; padding: 0 8px 0 0; box-sizing: border-box; border: 1px solid color-mix(in oklch, var(--foreground) 25%, var(--card)); border-radius: 6px; cursor: pointer; transition: background-color 150ms ease-out, border-color 150ms ease-out; }
.ga-opt:hover { background: color-mix(in oklch, var(--muted) 70%, transparent); }
.ga-opt:has(input:checked) { border-color: var(--sd-warn); background: color-mix(in oklch, var(--sd-warn) 10%, transparent); }
.ga-opt:has(input:disabled) { opacity: .6; cursor: not-allowed; }
.ga-opt:has(input:focus-visible) { outline: 2px solid var(--ring); outline-offset: 2px; }
.ga-opt input { appearance: none; display: grid; place-items: center; margin: 0; inline-size: 44px; block-size: 44px; cursor: inherit; }
.ga-opt input::before { content: ''; box-sizing: border-box; inline-size: 16px; block-size: 16px; border: 2px solid var(--sd-muted-ink); border-radius: 50%; }
.ga-opt input:checked::before { border-color: var(--sd-warn); background: radial-gradient(circle, var(--sd-warn) 38%, transparent 42%); }
.ga-ot { display: flex; flex-direction: column; gap: 4px; min-inline-size: 0; padding-block: 8px; }
.ga-ot b { font-size: 13px; font-weight: 600; line-height: 1.5; overflow-wrap: anywhere; }
.ga-ot small { font-size: 12px; line-height: 1.5; color: var(--sd-muted-ink); overflow-wrap: anywhere; }
.ga-rec { display: inline-flex; align-items: center; gap: 4px; margin-inline-start: 8px; font-size: 12px; font-weight: 500; color: var(--sd-warn); white-space: nowrap; }
.ga-rec svg { inline-size: 12px; block-size: 12px; }
.ga-k { margin-block-start: 8px; font-family: var(--font-mono); font-size: 12px; color: var(--sd-muted-ink); }
.ga-own { display: flex; flex-direction: column; gap: 8px; }
.ga-own label { display: flex; flex-wrap: wrap; gap: 4px 8px; font-size: 13px; font-weight: 500; }
.ga-own label span { font-weight: 400; color: var(--sd-muted-ink); }
.ga-row { display: flex; align-items: flex-start; gap: 8px; flex-wrap: wrap; }
.ga-row textarea { flex: 1 1 160px; min-inline-size: 0; block-size: 44px; padding: 8px; border: 1px solid color-mix(in oklch, var(--foreground) 40%, var(--card)); border-radius: 6px; background: transparent; font-size: 14px; line-height: 1.5; color: var(--foreground); resize: none; box-sizing: border-box; }
.ga-row textarea:disabled { opacity: .6; cursor: not-allowed; }
.ga-send { flex-shrink: 0; display: inline-flex; align-items: center; gap: 8px; min-block-size: 44px; min-inline-size: 44px; padding-inline: 16px; border-radius: 6px; background: var(--primary); color: var(--primary-foreground); font-size: 14px; font-weight: 500; }
.ga-send svg, .ga-rcpt svg { inline-size: 16px; block-size: 16px; flex-shrink: 0; }
.ga-send:disabled { opacity: .5; cursor: not-allowed; }
.ga-rcpt { margin: 0; display: flex; align-items: center; gap: 8px; min-inline-size: 0; font-size: 13px; line-height: 1.5; color: var(--sd-muted-ink); font-variant-numeric: tabular-nums; }
.ga-rcpt svg { color: var(--sd-ok); }
.ga-rcpt[data-state=sent] { color: var(--foreground); }
.ga-rcpt b { color: var(--sd-ok); font-weight: 600; }
.ga-rcpt[data-state=refused], .ga-rcpt[data-state=refused] svg { color: var(--destructive); }
@media (prefers-reduced-motion: reduce) { .ga-opt { transition: none; } }
```

6. 在 `station-ui/src/v3/task/GateAnswer.test.tsx`：刪第 1-4 行（`// covers: v3-gate#gate-head`、`#gate-page`、`#gate-plain`、`#gate-basis`；那四個 block 只在 GatePage.tsx），留第 5 行 `// covers: v3-gate#gate-answer`；刪第 14 行 `import { GatePage } from './GatePage';`；刪第 155-242 行整個 `describe('GatePage', …)`；把第 6 行說明換成：

```tsx
// station-ui/src/v3/task/GateAnswer.test.tsx — G 組 Task 1：回答框的送出字、回條與被拒；api 與 pages 都換成假的。關卡頁 GatePage 已刪（station-ui-31），它那組測試一起拿掉。
```

   刪完後 `pages`（第 11-12 行的 `vi.mock('../pages', …)`）沒人讀：連同那兩行一起刪；`QUESTION_FX` 若只剩 GatePage 組用到，也從第 15 行的 import 拿掉（`grep -n QUESTION_FX station-ui/src/v3/task/GateAnswer.test.tsx` 確認）。

7. 把 `station-ui/src/v3/render-fixes2.test.tsx` 整個換成（原 :1 說明改寫；拿掉 :4 的 `render`/`screen`/`cleanup`、:5 的 `afterEach`/`vi`、:6-8 只給 HomeBody 用的三個 mock、:9 `HomeBody`、:12 `NowPayload`、:14 `afterEach(cleanup)`、:18-19 `now`、:46-51 那案；`askable` 那案與四個 CSS 案照抄。`./gates` 只 import `./types`，`./task/fixtures` 只 import `../types`，都不需要 mock）：

```tsx
// station-ui/src/v3/render-fixes2.test.tsx — render 審查第二輪：右欄可捲、改的檔欄對齊、沒有題的 waiting 關卡不算。CSS 只讀規則文字，版面由 render.js 的 shot 證明。舊首頁 HomeBody 已刪（station-ui-31），它那案一起拿掉。
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { askable } from './gates';
import { GATE_FX } from './task/fixtures';

const here = import.meta.url;
const read = (rel: string) => readFileSync(fileURLToPath(new URL(rel, here)), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const body = (css: string, sel: string) => { const r = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find((m) => m[1].trim().split(/\s*,\s*/).includes(sel)); expect(r, sel).toBeTruthy(); return r![2]; };
const empty = { ...GATE_FX, question: '', options: [] };

describe('render round 2', () => {
  it('the home rail scrolls inside itself, so the stopped block\'s clear button stays reachable', () => {
    expect(body(read('./home/home.css'), '.hm-rail')).toMatch(/overflow-y: auto/);
  });
  it('files-tab rows put the path and the numbers on one baseline', () => {
    expect(body(read('./task/tabs.css'), '.tc-files td')).toMatch(/vertical-align: baseline/);
    expect(body(read('./task/tabs.css'), '.tc-files th')).toMatch(/vertical-align: baseline/);
    expect(read('./task/Tabs.tsx')).toMatch(/className="tc-trail tc-files"/);
  });
  it('list rows put the name and the numbers on one baseline, and the state icon sits inline on it', () => {
    const list = read('./home/list.css');
    expect(body(list, '.tl-t td')).toMatch(/vertical-align: baseline/);
    expect(body(list, '.tl-t th')).toMatch(/vertical-align: baseline/);
    expect(body(list, '.tl-t td:first-child .hm-eic')).toMatch(/display: inline-block/);
  });
  it('the pager starts 30px or more below the list box: a half-clipped row link reaches 22px past it and needs 8px from the next-page button', () => {
    const list = read('./home/list.css');
    const px = (b: string, prop: string) => Number(b.match(new RegExp('(?:^|[;\\s])' + prop + ': (\\d+)px'))?.[1] ?? 0);
    expect(px(body(list, '.tl'), 'gap') + px(body(list, '.tl-page'), 'padding-block-start')).toBeGreaterThanOrEqual(22 + 8);
  });
  it('askable drops a waiting gate with no question and no options, and keeps one with either', () => {
    expect(askable([empty, GATE_FX, { ...empty, question: '問題' }, { ...empty, options: GATE_FX.options }])).toHaveLength(3);
    expect(askable([empty])).toEqual([]);
  });
});
```

8. 改 `station-ui/src/components/GatePage.test.tsx`：用下面這段從 repo 根目錄跑，五處各按原文切掉，找不到任何一處就丟錯、不寫檔（檔是 LF）。切掉的是 :15-16 兩行 v3 import、:34-37 的 v3 mock（`v3api` 只有 :883-923 那組用）、:797 的 `const v3`、:814-837 三案 gp3- 規則、:883-923 整組 `describe('v3 關卡頁的報告本文…')`。`HTML`（:321）還給 :323 的 `HTML_REPORT` 用，留著；`afterEach`、`render`、`resolve` 其他 v2 案還在用，import 不動。

```sh
node - <<'EOF'
const fs = require('node:fs');
const f = 'station-ui/src/components/GatePage.test.tsx';
let s = fs.readFileSync(f, 'utf8');
const drop = (text) => { if (!s.includes(text)) throw new Error('not found: ' + text.slice(0, 60)); s = s.replace(text, ''); };
const cut = (from, to) => {
  const a = s.indexOf(from);
  const b = to === null ? s.length : s.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error('not found: ' + from.slice(0, 60));
  s = s.slice(0, a) + s.slice(b);
};
drop("import { GatePage as V3GatePage } from '../v3/task/GatePage';\nimport { GATE_FX } from '../v3/task/fixtures';\n");
cut('// v3 關卡頁（design §3 最後一條）', '\nconst NOW = ');
drop("  const v3 = strip('../v3/task/gate.css');\n");
cut("  it('v3 .gp3-md: 44px path:line links", "});\n\ndescribe('station-ui-26 點擊區 44x44'");
cut("\ndescribe('v3 關卡頁的報告本文（gate-report design §3）'", null);
for (const left of ['V3GatePage', 'GATE_FX', 'v3api', 'gp3', "'../v3/"]) if (s.includes(left)) throw new Error('still there: ' + left);
fs.writeFileSync(f, s);
EOF
```

9. 寫新檔 `tests/v3-dead-pages.test.js`（條目驗收 `run: node --test tests/v3-dead-pages.test.js`；條目 `## 要做的` 末行：五個檔不在、`bits.tsx` 與 `TaskList.tsx` 還在；另加一案證明 src 裡沒有任何 import、動態 import 或 `vi.mock` 還指著它們，`@/` 照 `vite.config.ts:31` 的 alias 解到 `station-ui/src`），然後 `git add`（`CONTRIBUTING.md:24`）：

```js
'use strict';
// tests/v3-dead-pages.test.js — station-ui-31：PM 外框（route.ts pmOf）接下 #/ 與 #/gate/<id> 後，v3 舊首頁、舊側欄與舊關卡頁刪掉。
// 證明三件事：五個檔不在磁碟上；station-ui/src 裡沒有 import、動態 import 或 vi.mock 還指著它們；#/list 的 TaskList 與它靠的 bits 還在。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const SRC = path.join(__dirname, '..', 'station-ui', 'src');
const DEAD = ['v3/home/Home.tsx', 'v3/home/Home.test.tsx', 'v3/home/Rail.tsx', 'v3/home/Rail.test.tsx', 'v3/task/GatePage.tsx'];
const KEPT = ['v3/home/bits.tsx', 'v3/home/TaskList.tsx'];
const CODE = /\.(tsx?|jsx?)$/;
const noExt = (p) => p.replace(CODE, '');
const deadKeys = new Set(DEAD.map((f) => noExt(path.join(SRC, f))));

test('the five dead v3 page files are not on disk', () => {
  for (const f of DEAD) assert.equal(fs.existsSync(path.join(SRC, f)), false, f);
});

test('TaskList.tsx and the bits.tsx it uses are still there', () => {
  for (const f of KEPT) assert.equal(fs.existsSync(path.join(SRC, f)), true, f);
});

test('nothing under station-ui/src imports or mocks a deleted page', () => {
  const hits = [];
  for (const rel of fs.readdirSync(SRC, { recursive: true })) {
    if (!CODE.test(rel)) continue;
    const file = path.join(SRC, rel);
    const src = fs.readFileSync(file, 'utf8');
    for (const m of src.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\bvi\.mock\(\s*)['"]([^'"]+)['"]/g)) {
      const spec = m[1];
      const abs = spec.startsWith('@/') ? path.join(SRC, spec.slice(2))
        : spec.startsWith('.') ? path.resolve(path.dirname(file), spec)
          : null;
      if (abs && deadKeys.has(noExt(abs))) hits.push(`${rel.split(path.sep).join('/')}: ${spec}`);
    }
  }
  assert.deepEqual(hits, []);
});
```

```sh
git add tests/v3-dead-pages.test.js
```

10. 跑，看它們過：

```sh
( cd station-ui && npx vitest run src/v3/task/GateAnswer.test.tsx src/v3/render-fixes.test.tsx src/v3/render-fixes2.test.tsx src/components/GatePage.test.tsx src/v3/home/TaskList.test.tsx src/v3/shell.test.tsx src/v3/pm/report-table.test.tsx )
node --test tests/v3-dead-pages.test.js tests/blocks.test.js
```

11. 確認沒有殘留引用（應無輸出）：

```sh
grep -rn "home/Home'\|from './Home'\|from './Rail'\|task/GatePage'\|from './GatePage'\|gp3-" station-ui/src --include=*.ts --include=*.tsx --include=*.css
```

12. Commit：

```sh
git add -u station-ui/src
git add tests/v3-dead-pages.test.js
git commit -m "refactor: drop the v3 home and gate pages the PM shell replaced" -m "Fankeel-Req: R18"
```

## Coverage

| R | promise | task |
|---|---|---|
| R18 | PM 頁：先「全文沒渲染表格」（抽出 renderer），再「舊首頁閘門頁到不了」；其餘「詳情頭行多分隔點」「程式跳轉捲整頁」照各條目的驗收（本組這幾條；「任務表列沒有時間」「缺數和詳情不同」「Escape 連關更多選單」「四個分頁沒有數量」是 J2，render.json 兩頁是 K） | Task 1（station-122、station-ui-29）, Task 2（station-ui-32 UI 半邊）, Task 3（station-ui-31） |
