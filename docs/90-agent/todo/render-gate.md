---
label: render
title: 渲染審查升級規格
description: 任務「渲染審查升級」的總規格：拿掉 render skipped 逃生口、三態前端偵測、瀏覽器探索、載入失敗流程、動態內容穩定、截圖品質審查
state: done
link: scripts/render.js
done:
  at: 2026-11-07
  sha: 4f067bbea
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

任務 2「渲染審查升級」（architectural，route design,plan,build,verify,land，另起），總規格取自 .fankeel/build/task-20261104T042157/design.md 第四版與使用者 11-04 改判。子規格：[design-7](design-7.md)（mockup 品質審查）、[design-8](design-8.md)（狀態覆蓋）、[render-3](render-3.md)（無障礙五項）、[render-4](render-4.md)（--stress）。

## 1. 拿掉 `Ruling: render skipped` 逃生口

出現處：lib/ledger.js（RENDER_SKIP、renderSkipped）、lib/shots.js:226、scripts/ledger.js（SKIP_HOW、約 535–581）、scripts/task.js:920、agents/fankeel-brain.md:240、skills/fankeel-build/SKILL.md（445–461、534）、skills/fankeel-verify/SKILL.md（286–290）。歷史紀錄與 99-archive 不動。

完成條件：grep 'render skipped' 在 lib/ scripts/ agents/ skills/ 零筆；改過頁面的 stage 沒有 render 判定就被拒，且沒有任何 ruling 能放行；node --test 全綠。

## 2. 三態前端偵測

- 明確 UI（html/css/scss/less/jsx/tsx/vue/svelte/astro/模板/圖片字型）：一律審。
- 宣告非 UI（docs、tests、CI、render.json 的 `untraced` glob）：略過。
- 曖昧 .js/.ts：找證據（被 HTML `<script>` 引用、用 document／window／innerHTML／createElement、import UI 框架），有證據就審，判不出就審（TurboSnap、Jest 的做法；使用者 11-04 同意）。
- render.json 的 `src` 仍優先。FanKeel 自己的 render.json 加 `untraced`：scripts/、lib/、hooks/。

unverified：證據規則是研究者的推論，沒有來源記載；要在 FanKeel 自己的 scripts/ 實測誤判率。
完成條件：各類各一個 fixture 的偵測結果符合上列；FanKeel scripts/ 誤判率寫進 verify 紀錄。

## 3. 瀏覽器探索

底層仍是 raw CDP（零依賴）；Playwright 不當必要依賴（playwright-core 約 14MB、瀏覽器約 280MB 綁版本）。scripts/render.js:88 的 `findBrowser` 補 `CHROME_PATH`、`PUPPETEER_EXECUTABLE_PATH`、`LOCALAPPDATA` 下的 Chrome、`~/.cache/ms-playwright` 與 `~/.cache/puppeteer`（三個 OS）。全找不到：印 `npx playwright install chromium`，主控問使用者一次是否下載，裝好後下次自動找到，不再問。

完成條件：每個新路徑有 node --test（以假目錄或環境變數）；全找不到時輸出含該指令且 exit 非零。

## 4. 載入失敗流程（每格）

輪詢網址到 2xx/3xx/400–403（預設 60 秒）→ 等就緒（render.json 的 `ready` selector；預設字型載完＋連兩幀相同；不用 networkidle）→ 收 console error、pageerror、HTTP≥400、crash 進 index.json 當證據 → 失敗重試一次，再失敗才算 recapture。空白頁、被導到登入頁一律判失敗。所有格子改走 CDP（headless `--screenshot --timeout` 逾時照樣拍到空白），順便解決登入角色 `layout: null`。

完成條件：fixture 伺服器先 503 後 200 的格子成功；永遠回空白頁或登入導向的格子判失敗；有 console error 的格子 index.json 帶證據；登入角色有 layout。

## 5. 動態內容穩定

截圖前關 CSS 動畫與游標、設 prefers-reduced-motion、goto 前注入固定時鐘、`data-render-mask` 的元素遮掉；隨機與即時資料靠專案 seed 或測試旗標。seed 是選擇性建議：render.json 沒宣告時，design 站建議一次，不擋 build。

完成條件：含動畫、Date.now() 與 data-render-mask 元素的 fixture 連拍兩次逐像素相同。

## 6. 截圖品質審查

`fankeel-render-reviewer` 看截圖做品質審查（細節見 design-7）：每個前端任務強制跑，mockup gate 前再審一次。

完成條件：前端任務缺審查結論時 stage 被拒；mockup gate 前有審查一行。

相關：[判決](../judgements/2026-11-04-od-design-checks.md)、[瀏覽器研究](../../../.fankeel/build/task-20261104T042157/research-browser.md)、[動態內容研究](../../../.fankeel/build/task-20261104T042157/research-dynamic.md)、規格總條目 [render-gate](render-gate.md)。

## 完成紀錄

渲染判定沒有 skip 出口，每格走 CDP，審查要 quality: ship 才算通過. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit d20b43713
- commit f16662c50
- commit 21d5f0957
- commit cea914b18
- commit f081ac1b1
- commit 00c142125
- commit 571ae73ee
- commit 4f067bbea
