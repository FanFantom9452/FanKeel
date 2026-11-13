---
label: record
title: 專案清單｜沒有宣告的路徑地圖
description: 現在：登記簿只認自己資料夾底下的專案，資料夾以外的 project 印 outside 後被丟掉。缺什麼：沒有宣告專案名與路徑的清單。不補會怎樣：跨資料夾的專案沒法用名字開，weekly 與 station 只能掃描。
state: done
group: home-repo
stamp: 2026-11-14
done:
  at: 2026-11-14
  sha: d836329eb
  disposition: done
  session: bcd92c3e-febb-44b6-9ab7-10719ceb032c
---

來源：docs/90-agent/judgements/2026-11-13-home-repo-pattern.md 與 docs/90-agent/judgements/2026-11-13-home-repo-followup.md §五

要做成：清單放在登記簿所在資料夾的 .fankeel/，一個工作區一份；path 可寫工作區以外的絕對路徑；沒有清單檔時行為不變。

完成條件：登記簿所在資料夾的 `.fankeel/` 可放一份專案清單，每列有 name、path（可為該資料夾以外的絕對路徑）、一句用途、分類、remote（可空）；清單存在時 `task.js start --project <清單上的名字>` 解析到該列的 path，資料夾以外的專案不再印 `outside` 後被丟掉，有測試；`--project <清單和磁碟都沒有的名字>` 以非零結束並印出最接近的名字，有測試；沒有清單檔時既有測試不改一行全數通過；舊紀錄讀到找不到的 project 時照舊警告退回、不失敗，有測試；weekly 與 station 在清單存在時讀清單、不存在時照舊掃描，有測試。

## 為什麼還開著

尚未動工。重複檢查無：station-39、registry-1 不是同一件。

## 完成紀錄

.fankeel/projects.json 列出專案與路徑，task.js start、weekly 與 station 都照它解析，資料夾以外的專案不再被丟掉。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-13-bcd92c3e)

- commit d836329eb
- commit cc7cac33d
- commit 162dfa6bf
- commit 38ed6aaa6
