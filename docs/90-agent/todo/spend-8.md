---
label: spend
title: 前後對照｜只報一池平均
description: 現在：usage-compare 只報一池的平均與中位數 缺什麼：依改檔數分組、p25–p75、20 筆下限與倍率區間 不補會怎樣：平均和中位數方向相反時，使用者會看錯前後差別
state: done
link: lib/compare.js
done:
  at: 2026-11-18
  sha: c756332e2
  disposition: done
  session: 83c1dbf8-c3f4-46d0-b461-161381ed7161
---

來源：2026-11-18 session b4d55d45 的 /fankeel-ask 判決 docs/90-agent/judgements/2026-11-18-before-after-cost-stat.md（commit 4bfc64e9b）。使用者問：讓使用者比較裝 fankeel 前後的花費，要用平均還是中位數。判官在這台機器實跑兩段各兩週：平均 $7.87→$14.6，中位數 $0.56→$0.15，方向相反，所以單報一個數字會講錯。判決的做法：lib/compare.js 的 sessionOf 多算改了幾個不重複的檔（Edit/Write/MultiEdit/NotebookEdit，排除 .fankeel/），依兩段合併後有改檔 session 的改檔數中位數切成沒改檔／小改／大改三組，每組報筆數、中位數與 p25–p75；兩段都滿 20 筆才印之後÷之前倍率與 95% bootstrap 區間（固定種子），不滿就印「筆數太少」；表下印一句「不能證明差別是 fankeel 造成的」。改法列在判決 §8 的八步。另外 lib/spend-verdict.js:8 的 subagent 佔比 10 個百分點門檻會擋下幾乎所有前後對照，要一併決定留不留。

待決定：使用者 2026-11-18 選先不改，留 TODO 之後判斷——要不要做；在沒有自動探測 session 的一般使用者機器上，改檔數是否仍比 request 數合適；三組湊不到各 20 筆時是否降成兩組。

完成條件：做的話 usage-compare 輸出分組列與那一句，測試涵蓋偶數筆、偏態與不滿 20 筆；不做的話在本條寫明理由後關閉。

## 完成紀錄

usage-compare 改印依大小分組的中位數列與一句提醒，測試涵蓋偶數筆、偏態與不滿 20 筆。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-18-83c1dbf8)

- commit c756332e2
