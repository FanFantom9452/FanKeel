---
label: docs
title: docs｜station參考頁照舊頁寫
description: 現在：station 參考頁的行為句寫的是舊 vanilla 頁，Y 組只把引用換成 v2 檔，約 40 處新引用的檔裡沒有那句話說的東西。 缺什麼：照 station-ui 現在的元件重寫每一節。 不補會怎樣：讀者照引用點進去，找不到句子說的 kpiHtml、SESSION_TABS、m-ask-sheet 等，頁面被當成現況。
state: done
link: docs/90-agent/reference/station.md
done:
  at: 2026-11-18
  sha: b0b7b8bce
  disposition: done
  session: 857d9661-8e92-4a05-a400-e6303b65d18e
---

來源：2026-11-17 station-react Y 組 task 2 的 reviewer，docs/90-agent/reference/station.md 的 :43、:200-:314、:601-:890 新引用不含句子的東西，docs-check 看不到，因為引用沒有 :N 行號。
現況：這頁 1790 行都在描述舊頁行為，只是 source_of_truth 與引用換了檔；X 組刪掉 assets/station 後它仍寫舊頁的 fkListen、csmore、segmentsOf。
要做：照 station-ui/src/components 與 lib 現在的行為重寫每一節，不能對應的功能句刪掉或註明已搬到哪；引用都帶 :行號讓 docs-check 看得到。
完成條件：抽查 20 條引用，每條引用的行真的含句子說的東西；docs-check 對 station.md 沒有 gone 或 moved。

## 完成紀錄

station 參考頁照現在的 station-ui 整頁重寫，引用全部對得上。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-857d9661)

- commit f0e3bfdaf
- commit b0b7b8bce
