---
label: station
title: 剪貼簿不存在時複製按鈕沒回饋
description: remote-card.js:233 在沒有 navigator.clipboard 時整個分支跳過，按了什麼都不顯示
state: done
link: assets/station/remote-card.js
done:
  at: 2026-11-10
  sha: 865dbaa53
  disposition: done
  session: 84f2054f-63d1-4b41-a366-693c783a6db2
---

來源：task-20261108T235318 verify，reader 核對過目前仍如此。assets/station/remote-card.js:233 的條件 kind === 'copy' && w.navigator.clipboard 為假時，複製按鈕按下去沒有任何回饋，而成功與被拒絕兩條分支（234-245）都有。要在沒有 clipboard API 時也顯示原因與下一步（例如這個瀏覽器不支援複製，請自己選取網址複製），並加一個先紅後綠的測試。完成的標準：沒有 navigator.clipboard 的環境按下去會顯示說明。

## 完成紀錄

沒有剪貼簿時，複製按鈕會說明狀況. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-09-84f2054f)

- commit 865dbaa53
