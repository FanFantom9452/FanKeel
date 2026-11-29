---
status: design-intent
---

# TODO 全表盤點（第二輪） — F 組：station 標題換成 Fankeel Implementation Plan

**Goal:** 把 station 當品牌用的「測站」四處（桌面頁首連結的 title、可見品牌字、sr-only 字、手機 manifest 的 name）換成「Fankeel」，其他當一般名詞用的「測站」一句都不動。
**Architecture:** 一個任務改兩個原始檔與兩個測試檔：`station-ui/src/components/Shell.tsx` 的品牌連結與檔頭註解，`lib/mobile.js` 的 `manifest()`。不重建 bundle——`assets/station-v2/app.js` 歸 C 組，C 組 Task 3 在本組 commit 之後重建，把這裡的改動收進去。
**Tech Stack:** station-ui 是 React 19.3.1、TypeScript 7.0.2、vitest 5.1.0（`station-ui/package.json`）；repo 測試是 `node --test`。
**Spec:** [../judgements/2026-11-19-patrol-user-feedback.md](../judgements/2026-11-19-patrol-user-feedback.md) — 本組的範圍是 `### 第 2 條：station 標題`，使用者選了只換標題。
**Planned at:** 7242569bf

## Global Constraints

- 這個 repo 沒有 `CLAUDE.md`；慣例在 `CONTRIBUTING.md:18-29`。`lib/*.js` 是純函式、直接測（`CONTRIBUTING.md:20`）；repo 測試用 `node --test`（`CONTRIBUTING.md:24`）。
- 只換這四處加檔頭註解：Shell.tsx:1、:107、:109、:110，lib/mobile.js:377。判決列的一般名詞用法（Mobile.tsx:379-396、:620、:636，MobileMedia.tsx:280，Session.tsx:393，station-ui/src/lib/scan.ts:92，lib/peers.js:194 與相關測試斷言）不動；docs 是歷史紀錄，不動。
- 瀏覽器分頁上的字「fankeel station」（scripts/station.js:314）不動。
- 不重建 bundle，不改 `assets/station-v2/app.js`、`assets/station-v2/app.css`（C 組擁有；index `build order:` 行寫 C 等 F）。
- `short_name: 'fankeel'` 與 manifest 其他欄位不動。
- 不加依賴。
- commit 標題 `type: what changed, under 60 characters`，類型限 `chore|docs|feat|fix|merge|test`（`.fankeel/profile.json` 的 `commit.format`）；升版不在本組，land 時在 main 做。
- `.fankeel/profile.json` 有別人沒 commit 的改動：commit 一律只 `git add` 本任務的四個檔，不用 `git commit -a`。
- 驗證只跑本任務自己的兩個測試檔；整套由主控在 commit 一組前跑 `suite.js --fast`。

## Risks

- 別的測試或 render 腳本用「測站」找頁首品牌 — Task 1 — 第 1 步 grep 整個 repo（docs 與 bundle 以外）的品牌字串，survey 時只有本組四檔與 `assets/station-v2/app.js:76`（bundle，C 組重建）；多出來的照實停下回報，不擅自改別組的檔。
- 頁首可見字 Fankeel 比「測站」寬，窄寬度下撐出頂列 — Task 1 — 那個 span 本來就是 `hidden truncate sm:inline`，會縮成刪節號；本組不量版面，C 組 Task 3 重建 bundle 後的重判會照到。

## Task 1: 品牌字「測站」換成 Fankeel

**Files:**
- Modify: `station-ui/src/components/Shell.tsx` — :1 檔頭註解、:107 title、:109 可見品牌字、:110 sr-only 字
- Modify: `lib/mobile.js` — :377 `manifest()` 的 `name`
- Test: `station-ui/src/components/Shell.test.tsx` — :43-51 品牌那條測試
- Test: `tests/mobile-model.test.js` — :118-123 manifest 那條測試

**Interfaces:**
- Consumes: none
- Produces: Shell.tsx 品牌字已改並 commit — `station-ui/src/components/Shell.tsx` 的品牌連結 title 是 `Fankeel：回到「現在」`、可見字 `Fankeel`、sr-only 字 `Fankeel 首頁`，已 commit；C 組 Task 3 在其後重建 bundle。

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 確認範圍沒變。

