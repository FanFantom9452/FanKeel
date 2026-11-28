---
title: station 圖｜gate 標記未實測
description: 現在：docs 閱讀框裡的 mermaid 圖（用文字畫的流程圖）可以拖拉，已在真的 station 上拍到拖拉前後的截圖。 缺什麼：第 2 步還沒做：沒有人在真的 gate 頁（使用者作答的網頁）上標記 node 並送出，看答案檔有沒有「標記：」那一行、`hooks/gate.js`（收答案的腳本）有沒有收到。 不補會怎樣：gate 頁的標記只在假 DOM（測試用的模擬網頁）上測過，真的標記時答案有沒有送到，目前沒有任何證據。
state: watch
group: 真 gate 上有人標記
timing: if: 有人在真 gate 頁上標記 node 並送出
stamp: 2026-11-07
accept: eea3f04f3b3c6eb2aa0de94653183146d7d62ae4c541ccb76b1c7b5b50a0aa60
---

build 2026-10-26 的 mermaid 圖（docs 閱讀框與 gate 頁標記 node）只用假 DOM 測過，render reviewer 因 scripts/render.js 只收 URL、無法開閱讀框或點 node 而回 recapture。要補：一條可驅動點擊的截圖路徑，並在真 gate 跑一次 標記→送出→hooks/gate.js 收到。

2026-10-27 驗證：`render.js --act` 在真 station 的 #/docs 拍到 pipeline.md 閱讀框裡 mermaid 的拖拉前後（.fankeel/build/render/entry-4/before.png、after.png），圖向左平移約 24px（被平移邊界截住）；計畫的 `.df-row[data-dk-item]` 選擇器點不到含 mermaid 的文件，可用的步驟走搜尋框：`[{"type":"#dq","text":"The pipeline"},{"wait":1500},{"click":".dq-row[data-dk-hit=\"0\"]"},{"wait":2500},{"drag":"[data-mermaid][data-drawn] [data-dg-pan]","by":[0,0]},{"wait":300},{"shot":"before"},{"drag":"[data-mermaid][data-drawn] [data-dg-pan]","by":[-300,0]},{"shot":"after"}]`。第二步（在真 gate 標記 node、hooks/gate.js 收到答案）使用者這次跳過，仍未做。

2026-10-28 verify：build-answer.md 只有 "verify (Recommended)" 一個答案，沒有 「標記：」 行，第二步仍未做，保持開著。

2026-10-29 verify：build-answer 仍無 「標記：」 行，第二步（真 gate 標記 node、hooks/gate.js 收到答案）仍未做，保持開著。

2026-10-30 land：10-29 第二輪盤點的任務 9 沒做成，build gate 是在終端機作答，沒有「標記：」行。另外發現 gate 頁在 session 有殼時會空白（`focusShell` 沒載入 nav.js），要先修好，真 gate 上才標得到。

2026-11-02 盤點：使用者選「移到 Watch」。空白 gate 頁已由 commit 1b2999ed 修掉；第 2 步不再主動排，等下一次有人實際在 gate 頁標記 node 時，看答案檔有沒有「標記：」行、hooks/gate.js 有沒有收到。

2026-11-12 task-20261111T232250：第 2 步排在這個任務的 verify 站，由使用者陪同——verify 開起 station 後列出 gate 頁網址，使用者在真 gate 頁標記一個 node 並送出，session 看 verify 的答案檔有沒有「標記：」行。結果寫回這裡；build 階段不關這一條。

## 要做的
- hooks/gate.js — 真 gate 頁上標記一個 node 並送出後，收到的答案檔帶「標記：」那一行；收不到時在這裡修收答案的路徑。
- station-ui/src/components/GatePage.tsx — 真 gate 頁的標記沒寫進答案欄的「標記：」行時，在這裡修（現在只在假 DOM 上測過）。

## 驗收
- user: station-ui/src/components/GatePage.tsx 「我在真 gate 頁標記了一個 node 並送出，答案檔有標記那一行」

## 不算完成
- skip: station-ui/src/components/GatePage.test.tsx

驗收改過：2026-11-29 改成三段驗收
