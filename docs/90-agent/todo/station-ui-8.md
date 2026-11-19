---
label: station-ui
title: 專案Sessions頁｜點擊區不足
description: 現在：桌面 station 的專案頁與 Sessions 頁，數個可點控制項高 24 到 38 px，例如 `station-ui/src/components/Projects.tsx:262` 的 button[data-action="period"] 與 `station-ui/src/components/Sessions.tsx` 的列控制項。缺什麼：高度未達 `lib/probes/a11y.js` 的 TAP=44。不補會怎樣：render --a11y 持續報 tap target 過小，觸控使用者難點中。
state: done
done:
  at: 2026-11-19
  sha: d82780455
  disposition: done
  session: a69eaf73-e105-4d18-b35d-dae83c1b519c
---

來源：verify, task-20261118T155556, station-ui/src/components/Projects.tsx:262（render reviewer，非 defeated 列）
要做成：把兩頁的控制項加高或擴張點擊區到 44px；或判定這兩頁只給桌面並記錄為 desktop-only。
完成條件：render --a11y 對 projects 與 sessions 報告沒有低於 44px 的 tap target，或該頁已記錄為 desktop-only。

## 完成紀錄

照你在 survey 關卡選的，專案頁與 Sessions 頁點擊區加大到 44px；新版頁面上的重拍記在 station-ui-12。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-19-a69eaf73)

- commit d82780455
