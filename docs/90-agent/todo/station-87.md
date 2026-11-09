---
label: station
title: cmp 送出失敗文案補原因
description: cmp.couldNotSendServeRunning 在送出答案的兩處 仍是舊文案「serve 還在跑嗎？」
state: done
link: assets/station/station.js
done:
  at: 2026-11-10
  sha: a46adab3b
  disposition: done
  session: 84f2054f-63d1-4b41-a366-693c783a6db2
---

來源：task-20261108T235318 verify 退回 build 後的 build-2 報告。assets/station/station.js:1445 與 :1468 的 loc('cmp.couldNotSendServeRunning') 仍是「送不出去：serve 還在跑嗎？」，沒說原因也沒說下一步；同類的 poll.couldNotSendServeRunning（assets/station/float.js:372）已改成四段式並給出真正的啟動指令。要改成同樣的四段式（發生什麼、原因、下一步），i18n.js:657 的英文一併改，並更新 tests/station-hdl-i.test.js:251 與 tests/station-hdl-k.test.js:260 斷言的舊字串。完成的標準：兩處文案與 poll 那條一致，相關測試先紅後綠。

## 完成紀錄

cmp 送出失敗的文案補上原因. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-09-84f2054f)

- commit a46adab3b
