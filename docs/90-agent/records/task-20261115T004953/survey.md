# Survey：卡頓與重開機才恢復的資源元凶

> fankeel map — 2477 markdown files, 5 planned, not built, 588 retired, 704 undeclared

> fankeel survey — 4192 files, matching: run_in_background, taskstop, orphan
> source: git
> skipped: 1 over the size cap, 1576 with no pattern for their extension
> declarations: scripts/residue.js:159 `function orphanArtifacts(root)`

結論：這次查不到「Claude 開的任務吃光資源」的證據。真正的嫌疑有三個，依可能性排列：第一，Chrome 遠端桌面（CRD）走中繼伺服器（TURN relay），延遲會暴衝；第二，Synology Drive 從開機起就持續吃掉一顆核心；第三，常駐伺服器沒有被停掉。重開機能「修好」，比較可能是因為重開之後 CRD 重新建立了連線路徑，而不是因為記憶體或 handle 被釋放。量測時機器才剛開機 13 分鐘，所以「跑久了才卡」那個狀態這次沒量到。

- 事件紀錄 Chromoting `ID1 Client connected … connection=relay`（11-15 08:48）：CRD 走中繼，不是直連。主 session 量到同一個 TURN 的 TCP 連線有 444 ms 與 6047 ms 的尖峰。這是卡頓最直接的嫌疑。
- Win32_Process `cloud-drive-daemon.exe p29300 cpu=714s since=780s`（Synology Drive）：開機後持續佔用約 0.9 顆核心，10 秒內增加 10.05 s CPU。同步流量可能和 CRD 搶上傳頻寬，不過這點未量。
- Win32_Process `dllhost.exe p10508 /Processid:{DFB65C4C-B34F-435D-AFE9-A86218684AA8}`：約 0.7 顆核心，CLSID 查不出是哪個元件。
- C:/Users/user/.claude/projects/F--ymlab-fankeel/1452cf01-6856-4dc9-a1d7-2ba349b40338.jsonl:65 — `await.js` 背景啟動。200 個 transcript（11-04 到 11-15）共有 3404 次背景啟動，其中 2313 次是 `await.js`，它有上限，所以會自己結束（scripts/await.js:59 `timeout: 1800`）。
- 背景伺服器幾乎沒人停：`tune.js serve` 啟動 90 次、TaskStop 0 次；station 啟動 190 次、TaskStop 1 次。不過重開機前活著的是哪些，已經無法查。
- scripts/residue.js:26 — fankeel 只用 child_process 跑 git，沒有任何清理殘留行程的機制。
- 開機紀錄（System 1074/6005）：開機時間是 11-09、11-11（Windows Update 連開兩次）、11-13、11-15。每次間隔約 42 到 55 小時，沒有 41/6008 異常關機。「連開幾次才好」在紀錄裡只出現在 11-11 那次 Update。
- 已排除（僅限此刻）：commit 26%、nonpaged pool 1.24 GB、GDI/USER 最多 363（上限 10000）、GPU 0%、DPC/中斷 0%、沒有孤兒行程、沒有 Resource-Exhaustion 2004、沒有 nvlddmkm/Display 4101、dwm 沒有當掉。
- 應用程式 hang（1002）：node 4 次、python3 2 次、conhost 1 次、claude 1 次。

- modules: scripts/land.js — not touched — 這是 spike，不改程式
- modules: scripts/layout.js — not touched — 這是 spike，不改程式
- modules: agents/fankeel-init-scout.md — not touched — 這是 spike，不改程式
- modules: docs/01-guide/design.md — not touched — 這是 spike，不改程式
- modules: docs/01-guide/scanners.md — not touched — 這是 spike，不改程式
- modules: skills/fankeel-audit/SKILL.md — not touched — 這是 spike，不改程式
- modules: skills/fankeel-init/SKILL.md — not touched — 這是 spike，不改程式
- modules: skills/fankeel-land/SKILL.md — not touched — 這是 spike，不改程式
- modules: skills/fankeel-build/SKILL.md — not touched — 這是 spike，不改程式

planned, not built: none（與本題無關）
not found: 重開機前的 grep（6.9k CPU-s）已隨重開機消失，查不到父行程
unknown: 卡頓當下的狀態；Synology 的實際上傳量；dllhost CLSID 對應的元件；Claude Code 結束 session 時會不會收掉背景 shell
skipped: 1576 個無 pattern 檔案與本題無關，所以沒有開；一位 reader 的 HKLM CLSID 查詢逾時，留在背景執行
users: none — 不是前端任務
considerations: stops=none; away=n; neighbours=none
class: spike — 「卡頓時到底是什麼在吃資源」這個問題的產出是答案
route: unchanged

reads:
F:/ymlab/fankeel/.fankeel/build/task-20261115T004953/context.md — 本次量到的事實
F:/ymlab/fankeel/.fankeel/build/task-20261115T004953/scratch/p.ps1 — 行程快照腳本，可在卡頓時重跑
F:/ymlab/fankeel/scripts/await.js — 背景等待的逾時上限

```json gate
{
  "plain": {
    "done": "我派了四個 reader，查了 200 個 session 的背景任務、目前的行程、30 天事件紀錄和系統資源。",
    "result": "我沒找到 Claude 任務吃光資源的證據，因為記憶體、handle、GPU 都正常；最大嫌疑是遠端桌面走中繼連線，其次是 Synology Drive 一直吃一顆核心。",
    "decide": "你要決定下一步是寫一支腳本在卡頓當下拍快照，還是先暫停。",
    "risk": "機器量測時才開機 13 分鐘，所以卡頓當下的狀態沒有量到，結論還要等卡頓時再驗證。"
  },
  "questions": [
    {
      "header": "Survey→Build",
      "question": "Survey -> Build | fankeel : 分析卡頓元凶，接下來要在卡頓當下取證嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Build (Recommended)",
          "description": "Build 會寫一支只讀的快照腳本（行程、CPU 差量、CRD 是 relay 還是直連、Synology 上傳量），你下次卡頓時跑一次，就能確認元凶。這是 spike，腳本屬於用完即丟。"
        },
        {
          "label": "Stay in Survey",
          "description": "繼續留在 Survey，例如補查 dllhost CLSID 對應的元件，或是量 Synology Drive 的網路流量。"
        },
        {
          "label": "暫停",
          "description": "先不動。你可以先試著暫停 Synology Drive 同步，或是在 CRD 用戶端確認連線類型，下次卡頓時再回來。"
        }
      ]
    }
  ],
  "next": "卡頓時重跑快照，確認是 CRD 中繼連線還是 Synology Drive 造成"
}
```
