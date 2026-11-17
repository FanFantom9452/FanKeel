---
label: test
title: 測試｜git 倉庫改複製樣板
description: 現在：每個測試各自 git init 建倉庫，一個要 537 毫秒，每個倉庫起 7 次 git，且走 `cmd\git.exe` 外包裝。 缺什麼：沒有每檔一份的樣板倉庫可複製，也沒直接呼叫真的 git.exe。 不補會怎樣：建倉庫是整套最大的一塊固定成本，測試越多越慢。
state: done
done:
  at: 2026-11-18
  sha: 196c093c4
  disposition: done
  session: 857d9661-8e92-4a05-a400-e6303b65d18e
---

來源：[suite-speed-runtime](../judgements/2026-11-17-suite-speed-runtime.md)（§五、§六）、[suite-speed](../judgements/2026-11-17-suite-speed.md)（路線第 4 步）。證據：fs.cpSync 複製樣板 23 毫秒對 537 毫秒；直接呼叫 C:\Program Files\Git\ucrt64\bin\git.exe 每次 42 毫秒對 cmd\git.exe 外包裝 57 到 59 毫秒，行程數少一半。
要做成：(1) 每個測試檔建一份樣板倉庫，每個測試 fs.cpSync 複製；(2) 直接呼叫真的 git.exe，不走 cmd\git.exe；(3) 每個倉庫的 git 啟動從 7 次降到 3 到 4 次，靠環境變數或 -c；(4) 先從最花時間的 15 個檔做起。
完成條件：那 15 個檔的建倉庫總秒數比改前少一半以上（suite 的每檔秒數前後對照），且全綠；改回每測試 git init 對照就會失敗。

## 完成紀錄

12 個測試檔改複製樣板 git 倉庫；計畫列的另外 3 檔其實沒有建倉庫。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-857d9661)

- commit 9771d1c85
- commit 196c093c4
