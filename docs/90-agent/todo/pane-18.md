---
label: pane
title: Pane｜monitor、workflow 沒列
description: 現在：Pane（`hooks/pane.ts` 畫的面板）只列背景 shell；monitor 在磁碟上沒有檔，workflow 的紀錄檔沒有狀態欄，唯一來源是每輪結束時的快照。 缺什麼：引擎提供隨時都能查的背景清單 API（程式介面），Pane 才能把兩者併進背景 shell 區。 不補會怎樣：硬做只能顯示每輪結束時的舊資料，半舊半新；不做則 monitor 和 workflow 跑的時候 Pane 上看不到。
state: watch
link: hooks/pane.ts
group: 引擎開背景清單 API
timing: if: $.tasks.list() 出現，或 background_tasks 進 ui.render 或 $.session
stamp: 2026-11-07
---

來源：2026-10-21 /fankeel-ask 判官對「Pane 能不能像官方一樣列 background task」的答覆，見 [判決](../judgements/2026-10-20-pane-bg-list.md)。

monitor 在磁碟上沒有任何檔，workflow 的 wf_*.json 沒有狀態欄，兩者唯一來源是 turn 末 classic.Stop 的 background_tasks 快照，列出來會半舊半新；而且 hooks module 的 classic.Stop 是否真的帶這個欄位從 10-16 起就沒實測過。

要做成：引擎給出每 tick 可問的背景清單後，把 monitor 與 workflow 併進 Pane 的背景 shell 區，同一套在跑／結束顯示。

完成條件：Pane 在 monitor 或 workflow 跑時列出它並隨狀態更新，測試涵蓋新 API 的資料形狀。

## 為什麼還開著

引擎目前沒有開放這份清單，硬做只能顯示每輪結束時的舊資料，等 API 出現再做。

2026-11-26 2026-11-26 CC 2.1.329 起 Stop 與 SubagentStop hook 在 `background_tasks` 裡把 Monitor 的腳本列成 `monitor`，不再是 `shell`（changelog :552）；lib/phone.js:147-158 原樣存 `type`，lib/ 與 station-ui/src 沒有地方比對 `'shell'`，不用改碼。monitor 的來源仍只有這份快照，本條條件不變（judgement: docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md）
