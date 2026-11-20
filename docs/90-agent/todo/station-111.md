---
label: station
title: 手機 peer｜停不了看不到檔
description: 現在：手機上別台電腦的 session（/station/peer/<machine>）沒有停止與改動檔按鈕，看完整報告 /f/<id>/gate 只通本機，peer 傳照片要 base prop。缺什麼：代理站沒轉送 /station/stop、改動檔樹與 gate 給 peer。不補會怎樣：人在手機上管不了別台電腦的 session。
state: ready
---

來源：station-redesign build, task-20261119T031644, station-ui/src/components/MobileSession.tsx:327 (!machine && 包住 files 與 stop), station-ui/src/components/MobileMedia.tsx (peer 上傳要 base prop)
要做成：scripts/station.js 經配對代理轉送 stop、改動檔樹與 gate 給 peer session，手機對 peer 顯示這些控制，MobileMedia 上傳帶 base。
完成條件：測試涵蓋 peer 的 stop、改動檔、gate 轉送都通，且手機 peer session 畫面出現停止與檔案控制。
