---
label: station
title: 手機 peer｜停不了看不到檔
description: 現在：手機上別台電腦的 session（/station/peer/<machine>）沒有停止與改動檔按鈕，看完整報告 /f/<id>/gate 只通本機，peer 傳照片要 base prop。缺什麼：代理站沒轉送 /station/stop、改動檔樹與 gate 給 peer。不補會怎樣：人在手機上管不了別台電腦的 session。
state: done
done:
  at: 2026-11-21
  sha: 0f6de5202
  disposition: done
---

來源：station-redesign build, task-20261119T031644, station-ui/src/components/MobileSession.tsx:327 (!machine && 包住 files 與 stop), station-ui/src/components/MobileMedia.tsx (peer 上傳要 base prop)
要做成：scripts/station.js 經配對代理轉送 stop、改動檔樹與 gate 給 peer session，手機對 peer 顯示這些控制，MobileMedia 上傳帶 base。
完成條件：測試涵蓋 peer 的 stop、改動檔、gate 轉送都通，且手機 peer session 畫面出現停止與檔案控制。

## 完成紀錄

手機上別台電腦的 session 能停、能看改過的檔、能回答 gate：f34a2fdc8 做停止與改動檔的轉送，5ca14c6a9 補畫面的三個狀態，0f6de5202 補 gate 回答經 /station/peer 路由轉送的測試。完整報告頁 /f/<id>/gate 仍只在那台電腦上看。

- commit f34a2fdc8
- commit 5ca14c6a9
- commit 0f6de5202