```
cd F:/ymlab/fankeel
grep -rn "fankeel 測站\|測站：回到\|>測站<\|測站 首頁" --include=*.ts --include=*.tsx --include=*.js lib scripts hooks station-ui/src tests
# 預期只有：lib/mobile.js:377、Shell.tsx:107/109/110、tests/mobile-model.test.js:120
grep -n "'測站'" station-ui/src/components/Shell.test.tsx   # 預期只有 :49
```

多出別的檔就停下回報，不改。

2. Write the failing test：Shell。在 `station-ui/src/components/Shell.test.tsx`，把 :43-51 的整條 `it('the brand is the six-segment hexagon ring and 測站, …')` 換成：

```tsx
  it('the brand is the six-segment hexagon ring and Fankeel, not the lucide hexagon', () => {
    draw();
    const brand = document.querySelector('[data-block="shell-brand"]') as HTMLElement;
    expect(brand.getAttribute('href')).toBe('#/');
    expect(brand.getAttribute('title')).toBe('Fankeel：回到「現在」');
    expect(brand.querySelectorAll('svg[data-glyph="hex6"] path[data-seg]')).toHaveLength(6);
    expect(brand.querySelectorAll('svg[data-glyph="hex6"] path')).toHaveLength(8);
    expect(brand.textContent).toContain('Fankeel');
    expect(brand.textContent).toContain('Fankeel 首頁');
    expect(brand.textContent).not.toContain('測站');
    expect(document.querySelector('.lucide-hexagon')).toBeNull();
  });
```

3. Write the failing test：manifest。在 `tests/mobile-model.test.js`，把 :120 那一行換成：

```js
        name: 'Fankeel', short_name: 'fankeel', id: '/m', start_url: '/m', scope: '/', display: 'standalone',
```

4. Run them and watch them fail.

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/Shell.test.tsx   # 品牌那條紅：title 與 textContent 還是測站
cd F:/ymlab/fankeel && node --test tests/mobile-model.test.js                     # manifest 那條紅：name 還是 'fankeel 測站'
```

5. Write the implementation：Shell。在 `station-ui/src/components/Shell.tsx`，把第 1 行換成：

```tsx
// station-ui/src/components/Shell.tsx — 外殼：頂列（shell-header，品牌是舊版六段蜂巢環＋「Fankeel」）、側邊導覽五項（side-nav，照 mockup.html shell-nav）、手機底部分頁列同五項。
```

在 `station-ui/src/components/Shell.tsx`，把 :107-110 四行換成：

```tsx
          <a data-block="shell-brand" href={hrefOf('now')} title="Fankeel：回到「現在」" className="inline-flex min-w-11 self-stretch items-center justify-center gap-2 font-semibold sm:justify-start">
            <Glyph />
            <span className="hidden truncate sm:inline">Fankeel</span>
            <span className="sr-only sm:hidden">Fankeel 首頁</span>
```

（:111 的結束標籤不動；className 一字不改。）

6. Write the implementation：manifest。在 `lib/mobile.js`，`manifest()` 裡把 :377 換成：

```js
        name: 'Fankeel', short_name: 'fankeel', id: '/m', start_url: '/m', scope: '/', display: 'standalone',
```

7. Run them and watch them pass.

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/Shell.test.tsx   # 全綠
cd F:/ymlab/fankeel && node --test tests/mobile-model.test.js                     # 全綠
cd F:/ymlab/fankeel && git diff --stat   # 只有本任務四檔（加上別人原有的 .fankeel/profile.json、docs/README.md）；assets/station-v2/ 沒有變動
```

8. Commit：`git add station-ui/src/components/Shell.tsx station-ui/src/components/Shell.test.tsx lib/mobile.js tests/mobile-model.test.js` 後 `git commit -m "feat: station brand reads Fankeel instead of 測站"`。不跑 bundle 建置。

## Coverage

| promise | task |
|---|---|
| Shell.tsx:107 `title="fankeel 測站：回到「現在」"` | Task 1 |
| Shell.tsx:109 桌面頁首可見的 `測站` | Task 1 |
| Shell.tsx:110 給讀屏軟體的 `fankeel 測站 首頁` | Task 1 |
| lib/mobile.js:377 手機 manifest 的 `name: 'fankeel 測站'` | Task 1 |
| 會跟著紅的測試兩處：Shell.test.tsx:49、tests/mobile-model.test.js:120 | Task 1 |
| 當一般名詞用的另有十幾句：Mobile.tsx:379-396、:620、:636 | struck — 使用者選了只換標題，一般名詞不動 |
| 去向：只換標題，併本輪，新開 F 組一個 task | Task 1 |
