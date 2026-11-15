docs/90-agent/plans/2026-11-15-stall-watch-index.md — 10 tasks（五組，已 commit 為 864fcea）

1. A 快照紀錄、取樣與保留 — lib/stall.js, tests/stall-snap.test.js
2. A fankeel 自己留下的東西與遠端桌面 — lib/stall.js, tests/stall-snap.test.js
3. B 骨架、Windows 排程與 status — lib/stall-watch.js, tests/stall-watch.test.js
4. B macOS launchd、Linux systemd 與 crontab — lib/stall-watch.js, tests/stall-watch.test.js
5. C 讀快照、挑引用與基線、報告頭與寫檔 — lib/stall-report.js, tests/stall-report.test.js
6. C 程序排名、fankeel 類別、git／網路／遠端桌面與「建議」 — lib/stall-report.js, tests/stall-report.test.js
7. D land clean 關掉本任務 build 目錄的 tune serve — scripts/land.js, tests/land-clean-procs.test.js, docs/03-decisions/2026-11-11-land-close-residue.md
8. E `scripts/stall.js` 指令列 — scripts/stall.js, tests/stall-cli.test.js
9. E `/fankeel-stall` skill、清單與上限、land 的 Processes 段 — skills/fankeel-stall/SKILL.md, skills/fankeel-land/SKILL.md, tests/stall-skill.test.js, tests/inventory.test.js, tests/skill-size.test.js
10. E 說明頁 — docs/01-guide/stall.md, docs/README.md（交給 fankeel-writer）

計畫拆成索引加五份組計畫，因為整份超過一份 3 個任務、800 行的上限。A、B、C、D 四組同時做，E 等四組完成。每個 implementer 任務都派 opus、effort high，因為 architectural 類的下限就是這樣。

constraints: 每組各自從 map.js、package.json（node >=22.13、不加依賴）與測試產生
lint: 索引 clean；各組只剩其他組的承諾
reviewer: 派了五個 fankeel-reviewer（每組一個，high），找到 17 個缺口，全部修好。其中三個是對齊 `## 共用介面`：`uptimeS` 可為 null、報告自己寫檔、看門狗已裝但 stale 時不叫人重裝
neighbours: task.js intends 五份都是 none
沒驗：計畫裡的程式只有 B、C 兩組在 scratch 跑過測試，A 實拍過一筆 Windows 快照；`conhost.exe --headless` 還沒在這台實測；macOS、Linux 只驗 `--dry-run`。

reads:
docs/90-agent/plans/2026-11-15-stall-watch-index.md — 共用介面與 build order
docs/90-agent/plans/2026-11-15-stall-watch-a-snap.md — A 組
docs/90-agent/plans/2026-11-15-stall-watch-b-watch.md — B 組
docs/90-agent/plans/2026-11-15-stall-watch-c-report.md — C 組
docs/90-agent/plans/2026-11-15-stall-watch-d-land.md — D 組
docs/90-agent/plans/2026-11-15-stall-watch-e-cli.md — E 組，等前四組

```json gate
{
  "plain": {
    "done": "做了什麼：我把設計拆成一份索引和五份組計畫，共 10 個任務，並派五個 reviewer 各審一組，再把找到的 17 個缺口修好。",
    "result": "結果：快照、排程、報告、land 四組可以同時做，指令列、skill 和說明頁那組最後做；計畫檔已經 commit 進任務分支。",
    "decide": "要你決定：要不要照這份計畫進 build，以及之後的關卡是交給 Recommended 自動走，還是每站照問。",
    "risk": "還沒驗過或有風險：Windows 藏視窗用的 conhost --headless 還沒在這台實跑，所以 build 第一步要先試；macOS 和 Linux 只能比對 dry-run 內容。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : 卡頓取證看門狗與 /fankeel-stall，照這份 10 個任務的計畫開始 build？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "開始 build，之後關卡自動選 Recommended；push、刪除、合併等排進收工清單。implementer 用 opus、effort high。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "開始 build，但之後每個關卡都停下來問你。implementer 用 opus、effort high。"
        },
        {
          "label": "Stay in Plan",
          "description": "沒有還開著的決定；選這個代表你想改計畫，例如拆法、派工模型或說明頁內容，請在對話裡說。"
        },
        {
          "label": "暫停 Plan",
          "description": "先停在這裡，計畫已 commit，next 設成「plan 完成待核准，等 build」。"
        }
      ]
    }
  ],
  "next": "plan 完成待核准，等 build"
}
```
