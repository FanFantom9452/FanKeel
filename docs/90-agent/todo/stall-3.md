---
label: stall
title: stall 報告｜漏看孤兒程序
description: 現在：卡頓報告只按 CPU 排序，3 支孤兒 find / 每支 1.5% 沒被列出。缺什麼：另列孤兒與從根目錄掃的程序。不補會怎樣：元兇在快照裡卻報錯原因。
state: done
done:
  at: 2026-11-26
  sha: d9548c464
  disposition: done
  session: efc6564f-8d50-4ed5-9c9a-24662f271bd2
---

來源：2026-11-25 session 12404e2d 回頭比對 11-24 的 `/fankeel-stall` 報告（`C:\Users\user\.claude\fankeel\stall\report-20261124T174109Z.md`）後發現：真正的元兇當時已經在快照裡，報告卻沒把它列成嫌疑。

漏掉了什麼：
- `~/.claude/fankeel/stall/2026-11-24.jsonl` 那張快照裡有 3 支 `find.exe`，parent 都是 null（孤兒），指令都是 `find / …`，每支 CPU 只有 1.5%。
- 報告與 reader 列的三個原因是網路延遲、session 負載與 Defender，全都是依瞬間 CPU 或記憶體排的；find 的成本在磁碟與 Defender 的逐檔掃描，瞬間 CPU 低，所以排不上。
- 11-25 結束其中一支後，整機 CPU 從約 10–12% 降到 0.1%，遠端桌面恢復順暢（見「guard｜find -name 放行全碟」）。
- 另一支 `dllhost.exe`（PID 10508，COM 代理）從 11-15 開機起跑了 10 天，累積約 76 萬秒 CPU，報告也沒提。它載入的模組要系統管理員權限才讀得到，所以還不知道它在做什麼。
- 卡頓監看程式（stall watchdog）到 11-25 仍未安裝（`stall.js watch status` → `watch: not installed`），所以沒有平靜時的基準可比。

要改的（`lib/stall.js`、`lib/stall-report.js`、`skills/fankeel-stall/SKILL.md`）：
- snap 另列一區「可疑的長命程序」，不論 CPU 高低都收：parent 已不在（孤兒）而且活超過 10 分鐘的、命令列是 `find /`、`grep -r /`、`rg /` 這類從根目錄掃的、以及累積 CPU 秒數特別高的（例如超過開機時數的一半）。
- report 把這一區排在 CPU 排名前面，每支寫 PID、開始時間、命令列、父程序，並給一句可照做的處置（「結束它，不影響工作」或「重開機」）。
- skill 第 3 步給 reader 的問題，加上「孤兒與從根目錄掃的程序先看」；第 4 步在聊天裡先講這一區。
- 第 1 步提示安裝監看程式時，說明沒有基準會看不出什麼。
- 能讀到的話，順便記下 dllhost 背後的 COM 類別（`/Processid:{CLSID}`），沒權限就說沒權限。

完成條件：拿 11-24 那份 `2026-11-24.jsonl` 重跑 `stall.js report`，報告的第一個嫌疑是那 3 支孤兒 `find.exe`，並附各自的 PID、命令列與「parent 不在」；`tests/` 有測試釘住孤兒加根目錄掃描會進可疑區，正常的短命 `find .` 不會。

## 完成紀錄

stall 快照與報告把 parent 已不在、跑很久的程序列進可疑區，並附 PID 與命令列，有測試。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-25-efc6564f)

- commit d9548c464
