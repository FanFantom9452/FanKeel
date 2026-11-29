---
label: render
title: 圖片 alt｜可注入屬性
description: 現在：judgement 頁的 mdToHtml 先建 img 再跑連結規則，alt 裡的 [x](..) 會插入 href。缺什麼：IMG 產出後不再被 LINK 規則改寫。不補會怎樣：一筆 judgement 記錄就能在 station 網域執行腳本。
state: done
accept: 3beedbbee0f18c37481e6fb19197e9f5774a4807e535b172d15869d9fb5121a5
done:
  at: 2026-11-29
  sha: 185208af3
  disposition: done
  session: bcdd05f8-6660-4e15-9002-a6b3fb8e316d
---

來源：task-20261127T211413 audit 的 adversary（lib/mdhtml.js:23 附近 inline()）。base da80d83d1 的 lib/judgepage.js:40-52 就有，本分支只是搬到 lib/mdhtml.js。重現：一個圖片語法，alt 裡放一個 [x] 加圖片網址，緊接著的括號裡放 onerror=...；經 mdToHtml 產出的 alt 內含 a href，圖片載入失敗就觸發 onerror。reportHtml（gate 頁）不受影響。

2026-11-29 補（改寫三段時核對）：lib/mdhtml.js:24-31 的 inline() 仍是先跑 IMG 規則（:22-23）再跑 LINK 規則（:15-16、:30），IMG 產出的 alt 還會被 LINK 改寫；tests/mdhtml.test.js 現在 14 條全綠，沒有一條測 alt 裡的連結語法（檔內 0 處 onerror），所以 `node --test tests/mdhtml.test.js` 現在是綠的，不能當紅的驗收。

## 要做的
- lib/mdhtml.js — inline() 產出的 img 不再被 LINK 規則改寫：alt 內含連結語法的圖片，產出裡除了 img 自己的 src、alt、loading，沒有別的 attribute，也沒有 a href
- tests/mdhtml.test.js — 加上重現案例：alt 裡放 [x] 加圖片網址、緊接著的括號裡放 onerror=...，經 mdToHtml 產出的 alt 不含 a href 與 onerror attribute

## 驗收
- measure: count-matches onerror tests/mdhtml.test.js >= 1

## 不算完成
- touch: lib/judgepage.js
- skip: tests/mdhtml.test.js

驗收改過：2026-11-29 改成三段驗收

## 完成紀錄

圖片的 src 和 alt 不能再帶連結或粗體標記，onerror 範例有測試. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-29-bcdd05f8)

- commit 185208af3
